'use strict';
/* ───────── 右上角小地圖和大地圖 ─────────
   地形先畫成一張小圖（一格一點），只有房子蓋好、拆掉（mapStale）或雪積起來、融掉時才重畫；人、船、碼頭每秒畫幾次疊上去。
   新手引導有給目標（guideSpot，回傳 {x,y} 點座標）就閃一個記號，太遠就貼在邊緣指方向；沒有這個函式也沒關係 */
const MINI={w:30,h:23,k:4,every:.12},[mapC,mapPen]=mk(MW,MH); /* 看得到幾格、一格幾點、幾秒畫一次 */
const MAP_ROOM=['#b98a5e','#a8bcb0','#a8707a','#7f93b8','#8f86b5','#b58a9c','#a8855e'];
/* 每一格的顏色 */
function mapHue(x,y){const i=at(x,y),f=floor[i],b=built[i],p=plotAt(x,y);
 if(b)return obj(W.land[landId(x,y)]).by===me?'#ffd15a':'#a87a58';
 if(solidTree.has(i))return'#24493f';
 if(f===6)return['#4f8ea6','#3b7694','#2c5f82','#235072'][Math.min(3,lakeDeep[i]>>1)];
 if(p>=0)return mixHue('#dfe8f2',PLOTS[p].c,(x+y)%2?.42:.34);
 if(f===10||f===14)return'#c98f56';if(f===13||f===9)return'#a58a68';if(f===11||f===12)return'#b9a9ae';if(f===7)return'#8f9aa8';
 const d=x<LODGE&&y>=48&&y<74?FIELDS.findIndex(q=>x>=q.x&&x<q.x+6&&y>=q.y&&y<q.y+5):-1;if(d>=0)return fieldWho(d)===me?'#ffd15a':fieldWho(d)?'#8a6a48':'#a98a62';
 if(x>=COOP.x&&x<COOP.x+6&&y>=COOP.y&&y<COOP.y+3)return'#4b8a66';
 if(f===8&&wildAt((x+.5)*T,(y+.5)*T))return'#8a80b0'; /* 史萊姆荒地 */
 if(f===8)return x>=LODGE?'#8f9a6a':mapWhite?'#cfdce8':'#a3c39a';
 if(f)return MAP_ROOM[look[i]]||'#a8855e';
 return x>=LODGE?'#1c332f':'#141d2c'}
const solidTree=new Set([...TREES,...LAKE_TREES].map(([x,y])=>at(x,y)));
let mapWhite=true; /* 地上有沒有雪：院子的顏色不一樣 */
function mapDraw(){const white=skyNow().cover>.5;if(white!==mapWhite){mapWhite=white;mapStale=true}if(!mapStale)return;mapStale=false;const r=rect(mapPen);for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)r(x,y,1,1,mapHue(x,y))}

/* ── 小地圖 ── */
const miniC=$('miniMap'),miniG=miniC.getContext('2d');miniC.width=MINI.w*MINI.k;miniC.height=MINI.h*MINI.k;let miniAt=-9,miniBottom=0;
const miniFoot=()=>miniBottom;
/* 左上角是哪一格。貼著地圖邊緣就不再往外捲 */
const miniView=()=>[clamp(S.x/T-MINI.w/2,0,MW-MINI.w),clamp(S.y/T-MINI.h/2,0,MH-MINI.h)];
const guidePoint=()=>{const q=typeof guideSpot==='function'?guideSpot():null;return q&&Number.isFinite(q.x)&&Number.isFinite(q.y)?q:null};
/* 點座標換成小地圖上的位置；out 是在外面，位置貼到邊緣 */
function miniSpot(px,py){const[a,b]=miniView(),k=MINI.k,W0=MINI.w*k,H0=MINI.h*k,x=(px/T-a)*k,y=(py/T-b)*k,out=x<3||y<3||x>W0-3||y>H0-3;if(!out)return{x,y,out};
 const mx=clamp((S.x/T-a)*k,5,W0-5),my=clamp((S.y/T-b)*k,5,H0-5),dx=x-mx,dy=y-my,q=Math.min(dx>0?(W0-5-mx)/dx:dx<0?(5-mx)/dx:9,dy>0?(H0-5-my)/dy:dy<0?(5-my)/dy:9,1);return{x:mx+dx*q,y:my+dy*q,out,turn:Math.atan2(dy,dx)}}
