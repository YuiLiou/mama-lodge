'use strict';
/* ───────── 空地：玩家蓋的房子 ─────────
   W.land['x_y'] = {x,y,t,by,at}，只有 by 那個人能換掉或拆掉。門可以多一個 s，是門牌的字（plate.js）。
   一格可以有兩層：上面的東西和最底下的地板。t 是上面的，地板在它下面時多一個 f（0–9）；只有地板時 t 就是地板，沒有 f
   t 會寫進存檔，上線後不能改名改號，只能往後加：
     0–9   地板：0 木地板 1 磁磚 2 紅地毯 3 藍地毯 4 木棧板 5 榻榻米 6 黑白格 7 草地 8 粉紅地毯 9 石板
     10–17 牆  ：10 木牆 11 白牆 12 藍牆 13 粉牆 14 綠牆 15 夜色 16 磚牆 17 石牆（18、19 保留）
     20–27 門  ：和牆同樣的順序（28、29 保留）
     30–37 窗戶：和牆同樣的順序
     38 圍籬   39 小路
   這個檔案管資料、畫圖和選單；蓋房子的操作在 land-plan.js，拆整棟和背包在 pack.js */
const LAND_FLOORS=[...FLOORS.slice(1,10),'石板'];
/* [名稱, 牆面, 上緣, 牆腳, 牆腳線, 直紋]，前六種和民宿的牆一樣 */
const LAND_LOOKS=[...WALLS.slice(0,6),['磚牆','#b0563f','#d68a6c','#7e3a2c','#5c271e','#93452f'],['石牆','#8d95a3','#b9c0cc','#626a79','#474e5c','#7b8392']];
const LAND_KINDS={floor:{n:'地板',p:5,from:0,most:10},wall:{n:'牆',p:8,from:10,most:8},door:{n:'門',p:30,from:20,most:8},window:{n:'窗戶',p:10,from:30,most:8},fence:{n:'圍籬',p:5,from:38,most:1},path:{n:'小路',p:3,from:39,most:1}};
const LAND_OF=Array(40).fill('');for(const k in LAND_KINDS)for(let i=0;i<LAND_KINDS[k].most;i++)LAND_OF[LAND_KINDS[k].from+i]=k;
/* 用 built 的數字（代號加 1）查：LAND_SHUT 擋路的、LAND_ROOF 在屋裡的 */
const LAND_SHUT=new Uint8Array(256),LAND_ROOF=new Uint8Array(256);LAND_OF.forEach((k,t)=>{LAND_SHUT[t+1]=+['wall','window','fence'].includes(k);LAND_ROOF[t+1]=+['floor','door'].includes(k)});
const landPrice=t=>LAND_OF[t]?LAND_KINDS[LAND_OF[t]].p:0,landBack=t=>Math.floor(landPrice(t)/2); /* 拆掉退一半，無條件捨去 */
/* 一格的兩層：top 上面的東西、low 最底下的地板，沒有就是 -1。landJoin 變回存檔的樣子 */
const landParts=o=>LAND_OF[o.t]==='floor'?{top:-1,low:o.t}:{top:o.t,low:Number.isInteger(o.f)&&LAND_OF[o.f]==='floor'?o.f:-1};
const landJoin=({top,low})=>top<0?{t:low}:{t:top,...(low>=0?{f:low}:{})};
const landSame=(a,b)=>{const p=landParts(a),q=landParts(b);return p.top===q.top&&p.low===q.low};
/* 整格拆掉退多少；把 o（可以沒有）改成 c 要多少錢，沒變的那一層不算 */
const landRefund=o=>{const{top,low}=landParts(o);return landBack(top)+landBack(low)};
const landCost=(c,o)=>{const q=landParts(c),p=o?landParts(o):{top:-1,low:-1};return['top','low'].reduce((n,k)=>n+(q[k]===p[k]?0:landPrice(q[k])-landBack(p[k])),0)};
const landName=t=>{const k=LAND_OF[t];return k==='floor'?LAND_FLOORS[t]:k==='wall'?LAND_LOOKS[t-10][0]:k?LAND_KINDS[k].n:''};
const LAND_TREES=new Set(TREES.map(([x,y])=>at(x,y)));
const landId=(x,y)=>x+'_'+y,landIn=(x,y)=>plotAt(x,y)>=0; /* 空地有哪幾塊寫在 core/places.js 的 PLOTS */
const landSpot=(x,y)=>landIn(x,y)&&floor[at(x,y)]===8&&!LAND_TREES.has(at(x,y)); /* 可以蓋的草地 */
const landBed=(x,y)=>landIn(x,y)&&floor[at(x,y)]===8; /* 可以鋪地板的草地，樹下也可以 */
const landAt=(x,y)=>landIn(x,y)?built[at(x,y)]-1:-1; /* 這格蓋了什麼，-1 是空的 */
const landBase=new Uint8Array(MW*MH); /* 上面有東西的格子，底下是哪一種地板（代號加 1），0 是沒有 */
const landLow=(x,y)=>landIn(x,y)?landBase[at(x,y)]-1:-1;
/* 可以放家具的地板：只有地板，或地板上鋪了小路 */
const landFloor=(x,y)=>LAND_OF[landAt(x,y)]==='floor'||LAND_OF[landAt(x,y)]==='path'&&landLow(x,y)>=0,landDoor=(x,y)=>LAND_OF[landAt(x,y)]==='door';
/* 自己站在空地上；在屋裡是站在玩家蓋的地板或門上 */
const onLand=()=>!!S&&!S.b&&plotUnder(S.x,S.y)>=0,landInside=()=>!!S&&!!LAND_ROOF[landAt(S.x/T|0,S.y/T|0)+1]||!!S&&landFloor(S.x/T|0,S.y/T|0);
/* 牆圍起來的裡面，沒鋪地板也算屋裡，不會下雨下雪。從每塊空地的最外圈往內走，走不到的就是圍起來的；圍籬不算牆 */
const LAND_COVER=new Uint8Array(256),landShell=new Uint8Array(MW*MH);LAND_OF.forEach((k,t)=>{LAND_COVER[t+1]=+['wall','window','door'].includes(k)});
/* 重算一次，回傳哪些格子變了 */
function landShellSync(){const out=new Uint8Array(MW*MH),turned=[];
 for(const p of PLOTS){const todo=[],go=(x,y)=>{if(x<p.x0||x>p.x1||y<p.y0||y>p.y1)return;const i=at(x,y);if(out[i]||LAND_COVER[built[i]])return;out[i]=1;todo.push([x,y])};
  for(let x=p.x0;x<=p.x1;x++){go(x,p.y0);go(x,p.y1)}for(let y=p.y0;y<=p.y1;y++){go(p.x0,y);go(p.x1,y)}
  for(let q;q=todo.pop();){const[x,y]=q;go(x+1,y);go(x-1,y);go(x,y+1);go(x,y-1)}
  for(let y=p.y0;y<=p.y1;y++)for(let x=p.x0;x<=p.x1;x++){const i=at(x,y),v=+(!out[i]&&!LAND_COVER[built[i]]);if(landShell[i]!==v){landShell[i]=v;turned.push(i)}}}
 return turned}
