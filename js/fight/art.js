'use strict';
/* 史萊姆、樹、木劍和魔杖。其他武器和揮武器的動作在 jobs.js */
const SLIME={};for(const k in SORT){if(SORT[k].lv)continue;const[c,g]=mk(20,15),r=rect(g),[a,b,d]=SORT[k].c;r(6,0,8,1,INK);r(4,1,12,1,INK);r(2,3,16,10,INK);r(3,2,14,12,INK);r(1,6,18,7,INK);r(4,14,12,1,INK);r(6,1,8,1,a);r(4,2,12,11,a);r(3,4,14,9,a);r(2,7,16,5,a);r(3,11,14,2,d);r(5,13,10,1,d);r(5,3,4,2,b);r(4,5,2,2,b);r(6,7,2,3,INK);r(12,7,2,3,INK);r(9,10,2,1,INK);SORT[k].img=c;if(k==='gold'){r(7,0,1,1,'#fff');r(12,0,1,1,'#fff')}}
/* 更強的史萊姆：畫大一號、生氣的眉毛、露出尖牙。長角的頭上有兩支角；岩漿的更大，背上一排黑色尖石，身上有發亮的裂縫；
   冰晶背上是透明的冰柱；雷電頭上一道閃電，身上有黃色的電；暗影最大，戴著一圈紫火，眼睛是紅的 */
function strongSlime(k,w,h,top){const[c,g]=mk(w,h),r=rect(g),[a,b,d]=SORT[k].c,m=w/2,n=h-top;
 const row=y=>{const q=(y+.5)/n;return Math.round((q<.62?Math.sqrt(1-(1-q/.62)**2)*.93+.07:1-Math.max(0,q-.8)*.9)*(m-1))};
 return{c,r,m,body(){for(let y=0;y<n;y++){const q=row(y);r(m-q-1,top+y,q*2+2,1,INK)}for(let y=1;y<n-1;y++){const q=row(y);r(m-q,top+y,q*2,1,y>n-5?d:a)}
   r(m-7,top+3,5,2,b);r(m-9,top+5,3,3,b)},
  face(y){for(const[x,s]of[[m-6,1],[m+3,-1]]){r(x,y,3,4,INK);r(x+(s>0?0:2),y+1,1,1,'#fff');for(let i=0;i<4;i++)r(s>0?x-2+i*1.5:x+4-i*1.5,y-3+(i>>1),2,2,INK)}
   r(m-4,y+6,8,2,INK);r(m-3,y+7,2,2,'#fff');r(m+1,y+7,2,2,'#fff')}}}
{const q=strongSlime('horn',28,25,7),{r,m}=q;for(const s of[-1,1]){const at=(x,y,w,h,c)=>r(s<0?m-x-w:m+x,y,w,h,c);at(4,3,7,8,INK);at(8,0,5,7,INK);at(5,4,5,6,'#e9dcc0');at(9,1,3,5,'#fff6df');at(5,8,5,2,'#b9a47c')}q.body();q.face(14);SORT.horn.img=q.c}
{const q=strongSlime('lava',34,30,8),{r,m}=q;for(const[x,h]of[[-12,6],[-6,9],[0,12],[6,9],[12,6]])for(let i=0;i<h;i++){const w=2+i*.6|0;r(m+x-(w>>1)-1,12-h+i,w+2,1,INK);r(m+x-(w>>1),12-h+i+1,w,1,i<3?'#ffb44d':'#4b3a44')}
 q.body();for(const[x,y,w,h]of[[-14,20,4,1],[-11,21,1,4],[-11,24,4,1],[9,19,1,4],[10,22,4,1],[7,11,4,1],[10,12,1,3]]){r(m+x,y,w+1,h+1,'#ffe07a')}q.face(17);SORT.lava.img=q.c}
{const q=strongSlime('ice',34,32,10),{r,m}=q;const ice=[[-11,7,5],[11,7,5],[-5,10,5],[5,11,5],[0,14,6]];for(const[x,h,w]of ice){for(let i=0;i<=h;i++)r(m+x-(Math.min(w,2+i)>>1)-1,14-h+i,Math.min(w,2+i)+2,1,INK);for(let i=0;i<h;i++){const v=Math.min(w,2+i);r(m+x-(v>>1),15-h+i,v,1,'#8fdcee');r(m+x-(v>>1),15-h+i,Math.max(1,v>>1),1,'#fff')}}
 q.body();for(const[x,y,w,h]of[[-14,21,3,2],[-12,25,4,1],[10,22,4,2],[7,14,3,2],[12,26,2,1]])r(m+x,y,w,h,'#eafcff');q.face(18);SORT.ice.img=q.c}
{const q=strongSlime('bolt',36,35,13),{r,m}=q;q.body();const zig=(a,c,d)=>{for(const[x,y,w,h]of a)r(m+x-d,y-d,w+d*2,h+d*2,c)},top=[[0,0,7,3],[-3,3,7,3],[-5,6,9,2],[-1,8,5,3],[-3,11,4,3]],side=[[-15,20,4,2],[-13,22,2,3],[-13,25,4,2],[11,18,4,2],[11,20,2,3],[11,23,4,2]];
 zig(top,INK,1);zig(top,'#ffe14d',0);zig(side,'#ffe14d',0);r(m+1,1,3,1,'#fffbd0');q.face(21);SORT.bolt.img=q.c}
{const q=strongSlime('dark',42,38,13),{r,m}=q;for(const[x,h]of[[-14,8],[14,8],[-8,12],[8,12],[0,16]]){const at=i=>{const w=Math.min(7,2+(i*.6|0)),d=i<h*.5&&x?Math.sign(x):0;return[m+x-(w>>1)+d,w]};for(let i=0;i<=h;i++){const[a,w]=at(i);r(a-1,17-h+i,w+2,1,INK)}for(let i=0;i<h;i++){const[a,w]=at(i);r(a,18-h+i,w,1,i<5?'#f0b6ff':'#a04fd6')}}
 q.body();for(const[x,y,w,h]of[[-17,25,3,2],[-15,29,4,1],[14,26,3,2],[11,30,4,1]])r(m+x,y,w,h,'#a04fd6');q.face(22);for(const x of[m-6,m+3]){r(x-1,22,5,4,'#ff4d5e');r(x+1,23,2,2,'#fff0c0')}SORT.dark.img=q.c}
