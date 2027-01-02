'use strict';
/* ───────── 地圖與家具（和三分鐘停電同一間民宿） ───────── */
const LODGE=42,MW=156,MH=116,YARD=29,LAND=46,floor=new Uint8Array(MW*MH),at=(x,y)=>y*MW+x;
/* 1 木地板 2 廚房磚 3 走廊地毯 4 房間地毯 5 露台木棧板 6 湖水 7 門口石板 8 草地 9 泥土路 10 碼頭 11 石階 12 石磚廣場 13 湖畔步道 14 湖上的木棧道。LODGE 這一欄以東是日月潭，湖的形狀在 lake/lake.js，新的空地和對岸在 core/places.js；存檔記的是座標，所以地圖只能往東或往南加，已經有的格子不能動。YARD 這一列以下是戶外；LAND 這一列以下是可以蓋房子的空地，和院子隔著一排樹叢，從 x 30、31 的泥土路走過去 */
const ROOMS=[['廚房',2,3,12,11,2],['客廳',14,3,27,11,1],['器材室',29,3,39,11,1],['走廊',2,14,39,16,3],['客房',2,19,12,26,4],['玄關',14,19,27,26,1],['露台',29,19,39,22,5]];
const carve=(x0,y0,x1,y1,f)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)floor[at(x,y)]=f};
ROOMS.forEach(r=>carve(...r.slice(1)));
[[8,12,9,13,3],[20,12,21,13,3],[33,12,34,13,3],[6,17,7,18,3],[20,17,21,18,3],[33,17,34,18,3],[13,8,13,9,1],[28,8,28,9,1],[28,21,28,22,5]].forEach(d=>carve(...d));
carve(28,23,41,29,6);carve(35,23,36,29,14);carve(1,29,27,29,8);carve(1,30,40,44,8);carve(20,27,21,28,7);carve(20,29,21,36,9);carve(9,36,33,37,9);carve(1,LAND,40,74,8);carve(30,38,31,LAND+1,9);
/* 史萊姆荒地：伊達邵小街南邊，是以前的院子照原本的大小和形狀整塊搬過去的，WILD 是搬了幾格（往東、往南）。
   從小街往南的路 → 入口前的空地（小貨車停在這裡，史萊姆不會過來）→ 兩格寬的入口 → 荒地。上線後不能移動 */