let landPlan=null; /* 正在蓋房子時的草稿，見 land-plan.js */

/* ───────── 資料 ───────── 壞掉、代號不認得、位置不對的格子一律跳過 */
function landRead(id){const o=Object.hasOwn(W.land,id)&&W.land[id];return o&&typeof o==='object'&&Number.isInteger(o.x)&&Number.isInteger(o.y)&&id===landId(o.x,o.y)&&Number.isInteger(o.t)&&LAND_OF[o.t]&&(LAND_OF[o.t]==='floor'?landBed:landSpot)(o.x,o.y)&&isWho(o.by)?o.t:-1}
/* 把 W.land 更新到地圖上，只重畫有變的格子。沒給 ids 就全部對一遍（剛進來或重新連上） */
function landSync(...ids){const next=new Map(),code=(id,t)=>t<0?0:t+1+256*(LAND_OF[t]==='floor'?0:landParts(W.land[id]).low+1); /* 兩層合成一個數字 */
 if(ids[0]===undefined){for(let i=0;i<built.length;i++)if(built[i])next.set(i,0);for(const id in W.land){const t=landRead(id);if(t>=0)next.set(at(W.land[id].x,W.land[id].y),code(id,t))}}
 else for(const id of ids){const m=/^(\d+)_(\d+)$/.exec(id);if(m&&landIn(+m[1],+m[2]))next.set(at(+m[1],+m[2]),code(id,landRead(id)))}
 const dirty=new Set();let shut=false,cover=false;
 for(const[i,c]of next){const v=c&255,low=c>>8;if(landBase[i]!==low){landBase[i]=low;dirty.add(i)}if(built[i]!==v){shut||=LAND_SHUT[built[i]]!==LAND_SHUT[v];cover||=LAND_COVER[built[i]]!==LAND_COVER[v];built[i]=v;dirty.add(i);if(i+MW<built.length)dirty.add(i+MW)}} /* 下面那格有牆的影子和窗戶的光 */
 if(cover)for(const i of landShellSync())dirty.add(i);
 for(const i of dirty)landGround(i%MW,i/MW|0);
 if(dirty.size)mapStale=true;if(shut)fill(solid);plateStale=true;if(landPlan)landPlan.next=0}