/* 魔物兔：長耳朵、紅眼睛、額頭一支小角、大門牙。小惡魔：蝙蝠翅膀、兩支彎角、金色小皇冠、箭頭尾巴 */
{const[c,g]=mk(28,37),r=rect(g),[a,b,d]=SORT.hare.c;for(const s of[0,1]){const at=(x,y,w,h,k)=>r(s?28-x-w:x,y,w,h,k);at(4,1,6,17,INK);at(3,4,7,11,INK);at(5,2,4,15,a);at(4,5,5,9,a);at(6,4,2,11,'#e88aa6');at(2,31,9,6,INK);at(3,32,7,4,b)}
 r(5,14,18,16,INK);r(3,17,22,16,INK);r(6,15,16,17,a);r(4,18,20,13,a);r(8,16,7,2,b);r(4,28,20,3,d);r(9,26,10,6,b);r(12,8,4,8,INK);r(13,9,2,7,'#ffe9a8');r(13,9,1,3,'#fff');
 for(const s of[0,1]){const at=(x,y,w,h,k)=>r(s?28-x-w:x,y,w,h,k);at(6,17,3,2,INK);at(8,18,3,2,INK);at(7,20,4,4,INK);at(8,20,3,3,'#ff4d5e');at(8,20,1,1,'#fff')}r(13,23,2,1,'#e88aa6');r(10,25,8,2,INK);r(11,26,6,4,INK);r(12,26,2,3,'#fff');r(14,26,2,3,'#f0eadc');SORT.hare.img=c}
{const[c,g]=mk(54,50),r=rect(g),[a,b,d]=SORT.imp.c;for(const s of[0,1]){const at=(x,y,w,h,k)=>r(s?54-x-w:x,y,w,h,k);
  for(const[x,y,w,h]of[[0,13,5,16],[4,11,5,20],[8,14,4,15],[11,17,4,12]])at(x,y,w,h,INK);for(const[x,y,w,h]of[[1,14,3,12],[5,12,3,16],[8,15,4,12],[11,18,4,9]])at(x,y,w,h,d);at(4,13,1,15,INK);at(8,16,1,12,INK);
  at(13,3,5,10,INK);at(15,8,7,7,INK);at(12,1,4,5,INK);at(14,4,3,7,'#f4e3c0');at(16,9,5,5,'#d9bd8a');at(13,2,2,3,'#fff6df');at(18,42,8,8,INK);at(19,43,6,6,d)}
 r(44,40,8,3,INK);r(48,33,4,9,INK);r(45,30,9,5,INK);r(47,28,5,3,INK);r(40,41,11,1,a);r(49,34,2,8,a);r(46,31,7,3,a);r(48,29,3,2,a);
 r(15,12,24,22,INK);r(13,15,28,16,INK);r(17,32,20,14,INK);r(16,13,22,20,a);r(14,16,26,14,a);r(18,33,18,12,a);r(18,14,8,2,b);r(16,16,3,4,b);r(21,35,12,10,b);r(18,42,3,3,d);r(33,42,3,3,d);
 r(19,4,16,9,INK);r(20,8,14,4,'#f0c96d');for(const x of[20,26,32])r(x,5,2,4,'#ffe98a');r(26,9,2,2,'#e0455e');r(21,9,1,1,'#fff1b0');
 for(const s of[0,1]){const at=(x,y,w,h,k)=>r(s?54-x-w:x,y,w,h,k);at(16,17,4,2,INK);at(19,18,4,2,INK);at(21,19,3,2,INK);at(17,21,7,5,INK);at(18,21,5,4,'#ffe14d');at(21,21,2,4,INK)}
 r(19,28,16,4,INK);r(20,29,14,2,'#5a1020');r(21,28,2,3,'#fff');r(31,28,2,3,'#fff');r(25,30,4,1,'#ff8f8a');for(const q of IMPS)q.img=c}
