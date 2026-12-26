'use strict';
/* ───────── 坐船 ─────────
   雲端沒有「船」的資料，每支手機都從 people 自己算，規則一樣，結果就一樣：
   ・people/人 多一個短字串 b：船號（0、1）＋號碼牌（1–999）＋船頭方向（a–p，只有船長寫）。例如 "03" 是花生號 3 號，"12e" 是烏雲號 2 號、正在開船
   ・上船時拿「船上最大的號碼＋1」。號碼小的坐前面，一樣大就比人的代號；第一位是船長，最多 3 位，排在後面的人自己會下船
   ・船的位置就是船長的 x、y。乘客的 x、y 固定寫碼頭，坐著不動就不用一直傳
   ・船長下船、離線或 BOAT_LIVE 毫秒沒消息，下一位自動變船長，從自己畫面上的位置接著開，並馬上傳一次
   ・斷線太久的人回來時換一張新的號碼牌，排到最後面，不會把方向盤搶回去
   ・離開時（關網頁、回首頁、切到別的 App）傳出去的位置一律是碼頭，所以不會有人留在水中央
   ・空船平常停民宿。要停在對岸，或有人叫船時，最後下船的人（或叫船的人）多帶一張字條 f：船號＋碼頭代號＋時間，
     BOAT_STAY 毫秒內有效，每支手機都照最新的那張把空船開過去；過期就自己回民宿。沒有人留字條也一樣回民宿 */
const BOAT_SEATS=[[15,0],[1,-4],[-14,3]]; /* 三個座位，第一個是船長：離船中心多遠（往船頭, 往右舷） */
const BOAT_TOP=108,BOAT_WIDE=16,BOAT_NOSE=26,BOAT_LIVE=15000,BOAT_REACH=48; /* 最快每秒幾點、船的碰撞半徑、船頭多長、多久沒消息就換人開、離碼頭多近才能下船 */
const BOAT_IDLE=[4,9],BOAT_HOME=95,BOAT_TALK=26000; /* 空船等幾秒才自己回去（在碼頭邊, 在湖上）、回去的速度、每幾毫秒聊一次 */
const EGG_P=5;
const BOAT_STAY=180000,BOAT_NEAR=36; /* 空船在外面的碼頭等多久、叫船時從多遠（幾格）的地方開過來 */
const BOATS=[['花生號',['#f4efe2','#d8cdb6','#d9634c']],['烏雲號',['#eef2f6','#c5d0da','#3f6fa8']]].map(([n,c],i)=>({n,dock:DOCKS[0].berth[i],c,x:DOCKS[0].berth[i][0],y:DOCKS[0].berth[i][1],h:0,sp:0,vx:0,vy:0,crew:[],cap:'',from:null,idle:-99,sig:'',hello:0,slot:0,trail:[],drop:0,bump:0,used:0,goal:undefined}));
const boatRead=v=>{const m=/^([01])([1-9]\d?\d?)([a-p]?)$/.exec(typeof v==='string'?v:'');return m?{n:+m[1],t:+m[2],h:m[3]?m[3].charCodeAt(0)-97:-1}:null};
/* 別人現在的座位。自己的在 S.b：{n 船號, t 號碼牌, seen 雲端有沒有看到我在船上} */
const boatRider=k=>{const o=obj(W.people[k]);return o.on===true&&!o.z&&srv()-o.at<BOAT_LIVE?boatRead(o.b):null};
const boatMark=k=>k===me?S&&S.b:boatRider(k);
const boatLine=n=>Object.keys(P).map(k=>[boatMark(k),k]).filter(([b])=>b&&b.n===n).sort((p,q)=>p[0].t-q[0].t||(p[1]<q[1]?-1:1));
const boatCrew=n=>boatLine(n).slice(0,BOAT_SEATS.length).map(q=>q[1]);
const boatSeat=k=>BOATS.find(b=>b.crew.includes(k))||null;
/* 同一艘船的名字都從最高的那個頭上面開始排，才不會蓋住別人的臉 */
const boatHead=k=>{const b=boatSeat(k);return b?Math.min(...b.crew.map(j=>P[j].y)):P[k].y};
const boatTicket=n=>Math.min(999,1+boatLine(n).reduce((m,[b,k])=>k===me?m:Math.max(m,b.t),0));
/* 沒有船的人站的地方：碼頭上（d 是 DOCKS 的第幾個），每個人固定一格，不會疊在一起 */
const pierSpot=(k,d=0)=>{const q=thingDice(k),{x,y,w,h}=DOCKS[d].deck;return d?[x*T+9+q%3*(w*T-18>>1),y*T+11+(q>>2)%5*(h*T-18>>2)]:[570+q%3*6,380+(q>>2)%5*6]};

