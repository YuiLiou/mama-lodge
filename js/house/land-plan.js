'use strict';
/* ───────── 蓋房子的操作 ─────────
   先在畫面上畫草稿，按「蓋好」才一次付錢、一次寫入。人留在原地，只有鏡頭移到空地。
   landPlan：tool 現在的工具（種類代號，或 erase 擦草稿、drop 拆自己的、pan 移動畫面、house 放背包裡的房子、
     pack 選整棟、paint 換顏色、sign 寫門牌。最後三種是點一下，見 pack.js、paint.js、plate.js）
     cells 草稿、drops 要拆的格子、house 還沒放定的那一棟（bag 是背包裡的代號）、pack 選到的整棟、want 草稿加那一棟（畫圖用）
     bad 不能蓋的格子、why 原因、n 幾格、cost 多少錢（負的是拿回來的） */
const LAND_ONCE=60,LAND_MOST=300; /* 自己畫的一次最多幾格（整棟收、整棟蓋、整棟換顏色不算在內）、每人最多幾格 */
let landBusy=false; /* 正在存檔。存好之前不能再送一次，錢才不會算錯 */
const landFingers=new Map();

/* ───────── 能不能蓋 ───────── 先把家具、人、字條、別人的門口記到格子上，檢查很多格時才快 */
function landScene(){const s={f:new Map(),p:new Map(),n:new Set(),door:new Map()};
 for(const f of FURN)if(!f.on&&(f.y+f.d>LAND||f.x>=LODGE))for(const[x,y]of tiles(f))s.f.set(at(x,y),f);
 for(const k in P)for(const[a,b]of[[-5,-6],[4,-6],[-5,0],[4,0]])s.p.set(at((P[k].x+a)/T|0,(P[k].y+b)/T|0),k);
 for(const id in W.notes){const o=W.notes[id];if(o&&isWho(o.k))s.n.add(at(o.x|0,o.y|0))}
 for(let i=0;i<built.length;i++)if(built[i]&&LAND_OF[built[i]-1]==='door'){const x=i%MW,y=i/MW|0,k=obj(W.land[landId(x,y)]).by;if(k!==me)for(const d of landAcross(x,y,landAt)?[MW,-MW]:[1,-1])s.door.set(i+d,k)}
 return s}
const landWho=k=>isWho(k)?nick(k):'別人';
/* 這一格能不能蓋 t：空白代表可以，否則回傳原因 */
function landWhy(x,y,t,s=landScene()){const i=at(x,y),o=W.land[landId(x,y)],f=s.f.get(i),k=s.p.get(i);
 if(!(LAND_OF[t]==='floor'?landBed:landSpot)(x,y))return LAND_TREES.has(i)?'這裡有樹':'只能蓋在空地的草地上';
 if(o&&o.by!==me)return`這是${landWho(o.by)}蓋的`;
 if(f&&LAND_OF[t]!=='floor')return`這裡放著${f.n}`;
 if(!LAND_SHUT[t+1]||LAND_SHUT[built[i]])return'';
 return k?k===me?'你站在這裡':nick(k)+'在這裡':s.n.has(i)?'這裡貼了字條':s.door.has(i)?`會擋住${landWho(s.door.get(i))}的門口`:''}
/* 這一格能不能拆 */
const landHeld=(x,y,s=landScene())=>{const f=s.f.get(at(x,y));return f&&!f.yard&&landFloor(x,y)?`上面有${f.n}，要先搬走`:''};
/* 蓋完會不會有地方進不去。只看原本走得到、蓋完走不到的，本來就被圍住的不算。
   二區有兩條路可以到。先假裝湖畔步道不通再算一次，樹叢的缺口才不會被人堵起來 */