/* 自己：白邊的紅箭頭，dir 0 下 1 左 2 右 3 上 */
function mapArrow(r,x,y,dir,c){x=Math.round(x);y=Math.round(y);const up=dir===0||dir===3,s=dir===0||dir===2?1:-1;for(const[k,e]of[[INK,2],['#fff',1],[c,0]])for(let i=-e;i<=5+e;i++){const w=Math.min(4+e,Math.ceil((6-i)*.8)+(e>>1)),o=(i-3)*s;if(w<=0)continue;if(up)r(x-w+1,y+o,w*2-1,1,k);else r(x+o,y-w+1,1,w*2-1,k)}}
const mapDot=(r,x,y,c,n=3)=>{x=Math.round(x-n/2);y=Math.round(y-n/2);r(x-1,y-1,n+2,n+2,INK);r(x,y,n,n,c)};
const mapBoat=(r,x,y,c)=>{x|=0;y|=0;r(x-4,y-1,9,4,INK);r(x-3,y,7,2,c);r(x-1,y-4,3,4,INK);r(x,y-3,1,3,'#fff')};
/* 買東西的地方：民宿櫃台（counterSpot）和對岸的攤子（STALLS），回傳點座標 */
const mapShops=()=>{const c=typeof counterSpot==='function'?counterSpot():null;return[...(c?[[c.x,c.y]]:[]),...(typeof STALLS==='undefined'?[]:STALLS.map(s=>[s.at[0]*T,s.at[1]*T]))]};
/* 店的記號：紅白棚子的小攤 */
const mapShop=(r,x,y)=>{x=Math.round(x);y=Math.round(y);r(x-5,y-5,11,10,INK);r(x-4,y-1,9,5,'#fbf0d2');r(x-1,y+1,3,3,'#8a5d39');for(let i=0;i<3;i++){r(x-4+i*3,y-4,3,3,i%2?'#fff':'#e2574c')}};
function miniDraw(){mapDraw();const g=miniG,r=rect(g),[a,b]=miniView(),k=MINI.k,on=q=>!q.out;g.imageSmoothingEnabled=false;g.drawImage(mapC,a,b,MINI.w,MINI.h,0,0,MINI.w*k,MINI.h*k);
 for(const d of DOCKS){const q=miniSpot((d.deck.x+d.deck.w/2)*T,(d.deck.y+d.deck.h/2)*T);if(on(q)){r(q.x-3|0,q.y-3|0,7,7,INK);r(q.x-2|0,q.y-2|0,5,5,'#fff');r(q.x|0,(q.y-1|0),1,3,'#24406a')}}
 const seen=sightsSeen();for(const s of SIGHTS)if(!DOCKS.some(d=>d.id===s.id)){const q=miniSpot(s.at[0]*T,s.at[1]*T);if(on(q)){r(q.x-1|0,q.y-3|0,3,7,INK);r(q.x-3|0,q.y-1|0,7,3,INK);const c=seen[s.id]?'#c5d3e4':'#ffd15a';r(q.x|0,q.y-2|0,1,5,c);r(q.x-2|0,q.y|0,5,1,c)}}
 for(const o of BOATS){const q=miniSpot(o.x,o.y);if(on(q))mapBoat(r,q.x,q.y,o.c[2])}
 for(const j of crew())if(j!==me&&here(j)&&!boatSeat(j)){const q=miniSpot(P[j].x,P[j].y);if(on(q))mapDot(r,q.x,q.y,'#7fe08a')}
 {const o=S.b?BOATS[S.b.n]:S,q=miniSpot(o.x,o.y),R=REDUCED?9:6+clock%1.4*5|0;g.globalAlpha=REDUCED?.8:Math.max(0,1-clock%1.4/1.4);g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(q.x,q.y,R,0,7);g.stroke();g.globalAlpha=1;mapArrow(r,q.x,q.y,S.dir,'#ff5d5d')}
 const goal=guidePoint();if(goal){const q=miniSpot(goal.x,goal.y),lit=REDUCED||Math.floor(clock*3)%2===0;if(q.out){g.save();g.translate(Math.round(q.x),Math.round(q.y));g.rotate(q.turn);for(const[c,e]of[[INK,1],['#ffe14d',0]]){g.fillStyle=c;g.beginPath();g.moveTo(5+e,0);g.lineTo(-3-e,-4-e);g.lineTo(-3-e,4+e);g.fill()}g.restore()}else{r(q.x-4|0,q.y-4|0,9,9,INK);r(q.x-3|0,q.y-3|0,7,7,lit?'#ffe14d':'#a8801f');r(q.x-1|0,q.y-1|0,3,3,INK)}}
 for(const[x,y]of mapShops()){const q=miniSpot(x,y);if(on(q))mapShop(r,q.x,q.y)}
 const n=placeName(S.x,S.y,!!S.b);if($('miniName').textContent!==n)$('miniName').textContent=n}
