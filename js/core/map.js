'use strict';
/* ───────── 地圖與家具（和三分鐘停電同一間民宿） ───────── */
const MW=42,MH=46,YARD=29,floor=new Uint8Array(MW*MH),at=(x,y)=>y*MW+x;
/* 1 木地板 2 廚房磚 3 走廊地毯 4 房間地毯 5 露台木棧板 6 湖水 7 門口石板 8 草地 9 泥土路。YARD 這一列以下是戶外 */
const ROOMS=[['廚房',2,3,12,11,2],['客廳',14,3,27,11,1],['器材室',29,3,39,11,1],['走廊',2,14,39,16,3],['客房',2,19,12,26,4],['玄關',14,19,27,26,1],['露台',29,19,39,22,5]];
const carve=(x0,y0,x1,y1,f)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)floor[at(x,y)]=f};
ROOMS.forEach(r=>carve(...r.slice(1)));
[[8,12,9,13,3],[20,12,21,13,3],[33,12,34,13,3],[6,17,7,18,3],[20,17,21,18,3],[33,17,34,18,3],[13,8,13,9,1],[28,8,28,9,1],[28,21,28,22,5]].forEach(d=>carve(...d));
carve(28,23,41,29,6);carve(1,29,27,29,8);carve(1,30,40,44,8);carve(20,27,21,28,7);carve(20,29,21,36,9);carve(9,36,33,37,9);
const TREES=[[3,36],[9,34],[16,33],[25,32],[23,39],[29,39],[30,36],[37,37],[9,42]],GATE=[21,YARD+1];

/* 家具：[id,名稱,x,y,寬,深,立面高,沒東西時的描述] */
const FURN=[
 ['fridge','冰箱',2,3,2,1,20,'野菜、野菜，還有野菜。'],
 ['counter','流理台',4,3,3,1,10,'碗盤洗得很乾淨。'],
 ['stove','瓦斯爐',7,3,2,1,10,'鍋子還是溫的。'],
 ['cupboard','碗櫃',10,3,2,1,20,'十一個杯子，一個都沒少。'],
 ['dining','餐桌',4,8,3,2,6,'只剩幾根竹筷。'],
 ['books','書櫃',14,3,2,1,20,'整排都是日月潭旅遊指南。'],
 ['tv','電視',19,3,3,1,12,'停電了，螢幕只照出你的臉。'],
 ['sofa','沙發',19,7,3,1,8,'縫隙裡已經沒有硬幣了。'],
 ['buffet','派對餐桌',25,7,2,2,6,'小米甜甜圈只剩糖粉。'],
 ['plant1','盆栽',27,3,1,1,12,'是真的植物，不是人假扮的。'],
 ['shelf','器材架',29,3,2,1,20,'鏡頭按焦段排好，順序沒亂。'],
 ['drybox','防潮箱',33,3,2,1,16,'箱門敞開，放記憶卡的位置是空的。'],
 ['stand','燈架',38,3,1,1,18,'補光燈還有餘溫，可惜沒電。'],
 ['desk','修圖桌',37,8,2,1,10,'便利貼寫著「液化不要開太大」。'],
 ['props','道具箱',30,9,2,1,8,'滿滿的假髮和道具，分類得很整齊。'],
 ['plant2','盆栽',2,14,1,1,12,'葉子有點乾，該澆水了。'],
 ['vanity','化妝台',2,19,2,1,16,'粉底有十一種色號。'],
 ['wardrobe','衣櫃',10,19,2,1,22,'衣服照顏色掛好，像彩虹。'],
 ['bed1','床',2,22,2,3,4,'枕頭底下什麼都沒有。'],
 ['bed2','床',10,22,2,3,4,'被子還是熱的，有人剛起床。'],
 ['luggage','行李箱',8,25,1,1,8,'只住一晚，帶了七套衣服。'],
 ['shoes','鞋櫃',14,19,3,1,12,'鞋子全部朝外，隨時可以跑。'],
 ['router','路由器',25,19,2,1,10,''],
 ['reception','登記櫃台',16,23,3,1,10,'住宿登記表：三間四人房。'],
 ['gacha','扭蛋機',18,19,1,1,16,''],
 ['umb','雨傘桶',23,19,1,1,6,'說好不會下雨，結果下雪了。呱呱說不關他的事。'],
 ['deck','露台桌',30,20,1,1,6,'一壺紅茶，已經涼了。'],
 ['scope','望遠鏡',39,20,1,1,12,'對岸沒下雪，只有這裡在下。福委會租了造雪機。']
].map(([id,n,x,y,w,d,e,t])=>({id,n,x,y,w,d,e,t}));
/* 整間民宿的資料：people 位置、msgs 留言、items 搬過的原有家具、made 買來的家具、styles 房間樣式、wallet 錢包、slimes 被打倒的史萊姆、levels 經驗和加點、land 玩家蓋的房子、notes 字條、chat 公共頻道 */
const W={people:{},msgs:{},items:{},made:{},styles:{},wallet:{},slimes:{},levels:{},land:{},chat:{},notes:{}};
const obj=v=>v&&typeof v==='object'?v:{};
const solid=new Uint8Array(MW*MH),DOOR=[21,24];
FURN.forEach(f=>{f.hx=f.x;f.hy=f.y});
const F=Object.fromEntries(FURN.map(f=>[f.id,f]));
const tiles=(f,x=f.x,y=f.y)=>{const a=[];for(let j=0;j<f.d;j++)for(let i=0;i<f.w;i++)a.push([x+i,y+j]);return a};
const walk=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&floor[at(x,y)]&&floor[at(x,y)]!==6;
/* 依照目前的家具位置算出哪裡不能走；skip 是正在搬的那件 */
function fill(map,skip){for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)map[at(x,y)]=walk(x,y)?0:1;for(const f of FURN)if(f!==skip&&!f.flat)for(const[x,y]of tiles(f))if(walk(x,y))map[at(x,y)]=1;for(const[x,y]of TREES)map[at(x,y)]=1;return map}
const BASICS=FURN.slice(); /* 民宿原有的家具，收進倉庫的也算。FURN 只有現在擺在屋裡的 */
/* 做出一件商品；同樣的款式和顏色共用一張圖 */
const pics={};
function goodsPic(t,c,art=''){return pics[t+c+art]??=(()=>{const q=GOODS[t],w=q.w*T,h=q.d*T+q.e,[e,g]=mk(w,h),r=rect(g);q.v(r,w,h,COLORS[c].slice(1));if(art)for(let i=0;i<256;i++)r(8+i%16,5+(i/16|0),1,1,INKS[parseInt(art[i],16)]||'#fff');return e})()}
function goods(t,c,art,id){const q=GOODS[t],img=goodsPic(t,c,art);return{id,t,c,art,n:q.n,w:q.w,d:q.d,e:q.e,p:q.p,flat:q.flat,loose:q.loose,glow:q.glow,made:true,img,h:q.d*T+q.e,x:0,y:0}}
const isArt=a=>typeof a==='string'&&/^[0-9a-f]{256}$/.test(a);
/* 依照雲端資料重排家具。同一件一直用同一個物件，搬到一半或選單打開時才不會認錯 */
function layout(){FURN.length=0;for(const f of BASICS){const o=W.items[f.id],ok=o&&Number.isInteger(o.x)&&Number.isInteger(o.y);f.x=ok?o.x:f.hx;f.y=ok?o.y:f.hy;f.gone=!!ok&&o.gone===true;f.c=ok&&COLORS[o.c]?o.c:null;f.img=basicPic(f,f.c);if(!f.gone)FURN.push(f)}
 for(const id in F)if(F[id].made&&!W.made[id])delete F[id];
 for(const id in W.made){const o=W.made[id];if(!o||!Object.hasOwn(GOODS,o.t)||!COLORS[o.c]||!Number.isInteger(o.x)||!Number.isInteger(o.y)||Object.hasOwn(F,id)&&!F[id].made)continue;const f=F[id]??=goods(o.t,o.c,isArt(o.art)?o.art:'',id);if(f.c!==o.c){f.c=o.c;f.img=goodsPic(f.t,f.c,f.art)}f.x=o.x;f.y=o.y;f.k=o.k;FURN.push(f)}
 if(C&&!C.fresh){const f=C.f,why=!F[f.id]?'剛剛被銷毀了':!!f.gone===!!C.out?'':f.gone?'剛剛被收進倉庫了':'剛剛被別人拿出來了';if(why){C=null;ui();toast(f.n+why)}}
 itemSync();fill(solid)}
