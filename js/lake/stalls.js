'use strict';
/* ───────── 攤子、咖啡店和紀念品店 ─────────
   玄光寺、伊達邵和二區東邊可以買東西的地方，共用一個視窗（#stall）。船上的「買茶葉蛋」也開這個視窗，只賣蛋。
   ・吃的（FOODS）：每一樣都可以自己吃、送給好友、帶回民宿或自己的家，見 snacks.js。hue 是帶回民宿時盤子的顏色
     自己吃：血補滿、說一句話，沒有戰鬥加成。別人看得到，用 people 原本的 e 傳
     「~食物代號.第幾句＋兩個亂碼＋角色」，和看風景一樣，不會多傳一次。代號只能小寫英文，不能和 SHORE_TALK 的地區同名
   ・紀念品（GOODS 裡有 only 的）：買了直接寄回民宿（玄關附近）或自己在空地蓋的房子；沒有地方放就不能買
   吃過哪些只存在這支裝置（store 的 tasted），每個帳號分開記；eggs 是這支裝置一共買過幾顆蛋，照舊累計。
   店面的圖：紀念品店在這個檔案最後，咖啡店在 cafe.js，小吃攤在 snacks.js。
   食物代號也是家具和禮物的代號，上線後不能改 */
const mugArt=(r,c,top)=>{r(2,5,10,9,INK);r(12,6,3,1,INK);r(14,7,1,4,INK);r(12,11,3,1,INK);r(3,6,8,7,c);r(3,6,8,2,top);r(3,8,1,5,'#ffffff88');r(1,13,12,2,INK);r(2,13,10,1,'#d8cdb6');r(5,1,1,3,'#dfe9ff');r(8,0,1,3,'#dfe9ff')};
const FOODS={
 egg:{n:'阿嬤香菇茶葉蛋',kind:'egg',p:EGG_P,hue:0,v(r){r(4,4,8,10,INK);r(5,3,6,12,INK);r(3,6,10,6,INK);r(5,4,6,10,'#a8683a');r(4,6,8,6,'#a8683a');r(5,5,3,3,'#d39a63');r(8,4,1,4,'#6b3d20');r(6,8,5,1,'#6b3d20');r(6,9,1,4,'#6b3d20');r(10,9,1,3,'#6b3d20')}},
 tofu:{n:'滷豆乾',kind:'bite',p:8,hue:7,v(r){for(const[x,y]of[[1,7],[8,7],[4,1]]){r(x,y,8,7,INK);r(x+1,y+1,6,2,'#c98a55');r(x+1,y+3,6,3,'#8a5430');r(x+2,y+1,2,1,'#e0b07c');r(x+5,y+4,1,1,'#5c3218')}r(11,1,2,1,'#5a9c62');r(6,2,3,1,'#5a9c62');r(0,13,16,3,INK);r(1,14,14,1,'#dfe3ea')}},
 douhua:{n:'熱豆花',kind:'sweet',p:12,hue:6,v(r){r(1,6,14,4,INK);r(2,9,12,5,INK);r(4,13,8,2,INK);r(2,7,12,2,'#fbf4e4');r(3,9,10,4,'#4b7fc4');r(4,12,8,2,'#2f4a7a');r(3,5,5,3,'#fffaf0');r(8,4,5,4,'#fffaf0');r(5,6,2,1,'#c98a4a');r(9,6,2,1,'#c98a4a');r(5,1,1,2,'#dfe9ff');r(10,0,1,2,'#dfe9ff')}},
 shroom:{n:'炭烤香菇串',kind:'bite',p:10,hue:3,v(r){r(7,0,2,16,INK);for(const y of[1,6,11]){r(2,y+1,12,4,INK);r(4,y,8,5,INK);r(3,y+2,10,1,'#8a5a38');r(4,y+1,8,2,'#a9764a');r(5,y+1,3,1,'#d8ae7f');r(6,y+3,4,1,'#f0dcb0')}}},
 kingshroom:{n:'酥炸杏鮑菇',kind:'bite',p:15,hue:2,v(r){for(const[x,y]of[[2,3],[6,1],[10,3],[4,4],[8,4]]){r(x,y,4,6,INK);r(x+1,y+1,2,4,'#e8b04a')}r(2,7,12,8,INK);r(3,8,10,6,'#f4efe2');for(const x of[4,8,12])r(x,8,1,6,'#d9434f')}},
 soup:{n:'香菇雞湯',kind:'soup',p:25,hue:1,v(r){r(1,5,14,5,INK);r(2,9,12,4,INK);r(4,12,8,3,INK);r(2,6,12,3,'#e0a94a');r(3,9,10,3,'#c9484f');r(5,12,6,2,'#8a2b35');r(4,6,4,2,'#8a5a38');r(5,6,2,1,'#c9955c');r(9,6,3,2,'#fbe6c0');r(5,1,1,3,'#dfe9ff');r(8,0,1,3,'#dfe9ff');r(11,1,1,3,'#dfe9ff')}},
 blacktea:{n:'熱紅茶',kind:'drink',p:8,hue:0,v(r){mugArt(r,'#fbf0d2','#a8442a')}},
 milktea:{n:'紅茶鮮奶',kind:'drink',p:15,hue:6,v(r){r(8,0,2,6,INK);r(8,0,1,5,'#d9434f');r(2,4,12,3,INK);r(3,5,10,1,'#fff');r(3,6,10,9,INK);r(4,7,8,7,'#d8a478');r(4,7,8,2,'#fbf0d2');r(5,10,1,3,'#ecc9a4');r(6,10,4,3,'#a8553a')}},
 teacake:{n:'紅茶蛋糕',kind:'sweet',p:20,hue:5,v(r){r(2,4,12,10,INK);r(3,5,10,8,'#c98a5a');r(3,5,10,2,'#fffaf0');r(3,9,10,1,'#fbf0d2');r(4,11,2,1,'#8a5430');r(9,11,2,1,'#8a5430');r(7,1,4,4,INK);r(8,2,2,2,'#d9434f');r(0,13,16,2,INK);r(1,13,14,1,'#dfe3ea')}},
 latte:{n:'熱拿鐵',kind:'drink',p:18,hue:3,v(r){mugArt(r,'#e8e4dc','#c98f5e');r(5,6,1,1,'#fff6e4');r(7,6,1,1,'#fff6e4');r(5,7,3,1,'#fff6e4')}},
 cocoa:{n:'熱可可',kind:'drink',p:15,hue:7,v(r){mugArt(r,'#c9484f','#5a3020');r(4,5,3,2,'#fff');r(7,6,3,1,'#fff');r(6,4,2,2,'#ffd0da')}},
 cinnamon:{n:'肉桂捲',kind:'sweet',p:22,hue:4,v(r){r(2,3,12,11,INK);r(1,5,14,7,INK);r(3,4,10,9,'#d99a55');r(2,6,12,5,'#d99a55');r(4,5,8,1,'#8a4a24');r(4,5,1,6,'#8a4a24');r(4,11,8,1,'#8a4a24');r(11,7,1,5,'#8a4a24');r(6,7,5,1,'#8a4a24');r(6,7,1,3,'#8a4a24');r(6,9,3,1,'#8a4a24');r(3,4,4,1,'#fff6e4');r(9,6,3,1,'#fff6e4');r(5,10,1,2,'#fff6e4');r(8,8,2,1,'#fff6e4')}},
 cheesecake:{n:'重乳酪蛋糕',kind:'sweet',p:25,hue:1,v(r){for(let i=0;i<6;i++)r(9-i*1.4|0,3+i,6+(i*1.4|0),1,INK);r(1,8,14,6,INK);for(let i=0;i<5;i++)r(10-i*1.6|0,4+i,4+(i*1.6|0),1,'#fff1c4');r(2,9,12,3,'#fbe09a');r(2,12,12,1,'#a8683a');r(10,1,3,4,INK);r(11,2,1,2,'#d9434f');r(0,14,16,2,INK);r(1,14,14,1,'#dfe3ea')}},
 quiche:{n:'野菇鹹派',kind:'bite',p:20,hue:3,v(r){r(1,7,14,6,INK);r(3,5,10,3,INK);r(4,6,8,2,'#f0c96d');r(2,8,12,2,'#f0c96d');r(4,7,2,1,'#8a5a38');r(9,6,2,1,'#8a5a38');r(7,8,3,1,'#5a9c62');r(12,8,1,1,'#8a5a38');r(2,10,12,2,'#c98a4a');for(let i=0;i<6;i++)r(2+i*2,10,1,2,'#8a5d39');r(0,13,16,2,INK);r(1,13,14,1,'#dfe3ea')}},
 /* 伊達邵碼頭的小吃。名字是專案主人指定的，不要改 */
 mochi:{n:'小米烤麻糬',kind:'snack',p:15,hue:3,v(r){for(const[x,y]of[[5,1],[1,7],[8,7]]){r(x+1,y,5,8,INK);r(x,y+1,7,6,INK);r(x+1,y+1,5,6,'#f4cf6a');r(x+1,y+1,3,2,'#fff0b0');r(x+2,y+3,3,2,'#b9692a');r(x+4,y+5,2,1,'#c98a3a');r(x+1,y+5,1,1,'#fff6d8')}r(0,14,16,2,INK);r(1,14,14,1,'#5a9c62')}},
 fishsoup:{n:'劉家總統魚羹',kind:'snack',p:35,hue:4,v(r){r(0,5,16,5,INK);r(1,9,14,4,INK);r(4,12,8,3,INK);r(1,6,14,3,'#e6b96a');r(2,9,12,3,'#f4efe2');r(2,10,12,1,'#4b7fc4');r(5,12,6,2,'#d8d2c4');r(3,5,5,3,INK);r(4,5,3,2,'#fff');r(8,6,4,2,'#fffaf0');r(12,6,2,1,'#5a9c62');r(7,7,2,1,'#5a9c62');r(2,7,1,1,'#d9774a');r(5,0,1,3,'#dfe9ff');r(8,1,1,3,'#dfe9ff');r(11,0,1,3,'#dfe9ff')}},
 eelstick:{n:'杜啦！白鰻棍',kind:'snack',p:40,hue:1,v(r){r(0,13,4,3,INK);r(1,13,2,2,'#d9a860');for(let i=0;i<11;i++)r(1+i,10-i,5,5,INK);r(10,0,6,6,INK);for(let i=0;i<10;i++){r(2+i,11-i,3,3,'#fbf3dc');r(4+i,13-i,1,1,'#dcae5c')}r(11,1,4,4,'#fbf3dc');for(const[x,y]of[[3,11],[5,10],[6,8],[8,7],[9,5]])r(x,y,1,1,'#c98a3a');r(12,2,1,2,INK);r(14,3,1,1,'#d9786a');r(6,5,3,2,INK);r(7,6,1,1,'#fbf3dc')}},
 teaice:{n:'紅茶冰淇淋',kind:'snack',p:20,hue:6,v(r){r(7,0,2,2,INK);r(5,1,6,4,INK);r(3,4,10,4,INK);r(2,6,12,3,INK);r(7,1,2,1,'#d9a070');r(6,2,4,2,'#b9714a');r(4,5,8,2,'#b9714a');r(3,7,10,1,'#9a5636');r(6,2,2,1,'#e6b48a');r(4,5,4,1,'#e6b48a');r(3,7,3,1,'#c98a5a');for(let i=0;i<4;i++){r(3+i,9+i*2-(i?1:0),10-i*2,2,INK);r(4+i,9+i*2-(i?1:0),8-i*2,2,i%2?'#c9853a':'#e8b05a')}r(7,15,2,1,INK)}},
 guabao:{n:'東東刈包',kind:'snack',p:30,hue:0,v(r){r(2,2,12,5,INK);r(0,4,16,9,INK);r(2,12,12,2,INK);r(3,3,10,3,'#fffaf0');r(1,5,14,2,'#fffaf0');r(3,3,4,1,'#fff');r(1,7,14,1,'#e6dcc8');r(1,8,14,1,'#8a4a24');r(2,8,4,1,'#b9643a');r(8,8,5,1,'#b9643a');r(3,9,3,1,'#5a9c62');r(7,9,2,1,'#d9b060');r(10,9,4,1,'#5a9c62');r(1,10,14,2,'#fffaf0');r(3,12,10,1,'#e6dcc8');r(1,9,2,1,'#d9b060')}},
 /* 農會廚房：need 是材料，不花錢（farm/coop.js） */
 riceball:{n:'飯糰',kind:'farm',p:0,need:{rice:2},hue:0,v(r){r(6,1,4,3,INK);r(4,3,8,4,INK);r(2,6,12,5,INK);r(1,9,14,6,INK);r(7,2,2,2,'#fff');r(5,4,6,3,'#fff');r(3,7,10,4,'#fffaf0');r(2,10,12,4,'#fffaf0');r(5,10,6,5,'#26352f');r(4,7,2,1,'#e4dccb');r(10,8,2,1,'#e4dccb');r(7,6,2,2,'#d9434f')}},
 stirgreens:{n:'炒青菜',kind:'farm',p:0,need:{greens:3},hue:5,v(r){r(0,9,16,5,INK);r(3,13,10,2,INK);r(1,10,14,3,'#fff');r(4,13,8,1,'#cfd6e0');r(2,5,12,6,INK);r(4,3,8,3,INK);r(3,6,10,4,'#3f8a4a');r(5,4,6,3,'#5fb84f');r(4,7,3,1,'#9fe07f');r(9,6,3,1,'#9fe07f');r(7,8,2,2,'#eef6dc');r(11,8,1,2,'#eef6dc');r(6,5,2,1,'#fff6d0');r(6,0,1,2,'#dfe9ff');r(10,0,1,2,'#dfe9ff')}},
 bakedyam:{n:'烤地瓜',kind:'farm',p:0,need:{yam:3},hue:2,v(r){r(2,5,12,8,INK);r(0,7,16,5,INK);r(1,8,14,3,'#a8485a');r(3,6,10,6,'#a8485a');r(6,5,7,5,INK);r(7,5,5,4,'#ffc24a');r(7,5,3,2,'#ffe28a');r(3,7,2,1,'#d97a80');r(3,13,10,2,INK);r(4,13,8,1,'#e6dcc8');r(6,1,1,3,'#dfe9ff');r(9,0,1,3,'#dfe9ff')}},
 milletsoup:{n:'小米粥',kind:'farm',p:0,need:{millet:3},hue:3,v(r){r(1,5,14,5,INK);r(2,9,12,4,INK);r(4,12,8,3,INK);r(2,6,12,3,'#f2cf62');r(3,9,10,3,'#7f5a3a');r(5,12,6,2,'#5c3f28');for(const[x,y]of[[4,6],[7,7],[10,6],[12,7]])r(x,y,1,1,'#fff1b0');r(6,7,1,1,'#d99a3a');r(9,7,1,1,'#d99a3a');r(5,1,1,3,'#dfe9ff');r(9,0,1,3,'#dfe9ff')}},
 teajelly:{n:'紅茶凍',kind:'farm',p:0,need:{tea:3},hue:6,v(r){r(1,12,14,3,INK);r(2,12,12,2,'#fff');r(3,3,10,10,INK);r(4,4,8,8,'#a8442a');r(4,4,8,2,'#d9774a');r(5,7,1,4,'#e89a6a');r(10,8,1,3,'#7f2f1c');r(5,1,6,4,INK);r(6,2,4,2,'#fffaf0');r(7,1,3,1,'#6fae5a')}}
};
const foodCost=q=>q.need?needText(q.need):`${q.p} 枚`;
for(const id in FOODS)FOODS[id].img=lakeArt(16,16,FOODS[id].v);

