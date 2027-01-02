'use strict';
/* ───────── 上岸 ─────────
   對岸的碼頭叫船、岸上看得到的東西、按了會說話的地方。能走的格子和碼頭的位置在 core/places.js，
   船怎麼知道要停在哪個碼頭（people 的 f）看 boat.js。對岸只有荒地（core/map.js 的 WILD）有史萊姆 */

/* 東西擋住的格子，人走不過去 */
[ [60,67],[67,76],[68,76],[69,76],[70,76],[71,76],[72,76],[73,76],[59,77],[60,77], /* 茶葉蛋攤、小寺、長椅 */
  [112,57],[113,57],[118,57],[119,57],[125,57],[101,52],[124,60],[125,60],          /* 小街的攤子、燈籠樹、木牌、長椅 */
  [67,36],[68,36],[71,36],[72,36],[48,55],[49,55],
  ...[33,34,35].flatMap(y=>[44,45,46,47,48,49,50].map(x=>[x,y])),[45,41],[48,42],[49,42]  /* 水社碼頭：小屋、救生圈、長椅 */
].forEach(([x,y])=>BLOCKS.push(at(x,y)));

/* ── 碼頭 ── */
const dockHere=()=>Math.max(0,DOCKS.findIndex(({deck:q})=>S.x>=q.x*T&&S.x<(q.x+q.w)*T&&S.y>=q.y*T&&S.y<(q.y+q.h)*T));
/* 每個碼頭的岸上是哪些地區。空船停著、岸上還有人時，別的地方不能叫走，不然他們就沒船了 */
const DOCK_LAND=[[],['temple'],['ita','lot3','camp','wild'],['lalu']];
const dockHeld=(b,d)=>b.goal>0&&b.goal!==d&&noteLive(boatNotes()[BOATS.indexOf(b)])&&crew().some(k=>k!==me&&here(k)&&!boatSeat(k)&&(DOCK_LAND[b.goal].includes(placeOf(k))||placeOf(k)===DOCKS[b.goal].id));
/* 可以叫哪一艘過來，-1 是沒有。停在民宿的優先 */
function boatCall(d){return BOATS.map((b,n)=>({b,n})).filter(({b})=>!b.crew.length&&b.goal!==d&&!dockHeld(b,d)).sort((p,q)=>(p.b.goal||0)-(q.b.goal||0))[0]?.n??-1}
const boatComing=d=>BOATS.find(b=>!b.crew.length&&b.goal===d&&!(b.x===DOCKS[d].berth[BOATS.indexOf(b)][0]&&b.y===DOCKS[d].berth[BOATS.indexOf(b)][1]));
function dockCall(d){const n=boatCall(d);if(n<0)return toast(boatWait(d));boatNote={n,d,at:srv()};boatTick(0,0,0);beat(true);toast(`${BOATS[n].n}開過來了，等一下下`)}
/* 沒有船也回得去：船家直接載回水社碼頭，隨時可以 */
function dockHome(){if(!playing||S.b||S.z||C||landPlan)return;[S.x,S.y]=pierSpot(me);S.tx=S.ty=undefined;S.dir=0;S.walk=0;cam.x=S.x;cam.y=S.y;ui();beat(true);toast('船家划著小艇，把你載回水社碼頭了')}
/* 這個位置壞掉時，該從哪個碼頭開始：在對岸的陸地就是那邊的，其他都是民宿 */
const dockFor=(x,y)=>{const x0=x/T|0,y0=y/T|0;return x0<0||y0<0||x0>=MW||y0>=MH||!walk(x0,y0)?0:Math.max(0,DOCK_LAND.findIndex(a=>a.includes(placeAt(x,y))))};
function dockAsk(d){const n=boatCall(d),come=boatComing(d),busy=BOATS.map((b,i)=>b.crew.length?boatSay(i)+'。':'').join('');if(!d&&(come||n<0))return lakeSay('boat',lakeWord('boat')+boatWait()+'。');
 const text=come?`${come.n}快到了，等一下就能上船。`:n>=0?`這裡現在沒有空船。${BOATS[n].n}停在${DOCKS[BOATS[n].goal||0].n}，要叫過來嗎？`:`兩艘船都有人在用，現在叫不到。${busy}`;
 lakeAsk('boat',text+(d&&(come||n<0)?'還是要我先載你回水社碼頭？':''),[...(come||n<0?[]:[[`叫${BOATS[n].n}過來`,()=>dockCall(d)]]),...(d?[['請船家載我回水社碼頭',dockHome]]:[]),['再等一下']])}

