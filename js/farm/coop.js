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
 if(!await farmSave({...spend(need),[mine4('x')]:f.x+ORDER_PAY,[mine4('o')]:day}))return false;coopTell(`謝謝，幫了大忙！拿到 ${ORDER_PAY} 點，明天再來看新的訂單。`);return true}

/* ───────── 田的視窗 ───────── 在 visit.js，借用物品選單（house/item.js） */
let coopCard=null,farmRedo=()=>{};
const farmPageOpen=()=>$('item').open&&!!coopCard&&$('itemMore').children[0]===coopCard;
const farmStock=()=>{const{b}=farmOf(me),all=Object.keys(b).filter(c=>b[c]);return el('p',{className:'farmStock'},...(all.length?all.map(c=>el('span',{},cropIcon(c),`${cropStock(c)} ${b[c]}`)):['還沒有收成的材料']))};

/* ───────── 農會的人 ───────── 像 RPG 一樣用對話框接任務、交東西（專案主人要求的）。東西不夠就只說還差多少，不給選項。
   選項會和最後一句一起出現，所以有選項時最後一句是問句 */
const CLERK='~clerk';let coopTimes=0,clerkShot='';
const clerkFace=()=>{if(!clerkShot){const[e,g]=mk(20,20),r=rect(g);r(4,3,12,13,INK);r(5,4,10,5,'#6b5a50');r(6,7,8,8,'#f0c8a4');r(5,7,1,5,'#6b5a50');r(14,7,1,5,'#6b5a50');r(6,9,3,3,INK);r(11,9,3,3,INK);r(9,10,2,1,INK);r(7,10,1,1,'#dff2f8');r(12,10,1,1,'#dff2f8');r(8,13,4,1,'#a9573f');r(3,15,14,5,INK);r(4,16,12,4,'#3f7d5a');r(8,15,4,2,'#fbf0d2');r(6,17,1,3,'#9fd08c');r(13,17,1,3,'#9fd08c');clerkShot=e.toDataURL()}return clerkShot};
const coopNeed=()=>({4:{rice:2},6:{greens:4,yam:4}})[farmOf(me).q]||null;
function coopTell(text,acts=[]){if(open())return toast(text);const q=farmOf(me).q,list=[[CLERK,q<8?`農會的人（任務 ${q+1}／8）`:'農會的人',text]];if(acts.length)npcAsk(list,[...acts,['先不用']]);else npcSay(list)}
const haveText=need=>`你現在有${needText(Object.fromEntries(Object.keys(need).map(c=>[c,farmOf(me).b[c]])))}。`;
function coopPage(){if(farmerGreet())return;const f=farmOf(me),need=coopNeed(),order=orderOf(me),more=f.q>=CHORE_FROM?[...choreActs(0),['換裝飾',()=>decoPage()],['借用廚房',openKitchen],farmerLv(me)?['看農夫證',farmerPage]:['看我的材料',coopStock],...choreActs(1)]:[];
 if(f.q===0)return fieldFull()?coopTell('哎呀，田都有人了。有人太久沒來就會空出來，先幫別人澆澆水吧。'):coopTell(COOP_SAY[0]+'要領一塊田嗎？',[['領一塊田',coopClaim]]);
 if(need)return haveAll(need)?coopTell(`東西都帶來了！要把${needText(need)}交給我嗎？`,[['交給農會',()=>questGive(f.q,need)],...more]):coopTell(COOP_SAY[f.q]+haveText(need)+(more.length?choreTalk()+'還要做什麼嗎？':''),more);
 if(f.q<8)return coopTell(COOP_SAY[f.q]+(more.length?choreTalk()+'還要做什麼嗎？':''),more);
 const n=coopTimes++,idle=(farmerLv(me)===RANKS.length?'老師傅，你來啦！':'')+(n%3===2?COOP_TRIP[(n/3|0)%COOP_TRIP.length]:COOP_IDLE[(n-(n/3|0))%COOP_IDLE.length]),[c]=Object.keys(order),job=`今天的訂單是${needText(order)}，換 ${ORDER_PAY} 點，你現在有 ${f.b[c]} 份。`;
 if(f.o===farmDay())return coopTell(idle+'今天的訂單交過了，明天再來看新的。'+choreTalk()+'還要做什麼嗎？',more);
 return haveAll(order)?coopTell(`${idle}${choreTalk()}今天的訂單要${needText(order)}，換 ${ORDER_PAY} 點，現在交嗎？`,[['交訂單',orderGive],...more]):coopTell(idle+job+choreTalk()+'還要做什麼嗎？',more)}
function coopStock(){const{b,x}=farmOf(me),all=Object.fromEntries(Object.entries(b).filter(([,n])=>n));coopTell((Object.keys(all).length?`你有${needText(all)}。`:'你還沒有收成的材料。')+`累積 ${x} 點，還有 ${decoSpare()} 點可以換裝飾。${hatNext(x)}。`)}
/* 做完一件，馬上接著說下一件 */
async function coopClaim(){const n=await fieldClaim();if(n>=0)coopTell(COOP_SAY[1]);else coopTell(fieldFull()?'哎呀，最後一塊剛剛被領走了。':'沒有領到，可能剛好有人先領走了。再跟我說一次就好。')}
async function questGive(i,need){if(farmOf(me).q!==i||!haveAll(need))return false;if(!await farmSave({...spend(need),[mine4('q')]:i+1}))return false;questDone(i);if(i===4&&!farmerLv(me))coopTell('謝謝！'+COOP_SAY[5]+'對了，要幫你登記成農夫嗎？',[['登記成農夫',farmerSign]]);else coopTell('謝謝！'+COOP_SAY[i+1]);return true}

/* ───────── 廚房 ───────── 和攤子共用視窗（lake/stalls.js、snacks.js），只是付的是材料（FOODS 的 need），不是錢 */
const KITCHEN={id:'kitchen',n:'農會廚房',food:Object.keys(FOODS).filter(t=>FOODS[t].need),say:['鍋子和鹽都在，材料要自己帶。','火已經生好了，想煮什麼？','煮好可以自己吃、送朋友，也能帶去派對。']};
/* 農會的人先說一句，聽完才打開 */
const openKitchen=()=>{const s=lakeWord('kitchen');if(s)npcSay([[CLERK,'農會的人',s]],()=>openStall(KITCHEN));else openStall(KITCHEN)};
const cookPoor=q=>{const{b}=farmOf(me),less=Object.entries(q.need).find(([c,n])=>b[c]<n);return farmOf(me).q<5?'農會的廚房還沒借你用':less&&CROPS[less[0]].lv>farmerLv(me)?`要先升上${RANKS[CROPS[less[0]].lv-1][0]}，才會種${CROPS[less[0]].n}`:less?`${q.n}要${needText(q.need)}，你有 ${b[less[0]]} 份`:''};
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
