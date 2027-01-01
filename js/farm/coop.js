'use strict';
/* ───────── 魚池鄉農會 ───────── 只寫名字，不畫標誌。走到門口按「農會」：接任務、交東西、借廚房、每天一張訂單 */
for(let y=0;y<3;y++)for(let x=0;x<6;x++)BLOCKS.push(at(COOP.x+x,COOP.y+y));
const coopDoor=()=>({x:(COOP.x+3)*T,y:(COOP.y+3.6)*T});
const coopNear=(px,py)=>px>(COOP.x-.3)*T&&px<(COOP.x+6.3)*T&&py>(COOP.y+2.9)*T&&py<(COOP.y+5)*T?{farm:1,word:'農會',use:()=>coopPage(),x:(COOP.x+3)*T,y:(COOP.y+1.6)*T,d:-9}:null;

/* ───────── 每天的訂單 ───────── 內容由日期和帳號算出來，不用傳；o 記的是哪一天交過 */
const ORDER_PAY=5,ORDERS=[{rice:6},{greens:6},{yam:6},{millet:5}];
const farmDay=()=>Math.floor((srv()+288e5)/864e5);
const orderOf=(k,day=farmDay())=>{let h=day*31;for(const c of k)h=(h*33+c.codePointAt(0))%1000003;return ORDERS[h%ORDERS.length]};
const haveAll=need=>{const{b}=farmOf(me);return Object.entries(need).every(([c,n])=>b[c]>=n)};
const spend=need=>{const{b}=farmOf(me);return Object.fromEntries(Object.entries(need).map(([c,n])=>[mine4('b',c),b[c]-n]))};
async function orderGive(){const f=farmOf(me),need=orderOf(me),day=farmDay();if(f.q<8||f.o===day||!haveAll(need))return false;
 if(!await farmSave({...spend(need),[mine4('x')]:f.x+ORDER_PAY,[mine4('o')]:day}))return false;coopPage(`謝謝，幫了大忙！拿到 ${ORDER_PAY} 點，明天再來看新的訂單。`);return true}

/* ───────── 視窗 ───────── 借用物品選單（house/item.js） */
let coopCard=null,coopTimes=0,farmRedo=()=>{};
const farmPageOpen=()=>$('item').open&&!!coopCard&&$('itemMore').children[0]===coopCard;
const farmStock=()=>{const{b}=farmOf(me),all=Object.keys(b).filter(c=>b[c]);return el('p',{className:'farmStock'},...(all.length?all.map(c=>el('span',{},cropIcon(c),`${CROPS[c].n} ${b[c]}`)):['還沒有收成的材料']))};
function coopPage(note=''){const f=farmOf(me),full=f.q===0&&fieldFull(),need=f.q===4?{rice:2}:f.q===6?{greens:4,yam:4}:null,day=farmDay(),order=orderOf(me),acts=[],off=(b,v)=>Object.assign(b,{disabled:!!v}),shut=fn=>()=>{$('item').close();fn()};
 if(f.q===0)acts.push(off(itemBtn('領一塊田',coopClaim,'go'),full));
 if(need)acts.push(off(itemBtn(`交${needText(need)}`,()=>questGive(f.q,need),'go'),!haveAll(need)));
 if(f.q>=8)acts.push(off(itemBtn(f.o===day?'今天的訂單交過了':`訂單：${needText(order)}，換 ${ORDER_PAY} 點`,orderGive,'go'),f.o===day||!haveAll(order)));
 if(f.q>=5)acts.push(itemBtn('借用廚房',shut(openKitchen)));
 const say=note||(full?'哎呀，田都有人了。有人太久沒來就會空出來，先幫別人澆澆水吧。':f.q<8?COOP_SAY[f.q]:COOP_IDLE[coopTimes++%COOP_IDLE.length]);
 coopCard=el('div',{className:'farmCard'},...(f.q<8?[el('b',{textContent:`任務 ${f.q+1}／8：${QUESTS[f.q].t}`})]:[]),farmStock(),...(f.x?[el('small',{textContent:`累積 ${f.x} 點。${hatNext(f.x)}`})]:[]));
 farmRedo=()=>coopPage(say);itemPage({n:'魚池鄉農會',c:null},say,[coopCard],acts);itemNow=null}
