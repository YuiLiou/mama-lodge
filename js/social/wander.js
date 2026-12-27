'use strict';
/* ───────── 閒晃 ─────────
   沒事做的時候，讓自己的角色在民宿裡走走、找人聊天、跟物品說話。只有自己主動選了才開始：
   在民宿裡按左上角的按鈕（一直都在，不用等）、按 L、或「回首頁」選單裡的那一項。一有任何操作就停，而且那一下操作照樣有作用。
   · 對話直接用 greet、talkTo、counterChat，所以附近的人看到的是同一段；不會打開選單，也碰不到錢和家具。
   · 不加雲端欄位。閒晃的人傳出去的 x 多 0.5（平常一定是整數），別人就看得出來；舊網頁只會差半個點。
   · 每走一步都要傳位置，所以大部分時間站著：任何 60 秒裡最多走 WANDER.most 秒。用量見 docs/wander.md。
   · 畫面關掉或切走時遊戲本來就會停，所以手機螢幕要亮著、遊戲要開著才會閒晃 */
const WANDER={again:.6,plan:10.5,most:12, /* 停止後幾秒按鈕才回來，免得連點兩下又開始；60 秒內打算走幾秒、最多走幾秒 */
 long:3600, /* 閒晃多久就自己停：開著過夜才不會用掉大半天的下載額度 */
 person:180,pal:180,nap:180,thing:180, /* 同一個人（誰去找都算）、同一個也在閒晃的人、同一個睡著的人、同一件物品，隔幾秒才能再找 */
 still:4,near:27,far:46,speed:92}; /* 對方站定幾秒才去找；聊天時離對方多遠（點）。26 點以內會搶走對方的按鈕（update.js 的 near），所以站遠一點；speed 和 update.js 走路的速度一樣 */
let wanderNow=null,wanderEnd=-9; /* 正在閒晃時的狀態（沒有就是 null）、上次停止的時間 */
const wanderMet={},wanderPair={},wanderTold={},wanderSeen={};let wanderLegs=[]; /* 每個人上次和人聊天、我上次和誰聊、上次和哪件物品聊、每個人站定的時間、我最近走的每一段 */
/* 某個人是不是在閒晃。roam 由 people.js 的 seat 從 x 的小數讀出來 */
const wandering=k=>k===me?!!wanderNow&&playing:here(k)&&P[k].roam===true;
const wanderHalf=()=>wandering(me)?.5:0;
/* 民宿的屋裡和露台，不含碼頭、大門口的石板和玩家蓋的房子 */
const wanderIn=(x,y)=>counterIn(x,y)&&x>=0&&y>=0&&floor[at(x,y)]>0&&floor[at(x,y)]<6;
const wanderTile=()=>at(S.x/T|0,S.y/T|0);
const wanderFree=()=>playing&&!!S&&!S.z&&!S.b&&!C&&!landPlan&&!open();

/* ───────── 開始和停止 ───────── */
function wanderStart(){if(wanderNow||!playing||eveOn()||S.z||C||landPlan||open())return false;
 if(S.b||!wanderIn(S.x/T|0,S.y/T|0)){toast('先回民宿再閒晃');return false}
 if(!online){toast('連線中斷，連上之後再閒晃');return false}
 keys.clear();stickOff();held=false;if(document.activeElement)document.activeElement.blur();
 wanderNow={born:clock,rest:clock+.8,role:roleOf(me),hurt:hurtAt,goal:null,path:null};wanderShow();return true}