const LAND_BYPASS=[at(41,30)];
const landOneWay=map=>{const q=map.slice();for(const i of LAND_BYPASS)q[i]=1;return reachOf(q)};
/* 擋路的格子變成 m 之後，會不會有原本走得到的地方走不到。放東西在草地上時由 core/map.js 的 problem 問 */
const landCuts=m=>[[reached??=reachOf(solid),reachOf(m)],[landOneWay(solid),landOneWay(m)]].some(([was,now])=>was.some((v,i)=>v&&!m[i]&&!now[i]));
function landSealed(want,drops,bad){const m=solid.slice();
 for(const c of want.values()){const i=at(c.x,c.y);if(LAND_SHUT[c.t+1])m[i]=1;else if(LAND_SHUT[built[i]])m[i]=0}
 for(const id of drops){const[x,y]=id.split('_');if(LAND_SHUT[built[at(+x,+y)]])m[at(+x,+y)]=0}
 const was=reached??=reachOf(solid),now=reachOf(m),lost=(was,now)=>{let n=0;for(let i=0;i<m.length;i++)if(was[i]&&!m[i]&&!now[i]){bad.add(landId(i%MW,i/MW|0));n++}return n};
 let why=lost(was,now)||lost(landOneWay(solid),landOneWay(m))?'圍起來會進不去，要留一個門':'';
 if(!why)for(const f of FURN){if(f.flat||f.loose||f.y+f.d<=LAND&&f.x<LODGE)continue;const near=map=>tiles(f).some(([x,y])=>[1,-1,MW,-MW].some(d=>map[at(x,y)+d]));if(near(was)&&!near(now)){tiles(f).forEach(([x,y])=>bad.add(landId(x,y)));why=`會把${f.n}圍住`}}
 return why}
/* 把整份草稿算一遍：幾格、多少錢、哪裡不行 */
function landReview(){const p=landPlan,s=landScene();if(p.house&&p.house.bag&&!bagThere(p.house)){p.house=null;p.tool='wall';landHint('這棟房子已經不在背包裡了')}const h=p.house;p.want=new Map(p.cells);p.bad=new Set();p.why='';p.n=p.cost=0;let total=landMine();
 if(h)for(const[a,b,t,text,low=-1]of h.cells)p.want.set(landId(h.x+a,h.y+b),{x:h.x+a,y:h.y+b,t,...(low>=0?{f:low}:{}),...(h.bag?{bag:true,s:text}:{})});
 paintReview();const no=(id,why)=>{if(why){p.bad.add(id);p.why||=why}};
 for(const[id,c]of p.want){const{x,y,t,bag,paint}=c,o=W.land[id],own=o&&o.by===me;if(own&&landSame(o,c)&&!bag)continue;if(!paint)no(id,landWhy(x,y,own&&o.t===t&&c.f!==undefined?c.f:t,s));p.n++;p.cost+=bag?o?-landRefund(o):0:landCost(c,o);if(!o)total++} /* 背包裡的已經付過錢；蓋掉自己原有的，等於先拆掉那一格（沒變的那一層不算） */
 for(const id of p.drops){const o=W.land[id];if(!o||o.by!==me||p.want.has(id)){p.drops.delete(id);continue}const[x,y]=id.split('_');no(id,landHeld(+x,+y,s));p.n++;p.cost-=landRefund(o);total--}
 if(p.n-(h&&h.bag?h.cells.length:0)-(p.paint?p.paint.n:0)>LAND_ONCE)p.why||=`一次最多 ${LAND_ONCE} 格`;if(total>LAND_MOST&&total>landMine())p.why||=`每個人最多蓋 ${LAND_MOST} 格`;
 if(!p.why&&p.n)p.why=landSealed(p.want,p.drops,p.bad);if(!p.why&&p.cost>money)p.why=`還差 ${p.cost-money} 枚，去打史萊姆賺錢吧`;packReview(s)}