/* ── 空船停在哪裡 ── f 是 "03" 加 4 位 36 進位的秒數：花生號停在 3 號碼頭（DOCKS 的順序） */
let boatNote=null; /* 自己留的那張：{n 船號, d 碼頭, at 什麼時候} */
const NOTE_LOOP=36**4,noteText=q=>`${q.n}${q.d}${(Math.floor(q.at/1000)%NOTE_LOOP).toString(36).padStart(4,'0')}`;
function noteRead(v){const m=/^([01])([0-3])([0-9a-z]{4})$/.exec(typeof v==='string'?v:'');if(!m)return null;const now=Math.floor(srv()/1000);let age=(now%NOTE_LOOP-parseInt(m[3],36)+NOTE_LOOP)%NOTE_LOOP;if(age>NOTE_LOOP/2)age-=NOTE_LOOP;return{n:+m[1],d:+m[2],at:(now-age)*1000}}
const noteLive=q=>!!q&&srv()-q.at<BOAT_STAY&&q.at-srv()<1e4;
/* 每艘船最新的一張，沒有就是 null */
function boatNotes(){const best=BOATS.map(()=>null),add=q=>{if(noteLive(q)&&(!best[q.n]||q.at>best[q.n].at||q.at===best[q.n].at&&q.d>best[q.n].d))best[q.n]=q}; /* 同一秒寫的就看碼頭的順序，每支手機才會選同一張 */
 for(const k of Object.keys(W.people).sort())if(k!==me){const f=obj(W.people[k]).f;if(f)add(noteRead(f))}if(boatNote)add(noteRead(noteText(boatNote)));return best}
/* 最後一個人離開時留字條。停在民宿或湖上本來就會自己回去，只有要蓋掉舊字條時才需要 */
function boatLeave(n,d){if(d>0||boatNotes()[n])boatNote={n,d:Math.max(0,d),at:srv()}}

/* ── 傳出去的 ── 接在 people.js 的 self() 後面 */
function boatSelf(on){const f=noteLive(boatNote)?{f:noteText(boatNote)}:{};if(!S.b)return f;const b=BOATS[S.b.n],d=boatDock(b),[x,y]=pierSpot(me);
 if(!on){const[x,y]=pierSpot(me,Math.max(0,d));return{x,y,d:0,...(d>0&&b.crew.length<2?{f:noteText({n:S.b.n,d,at:srv()})}:f)}}const id=S.b.n+''+S.b.t;
 return b.crew[0]===me?{x:Math.round(b.x),y:Math.round(b.y),b:id+String.fromCharCode(97+boatTurn(b.h)),...f}:{x,y,d:0,b:id,...f}}
const boatTurn=h=>((Math.round(h/Math.PI*8)%16)+16)%16; /* 船頭方向分 16 格，0 是右邊，順時針 */
const angleGap=(a,b)=>{const d=(b-a)%(Math.PI*2);return d>Math.PI?d-Math.PI*2:d<-Math.PI?d+Math.PI*2:d};

/* ── 能不能開到這裡 ── */
const boatRim=[[0,0],...Array.from({length:12},(_,i)=>[Math.cos(i*.5236)*BOAT_WIDE,Math.sin(i*.5236)*BOAT_WIDE])];
const boatFits=(x,y)=>boatRim.every(([a,b])=>lakeWet(Math.floor((x+a)/T),Math.floor((y+b)/T)));
/* 位置不對時（例如接手時剛好貼著岸），移到最近開得動的地方 */
function boatFree(b){if(boatFits(b.x,b.y))return;for(let d=3;d<90;d+=3)for(let i=0;i<16;i++){const x=b.x+Math.cos(i*.3927)*d,y=b.y+Math.sin(i*.3927)*d;if(boatFits(x,y)){b.x=x;b.y=y;return}}[b.x,b.y]=b.dock}
/* 每一格水面離停船的地方幾步，空船照著越來越小的走就會到。每個碼頭的兩個船位各算一張，第一次用到才算 */
const boatMaps={};
function boatWay(d,i){const id=d?d+'_'+i:'0';if(boatMaps[id])return boatMaps[id];const[X,Y]=DOCKS[d].berth[i],m=boatMaps[id]=new Uint16Array(MW*MH).fill(65535),q=[d?at(X/T|0,Y/T|0):at(39,26)];m[q[0]]=0;for(let n=0;n<q.length;n++){const i=q[n],x=i%MW,y=i/MW|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const j=at(x+a,y+b);if(m[j]===65535&&boatFits((x+a+.5)*T,(y+b+.5)*T)){m[j]=m[i]+1;q.push(j)}}}return m}
/* 從很遠的地方叫船時，先讓船出現在 BOAT_NEAR 格外，幾秒就到 */
function boatSkip(b,m){let x=b.x/T|0,y=b.y/T|0,go=false;for(let v=m[at(x,y)];v<65535&&v>BOAT_NEAR;v=m[at(x,y)]){const q=[[1,0],[-1,0],[0,1],[0,-1]].find(([a,c])=>m[at(x+a,y+c)]<v);if(!q)break;x+=q[0];y+=q[1];go=true}if(go){b.x=(x+.5)*T;b.y=(y+.5)*T;b.trail.length=0}}
function boatHome(b,i,dt){const go=b.goal,[X,Y]=DOCKS[go].berth[i],m=boatWay(go,i);let tx=X,ty=Y;
 if(Math.hypot(X-b.x,Y-b.y)>(go?26:64)){const x=b.x/T|0,y=b.y/T|0;let best=65535;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const d=m[at(clamp(x+i,0,MW-1),clamp(y+j,0,MH-1))];if(d<best&&(i||j)){best=d;tx=(x+i+.5)*T;ty=(y+j+.5)*T}}if(best===65535){b.x=X;b.y=Y;return}}
 const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy),v=BOAT_HOME*dt;if(d<=v){b.x=tx;b.y=ty}else{b.x+=dx/d*v;b.y+=dy/d*v}
 const near=tx===X&&d<30;b.h+=clamp(angleGap(b.h,near?0:Math.atan2(dy,dx)),-3*dt,3*dt);b.sp=d<=v&&tx===X?0:BOAT_HOME}