async function coopClaim(){const n=await fieldClaim();if(n<0){if($('item').open)coopPage(fieldFull()?'':'剛剛有人先領走了，請再按一次。');return}$('item').close()}
async function questGive(i,need){if(farmOf(me).q!==i||!haveAll(need))return false;if(!await farmSave({...spend(need),[mine4('q')]:i+1}))return false;$('item').close();questDone(i);return true}

/* ───────── 廚房 ───────── 和攤子共用視窗（lake/stalls.js、snacks.js），只是付的是材料（FOODS 的 need），不是錢 */
const KITCHEN={id:'kitchen',n:'農會廚房',food:Object.keys(FOODS).filter(t=>FOODS[t].need),say:['鍋子和鹽都在，材料要自己帶。','火已經生好了，想煮什麼？','煮好可以自己吃、送朋友，也能帶去派對。']};
const openKitchen=()=>openStall(KITCHEN);
const cookPoor=q=>{const{b}=farmOf(me),less=Object.entries(q.need).find(([c,n])=>b[c]<n);return farmOf(me).q<5?'農會的廚房還沒借你用':less?`${q.n}要${needText(q.need)}，你有 ${b[less[0]]} 份`:''};
/* 煮這道菜要一起寫進雲端的東西；第一次煮就完成最後一個任務。別的食物是空的 */
const cookMap=q=>q.need?{...spend(q.need),...(farmOf(me).q===7?{[mine4('q')]:8}:{})}:{};
/* 真的付：錢和材料都在同一次寫入 */
async function foodPay(q,map={}){const cook=cookMap(q),was=farmWas(cook),last=!!q.need&&farmOf(me).q===7;const ok=await pay(q.p,{...map,...cook});if(ok&&q.need){farmKeep(cook,was);if(last)questDone(7)}return ok}

/* ── 房子 ── 白牆綠屋頂，門口堆著米袋 */
const coopArt=lakeArt(100,72,r=>{const S='#f2f7fc';
 r(4,28,92,44,INK);r(5,29,90,42,'#e9dfc4');r(5,62,90,9,'#a7937a');for(let i=0;i<15;i++)r(5+i*6,62,1,9,'#8a775f');
 for(let i=0;i<20;i++){const e=20-i;r(e-1,9+i,102-e*2,1,INK);r(e,9+i,100-e*2,1,i%4===3?'#2f5f4a':'#4b8a66')}r(20,8,60,3,S);r(4,26,20,3,S);r(60,26,33,3,S);r(0,29,100,3,INK);r(1,29,98,1,'#6fb08a');
 r(22,14,56,13,INK);r(23,15,54,11,'#fbf0d2');r(23,24,54,2,'#d8c08a');for(const x of[29,38,47,56,65]){r(x,17,6,1,'#6b452e');r(x+2,16,1,8,'#6b452e');r(x,20,6,1,'#6b452e');r(x+1,23,4,1,'#6b452e')}
 r(38,38,24,34,INK);r(39,39,22,33,'#8a5d39');r(40,41,9,22,'#bfe0ee');r(51,41,9,22,'#bfe0ee');r(40,41,4,22,'#e4f4fa');r(51,41,4,22,'#e4f4fa');r(48,52,1,5,'#f0c96d');r(51,52,1,5,'#f0c96d');
 for(const x of[10,70]){r(x,38,20,16,INK);r(x+1,39,18,14,'#ffe2a0');r(x+10,39,1,14,'#8a5d39');r(x+1,45,18,1,'#8a5d39');r(x-1,54,22,3,INK);r(x,54,20,2,S)}
 for(const[x,y]of[[66,61],[78,61],[72,53]]){r(x,y,13,11,INK);r(x+1,y+1,11,9,'#efe3c2');r(x+1,y+1,11,2,'#fff8e4');r(x+4,y+5,5,2,'#c9484f')}
 r(8,60,16,12,INK);r(9,61,14,10,'#a9764a');r(9,61,14,1,'#d9a86f');for(const[x,c]of[[10,'#6fae5a'],[15,'#e0a94a'],[19,'#c9573f']]){r(x,57,4,4,INK);r(x+1,58,2,3,c)}});
LAMPS.push([(COOP.x+1)*T+4,(COOP.y+1)*T+4,'#ffb27a','bulb',0],[(COOP.x+5)*T-4,(COOP.y+1)*T+4,'#ffb27a','bulb',0]);
