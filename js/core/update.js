'use strict';
/* ───────── 更新 ───────── */
const cam={x:0,y:0};let VW=320,VH=200,VX=0,VY=0,scale=2;const cutTop=()=>(VH>>1)+20; /* 第三招的橫幅從哪裡開始：鏡頭跟著人，所以是角色腳下 */
const cv=view.getContext('2d');
/* 鏡頭跟著自己走，一次大約看到一個房間 */
const BAR=60;
function resize(){if(!innerWidth||!innerHeight)return;scale=clamp(Math.round(Math.min(innerWidth,innerHeight)/190),2,6);VW=Math.ceil(innerWidth/scale);VH=Math.ceil(innerHeight/scale);view.width=VW;view.height=VH;view.style.width=VW*scale+'px';view.style.height=VH*scale+'px';cv.imageSmoothingEnabled=false;ui()}
addEventListener('resize',resize);
const block=(x,y)=>{for(const[a,b]of[[-5,-6],[4,-6],[-5,0],[4,0]]){const i=Math.floor((x+a)/T),j=Math.floor((y+b)/T);if(i<0||j<0||i>=MW||j>=MH||solid[at(i,j)])return true}return false};
function update(dt){
 clock+=dt;const s=S;
 for(const k in P){if(k===me)continue;const p=P[k],dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy);if(d>.5){const v=Math.min(d,Math.max(p.v,20)*dt);p.x+=dx*v/d;p.y+=dy*v/d;p.walk+=dt*8}else p.walk=0}
 if(!playing)return;bedTick();
 let mx=0,my=0;if(!C&&!S.z&&!open()&&!arrive){mx=(keys.has('r')?1:0)-(keys.has('l')?1:0)+joy.x;my=(keys.has('d')?1:0)-(keys.has('u')?1:0)+joy.y}
 const auto=wanderTick(dt);if(auto)[mx,my]=auto; /* 閒晃（social/wander.js）：角色自己走 */
 const m=Math.hypot(mx,my);
 if(boatTick(dt,mx,my))s.walk=0;
 else if(m>.15&&getUp(mx,my))s.walk=0; /* 躺在床上，一動就起來（house/bed.js） */
 else if(m>.15){if(m>1){mx/=m;my/=m}const v=92*dt,nx=s.x+mx*v,stuck=block(s.x,s.y);let ny=s.y;
  /* 被轉角擋住時，自動往旁邊滑進開口；家具剛好放到身上時可以直接走出來 */
  const slide=axis=>{for(let o=1;o<=10;o++)for(const q of[o,-o])if(axis==='x'?!block(nx,s.y+q)&&!block(s.x,s.y+Math.sign(q)):!block(s.x+q,ny)&&!block(s.x+Math.sign(q),s.y)){const z=Math.sign(q)*Math.min(o,v);if(axis==='x'){if(!block(s.x,s.y+z))s.y+=z}else if(!block(s.x+z,s.y))s.x+=z;return}};
  const free=(x,y)=>!block(x,y)||stuck&&walk(x/T|0,y/T|0);
  if(free(nx,s.y))s.x=nx;else if(Math.abs(my)<.35)slide('x');ny=s.y+my*v;if(free(s.x,ny))s.y=ny;else if(Math.abs(mx)<.35)slide('y');
  s.dir=Math.abs(mx)>=Math.abs(my)?(mx<0?1:2):(my<0?3:0);s.walk+=dt*8}else s.walk=0;
 /* 最近可互動的對象：人和字條優先，再來是面前的家具 */
 near=null;if(!C&&!S.z&&!S.b){const[fx,fy]=[[0,8],[-8,0],[8,0],[0,-8]][s.dir];let best=26;const test=(o,x,y,extra)=>{const d=Math.hypot(x-s.x-fx,y-s.y-fy)-extra;if(d<best){best=d;near=o}};
  for(const f of FURN){const b=f.on||f,x=clamp(s.x,f.x*T,(f.x+f.w)*T),y=clamp(s.y-3,b.y*T,(b.y+b.d)*T);if(Math.hypot(x-s.x,y-s.y+3)<18)test(f,x,y,f.flat?-9:f.on?1-Math.abs(clamp(y/T|0,b.y,b.y+b.d-1)-f.y)*.5:0)} /* 桌上的東西站在桌邊就選得到，靠自己這一排的優先 */
  for(const id in W.notes){const n=W.notes[id];if(isWho(n.k))test({note:id,x:(n.x+.5)*T,y:(n.y+.6)*T},(n.x+.5)*T,(n.y+.6)*T,5)}
  for(const k in P)if(k!==me&&Math.hypot(P[k].x-s.x,P[k].y-s.y)<26)test({k,x:P[k].x,y:P[k].y},P[k].x,P[k].y,7);
  const q=counterNear(s.x+fx,s.y+fy);if(q&&q.d<best){best=q.d;near=q}
  const v=taxiNear(s.x,s.y);if(v&&v.d<best){best=v.d;near=v}
  const m=farmNear(s.x,s.y);if(m&&m.d<best){best=m.d;near=m}
  const b=boatNear();if(b&&b.d<best)near=b;
  if(!near)near=petNear();
  if(bedMine())near={word:'起來',use:()=>getUp(),x:s.x,y:s.y-24}}
 const a=$('act'),hitName=jobOf(roleOf(me)).hit,w=S.b?boatWord():armed()?hitName:near?near.word?near.word:nearWho()?'聊聊':near.note?'看字條':near.n:outdoors()?hitName:s.x>=LODGE*T||onPier()||placeOf(me)==='farm'?'到處看看':'靠近家具';if(a.textContent!==w)a.textContent=w;a.classList.toggle('on',S.b?boatReady():!!near||outdoors());
 /* 拖到畫面邊緣時，鏡頭跟著移動 */
 if(landPlan)landCamera(dt);
 else if(C&&drag){const{clientX:x,clientY:y}=drag.e,q=56,v=170*dt;const ex=x<q?-1:x>innerWidth-q?1:0,ey=y<q+60?-1:y>innerHeight-q?1:0;if(ex||ey){cam.x=clamp(cam.x+ex*v,0,MW*T);cam.y=clamp(cam.y+ey*v,0,MH*T);dragTo(drag.e)}}
 else{const o=S.b?BOATS[S.b.n]:s,tx=C?(C.x+C.f.w/2)*T:o.x,ty=C?(C.y+C.f.d/2)*T+20:o.y;cam.x+=(tx-cam.x)*Math.min(1,dt*(C?5:10));cam.y+=(ty-cam.y)*Math.min(1,dt*(C?5:10))}
 taxiTick(dt);arriveCam(dt); /* 新帳號第一次進門先看湖（lake/arrive.js） */
 petTick(dt);landTick(dt);lines();fight(dt);bellyTick(dt);magic(dt);pointTick();partyTick();npcTick(dt);farmTick(dt);tourTick(dt);coachTick();skyTick();beat()}
setInterval(()=>{if(playing)settle();roll()},3000);