const landMine=zone=>{let n=0;for(const id in W.land){const o=obj(W.land[id]);if(o.by===me&&(zone===undefined||plotAt(o.x,o.y)===zone))n++}return n}; /* zone 是第幾塊空地，不寫就全部 */
/* 最近動態：同一個人半小時內蓋的合併成一則 */
function landDeeds(){const last={},all=[];
 for(const o of Object.keys(W.land).filter(id=>landRead(id)>=0&&Number.isFinite(W.land[id].at)).map(id=>W.land[id]).sort((a,b)=>b.at-a.at)){const d=last[o.by];if(d&&d.from-o.at<18e5){d.n++;d.from=o.at}else all.push(last[o.by]={k:o.by,at:o.at,from:o.at,n:1})}
 return all.map(d=>({k:d.k,at:d.at,t:`${nick(d.k)}在空地蓋了東西（${d.n} 格）`}))}

/* ───────── 畫圖 ───────── */
const landDice=(x,y)=>{let s=(x*7919+y*104729+77)%2147483647;s=s*16807%2147483647;return()=>(s=s*16807%2147483647)/2147483647}; /* 每格固定的亂數，單獨重畫時樣子不變 */
const landWall=t=>['wall','window','door'].includes(LAND_OF[t]),landHigh=t=>['wall','window'].includes(LAND_OF[t]);
/* 門是橫的（左右接牆，人從上下走）還是直的 */
const landAcross=(x,y,see)=>landWall(see(x-1,y))||landWall(see(x+1,y))||!(landWall(see(x,y-1))||landWall(see(x,y+1)));
/* (x,y) 是不是某扇門的門口，是的話回傳門的代號 */
const landDoorBy=(x,y)=>{for(const[a,b,across]of[[x,y-1,true],[x,y+1,true],[x-1,y,false],[x+1,y,false]])if(landDoor(a,b)&&landAcross(a,b,landAt)===across)return landId(a,b);return''};
/* 地面那一層：t 是 -1 就畫原本的地，low 是上面有東西時底下的地板 */
function landFlat(r,t,x,y,low=-1){const k=LAND_OF[t],X=x*T,Y=y*T,q=landDice(x,y),tile=t=>t===9?7:t<5?t+1:t+11;
 if(k==='floor')return groundTile(r,q,tile(t),x,y);
 groundTile(r,q,low>=0?tile(low):floor[at(x,y)],x,y);
 if(k==='path'){for(const[a,b,w,h]of[[1,1,8,6],[10,2,5,5],[2,9,5,5],[8,9,7,6]]){r(X+a,Y+b,w,h,'#4b4f5e');r(X+a,Y+b,w,h-1,'#8b91a0');r(X+a+1,Y+b,w-3,1,'#b3b9c6')}}
 else if(k==='door'){if(low<0){r(X,Y,T,T,'#5a3a29');for(let i=0;i<4;i++)r(X,Y+i*4,T,3,i%2?'#8a5d39':'#94663f')}r(X+3,Y+4,10,8,'#6b7a4a');r(X+4,Y+5,8,6,'#7f9058')}}