/* 可以買東西的地方。at 站在哪裡買（格，小地圖也用）、word 按鈕上的字、tip 提示箭頭指哪裡（點）、
   food 賣哪些吃的、gift 賣哪一種紀念品（GOODS 的 only）、say 店裡的人說的話 */
const STALLS=[
 {id:'eggs',n:'阿嬤的茶葉蛋攤',place:'temple',at:[59.8,68.5],tip:[59*T+2,66*T],word:'買茶葉蛋',food:['egg','tofu','douhua'],say:['鍋子從早上滷到現在，阿嬤說不急，慢慢挑。','阿嬤說天氣冷，吃飽一點再走。']},
 {id:'giftlake',n:'看湖紀念品店',place:'temple',at:[58.6,76.7],tip:[58.4*T,73.2*T],word:'買紀念品',gift:'temple',say:['每一樣都寫著「易碎」，連木頭的也寫。','店裡最貴的是窗外那片湖，可惜不能包起來。']},
 {id:'snacks',n:'碼頭小吃攤',place:'ita',at:[102.5,61.6],tip:[102.5*T,56.8*T],word:'買小吃',food:['mochi','teaice','guabao','fishsoup','eelstick'],say:['老闆說自己吃、送人、帶回民宿都可以，三種各來一份更好。','剛下船的先暖暖手，老闆說看著看著就會餓了。']},
 {id:'mushroom',n:'烤香菇攤',place:'ita',at:[113,56.6],tip:[113*T,55.6*T],word:'買香菇',food:['shroom','kingshroom','soup'],say:['香味不用錢，深呼吸三次算一份。想吃的要付錢。','老闆說烤好了會叫你，這次是醒著說的。']},
 {id:'tea',n:'紅茶攤',place:'ita',at:[119,56.6],tip:[119*T,55.6*T],word:'買紅茶',food:['blacktea','milktea','teacake'],say:['壺裡的茶一直是熱的，先暖暖手也可以。','老闆試喝太多，現在非常清醒。']},
 {id:'giftstreet',n:'燈籠街紀念品店',place:'ita',at:[127.6,54.7],tip:[127.6*T,51.2*T],word:'買紀念品',gift:'ita',say:['老闆說隨便看看，然後一直看著你看。','試坐、試搖、試聞都可以，試搬回家不行。']},
 {id:'cafe',n:'星巴克',place:'cafe',at:[49,82.7],tip:[49*T,77.4*T],word:'買咖啡',food:['latte','cocoa','cinnamon','cheesecake','quiche'],gift:'cafe',say:['店員說歡迎光臨，外面冷，先進來暖一下。','店員問你要寫什麼名字，然後寫錯了。','店員說最靠近暖氣的位子，從早上就有人在佔。']}
];
const STALL_NEAR=1.9; /* 離攤子幾格以內可以買 */
const giftsOf=s=>s.gift?Object.keys(GOODS).filter(t=>GOODS[t].only===s.gift):[];
/* 由 shore.js 的 shoreNear 呼叫 */
function stallNear(px,py){const a=STALLS.map(s=>({s,d:Math.hypot(px-s.at[0],py-s.at[1])})).sort((a,b)=>a.d-b.d)[0];
 return a.d<STALL_NEAR?{stall:a.s.id,word:choreFor(a.s.id)?'送東西':{back:'回去說',ask:'問事情'}[errandAt(a.s.id)]||a.s.word,use:()=>stallGreet(a.s),x:a.s.tip[0],y:a.s.tip[1],d:a.d*4}:null}