/* ───────── 開始與結束 ───────── 從選單開始用 landBegin：蓋東西要先挑樣式，確認後才能畫（landAsk），挑好之前拿的是移動畫面 */
function landBegin(tool,house=''){const ask=!!LAND_KINDS[tool];landStart(ask?'pan':tool,house);if(ask)landAsk(tool)}
function landStart(tool='wall',house=''){if(!playing||S.z||C||boatBusy())return;const bag=tool==='bag'&&bagHold(house);if(tool==='bag'&&!bag)return;
 if(!landPlan){const zone=landNear(),{x0,y0,x1,y1,view}=PLOTS[zone],[x,y]=onLand()?[clamp(S.x/T|0,x0,x1),clamp(S.y/T|0,y0,y1)]:view;landPlan={zone,tool:'wall',cells:new Map(),drops:new Set(),want:new Map(),bad:new Set(),house:null,why:'',n:0,cost:0,x,y,tx:(x+.5)*T,ty:(y+.5)*T,stroke:null,brush:false,cursor:false,hint:'',till:0,next:0,foot:0}}
 keys.clear();stickOff();held=false;near=null;landFingers.clear();
 if(bag){landPlan.pack=landPlan.paint=null;landPlan.house={...bag,x:0,y:0};landPlan.tool='house';[landPlan.house.x,landPlan.house.y]=landRoom(landPlan.house)}else landUse(tool);
 landRefresh();ui()}
/* 先看哪一塊：站在哪一塊（或旁邊的路上）就看哪一塊，在伊達邵街上看伊達邵的，其他地方看上次那一塊 */
let landZone=0;
const landNear=()=>onLand()?plotUnder(S.x,S.y):{ita:1,lot3:1,camp:1,wild:1,lot2:0}[placeAt(S.x,S.y,!!S.b)]??landZone;
/* 換一塊空地看。草稿留著，可以幾塊一起蓋；還沒放定的房子跟著過去 */
function landGo(i){const p=landPlan;if(!p||p.zone===i)return;const{view:[x,y]}=PLOTS[i];p.zone=landZone=i;p.stroke=null;p.x=x;p.y=y;p.tx=(x+.5)*T;p.ty=(y+.5)*T;p.cursor=false;landFingers.clear();cam.x=p.tx;cam.y=p.ty;if(p.house)[p.house.x,p.house.y]=landRoom(p.house);landRefresh()}
function landStop(){landPlan=null;landFingers.clear();ui()}
/* 換工具。還沒放定的房子放回背包 */
function landUse(tool){const p=landPlan;p.pack=p.paint=p.house=null;p.tool=tool;p.hint='';p.stroke=null;landRefresh()}
/* 離鏡頭最近、整間都放得下的位置 */
function landRoom(h){const p=landPlan,s=landScene(),cx=Math.round(p.tx/T-h.w/2),cy=Math.round(p.ty/T-h.h/2);const{x0,y0,x1,y1}=PLOTS[p.zone];let best=[clamp(cx,x0,x1+1-h.w),clamp(cy,y0,y1+1-h.h)],bd=1e9;
 for(let y=y0;y<=y1+1-h.h;y++)for(let x=x0;x<=x1+1-h.w;x++){const d=Math.hypot(x-cx,y-cy);if(d<bd&&h.cells.every(([a,b,t])=>!W.land[landId(x+a,y+b)]&&!landWhy(x+a,y+b,t,s))){bd=d;best=[x,y]}}
 p.tx=(best[0]+h.w/2)*T;p.ty=(best[1]+h.h/2)*T;return best}

/* ───────── 畫草稿 ───────── */
const landHint=why=>{landPlan.hint=why;landPlan.till=clock+2.5};
function landMark(x,y,s){const p=landPlan,id=landId(x,y),o=W.land[id];if(!landIn(x,y))return;
 if(p.tool==='erase'){p.cells.delete(id);p.drops.delete(id);return}
 const full=()=>p.cells.size+p.drops.size>=LAND_ONCE&&!p.cells.has(id)&&!p.drops.has(id)&&(landHint(`一次最多 ${LAND_ONCE} 格，先蓋好再繼續`),true);
 /* 兩層的先拆上面，地板留著（草稿多一個 cut）；蓋好之後再拆一次才拆地板 */
 if(p.tool==='drop'){const c=p.cells.get(id);if(c&&!c.cut){p.cells.delete(id);return}if(!o)return;if(o.by!==me)return landHint(`這是${landWho(o.by)}蓋的`);const{top,low}=landParts(o),two=top>=0&&low>=0,why=two?'':landHeld(x,y,s);if(why)return landHint(why);
  p.stroke.on??=!c&&!p.drops.has(id);if(!p.stroke.on){p.drops.delete(id);p.cells.delete(id)}else if(!full()){if(two)p.cells.set(id,{x,y,t:low,cut:true});else p.drops.add(id)}return}
 const t=landTile(p.tool),why=landWhy(x,y,t,s);if(why)return landHint(why);
 /* 地板鋪在最底下，其他的放在地板上面，另一層照舊（專案主人：「地板應該改成不管上面有什麼東西都可以鋪」） */
 const was=p.drops.has(id)?null:p.cells.get(id)||o,now=was?landParts(was):{top:-1,low:-1};now[LAND_OF[t]==='floor'?'low':'top']=t;const c=landJoin(now);
 if(o&&landSame(o,c)){p.cells.delete(id);p.drops.delete(id);return}
 if(full())return;p.drops.delete(id);p.cells.set(id,{x,y,...c})}
