'use strict';
/* ───────── 狀態 ───────── */
const IMG={},FACE={},P={}; /* P：畫面上的每個人 */
let me='',playing=false,S=null,C=null,near=null,clock=0,skew=0,session=0;
/* 旁邊最近的是哪個人，不是人就是空字串。買來的家具也有 k（主人是誰），所以不能只看 near.k，不然會變成跟家具的主人聊天 */
const nearWho=()=>near&&near.k&&!near.id?near.k:'';
const srv=()=>Date.now()+skew,LIVE=25000; /* 超過 25 秒沒消息就當作離線 */
/* 人和角色是兩回事。人（me、P 的鍵、存檔的 k 和 by）是登入的帳號（core/account.js），錢、家具、字條、頻道都跟著人。
   角色是現在扮演誰，決定長相、能力、招式、等級和講話的口氣，一律用 roleOf(k) 問，不能拿 k 去查角色的資料。
   離線很久的人不在 P 裡，就看雲端記得的角色；改版前的人（mama）就是那個角色 */
const isRole=r=>typeof r==='string'&&Object.hasOwn(CAST,r);
const roleOf=k=>{if(isRole(k))return k;const r=obj(P[k]||W.people[k]).r;return isRole(r)?r:KEYS[0]};
/* 頭上和名單用的名字：阿明（LuLu）。帳號和角色同名就只寫一次 */
const nameOf=k=>{const a=nick(k),c=CAST[roleOf(k)].n;return a.toLowerCase()===c.toLowerCase()?a:`${a}（${c}）`};
/* 頭上的名字太長會蓋住別人，帳號超過 7 個中文字寬就縮短；名單和頻道都寫完整的 */
const wide=s=>[...s].reduce((n,c)=>n+(c>'\u2e7f'?1:.55),0);
const tagName=k=>{const a=nick(k);if(wide(a)<=7)return nameOf(k);let s='';for(const c of a){if(wide(s+c)>6)break;s+=c}return nameOf(k).replace(a,()=>s+'…')};
/* 畫面上的每個人（包括自己）。每人一個固定的數字，用來錯開位置和動作 */
const crew=()=>Object.keys(P),whoNo=k=>[...k].reduce((n,c)=>n*31+c.codePointAt(0)>>>0,7);
const here=k=>k===me||!!(P[k]&&P[k].on&&srv()-P[k].at<LIVE);
const inMap=(v,m)=>Number.isFinite(v)?clamp(v,0,m):0;
/* 誰會出現在民宿裡：線上的人全部都在；離線的人躺在地上睡覺，只留最近 NAP.hours 小時內離開的，最多 NAP.most 個。
   帳號沒有人數上限，這樣畫面、名單和擺家具才不會被很久沒來的人塞滿。改版前的人不會出現 */
const NAP={hours:24,most:12};
function present(){const on=[],off=[];for(const k of Object.keys(W.people)){const o=W.people[k];if(k===me||!isAccount(k)||!o||typeof o!=='object')continue;const age=srv()-(+o.at||0);if(o.on===true&&age<LIVE)on.push(k);else if(age<NAP.hours*36e5)off.push([age,k])}
 return new Set([...on,...off.sort((a,b)=>a[0]-b[0]).slice(0,NAP.most).map(q=>q[1])])}
/* 該走的走、該來的來。時間會過，所以沒有消息也要定時對一次 */
function settle(){const all=present();for(const k of crew())if(k!==me&&!all.has(k))goneFrom(k);for(const k of all)if(!P[k])seat(k)}
function goneFrom(k){delete P[k];endSpells(k)}
/* 用自己剛傳上去的那一筆對時。斷線後連回來會再收到一次舊的，同一筆不能再用，不然時鐘會慢掉；
   live 是單獨收到的新消息，不是的話（連線時整包收到）可能已經放了一陣子，只能往前調 */
let clockAt=0;function setClock(at,live){if(at===clockAt)return;const v=at-Date.now();skew=live||!clockAt?v:Math.max(skew,v);clockAt=at}
function crowd(only){
 if(only===undefined||only===me){const o=W.people[me];if(o&&playing){if(o.s>session)return leave();if(o.s===session&&o.at)setClock(o.at,only===me)}}
 if(only===undefined){settle();for(const k of crew())if(k!==me)seat(k)}
 else if(only!==me&&isAccount(only)){if(!W.people[only])goneFrom(only);else if(P[only]||present().has(only))seat(only)}
 roll()}
