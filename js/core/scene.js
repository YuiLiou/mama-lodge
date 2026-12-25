'use strict';
/* ───────── 繪圖 ───────── */
/* 畫一個人，role 是角色代號（不是人的代號） */
function person(g,role,x,y,dir,f){g.fillStyle='#00000055';g.fillRect(x-7,y-1,14,3);g.drawImage(IMG[role],f*32,dir*32,32,32,x-16,y-30,32,32)}
const [hullC,hull]=mk(40,20);{const r=rect(hull);r(5,2,27,16,INK);r(32,4,3,12,INK);r(35,6,2,8,INK);r(6,3,26,14,'#a5703f');r(32,5,2,10,'#a5703f');r(34,7,2,6,'#a5703f');r(8,5,24,10,'#6b452e');r(10,5,3,10,'#c98a4a');r(24,5,3,10,'#c98a4a')}
function snow(g,X,Y,W,H,n,t,al,big=2){if(REDUCED)t=0;g.fillStyle='#eef4ff';for(let i=0;i<n;i++){const z=i%3,s=z===2?big:1,x=((i*47.3+Math.sin(t*.9+i)*5+t*3)%W+W)%W,y=(i*31.7+t*(9+z*7))%H;g.globalAlpha=al*(.55+z*.2);g.fillRect(X+x|0,Y+y|0,s,s)}g.globalAlpha=1}
/* 離線的人躺著睡覺 */
function sleeper(g,r,k,x,y,t){g.save();g.translate(x+4,y-6);g.rotate(Math.PI/2);g.drawImage(IMG[roleOf(k)],0,0,32,32,-16,-16,32,32);g.restore();
 const q=REDUCED?.4:(t*.5+KEYS.indexOf(k)*.3)%1;g.globalAlpha=1-q;for(const[i,z]of[[0,4],[6,3]]){const X=x-12-i-q*4|0,Y=y-18-i-q*8|0;r(X,Y,z,1,'#dfe9ff');r(X+z-2,Y+1,1,1,'#dfe9ff');if(z>3)r(X+1,Y+2,1,1,'#dfe9ff');r(X,Y+z-1,z,1,'#dfe9ff')}g.globalAlpha=1}
/* 被打死的人：躺平，小小的靈魂飄在上面 */
function fallen(g,r,k,x,y,t){g.save();g.translate(x+4,y-6);g.rotate(Math.PI/2);g.globalAlpha=.75;g.drawImage(IMG[roleOf(k)],0,0,32,32,-16,-16,32,32);g.restore();
 const X=x-6+(Math.sin(t*2)*3|0),Y=y-30+(Math.sin(t*3)*2|0);g.globalAlpha=.85;r(X+2,Y-4,8,2,'#f0c96d');r(X+2,Y,8,1,'#fff');r(X+1,Y+1,10,9,'#fff');for(const i of[1,5,9])r(X+i,Y+10,2,2,'#fff');r(X+3,Y+4,2,2,INK);r(X+7,Y+4,2,2,INK);r(X+5,Y+7,2,1,INK);g.globalAlpha=1}
function water(g,r,cx,cy,t){for(let y=23;y<30;y++)for(let x=28;x<MW;x++){const X=x*T-cx,Y=y*T-cy;if(X>VW||Y>VH||X<-T||Y<-T)continue;r(X,Y,T,T,y%2?'#1c3a5e':'#1a3557');const o=(Math.sin(t*1.2+x*1.7+y*2.3)*5+5)|0;r(X+o,Y+4,5,1,'#34608c');r(X+10-o,Y+11,4,1,'#28507a')}
 for(let i=0;i<7;i++){const w=6+Math.sin(t*2+i)*4|0;r(36*T-cx-w,(24+i*.8)*T-cy|0,w*2,1,'#e9dfae')}g.drawImage(hullC,34.5*T-cx-20,24.9*T-cy-10+Math.round(Math.sin(t))|0)}
function outside(g,cx,cy,t){const X=28*T-cx,Y=19*T-cy;
 if(X<VW&&Y<VH&&X+14*T>0&&Y+11*T>0){g.save();g.beginPath();g.rect(X+T,Y,11*T,4*T);g.rect(X,Y+4*T,14*T,7*T);g.clip();snow(g,X,Y,14*T,11*T,110,t,.9);g.restore()}
 for(const w of WINS){const x=w*T+1-cx|0,y=2*T+2-cy;if(x>VW||x<-24||y>VH||y<-7)continue;g.save();g.beginPath();g.rect(x,y,11,7);g.rect(x+12,y,12,7);g.clip();snow(g,x,y,24,7,9,t*.6+w,.85,1);g.restore()}}