/* 民宿這一邊畫在 bg，伊達邵那塊畫在湖的底圖上（那一塊還沒看過就先不用畫） */
function landGround(x,y,r=x<LODGE?bgPen:lakePen(x,y)){if(!r)return;const t=landAt(x,y),up=landAt(x,y-1);landFlat(r,t,x,y,landLow(x,y));
 if(landShell[at(x,y)]){const c=x<LODGE?bgC.snow:lakeSnows[(x*T/PLOT|0)+'_'+(y*T/PLOT|0)];if(c)c.getContext('2d').clearRect(x*T,y*T,T,T)} /* 屋裡的地上沒有積雪 */
 if(landHigh(t))return;
 if(landHigh(up))r(x*T,y*T,T,3,'rgba(16,12,28,.32)')} /* 窗戶照在地上的光看天色，在 core/sky.js 的 skyPatches */
function landPaint(){for(let y=LAND;y<MH;y++)for(let x=0;x<LODGE;x++)landGround(x,y)}
/* 立起來的東西：牆、窗戶、門、圍籬。圖寬 20、高 34，格子的左上角在 (2,16)。
   s 是四邊有沒有接著牆：1 左 2 右 4 上 8 下；mode 1 是門開著，2 是直的門；snowy 是牆頂哪一種雪，加 4 是這一面朝屋裡，窗台和門簷沒有雪 */