const boatDocked=b=>b.x===b.dock[0]&&b.y===b.dock[1];
/* 靠在哪個碼頭旁邊，-1 是都不在 */
const boatDock=b=>DOCKS.findIndex(({deck:q})=>Math.hypot(b.x-clamp(b.x,q.x*T,(q.x+q.w)*T),b.y-clamp(b.y,q.y*T,(q.y+q.h)*T))<BOAT_REACH),boatByPier=b=>boatDock(b)>=0;

/* ── 每一格 ── update.js 呼叫，回傳自己是不是在船上。mx、my 是搖桿 */
function boatTick(dt,mx,my){if(S.b&&S.z)S.b=null;if(S.b)boatCheck();
 const seated=new Set,notes=boatNotes();
 BOATS.forEach((b,n)=>{const crew=b.crew=boatCrew(n),cap=crew[0]||'',old=b.cap,x=b.x,y=b.y;
  if(cap!==old){b.cap=cap;b.from=null;if(!cap)b.idle=clock+BOAT_IDLE[+!boatByPier(b)];
   if(cap===me){boatFree(b);if(old){toast(`換你當${b.n}的船長了，${touch?'用搖桿':'用方向鍵'}開船`);beat(true)}}}
  if(cap)b.used=srv();boatNews(b,crew,old);
  if(!cap){const q=notes[n],goal=q&&q.at>b.used-5000?q.d:0,[X,Y]=DOCKS[goal].berth[n];
   if(b.goal===undefined){b.x=X;b.y=Y}else if(goal!==b.goal&&q){b.goal=goal;boatSkip(b,boatWay(goal,n))}b.goal=goal;
   b.sp*=1-Math.min(1,dt*2);if(b.x===X&&b.y===Y)b.h+=clamp(angleGap(b.h,0),-2*dt,2*dt);else if(clock>b.idle)boatHome(b,n,dt)}
  else if(cap===me)boatSteer(b,dt,mx,my);
  else boatFollow(b,obj(W.people[cap]),dt);
  if(dt>0){b.vx=(b.x-x)/dt;b.vy=(b.y-y)/dt}
  crew.forEach((k,i)=>{seated.add(k);const p=P[k],[u,v]=BOAT_SEATS[i],c=Math.cos(b.h),s=Math.sin(b.h);p.x=p.tx=b.x+u*c-v*s;p.y=p.ty=b.y+u*s+v*c+4;p.walk=0;p.dir=Math.abs(c)>=Math.abs(s)-.05?(c<0?1:2):(s<0?3:0)});
  boatChat(b,n);boatTrail(b,dt)});
 /* 沒有座位卻在水上的人（離線的船長、剛下船的乘客）：站到碼頭 */
 for(const k of Object.keys(P)){if(k===me||seated.has(k))continue;const p=P[k],o=obj(W.people[k]);if(o.b||lakeSpot(p.tx,p.ty)){[p.tx,p.ty]=pierSpot(k);if(lakeSpot(p.x,p.y)||Math.hypot(p.x-p.tx,p.y-p.ty)>80){p.x=p.tx;p.y=p.ty}}}
 if(S.b&&!seated.has(me))boatOff('船坐滿了，等下一趟吧');
 sightTick(S.b?BOATS[S.b.n]:null);placeTick(S.b);miniTick();return!!S.b}
