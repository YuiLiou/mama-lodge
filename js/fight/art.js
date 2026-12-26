'use strict';
/* 史萊姆、樹、木劍和魔杖。其他武器和揮武器的動作在 jobs.js */
const SLIME={};for(const k in SORT){if(SORT[k].lv)continue;const[c,g]=mk(20,15),r=rect(g),[a,b,d]=SORT[k].c;r(6,0,8,1,INK);r(4,1,12,1,INK);r(2,3,16,10,INK);r(3,2,14,12,INK);r(1,6,18,7,INK);r(4,14,12,1,INK);r(6,1,8,1,a);r(4,2,12,11,a);r(3,4,14,9,a);r(2,7,16,5,a);r(3,11,14,2,d);r(5,13,10,1,d);r(5,3,4,2,b);r(4,5,2,2,b);r(6,7,2,3,INK);r(12,7,2,3,INK);r(9,10,2,1,INK);SORT[k].img=c;if(k==='gold'){r(7,0,1,1,'#fff');r(12,0,1,1,'#fff')}}
/* 更強的史萊姆：畫大一號、生氣的眉毛、露出尖牙。長角的頭上有兩支角；岩漿的更大，背上一排黑色尖石，身上有發亮的裂縫 */
function strongSlime(k,w,h,top){const[c,g]=mk(w,h),r=rect(g),[a,b,d]=SORT[k].c,m=w/2,n=h-top;
 const row=y=>{const q=(y+.5)/n;return Math.round((q<.62?Math.sqrt(1-(1-q/.62)**2)*.93+.07:1-Math.max(0,q-.8)*.9)*(m-1))};
 return{c,r,m,body(){for(let y=0;y<n;y++){const q=row(y);r(m-q-1,top+y,q*2+2,1,INK)}for(let y=1;y<n-1;y++){const q=row(y);r(m-q,top+y,q*2,1,y>n-5?d:a)}
   r(m-7,top+3,5,2,b);r(m-9,top+5,3,3,b)},
  face(y){for(const[x,s]of[[m-6,1],[m+3,-1]]){r(x,y,3,4,INK);r(x+(s>0?0:2),y+1,1,1,'#fff');for(let i=0;i<4;i++)r(s>0?x-2+i*1.5:x+4-i*1.5,y-3+(i>>1),2,2,INK)}
   r(m-4,y+6,8,2,INK);r(m-3,y+7,2,2,'#fff');r(m+1,y+7,2,2,'#fff')}}}
{const q=strongSlime('horn',28,25,7),{r,m}=q;for(const s of[-1,1]){const at=(x,y,w,h,c)=>r(s<0?m-x-w:m+x,y,w,h,c);at(4,3,7,8,INK);at(8,0,5,7,INK);at(5,4,5,6,'#e9dcc0');at(9,1,3,5,'#fff6df');at(5,8,5,2,'#b9a47c')}q.body();q.face(14);SORT.horn.img=q.c}
{const q=strongSlime('lava',34,30,8),{r,m}=q;for(const[x,h]of[[-12,6],[-6,9],[0,12],[6,9],[12,6]])for(let i=0;i<h;i++){const w=2+i*.6|0;r(m+x-(w>>1)-1,12-h+i,w+2,1,INK);r(m+x-(w>>1),12-h+i+1,w,1,i<3?'#ffb44d':'#4b3a44')}
 q.body();for(const[x,y,w,h]of[[-14,20,4,1],[-11,21,1,4],[-11,24,4,1],[9,19,1,4],[10,22,4,1],[7,11,4,1],[10,12,1,3]]){r(m+x,y,w+1,h+1,'#ffe07a')}q.face(17);SORT.lava.img=q.c}
const [treeC,tg]=mk(30,44);{const r=snowArt(treeC,tg);r(12,34,6,9,INK);r(13,34,4,8,'#6b452e');for(const[y,w]of[[22,28],[12,22],[2,14]]){for(let i=0;i<14;i++){const q=Math.max(4,Math.round(w*(i+4)/17));r(15-(q>>1)-1,y+i,q+2,1,INK);r(15-(q>>1),y+i,q,1,i>10?'#2a5a40':'#35704d')}r(15-(w>>1)+2,y+11,5,2,'#e6eff7');r(15+(w>>2)-1,y+9,4,2,'#e6eff7')}r(13,3,4,3,'#eef4fa')}
const [swordC,sg]=mk(7,20);{const r=rect(sg);r(1,0,5,14,INK);r(2,1,3,13,'#d9b98a');r(2,1,1,13,'#f0dcb0');r(0,13,7,3,INK);r(1,14,5,1,'#f0c96d');r(2,16,3,4,INK);r(3,16,1,3,'#8a5d39')}
const [staffC,stg]=mk(9,24);{const r=rect(stg);r(3,7,3,17,INK);r(4,8,1,15,'#7a5a9a');r(1,0,7,8,INK);r(2,1,5,6,'#b07bff');r(3,2,2,2,'#efe2ff')}
const [cloudC,clg]=mk(28,14);{const r=rect(clg);r(4,4,21,9,INK);r(8,0,12,13,INK);r(1,6,26,6,INK);r(9,1,10,10,'#7c8698');r(5,5,19,6,'#7c8698');r(2,7,24,4,'#626b7d');r(10,2,5,2,'#a3adbd')}
const [droneC,dg]=mk(20,10);{const r=rect(dg);r(0,1,8,2,INK);r(12,1,8,2,INK);r(3,2,2,4,INK);r(15,2,2,4,INK);r(5,4,10,6,INK);r(6,5,8,4,'#dfe5ec');r(9,6,3,2,'#e0555f')}
function peanut(r,cx,cy){for(const id in aura){const u=aura[id];if(u.role==='huajiang'&&!u.slot&&clock<=u.until)peanutFloor(r,u,cx,cy)}}
function peanutFloor(r,u,cx,cy){const x=u.x-cx|0,y=u.y-cy|0,grow=Math.min(1,(clock-u.t)*5);
 for(const[rad,c]of[[1,'#7d4f24'],[.95,'#b07a42']])for(let j=-52;j<52;j+=4){const v=j/52/rad;if(Math.abs(v)>=1)continue;const w=Math.round((66*rad*Math.sqrt(1-v*v)+Math.sin(j*.35)*4)*grow/2)*2;r(x-w,y+(j*grow|0),w*2,4,c)}
 if(grow===1)for(const[a,b]of[[-40,-14],[-8,-34],[22,6],[-20,18],[34,-14],[2,34]]){r(x+a,y+b,14,2,'#d6a263');r(x+a+3,y+b+2,8,2,'#d6a263')}}
