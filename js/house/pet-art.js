'use strict';
/* ───────── 寵物的圖 ───────── 全部用程式畫，臉朝右，朝左就翻過來。圖寬 24、高 24，腳踩在最下面一排
   姿勢：0 站著、1 和 2 走路、3 坐著、4 睡覺。每種動物的 draw 回傳 [頭頂 x, 頭頂 y, 脖子 x, 脖子 y, 背 x, 背 y]，配件照這個位置戴 */
const PET_W=24,PET_POSE={stand:0,walk:1,step:2,sit:3,nap:4};
const PET_DRAW=(()=>{
 const O=INK;
 /* 四隻腳的動物共用：c 主色、d 深色、l 淺色；ear、tail、mark 畫各自的樣子 */
 const four=q=>(r,p)=>{const{c,d,l}=q;
  if(p===4){r(3,16,18,8,O);r(5,15,13,2,O);r(4,17,16,6,c);r(6,16,11,2,c);r(4,21,14,2,d);r(13,14,8,9,O);r(14,15,6,7,c);r(16,19,4,3,l);r(16,18,3,1,O);r(20,19,1,1,O);q.ear(r,13,12);r(3,20,9,3,O);r(4,21,8,2,q.tip||c);q.mark(r,5,17,4);return[17,12,13,20,8,16]}
  if(p===3){q.tail(r,3,14,3);r(6,12,11,12,O);r(7,13,9,10,c);r(12,15,4,7,l);r(7,20,4,3,d);r(12,20,1,3,O);r(15,20,1,3,O);r(7,23,10,1,O);r(8,4,12,10,O);r(9,5,10,8,c);r(13,9,7,4,l);r(17,8,1,2,O);r(13,8,1,2,O);r(18,10,2,1,O);q.ear(r,8,1);q.mark(r,8,14,3);return[14,2,11,13,6,13]}
  const a=p===1?1:p===2?-1:0;q.tail(r,1,9,p);r(3,11,14,9,O);r(4,12,12,7,c);r(5,17,10,2,l);
  for(const[x,s]of[[4,a],[7,-a],[11,a],[14,-a]]){r(x+s-(x===4||x===11?0:0),18,3,6-(s>0?1:0),O);r(x+s+1,18,1,5-(s>0?1:0),x===7||x===14?d:c)}
  r(11,4,12,10,O);r(12,5,10,8,c);r(16,9,7,4,l);r(20,8,1,2,O);r(16,8,1,2,O);r(21,10,2,1,O);q.ear(r,11,1);q.mark(r,5,12,p);return[17,2,13,13,8,11]};
 const prick=(c,i)=>(r,x,y)=>{for(const a of[x,x+7]){r(a,y,4,5,O);r(a+1,y+1,2,4,c);r(a+1,y+2,1,2,i)}};
 /* 站著走路的鳥 */
 const bird=q=>(r,p)=>{const{c,d,l}=q;
  if(p===4){r(5,14,14,10,O);r(4,17,16,6,O);r(6,15,12,8,c);r(5,18,14,4,c);r(7,20,10,2,d);r(12,12,8,8,O);r(13,13,6,6,q.head||c);r(15,16,3,1,O);r(17,17,4,2,q.beak);return[16,12,13,19,8,15]}
  const a=p===1?1:p===2?-1:0,s=p===3?1:0;r(8+a,22,3,2,q.beak);r(13-a,22,3,2,q.beak);r(5,11+s,14,11,O);r(3,13+s,4,5,O);r(4,14+s,3,3,c);r(6,12+s,12,9,c);if(l)r(12,13+s,6,8,l);r(7,14+s,5,5,d);r(7,14+s,5,1,O);r(9,3+s,11,10,O);r(10,4+s,9,8,q.head||c);if(q.face)q.face(r,s);r(15,6+s,2,2,O);r(15,6+s,1,1,'#fff');r(18,8+s,5,3,O);r(18,8+s,4,2,q.beak);return[14,3+s,12,12+s,6,12+s]};
 return{
 shiba:four({c:'#d98a45',d:'#a8602a',l:'#fbe8cc',ear:prick('#d98a45','#fbe8cc'),tail(r,x,y,p){const b=p===3?4:0;r(x-1,y-3+b,6,6,O);r(x,y-2+b,4,4,'#d98a45');r(x+1,y-1+b,2,2,'#fbe8cc')},mark(r,x,y,p){if(p<3)r(18,6,2,1,'#fbe8cc')}}),
 cat:four({c:'#f0a04a',d:'#c96a24',l:'#fff3df',ear:prick('#f0a04a','#ffc9b0'),tail(r,x,y,p){if(p===3){r(1,19,6,4,O);r(2,20,5,2,'#f0a04a');return}r(x,y-6,3,10,O);r(x+1,y-5,1,8,'#f0a04a');r(x+1,y-5,1,2,'#fff3df')},mark(r,x,y,p){for(let i=0;i<3;i++)r(x+1+i*3,y,1,3,'#c96a24');if(p===3)r(13,5,1,2,'#c96a24');else if(p<3)r(16,5,1,2,'#c96a24')}}),
 leopard:four({c:'#b8905c',d:'#7d5a38',l:'#f3e4c8',tip:'#7d5a38',ear:(r,x,y)=>{for(const a of[x,x+8]){r(a,y+1,4,4,O);r(a+1,y+2,2,3,'#7d5a38');r(a+1,y+2,1,1,'#fff')}},tail(r,x,y,p){const b=p===3?5:0;r(x-1,y+b,6,4,O);r(x,y+1+b,5,2,'#b8905c');r(x+1,y+1+b,1,2,'#4a3324');r(x+3,y+1+b,1,2,'#4a3324')},mark(r,x,y,p){for(const[a,b]of[[0,1],[3,0],[6,2],[2,3],[8,0]])r(x+a,y+b,2,1,'#4a3324');const h=p===3?11:14;if(p<4){r(h+1,5,1,3,'#fff');r(h+3,5,1,3,'#fff');r(h+2,5,1,2,'#4a3324')}}}),
 bunny:four({c:'#f4f1ee',d:'#cfc6c9',l:'#ffffff',ear:(r,x,y)=>{for(const a of[x+1,x+6]){r(a,y-1,4,6,O);r(a+1,y,2,5,'#f4f1ee');r(a+1,y+1,1,4,'#ffb3c4')}},tail(r,x,y,p){const b=p===3?7:2;r(x,y+b,5,5,O);r(x+1,y+1+b,3,3,'#fff')},mark(){}}),
 duck:bird({c:'#ffd84d',d:'#f0b32e',beak:'#ff8f3a'}),
 penguin:bird({c:'#33435a',d:'#22304a',l:'#f7fafc',beak:'#ffb03a',head:'#33435a',face(r,s){r(13,6+s,6,6,'#f7fafc')}})
 }})();
