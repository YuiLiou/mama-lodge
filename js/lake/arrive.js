'use strict';
/* ───────── 第一眼看到日月潭 ─────────
   讓新玩家一開始就知道自己在哪裡，三件事都在這裡：
   ・登入畫面上方的湖景（doorLake）：真的用遊戲的湖、島和船畫，天氣和日夜也是現在的
   ・新帳號第一次進門（lakeArrive）：鏡頭先停在拉魯島，再滑過碼頭回到自己身上，大小和平常一樣，不是全景。點一下就跳過
   ・鏡頭回來之後，櫃檯人員用對話說玩家是誰、為什麼來（ARRIVE_TALK）。怎麼會想來由玩家自己選，只影響下一句，不會存起來
   只有雲端還沒有這個人的新帳號才看得到，所以一個帳號只會有一次 */

/* ── 登入畫面 ── 只在還沒進遊戲時由 render.js 的 loop 呼叫 */
const DOOR_FAST=.08,DOOR_TURN=24; /* 幾秒畫一次、船來回一趟幾秒 */
let doorAt=0,doorDrawn=-9;
/* 畫湖上的一塊，不畫人。x、y 是正中間，VW、VH 是畫布的大小（遊戲的點），畫完還原 */
function lakeScene(g,w,h,x,y,t){const was=[VW,VH,VX,VY],cx=Math.round(x-w/2),cy=Math.round(y-h/2);VW=w;VH=h;
 try{const r=rect(g);r(0,0,w,h,'#0a0f1a');drawSnowy(g,bgC,-cx,-cy);lakeUnder(g,r,cx,cy,t);skyGround(g,r,cx,cy,t);
  for(const o of[...lakeItems(g,r,cx,cy,t),...placeItems(g,r,cx,cy,t),...shoreItems(g,r,cx,cy,t)].sort((a,b)=>a.y-b.y))o.d();
  skyLight(g,cx,cy);lakeSky(g,r,cx,cy,t);shoreGlow(g,r,cx,cy,t);skyFall(g,r,cx,cy,t)}
 finally{[VW,VH,VX,VY]=was;g.globalAlpha=1}}
/* 花生號在拉魯島的東邊慢慢來回。進遊戲的第一格，boat.js 會把空船放回碼頭，所以這裡可以直接移動它 */
function doorBoat(b,t,dt){const a=t/DOOR_TURN*Math.PI*2,x=(79.5+Math.sin(a)*4)*T,y=(34+Math.sin(a*2)*.3)*T,way=Math.cos(a)>=0?0:Math.PI;
 b.vx=dt?(x-b.x)/dt:0;b.vy=0;b.x=x;b.y=y;b.h+=clamp(angleGap(b.h,way),-dt*1.2,dt*1.2);boatTrail(b,dt)}
function doorLake(dt){const c=$('doorLake');if(!me&&$('join').hidden)return;doorAt+=dt;if(doorAt-doorDrawn<DOOR_FAST||REDUCED&&doorDrawn>0)return;
 const w=Math.ceil(c.clientWidth/scale),h=Math.ceil(c.clientHeight/scale);if(!w||!h)return;if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 const was=doorDrawn;doorDrawn=doorAt;doorBoat(BOATS[0],REDUCED?4:doorAt+4,was<0||REDUCED?0:Math.min(.3,doorAt-was));lakeScene(c.getContext('2d'),w,h,(w<220?79:75)*T,32*T+h/2,REDUCED?0:doorAt)}

/* ── 鏡頭 ── */
const ARRIVE_STAY=1.5,ARRIVE_GO=3; /* 在湖上停幾秒、滑回來幾秒 */
const ARRIVE_WAY=[[69.5,40],[50,37],null]; /* 經過的地方（格），最後一個是自己 */
let arrive=null; /* {t 過了幾秒, done 看完要做的事}，沒有在看就是 null */
function lakeArrive(done){arrive={t:0,done};arriveCam(0);keys.clear();stickOff();ui();placeCard('日月潭','湖邊的這間老民宿，就是你的新家','點一下跳過','place first arrive',ARRIVE_STAY+1.6)}
/* 每一格由 update.js 呼叫，蓋過平常跟著人的鏡頭 */
function arriveCam(dt){if(!arrive)return;arrive.t+=dt;const way=ARRIVE_WAY.map(p=>p?p.map(v=>v*T):[S.x,S.y]);
 /* 減少動態效果：只停在湖上，時間到直接切回來 */
 if(arrive.t>=ARRIVE_STAY+(REDUCED?1:ARRIVE_GO))return arriveEnd();
 const q=REDUCED?0:clamp((arrive.t-ARRIVE_STAY)/ARRIVE_GO,0,1),long=way.slice(1).map((p,i)=>Math.hypot(p[0]-way[i][0],p[1]-way[i][1]));
 let left=q*q*(3-2*q)*long.reduce((a,b)=>a+b),i=0;while(i<long.length-1&&left>long[i])left-=long[i++];
 const k=left/long[i];cam.x=way[i][0]+(way[i+1][0]-way[i][0])*k;cam.y=way[i][1]+(way[i+1][1]-way[i][1])*k}
function arriveEnd(){const{done}=arrive;arrive=null;cam.x=S.x;cam.y=S.y;if(!$('sight').hidden)sightHide=clock;ui();if(done)done()}
/* 按什麼都是跳過，而且那一下不會變成走路或按到別的東西 */
for(const k of['pointerdown','keydown'])addEventListener(k,e=>{if(!arrive||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();e.stopPropagation();if(!e.repeat)arriveEnd()},true);

/* ── 玩家是誰 ── 櫃檯人員說的話，每句最多 40 字，不推測性別，也不假設有沒有朋友在線上。
   why 是 [玩家怎麼會想來, 櫃檯人員怎麼回] */
const ARRIVE_TALK={
 hello:k=>`${nick(k)}，你來啦！坐船過來累了吧？`,
 who:'窗外那片湖就是日月潭。這間老民宿空了好久，以後就交給你和朋友們了。',
 ask:'對了，你怎麼會想搬來湖邊？',
 why:[['想換個地方生活','那你來對地方了。早上看霧，晚上看星星，日子過得很慢。'],
  ['想把老房子變漂亮','太好了！牆壁、地板、家具都可以換，你慢慢弄。'],
  ['先住幾天再說','剛來的人都這樣說，後來都在這裡種起田了。']],
 go:'行李我先幫你收著。農會留了一塊田給你，出大門往南走就到，去打聲招呼吧。收成第一批米之後，農會會幫你登記成農夫，從見習農夫一路升到老師傅。',
 full:'行李我先幫你收著。你先到處走走，沿著湖走就是水社碼頭，認識一下這座湖。等農會有空的田，種出米就能登記成農夫。' /* 田都有人了 */
};
const arriveSay=s=>[STAFF,'櫃檯人員',s];
function arriveTalk(){if(!playing||open())return;const a=ARRIVE_TALK;npcAsk([a.hello(me),a.who,a.ask].map(arriveSay),a.why.map(([s,re])=>[s,()=>npcSay([re,fieldFull()?a.full:a.go].map(arriveSay))]),0)}
