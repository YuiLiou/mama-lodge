'use strict';
/* ───────── 地區：新的空地、湖邊的路、對岸，還有「走到哪裡了」 ─────────
   接在 map.js 後面。地面的代號看 map.js 開頭；這裡只在原本沒有東西的地方加路，民宿和院子的格子不動
   （唯一的例外是樹叢開了兩個口：院子東北角的 41_30，和田區南邊的 30_75、31_75）。史萊姆荒地在 map.js，因為介紹頁也要用。
   座標會存到雲端，上線後這些空地和碼頭只能往外加，不能移動。空地的範圍在 tools/rules.json 也寫了一份，要一起改 */

let mapStale=true; /* 空地上的房子變了，小地圖要重畫（core/minimap.js） */
/* 可以蓋房子的空地。以前的一區（院子南邊）現在是農村的田，不能蓋；no 是牌子上的號碼。x0–x1、y0–y1 是草地的範圍，c 是牌子和小地圖的顏色，view 是遠端蓋房子時先看哪裡 */
const PLOTS=[
 {id:'lot2',no:2,n:'二區',x0:1,y0:78,x1:40,y1:114,c:'#e8a04f',view:[24,84]},
 {id:'lot3',no:3,n:'伊達邵',x0:110,y0:2,x1:151,y1:45,c:'#b98ae0',view:[116,33]}
];
const plotAt=(x,y)=>PLOTS.findIndex(p=>x>=p.x0&&x<=p.x1&&y>=p.y0&&y<=p.y1); /* 這一格在哪一塊空地，-1 是都不在 */

/* 碼頭：deck 是木板的範圍（格），berth 是兩艘船各自停在哪裡（點）。順序會寫進 people 的 f，只能往後加。
   第一個是大家出發的水社碼頭：2027-01-02 以前在民宿露台外面（35_23 到 36_25），現在那裡是走去步道的木棧道（map.js 的 14） */
const DOCKS=[
 {id:'pier',n:'水社碼頭',deck:{x:51,y:37,w:4,h:2},berth:[[871,568],[871,652]]},
 {id:'temple',n:'玄光寺碼頭',deck:{x:62,y:62,w:2,h:5},berth:[[968,1022],[1050,1022]]},
 {id:'ita',n:'伊達邵碼頭',deck:{x:96,y:55,w:4,h:2},berth:[[1545,856],[1545,940]]},
 {id:'lalu',n:'拉魯島碼頭',deck:{x:70,y:40,w:2,h:2},berth:[[1092,668],[1182,668]]}
];

/* ── 鋪地 ── */
[ [41,30,41,30,9],[42,30,43,75,13],[44,55,50,58,12],                                    /* 湖畔步道：從院子東北角沿著湖往南，中間有一塊看湖的平台。口開在史萊姆很少去的角落，不影響打怪 */
  [44,33,50,42,12],                                                                     /* 水社碼頭：步道旁邊的廣場，碼頭小屋和鐘在北邊（lake/shore.js） */
  [30,75,31,75,9],[1,76,43,77,9],[1,78,40,114,8],                                       /* 二區：中間隔一條路，整排草地都靠著路，不會被房子堵住 */
  [60,67,66,67,12],[57,68,68,71,12],[61,72,64,75,11],[58,76,76,80,12],                  /* 玄光寺：上岸的小廣場、石階、寺前 */
  [67,35,73,38,8],[70,39,71,39,9],[69,38,72,38,9],                                      /* 拉魯島 */
  [100,52,104,59,12],[105,54,129,57,12],[122,58,129,60,12],[108,48,109,53,12],[108,2,109,47,13], /* 伊達邵：小街、街尾的廣場、往空地的湖邊小路 */
  [110,2,151,45,8],                                                                     /* 伊達邵空地：2027-01-02 從 26×26 往北、往東加大到 42×44 */
  [100,60,104,62,12],                                                                   /* 伊達邵碼頭旁邊的小吃攤 */
  [42,78,43,88,9],[41,86,41,87,9],[44,82,54,88,12]                                      /* 二區東邊的咖啡店：從步道南端的路往下，或從二區東側走過去。和玄光寺之間留一排樹林，走路過不去 */
].forEach(a=>carve(...a));
/* ── 農村 ── 位置會存到雲端（田的編號），上線後不能移動。FIELDS 是 20 塊田（6×5 格，整塊都能種）的左上角，從左上到右下編 0–19，以後擴充從 20 接著編；
   DEMO 農會示範田、COOP 農會的房子。作物和畫面在 js/farm/ */
