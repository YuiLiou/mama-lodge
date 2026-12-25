'use strict';
/* ───────── 狀態 ───────── */
const IMG={},FACE={},P={}; /* P：畫面上的每個人 */
let me='',playing=false,S=null,C=null,near=null,clock=0,skew=0,session=0;
const srv=()=>Date.now()+skew,LIVE=25000; /* 超過 25 秒沒消息就當作離線 */
const here=k=>k===me||!!(P[k]&&P[k].on&&srv()-P[k].at<LIVE);
const inMap=(v,m)=>Number.isFinite(v)?clamp(v,0,m):0;
function crowd(only){
 for(const k of KEYS){if(only&&k!==only)continue;const o=W.people[k];
  if(k===me){if(o&&playing){if(o.s>session)return leave();if(o.s===session&&o.at)skew=o.at-Date.now()}continue}
  if(!o){delete P[k];continue}
  const x=inMap(o.x,MW*T),y=inMap(o.y,MH*T),p=P[k]??={x,y,walk:0};
  p.tx=x;p.ty=y;p.dir=clamp(o.d|0,0,3);p.on=o.on===true;p.z=o.z===true;p.at=+o.at||0;p.c=F[o.c]?o.c:'';if(Number.isInteger(o.w)&&o.w!==p.w){if(p.w!==undefined)p.sw=clock,k==='lulu'&&bolt(p,...FACES[p.dir],0);p.w=o.w}
  if(Number.isInteger(o.q)&&o.q!==p.q){if(p.q!==undefined)shine(k,o.q%10);p.q=o.q}
  if(typeof o.e==='string'&&o.e!==p.e){const[a,v]=o.e.split('.');if(p.e!==undefined&&a!==k&&v){if(CAST[a])skit(k,a,v[0]|0);else if(F[a])chatter(k,F[a],v[0]|0)}}p.e=o.e||'';if(Math.hypot(p.x-x,p.y-y)>80)p.x=x,p.y=y;p.v=Math.hypot(x-p.x,y-p.y)/(gap()/1000+.03)}
 roll()}
/* 上方列出誰在線上 */
let rolled='';function roll(){if(!playing)return;const a=KEYS.filter(here),id=a.join();if(id===rolled)return;rolled=id;const e=$('here');e.textContent='';
 const b=document.createElement('b');b.textContent=`線上 ${a.length}`;e.append(b);
 for(const k of a.slice(0,5)){const i=new Image;i.src=FACE[k].src;i.alt=CAST[k].n;i.className='px';e.append(i)}}

/* 把自己的位置傳出去：走動時每秒 1 到 3 次，停下來時 10 秒一次。
   每傳一次，線上每個人都要下載一份，所以人越多傳得越慢，免費版的流量才夠用（算法見 npm run usage） */
const GAPS=[0,1000,300,300,450,450,600,600,800],gap=()=>GAPS[Math.min(8,KEYS.filter(here).length)]||300;
let sent='',sentAt=-1e9,busy=false;
const self=on=>({x:Math.round(S.x),y:Math.round(S.y),d:S.dir,on,s:session,w:swings,q:casts,...(talked?{e:talked}:{}),...(S.z?{z:true}:{}),at:NOW,...(C&&!C.fresh?{c:C.f.id}:{})});
async function beat(force){
 if(!playing||busy||!force&&!online)return;const v=self(!document.hidden),id=JSON.stringify(v),t=performance.now();
 if(!force&&t-sentAt<(id===sent?10000:gap()))return;busy=true;sentAt=t;
 try{await put('world/people/'+me,v);sent=id}catch{sentAt=performance.now()+1500}finally{busy=false}}
/* 離開或切到別的 App：立刻通知大家 */
function away(){if(!playing||!auth.token)return;fetch(`${DB}/world/people/${me}.json?x-http-method-override=PUT&print=silent&auth=${auth.token}`,{method:'POST',body:JSON.stringify({...self(false),c:undefined}),keepalive:true}).catch(()=>{});sent='';if(owed)save(true);saveLevels(true)}
addEventListener('pagehide',away);
document.addEventListener('visibilitychange',()=>{if(document.hidden)away();else if(playing){sentAt=-1e9;if(!online){retry=0;again()}}});
function leave(){playing=false;if(es)es.close();es=null;C=landPlan=null;$('carry').hidden=true;ui();document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('kicked').showModal()}
$('kicked').addEventListener('cancel',e=>e.preventDefault());$('takeover').onclick=()=>location.reload();
