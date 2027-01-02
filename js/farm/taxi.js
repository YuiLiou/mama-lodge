'use strict';
/* ───────── 計程車 ─────────
   停在農村東邊和荒地入口前的空地，走到旁邊、玄關櫃檯、大地圖都叫得到。司機先問要去哪裡，再說清楚會到哪裡，選「出發」才走（專案主人要求的）。
   四個地方：打史萊姆、農會、民宿、自己的家（有門才算）；已經在附近的不列出來。不收錢，也不載去逛店家，那些要坐船。
   只是把自己的位置換過去，沒有新的雲端欄位。路上有一段轉場動畫，點一下跳過 */
const TAXI_STOPS={farm:{at:[33,32],land:[34.9,34.7]},camp:{at:[118,67],land:[119.9,69.6]}}; /* 車停在哪裡：at 是車子左上角那一格（佔 4×2 格，會擋路），land 是車子旁邊站得到人的位置（格） */
for(const{at:[x,y]}of Object.values(TAXI_STOPS))for(let i=0;i<4;i++)for(const j of[0,1])BLOCKS.push(at(x+i,y+j));
const TAXI_TO={ /* 最後一句要寫到哪裡，因為選項會和它一起出現 */
 camp:{opt:'去打史萊姆',n:'荒地入口',ask:'要去打史萊姆啊？入口很安全，再往南走才有史萊姆，要回來就到入口找我。我載你到湖對岸的「荒地入口」，要出發嗎？',got:'到荒地入口了，往南走就有史萊姆'},
 coop:{opt:'去農會',n:'魚池鄉農會',ask:'要去農會接工作嗎？還是作物熟了？我載你到「魚池鄉農會」門口，要出發嗎？',got:'到農會門口了，田就在南邊'},
 lodge:{opt:'回民宿',n:'民宿',ask:'辛苦了，回去歇一下吧。我載你到「民宿」的大門外，要出發嗎？',got:'到民宿了，大門就在前面'}
};