const FIELDS=[48,55,62,69].flatMap(y=>[2,9,16,23,33].map(x=>({x,y}))),DEMO={x:24,y:40},COOP={x:10,y:30};
[[1,46,40,47,9],[1,53,40,54,9],[1,60,40,61,9],[1,67,40,68,9],[1,74,40,74,9],[30,46,31,74,9],[12,33,13,36,9]].forEach(a=>carve(...a));
for(const{x,y}of[...FIELDS,DEMO])BLOCKS.push(at(x-1,y+4)); /* 木牌在田的左邊，不佔種東西的格子 */
DOCKS.forEach(({deck:d})=>carve(d.x,d.y,d.x+d.w-1,d.y+d.h-1,10));
ENTRIES.push([51,37],[62,66],[99,55],[70,41]);
TREES.push([2,83],[40,82],[15,87],[1,94],[39,96],[27,101],[1,106],[40,108],[13,110],[33,114],[4,114], [134,21],[135,33],[111,44],[126,45],[135,44], [151,3],[143,2],[120,8],[147,15],[112,13],[151,27],[140,45],[150,44], [44,80],[53,80],[55,83],[56,86],[45,91],[49,93],[53,91]);

/* 站在哪一塊空地（含旁邊的路），-1 是不在空地 */
const plotUnder=(px,py)=>px<(LODGE-.8)*T?py<75.5*T?-1:0:px>109.5*T&&py<46.5*T&&py>T?1:-1;

/* ───────── 地區的名字 ───────── n 名稱、say 一句話、lake 第一次到時前面加上「日月潭」、c 小地圖上的顏色、at 大地圖上名字放哪一格 */
const PLACES={
 lodge:{n:'民宿',say:'回來了，先把鞋子上的雪拍掉',at:[21,14]},
 farm:{n:'農村',say:'一出門就是田，慢慢來不用急',at:[20,55]},
 lot2:{n:'建築用地二區',short:'二區',say:'新開放，空位還很多',at:[20,96]},
 walk:{n:'湖畔步道',short:'步道',say:'慢慢走，旁邊就是湖',lake:true,at:[53,57]},
 pier:{n:'水社碼頭',say:'鐘樓底下，花生號和烏雲號都在等人',lake:true,at:[57,44]},
 lake:{n:'日月潭',say:'風有點涼，船慢慢開',at:[63,17]},
 lalu:{n:'拉魯島',say:'島很安靜，走路小聲一點',at:[70,32]},
 temple:{n:'玄光寺',say:'石階上去就到了，慢慢走',at:[68,84]},
 ita:{n:'伊達邵',say:'燈籠都亮了，逛逛小街吧',at:[117,62]},
 camp:{n:'荒地入口',short:'入口',say:'史萊姆不會過來，準備好再進去',at:[120,67]},
 wild:{n:'史萊姆荒地',short:'荒地',say:'小心史萊姆，牠們會撲過來',at:[116,80]},
 cafe:{n:'星巴克',say:'暖氣很強，眼鏡會先起霧',at:[49,91]},
 lot3:{n:'伊達邵空地',short:'湖景空地',say:'湖景第一排，可以蓋房子',at:[130,24]}
};
const PIER_YARD={x0:44,y0:33,x1:50,y1:42}; /* 水社碼頭的廣場 */
/* 這個位置（點）是哪一個地區。boat 是在船上 */
function placeAt(px,py,boat=false){const x=px/T|0,y=py/T|0;if(boat)return'lake';
 const d=DOCKS.findIndex(({deck:q})=>x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h);if(d>=0)return DOCKS[d].id;
 if(x>=PIER_YARD.x0&&x<=PIER_YARD.x1&&y>=PIER_YARD.y0&&y<=PIER_YARD.y1)return'pier';
 const p=plotUnder(px,py);if(p>=0)return PLOTS[p].id;
 if(px<(LODGE-.8)*T)return y<YARD?'lodge':'farm';
 if(x<56)return y<76?'walk':x>=LODGE&&y>=78?'cafe':'lot2';if(x<90)return y<50?'lalu':'temple';return wildAt(px,py)?'wild':campAt(px,py)?'camp':y<47?'lot3':'ita'}