const [treeC,tg]=mk(30,44);{const r=snowArt(treeC,tg);r(12,34,6,9,INK);r(13,34,4,8,'#6b452e');for(const[y,w]of[[22,28],[12,22],[2,14]]){for(let i=0;i<14;i++){const q=Math.max(4,Math.round(w*(i+4)/17));r(15-(q>>1)-1,y+i,q+2,1,INK);r(15-(q>>1),y+i,q,1,i>10?'#2a5a40':'#35704d')}r(15-(w>>1)+2,y+11,5,2,'#e6eff7');r(15+(w>>2)-1,y+9,4,2,'#e6eff7')}r(13,3,4,3,'#eef4fa')}
const [swordC,sg]=mk(7,20);{const r=rect(sg);r(1,0,5,14,INK);r(2,1,3,13,'#d9b98a');r(2,1,1,13,'#f0dcb0');r(0,13,7,3,INK);r(1,14,5,1,'#f0c96d');r(2,16,3,4,INK);r(3,16,1,3,'#8a5d39')}
const [staffC,stg]=mk(9,24);{const r=rect(stg);r(3,7,3,17,INK);r(4,8,1,15,'#7a5a9a');r(1,0,7,8,INK);r(2,1,5,6,'#b07bff');r(3,2,2,2,'#efe2ff')}
const [cloudC,clg]=mk(28,14);{const r=rect(clg);r(4,4,21,9,INK);r(8,0,12,13,INK);r(1,6,26,6,INK);r(9,1,10,10,'#7c8698');r(5,5,19,6,'#7c8698');r(2,7,24,4,'#626b7d');r(10,2,5,2,'#a3adbd')}
const [droneC,dg]=mk(20,10);{const r=rect(dg);r(0,1,8,2,INK);r(12,1,8,2,INK);r(3,2,2,4,INK);r(15,2,2,4,INK);r(5,4,10,6,INK);r(6,5,8,4,'#dfe5ec');r(9,6,3,2,'#e0555f')}
function peanut(r,cx,cy){for(const id in aura){const u=aura[id];if(u.role==='huajiang'&&!u.slot&&clock<=u.until)peanutFloor(r,u,cx,cy)}}
function peanutFloor(r,u,cx,cy){const x=u.x-cx|0,y=u.y-cy|0,grow=Math.min(1,(clock-u.t)*5);
 for(const[rad,c]of[[1,'#7d4f24'],[.95,'#b07a42']])for(let j=-84;j<84;j+=4){const v=j/84/rad;if(Math.abs(v)>=1)continue;const w=Math.round((106*rad*Math.sqrt(1-v*v)+Math.sin(j*.35)*4)*grow/2)*2;r(x-w,y+(j*grow|0),w*2,4,c)}
 if(grow===1)for(const[a,b]of[[-64,-22],[-13,-54],[35,10],[-32,29],[54,-22],[3,54],[-78,8],[62,24]]){r(x+a,y+b,14,2,'#d6a263');r(x+a+3,y+b+2,8,2,'#d6a263')}}