/* 雲端上我是不是還在船上。一度不見了，而船上有別人，就重新排到最後面 */
function boatCheck(){const o=obj(W.people[me]),b=boatRead(o.b),live=o.s===session&&o.on===true&&!!b&&b.n===S.b.n&&b.t===S.b.t&&srv()-o.at<BOAT_LIVE;
 if(live)S.b.seen=true;else if(S.b.seen&&boatLine(S.b.n).some(([,k])=>k!==me)){S.b.t=boatTicket(S.b.n);S.b.seen=false}}
/* 自己開：船頭慢慢轉過去，有慣性；撞到岸會順著滑 */
function boatSteer(b,dt,mx,my){const m=Math.min(1,Math.hypot(mx,my));let want=0;
 if(m>.15){const gap=angleGap(b.h,Math.atan2(my,mx));b.h+=clamp(gap,-3.1*dt,3.1*dt);want=BOAT_TOP*m*Math.max(.3,Math.cos(gap))}
 b.sp+=(want-b.sp)*Math.min(1,dt*(want>b.sp?1.7:.9));if(Math.abs(b.sp)<1.5&&!want)b.sp=0;
 let x=b.x+Math.cos(b.h)*b.sp*dt,y=b.y+Math.sin(b.h)*b.sp*dt;
 for(const o of BOATS)if(o!==b){const dx=x-o.x,dy=y-o.y,d=Math.hypot(dx,dy)||1;if(d<46){const k=(46-d)*Math.min(1,dt*6)/d;x+=dx*k;y+=dy*k;if(b.sp>45&&clock>b.bump){b.bump=clock+2;fx.push({text:'叩！',color:'#fff1b0',x:b.x,y:b.y-34,vy:-14,life:.9});b.sp*=.4}}}
 const ok=(x,y)=>boatFits(x,y)&&lakeWet((x+Math.cos(b.h)*BOAT_NOSE)/T|0,(y+Math.sin(b.h)*BOAT_NOSE)/T|0); /* 船頭也不能衝上岸；轉向不受限，所以不會卡住 */
 if(ok(x,y)){b.x=x;b.y=y}else if(ok(x,b.y)){b.x=x;b.sp*=1-Math.min(1,dt*1.5)}else if(ok(b.x,y)){b.y=y;b.sp*=1-Math.min(1,dt*1.5)}else b.sp*=1-Math.min(1,dt*6)}
/* 別人開：照上次的速度往前推一點點，下一筆來了再修正，看起來才不會一頓一頓。
   還沒收到船長親自傳的位置之前，船留在原地 */
function boatFollow(b,o,dt){const q=boatRead(o.b);if(!q||q.h<0)return;const X=inMap(o.x,MW*T),Y=inMap(o.y,MH*T),f=b.from;
 if(!f||f.at!==o.at||f.x!==X||f.y!==Y){const s=f?(o.at-f.at)/1000:0,go=s>.1&&s<1.6;b.from={x:X,y:Y,at:o.at,t:clock,vx:go?(X-f.x)/s:0,vy:go?(Y-f.y)/s:0,h:q.h*Math.PI/8,gap:clamp(s,.3,1.1)}}
 const w=b.from,age=clock-w.t,lead=age<w.gap?age:Math.max(0,2*w.gap-age),x=w.x+w.vx*lead,y=w.y+w.vy*lead,ok=boatFits(x,y),tx=ok?x:w.x,ty=ok?y:w.y;
 if(Math.hypot(tx-b.x,ty-b.y)>150){b.x=tx;b.y=ty;b.h=w.h;b.trail.length=0}else{const k=1-Math.exp(-dt*5);b.x+=(tx-b.x)*k;b.y+=(ty-b.y)*k;b.h+=angleGap(b.h,w.h)*(1-Math.exp(-dt*6))}
 b.sp=Math.hypot(b.vx,b.vy)}

