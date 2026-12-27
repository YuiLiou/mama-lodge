'use strict';
/* ───────── 寵物的圖 ───────── 全部用程式畫：先把顏色填進 22×22 的格子，再自動描一圈柔和的外框。
   臉朝右，朝左就翻過來，腳踩在最下面一排。頭大身體小、眼睛有亮點、有腮紅，新的種類照這個樣子畫。
   姿勢 PET_POSE：站著、走路兩格、坐著、睡覺；表情 PET_FACE：張開眼睛、閉眼（眨眼和睡覺）、開心瞇眼 */
const PET_W=22,PET_POSE={stand:0,walk:1,step:2,sit:3,nap:4},PET_FACE={open:0,shut:1,glad:2};
/* 每種動物：c 主色、h 亮面、d 暗面、l 肚子和嘴邊、o 外框、in 耳朵裡面、eye 眼睛。
   back 畫在身體後面（尾巴），ear 畫在頭後面，body 是身上的花紋，face 是臉上的花紋；a 是現在的姿勢和位置 */
const PET_DRAW=(()=>{
 /* 尖耳朵：x、y 是頭的中心 */
 const prick=(g,a,q)=>{const x=a.hx-a.rx+1.2|0,z=a.hx+a.rx-1.2|0;for(let i=0;i<5;i++){const y=a.hy-a.ry-1.6+i|0,w=[2,3,4,4,4][i];g.box(x,y,w,1,q.c);g.box(z-w+1,y,w,1,q.d);if(i&&i<4){g.box(x+1,y,w-2,1,q.in);g.box(z-w+2,y,w-2,1,q.in)}}};
 /* 貓的尾巴：站著翹起來，坐著繞到腳邊。w 粗細、c 主色、d 花紋、e 尾巴尖 */
 const tail=(g,a,w,c,d,e)=>{if(a.nap)return;const x=Math.round(a.bx-a.brx)-2,y=Math.round(a.by);if(a.sit){g.box(x,y+2,5,w,c);g.box(x-1,y+1,2,2,e);g.box(x+2,y+2,1,w,d);return}
  g.box(x+1,y-1,3,2,c);g.box(x,y-7,w,7,c);g.box(x,y-3,w,1,d);g.box(x,y-5,w,1,d);g.box(x,y-8,w,2,e)};
 return{
 shiba:{c:'#eba456',h:'#f8c37e',d:'#cc8038',l:'#fff4e2',o:'#6b3d1f',in:'#ffd9b8',ear:prick,
  back(g,a,q){const x=a.bx-a.brx,y=a.by-2;if(a.nap)return;g.dot(x+.3,y-1.2,2.7,2.6,q.c);g.dot(x+.8,y-.8,1.2,1.2,q.l)},
  face(g,a,q){g.dot(a.hx-3.6,a.hy+2.9,2.6,2.2,q.l);g.dot(a.hx+4.3,a.hy+2.9,2.2,2.2,q.l);g.dot(a.hx+.8,a.hy+3,3.2,2.3,q.l);g.box(a.hx-3,a.hy-3,1,1,q.l);g.box(a.hx+3,a.hy-3,1,1,q.l)}},
 cat:{c:'#ffb85c',h:'#ffd58d',d:'#e8923a',l:'#fff6e6',o:'#7a4218',in:'#ffb3b0',ear:prick,
  back(g,a,q){tail(g,a,2,q.c,q.d,q.l)},
  body(g,a,q){for(const i of a.nap?[-4,-2]:a.sit?[-3]:[-3,-1])g.box(a.bx+i,a.by-a.bry,1,2,q.d)},
  face(g,a,q){g.dot(a.hx+.8,a.hy+3,3,1.8,q.l);for(const i of[-1,1,3])g.box(a.hx-.6+i,a.hy-a.ry,1,i===1?3:2,q.d)}},
 bunny:{c:'#fffaf5',h:'#ffffff',d:'#e9d9dc',l:'#ffffff',o:'#8d6b7c',in:'#ffb9cb',
  ear(g,a,q){for(const[x,c]of[[a.hx-3,q.c],[a.hx+3,q.d]]){const y=a.hy-a.ry-.6;g.dot(x,y,1.9,3.8,c);g.box(x-.5,y-1.6,1,4,q.in)}},
  back(g,a,q){g.dot(a.bx-a.brx,a.by+.8,2,1.9,q.h)},
  face(g,a,q){g.dot(a.hx+.8,a.hy+2.8,2.5,1.5,q.l)}},
 leopard:{c:'#c9a06b',h:'#dfbd8c',d:'#a57c4b',l:'#fff3dd',o:'#4b3423',in:'#f3cdb0',spot:'#6b4a2f',
  ear(g,a,q){for(const x of[a.hx-4.4,a.hx+4.6]){g.dot(x,a.hy-a.ry+.5,2.3,2.3,q.spot);g.dot(x+.1,a.hy-a.ry+1,1.2,1.3,q.in)}},
  back(g,a,q){tail(g,a,2,q.c,q.spot,q.spot)},
  body(g,a,q){for(const[i,j]of a.sit?[[-3,-1],[-2,1]]:[[-4,-1],[-1,-2],[-2,0],[-4,1]])g.box(a.bx+i,a.by+j,2,1,q.spot)},
  face(g,a,q){g.dot(a.hx+.8,a.hy+3,3.2,1.9,q.l);for(const i of[-1,2])g.box(a.hx-.1+i,a.hy-a.ry,1,3,q.l);for(const i of[-2,0,1,3])g.box(a.hx-.1+i,a.hy-a.ry,1,i<0||i>2?3:2,q.spot);g.box(a.hx-a.rx,a.hy+1,1,1,q.spot)}},
 duck:{bird:true,c:'#ffe067',h:'#fff2a3',d:'#f2bd3a',l:'#fff2a3',o:'#94611a',beak:'#ff9a3d',lip:'#e8762a',
  ear(g,a,q){const y=a.hy-a.ry;g.box(a.hx-1,y-1,1,2,q.c);g.box(a.hx+1,y-2,1,3,q.c);g.box(a.hx+2,y-2,1,1,q.c)},
  back(g,a,q){g.box(a.bx-a.brx-1,a.by-2,3,2,q.c);g.box(a.bx-a.brx-1,a.by-3,1,1,q.c)}},
 penguin:{bird:true,c:'#5a7196',h:'#7d95ba',d:'#435777',l:'#ffffff',o:'#263550',beak:'#ffb545',lip:'#ee8f2c',
  back(g,a,q){g.box(a.bx-a.brx-1,a.by+1,3,2,q.d)},
  face(g,a,q){g.dot(a.hx-1.8,a.hy+1.2,3.1,3.6,q.l);g.dot(a.hx+3.3,a.hy+1.2,2.9,3.6,q.l);g.dot(a.hx+.8,a.hy+2.7,4,2.4,q.l)}}
 }})();