/* 停住的史萊姆頭上的記號 */
function daze(g,r,o,mood,x,y){const t=clock*4+o.i;
 if(mood==='z')for(let k=0;k<2;k++){const q=(clock*.6+k*.5+o.i*.13)%1,X=x+5+q*8|0,Y=y-18-q*13|0;g.globalAlpha=1-q;r(X,Y,5,1,'#dfe9ff');r(X+3,Y+1,1,1,'#dfe9ff');r(X+2,Y+2,1,1,'#dfe9ff');r(X+1,Y+3,1,1,'#dfe9ff');r(X,Y+4,5,1,'#dfe9ff');g.globalAlpha=1}
 else if(mood==='lag')for(let k=0;k<8;k++){const a=k*.785;g.globalAlpha=(k-Math.floor(clock*10)%8+8)%8/8+.1;r(x+Math.cos(a)*6-1|0,y-24+Math.sin(a)*6-1|0,2,2,'#fff');g.globalAlpha=1}
 else if(mood==='dance'){const Y=y-23+(Math.sin(t)*2|0);r(x+1,Y,1,6,'#ffd3e6');r(x+1,Y,4,2,'#ffd3e6');r(x-1,Y+5,3,2,'#ffd3e6')}
 else if(mood==='ask'){const Y=y-26+(Math.sin(t)*1.5|0);r(x-2,Y,5,2,'#fff');r(x+1,Y+2,2,2,'#fff');r(x-1,Y+4,2,2,'#fff');r(x-1,Y+7,2,2,'#fff')}
 else for(let k=0;k<3;k++){const a=t+k*2.1;r(x+Math.cos(a)*9-1|0,y-19+Math.sin(a)*3|0,3,3,o.p.weak>clock?'#c98a4a':'#ffe98a')}}
function blob(g,r,o,cx,cy){const x=Math.round(o.x-cx),y=Math.round(o.y-cy),up=o.q<1?1+.18*Math.sin(Math.PI*o.q):o.ms>HOP-300?1-.28*(o.ms-HOP+300)/300:1+(REDUCED?0:.05*Math.sin(clock*5+o.i)),{width:iw,height:ih}=o.sort.img,big=ih-15,w=Math.round(iw*o.grow*(2-up)),h=Math.round(ih*o.grow*up),still=o.p.stuck&&clock<o.p.till,mood=still?o.p.mood:'',z=Math.round(o.z)+(mood==='dance'&&!REDUCED?Math.abs(Math.sin(clock*8+o.i))*7|0:0);
 g.globalAlpha=.33;r(x-7-(big>>1),y-1,14+(big>>1)*2,3,'#000');g.globalAlpha=1;g.drawImage(o.sort.img,x-(w>>1),y+1-h-z,w,h);const by=hitLive(o.i,o.n);if(o.hit>.4||by&&clock-by.t<.15){g.globalCompositeOperation='lighter';g.globalAlpha=.6;g.drawImage(o.sort.img,x-(w>>1),y+1-h-z,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 const H=o.sort.boss?24:10;if(o.w||by||o.sort.boss){const Y=y-23-big-z,left=Math.min(o.w?o.w.hp:1e9,by?o.sort.hp-by.sum:1e9,o.sort.hp);r(x-H-1,Y-1,H*2+2,5,INK);r(x-H,Y,H*2,3,'#4a4456');r(x-H,Y,Math.ceil(H*2*Math.max(0,left)/o.sort.hp),3,'#e0555f');if(o.sort.boss)word(g,o.sort.n,x,Y-6,10,'#ffb0a8','#4a0f1c')}
 if(still)daze(g,r,o,mood,x,y-z-big);
 /* 準備撲過來 */if(o.ms>HOP-450&&!o.tame&&!puff(o.sort,o.p.h+1)&&prey()&&Math.hypot(o.x-S.x,o.y-S.y)<SIGHT){const Y=y-(o.sort.boss?50:o.w||by?36:30)-big;r(x-2,Y-1,5,11,INK);r(x-1,Y,3,5,'#ff6b63');r(x-1,Y+7,3,2,'#ff6b63')}}
/* 閃開的殘影：0.35 秒內往史萊姆的另一邊晃出去，慢慢變淡 */
function ghosts(g,cx,cy){const q=(clock-dodgedAt)/.35;if(REDUCED||q<0||q>1||S.z)return;for(const n of[2,1]){g.globalAlpha=(1-q)*(n===1?.8:.5);person(g,roleOf(me),Math.round(S.x-cx+dodgeSide*n*(8+q*8)),Math.round(S.y-cy),S.dir,0)}g.globalAlpha=1}