/* 有人上船時告訴同船的人；附近的人看到有人開船，知道還有位子可以一起搭。剛進遊戲時已經在船上的人不說 */
const BOAT_CALL=26,BOAT_AGAIN=60; /* 離幾格以內聽得到、同一艘船幾秒內不再邀 */
function boatNews(b,crew,old){const was=b.known;b.known=crew;if(!playing||!was)return;const news=crew.filter(k=>k!==me&&!was.includes(k));if(!news.length)return;
 if(crew.includes(me)){if(was.includes(me))toast(`${nameOf(news[0])}上船了，${crew.length>=BOAT_SEATS.length?'坐滿了':`還能再坐 ${BOAT_SEATS.length-crew.length} 個人`}`)}
 else if(!old&&!S.b&&!S.z&&!C&&!landPlan&&!open()&&!armed()&&Math.hypot(b.x-S.x,b.y-S.y)<BOAT_CALL*T&&!(clock-b.called<BOAT_AGAIN)){b.called=clock;toast(`${nameOf(news[0])}在${b.n}上，還有 ${BOAT_SEATS.length-crew.length} 個位子，可以一起搭`)}}

/* ── 上船 ── */
const boatSay=n=>{const b=BOATS[n],c=b.crew;return`${b.n}：`+(!c.length?'空船，上船就由你開':c.length>=BOAT_SEATS.length?'坐滿了，等下一趟':`${nameOf(c[0])}在開，還有 ${BOAT_SEATS.length-c.length} 個位子`)};
const onPier=()=>!!S&&floor[at(S.x/T|0,S.y/T|0)]===10;
/* 站在碼頭上時，最近的船；都不在就是等船。碼頭上常常站滿人，所以船優先，除非正對著旁邊的人 */
function boatNear(){if(!onPier())return shoreNear();const here=dockHere();const a=BOATS.map((b,n)=>({boat:n,word:b.crew.length?'一起搭船':'坐船',x:b.x,y:b.y+4,d:Math.hypot(b.x-S.x,b.y-S.y)})).filter(q=>q.d<68&&!(here&&BOATS[q.boat].crew.length>=BOAT_SEATS.length)).sort((p,q)=>p.d-q.d)[0];return a?{...a,d:Math.min(2,a.d/3)}:{pier:true,word:here||boatCall(here)>=0?'叫船':'等船',use:()=>dockAsk(here),x:S.x,y:S.y-24,d:25}}
const boatWait=(d=0)=>BOATS.map((b,n)=>b.crew.length?boatSay(n):b.goal===d?`${b.n}正在${d?'過':'回'}來的路上`:`${b.n}停在${DOCKS[b.goal||0].n}`).join('；');
function boatBoard(n){if(!playing||S.b||S.z||C||landPlan||open()||!onPier())return false;const wait=Math.ceil(hurtAt+CALM-clock),b=BOATS[n];
 if(wait>0){toast(`剛被咬，先喘口氣，${wait} 秒後再上船`);return false}
 if(b.crew.length>=BOAT_SEATS.length){toast(`${b.n}坐滿了，等下一趟`);return false}
 S.b={n,t:boatTicket(n),seen:false};held=false;near=null;endSpells(me);soon.length=0;boatTick(0,0,0);if(!S.b)return false;
 const cap=b.crew[0];toast(cap===me?`你是${b.n}的船長，${touch?'用搖桿':'用方向鍵'}開船`:`${nameOf(cap)}在開船，坐好看風景`);ui();beat(true);return true}

/* ── 下船 ── 靠近碼頭直接下；離太遠就請船家載回民宿。船留給下一位，沒人的話在對岸等一陣子，再自己回去 */
function boatOff(text){if(!S.b)return;const n=S.b.n,d=boatDock(BOATS[n]),far=d<0;S.b=null;[S.x,S.y]=pierSpot(me,Math.max(0,d));S.tx=S.ty=undefined;S.dir=0;S.walk=0;if(far){cam.x=S.x;cam.y=S.y}if($('boatMenu').open)$('boatMenu').close();BOATS.forEach((b,n)=>{b.crew=boatCrew(n)});if(!BOATS[n].crew.length)boatLeave(n,d);ui();beat(true);if(text)toast(text)}
const atEggs=()=>{const b=BOATS[S.b.n];return Math.hypot(b.x-63*T,b.y-63*T)<118}; /* 比下船的範圍大一圈，靠岸前先聞到 */
const boatWord=()=>boatByPier(BOATS[S.b.n])?'下船':atEggs()?'買茶葉蛋':'下船',boatReady=()=>boatByPier(BOATS[S.b.n])||atEggs();
function boatUse(){const d=boatDock(BOATS[S.b.n]);if(d>=0)return boatOff(d?`到${DOCKS[d].n}了，小心地滑`:'下船了，小心地滑');if(atEggs())return buyEgg();boatPage()}
function boatPage(){const b=BOATS[S.b.n],seen=sightsSeen(),got=SIGHTS.filter(s=>seen[s.id]),left=SIGHTS.filter(s=>!seen[s.id]),mates=b.crew.filter(k=>k!==me);
 $('boatTitle').textContent='離碼頭太遠了';$('boatText').textContent=b.crew[0]===me&&mates.length?`把船開到碼頭旁邊才能下船。你先回民宿的話，${nameOf(mates[0])}會接手開船。`:'把船開到碼頭旁邊才能下船，也可以請船家載你回民宿。';
 $('boatSights').textContent=`逛過 ${got.length}／${SIGHTS.length} 個地方`+(left.length?`，還沒去：${left.map(s=>s.n).join('、')}`:'，全部逛完了');
 $('boatActs').replaceChildren(itemBtn('請船家載我回民宿',()=>{$('boatMenu').close();boatOff('船家划著小艇，把你載回碼頭了')},'go'),...mates.map(k=>itemBtn(`跟${nameOf(k)}聊聊`,()=>{$('boatMenu').close();if(P[k]&&S.b)greet(k)})),itemBtn('繼續遊湖',()=>$('boatMenu').close()));
 show('boatMenu')}