const WILD={x:95,y:42};
carve(127,61,128,66,9);carve(110,67,130,69,9);carve(115,70,116,70,9);carve(96,71,122,71,8);carve(96,72,135,86,8);carve(115,71,116,78,9);carve(104,78,128,79,9);
/* 這個位置（點）在不在荒地裡；campAt 是入口前的空地。界線留在樹叢和入口中間，才不能站在咬不到的地方打 */
const wildAt=(px,py)=>px>=WILD.x*T&&px<(WILD.x+LODGE-.8)*T&&py>=(WILD.y+YARD)*T&&py<(WILD.y+LAND-.6)*T,campAt=(px,py)=>px>=109.5*T&&px<131.5*T&&py>=66.5*T&&py<(WILD.y+YARD)*T;
const TREES=[[3,36],[9,34],[16,33],[25,32],[23,39],[29,39],[30,36],[37,37],[9,42],[3,46],[13,46],[22,46],[39,47],[1,55],[40,58],[1,68],[40,70],[10,74],[24,74],[35,74]],GATE=[21,YARD+1];
TREES.push(...TREES.filter(([,y])=>y<LAND).map(([x,y])=>[x+WILD.x,y+WILD.y])); /* 荒地的樹，位置和院子一樣 */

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
 ['reception','登記櫃檯',16,23,3,1,10,'住宿登記表：三間四人房。'],
 ['gacha','扭蛋機',18,19,1,1,16,''],
 ['umb','雨傘桶',23,19,1,1,6,'說好不會下雨，結果下雪了。呱呱說不關他的事。'],
 ['deck','露台桌',30,20,1,1,6,'一壺紅茶，已經涼了。'],
 ['scope','望遠鏡',39,20,1,1,12,'對岸沒下雪，只有這裡在下。福委會租了造雪機。']
].map(([id,n,x,y,w,d,e,t])=>({id,n,x,y,w,d,e,t,top:{dining:13,buffet:13,deck:13,counter:16,desk:15,shoes:22}[id]})); /* top：桌面有多高，小擺飾可以放在上面 */
/* 整間民宿的資料：people 位置、msgs 留言、items 搬過的原有家具、made 買來的家具、styles 房間樣式、wallet 錢包、slimes 被打倒的史萊姆、levels 經驗和加點（鍵是 帳號_角色）、names 每個帳號給人看的寫法、land 玩家蓋的房子、bags 收進背包的房子、notes 字條、chat 公共頻道、gifts 還沒打開的禮物、farms 每個人的田和任務、plots 每塊田是誰的、water 誰幫忙澆過水、guest 田邊的留言（farm/field.js） */
const W={people:{},msgs:{},items:{},made:{},styles:{},wallet:{},slimes:{},levels:{},land:{},bags:{},chat:{},notes:{},names:{},gifts:{},feats:{},pets:{},farms:{},plots:{},water:{},loot:{},guest:{}};
const obj=v=>v&&typeof v==='object'?v:{};
const solid=new Uint8Array(MW*MH),DOOR=[21,24];
FURN.forEach(f=>{f.hx=f.x;f.hy=f.y});
const F=Object.fromEntries(FURN.map(f=>[f.id,f]));
const tiles=(f,x=f.x,y=f.y)=>{const a=[];for(let j=0;j<f.d;j++)for(let i=0;i<f.w;i++)a.push([x+i,y+j]);return a};
const walk=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&floor[at(x,y)]&&floor[at(x,y)]!==6;
/* 依照目前的家具位置算出哪裡不能走；skip 是正在搬的那件 */
function fill(map,skip){for(let i=0;i<map.length;i++)map[i]=floor[i]&&floor[i]!==6&&!LAND_SHUT[built[i]]?0:1;for(const f of FURN)if(f!==skip&&!f.flat)for(const[x,y]of tiles(f))if(walk(x,y))map[at(x,y)]=1;for(const[x,y]of TREES)map[at(x,y)]=1;for(const i of BLOCKS)map[i]=1;if(map===solid)reached=null;return map}
/* 玩家蓋的東西：每格是種類代號加 1，0 代表空的。內容由 house/land.js 的 landSync 更新 */
const built=new Uint8Array(MW*MH);
/* 從大門口和對岸的碼頭（ENTRIES）走得到的格子。map 是 fill 算出來的；地圖最左和最右一欄都不能走，所以不會繞到隔壁列 */
const ENTRIES=[DOOR],BLOCKS=[]; /* 對岸的碼頭、擋路的長椅和攤子，由 core/places.js 加 */
function reachOf(map){const seen=new Uint8Array(map.length),q=ENTRIES.map(p=>at(...p));for(const i of q)seen[i]=1;for(let n=0;n<q.length;n++)for(const d of[1,-1,MW,-MW]){const j=q[n]+d;if(j>=0&&j<seen.length&&!map[j]&&!seen[j]){seen[j]=1;q.push(j)}}return seen}
let reached=null;const canReach=(x,y)=>!!(reached??=reachOf(solid))[at(x,y)];
const BASICS=FURN.slice(); /* 民宿原有的家具，收進倉庫的也算。FURN 只有現在擺在屋裡的 */
/* 做出一件商品；同樣的款式和顏色共用一張圖 */
const pics={};
function goodsPic(t,c,art=''){return pics[t+c+art]??=(()=>{const q=GOODS[t],w=q.w*T,h=q.d*T+q.e,[e,g]=mk(w,h),r=rect(g);q.v(r,w,h,COLORS[c].slice(1));if(art)for(let i=0;i<256;i++)r(8+i%16,5+(i/16|0),1,1,INKS[parseInt(art[i],16)]||'#fff');return e})()}
function goods(t,c,art,id){const q=GOODS[t],img=goodsPic(t,c,art);return{id,t,c,art,n:q.n,w:q.w,d:q.d,e:q.e,p:q.p,dish:q.dish,tiny:q.tiny,top:q.top,flat:q.flat,loose:q.loose,glow:q.glow,yard:yardGoods(t),made:true,img,h:q.d*T+q.e,x:0,y:0}}
const isArt=a=>typeof a==='string'&&/^[0-9a-f]{256}$/.test(a);
/* 小東西（tiny）可以放在桌上：deskAt 是這一格的桌子，deskUp 是放在這裡時圖要往上畫幾點。
   桌上的東西走不走得到看桌子就好，兩格深的桌子靠牆時後面那排也能放。
   只存在哪一格，不存放在誰上面，所以桌子搬走時上面的東西會留在原地的地上；f.on 是現在墊在下面的桌子 */
