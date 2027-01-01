'use strict';
/* ───────── 等米長大時去坐船 ─────────
   第一批米要等 3 分鐘，剛好夠坐船去玄光寺吃一顆茶葉蛋再回來。做到農會第 5 個任務（收成）、米還沒熟時，
   左上角的目標先換成這一段（core/tour.js 的 tourGoal 會問 tripGoal），吃完或米熟了就換回收成。
   不去也沒關係，不會存進雲端：有沒有吃過看這支裝置的 tasted（stalls.js） */
const TRIP_LEAST=3e4,TRIP_EAT='去對岸吃茶葉蛋'; /* 米剩不到幾毫秒就不叫人出門 */
const TRIP_SAY='水澆得真好！米還要一會兒才會熟，站著等多無聊。碼頭就在民宿東邊，坐船去對岸的玄光寺，吃顆阿嬤的茶葉蛋再回來吧。';
const TEMPLE=DOCKS.findIndex(d=>d.id==='temple'),dockMid=d=>{const{x,y,w,h}=DOCKS[d].deck;return{x:(x+w/2)*T,y:(y+h/2)*T}};
/* 在船上，或在坐船才到得了的岸上。荒地那邊有小貨車，不算 */
const TRIP_SHORE={temple:1,ita:2,lalu:3},tripOut=()=>!!S.b||Object.hasOwn(TRIP_SHORE,placeOf(me));
/* 現在該往哪裡、怎麼做。to 是要去第幾個碼頭；已經在那一邊的岸上就照 spot、how。still 是不用箭頭的時候 */
function tripWay(to,spot,how){const go=touch?'「坐船」':'空白鍵',off=touch?'「下船」':'空白鍵';
 if(S.b){const b=BOATS[S.b.n];return{to,spot:()=>dockMid(to),how:()=>boatDock(b)===to?`到了，按${off}上岸`:b.crew[0]!==me?`坐好，請船長開到${DOCKS[to].n}`:`往${to?'東南':'西北'}開，找${DOCKS[to].n}`}}
 const from=TRIP_SHORE[placeOf(me)]||0;if(from===to)return{spot,how};
 return{still:onPier,spot:()=>dockMid(from),how:()=>onPier()?`走到船邊，按${go}`:from?'走回碼頭坐船':`米還要 ${leftText(Math.max(0,rowLeft(me,riceRow())))}，碼頭在民宿東邊`}}
function tripGoal(){const f=farmOf(me);if(f.q!==4||f.b.rice>=2)return null;const i=riceRow(),row=rowOf(me,i);if(!row)return null;
 const ms=rowLeft(me,i,row),out=tripOut(),ate=!!tasted().egg,base={id:'trip',farm:4,sail:true};
 if(ate?!out:!out&&(ms<TRIP_LEAST||money<EGG_P))return null;
 if(ate)return{...base,t:ms>0?'坐船回民宿':'米熟了，坐船回去收',...tripWay(0)};
 const eggs=STALLS.find(s=>s.id==='eggs');return{...base,t:TRIP_EAT,...tripWay(TEMPLE,()=>({x:eggs.at[0]*T,y:eggs.at[1]*T}),()=>near&&near.word===eggs.word?`按${touch?`「${eggs.word}」`:'空白鍵'}`:'跟著箭頭，找冒著煙的攤子')}}
/* 幫忙澆完水（field.js）：農會的人提議出門走走。已經吃過、或米快熟了就不說 */
const tripTell=()=>{if(tripGoal())coopTell(TRIP_SAY)};
/* 這個帳號第一次吃茶葉蛋（stalls.js 的 eatFood） */
function tripDone(){if(farmStep()===4&&tripOut()&&tourOn())tourParty(TRIP_EAT,'')}
/* 在船上的箭頭：照船開得過去的水路（boat.js 的 boatWay）往前看，指向最遠還能直直開到的地方，才不會叫人撞上岸。每 0.4 秒算一次。
   回傳度數，已經到了就是 null */
let tripArrow={at:-9};
function tripTurn(to){const b=BOATS[S.b.n];if(boatDock(b)===to)return null;if(tripArrow.to===to&&clock-tripArrow.at<.4&&clock>=tripArrow.at)return tripArrow.turn;
 const m=boatWay(to,0),clear=(x,y)=>{const n=Math.ceil(Math.hypot(x-b.x,y-b.y)/8);for(let i=1;i<=n;i++)if(!boatFits(b.x+(x-b.x)*i/n,b.y+(y-b.y)*i/n))return false;return true};
 let x=b.x/T|0,y=b.y/T|0,go=dockMid(to);for(let n=1;;n++){const next=[[1,0],[0,1],[-1,0],[0,-1]].map(([i,j])=>[x+i,y+j]).find(([i,j])=>m[at(i,j)]<m[at(x,y)]);if(!next)break;[x,y]=next;
  if(n%3===0){const X=(x+.5)*T,Y=(y+.5)*T;if(n>3&&!clear(X,Y))break;go={x:X,y:Y}}}
 tripArrow={at:clock,to,turn:Math.round(Math.atan2(go.y-b.y,go.x-b.x)*12/Math.PI)*15};return tripArrow.turn}
