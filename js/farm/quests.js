'use strict';
/* ───────── 農會的任務 ─────────
   farms 的 q 是做完幾個，所以 QUESTS[q] 就是現在這一個。做事的地方在 field.js、coop.js，做完那一刻把 q 和別的東西一起寫進雲端，再叫 questDone。
   t 目標、got 做完說什麼、spot 要去哪裡、how 一句怎麼做。左上角的小框（core/tour.js）會直接拿來用 */
const rowSpot=i=>{const q=FIELDS[fieldOf(me)];return q?{x:(q.x+1+i*2)*T,y:(q.y+2.5)*T}:coopDoor()};
const act4=word=>near&&near.word===word?`按${touch?`「${word}」`:'空白鍵'}`:'';
const riceRow=()=>Math.max(0,[0,1,2].findIndex(i=>rowOf(me,i))); /* 第一批米種在哪一壟 */
const tapHow=()=>farmJob&&farmJob.sec?'站著別走開，進度條跑完就好':touch?'連續點畫面，不要停':'連續按空白鍵，不要停';
/* 第 7 個任務還缺哪幾種；田裡的那一種還要幾毫秒，-1 是沒有種 */
const cropLack=()=>['greens','yam'].filter(c=>farmOf(me).b[c]<4),cropWait=c=>{const a=[0,1,2].filter(i=>rowOf(me,i)&&CROPS[rowOf(me,i).c].gives===c).map(i=>rowLeft(me,i));return a.length?Math.min(...a):-1};
const QUESTS=[
 {t:'到農會領一塊田',got:'領到一塊田了！跟著箭頭去看看',spot:coopDoor,how:()=>act4('農會')||(placeOf(me)==='lodge'?touch?'拖曳畫面，往南出大門':'方向鍵走路，往南出大門':'農會有一塊地要給你')},
 {t:'拔掉田裡的雜草',got:'草都拔光了，整塊田都能種',spot:()=>rowSpot(0),how:()=>farmJob?tapHow():act4('拔草')||'跟著箭頭，到自己的田'},
 {t:'種下第一批米',got:'種好了！3 分鐘後就能收',spot:()=>rowSpot(0),how:()=>act4('播種')||'走進自己的田'},
 {t:'幫忙澆一次水',got:'學會幫忙了！幫別人澆水會拿到點數',spot:()=>({x:(DEMO.x+3)*T,y:(DEMO.y+2.5)*T}),how:()=>act4('幫忙澆水')||'示範田或別人的田都可以'},
 {t:'收成，交 2 份米給農會',got:'廚房借你用了，也能接農會的小工作拿點數',
  spot:()=>farmOf(me).b.rice>=2?coopDoor():rowSpot(riceRow()),how(){if(farmOf(me).b.rice>=2)return act4('農會')||'把米拿到農會';const i=riceRow(),row=rowOf(me,i);if(!row)return act4('播種')||'再種一次米';const ms=rowLeft(me,i);return farmJob?tapHow():ms>0?`還要 ${leftText(ms)}，先到處逛逛`:act4('收成')||'米熟了，快去收'}},
 {t:'幫農會開墾三個地方',got:'開墾完成，拿到第一批地瓜的種子，3 分鐘就熟',spot(){const i=clearLeft()[0],c=CLEARS[i],o=PARTS[i]&&partNext(i,S.x,S.y);if(o)return{x:o.x,y:o.y};return c?{x:(c.x+3)*T,y:(c.y+2.5)*T}:coopDoor()},how(){const a=clearLeft();return farmJob?tapHow():near&&a.some(i=>CLEARS[i].word===near.word)?act4(near.word):`還有：${a.map(i=>CLEARS[i].word+(PARTS[i]?' '+PARTS[i].left(partsLeft(i).length):'')).join('、')}`}},
 {t:'交青菜和地瓜各 4 份',got:'拿到小米的種子了',spot(){if(haveAll({greens:4,yam:4}))return coopDoor();for(let i=0;i<ROWS;i++){const row=rowOf(me,i);if(row?rowLeft(me,i,row)<=0:cropLack().some(c=>cropWait(c)<0))return rowSpot(i)}return null},how(){if(farmJob)return tapHow();const{b}=farmOf(me),a=cropLack(),sowNow=a.filter(c=>cropWait(c)<0),ripe=a.some(c=>cropWait(c)===0),s=`青菜 ${Math.min(4,b.greens)}／4，地瓜 ${Math.min(4,b.yam)}／4。`;return s+(!a.length?'拿到農會':ripe?'熟了，快去收':sowNow.length?`去種${sowNow.map(c=>CROPS[c].n).join('和')}`:`還要 ${leftText(Math.min(...a.map(cropWait)))}`)}},
 {t:'用農會的廚房煮一道菜',got:'田邊有稻草人了，農會每天也有訂單',spot:coopDoor,how:()=>act4('農會')||'自己吃、送朋友都可以'}
];
const farmStep=()=>farmOf(me).q;
function questDone(i){const q=QUESTS[i];if(!q)return;tourParty(q.t,i===QUESTS.length-1?'農會的任務都完成了！':'');toast(q.got)}
/* 給 tour.js：現在該做的農會任務；田都滿了就沒有 */
const farmGoal=()=>{const q=farmStep();return q>=QUESTS.length||q===0&&fieldFull()?null:{...QUESTS[q],id:'farm'+q,farm:q}};