/* ── 岸上的東西 ── */
const shoreTimes={};let shoreAt=-9;
function shoreNear(){if(S.x<LODGE*T)return null;const px=S.x/T,py=S.y/T;
 const stall=stallNear(px,py);if(stall)return stall; /* 可以買東西的地方，見 stalls.js */
 const a=SHORE_THINGS.map(q=>({q,d:Math.hypot(px-q.at[0],py-q.at[1])})).sort((a,b)=>a.d-b.d)[0];
 return a.d<1.7?{shore:a.q.id,word:a.q.word,use:()=>shoreLook(a.q),x:a.q.at[0]*T,y:(a.q.at[1]-1)*T,d:a.d*6}:null}
/* 看一樣東西：人的下面跳出介紹（上面留給角色說的話），附近的人也看得到角色說話 */
function shoreLook(q){if(clock-shoreAt<1.2)return;shoreAt=clock;const n=shoreTimes[q.id]=(shoreTimes[q.id]??-1)+1,v=(n+SHORE_THINGS.indexOf(q))%2;
 placeCard(q.n,q.say[n%q.say.length],'','low',5);talked=`~${q.place}.${v}${Math.random().toString(36).slice(2,4).padEnd(2,'0')}${roleMark(me)}`;shoreSay(me,q.place,v);beat()}
function shoreSay(k,place,v,r=roleOf(k)){if(Object.hasOwn(FOODS,place))return foodSay(k,place,v,r);const a=Object.hasOwn(SHORE_TALK,place)&&SHORE_TALK[place][r];if(!a||!P[k]||!here(k))return;stopTalk(k);say(k,a[v%a.length],4.5)}