/* ───────── 買吃的 ───────── */
const tasted=()=>obj(obj(store.get().tasted)[me]),tasteSum=()=>`吃過 ${Object.keys(FOODS).filter(id=>tasted()[id]).length}／${Object.keys(FOODS).length} 種`;
let ateAt=-9,stallBusy=false;
/* 開著視窗時 toast 會被蓋住，所以寫在視窗裡 */
const stallTell=m=>{const e=$('stall').open?'stallNote':$('giftBox').open?'giftNote':$('bagBox').open?'bagNote':'';if(e)$(e).textContent=m;else toast(m)};
const stallPoor=q=>q.need?cookPoor(q):money<q.p?`${q.n}要 ${q.p} 枚，還差 ${q.p-money} 枚`:'',STALL_FAIL='沒有成功，一枚都沒有少，請再試一次';
async function buyFood(id){const q=FOODS[id];if(!playing||S.z||stallBusy)return false;
 if(clock-ateAt<3){stallTell('嘴巴還是滿的，先吞下去');return false}
 const poor=stallPoor(q);if(poor){stallTell(poor);return false}
 stallBusy=true;const ok=await foodPay(q);stallBusy=false;if(!playing)return ok;if(!ok){stallTell(STALL_FAIL);return false}
 toast((q.need?`${q.n}煮好了。`:`買到${q.n}，花 ${q.p} 枚。`)+eatFood(id));return true}