const landPics={};
function landPic(t,s,mode=0,snowy=0){return landPics[[t,s,mode,snowy]]??=(()=>{const[e,g]=mk(20,34),r=snowArt(e,g),k=LAND_OF[t],L=s&1,R=s&2,U=s&4,D=s&8,c=LAND_LOOKS[t%10]||LAND_LOOKS[0],cap=mixHue(c[3],c[2],.25),hi=mixHue(c[3],c[2],.7);
 const snowOn=(x,y,w,h)=>{r(x,y+1,w,h-1,'#c9d8e8');r(x,y,w,h-1,'#f2f7fc')};
 if(k==='fence'){const post=x=>{r(x-1,13,5,19,INK);r(x,14,3,17,'#a9764a');r(x,14,1,17,'#c89a63');snowOn(x-1,12,5,3)},rail=(x,w)=>{for(const y of[18,24]){r(x,y-1,w,5,INK);r(x,y,w,3,'#8a5d39');r(x,y,w,1,'#b98452')}r(x,17,w,1,'#e6eff7')};
  if(L)rail(2,8);if(R)rail(10,8);if(U){r(8,8,4,12,INK);r(9,8,2,12,'#b98452')}if(D){r(8,20,4,14,INK);r(9,20,2,14,'#8a5d39')}if(!L&&!R&&!U&&!D)rail(3,14);post(9);if(!D&&!U)for(const x of[4,14]){if(x<9?L||!R:R||!L){r(x-1,16,4,14,INK);r(x,17,2,12,'#b98452');r(x-1,15,4,2,'#f2f7fc')}}return e}
 if(k==='door'&&mode&2){ /* 直的門：從上面看是一片薄門板 */
  if(mode&1){r(2,4,16,4,INK);r(3,5,14,2,hi);return e}
  r(6,4,8,20,INK);r(7,4,6,19,'#8a5d39');r(8,4,2,19,'#b98452');r(6,23,8,11,INK);r(7,24,6,9,'#6b452e');return e}
 if(k==='door'){
  if(mode&1){for(const x of[2,15]){r(x,6,3,26,INK);r(x+1,7,1,24,c[2])}r(5,10,4,22,INK);r(5,11,3,20,'#8a5d39');r(5,11,1,20,'#b98452');r(6,22,1,2,'#f0c96d');return e}
  r(2,6,16,26,INK);r(3,17,14,14,c[1]);r(5,15,10,17,INK);r(6,16,8,15,'#8a5d39');r(6,16,8,1,'#b98452');r(6,16,1,15,'#b98452');r(8,18,4,4,INK);r(8,18,4,3,'#ffe28a');r(12,24,1,2,'#f0c96d');r(6,28,8,1,'#6b452e');
  /* 門上的小屋簷 */r(0,8,20,8,INK);r(1,12,18,3,c[3]);r(1,9,18,4,hi);if(!(snowy&4)){snowOn(1,7,18,4);r(4,14,2,1,'#e6eff7');r(13,14,3,1,'#e6eff7')}return e}
 /* 牆頂 */
 const h=D?18:13;r(2,5,16,h,cap);r(2,5,16,1,U?cap:INK);if(!U)r(2,6,16,1,hi);if(!L){r(2,5,1,h,INK);r(3,U?5:6,1,h,hi)}if(!R)r(17,5,1,h,INK);
 if(snowy&3){const x=L?2:4,w=(R?18:16)-x;if((snowy&3)===1)snowOn(x,7,w,5);else if((snowy&3)===2)snowOn(x+2,8,Math.max(4,w-6),4);else{snowOn(x,8,5,3);snowOn(x+7,7,4,3)}}
 if(D){if(k==='window')for(const[on,x]of[[L,2],[R,16]])if(!on){r(x,8,2,11,INK);r(x,9,2,9,'#ffe28a')}return e}
 /* 牆面 */
 r(2,18,16,14,c[1]);r(2,17,16,1,INK);r(2,18,16,1,c[2]);if(t%10===6){for(let j=0;j<3;j++){r(2,21+j*3,16,1,c[5]);for(let i=0;i<2;i++)r(4+i*8+(j%2)*4,19+j*3,1,2,c[5])}}else if(t%10===7){for(const[a,b,w]of[[3,20,6],[11,19,5],[5,24,7],[14,23,3]]){r(a,b,w,3,c[5]);r(a,b,w,1,c[2])}}else for(const x of[6,13])r(x,19,1,8,c[5]);
 r(2,27,16,5,c[3]);r(2,27,16,1,c[4]);r(2,31,16,1,INK);if(!L)r(2,17,1,15,INK);if(!R)r(17,17,1,15,INK);
 if(k==='window'){r(4,18,12,11,INK);r(5,19,10,8,'#ffd978');r(5,19,10,3,'#fff0b4');r(9,19,2,8,c[4]);r(5,22,10,1,c[4]);r(4,28,12,1,c[2]);if(!(snowy&4))snowOn(4,27,12,2)}
 return e})()}