/* ───────── 岸上的景物 ───────── 每張圖的底部中間對準 at（點） */
const lampPost=(r,x,y)=>{r(x-1,y,4,24,INK);r(x,y+1,2,22,'#5d6875')};
const benchArt=()=>lakeArt(34,17,r=>{r(2,0,30,6,INK);r(3,1,28,4,'#a9764a');r(3,1,28,1,'#f2f7fc');r(1,7,32,5,INK);r(2,8,30,3,'#c9955c');r(2,8,30,1,'#e0b67c');r(4,12,3,5,INK);r(27,12,3,5,INK)});
/* 小攤子：低低的，擋不住後面的人。c 棚子顏色、f 畫桌上的東西 */
const cartArt=(c,f)=>lakeArt(42,36,r=>{r(3,8,2,26,INK);r(37,8,2,26,INK);for(let i=0;i<9;i++){r(i*4+3,2,5,8,INK);r(i*4+3,3,4,6,i%2?'#f4efe2':c)}r(2,1,38,3,INK);r(3,1,36,2,'#f2f7fc');r(3,20,36,15,INK);r(4,21,34,4,'#c98a4a');r(4,25,34,9,'#8a5d39');for(let i=0;i<3;i++)r(8+i*10,27,6,5,'#6b452e');f(r)});
/* 水社碼頭的招牌，一個字 15×16，一列一個十六進位數字 */
const PIER_WORD=['80 80 80 84 84 3ec8 2d0 4a0 4a0 890 888 1084 2083 4080 280 100','1010 810 810 7c10 410 810 9ff 1c10 2a10 4a10 810 810 810 810 bff 800','0 ff 7c90 10fe 1090 20fe 3c90 2490 64ff 2401 2555 2555 3d55 2501 a 4','0 7f7f 10 20 3e7e 2242 2242 227e 3e42 7e 2242 1442 177e 7800 2024 42'].map(s=>s.split(' ').map(v=>parseInt(v,16)));
const PIER_CLOCK=[0,-77]; /* 鐘面離小屋底部中間多遠 */
const SHORE_ART=[
 /* 水社碼頭：有鐘樓的碼頭小屋，坐船遠遠就看得到；救生圈、長椅 */
 {at:[47*T+8,36*T],clock:true,glow:[0,-77,70],img:lakeArt(112,112,r=>{const roof='#2f7f86',dark='#24636b',wall='#efe3c6';
  /* 鐘樓 */
  r(36,14,40,50,INK);r(37,15,38,48,wall);r(37,15,3,48,'#d3c19a');r(72,15,3,48,'#d3c19a');for(let i=0;i<14;i++){const e=14-i;r(30+e*1.6-1,i+4,52-e*3.2+2,1,INK);r(30+e*1.6,i+4,52-e*3.2,1,i%3?roof:dark)}r(28,18,56,3,INK);r(29,18,54,2,'#3f9aa0');r(48,4,16,2,'#f2f7fc');r(32,16,12,2,'#f2f7fc');
  for(let y=-10;y<=10;y++){const w=Math.round(Math.sqrt(110-y*y));r(56-w-1,35+y,w*2+2,1,INK)}for(let y=-8;y<=8;y++){const w=Math.round(Math.sqrt(72-y*y));r(56-w,35+y,w*2,1,'#fff6dc')}
  /* 大屋頂 */
  for(let i=0;i<16;i++){const e=16-i;r(e-1,i+46,112-e*2+2,1,INK);r(e,i+46,112-e*2,1,i%4===3?dark:roof)}r(0,61,112,3,INK);r(1,61,110,2,'#3f9aa0');r(18,46,30,2,'#f2f7fc');r(70,46,18,2,'#f2f7fc');r(4,59,14,2,'#f2f7fc');r(88,59,18,2,'#f2f7fc');
  /* 牆、售票口、門 */
  r(7,64,98,47,INK);r(8,64,96,46,wall);r(8,64,96,4,'#c9b68c');r(8,106,96,4,'#8b91a0');for(const x of[8,101]){r(x,64,3,46,'#8a5d39')}
  r(14,88,34,19,INK);r(15,89,32,13,'#ffdf9a');r(30,89,2,13,INK);r(13,101,36,4,INK);r(14,102,34,2,'#c98a4a');r(19,92,8,10,'#5a4a8a');r(20,89,6,5,'#f0c8a0');r(20,88,6,2,'#3a2a22');r(36,93,8,6,'#fbf0d2');r(37,95,6,1,'#8a6340');r(37,97,4,1,'#8a6340');
  r(56,86,17,25,INK);r(57,87,15,23,'#6b452e');r(59,89,11,9,'#ffdf9a');r(69,101,2,2,'#f0c96d');
  r(79,88,20,14,INK);r(80,89,18,12,'#3f6f8a');r(82,91,14,1,'#cfe4ee');r(82,94,10,1,'#cfe4ee');r(82,97,12,1,'#cfe4ee');
  /* 招牌 */
  r(19,65,74,21,INK);r(20,66,72,19,'#3a2a22');r(20,66,72,1,'#8a5d39');r(20,84,72,1,'#8a5d39');PIER_WORD.forEach((a,n)=>a.forEach((v,y)=>{for(let x=0;x<15;x++)if(v>>14-x&1)r(25+n*16+x,68+y,1,1,'#ffd98a')}))})},
 {at:[45*T+8,42*T],img:lakeArt(22,30,r=>{r(9,8,4,22,INK);r(10,9,2,20,'#8a6340');for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++){const d=x*x+y*y;if(d<=72&&d>=8)r(x+11,y+10,1,1,d>56||d<14?INK:Math.abs(x)<3||Math.abs(y)<3?'#fff':'#ea6a3c')}r(7,0,8,2,'#f2f7fc')})},
 {at:[49*T,43*T],img:benchArt()},
 /* 玄光寺：石階口的木門、寺前的石燈 */
 {at:[63*T,72*T+4],img:lakeArt(92,58,r=>{for(const x of[8,78]){r(x-1,12,8,45,INK);r(x,13,6,43,'#a8443a');r(x,13,2,43,'#d9604c');r(x-2,52,10,6,INK);r(x-1,53,8,4,'#8b91a0')}
  r(4,16,84,6,INK);r(5,17,82,4,'#8a352d');for(let i=0;i<11;i++){const e=11-i;r(e-1,i+2,92-e*2+2,1,INK);r(e,i+2,92-e*2,1,i%3?'#c26a3c':'#a85530')}r(0,11,92,3,INK);r(1,11,90,2,'#dd8a50');r(12,1,68,2,'#f2f7fc');r(4,9,18,2,'#f2f7fc');r(64,9,20,2,'#f2f7fc');
  r(34,15,24,11,INK);r(35,16,22,9,'#24406a');for(const x of[38,45,52])r(x,19,3,3,'#f0c96d');for(const x of[20,68]){r(x-1,22,8,10,INK);r(x,23,6,8,'#ffcf7a');r(x,26,6,1,'#e8804f');r(x+2,32,2,3,'#d9434f')}})},
 ...[[64.8,77.2],[75.4,77.2]].map(([x,y])=>({at:[x*T,y*T],glow:[0,-17,46],img:lakeArt(16,30,r=>{r(1,5,14,4,INK);r(2,6,12,2,'#8b91a0');r(3,3,10,3,INK);r(4,4,8,2,'#aab1c0');r(1,4,14,1,'#f2f7fc');r(3,9,10,8,INK);r(4,10,8,6,'#8b91a0');r(6,10,4,5,'#ffd98a');r(5,17,6,8,INK);r(6,17,4,8,'#7b8292');r(2,25,12,5,INK);r(3,26,10,3,'#8b91a0')})})),
 {at:[60*T,78*T],img:benchArt()},
 /* 伊達邵：攤子、燈籠樹、木牌、長椅 */
 {at:[113*T,58*T+4],glow:[4,-14,50],smoke:[8,-20],img:cartArt('#c9573f',r=>{r(8,15,20,6,INK);r(9,16,18,4,'#4a4456');r(9,18,18,1,'#ff9d5a');for(const x of[10,15,20]){r(x,12,5,4,INK);r(x+1,12,3,3,'#a9764a');r(x+1,12,3,1,'#d8ae7f')}r(30,14,6,7,INK);r(31,15,4,5,'#f0c96d')})},
 {at:[119*T,58*T+4],glow:[-6,-16,50],smoke:[-9,-24],img:cartArt('#3f7d5a',r=>{r(8,11,11,10,INK);r(9,12,9,8,'#a8553a');r(9,12,9,2,'#d98a5a');r(18,14,4,2,INK);r(11,9,5,3,INK);for(const x of[25,31]){r(x,15,6,6,INK);r(x+1,16,4,4,'#fbf0d2');r(x+1,16,4,1,'#a8443a')}})},
 {at:[125*T+8,58*T],glow:[0,-52,110],img:lakeArt(66,88,r=>{r(29,26,8,62,INK);r(30,27,6,60,'#6b4a30');r(30,27,2,60,'#8a6340');r(24,82,18,6,INK);r(25,83,16,4,'#8b91a0');for(const[x,y,w]of[[4,24,58],[12,42,42],[16,8,34]]){r(x-1,y-1,w+2,4,INK);r(x,y,w,2,'#7a5638');r(x+3,y-2,w-8,1,'#f2f7fc')}
  const L=(x,y,c)=>{r(x+4,y-4,1,4,INK);r(x,y,9,11,INK);r(x+1,y+1,7,9,c);r(x+2,y+1,2,9,'#fff3cf88');r(x+2,y-1,5,2,INK);r(x+2,y+10,5,2,INK);r(x+4,y+12,1,3,'#d9434f')};
  L(17,13,'#ff8a5a');L(29,13,'#ffd15a');L(40,13,'#ff8a5a');L(4,29,'#ffd15a');L(16,29,'#ff6f5a');L(41,29,'#ff6f5a');L(53,29,'#ffd15a');L(13,47,'#ff8a5a');L(43,47,'#ffd15a')})},
 {at:[101*T+8,53*T],img:lakeArt(30,30,r=>{r(4,14,3,16,INK);r(23,14,3,16,INK);r(5,14,1,15,'#a9764a');r(24,14,1,15,'#a9764a');r(1,2,28,17,INK);r(2,3,26,15,'#a9764a');r(2,3,26,1,'#d8ae7f');r(4,6,14,9,'#fbf0d2');r(6,8,10,1,'#8a6340');r(9,8,1,6,'#8a6340');r(12,10,4,3,'#8fb9d8');r(20,6,6,2,'#fbf0d2');r(20,10,6,2,'#fbf0d2');r(20,14,4,2,'#fbf0d2');r(0,0,30,3,INK);r(1,0,28,2,'#f2f7fc')})},
 {at:[125*T,61*T],img:benchArt()},
 /* 拉魯島：大樹、長椅 */
 {at:[68*T,37*T],img:lakeArt(74,84,r=>{r(30,46,14,38,INK);r(31,46,12,37,'#5c432c');r(31,46,4,37,'#7a5638');r(24,79,26,5,INK);r(25,79,24,3,'#5c432c');const ball=(x,y,R,c)=>{for(let i=-R;i<=R;i++){const w=Math.round(Math.sqrt(R*R-i*i)*1.15);r(x-w,y+i,w*2,1,c)}};
  for(const[x,y,R]of[[37,24,22],[20,36,17],[54,36,17],[37,42,18]])ball(x,y,R+1,INK);for(const[x,y,R]of[[37,42,18],[20,36,17],[54,36,17],[37,24,22]]){ball(x,y,R,'#1f4a3f');ball(x-2,y-3,R-4,'#2c6350');ball(x-4,y-6,R-10,'#3f7d62')}
  for(const[x,y,w]of[[24,4,26],[18,9,12],[6,23,14],[46,22,20],[52,27,14],[28,30,14]]){r(x,y,w,3,'#e8f0fb');r(x+3,y+3,w-6,1,'#c5d3e4')}})},
 {at:[72*T,37*T],img:benchArt()},
 /* 湖畔平台 */
 {at:[49*T,56*T],img:benchArt()}
];
/* 小街上橫過去的一串串燈籠：[x 起, x 迄, y] 都是點，掛得比人高 */
const STREET_LIGHTS=[[1690,1802,828],[1802,1922,828],[1922,2050,828],[1604,1690,820]];
/* 立在路邊的燈（格）：步道、石階旁、小街口、往空地的路 */
for(const[x,y]of[[41.6,34],[41.6,41],[50.4,42.4],[44.3,42.4],[41.6,48],[41.6,54],[44.2,60.5],[41.6,66],[41.6,72],[50.6,54.8],[60.5,75.6],[65.4,75.6],[57.6,79],[104.8,51.8],[107.4,47],[107.4,41],[107.4,35],[107.4,29],[107.4,23],[121.4,60.4],[129.8,60.4],[73.6,37.4]])LAMPS.push([x*T|0,y*T|0,LAMP_C,'post',0]);
/* 鐘面走的是遊戲裡的時間（一天 24 分鐘），看得出還要多久天亮 */
function pierClock(r,x,y){const u=skyNow().part,hand=(a,n,c)=>{for(let i=0;i<=n;i++)r(Math.round(x+Math.sin(a)*i)-(c===INK?1:0),Math.round(y-Math.cos(a)*i)-(c===INK?1:0),c===INK?2:1,c===INK?2:1,c)};
 for(let i=0;i<12;i+=3)r(Math.round(x+Math.sin(i*Math.PI/6)*7)-1,Math.round(y-Math.cos(i*Math.PI/6)*7)-1,1,1,'#8a6340');hand(u%1*Math.PI*2,6,'#b3423a');hand(u%12/12*Math.PI*2,4,INK)}