/* 真的吃下去：記一筆、補血、說話、讓別人看到。回傳接在提示後面的話。line 是第幾句，不填就輪流；2 以上是派對的台詞（social/party.js） */
function eatFood(id,line=-1){const q=FOODS[id];ateAt=clock;if(sightHide)sightHide=clock;for(const d of['stall','giftBox'])if($(d).open)$(d).close(); /* 關掉視窗才看得到自己在吃 */
 const was=tasted(),mine={...was,[id]:(was[id]|0)+1};store.set({tasted:{...store.get().tasted,[me]:mine}});if(id==='egg'&&!was.egg)tripDone();
 let n=Object.keys(FOODS).reduce((s,i)=>s+(FOODS[i].kind===q.kind?mine[i]|0:0),0);if(id==='egg'){n=(store.get().eggs|0)+1;store.set({eggs:n})}
 if(Math.ceil(hp)<full())fx.push({text:'血補滿了',color:'#9ff0a0',x:S.x,y:S.y-54,vy:-10,life:1.4});hp=full();
 const v=line<0?n%2:line;talked=`~${id}.${v}${Math.random().toString(36).slice(2,4).padEnd(2,'0')}${roleMark(me)}`;foodSay(me,id,v);beat();return eatFill(id)+'，'+(id==='egg'?`這是第 ${n} 顆`:tasteSum())}