/* 從上一格一格一格走到 (x,y)，不走斜的，牆才不會有縫 */
function landLine(x,y){const k=landPlan.stroke,s=landScene();for(;;){landMark(k.x,k.y,s);if(k.x===x&&k.y===y)break;if(Math.abs(x-k.x)>=Math.abs(y-k.y))k.x+=Math.sign(x-k.x);else k.y+=Math.sign(y-k.y)}landRefresh()}
const landTo=(x,y)=>{const p=landPlan,q=PLOTS[p.zone];p.x=clamp(x,q.x0,q.x1);p.y=clamp(y,q.y0,q.y1)};
const landHold=(x,y)=>{const h=landPlan.house,q=PLOTS[landPlan.zone];h.x=clamp(x,q.x0,q.x1+1-h.w);h.y=clamp(y,q.y0,q.y1+1-h.h)};
function landMove(e){const p=landPlan,k=p.stroke,[a,b]=spot(e);k.e={clientX:e.clientX,clientY:e.clientY};
 if(p.house){const x=Math.round(a-k.dx),y=Math.round(b-k.dy);if(x!==p.house.x||y!==p.house.y){landHold(x,y);landRefresh()}return}
 const x=Math.floor(a),y=Math.floor(b);if(x!==k.x||y!==k.y){landLine(x,y);landTo(x,y)}}
const landPan=(x,y)=>{const p=landPlan,q=PLOTS[p.zone],a=(q.x0-1)*T,b=(q.x1+2)*T,mid=(a+b)/2;cam.x=p.tx=clamp(cam.x-x,Math.min(a+VW/2,mid),Math.max(b-VW/2,mid));cam.y=p.ty=clamp(cam.y-y,(q.y0-3)*T,q.y1*T)};
view.addEventListener('pointerdown',e=>{const p=landPlan;if(!p||open()||e.button>0)return;if(e.pointerType!=='mouse'&&!touch){touch=true;ui()}try{view.setPointerCapture(e.pointerId)}catch{}
 landFingers.set(e.pointerId,{x:e.clientX,y:e.clientY});p.cursor=false;
 /* 第二根手指放上來：剛剛那一筆不算，改成移動畫面 */
 if(landFingers.size>1){p.tap=null;const k=p.stroke;if(k){p.cells=k.cells;p.drops=k.drops;if(p.house)[p.house.x,p.house.y]=k.at;p.stroke=null;landRefresh()}return}
 if(p.tool==='pan')return;const[a,b]=spot(e),h=p.house,x=Math.floor(a),y=Math.floor(b);if(LAND_TAPS[p.tool]){p.tap={id:e.pointerId,x,y,at:[e.clientX,e.clientY]};return}p.stroke={id:e.pointerId,x,y,cells:new Map(p.cells),drops:new Set(p.drops)};
 if(h){const on=a>=h.x&&a<=h.x+h.w&&b>=h.y-1&&b<=h.y+h.h;Object.assign(p.stroke,{at:[h.x,h.y],dx:on?a-h.x:h.w/2,dy:on?b-h.y:h.h/2});return landMove(e)}
 p.stroke.e={clientX:e.clientX,clientY:e.clientY};landLine(x,y);landTo(x,y)});
view.addEventListener('pointermove',e=>{const p=landPlan,f=landFingers.get(e.pointerId);if(!p||!f)return;const x=e.clientX-f.x,y=e.clientY-f.y;f.x=e.clientX;f.y=e.clientY;
 if(p.stroke){if(p.stroke.id===e.pointerId)landMove(e)}else landPan(x/scale/landFingers.size,y/scale/landFingers.size)});