/* 停住的史萊姆頭上的記號 */
function daze(g,r,o,mood,x,y){const t=clock*4+o.i;
 if(mood==='z')for(let k=0;k<2;k++){const q=(clock*.6+k*.5+o.i*.13)%1,X=x+5+q*8|0,Y=y-18-q*13|0;g.globalAlpha=1-q;r(X,Y,5,1,'#dfe9ff');r(X+3,Y+1,1,1,'#dfe9ff');r(X+2,Y+2,1,1,'#dfe9ff');r(X+1,Y+3,1,1,'#dfe9ff');r(X,Y+4,5,1,'#dfe9ff');g.globalAlpha=1}
 else if(mood==='lag')for(let k=0;k<8;k++){const a=k*.785;g.globalAlpha=(k-Math.floor(clock*10)%8+8)%8/8+.1;r(x+Math.cos(a)*6-1|0,y-24+Math.sin(a)*6-1|0,2,2,'#fff');g.globalAlpha=1}
 else if(mood==='dance'){const Y=y-23+(Math.sin(t)*2|0);r(x+1,Y,1,6,'#ffd3e6');r(x+1,Y,4,2,'#ffd3e6');r(x-1,Y+5,3,2,'#ffd3e6')}
 else if(mood==='ask'){const Y=y-26+(Math.sin(t)*1.5|0);r(x-2,Y,5,2,'#fff');r(x+1,Y+2,2,2,'#fff');r(x-1,Y+4,2,2,'#fff');r(x-1,Y+7,2,2,'#fff')}
 else for(let k=0;k<3;k++){const a=t+k*2.1;r(x+Math.cos(a)*9-1|0,y-19+Math.sin(a)*3|0,3,3,o.p.weak>clock?'#c98a4a':'#ffe98a')}}
function blob(g,r,o,cx,cy){const x=Math.round(o.x-cx),y=Math.round(o.y-cy),up=o.q<1?1+.18*Math.sin(Math.PI*o.q):o.ms>HOP-300?1-.28*(o.ms-HOP+300)/300:1+(REDUCED?0:.05*Math.sin(clock*5+o.i)),{width:iw,height:ih}=o.sort.img,big=ih-15,w=Math.round(iw*o.grow*(2-up)),h=Math.round(ih*o.grow*up),still=o.p.stuck&&clock<o.p.till,mood=still?o.p.mood:'',z=Math.round(o.z)+(mood==='dance'&&!REDUCED?Math.abs(Math.sin(clock*8+o.i))*7|0:0);
 g.globalAlpha=.33;r(x-7-(big>>1),y-1,14+(big>>1)*2,3,'#000');g.globalAlpha=1;g.drawImage(o.sort.img,x-(w>>1),y+1-h-z,w,h);if(o.hit>.4){g.globalCompositeOperation='lighter';g.globalAlpha=.6;g.drawImage(o.sort.img,x-(w>>1),y+1-h-z,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 if(o.w){const Y=y-23-big-z;r(x-11,Y-1,22,5,INK);r(x-10,Y,20,3,'#4a4456');r(x-10,Y,Math.ceil(20*Math.max(0,o.w.hp)/o.sort.hp),3,'#e0555f')}
 if(still)daze(g,r,o,mood,x,y-z-big);
 /* 準備撲過來 */if(o.ms>HOP-450&&!o.tame&&!puff(o.sort,o.p.h+1)&&prey()&&Math.hypot(o.x-S.x,o.y-S.y)<SIGHT){const Y=y-(o.w?36:30)-big;r(x-2,Y-1,5,11,INK);r(x-1,Y,3,5,'#ff6b63');r(x-1,Y+7,3,2,'#ff6b63')}}
/* 閃開的殘影：0.35 秒內往史萊姆的另一邊晃出去，慢慢變淡 */
function ghosts(g,cx,cy){const q=(clock-dodgedAt)/.35;if(REDUCED||q<0||q>1||S.z)return;for(const n of[2,1]){g.globalAlpha=(1-q)*(n===1?.8:.5);person(g,roleOf(me),Math.round(S.x-cx+dodgeSide*n*(8+q*8)),Math.round(S.y-cy),S.dir,0)}g.globalAlpha=1}