function wanderStop(why){if(!wanderNow)return;wanderNow=null;wanderEnd=clock;wanderShow();if(why)toast(why)}
/* 按 L：開始，再按一次停止。停止那一下會先被下面的 wanderInput 收走，所以同一格剛停的不能又開始 */
function wanderKey(){if(wanderNow)wanderStop();else if(wanderEnd!==clock)wanderStart()}
/* 任何操作都馬上停。只是停下來，不攔截，所以同一下照樣走路、開視窗、按按鈕。按著不放重複送出的鍵不算新的操作（走路的鍵按著時由 stirring 停） */
function wanderInput(e){if(e.repeat)return;if(wanderNow&&wanderNow.born!==clock)wanderStop()}
for(const t of['keydown','pointerdown','click'])addEventListener(t,wanderInput,true);
$('wanderBtn').onclick=wanderStart;
PRESS.KeyL=wanderKey;GUIDE.splice(GUIDE.findIndex(([k])=>k[0]==='H'),0,[['L'],'自己閒晃（螢幕要亮著），動一下就停']);
/* 左上角：在民宿裡的按鈕、閒晃時的橫條 */
let wanderSeenBar='';
function wanderShow(){
 const bar=!!wanderNow,btn=!bar&&online&&wanderFree()&&clock-wanderEnd>=WANDER.again&&wanderIn(S.x/T|0,S.y/T|0),now=[bar,btn].join();if(now===wanderSeenBar)return;wanderSeenBar=now;
 $('wanderBar').hidden=!bar;$('wanderBtn').hidden=!btn;$('leftSide').classList.toggle('strolling',bar)}

/* ───────── 不打擾 ───────── */
const wanderChat=k=>cues.some(q=>q.k===k||q.o===k);
const wanderAgo=(o,id)=>clock-(o[id]??-1e9);
/* 每一格記一次：誰剛和人聊過天、誰站著不動多久了 */
function wanderWatch(){for(const q of cues)if(P[q.k]&&P[q.o]){wanderMet[q.k]=wanderMet[q.o]=clock;if(q.k===me)wanderPair[q.o]=clock;if(q.o===me)wanderPair[q.k]=clock}
 for(const k in P){const p=P[k],s=wanderSeen[k];if(k!==me&&(!s||s.x!==p.tx||s.y!==p.ty))wanderSeen[k]={x:p.tx,y:p.ty,t:clock}}}
/* 可以去找這個人嗎。看不出對方有沒有開著選單，所以對方那邊還有 wanderShy 擋一次。
   兩個人都在閒晃時，只由代號排前面的那個去找，才不會同時開口、每支手機看到不一樣的對話 */
function wanderTalkable(k){const p=P[k];if(k===me||!p||p.z||p.c||boatSeat(k)||!wanderIn(p.tx/T|0,p.ty/T|0)||wanderChat(k)||wanderAgo(wanderMet,k)<WANDER.person)return false;
 if(!here(k))return wanderAgo(wanderPair,k)>=WANDER.nap;
 if(clock-(wanderSeen[k]?.t??clock)<WANDER.still)return false;
 if(wandering(k))return me<k&&wanderAgo(wanderPair,k)>=WANDER.pal;
 const m=counterSpot();return Math.hypot(p.tx-m.x,p.ty-m.y)>48} /* 站在櫃檯旁邊的人多半在買東西 */
/* 收到對話時由 people.js 問：k 是閒晃的人，而我正在開視窗、搬家具、蓋房子或跟別人說話，這一段在我的畫面上就不演 */
const wanderShy=k=>P[k].roam===true&&!wanderNow&&(open()||!!C||!!landPlan||wanderChat(me));

/* ───────── 哪裡能站、怎麼走 ───────── 格子都用 at() 的編號 */
/* 這一格適合停下來嗎：不在門口、大門前、櫃檯旁、走廊正中間，也不在只有一格寬的通道 */
function wanderSpot(i){const x=i%MW,y=i/MW|0,shut=(a,b)=>!walk(a,b)||!!solid[at(a,b)],m=counterSpot();
 if(look[i]<0||!wanderIn(x,y)||solid[i]||look[i]===3&&y===15)return false;
 for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(walk(x+a,y+b)&&look[at(x+a,y+b)]<0)return false;
 if(Math.max(Math.abs(x-DOOR[0]),Math.abs(y-DOOR[1]))<2||Math.hypot((x+.5)*T-m.x,(y+.5)*T-m.y)<44)return false;
 return!(shut(x-1,y)&&shut(x+1,y)||shut(x,y-1)&&shut(x,y+1))}
const wanderAway=(i,p)=>Math.hypot((i%MW+.5)*T-(p.tx??p.x),(i/MW|0)*T+11-(p.ty??p.y));
/* 上面那些，再加上旁邊沒有別人 */
const wanderStand=i=>wanderSpot(i)&&crew().every(k=>k===me||wanderAway(i,P[k])>=WANDER.near);
/* 從現在站的地方走到每一格要幾步，走不到是 -1 */
function wanderSteps(){const n=wanderTile(),d=new Int16Array(MW*MH).fill(-1),q=[n];d[n]=0;
 for(let i=0;i<q.length;i++)for(const s of[1,-1,MW,-MW]){const j=q[i]+s;if(d[j]===-1&&!solid[j]&&wanderIn(j%MW,j/MW|0)){d[j]=d[q[i]]+1;q.push(j)}}return d}
