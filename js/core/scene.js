'use strict';
/* ───────── 繪圖 ───────── */
/* 畫一個人，role 是角色代號（不是人的代號） */
function person(g,role,x,y,dir,f){g.fillStyle='#00000055';g.fillRect(x-7,y-1,14,3);g.drawImage(IMG[role],f*32,dir*32,32,32,x-16,y-30,32,32)}
function snow(g,X,Y,W,H,n,t,al,big=2){if(REDUCED)t=0;g.fillStyle='#eef4ff';for(let i=0;i<n;i++){const z=i%3,s=z===2?big:1,x=((i*47.3+Math.sin(t*.9+i)*5+t*3)%W+W)%W,y=(i*31.7+t*(9+z*7))%H;g.globalAlpha=al*(.55+z*.2);g.fillRect(X+x|0,Y+y|0,s,s)}g.globalAlpha=1}
/* 離線的人躺著睡覺 */
function sleeper(g,r,k,x,y,t){g.save();g.translate(x+4,y-6);g.rotate(Math.PI/2);g.drawImage(IMG[roleOf(k)],0,0,32,32,-16,-16,32,32);g.restore();snore(g,r,k,x,y,t)}
function snore(g,r,k,x,y,t){
 const q=REDUCED?.4:(t*.5+whoNo(k)%10*.3)%1;g.globalAlpha=1-q;for(const[i,z]of[[0,4],[6,3]]){const X=x-12-i-q*4|0,Y=y-18-i-q*8|0;r(X,Y,z,1,'#dfe9ff');r(X+z-2,Y+1,1,1,'#dfe9ff');if(z>3)r(X+1,Y+2,1,1,'#dfe9ff');r(X,Y+z-1,z,1,'#dfe9ff')}g.globalAlpha=1}
/* 被打死的人：躺平，小小的靈魂飄在上面 */
function fallen(g,r,k,x,y,t){g.save();g.translate(x+4,y-6);g.rotate(Math.PI/2);g.globalAlpha=.75;g.drawImage(IMG[roleOf(k)],0,0,32,32,-16,-16,32,32);g.restore();
 const X=x-6+(Math.sin(t*2)*3|0),Y=y-30+(Math.sin(t*3)*2|0);g.globalAlpha=.85;r(X+2,Y-4,8,2,'#f0c96d');r(X+2,Y,8,1,'#fff');r(X+1,Y+1,10,9,'#fff');for(const i of[1,5,9])r(X+i,Y+10,2,2,'#fff');r(X+3,Y+4,2,2,INK);r(X+7,Y+4,2,2,INK);r(X+5,Y+7,2,1,INK);g.globalAlpha=1}