function shoreItems(g,r,cx,cy,t){const list=[];if(cx+VW<40*T)return list;
 for(const a of SHORE_ART){const w=a.img.width,h=a.img.height,X=a.at[0]-(w>>1)-cx|0,Y=a.at[1]-h-cy|0;if(X<-w||Y<-h||X>VW||Y>VH)continue;
  list.push({y:a.at[1]-2,d(){drawSnowy(g,a.img,X,Y);if(a.clock)pierClock(r,X+(w>>1)+PIER_CLOCK[0],Y+h+PIER_CLOCK[1]);if(a.smoke)for(let i=0;i<4;i++){const q=REDUCED?i/4:(t*.4+i/4)%1;g.globalAlpha=.6*(1-q);r(a.at[0]+a.smoke[0]-cx+Math.sin(q*6+i)*3|0,a.at[1]+a.smoke[1]-cy-q*18|0,3,3,'#eef4fa');g.globalAlpha=1}}})}
 /* 步道靠湖那一側的矮欄杆，平台的三邊也有 */
 for(const[x0,y0,x1,y1]of SHORE_RAILS){if(x1*T<cx||x0*T>cx+VW||y1*T<cy-20||y0*T>cy+VH+20)continue;
  if(x0===x1)for(let y=y0;y<y1;y+=2){const X=x0*T-cx|0,Y=y*T-cy|0;list.push({y:y*T+4,d(){r(X-1,Y-9,4,13,INK);r(X,Y-8,2,11,'#8a6340');snowed(g,()=>r(X-1,Y-10,4,2,'#f2f7fc'));r(X,Y+3,1,T*2-12,'#6b4a30');r(X+1,Y-3,1,T*2,'#4a3423')}})}
  else for(let x=x0;x<x1;x++){const X=x*T-cx|0,Y=y0*T-cy|0;list.push({y:y0*T+2,d(){r(X,Y-7,T,4,INK);r(X,Y-6,T,2,'#a9764a');r(X+6,Y-9,4,13,INK);r(X+7,Y-8,2,11,'#8a6340');snowed(g,()=>r(X+6,Y-10,4,2,'#f2f7fc'))}})}}
 return list}