/* 倒著走回來，能直走就直走 */
function wanderPath(d,i){const a=[i];let s=0;while(d[i]>0){s=[s,1,-1,MW,-MW].find(s=>s&&d[i+s]===d[i]-1);i+=s;a.unshift(i)}return a}
/* 最近 60 秒走了幾秒 */
function wanderUsed(){wanderLegs=wanderLegs.filter(q=>q.b>clock-60);return wanderLegs.reduce((n,q)=>n+q.b-Math.max(q.a,clock-60),0)}

/* ───────── 要去哪裡 ───────── 目標是 {kind, i 站在哪一格, k 或 f 或 dir} */
function wanderPick(){const d=wanderSteps(),left=WANDER.plan-wanderUsed(),fun=!!partyNow(),hall=fun&&partyHere(),ok=i=>d[i]>=0&&(!hall||look[i]===PARTY_ROOM)&&d[i]*T/WANDER.speed<=left&&wanderStand(i);
 /* 一塊範圍裡最近的一格 */
 const best=(x0,y0,x1,y1,fit)=>{let b=-1;for(let y=Math.max(0,y0);y<=y1;y++)for(let x=Math.max(0,x0);x<=x1;x++){const i=at(x,y);if((b<0||d[i]<d[b])&&ok(i)&&fit(i))b=i}return b};
 /* 從一堆裡隨便挑幾個走得到的，去最近的那個：不會每次都橫越整間民宿，也不會老是找同一個 */
 const some=(a,spot,n)=>{const got=[];for(const o of a.map(o=>[Math.random(),o]).sort((p,q)=>p[0]-q[0])){const i=spot(o[1]);if(i>=0&&got.push({o:o[1],i})>=n)break}return got.sort((p,q)=>d[p.i]-d[q.i])[0]};
 const beside=k=>{const p=P[k],x=p.tx/T|0,y=p.ty/T|0,r=look[at(x,y)];return best(x-3,y-3,x+3,y+3,i=>wanderAway(i,p)<=WANDER.far&&(r<0||look[i]===r))};
 const by=f=>best(f.x-1,f.y-1,f.x+f.w,f.y+f.d,()=>true),folk=crew().filter(wanderTalkable);
 const find={
  party(){const a=[];for(let i=0;i<d.length;i++)if(look[i]===PARTY_ROOM&&ok(i))a.push(i);const g=some(a,i=>i,3);return g&&{kind:'view',i:g.i,dir:0}}, /* 有派對就先去客廳；已經在客廳就留在裡面做平常的事 */
  person(){const g=some(folk.filter(here),beside,3);return g&&{kind:'person',k:g.o,i:g.i}},
  nap(){const g=some(folk.filter(k=>!here(k)),beside,2);return g&&{kind:'person',k:g.o,i:g.i}},
  thing(){const g=some(FURN.filter(f=>counterIn(f.x,f.y)&&!isCounter(f)&&(!f.loose||Math.random()<.15)&&!wanderChat('#'+f.id)&&!mover(f.id)&&wanderAgo(wanderTold,f.id)>=WANDER.thing),by,4);return g&&{kind:'thing',f:g.o,i:g.i}},
  staff(){const m=counterMan(),x=m.x/T|0,y=m.y/T|0,i=wanderAgo(wanderTold,STAFF)<WANDER.thing?-1:best(x-3,y-3,x+3,y+3,i=>look[i]===look[at(x,y)]);return i<0?null:{kind:'staff',i}},
  view(){const a=[];for(let i=0;i<d.length;i++)if(ok(i))a.push(i);const out=a.filter(i=>look[i]===6),g=some(out.length&&Math.random()<.4?out:a,i=>i,3);return g&&{kind:'view',i:g.i,dir:look[g.i]===6?0:shutTop(g.i)?3:Math.random()*3|0}}};
 const shutTop=i=>!walk(i%MW,(i/MW|0)-1),dice=Math.random(),order=[...(fun&&!hall?['party']:[]),...(Math.random()<.6?['person']:[]),dice<.62?'thing':dice<.72?'nap':dice<.8?'staff':'view','thing','view'];
 for(const q of order){const g=find[q]();if(g)return g}return null}