/* 點一下就好的工具：放開手指才算，拖曳是移動畫面 */
const LAND_TAPS={pack:(x,y)=>packTap(x,y),paint:(x,y)=>paintTap(x,y),sign:(x,y)=>plateTap(x,y)};
view.addEventListener('pointerup',e=>{const p=landPlan,k=p&&p.tap;if(!k||k.id!==e.pointerId)return;p.tap=null;if(LAND_TAPS[p.tool]&&!open()&&Math.hypot(e.clientX-k.at[0],e.clientY-k.at[1])<10){landTo(k.x,k.y);LAND_TAPS[p.tool](k.x,k.y);landRefresh()}});
for(const t of['pointerup','pointercancel'])view.addEventListener(t,e=>{landFingers.delete(e.pointerId);if(landPlan&&landPlan.stroke&&landPlan.stroke.id===e.pointerId)landPlan.stroke=null});
view.addEventListener('wheel',e=>{if(landPlan&&!landPlan.stroke)landPan(-e.deltaX/scale,-e.deltaY/scale)},{passive:true});
/* 鍵盤：方向鍵移動格子或房子，空白鍵畫（按著邊走邊畫），Enter 蓋好，Esc 取消 */
function landKey(e,d){const p=landPlan,button=e.target&&e.target.tagName==='BUTTON';
 if(d){e.preventDefault();const[a,b]=STEP[d];if(p.house){landHold(p.house.x+a,p.house.y+b);p.tx=(p.house.x+p.house.w/2)*T;p.ty=(p.house.y+p.house.h/2)*T;landRefresh();return}
  if(p.cursor)landTo(p.x+a,p.y+b);p.cursor=true;p.tx=(p.x+.5)*T;p.ty=(p.y+.5)*T;if(p.brush&&p.stroke)landLine(p.x,p.y)}
 else if(e.code==='Escape')landStop();
 else if(button)return;
 else if(e.code==='Enter'||e.code==='NumpadEnter'){e.preventDefault();if(!e.repeat){if(packing())packAsk(true);else landBuild()}}
 else if(e.code==='Space'||e.code==='KeyE'){e.preventDefault();if(e.repeat||p.house||p.tool==='pan')return;if(LAND_TAPS[p.tool]){p.cursor=true;LAND_TAPS[p.tool](p.x,p.y);return landRefresh()}p.cursor=p.brush=true;p.stroke={x:p.x,y:p.y};landLine(p.x,p.y)}}
addEventListener('keyup',e=>{const p=landPlan;if(p&&p.brush&&(e.code==='Space'||e.code==='KeyE')){p.brush=false;p.stroke=null}});