const landSides=(x,y,t,see)=>{const f=LAND_OF[t]==='fence'?o=>LAND_OF[o]==='fence'||landWall(o):landWall,down=LAND_OF[t]==='fence'?f:landHigh;return(f(see(x-1,y))?1:0)|(f(see(x+1,y))?2:0)|(f(see(x,y-1))?4:0)|(down(see(x,y+1))?8:0)};
/* 門前後有人就打開 */
const landAjar=(x,y)=>crew().some(k=>here(k)&&Math.abs(P[k].x-(x+.5)*T)<15&&Math.abs(P[k].y-(y+.7)*T)<19);
function landStand(g,t,x,y,X,Y,see,ajar=false){const door=LAND_OF[t]==='door',v=(x*13+y*7+(x*y)%5)%5,inner=LAND_ROOF[see(x,y+1)+1]||see===landLook&&landShell[at(x,y+1)]?4:0;drawSnowy(g,landPic(t,landSides(x,y,t,see),door?(landAcross(x,y,see)?0:2)|(ajar?1:0):0,(LAND_OF[t]==='fence'||door||v>3?0:v)+inner),X-2,Y-16);if(LAND_OF[t]==='window'&&!landHigh(see(x,y+1)))skyGlass(g,X-2,Y-16)}
const landTall=t=>LAND_SHUT[t+1]||LAND_OF[t]==='door';

/* ── 給 core/render.js 用的 ── 只處理畫面上看得到的格子 */
const landSeen=(cx,cy)=>[Math.max(0,Math.floor(cx/T)),Math.max(0,Math.floor(cy/T)-1),Math.min(MW-1,Math.floor((cx+VW)/T)),Math.min(MH-1,Math.floor((cy+VH)/T)+1)];
/* 草稿也算進去時，這格看起來是什麼 */
const landLook=(x,y)=>{if(landPlan){const c=landPlan.want.get(landId(x,y));if(c)return c.t}return landAt(x,y)};
/* 入口的牌子：一間小房子和一支鎚子，掛在兩根柱子上。立在哪裡看 core/places.js */
const [landSignC,lsg]=mk(68,46);{const r=snowArt(landSignC,lsg);for(const x of[2,61]){r(x,8,5,37,INK);r(x+1,9,3,35,'#8a5d39');r(x+1,9,1,35,'#b98452');r(x-1,6,7,3,'#f2f7fc')}
 r(10,2,48,20,INK);r(11,3,46,18,'#a9764a');r(11,3,46,1,'#d8ae7f');r(11,12,46,1,'#8a5d39');r(11,20,46,1,'#6b452e');r(10,0,48,3,'#f2f7fc');r(13,3,6,1,'#f2f7fc');r(40,3,9,1,'#f2f7fc');for(const x of[7,58]){r(x,7,3,2,INK);r(x,14,3,2,INK)}
 r(19,10,13,9,INK);r(20,11,11,7,'#fbf0d2');r(24,13,3,5,'#7d5539');r(21,12,2,2,'#4b7fc4');r(28,12,2,2,'#4b7fc4');for(let i=0;i<6;i++)r(25-i,5+i,1+i*2,1,i<5?'#c9484f':INK);
 r(38,6,11,5,INK);r(39,7,9,3,'#c3ccd6');r(39,7,9,1,'#fff');r(42,10,4,10,INK);r(43,10,2,9,'#f0c96d')}
function landItems(g,r,cx,cy){const list=[],[x0,y0,x1,y1]=landSeen(cx,cy);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const c=landPlan&&landPlan.want.get(landId(x,y)),out=landPlan&&(landPlan.drops.has(landId(x,y))||!!c&&c.cut),t=c&&!out?c.t:landAt(x,y);if(!landTall(t))continue;
  list.push({y:(y+.5)*T+(LAND_OF[t]==='door'?.1:0),d(){g.globalAlpha=out?.3:c?.85:1;landStand(g,t,x,y,x*T-cx,y*T-cy,landLook,!c&&LAND_OF[t]==='door'&&landAjar(x,y));g.globalAlpha=1}})}
 return list}