const deskAt=(x,y,f)=>FURN.find(o=>o.top&&o!==f&&y>=o.y&&y<o.y+o.d&&x>=o.x&&x<o.x+o.w)||null;
const deskUp=(f,x=f.x,y=f.y)=>{const o=f.tiny?deskAt(x,y,f):null;return o?o.top:0};
/* 依照雲端資料重排家具。同一件一直用同一個物件，搬到一半或選單打開時才不會認錯 */
function layout(){FURN.length=0;for(const f of BASICS){const o=W.items[f.id],ok=o&&Number.isInteger(o.x)&&Number.isInteger(o.y);f.x=ok?o.x:f.hx;f.y=ok?o.y:f.hy;f.gone=!!ok&&o.gone===true;f.c=ok&&COLORS[o.c]?o.c:null;f.img=basicPic(f,f.c);if(!f.gone)FURN.push(f)}
 for(const id in F)if(F[id].made&&!W.made[id])delete F[id];
 for(const id in W.made){const o=W.made[id];if(!o||!Object.hasOwn(GOODS,o.t)||!COLORS[o.c]||!Number.isInteger(o.x)||!Number.isInteger(o.y)||Object.hasOwn(F,id)&&!F[id].made)continue;const f=F[id]??=goods(o.t,o.c,isArt(o.art)?o.art:'',id);if(f.c!==o.c){f.c=o.c;f.img=goodsPic(f.t,f.c,f.art)}f.x=o.x;f.y=o.y;f.k=o.k;f.gone=o.gone===true&&isOldWho(o.k);if(!f.gone)FURN.push(f)}
 for(const f of FURN)f.on=f.tiny?deskAt(f.x,f.y,f):null;
 if(C&&!C.fresh){const f=C.f,why=!F[f.id]?'剛剛被銷毀了':!!f.gone===!!C.out?'':f.gone?'剛剛被收進倉庫了':'剛剛被別人拿出來了';if(why){C=null;ui();toast(f.n+why)}}
 itemSync();fill(solid)}
/* 能不能放：空白代表可以，否則回傳原因。不能擋住通道，每件家具和每個人都要走得到 */
function problem(f,x,y){
 const own=tiles(f,x,y);if(isCounter(f)&&!own.every(([a,b])=>counterIn(a,b)))return'櫃檯要留在民宿裡';if(own.some(([a,b])=>floor[at(a,b)]===10||floor[at(a,b)]===14))return'這裡要留給大家走';if(own.some(([a,b])=>(b>=YARD-2||a>=LODGE)&&floor[at(a,b)]>6&&!landFloor(a,b)&&!(f.yard&&landBed(a,b)&&!landDoor(a,b))))return own.some(([a,b])=>landDoor(a,b))?'門口要留空':f.yard?'要放在屋裡或空地上':own.some(([a,b])=>landIn(a,b))?'要放在蓋好的地板上':'家具要放在屋裡';
 if(own.some(([a,b])=>!walk(a,b)))return'這裡放不下';
 if(f.flat)return FURN.some(o=>o!==f&&o.flat&&tiles(o).some(([a,b])=>own.some(([i,j])=>i===a&&j===b)))?'和其他地墊重疊了':'';
 const m=fill(new Uint8Array(MW*MH),f),desk=f.tiny&&deskAt(x,y,f);
 if(desk){if(FURN.some(o=>o!==f&&o!==desk&&!o.flat&&tiles(o).some(([a,b])=>a===x&&b===y)))return'桌上這一格已經有東西了'}
 else if(own.some(([a,b])=>m[at(a,b)]))return f.top&&FURN.some(o=>o.on===f&&own.some(([a,b])=>a===o.x&&b===o.y))?'先把上面的東西拿下來':'和其他家具重疊了';
 const people=crew().map(k=>[k,P[k].x/T|0,P[k].y/T|0]);
 const hit=people.find(([,a,b])=>own.some(([i,j])=>i===a&&j===b));if(hit)return hit[0]===me?'你站在這裡':nick(hit[0])+'在這裡';
 if(own.some(([a,b])=>a===DOOR[0]&&b===DOOR[1]))return'大門口要留空';
 if(own.some(([a,b])=>landDoorBy(a,b)))return'會擋住門口';
 for(const[a,b]of own)m[at(a,b)]=1;
 const seen=reachOf(m);
 const near=(a,b,ok=seen)=>[[a+1,b],[a-1,b],[a,b+1],[a,b-1]].some(([i,j])=>walk(i,j)&&ok[at(i,j)]),was=reached??=reachOf(solid); /* 本來就被圍住的不算，才不會害別的家具都搬不了 */
 if(!seen[at(...GATE)]||was[at(35,23)]&&!seen[at(35,23)]||ROOMS.some(([,a,b,c,d])=>{for(let j=b;j<=d;j++)for(let i=a;i<=c;i++)if(seen[at(i,j)])return false;return true})||people.some(([,a,b])=>was[at(a,b)]&&!m[at(a,b)]&&!seen[at(a,b)])||[f,...FURN].some(o=>!o.flat&&!o.loose&&!(o===f?desk:o.on&&o.on!==f)&&!tiles(o,o===f?x:o.x,o===f?y:o.y).some(([a,b])=>near(a,b))&&(o===f||tiles(o).some(([a,b])=>near(a,b,was)))))return'這樣會把路堵住';
 if(f.yard&&own.some(([a,b])=>landIn(a,b)&&!landFloor(a,b))&&landCuts(m))return'這樣會把路堵住'; /* 草地是大家走的路，不能圍出走不到的地方 */
 return''}