/* ───────── 付錢蓋好 ───────── */
const landOnlyDrop=p=>[...p.want.values()].every(c=>c.cut); /* 草稿裡只有要拆的 */
async function landBuild(){const p=landPlan;if(!p||landBusy)return;landReview();if(!p.n||p.why)return landRefresh();
 const now=srv(),map={},was={},mine={},land=W.land,h=p.house&&p.house.bag?p.house:null,bags=obj(W.bags[me]),bag=h&&bags[h.bag]; /* h：從背包拿出來的那一棟 */
 for(const[id,c]of p.want){const{x,y,t}=c,o=W.land[id];if(o&&o.by===me&&landSame(o,c)&&!c.bag)continue;const s={...(c.f>=0?{f:c.f}:{}),...plateKeep(c,o)};was[id]=o;W.land[id]=mine[id]={x,y,t,by:me,at:now,...s};map['land/'+id]={x,y,t,by:me,at:NOW,...s}}
 for(const id of p.drops){was[id]=W.land[id];mine[id]=undefined;delete W.land[id];map['land/'+id]=null}
 const{cost,n}=p,only=landOnlyDrop(p),cells=p.want,drops=p.drops,paint=p.paint,dyed=!!paint&&paint.n===n;landBusy=true;p.paint=null;p.cells=new Map();p.drops=new Set();p.want=new Map();if(p.house){p.house=null;p.tool='pan'}p.stroke=null;landSync(...Object.keys(was));if(h){delete bags[h.bag];map[`bags/${me}/${h.bag}`]=null}landRefresh();
 const id0=h&&landId(h.x+h.cells[0][0],h.y+h.cells[0][1]),ok=await(h?packPay(cost,map,bagDone(h.bag,id0,obj(was[id0]).at)):pay(cost,map));landBusy=false;
 if(ok)toast(only?`拆好了，拿回 ${-cost} 枚`:dyed?`換好顏色了，花了 ${cost} 枚`:`蓋好了，${n} 格`);
 else{ /* 只還原還是自己剛剛改的那幾格；期間重新連上的話，以雲端的為準 */
  if(W.land===land)for(const id in was)if(W.land[id]===mine[id]){if(was[id])W.land[id]=was[id];else delete W.land[id]}landSync(...Object.keys(was));
  if(h){if(W.bags[me]===bags)bags[h.bag]??=bag;toast('沒有成功，房子還在背包裡，請再試一次')}
  if(landPlan===p){for(const[id,c]of cells)if(!p.cells.has(id)&&!c.bag&&!c.paint)p.cells.set(id,c);for(const id of drops)p.drops.add(id);if(p.tool==='paint')p.paint??=paint;if(h&&!p.house&&bagThere(h)){p.house=h;p.tool='house';p.pack=null}}}
 if(landPlan)landRefresh()}

/* ───────── 上下兩條列 ───────── */
const LAND_TOOLS=[...Object.entries(LAND_KINDS).map(([k,q])=>[k,q.n]),['bag','背包'],['erase','擦草稿'],['drop','拆除'],['pack','拆房子'],['paint','換顏色'],['sign','門牌'],['pan','移動畫面']],landKeys={};
for(const[k,n]of LAND_TOOLS){const c=el('canvas',{className:'px'}),b=landKeys[k]=el('button',{type:'button',onclick(){b.blur();if(k==='bag')landBags();else if(LAND_KINDS[k])landAsk(k);else landUse(k)}},...(LAND_KINDS[k]?[c]:[]),el('span',{textContent:n}));b.pic=c;$('landBar').append(b)}
/* 上面那一條列下面的三顆按鈕：切換看哪一塊空地 */
const landZones=PLOTS.map((q,i)=>{const b=el('button',{type:'button',textContent:q.n,onclick(){b.blur();landGo(i)}});b.style.setProperty('--c',q.c);b.setAttribute('aria-label',`看${PLACES[q.id].n}`);$('landZones').append(b);return b});
/* 蓋到一半拿背包裡的房子 */
function landBags(){if(!landPlan||landBusy)return;const e=$('landPickList');e.textContent='';landShelf(e);landPicker('背包')}
/* 挑樣式的視窗。ok 是 [按鈕, 做什麼]，沒有就只有「關閉」 */
function landPicker(title,ok){$('landPickTitle').textContent=title;const b=$('landPickOk');b.hidden=!ok;if(ok){b.textContent=ok[0];b.onclick=()=>{$('landPick').close();ok[1]()}}if(!$('landPick').open)show('landPick')}
/* 按牆、門、窗戶、地板、圍籬、小路都一樣：先挑一種、看價錢，按確認才換成蓋那一種（專案主人：「地板 現在的流程很好 把蓋其他東西的流程也改成這樣」）。
   關掉就維持原本的工具。圍籬和小路只有一種。換牆的時候門和窗戶先跟著同一種，要不一樣再各自選 */
function landAsk(k,now=landPick[k]||0){if(!landPlan||landBusy)return;const{n,p,most}=LAND_KINDS[k],lay=k==='floor'?'鋪':'蓋';
 $('landPickList').replaceChildren(el('p',{className:'hint',textContent:`每格 ${p} 枚。${most>1?'選好按確認':'按確認'}，就可以${k==='floor'?'開始鋪，圍籬、牆、門、樹的下面也能鋪':`在草地或地板上${lay}`}。${k==='wall'?'門和窗戶會先跟著同一種，也可以另外選。':''}`}),
  el('div',{className:'goods small'},...Array.from({length:most},(_,i)=>tile(landSample(k,i),landStyleName(k,i),null,()=>landAsk(k,i),i===now))));
 landPicker(most>1?`選${n}的樣式`:`${lay}${n}`,[`確認，${lay}${landStyleName(k,now)}`,()=>{if(!landPlan)return;if(most>1){landPick[k]=now;if(k==='wall')landPick.door=landPick.window=now;landKeep()}landUse(k)}]);
 $('landPickOk').focus()} /* 電腦按 Enter 就是確認 */