/* 選單裡的縮圖 */
const landShots={};
function landShot(cells,w,h){return landShots[cells.join()]??=(()=>{const[e,g]=mk(w*T+4,h*T+14),r=rect(g),see=(x,y)=>(cells.find(c=>c[0]===x-1&&c[1]===y-LAND)||[0,0,-1])[2];
 g.save();g.translate(2-T,12-LAND*T);for(const[x,y,t,,low=-1]of cells){if(LAND_OF[t]==='floor'||LAND_OF[t]==='path'||low>=0)landFlat(r,t,x+1,y+LAND,low);if(y&&landHigh(see(x+1,y+LAND-1))&&!landHigh(t))r((x+1)*T,(y+LAND)*T,T,3,'rgba(16,12,28,.32)')}
 for(const[x,y,t]of[...cells].sort((a,b)=>a[1]-b[1]||(LAND_OF[a[2]]==='door')-(LAND_OF[b[2]]==='door')))if(landTall(t))landStand(g,t,x+1,y+LAND,(x+1)*T,(y+LAND)*T,see);g.restore();return e})()}

/* ───────── 選樣式 ───────── 牆、門、窗戶、地板各選各的，上次選的留在這支手機（舊的存檔三種共用 look） */
const LAND_STYLED=['wall','door','window','floor'];
const landPick=(()=>{const o=obj(store.get().land),n=(v,m)=>Number.isInteger(v)&&v>=0&&v<m?v:0;return Object.fromEntries(LAND_STYLED.map(k=>[k,n(o[k]??(k==='floor'?0:o.look),LAND_KINDS[k].most)]))})();
const landKeep=()=>store.set({land:{...landPick}});
const landTile=(k,i=landPick[k]||0)=>LAND_KINDS[k].from+i;
/* 第 i 種樣式叫什麼。門、窗和牆同樣的順序：木牆、木門、木窗 */
const landStyleName=(k,i)=>k==='floor'?LAND_FLOORS[i]:k==='wall'?LAND_LOOKS[i][0]:k==='door'||k==='window'?LAND_LOOKS[i][0].replace(/牆$/,'')+(k==='door'?'門':'窗'):LAND_KINDS[k].n;
/* 選單裡的樣子。門、窗戶旁邊接著現在選的牆，看得出來搭不搭 */
const landSample=(k,i=landPick[k]||0)=>{const t=landTile(k,i);return k==='floor'?landShot([0,1,2].flatMap(x=>[[x,0,t],[x,1,t]]),3,2):landShot([0,1,2].map(x=>[x,0,x!==1&&(k==='door'||k==='window')?landTile('wall'):t]),3,1)};

/* ───────── 「蓋房子」選單 ───────── 和櫃檯共用同一個視窗，但是到處都能開 */
function landShelf(e){const go=(tool,house)=>{for(const d of['shop','landPick'])if($(d).open)$(d).close();landBegin(tool,house)};
 if(landPlan)return e.append(...bagShelf(go)); /* 蓋到一半拿背包裡的房子 */
 e.append(el('p',{textContent:`二區在田的南邊，湖景的那塊要坐船到伊達邵。人不用過去也能蓋，進去之後可以切換看哪一塊。家具按上面的分頁就能買。你蓋了 ${landMine()}／${LAND_MOST} 格。`}),...packMenu(go),...bagShelf(go),
  el('h3',{textContent:'自己蓋，每格的價錢'}),el('p',{className:'hint',textContent:'點一種，選好樣式就可以開始蓋。'}),el('div',{className:'goods'},...Object.keys(LAND_KINDS).map(k=>tile(landSample(k),LAND_KINDS[k].n,LAND_KINDS[k].p,()=>go(k)))),
  el('h3',{textContent:'拆除'}),el('button',{type:'button',className:'alt',style:'width:100%',textContent:'一格一格拆，拿回一半的錢',onclick:()=>go('drop')}))}
/* 右上角的「蓋房子」、按 B，或站在空地上時右下角的圓按鈕（paint.js）。上面的分頁可以直接買家具（shop.js 的 LAND_TABS） */
function landShop(){if(C||landPlan||open())return;if(!shopLand&&!shopMall)counterTab=tab;shopMall=false;shopLand=true;tab='land';showShop();$('shelf').scrollTop=0}