/* 在船上不能搬家具、蓋房子、貼字條 */
function boatBusy(why='先下船，再來弄家具和房子'){if(!S||!S.b)return false;for(const d of['shop','news','write','landPick'])if($(d).open)$(d).close();toast(why);return true}
/* 離開 App 超過一分鐘才回來：船早就走了 */
let boatHid=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)boatHid=Date.now();else if(playing&&S&&S.b&&Date.now()-boatHid>6e4)boatOff('你離開太久，船家先把你載回碼頭了')});

/* ── 茶葉蛋 ── 只是好玩，吃了沒有效果 */
let eggAt=-9,eggBusy=false;
async function buyEgg(){if(eggBusy||clock-eggAt<3)return false;if(money<EGG_P){toast(`一顆 ${EGG_P} 枚，還差 ${EGG_P-money} 枚`);return false}
 eggBusy=true;const ok=await pay(EGG_P,{});eggBusy=false;if(!ok)return false;eggAt=clock;if(sightHide)sightHide=clock;const n=(store.get().eggs|0)+1,v=n%2;store.set({eggs:n});toast(`買到阿嬤香菇茶葉蛋，花 ${EGG_P} 枚。這是第 ${n} 顆`);
 talked=`~egg.${v}${Math.random().toString(36).slice(2,4).padEnd(2,'0')}${roleMark(me)}`;eggSay(me,v);beat();return true}
function eggSay(k,v,r=roleOf(k)){const a=EGG_TALK[r],p=P[k];if(!a||!p||!here(k))return;stopTalk(k);say(k,a[v%a.length],4.5);if(!REDUCED)for(let i=0;i<8;i++)fx.push({c:i%2?'#8a5430':'#eef4fa',x:p.x,y:p.y-24,vx:(i-3.5)*12,vy:-34-i%3*9,g:90,life:.7})}

/* ── 船上聊天 ── 說哪一段由時間和船上的角色算出來，每支手機一樣，不用傳。
   能說的先排成一圈輪流說，相鄰的兩段沒有重複的句子，所以不會連續聽到同一句 */
function boatTalks(a){const cap=a[0],c=CAPTAIN[cap];if(a.length<2)return c.map(s=>[[0,s]]);const all=[];
 for(let j=1;j<a.length;j++){const r=a[j],d=cap===r?BOAT_TWINS:BOAT_DUET[cap+' '+r]?[BOAT_DUET[cap+' '+r]]:[];
  c.forEach((s,i)=>{if(d[i])all.push(d[i].map(x=>[x[0]==='a'?0:j,cap===r?selfWord(r,x.slice(2)):x.slice(2)]));all.push([[0,s],[j,RIDER[r][i%RIDER[r].length]]])})}
 return all}
const boatTalk=(a,n)=>{const l=boatTalks(a);return l[n%l.length]};
/* 有人上下船時先說一段：避開一分鐘內剛說過的，也避開等一下輪到的；都避不開就讓最後上船的人說一句，一個人就先不說 */
function boatHello(a,slot,last){const said=l=>l.map(x=>x[1]),no=new Set([...last,...said(boatTalk(a,slot+1))]);const j=a.length-1,ok=l=>!said(l).some(s=>no.has(s));
 return boatTalks(a).find(ok)||(j?RIDER[a[j]].map(s=>[[j,s]]).find(ok):undefined)}