function miniTick(){if($('mini').hidden||clock-miniAt<MINI.every&&clock>=miniAt)return;miniAt=clock;miniDraw()}
/* ui() 會叫。搬家具、蓋房子、開視窗時先收起來：蓋房子有自己的切換按鈕，搬家具要看清楚放哪裡 */
function miniUi(){const on=playing&&!!S&&!C&&!landPlan&&!open()&&!arrive,e=$('mini');e.hidden=!on;miniBottom=on?e.offsetTop+e.offsetHeight:0;miniAt=-9}

/* ── 大地圖 ── */
const pct=(v,n)=>(v/n*100).toFixed(2)+'%';
function mapPin(cls,x,y,text=''){const e=el('span',{className:cls,textContent:text});e.style.left=pct(x,MW);e.style.top=pct(y,MH);return e}
function showMap(){if(!playing||S.z||C||landPlan||open())return;mapDraw();const c=$('mapPic'),g=c.getContext('2d');c.width=MW*2;c.height=MH*2;g.imageSmoothingEnabled=false;g.drawImage(mapC,0,0,MW*2,MH*2);
 const seen=sightsSeen(),been=obj(obj(store.get().places)[me]),now=placeOf(me),left=[...SIGHTS.filter(s=>!seen[s.id]&&!been[s.id]).map(s=>s.n),...['walk','lot2','lot3','cafe','wild'].filter(i=>!been[i]).map(i=>PLACES[i].n)],mine=landMine(),goal=guidePoint();
 const pins=[...Object.entries(PLACES).filter(([id])=>id!=='camp').map(([id,q])=>mapPin('area'+(id===now?' now':''),...q.at,q.short||q.n)),
  ...SIGHTS.filter(s=>!DOCKS.some(d=>d.id===s.id)).map(s=>mapPin('spot'+(seen[s.id]?'':' new'),...s.at,s.n)),
  ...mapShops().map(([x,y])=>mapPin('mart',x/T,y/T)),
  ...BOATS.map(b=>{const e=mapPin('ship',b.x/T,b.y/T);e.style.background=b.c[2];return e}),
  ...crew().filter(k=>k!==me&&here(k)).map(k=>mapPin('who',P[k].x/T,P[k].y/T)),
  ...(goal?[mapPin('goal',goal.x/T,goal.y/T)]:[]),mapPin('self',S.x/T,S.y/T)];
 $('mapPins').replaceChildren(...pins);
 const row=k=>{const i=new Image,at=boatSeat(k);i.src=FACE[roleOf(k)].src;i.alt='';i.className='px';return el('li',{},i,el('b',{textContent:k===me?'你':nameOf(k)}),el('span',{textContent:at?`在${at.n}上`:placeName(P[k].x,P[k].y,false)}))};
 $('mapWho').replaceChildren(...[me,...crew().filter(k=>k!==me&&here(k))].map(row));
 $('mapLeft').textContent=left.length?`還沒去過：${left.join('、')}`:'每個地方都去過了，厲害！';
 $('mapMine').textContent=mine?`金色的格子是你蓋的房子，一共 ${mine} 格：${PLOTS.map((p,i)=>[p.n,landMine(i)]).filter(q=>q[1]).map(q=>`${q[0]} ${q[1]} 格`).join('、')}。`:'你還沒有蓋房子。兩塊空地都可以蓋，人不用過去。';
 $('mapSeals').textContent=`集章本 ${sealCount()}／${sealAll()}`;$('mapFeats').textContent=`成就 ${featSum()}`;truckMap();show('map')}
$('mini').onclick=()=>{$('mini').blur();showMap()};
WINDOWS.KeyM=WINDOWS.KeyG=['map',showMap];
GUIDE.splice(GUIDE.findIndex(([k])=>k[0]==='H'),2,[['M','G'],'大地圖，看大家在哪裡'],[['H','Esc'],'這個說明、關掉視窗']);