/* 某個人吃東西：說一句話，手上的食物一口一口變少。別人吃的時候由 people.js、shore.js 叫 */
const bites={},BITE=.55; /* 幾秒咬一口，四口吃完 */
function foodSay(k,id,v,r=roleOf(k)){const q=FOODS[id],p=P[k],a=(v>1?PARTY_TALK.eat:id==='egg'?EGG_TALK:FOOD_TALK[id]||FOOD_TALK[q.kind])[r];if(!a||!p||!here(k))return;
 stopTalk(k);say(k,a[(v>1?v-2:v)%a.length],4.5);bites[k]={img:q.img,t:clock};
 if(!REDUCED)for(let i=0;i<8;i++)fx.push({c:i%2?'#a8683a':'#eef4fa',x:p.x+8,y:p.y-16,vx:(i-3.5)*11,vy:-30-i%3*9,g:90,life:.7})}
/* 畫在人的旁邊，由 shoreGlow 呼叫 */
function biteItems(g,cx,cy){for(const k in bites){const b=bites[k],p=P[k],n=Math.floor((clock-b.t)/BITE),eaten=n*4;if(!p||n>=4||n<0){delete bites[k];continue}
  const near=!REDUCED&&(clock-b.t)%BITE<BITE*.35?2:0;g.drawImage(b.img,0,eaten,16,16-eaten,Math.round(p.x-cx)+7-near,Math.round(p.y-cy)-24+eaten,16,16-eaten)}}