$('landOk').onclick=()=>{$('landOk').blur();if(packing())packAsk(false);else landBuild()};$('landPack').onclick=()=>{$('landPack').blur();if(landPlan&&landPlan.tool==='paint')paintShelf();else packAsk(true)};$('landNo').onclick=landStop;
function landRefresh(){const p=landPlan;if(!p)return;landReview();p.next=clock+.4;let why=p.why||(clock<p.till?p.hint:'');const k=LAND_KINDS[p.tool],by=touch?'用手指':'用滑鼠';
 let help=p.tool==='pack'||p.tool==='paint'?'':p.tool==='sign'?`${touch?'點':'點一下'}自己的門來寫門牌，免費`:p.house?`${touch?'拖曳':'用滑鼠或方向鍵移動'}房子到想放的地方`:p.tool==='pan'?`${by}拖曳來移動畫面`:p.tool==='erase'?`${by}擦掉還沒蓋的草稿`:p.tool==='drop'?`${by}選自己蓋的東西來拆，拿回一半的錢。下面的地板會留著`:`${by}${p.tool==='floor'?'鋪':'畫'}${landStyleName(p.tool,landPick[p.tool])}，每格 ${k.p} 枚${touch?'':'。也可以按方向鍵移動、空白鍵畫'}`;
 let sum=p.n?`共 ${p.n} 格，${p.house&&p.house.bag&&!p.cost?'免費':`${p.cost<0?`拿回 ${-p.cost}`:p.cost} 枚`}`:'';const tap=touch?'點':'點一下',words=p.tool==='pack'?packWords(tap):p.tool==='paint'&&paintWords(tap);if(words)({sum,why,help}=words);
 const e=$('landText'),parts=[...(sum?[el('b',{textContent:sum})]:[]),el('span',{className:why?'bad':'',textContent:why||(sum&&!p.house&&!words?`你有 ${money} 枚`:help)})],key=sum+why+help+money;
 if(e.dataset.key!==key){e.dataset.key=key;e.replaceChildren(...parts)}
 $('landOk').textContent=landBusy?'存檔中':p.n&&landOnlyDrop(p)?'拆掉':'蓋好';$('landOk').disabled=landBusy||!p.n||!!p.why;$('landNo').textContent=p.n?'取消':'離開';packButtons(p.tool==='pack'&&words);paintButtons();
 landZones.forEach((b,i)=>b.setAttribute('aria-pressed',i===p.zone));
 for(const[t]of LAND_TOOLS)landKeys[t].setAttribute('aria-pressed',t===(p.tool==='house'?'bag':p.tool));landKeys.bag.hidden=!bagIds().length;
 const look=LAND_STYLED.map(k=>landPick[k]).join();if(p.look!==look){p.look=look;for(const t in LAND_KINDS){const c=landKeys[t].pic,i=landShot([[0,0,landTile(t)]],1,1);c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0)}}}
/* 由 core/input.js 的 ui() 呼叫 */
function landUi(){miniUi();const on=!!landPlan&&playing;$('landTop').hidden=$('landBar').hidden=$('landZones').hidden=!on;$('view').classList.toggle('planning',on);if(!on)return;landPlan.foot=$('landBar').offsetHeight||0;if(sightHide){sightHide=0;$('sight').hidden=true}} /* 地名提示還沒淡掉就先收起來，不要蓋住下面的工具 */