function boatChat(b,n){const sig=b.crew.map(k=>k+roleOf(k)).join(),slot=Math.floor(srv()/BOAT_TALK);if(sig!==b.sig){b.sig=sig;b.hello=sig?clock+1.8:0;b.slot=slot}
 const first=b.hello&&clock>b.hello;if(!first&&(slot===b.slot||b.hello))return;b.hello=0;b.slot=slot;
 if(!b.crew.length||cues.some(q=>b.crew.includes(q.k)||b.crew.includes(q.o)))return;
 const a=b.crew.map(k=>roleOf(k)),l=first?boatHello(a,slot,b.said&&clock-b.saidAt<60?b.said:[]):boatTalk(a,slot);if(!l)return;b.said=l.map(x=>x[1]);b.saidAt=clock;
 const who=l.map(([i,s])=>[b.crew[i],s]),other=who.find(([k])=>k!==b.crew[0]);perform(b.crew[0],other?other[0]:b.crew[0],who)}

/* ───────── 畫船 ─────────
   一層一層疊起來的俯視圖：每一層是船身的切面，轉好角度往上疊，所以每個方向都對得起來。
   一個方向有一張整艘船，和幾條「船邊」；人坐在中間，後面的船邊先畫、前面的後畫 */
const HULL=88,boatPics={};
function boatPic(n,a){return boatPics[n+'_'+a]??=(()=>{const[main,side,band]=BOATS[n].c,c=Math.cos(a*Math.PI/8),s=Math.sin(a*Math.PI/8),mid=HULL/2,all=new Map(),rims={};
 const half=u=>u>4?13*Math.sqrt(Math.max(0,1-((u-4)/31)**2)):u<-22?13-(-22-u)*.35:13;
 for(let z=0;z<9;z++)for(let Y=-42;Y<42;Y++)for(let X=-42;X<42;X++){const u=X*c+Y*s,v=-X*s+Y*c;if(u<-31||u>35)continue;const w=half(u)-(z<2?2-z:0),e=Math.min(w-Math.abs(v),u+31,(35-u)*.7);if(e<0)continue;
  const ring=e<2.6;let k;if(z<2)k=side;else if(ring)k=z<5?(Y>0?main:side):z<7?band:z===7?'#7a5638':'#e0b67c';else if(z===2)k=((u+60|0)%6===0)?'#6b4a30':'#8a6340';else if(z<5&&BOAT_SEATS.some(([q])=>Math.abs(u-q+5)<2.4))k=z===4?'#c08a52':'#7d5535';else if(z===8&&u>25)k='#c9955c';else continue;
  const x=X+mid,y=Y+mid-z;all.set(y*HULL+x,k);if(ring&&z>1){const i=Math.floor((Y+42)/6);(rims[i]??=new Map()).set(y*HULL+x,k)}}
 const draw=(m,edge)=>{const[e,g]=mk(HULL,HULL),r=rect(g);if(edge)for(const i of m.keys())for(const d of[1,-1,HULL,-HULL])if(!m.has(i+d))r((i+d)%HULL,(i+d)/HULL|0,1,1,INK);for(const[i,k]of m)r(i%HULL,i/HULL|0,1,1,k);return e};
 return{all:draw(all,true),rims:Object.entries(rims).map(([i,m])=>({y:i*6-39,img:draw(m)}))}})()}
function boatDraw(g,r,b,n,cx,cy,t){const X=Math.round(b.x-cx),Y=Math.round(b.y-cy)+(REDUCED?0:Math.round(Math.sin(t*2+n*2)*.8)),a=boatTurn(b.h),pic=boatPic(n,a),c=Math.cos(b.h),s=Math.sin(b.h),mid=HULL/2;
 g.globalAlpha=.4;for(const[u,w]of[[-18,24],[0,28],[18,22]])r(X+u*c-w/2|0,Y+u*s+(Math.abs(s)>.7?4:9)|0,w,5,'#0a1a2c');g.globalAlpha=1;
 g.drawImage(pic.all,X-mid,Y-mid);
 const parts=pic.rims.map(q=>({y:q.y,d:()=>g.drawImage(q.img,X-mid,Y-mid)}));
 b.crew.forEach((k,i)=>{const p=P[k],x=Math.round(p.x-cx),y=Math.round(p.y-4-cy)+Y-Math.round(b.y-cy);parts.push({y:p.y-4-b.y+3,d(){g.drawImage(IMG[roleOf(k)],0,p.dir*32,32,25,x-16,y-26,32,25);if(!i)boatHat(r,x,y-26,p.dir);
  if(k===me&&hp<full()){const v=hp/full();r(x-13,y+3,26,5,INK);r(x-12,y+4,24,3,'#4a4456');r(x-12,y+4,Math.ceil(24*v),3,v>.5?'#6fcf6a':v>.25?'#f0c96d':'#e0555f')}}})});
 const fx0=X-29*c,fy0=Y-29*s-6;parts.push({y:-29*s,d(){const w=REDUCED?0:Math.round(Math.sin(t*4));r(fx0-1,fy0-21,3,22,INK);r(fx0,fy0-20,1,20,'#c9a87a');const L=c>0?-1:1;for(let i=0;i<9;i++)r(fx0+(L>0?1+i:-1-i),fy0-20+(i>4?w:0),1,7-(i>6?2:0),i%4===3?'#f4efe2':b.c[2])}});
 const bx=X+30*c,by=Y+30*s-8;parts.push({y:30*s,d(){r(bx-3,by-8,7,8,INK);r(bx-2,by-7,5,6,'#ffd98a');r(bx-1,by-6,3,3,'#fff6d8');r(bx-2,by-9,5,2,'#7a5638')}});
 parts.sort((p,q)=>p.y-q.y).forEach(q=>q.d())}