/* ───────── 買紀念品 ───────── */
/* 可以寄到哪些自己的家：[[第幾塊空地, 怎麼稱呼]]，有蓋房子就算，沒鋪地板也可以（專案主人：「買紀念品 食物 新增選項 可以放在自己的家」）。兩塊都有房子才寫是哪一塊 */
const mailHomes=()=>{const a=landHomes({yard:true});return a.map(z=>[z,a.length>1?`我的家（${PLOTS[z].n}）`:'我的家'])};
/* 每個地方現在寄不寄得到：[第幾塊, 稱呼, 不行的原因]，民宿排第一。mailWhy 把原因接成一段，原因都一樣就只說一次 */
const mailWays=(t,c)=>[[-1,'民宿'],...mailHomes()].map(([z,n])=>[z,n,mailPlan(t,c,z).why||'']);
const mailWhy=(ways,verb)=>{const a=ways.filter(w=>w[2]);return a.length===ways.length&&a.every(w=>w[2]===a[0][2])?a[0][2]:a.map(w=>`不能${verb}${w[1]}：${w[2]}。`).join('')};
const MAIL_TIP='在空地蓋了自己的房子，就能直接寄到自己的家。';
/* 寄一件東西回去會怎樣：不能寄就是 {why}，可以就是 {f 家具, x, y 寄到哪一格}。位置和買家具一樣：z 是 -1 就找民宿玄關附近的空位，不然是第幾塊空地的家 */
function mailPlan(t,c,z=-1){if(mineCount()>=LIMIT)return{why:`每個人最多放 ${LIMIT} 件家具，先回去退掉幾件吧`};const f=goods(t,c,'','new');f.k=me;if(z>=0&&!homeCells(z,f).length)return{why:'那裡沒有你蓋的房子'};
 const[x,y]=roomFor(f,z<0&&onLand()?-2:z);return problem(f,x,y)?{why:z<0?'玄關附近沒有空位了，先回民宿把東西搬開一點':'你的家沒有空位了，先回家把東西搬開一點'}:{f,x,y}}
/* 真的寄：花 cost 枚，extra 是要一起寫進雲端的東西。成功回傳寄到哪裡，失敗就當作沒寄 */
async function mailHome(t,c,cost,extra={},by=pay,z=-1){const{why,f,x,y}=mailPlan(t,c,z);if(why){stallTell(why);return false}
 const id='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),v={t,c,k:me,x,y,px:x,py:y,by:me,at:srv()};
 stallBusy=true;W.made[id]=v;layout();const ok=await by(cost,{...extra,['made/'+id]:{...v,at:NOW}});stallBusy=false;
 if(!ok){if(W.made[id]===v){delete W.made[id];layout()}stallTell(STALL_FAIL);return false}
 return z<0?'民宿的'+(ROOMS[look[at(x,y)]]?.[0]||'大門口'):`你在${PLOTS[z].n}的家`}
async function buyGift(t,c,z=-1){if(!playing||S.z||stallBusy||!GOODS[t].only||GOODS[t].dish)return false;const poor=stallPoor(GOODS[t]);if(poor){stallTell(poor);return false}
 const room=await mailHome(t,c,GOODS[t].p,{},pay,z);if(!room)return false;
 tourDid('buy');if($('stall').open){stallNow.pick='';stallPage(t)}stallTell(`${GOODS[t].n}寄到${room}了，回去可以搬到喜歡的地方`);return true}