/* 等級的配件：3 級圍巾、7 級小背包、10 級皇冠（5 級學會的表演在 pet.js） */
const petPics={};
function petPic(kind,pose,left=false,lv=1){const wear=(lv>=3)+(lv>=7)+(lv>=10);return petPics[[kind,pose,left,wear]]??=(()=>{const[c,g]=mk(PET_W,PET_W),r=rect(g);if(left){g.translate(PET_W,0);g.scale(-1,1)}
 const[hx,hy,nx,ny,bx,by]=PET_DRAW[kind](r,pose);
 if(wear>1&&pose!==4){r(bx-2,by-3,7,7,INK);r(bx-1,by-2,5,5,'#4b7fc4');r(bx-1,by-2,5,1,'#94bff0');r(bx+1,by+1,1,1,'#f0c96d')}
 if(wear){r(nx-1,ny-1,8,3,INK);r(nx,ny-1,6,2,'#d23c3c');r(nx,ny-1,6,1,'#ef8f8a');if(pose!==4){r(nx,ny+1,3,4,INK);r(nx+1,ny+1,1,3,'#d23c3c')}}
 if(wear>2){r(hx-4,hy-2,8,5,INK);r(hx-3,hy,6,2,'#f0c96d');for(const i of[-3,-1,1])r(hx+i,hy-1,1,1,'#fff1b0');r(hx+2,hy-1,1,1,'#fff1b0');r(hx-1,hy+1,1,1,'#d23c3c')}
 return c})()}