/* 把雲端的一個人更新到畫面上 */
function seat(k){const o=obj(W.people[k]),x=inMap(o.x,MW*T),y=inMap(o.y,MH*T),p=P[k]??={x,y,walk:0},r=isRole(o.r)?o.r:'';
  if(r!==p.r){const turned=p.r!==undefined;p.r=r;if(turned)roleTurned(k)}
  p.tx=x;p.ty=y;p.dir=clamp(o.d|0,0,3);p.on=o.on===true;p.z=o.z===true;p.roam=x%1===.5;p.at=+o.at||0;p.c=Object.hasOwn(F,o.c)?o.c:'';if(Number.isInteger(o.w)&&o.w!==p.w){if(p.w!==undefined)showHit(roleOf(k),p);p.w=o.w}
  hitSeen(p,o.h);
  if(Number.isInteger(o.q)&&o.q!==p.q){if(p.q!==undefined)shine(k,o.q%10);p.q=o.q}
  if(typeof o.e==='string'&&o.e!==p.e){const[a,v]=o.e.split('.');if(p.e!==undefined&&a!==k&&v){if(isAccount(a)){if(a!==me||!wanderShy(k))skit(k,a,v[0]|0,talkRole(v,3,k),talkRole(v,4,a))}else if(Object.hasOwn(F,a))chatter(k,F[a],v[0]|0,talkRole(v,3,k));else if(a==='~egg')eggSay(k,v[0]|0,talkRole(v,3,k));else if(a[0]==='~')shoreSay(k,a.slice(1),v[0]|0,talkRole(v,3,k))}}p.e=o.e||'';if(Math.hypot(p.x-x,p.y-y)>80)p.x=x,p.y=y;p.v=Math.hypot(x-p.x,y-p.y)/(gap()/1000+.03)}
/* 上方列出誰在線上 */
let rolled='';function roll(){if(!playing)return;const a=crew().filter(here).sort((a,b)=>(b===me)-(a===me)),id=a.map(k=>k+roleOf(k)).join();if(id===rolled)return;rolled=id;const e=$('here');e.textContent='';
 const b=document.createElement('b');b.textContent=`線上 ${a.length}`;e.append(b);
 for(const k of a.slice(0,5)){const i=new Image;i.src=FACE[roleOf(k)].src;i.alt=nameOf(k);i.className='px';e.append(i)}}

/* 把自己的位置傳出去：走動時每秒 1 到 3 次，停下來時 10 秒一次。
   每傳一次，線上每個人都要下載一份，所以人越多傳得越慢，免費版的流量才夠用（算法見 npm run usage）。
   GAPS 是 1 到 11 個人的間隔（毫秒），之後每多一個人加 80，最慢 1.5 秒（20 人） */
const GAPS=[0,1000,300,300,450,450,600,600,800,800,800,800],gapFor=n=>GAPS[n]||Math.min(1500,800+(n-11)*80),gap=()=>gapFor(Math.max(1,crew().filter(here).length));
let sent='',sentAt=-1e9,busy=false;
/* 在閒晃的人 x 多 0.5，不用另外加欄位（social/wander.js） */
const self=on=>({x:Math.round(S.x)+wanderHalf(),y:Math.round(S.y),d:S.dir,on,r:roleOf(me),s:session,w:swings,q:casts,...(talked?{e:talked}:{}),...(hitNote()?{h:hitNote()}:{}),...(S.z?{z:true}:{}),at:NOW,...(C&&!C.fresh?{c:C.f.id}:{}),...boatSelf(on)}); /* 坐船時的位置和座位見 lake/boat.js */
async function beat(force){
 if(!playing||busy||!force&&!online)return;const v=self(!document.hidden),id=JSON.stringify(v),t=performance.now();
 if(!force&&t-sentAt<(id===sent?10000:gap()))return;busy=true;sentAt=t;
 try{await put('world/people/'+me,v);sent=id}catch{sentAt=performance.now()+1500}finally{busy=false}}
/* 離開或切到別的 App：立刻通知大家 */
function away(){if(!playing||!auth.token)return;fetch(`${dbUrl('world/people/'+me)}?x-http-method-override=PUT&print=silent&auth=${auth.token}`,{method:'POST',body:JSON.stringify({...self(false),c:undefined}),keepalive:true}).catch(()=>{});sent='';if(owed)save(true);saveAllLevels(true)}
addEventListener('pagehide',away);
document.addEventListener('visibilitychange',()=>{if(document.hidden)away();else if(playing){sentAt=-1e9;if(!online){retry=0;again()}}});
function leave(){playing=false;if(es)es.close();es=null;C=landPlan=null;$('carry').hidden=true;ui();document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('kicked').showModal()}
$('kicked').addEventListener('cancel',e=>e.preventDefault());$('takeover').onclick=()=>location.reload();