const placeOf=k=>placeAt(P[k].x,P[k].y,!!boatSeat(k));
/* 小字：屋裡寫房間 */
function placeName(px,py,boat){const id=placeAt(px,py,boat),i=id==='lodge'?look[at(px/T|0,py/T|0)]:-1;return i>=0?ROOMS[i][0]:PLACES[id].n}

/* ───────── 走到新地區的提示 ─────────
   和湖上的景點介紹共用同一個框（#sight），所以不會兩個疊在一起，同一個地方也不會講兩次。
   緩衝：要在新地區待滿 PLACE_HOLD 秒才算；離開不到 PLACE_REST 秒又走回來，就不再跳 */
const PLACE_HOLD=.45,PLACE_REST=20,PLACE_SHOW=2.5;
let placeNow='',placeNext='',placeSince=0;const placeLeft={};
function placeTick(b){if(S.z||C||landPlan||open()||clock<partyCard)return;const id=placeAt(S.x,S.y,!!b);
 if(id===placeNow){placeNext='';return}if(id!==placeNext){placeNext=id;placeSince=clock}
 if(placeNow&&clock-placeSince<PLACE_HOLD)return;
 const from=placeNow;placeNow=id;placeNext='';if(from)placeLeft[from]=clock;
 const seen=obj(obj(store.get().places)[me]),first=!seen[id];if(first){seen[id]=1;store.set({places:{...store.get().places,[me]:seen}})}
 if(!from&&id==='lodge'||clock-(placeLeft[id]??-99)<PLACE_REST)return;
 if(!b&&clock-(sightAt[id]??-999)<120)return; /* 靠岸前才介紹過 */
 const q=PLACES[id],lake=first&&q.lake;placeCard((lake?PLACES.lake.n+'・':'')+q.n,q.say,first&&from?spotNote(id)||'第一次到這裡':'','place'+(first?' first':'')+(lake?' long':''),first?PLACE_SHOW+1:PLACE_SHOW)}
function placeCard(name,text,small,cls,sec){const e=$('sight');$('sightName').textContent=name;$('sightText').textContent=text;$('sightNew').textContent=small;
 e.className=cls;e.hidden=true;void e.offsetWidth;e.hidden=false;e.style.setProperty('--stay',sec+'s');sightHide=clock+sec} /* 先藏再開，動畫才會重新播 */

/* ───────── 新的地面 ───────── 由 house/art.js 的 groundTile 呼叫，q 是亂數 */
function placeTile(r,q,f,x,y){const X=x*T,Y=y*T;
 if(f===11){r(X,Y,T,T,'#8b91a0');for(let i=0;i<4;i++){r(X,Y+i*4,T,1,'#c3cad6');r(X,Y+i*4+3,T,1,'#565c6c')}if(q()<.35)r(X+(q()*10|0),Y+4*(q()*4|0),5,1,'#eef4fa')}
 else if(f===12){r(X,Y,T,T,'#5e5a63');for(let j=0;j<2;j++)for(let i=-1;i<2;i++){const a=X+i*10+(j+y*2&1?5:0),b=Math.max(X,a),w=Math.min(X+T,a+9)-b;if(w>0){const v=q();r(b,Y+j*8,w,7,v<.33?'#96899a':v<.66?'#8b8091':'#a19398');r(b,Y+j*8,w,1,'#b3a7ae')}}if(q()<.1)r(X+(q()*8|0),Y+(q()*10|0),6,2,'#e6eff7')}
 else{for(let i=0;i<4;i++){r(X,Y+i*4,T,4,(x+y*4+i)%3?'#a5835a':'#997850');r(X,Y+i*4+3,T,1,'#6e5237')}r(X+((x*7+y*5)%14),Y+(y*3%4)*4+1,1,1,'#5c432c');if(q()<.2)r(X+(q()*8|0),Y+4*(q()*4|0),6,2,'#e6eff7')}}