/* ───────── 每一格畫面 ───────── */
function landCamera(dt){const p=landPlan,k=p.stroke;
 if(k&&k.e){const{clientX:x,clientY:y}=k.e,q=52,v=170*dt,ex=x<q?-1:x>innerWidth-q?1:0,ey=y<q+64?-1:y>innerHeight-q-p.foot?1:0;if(ex||ey){landPan(-ex*v,-ey*v);landMove(k.e)}}
 else if(!landFingers.size){cam.x+=(p.tx-cam.x)*Math.min(1,dt*6);cam.y+=(p.ty-cam.y)*Math.min(1,dt*6)}}
let landCheckAt=0,landLost=0; /* 下次檢查的時間、連續幾次走不到大門口 */
function landTick(){landButton();bagButton();mallButton();if(landPlan&&clock>=landPlan.next)landRefresh();
 /* 兩個人同時蓋，可能剛好把人圍住：走不到大門口超過一秒，就讓他直接回去 */
 if(clock<landCheckAt)return;landCheckAt=clock+.5;landLost=!S.z&&!S.b&&!canReach(S.x/T|0,S.y/T|0)?landLost+1:0;if(landLost)$('landOut').textContent=placeAt(S.x,S.y)==='lot3'?'回到空地入口':'回到大門口';$('landOut').hidden=landLost<3||!!C||!!landPlan||open()}
$('landOut').onclick=()=>{if(!playing||S.z||C||landPlan)return;if(S.x>=LODGE*T&&placeAt(S.x,S.y)==='lot3'){S.x=109*T;S.y=46.5*T;S.dir=0;cam.x=S.x;cam.y=S.y;landLost=0;$('landOut').hidden=true;beat(true);return toast('你回到空地的入口了')}S.x=DOOR[0]*T+8;S.y=DOOR[1]*T+10;S.dir=0;cam.x=S.x;cam.y=S.y;landLost=0;$('landOut').hidden=true;beat(true);toast('你回到大門口了')};
/* 草稿的地面和格線，畫在家具和人下面 */
function landUnder(g,r,cx,cy){const p=landPlan;if(!p)return;const[x0,y0,x1,y1]=landSeen(cx,cy);
 g.save();g.translate(-cx,-cy);g.globalAlpha=.85;for(const c of p.want.values())if((!LAND_SHUT[c.t+1]||c.f>=0)&&c.x>=x0&&c.x<=x1&&c.y>=y0&&c.y<=y1)landFlat(r,c.t,c.x,c.y,c.f??-1);g.globalAlpha=1;g.restore();
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(landBed(x,y)){r(x*T-cx,y*T-cy,T,1,'rgba(255,255,255,.13)');r(x*T-cx,y*T-cy,1,T,'rgba(255,255,255,.13)')}}
/* 不能蓋的格子、要拆的格子、鍵盤的位置，畫在最上面 */
function landOver(g,r,cx,cy){const p=landPlan;if(!p)return;const cell=id=>id.split('_').map((v,i)=>v*T-(i?cy:cx));
 for(const id of p.bad){const[X,Y]=cell(id);r(X,Y,T,T,'rgba(224,85,95,.55)')}
 for(const id of[...p.drops,...[...p.want].filter(q=>q[1].cut).map(q=>q[0])]){const[X,Y]=cell(id);r(X+1,Y+1,14,14,'rgba(224,85,95,.35)');for(let i=0;i<8;i++){r(X+4+i,Y+4+i,2,2,'#fff');r(X+11-i,Y+4+i,2,2,'#fff')}}
 const frame=(X,Y,w,h,c)=>{r(X,Y,w,1,c);r(X,Y+h-1,w,1,c);r(X,Y,1,h,c);r(X+w-1,Y,1,h,c)},h=p.house;
 if(p.pack&&p.pack.ids)packOver(r,cx,cy);if(p.paint&&p.paint.ids)paintOver(r,cx,cy);if(p.tool==='sign')plateOver(r,cx,cy);
 if(h)frame(h.x*T-cx-1,h.y*T-cy-1,h.w*T+2,h.h*T+2,p.why?'#ff9d97':'#8ee88a');else if(p.cursor)frame(p.x*T-cx,p.y*T-cy,T,T,'#f0c96d')}
GUIDE.splice(-2,0,[['空白','Enter'],'蓋房子的時候：畫上去、蓋好，方向鍵移動格子']);