/* 船長帽 */
function boatHat(r,x,y,dir){r(x-7,y+1,14,6,INK);r(x-6,y+2,12,3,'#f4f7fb');r(x-6,y+5,12,1,'#24406a');if(dir===0)r(x-1,y+3,2,2,'#f0c96d');if(dir!==3)r(dir===1?x-9:dir===2?x+2:x-5,y+6,dir?7:10,1,INK)}
function boatItems(g,r,cx,cy,t){return BOATS.map((b,n)=>({b,n})).filter(({b})=>b.x-cx>-50&&b.y-cy>-50&&b.x-cx<VW+50&&b.y-cy<VH+50).map(({b,n})=>({y:b.y+10,d:()=>boatDraw(g,r,b,n,cx,cy,t)}))}
const boatLights=(g,cx,cy)=>{for(const b of BOATS)lakeGlow(g,b.x+30*Math.cos(b.h)-cx,b.y+30*Math.sin(b.h)-12-cy,58)};
/* 船尾的浪：記下走過的地方，往兩邊散開、慢慢變淡 */
function boatTrail(b,dt){for(const q of b.trail)q.age+=dt;while(b.trail.length&&b.trail[0].age>2.6)b.trail.shift();b.drop-=dt;const v=Math.hypot(b.vx,b.vy);if(v<14||v>400||b.drop>0)return;b.drop=.09;b.trail.push({x:b.x-Math.cos(b.h)*26,y:b.y-Math.sin(b.h)*26,h:b.h,v:Math.min(1,v/BOAT_TOP),age:0})}
function boatWakes(g,r,cx,cy,t){for(const b of BOATS){const X=b.x-cx,Y=b.y-cy;if(X<-120||Y<-120||X>VW+120||Y>VH+120)continue;
  if(!REDUCED)for(const q of b.trail){const a=q.age/2.6,w=5+a*20,c=Math.cos(q.h),s=Math.sin(q.h);g.globalAlpha=(1-a)*.85*q.v;
   for(const i of[-1,1]){const x=q.x-s*w*i,y=q.y+c*w*i;if(lakeWet(x/T|0,y/T|0))r(x-cx-2|0,y-cy|0,a<.35?5:4,a<.3?2:1,a<.25?'#eaf5fb':'#9cc3d8')}
   if(a<.4&&lakeWet(q.x/T|0,q.y/T|0)){const j=Math.sin(q.x*3.1+q.y)*5;r(q.x-cx+j-2|0,q.y-cy+j*.5|0,4,2,'#cfe6f2')}}
  const v=Math.min(1,Math.hypot(b.vx,b.vy)/BOAT_TOP);g.globalAlpha=.5;
  if(v>.15&&!REDUCED){const c=Math.cos(b.h),s=Math.sin(b.h);for(const i of[-1,1])for(let j=0;j<4;j++)r(X+c*(30-j*8)-s*(5+j*4)*i-2|0,Y+s*(30-j*8)+c*(5+j*4)*i+3|0,5,1,'#dff0f8')}
  else for(const[w,o]of[[30,14],[22,19]])r(X-w+(REDUCED?0:Math.sin(t*1.3+o)*3)|0,Y+o|0,w*2,1,'#5f93ad');
  g.globalAlpha=1;lakeGlint(r,X+30*Math.cos(b.h),Y+30*Math.sin(b.h)+16,'#ffd98a',5,8,t,b.dock[0])}}
/* 船名和誰在開：站在碼頭上才顯示；坐在船上時是邊緣的路標 */
function lakeTags(cx,cy){const show=playing&&!open()&&onPier()&&!S.b;BOATS.forEach((b,n)=>{const id='#boat'+n;if(show&&b.x-cx>-10&&b.x-cx<VW+10)tag(id,b.x-cx,b.y-cy+32,'boat',boatSay(n));else if(TAG[id])TAG[id].hidden=true});lakeWay(cx,cy)}
GUIDE.splice(2,0,[['空白','E'],'在碼頭坐船、叫船，用方向鍵開船']);