/* 新空地的草和院子不一樣：二區是冬天的黃草，伊達邵是湖邊的青草和紫色小花 */
function plotGrass(r,q,x,y){const X=x*T,Y=y*T,gold=plotAt(x,y)===0,[a,b,tuft,tip]=gold?['#7f8450','#79804c','#a9a562','#d3bf78']:['#437a68','#3f7462','#5f9c86','#86bfa6'];r(X,Y,T,T,(x+y)%2?a:b);
 for(let i=0;i<3;i++){const u=X+(q()*13|0),v=Y+(q()*11|0);r(u,v+1,1,3,tuft);r(u+2,v,1,4,tuft);r(u+2,v,1,1,tip)}
 if(q()<.12){const u=X+(q()*6|0),v=Y+(q()*9|0);r(u+1,v,7,5,'#c9d8e4');r(u,v+1,9,3,'#c9d8e4');r(u+1,v,6,3,'#eef4fa')}
 else if(q()<(gold?.08:.16)){const u=X+3+(q()*7|0),v=Y+3+(q()*7|0),c=gold?'#e8a04f':'#c9a3f0';r(u,v+1,3,1,c);r(u+1,v,1,3,c);r(u+1,v+1,1,1,'#fff6d8')}}

/* 空地的牌子：原本的小房子牌子下面掛著一塊寫號碼的板子，顏色和小地圖一樣 */
const plotSigns=[];
function plotSign(i){return plotSigns[i]??=(()=>{const[c,g]=mk(68,46),r=rect(g),{no,c:k}=PLOTS[i];c.snow=landSignC.snow;g.drawImage(landSignC,0,0);r(27,21,1,3,INK);r(40,21,1,3,INK);r(25,23,18,14,INK);r(26,24,16,12,k);r(26,24,16,1,'#ffffff66');
 for(const[a,b,w,h]of[[[33,26,3,8],[32,27,1,1],[32,33,5,1]],[[31,26,6,2],[35,28,2,1],[31,29,6,2],[31,31,2,1],[31,32,6,2]],[[31,26,6,2],[35,28,2,4],[32,29,3,2],[31,32,6,2]]][no-1])r(a,b,w,h,'#fff');return c})()}
/* 每塊空地的牌子立在哪裡：[左邊的點 x, 底部的點 y]，路從下面穿過去 */
const PLOT_SIGNS=[[29*T-2,76*T],[107*T-2,47*T]];
/* 空地的邊界：沿著路和樹叢插一排小旗子 */
const PLOT_FLAGS=PLOTS.flatMap(({x0,y0,x1,y1,c},i)=>{const a=[];for(let x=x0;x<=x1+1;x+=5)for(const y of[y0,y1+1])if(i||y!==y0||x!==31)a.push([x*T,y*T+(y===y0?1:0),c]);for(let y=y0+6;y<y1;y+=6)a.push([x0*T,y*T,c],[(x1+1)*T,y*T,c]);return a});
function placeItems(g,r,cx,cy,t){const list=[];
 PLOT_SIGNS.forEach(([x,y],i)=>{if(x-cx<VW&&x+68>cx&&y-46-cy<VH&&y>cy)list.push({y:y-2,d(){drawSnowy(g,plotSign(i),x-cx,y-46-cy)}})});
 for(const[x,y,c]of PLOT_FLAGS){const X=x-cx|0,Y=y-cy|0;if(X<-12||Y<0||X>VW+4||Y>VH+20)continue;list.push({y,d(){const w=REDUCED?0:Math.round(Math.sin(t*3+x*.1+y));r(X-1,Y-17,3,18,INK);r(X,Y-16,1,16,'#c9a87a');for(let i=0;i<7;i++)r(X+1+i,Y-16+(i>3?w:0),1,6-(i>>1),i===6?INK:c)}})}
 return list}