/* ── 自己的家 ── 連在一起的算一棟（house/pack.js 的 packHouse），要有門才載得到。回傳 [{id 門的代號, n 怎麼稱呼, x, y 下車的位置}]，大棟的排前面 */
function taxiDoor(id){const{x,y}=W.land[id],ways=landAcross(x,y,landAt)?[[0,1],[0,-1]]:[[1,0],[-1,0]],home=(a,b)=>+(packCell(landId(a,b))||!!landShell[at(a,b)]),spot=(a,b)=>({x:(a+.5)*T,y:(b+.7)*T}),ok=([a,b])=>a>0&&b>0&&a<MW-1&&b<MH-1&&canReach(a,b)&&!block(spot(a,b).x,spot(a,b).y);
 const near=ways.map(([a,b])=>[x+a,y+b]).sort((a,b)=>home(...a)-home(...b)),round=[];for(let r=1;r<4;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(Math.max(Math.abs(a),Math.abs(b))===r)round.push([x+a,y+b]);
 const q=near.filter(q=>!home(...q)).find(ok)||round.filter(q=>!home(...q)).find(ok)||near.find(ok);return q?spot(...q):null}
function taxiHomes(){const seen=new Set(),all=[];for(const id of Object.keys(W.land).filter(id=>landRead(id)>=0&&W.land[id].by===me&&LAND_OF[W.land[id].t]==='door').sort()){if(seen.has(id))continue;
  const ids=packHouse(id);ids.forEach(q=>seen.add(q));const doors=ids.filter(q=>LAND_OF[W.land[q].t]==='door').sort((a,b)=>+!plateText(W.land[a])-+!plateText(W.land[b]));
  for(const d of doors){const p=taxiDoor(d);if(!p)continue;all.push({id:'home:'+d,n:plateText(W.land[d])||`${PLOTS[plotAt(W.land[d].x,W.land[d].y)].n}的家`,...p,size:ids.length});break}}
 const used={};return all.sort((a,b)=>b.size-a.size).map(q=>{const n=used[q.n]=(used[q.n]|0)+1;return n>1?{...q,n:`${q.n}（第 ${n} 棟）`}:q})}
/* 下車的位置；家已經拆了就是 null */
function taxiSpot(id){if(TAXI_STOPS[id])return{x:TAXI_STOPS[id].land[0]*T,y:TAXI_STOPS[id].land[1]*T};if(id==='coop')return coopDoor();if(id==='lodge')return{x:GATE[0]*T+T/2,y:(YARD+2.7)*T};return taxiHomes().find(q=>q.id===id)||null}
const taxiNo=()=>S.z?'你倒下了，醒來再搭車':S.b?'先靠岸，下船之後再搭車':C?'先放下手上的東西':landPlan?'先把蓋房子的工具收起來':clock-hurtAt<CALM?`剛被史萊姆打到，先喘口氣，再等 ${Math.ceil(CALM-(clock-hurtAt))} 秒`:'';
/* 真的換位置，沒有動畫。不能去就說原因，回傳 false */
function taxiGo(id){if(!playing)return false;const no=taxiNo(),p=no?null:taxiSpot(id);if(!p){toast(no||'那棟房子已經不在了');return false}
 endSpells(me);soon.length=0;held=false;near=null;const x=p.x+(whoNo(me)%5-2)*9;S.x=block(x,p.y)?p.x:x;S.y=p.y; /* 一起搭車的人不要疊在一起 */S.tx=S.ty=undefined;S.dir=0;S.walk=0;cam.x=S.x;cam.y=S.y;ui();beat(true);return true}

/* ── 司機 ── */
const DRIVER='~driver',driverSay=s=>[[DRIVER,'計程車司機',s]];
let driverShot='';
const driverFace=()=>{if(!driverShot){const[e,g]=mk(20,20),r=rect(g);r(5,5,10,11,INK);r(6,6,8,9,'#f0c39a');r(7,9,1,2,INK);r(12,9,1,2,INK);r(6,11,1,1,'#e89a86');r(13,11,1,1,'#e89a86');r(8,12,4,1,'#a9573f');r(4,2,12,5,INK);r(5,3,10,3,'#2f4a6b');r(5,5,10,1,'#f0c42e');r(3,6,14,2,INK);r(4,6,12,1,'#1f3350');r(3,15,14,5,INK);r(4,16,12,4,'#f2f7fc');r(9,15,2,4,'#c9484f');driverShot=e.toDataURL()}return driverShot};
/* 現在可以去哪裡：[選項, 做什麼]。農會和民宿在農村裡走一下就到，不列 */
const TAXI_NEAR=10*T;
function taxiList(){const here=placeOf(me),home=taxiHomes().filter(q=>Math.hypot(q.x-S.x,q.y-S.y)>TAXI_NEAR),ids=[...(['camp','wild'].includes(here)?[]:['camp']),...(['lodge','farm'].includes(here)?[]:['coop','lodge'])];
 return[...ids.map(id=>[TAXI_TO[id].opt,()=>taxiAsk(id)]),...(home.length?[['回我家',()=>home.length>1?npcAsk(driverSay('你有好幾個家啊，真好。要回哪一個？'),[...home.slice(0,5).map(q=>[q.n,()=>taxiAsk(q.id)]),['先不要']]):taxiAsk(home[0].id)]]:[])]}
/* 叫車。只有一個地方可以去就直接問要不要出發 */
function taxiCall(){if(!playing)return;const no=taxiNo();if(no)return toast(no);const all=taxiList();if(all.length===1)return all[0][1]();npcAsk(driverSay('來了來了。今天農會請客，不收車錢。要去哪裡？'),[...all,['先不要']])}
function taxiAsk(id){if(!playing)return;const no=taxiNo();if(no)return toast(no);const to=taxiTo(id);if(!to)return toast('那棟房子已經不在了');npcAsk(driverSay(to.ask),[['出發',()=>taxiRide(id)],['先不要']])}
/* 去哪裡的說明；家的名字是自己寫的門牌 */
function taxiTo(id){if(TAXI_TO[id])return TAXI_TO[id];const q=taxiHomes().find(q=>q.id===id);return q?{n:q.n,ask:`要回家啦？坐好，很快就到。我載你到「${q.n}」門口，要出發嗎？`,got:`到家了：${q.n}`}:null}

/* ── 要往哪裡走 ── 目標的箭頭用。去打史萊姆：已經在小街那邊就直接走過去，在農村和民宿就是計程車 */
const taxiWay=()=>['wild','camp','ita','lot3'].includes(placeOf(me))?{x:(WILD.x+21)*T,y:(WILD.y+35)*T+8}:taxiSpot('farm');
/* 目的地在湖的這一邊、人在小街或荒地時，先帶去搭車回來 */
const taxiVia=p=>p&&p.x<LODGE*T&&!S.b&&['wild','camp','ita','lot3'].includes(placeOf(me))?{...taxiSpot('camp'),back:true}:p;
/* 走到車子旁邊。由 core/update.js 找最近的東西時問 */
function taxiNear(px,py){for(const id in TAXI_STOPS){const[a,b]=TAXI_STOPS[id].at,x=clamp(px,a*T,(a+4)*T),y=clamp(py,b*T,(b+2)*T),d=Math.hypot(px-x,py-y);
  if(d<24)return{taxi:id,word:'搭計程車',use:taxiCall,x:(a+2)*T,y:b*T+12,d:d-30}}return null} /* 旁邊站著人也搭得到 */
/* 大地圖下面的按鈕：哪裡都叫得到車 */
function taxiMap(){$('mapGo').replaceChildren(itemBtn('叫計程車',()=>{const no=taxiNo();if(no){$('mapGoNote').textContent=no;return}$('map').close();taxiCall()},'go'));$('mapGoNote').textContent=''}

/* ───────── 轉場 ───────── 畫面往自己身上收成一個圓 → 車子沿著湖開 → 在目的地打開。用一個蓋住整個畫面的視窗（#ride），所以這段時間不能操作。
   點一下、按空白鍵或 Esc 跳過，一樣會到。減少動態效果時只有一張不動的圖，很快就到 */
const RIDE={in:.45,road:2.3,out:.45};
let taxiTrip=null; /* {id, t 過了幾秒, moved 換好位置了} */
function taxiRide(id){const to=taxiTo(id),no=taxiNo();if(taxiTrip||!playing)return false;if(no||!to){toast(no||'那棟房子已經不在了');return false}
 taxiTrip={id,to,t:0,moved:false};$('ride').className='';$('rideText').textContent=`前往　${to.n}`;show('ride');taxiTick(0);return true}
function taxiEnd(){const q=taxiTrip;if(!q)return;taxiTrip=null;const ok=q.moved||taxiGo(q.id);if($('ride').open)$('ride').close();ui();if(ok&&playing)toast(q.to.got)}
/* 每一格由 core/update.js 呼叫 */
function taxiTick(dt){const q=taxiTrip;if(!q)return;q.t+=dt;const start=REDUCED?0:RIDE.in,stop=start+(REDUCED?1.2:RIDE.road),all=stop+(REDUCED?0:RIDE.out);
 if(!q.moved&&q.t>=start){if(!taxiGo(q.id)){taxiTrip=null;$('ride').close();return ui()}q.moved=true;$('ride').className='on'}
 if(q.t>=stop)$('ride').className='';if(q.t>=all)return taxiEnd();
 const e=$('ridePic'),g=e.getContext('2d');if(e.width!==VW||e.height!==VH){e.width=VW;e.height=VH;e.style.width=VW*scale+'px';e.style.height=VH*scale+'px'}g.imageSmoothingEnabled=false;
 if(q.moved&&q.t<stop)return rideRoad(g,REDUCED?0:q.t-start,RIDE.road);
 /* 圓的中心是自己身上；出發前越收越小，到了之後越開越大 */
 g.clearRect(0,0,VW,VH);const v=q.t<start?1-q.t/start:(q.t-stop)/RIDE.out,far=Math.hypot(VW,VH)*.62*v*v,X=Math.round(S.x)-VX,Y=Math.round(S.y)-14-VY;g.fillStyle='#0a0f1a';
 for(let y=0;y<VH;y+=2){const a=y-Y,w=far*far>a*a?Math.round(Math.sqrt(far*far-a*a)/2)*2:0;if(w<2){g.fillRect(0,y,VW,2);continue}g.fillRect(0,y,Math.max(0,X-w),2);g.fillRect(X+w,y,Math.max(0,VW-X-w),2)}}
/* 湖邊的公路。山、湖、護欄、路各用不同的速度往後退；天黑和天氣跟外面一樣 */
function rideRoad(g,t,long){const r=rect(g),w=VW,h=VH,road=Math.round(h*.64),lake=road-62,s=skyNow(),dark=clamp(s.lamp,0,1),go=t*170,back=(every,v,f)=>{const o=(go*v)%every,n=Math.floor(go*v/every);for(let i=0;i*every-o<w+every;i++)f(Math.round(i*every-o),i+n)};
 r(0,0,w,lake,'#9fcbe4');r(0,lake-34,w,34,'#cfe4ee');
 const ridge=(v,top,c,snow)=>{for(let x=0;x<w;x+=3){const a=x+go*v,y=Math.round(lake-top-Math.sin(a*.019)*top*.42-Math.sin(a*.047+1)*top*.2);r(x,y,3,lake-y,c);if(snow)r(x,y,3,5+((a/3|0)%3)*2,'#f2f7fc')}};ridge(.06,46,'#7d9cb8',true);ridge(.14,24,'#4f7a6c',false);
 r(0,lake,w,road-lake,'#4f8ea6');for(let j=0;j<5;j++)back(54+j*9,.2+j*.06,(x,i)=>r(x+i*13%20,lake+5+j*9,10+j*3,1,'#a9dcec'));
 r(0,road-9,w,9,'#5f9a5c');r(0,road-9,w,2,'#f2f7fc');back(74,.75,(x,i)=>{if(i%4)g.drawImage(treeC,x+i*17%22,road-6-treeC.height)});
 r(0,road-13,w,4,INK);r(0,road-12,w,2,'#dfe5ee');back(26,1,x=>{r(x,road-14,4,15,INK);r(x+1,road-13,2,13,'#aab1c0')});
 r(0,road,w,h-road,'#4a5060');r(0,road,w,2,'#2c303c');r(0,road+4,w,1,'#e8dfc4');back(44,1,x=>r(x,road+43,24,3,'#f0c96d'));for(let j=0;j<3;j++)back(38+j*16,1,(x,i)=>r(x+i*11%18,road+12+j*24,3,1,'#5f6678'));
 const edge=road+78;if(edge<h){r(0,edge,w,h-edge,'#4f8a50');r(0,edge,w,3,'#f2f7fc');back(33,1.15,(x,i)=>{r(x,edge+10+i*19%40,2,5,'#8fd06a');r(x+3,edge+12+i*19%40,2,4,'#3f7d4a')})}
 if(dark>.02){g.globalAlpha=.62*dark;r(0,0,w,h,'#0b1436');g.globalAlpha=1}
 /* 車子：從左邊開進畫面，最後加速開出去 */
 const ease=v=>1-(1-v)**3,came=t?ease(Math.min(1,t/.7)):1,left=Math.max(0,(t-(long-.45))/.45),X=Math.round((w/2-35)*came-76*(1-came)+left*left*(w/2+80)),Y=road-6+(t&&(t*9|0)%2?1:0);
 g.globalAlpha=.3;r(X+3,Y+39,62,4,'#000');g.globalAlpha=1;g.drawImage(taxiArt(t*14|0),X,Y);const f=FACE[roleOf(me)];if(f)g.drawImage(f,X+16,Y+9,12,11);r(X+15,Y+20,14,2,'#f0c42e');
 if(dark>.25){for(let i=0;i<5;i++){g.globalAlpha=(.45-i*.09)*dark;r(X+66+i*12,Y+22-i*2,12,8+i*4,'#fff3bd')}g.globalAlpha=1}
 if(t)for(let i=0;i<4;i++){const u=(t*2.4+i/4)%1;g.globalAlpha=.55*(1-u);r(X-3-u*26,Y+33-u*7-i%2*2,4+u*5,4+u*4,'#dfe5ee')}g.globalAlpha=1;
 if(s.weather==='snow'||s.weather==='rain')for(let i=0;i<w*h/900;i++){const wet=s.weather==='rain',x=((i*97-go*(wet?.5:.7)-t*20)%w+w)%w|0,y=(i*61+t*(wet?330:60))%h|0;r(x,y,wet?1:2,wet?6:2,wet?'#a9c6e0':'#fff')}}
for(const k of['click','keydown'])$('ride').addEventListener(k,e=>{if(!taxiTrip||taxiTrip.t<.25||k==='keydown'&&(!isUse(e)||e.repeat))return;e.preventDefault();taxiEnd()});
$('ride').addEventListener('close',()=>taxiEnd()); /* Esc */

/* ───────── 畫出來 ───────── 台灣的黃色計程車，車頂有燈，車身有一排格子，不寫字。輪子有兩張，輪流畫就像在轉 */
const taxiPics=[0,1].map(f=>lakeArt(70,44,r=>{const Y='#f5c52c',L='#ffe27a',D='#d29a17',G='#bfe0ee';
 r(28,2,14,7,INK);r(29,3,12,5,'#fff6d0');r(31,5,8,1,'#c9484f');
 r(12,7,44,17,INK);r(10,10,48,12,INK);r(13,8,42,4,Y);r(13,8,42,1,L);r(14,11,18,10,G);r(35,11,19,10,G);r(14,11,18,2,'#e4f4fa');r(35,11,19,2,'#e4f4fa');r(32,9,3,13,Y);r(12,12,2,9,Y);r(54,13,2,8,Y);
 r(43,13,8,8,'#3b3346');r(44,11,7,3,'#2f4a6b');r(44,15,6,5,'#f0c39a');r(52,17,2,4,'#3b3346');
 r(1,20,68,17,INK);r(2,21,66,15,Y);r(2,21,66,2,L);r(2,31,66,5,D);r(33,22,1,13,D);r(13,22,1,13,D);r(55,22,1,13,D);r(29,25,3,1,INK);r(50,25,3,1,INK);
 for(let i=0;i<11;i++){r(3+i*6,28,3,1,INK);r(6+i*6,29,3,1,INK)}
 r(65,23,4,5,INK);r(66,24,2,3,'#fff6d0');r(1,23,3,5,INK);r(2,24,1,3,'#c9484f');r(0,33,5,4,INK);r(65,33,5,4,INK);r(1,34,68,1,'#aab1c0');
 for(const x of[9,48]){r(x+1,30,12,13,INK);r(x,31,14,11,INK);r(x+2,32,10,9,'#39404f');r(x+4,34,6,5,'#aab1c0');if(f){r(x+6,33,2,7,'#dfe5ee')}else r(x+3,36,8,1,'#dfe5ee')}})),taxiArt=n=>taxiPics[n%2];
function taxiItems(g,cx,cy){const list=[];for(const{at:[x,y]}of Object.values(TAXI_STOPS)){const X=x*T-3-cx,Y=(y+2)*T-44-cy;if(X<-70||Y<-44||X>VW||Y>VH)continue;
  list.push({y:(y+2)*T-4,d(){g.fillStyle='#00000044';g.fillRect(X+3,Y+40,64,5);drawSnowy(g,taxiArt(0),X,Y)}})}return list}