/* 等級的配件：3 級圍巾、7 級小背包、10 級皇冠（5 級學會的表演在 pet.js） */
const petPics={};
function petPic(kind,pose,left=false,lv=1,mood=0){const wear=(lv>=3)+(lv>=7)+(lv>=10);if(pose===4)mood=1;return petPics[[kind,pose,left,wear,mood]]??=petDraw(PET_DRAW[kind],pose,left,wear,mood)}
function petDraw(q,pose,left,wear,mood){const N=PET_W,cell=Array(N*N).fill('');
 const box=(x,y,w,h,c)=>{x=Math.round(x);y=Math.round(y);for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>0&&j>0&&i<N-1&&j<N-1)cell[j*N+i]=c};
 const each=(x,y,a,b,f)=>{for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++)if(((i+.5-x)/a)**2+((j+.5-y)/b)**2<=1)f(i,j)};
 const dot=(x,y,a,b,c)=>each(x,y,a,b,(i,j)=>{cell[j*N+i]=c});
 /* 圓圓的一塊：左上亮、右下暗 */
 const ball=(x,y,a,b)=>each(x,y,a,b,(i,j)=>{const u=(i+.5-x)/a,v=(j+.5-y)/b;cell[j*N+i]=u*.35+v>.72?q.d:u*.6+v<-.72?q.h:q.c});
 const g={box,dot},nap=pose===4,sit=pose===3,s=pose===1?1:pose===2?-1:0,up=s?1:0;
 const a={nap,sit,...(nap?{hx:13.5,hy:15.5,rx:6.4,ry:5,bx:8,by:17.2,brx:6,bry:3.7}:sit?{hx:12,hy:10,rx:6.5,ry:5.4,bx:10.5,by:16.5,brx:4.5,bry:4.4}:{hx:12.5,hy:10-up,rx:6.5,ry:5.4,bx:q.bird?10:8.5,by:16.2-up,brx:q.bird?5:5.2,bry:q.bird?4:3.5})};
 const paw=q.bird?q.beak:q.c,{hx,hy,rx,ry,bx,by,brx,bry}=a;
 q.back(g,a,q);
 if(!nap&&!sit){if(q.bird){box(bx-2+s,19,2,2,paw);box(bx+1-s,19,2,2,q.lip)}else{box(bx-1.5-s,18,2,3,q.d);box(bx+3.5+s,18,2,3,q.d);box(bx-3.5+s,18,2,3,paw);box(bx+1.5-s,18,2,3,paw);box(bx-3.5+s,20,2,1,q.l);box(bx+1.5-s,20,2,1,q.l)}}
 ball(bx,by,brx,bry);if(q.bird||sit)dot(bx+(sit?1.6:2.3),by+1,sit?2.4:2.9,bry-.8,q.l);else if(!nap)dot(bx+.5,by+2.8,3.4,1,q.l);
 if(q.body)q.body(g,a,q);
 if(sit){if(q.bird){box(bx-2,19,2,2,q.beak);box(bx+2,19,2,2,q.beak)}else{dot(bx-2.5,19,2.3,2.2,q.c);box(bx,19,2,2,q.l);box(bx+3,19,2,2,q.l)}}
 if(q.bird){dot(bx-2,by+(nap?0:.3),2,2.4,q.d)}
 if(wear>1&&!nap){const x=bx-brx+1,y=by-bry-1;box(x-1,y+1,5,5,'#5b93d8');box(x-1,y+1,5,1,'#a9cdf5');box(x-1,y+3,5,1,'#3f6fb0');box(x+1,y+3,1,2,'#ffd873')}
 /* 頭在身體上的影子，頭和身體才分得開 */
 each(hx-.4,hy+1.1,rx,ry,(i,j)=>{if(cell[j*N+i])cell[j*N+i]=wear?'#b8323c':q.d});
 if(wear){dot(hx-1.2,hy+2.2,rx-1.8,ry-.3,'#ef5a5f');each(hx-1.2,hy+2.2,rx-1.8,ry-.3,(i,j)=>{if(j>hy+ry+.6)cell[j*N+i]='#c93c46'});if(!nap){box(hx-4,hy+ry+1,2,3,'#ef5a5f');box(hx-4,hy+ry+3,2,1,'#ffd1cc')}}
 if(q.ear)q.ear(g,a,q);ball(hx,hy,rx,ry);if(q.face)q.face(g,a,q);
 /* 臉：兩隻眼睛、腮紅、鼻子或嘴巴。臉微微朝右，所以整張臉往右一格 */
 const L=Math.round(hx-3.6),R=Math.round(hx+2.6),y=Math.round(hy-.2),E='#33222c';
 for(const x of[L,R]){if(mood===1){box(x-1,y-1,1,1,E);box(x,y,2,1,E);box(x+2,y-1,1,1,E)}
  else if(mood===2){box(x,y-1,2,1,E);box(x-1,y,1,1,E);box(x+2,y,1,1,E)}
  else{box(x,y-2,2,3,E);box(x,y-1,1,1,'#fff')}}
 box(L-2,y+2,2,1,'#ff9d9d');box(R+2,y+2,1,1,'#ff9d9d');
 const m=Math.round(hx);if(q.bird){box(m-1,y+1,4,2,q.beak);box(m,y+3,2,1,q.lip)}
 else{const c='#7a4a48';box(m,y+1,2,1,q.in==='#ffb9cb'?'#f0829b':'#5a3535');box(m-1,y+2,1,1,c);box(m,y+3,2,1,c);box(m+2,y+2,1,1,c)}
 if(wear>2){const x=Math.round(hx-2),t=Math.round(hy-ry-2);box(x,t+3,5,1,q.o);box(x,t+1,5,2,'#ffd34d');for(const i of[0,2,4])box(x+i,t,1,1,'#ffd34d');box(x,t+2,5,1,'#e8a82e');box(x+2,t+1,1,1,'#ef5a5f');box(x,t+1,1,1,'#fff3b8')}
 const[c,p]=mk(N,N),r=rect(p);if(left){p.translate(N,0);p.scale(-1,1)}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,v=cell[k]||(i&&cell[k-1]||i<N-1&&cell[k+1]||j&&cell[k-N]||j<N-1&&cell[k+N]?q.o:'');if(v)r(i,j,1,1,v)}
 return c}