/* ───────── 視窗 ───────── stallNow：在哪一攤、正在看哪一件紀念品、選了什麼顏色 */
let stallNow=null;const stallTimes={};
MENUS.push('stall');
/* 老闆先招呼，選了才打開商品（專案主人要求的 RPG 對話） */
function stallGreet(s){if(!playing||S.z||C||landPlan||open())return;if(choreFor(s.id))return lakeAsk(s.id,'這是農會要給我的嗎？',[['交給老闆',()=>choreGive(s.id)],[s.word,()=>openStall(s)],['先不用']]);const more=errandActs(s);if(more)lakeAsk(s.id,'要看看嗎？',[[s.word,()=>openStall(s)],...more,['聊聊',()=>lakeSay(s.id,lakeChat(s.id))],['先不用']])}
/* pick：直接打開某一樣（船上買蛋） */
function openStall(s,pick=''){if(!playing||S.z||C||landPlan||open())return;const n=stallTimes[s.id]=(stallTimes[s.id]??-1)+1;stallNow={s,pick,c:0,way:'',say:s.say[n%s.say.length]};$('stallNote').textContent='';stallPage();show('stall');stallFocus(0)}
const stallFocus=i=>{const a=$('stallGoods').querySelectorAll('button'),b=a.length?a[i]:$('stallActs').querySelectorAll('button:not([disabled])')[i];if(b)b.focus()};
const stallTurn=(pick,last)=>{stallNow.pick=pick;stallNow.way='';$('stallNote').textContent='';stallPage(last)};
/* last：剛剛看的那一件，回到清單時焦點放回去。重畫會丟掉焦點，所以視窗開著時都要還回去 */
function stallPage(last=''){const{s,pick}=stallNow,on=$('stall').open;$('stallTitle').textContent=s.n;$('stallPurse').replaceChildren(...price(money).childNodes);
 if(pick&&FOODS[pick]){foodPage();if(on)stallFocus(0);return}if(pick){giftPage();if(on)stallFocus(stallNow.c);return}
 const food=s.food||[],gifts=giftsOf(s),both=food.length&&gifts.length,shelf=(name,all)=>all.length?[...(both?[el('h3',{textContent:name})]:[]),el('div',{className:'goods'},...all)]:[];
 $('stallText').textContent=stallNow.say;$('stallActs').replaceChildren();
 $('stallMore').textContent=[food.length?`吃的喝的可以自己吃、放進背包、送給好友，帶回民宿或自己的家。${tasteSum()}。`:'',gifts.length?'紀念品只有這裡買得到，買了直接寄回民宿或自己的家。':''].join('');
 $('stallGoods').replaceChildren(...shelf('吃的喝的',food.map(foodTile)),...shelf('紀念品',gifts.map(giftTile)));if(on)stallFocus(Math.max(0,[...food,...gifts].indexOf(last)))}
function foodTile(id){const q=FOODS[id],b=tile(q.img,q.n,q.need?foodCost(q):q.p,()=>stallTurn(id));b.firstElementChild.style.width='48px';b.append(el('small',{textContent:tasted()[id]?'吃過了':'還沒吃過'}));return b}
const giftTile=t=>tile(goodsPic(t,GOODS[t].hue),GOODS[t].n,GOODS[t].p,()=>{stallNow.c=GOODS[t].hue;stallTurn(t)});
/* 看一件紀念品：大圖、選顏色、買 */
function giftPage(){const{pick:t,c}=stallNow,q=GOODS[t],img=goodsPic(t,c),pad=el('canvas',{width:img.width,height:img.height,className:'px'}),poor=stallPoor(q),ways=mailWays(t,c),home=ways.length>1,why=poor||mailWhy(ways,'寄到');
 pad.getContext('2d').drawImage(img,0,0);pad.style.width=img.width*3+'px';pad.setAttribute('aria-label',`${COLORS[c][0]}的${q.n}`);
 $('stallText').textContent=`${q.n}，${COLORS[c][0]}`;$('stallMore').textContent=why||(home?`一件 ${q.p} 枚，選要寄到哪裡。寄到了可以再搬。退掉可以拿回 ${back(q)} 枚。`:`買了會寄到民宿的玄關附近。退掉可以拿回 ${back(q)} 枚。${MAIL_TIP}`);
 $('stallGoods').replaceChildren(el('div',{className:'giftPad'},pad),hues(c,i=>{stallNow.c=i},()=>stallTurn(t)));
 $('stallActs').replaceChildren(...ways.map(([z,n,no])=>Object.assign(itemBtn(home?`寄到${n}`:`買下來，${q.p} 枚`,()=>buyGift(t,stallNow.c,z),z<0?'go':'alt'),{disabled:!!(poor||no)})),itemBtn('看別的',()=>stallTurn('',t)))}