const SHORE_RAILS=[[44,31,44,33],[44,43,44,55],[44,43,51,43],[51,33,51,37],[51,39,51,43],[44,59,44,76],[44,55,51,55],[44,59,51,59],[51,55,51,59]];
/* 掛著的燈籠和光暈，畫在人的上面 */
function shoreGlow(g,r,cx,cy,t){biteItems(g,cx,cy);if(cx+VW<LODGE*T)return;
 for(const a of SHORE_ART)if(a.glow){const X=a.at[0]+a.glow[0]-cx,Y=a.at[1]+a.glow[1]-cy;if(X>-60&&Y>-60&&X<VW+60&&Y<VH+60)lakeGlow(g,X,Y,a.glow[2])}
 for(const[a,b,y]of STREET_LIGHTS){if(b<cx||a>cx+VW||y<cy-30||y>cy+VH+30)continue;const n=Math.round((b-a)/22);for(let i=0;i<=n*4;i++){const q=i/(n*4),X=a+(b-a)*q-cx|0,Y=y+Math.sin(q*Math.PI)*10-cy|0;r(X,Y,Math.ceil((b-a)/n/4),1,INK)}
  for(let i=1;i<n;i++){const q=i/n,X=a+(b-a)*q-cx|0,Y=(y+Math.sin(q*Math.PI)*10-cy|0)+1+(REDUCED?0:Math.round(Math.sin(t*1.6+i*2)*.6)),c=['#ff8a5a','#ffd15a','#ff6f7a'][i%3];r(X-3,Y,7,8,INK);r(X-2,Y+1,5,6,c);r(X-1,Y+1,1,6,'#fff3cf');r(X,Y+8,1,2,c);lakeGlow(g,X,Y+4,30)}}}