/* 停在不該停的地方：找最近的一格讓開 */
function wanderAside(){const d=wanderSteps();let b=-1;for(let i=0;i<d.length;i++)if(d[i]>0&&(b<0||d[i]<d[b])&&wanderStand(i))b=i;return b<0?null:{kind:'aside',i:b}}

/* ───────── 走路和做事 ───────── */
function wanderGo(goal){const w=wanderNow;w.goal=goal;w.path=wanderPath(wanderSteps(),goal.i);w.map=reached;w.best=1e9;w.bestAt=clock;w.leg={a:clock,b:clock};wanderLegs.push(w.leg)}
function wanderHalt(rest){const w=wanderNow;w.goal=w.path=null;w.pause=rest;w.rest=clock+rest}
function wanderArrive(){const g=wanderNow.goal;wanderHalt(5+Math.random()*7);
 if(g.kind==='person'){if(wanderTalkable(g.k)&&wanderAway(wanderTile(),P[g.k])<=WANDER.far+8)greet(g.k);else wanderHalt(1.5)}
 else if(g.kind==='thing'){if(standing('#'+g.f.id)&&!wanderChat('#'+g.f.id)){wanderTold[g.f.id]=clock;talkTo(g.f)}else wanderHalt(1.5)}
 else if(g.kind==='staff'){wanderTold[STAFF]=clock;counterChat(true)}
 else if(g.kind==='view'){S.dir=g.dir;wanderHalt(8+Math.random()*8)}
 else wanderHalt(3)}
/* 每一格由 update 呼叫，回傳要往哪裡走（和搖桿一樣的 [x, y]），不用走就是 null */
function wanderTick(dt){wanderWatch();wanderShow();const w=wanderNow;if(!w)return null;
 if(!wanderFree()||stirring()||roleOf(me)!==w.role||hurtAt!==w.hurt||!wanderIn(S.x/T|0,S.y/T|0)){wanderStop();return null}
 if(!online){wanderStop('連線中斷，先停止閒晃');return null}
 if(clock-w.born>=WANDER.long){wanderStop('閒晃一個小時了，先休息一下');return null}
 const chat=wanderChat(me),here=wanderTile();
 if(!w.path){ /* 站著：聊完再停一下，然後找下一個目標 */
  if(chat){w.rest=clock+(w.pause||5);return null}
  if(clock<w.rest)return null;
  if(wanderUsed()>=WANDER.plan-1&&wanderSpot(here)){w.rest=clock+2;return null}
  const g=wanderSpot(here)?wanderPick():wanderPick()||wanderAside();if(!g){w.rest=clock+4;return null}
  wanderGo(g)}
 if(chat&&wanderSpot(here)){wanderHalt(5);return null} /* 走到一半有人來找我說話 */
 if(wanderUsed()>=WANDER.most){wanderHalt(3);return null}
 reached??=reachOf(solid);if(w.map!==reached){w.map=reached; /* 有家具搬動：路或目的地被擋住就重新找 */
  if(!wanderStand(w.goal.i)||w.goal.f&&!standing('#'+w.goal.f.id)){wanderHalt(.6);return null}
  if(w.path.some(i=>solid[i])){const d=wanderSteps();if(d[w.goal.i]<0){wanderHalt(.6);return null}w.path=wanderPath(d,w.goal.i);w.best=1e9}}
 w.leg.b=clock;
 while(w.path.length){const i=w.path[0],x=(i%MW+.5)*T-S.x,y=(i/MW|0)*T+11-S.y,far=Math.hypot(x,y);if(far<1.5){w.path.shift();w.best=1e9;w.bestAt=clock;continue}
  if(far<w.best-.5){w.best=far;w.bestAt=clock}else if(clock-w.bestAt>.8){wanderHalt(1);return null} /* 卡住了，換一個目標 */
  const k=Math.min(1,far/(WANDER.speed*dt))/far;return[x*k,y*k]}
 wanderArrive();return null}