/* ───────── 紀念品店的店面 ───────── 底部對齊路的北邊，擋住的格子原本就不能走，所以不會有人被關在裡面。
   招牌上畫禮物，窗裡一排排商品；c 棚子、dark 屋頂的暗色 */
const giftShopArt=(c,dark,wares)=>lakeArt(60,66,r=>{const S='#f2f7fc',G='#f0c96d';
 r(4,24,52,42,INK);r(5,25,50,40,'#a9764a');
 for(let i=0;i<12;i++){const e=12-i;r(e-1,13+i,62-e*2,1,INK);r(e,13+i,60-e*2,1,i%4?c:dark)}r(13,13,34,2,S);r(3,23,10,2,S);r(44,22,11,2,S);
 r(12,0,36,16,INK);r(13,1,34,14,'#fbf0d2');r(13,13,34,2,'#d8c08a');r(12,0,17,2,S);r(35,0,10,2,S);
 r(25,6,10,7,'#d9434f');r(24,5,12,3,'#ef8f8a');r(29,5,2,8,G);r(26,3,3,2,G);r(31,3,3,2,G);
 r(16,5,6,7,'#6fb0d8');r(16,9,6,3,'#2f6f8a');r(17,8,3,1,'#5a9c62');r(38,5,6,6,'#ff8a5a');r(39,4,4,1,INK);r(39,11,4,1,INK);r(39,5,1,6,'#ffe9b8');
 r(1,25,58,9,INK);for(let i=0;i<8;i++){const k=i%2?'#f4efe2':c;r(2+i*7,26,7,5,k);r(3+i*7,31,5,2,k)}r(1,24,24,2,S);r(38,24,16,2,S);
 r(8,34,44,19,INK);r(9,35,42,17,'#ffe2a0');r(9,35,42,3,'#fff1c4');r(9,42,14,1,'#8a5d39');r(37,42,14,1,'#8a5d39');
 wares.forEach((k,i)=>{const x=[10,15,19,38,43,47][i%6],y=i<6?37:44,h=3+(i*7)%3;r(x,y+5-h,4,h,INK);r(x+1,y+6-h,2,h-1,k)});
 r(25,38,10,8,INK);r(26,39,8,6,'#f0c8a0');r(25,36,10,4,INK);r(26,37,8,2,'#5a3a29');r(28,41,1,2,INK);r(31,41,1,2,INK);r(29,44,2,1,'#b3323e');r(24,45,12,8,INK);r(25,46,10,7,c);r(28,46,4,7,'#fbf0d2');
 r(5,51,50,15,INK);r(6,52,48,3,'#e0b67c');r(6,55,48,10,'#8a5d39');for(let i=0;i<4;i++){r(9+i*12,57,7,6,INK);r(10+i*12,58,5,4,['#fbf0d2','#d9566b','#fbf0d2','#5fa0a8'][i])}
 for(const x of[9,41]){r(x,46,8,6,INK);r(x+1,47,6,5,wares[x%5]);r(x+3,46,2,6,G)}
 for(const x of[0,53]){r(x+3,33,1,3,INK);r(x,35,7,10,INK);r(x+1,36,5,8,'#ff8a5a');r(x+2,36,1,8,'#fff3cf');r(x+2,45,3,2,'#d9434f')}});
for(const[x,y,art]of[[58.4*T|0,76*T,giftShopArt('#3f8a8c','#2c6466',['#b98452','#6fb0d8','#d9566b','#5a9c62','#f0c96d','#8a63b0','#fff','#c9484f','#4b7fc4','#e592a8','#9fd08c','#b98452'])],[127.6*T|0,54*T,giftShopArt('#8a63b0','#5f4080',['#5a9c62','#c9484f','#f0c96d','#a9764a','#ff8a5a','#9fd08c','#c9484f','#4b7fc4','#5a9c62','#fff','#e592a8','#f0c96d'])]]){
 SHORE_ART.push({at:[x,y],glow:[0,-22,120],img:art});for(const s of[-27,26])LAMPS.push([x+s,y-26,'#ffb27a','bulb',0])}