/* 能不能放：空白代表可以，否則回傳原因。不能擋住通道，每件家具和每個人都要走得到 */
function problem(f,x,y){
 const own=tiles(f,x,y);if(own.some(([a,b])=>b>=YARD-2&&floor[at(a,b)]>6))return'家具要放在屋裡';
 if(own.some(([a,b])=>!walk(a,b)))return'這裡放不下';
 if(f.flat)return FURN.some(o=>o!==f&&o.flat&&tiles(o).some(([a,b])=>own.some(([i,j])=>i===a&&j===b)))?'和其他地墊重疊了':'';
 const m=fill(new Uint8Array(MW*MH),f);if(own.some(([a,b])=>m[at(a,b)]))return'和其他家具重疊了';
 const people=KEYS.filter(k=>P[k]).map(k=>[k,P[k].x/T|0,P[k].y/T|0]);
 const hit=people.find(([,a,b])=>own.some(([i,j])=>i===a&&j===b));if(hit)return hit[0]===me?'你站在這裡':CAST[hit[0]].n+'在這裡';
 if(own.some(([a,b])=>a===DOOR[0]&&b===DOOR[1]))return'大門口要留空';
 for(const[a,b]of own)m[at(a,b)]=1;
 const seen=new Uint8Array(MW*MH),q=[DOOR];seen[at(...DOOR)]=1;
 for(const[a,b]of q)for(const[i,j]of[[a+1,b],[a-1,b],[a,b+1],[a,b-1]])if(walk(i,j)&&!m[at(i,j)]&&!seen[at(i,j)]){seen[at(i,j)]=1;q.push([i,j])}
 const near=(a,b)=>[[a+1,b],[a-1,b],[a,b+1],[a,b-1]].some(([i,j])=>walk(i,j)&&seen[at(i,j)]);
 if(!seen[at(...GATE)]||ROOMS.some(([,a,b,c,d])=>!q.some(([i,j])=>i>=a&&i<=c&&j>=b&&j<=d))||people.some(([,a,b])=>walk(a,b)&&!m[at(a,b)]&&!seen[at(a,b)])||[f,...FURN].some(o=>!o.flat&&!o.loose&&!tiles(o,o===f?x:o.x,o===f?y:o.y).some(([a,b])=>near(a,b))))return'這樣會把路堵住';
 return''}
