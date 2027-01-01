'use strict';
/* ───────── 農會小貨車 ─────────
   院子和史萊姆荒地之間按一下就到，不用每次都開船。兩台：一台停在院子東邊，一台停在荒地入口前的空地。
   玄關櫃檯的選單和大地圖也能搭。只是把自己的位置換過去，沒有新的雲端欄位 */
const TRUCK_STOPS={
 farm:{at:[33,32],land:[34.9,34.7]}, /* at 是車子左上角那一格（佔 4×2 格，會擋路），land 是下車的位置（格） */
 camp:{at:[118,67],land:[119.9,69.6]}
};
for(const{at:[x,y]}of Object.values(TRUCK_STOPS))for(let i=0;i<4;i++)for(const j of[0,1])BLOCKS.push(at(x+i,y+j));
const truckSpot=id=>({x:TRUCK_STOPS[id].land[0]*T,y:TRUCK_STOPS[id].land[1]*T});
/* 現在為什麼不能搭，空白就是可以。和「過去參加派對」一樣 */
const truckNo=()=>S.z?'你倒下了，醒來再搭車':S.b?'先靠岸，下船之後再搭車':C?'先放下手上的東西':landPlan?'先把蓋房子的工具收起來':clock-hurtAt<CALM?`剛被史萊姆打到，先喘口氣，再等 ${Math.ceil(CALM-(clock-hurtAt))} 秒`:'';
const TRUCK_SAY={camp:'到荒地入口了，往南走就有史萊姆',farm:'回到農村了，大門就在旁邊'};
function truckGo(id){if(!playing)return false;const no=truckNo();if(no){toast(no);return false}
 endSpells(me);soon.length=0;held=false;near=null;const p=truckSpot(id);S.x=p.x+(whoNo(me)%5-2)*9;S.y=p.y; /* 一起搭車的人不要疊在一起 */S.tx=S.ty=undefined;S.dir=0;S.walk=0;cam.x=S.x;cam.y=S.y;ui();beat(true);toast(TRUCK_SAY[id]);return true}
/* 上車前由司機問，說清楚會到哪裡，選「出發」才走（專案主人要求的）。車子、櫃檯、大地圖都走這裡；說到一半被打到，truckGo 會再檢查一次 */
const DRIVER='~driver',TRUCK_ASK={ /* 最後一句要寫到哪裡，因為選項會和它一起出現 */camp:'要去打史萊姆啊？入口很安全，再往南走才有史萊姆，要回來就到入口找我。我載你到湖對岸的「荒地入口」，要出發嗎？',farm:'辛苦了。我載你回民宿大門外的「農村」，要出發嗎？'};
let driverShot='';
const driverFace=()=>{if(!driverShot){const[e,g]=mk(20,20),r=rect(g);r(5,5,10,11,INK);r(6,6,8,9,'#f0c39a');r(7,9,1,2,INK);r(12,9,1,2,INK);r(6,11,1,1,'#e89a86');r(13,11,1,1,'#e89a86');r(8,12,4,1,'#a9573f');r(5,2,10,5,INK);r(6,3,8,3,'#e8c873');r(6,5,8,1,'#c9573f');r(1,6,18,2,INK);r(2,6,16,1,'#f3dc96');r(3,15,14,5,INK);r(4,16,12,4,'#4b7fa8');r(8,15,4,2,'#fbf0d2');driverShot=e.toDataURL()}return driverShot};
function truckAsk(id){if(!playing)return;const no=truckNo();if(no)return toast(no);npcAsk([[DRIVER,'小貨車司機',TRUCK_ASK[id]]],[['出發',()=>truckGo(id)],['先不要']])}
/* 要去打史萊姆該往哪裡走：已經在小街那邊就直接走過去，在農村和民宿就是小貨車 */
const truckWay=()=>['wild','camp','ita','lot3'].includes(placeOf(me))?{x:(WILD.x+21)*T,y:(WILD.y+35)*T+8}:truckSpot('farm');
/* 目的地在湖的這一邊、人在小街或荒地時，先帶去搭車回來 */
const truckVia=p=>p&&p.x<LODGE*T&&!S.b&&['wild','camp','ita','lot3'].includes(placeOf(me))?{...truckSpot('camp'),back:true}:p;
/* 走到車子旁邊。由 core/update.js 找最近的東西時問 */
function truckNear(px,py){for(const id in TRUCK_STOPS){const[a,b]=TRUCK_STOPS[id].at,x=clamp(px,a*T,(a+4)*T),y=clamp(py,b*T,(b+2)*T),d=Math.hypot(px-x,py-y);
  if(d<24)return{truck:id,word:id==='farm'?'搭車去打怪':'搭車回農村',use:()=>truckAsk(id==='farm'?'camp':'farm'),x:(a+2)*T,y:b*T+2,d:d-30}}return null} /* 旁邊站著人也搭得到 */
/* 大地圖下面的按鈕：在荒地和對岸是回來，其他地方是過去 */
const truckAway=()=>S.x>=LODGE*T&&!S.b;
function truckMap(){const back=truckAway();$('mapGo').replaceChildren(itemBtn(back?'搭小貨車回農村':'搭小貨車去打史萊姆',()=>{const no=truckNo();if(no){$('mapGoNote').textContent=no;return}$('map').close();truckAsk(back?'farm':'camp')},'go'),...(back&&['wild','camp'].includes(placeOf(me))?[]:back?[itemBtn('搭小貨車去打史萊姆',()=>{const no=truckNo();if(no){$('mapGoNote').textContent=no;return}$('map').close();truckAsk('camp')})]:[]));$('mapGoNote').textContent=''}

/* ───────── 畫出來 ───────── 藍色的小貨車，車斗載著菜籃，車門只寫名字 */
const truckArt=lakeArt(66,42,r=>{const S='#f2f7fc';
 r(1,14,42,20,INK);r(2,15,40,18,'#4b7fa8');r(2,15,40,2,'#7fb0d0');for(let i=0;i<5;i++)r(4+i*8,19,1,12,'#386488');
 for(const[x,c,d]of[[4,'#6fae5a','#9fd08c'],[16,'#e0a94a','#f3d48a'],[28,'#c9573f','#ef8f7a']]){r(x,8,11,8,INK);r(x+1,11,9,4,'#a9764a');r(x+1,9,9,3,c);r(x+2,8,3,2,d);r(x+6,9,3,1,d)}
 r(42,4,22,30,INK);r(43,5,19,28,'#5b93bd');r(43,5,19,2,S);r(50,9,12,10,INK);r(51,10,10,8,'#bfe0ee');r(51,10,4,8,'#dff2f8');r(44,9,5,10,INK);r(45,10,3,8,'#9cc8da');
 r(44,21,16,9,'#4b7fa8');r(45,22,13,7,'#fbf0d2');r(47,24,3,3,'#3f7d5a');r(52,24,4,3,'#3f7d5a');r(60,22,3,4,INK);r(61,23,2,2,'#ffe9b8');r(61,29,4,4,INK);
 for(const x of[8,46]){r(x,29,12,12,INK);r(x+1,30,10,10,'#39404f');r(x+4,33,4,4,'#aab1c0')}r(0,33,64,2,INK)});
function truckItems(g,cx,cy){const list=[];for(const{at:[x,y]}of Object.values(TRUCK_STOPS)){const X=x*T-1-cx,Y=(y+2)*T-42-cy;if(X<-66||Y<-42||X>VW||Y>VH)continue;
  list.push({y:(y+2)*T-4,d(){g.fillStyle='#00000044';g.fillRect(X+2,Y+38,62,5);drawSnowy(g,truckArt,X,Y)}})}return list}
