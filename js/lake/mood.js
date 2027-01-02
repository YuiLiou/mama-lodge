'use strict';
/* ───────── 每次去都不一樣的湖 ─────────
   清晨的霧、傍晚的金光、晚上劃過水面的流星、跳起來的魚，還有水蛙頭露出幾隻、拉魯島停了幾隻白鷺鷥。
   全部由伺服器時間和天氣（core/sky.js）算出來，每支手機看到的一樣，不傳任何東西，也不影響開船和走路。
   碰到的時候會在集章本蓋章（seals.js 的 MOMENTS），所以這裡只管畫和「現在是不是」 */

/* ── 現在是什麼樣子 ── 都是 0 到 1 */
/* 霧：天快亮時起來，天亮後一分半鐘散掉；下雨會薄一點 */
function lakeFog(s=skyNow()){const u=s.part;return(u>12?skyEase((u-21.3)/1.2):1-skyEase(u/1.5))*(1-.5*s.rain)}
/* 傍晚的金光：陰天和雨天看不到 */
function lakeGold(s=skyNow()){const u=s.part;return skyEase((u-11.4)/1.1)*(1-skyEase((u-13.2)/.9))*(1-s.grey)}
const moodKind=k=>skyFixed&&skyFixed[1]||skyKind(k),moodSlot=()=>skySlotAt(srv());

/* ── 水蛙頭 ── 水位跟著天氣走：下雨露出 2–4 隻，雨剛停 5–6 隻，平常 7–9 隻。換天氣時 20 秒慢慢漲退 */
const FROG_LOW=[67,60,53,46,39,32,26,19,13],FROG_RISE=2e4; /* 最下面那一隻是第幾隻時，圖留到第幾點（從 9 隻排到 1 隻） */
const frogLevel=k=>{const v=chance(k,533);return moodKind(k)==='rain'?2+(v*3|0):!skyFixed&&skyKind(k-1)==='rain'?5+(v*2|0):7+(v*3|0)};
const frogsUp=()=>frogLevel(moodSlot());
const frogKeep=n=>n>8?76:FROG_LOW[9-n];
function frogCut(){const k=moodSlot(),now=frogKeep(frogLevel(k));if(skyFixed)return now;const was=frogKeep(frogLevel(k-1));return Math.round(was+(now-was)*skyEase((srv()-skySlot(k))/FROG_RISE))}
/* 由 lake.js 的 lakeItems 畫：泡在水裡的部分不畫，水面上一圈水波 */
function frogDraw(g,r,img,X,Y,t){const h=frogCut();if(h>=76)return drawSnowy(g,img,X,Y);const y=Y+72-h,put=c=>g.drawImage(c,0,0,34,h,X,y,34,h),pool=mixHue(DEPTH[0],DEPTH_DAY[0],skyNow().day);r(X+1,Y+68,32,6,pool);r(X+4,Y+66,26,10,pool);put(img);snowed(g,()=>put(img.snow));
 const w=Math.round(13+Math.sin(t*1.6)*1.5);r(X+17-w-1,Y+71,w*2+2,2,'#a9d6e0');r(X+17-w+3,Y+73,w*2-6,1,'#6fa9b8')}

/* ── 拉魯島的白鷺鷥 ── 每段天氣換一次，2 到 5 隻，停在島的岸邊。[格 x, 格 y, 面向右邊] */
const EGRETS=[[66.3,36.9,0],[68.2,39.1,1],[74.2,35.6,0],[74.3,37.9,1],[66.9,38.4,0],[72.9,39.4,0]];
const egretsUp=(k=moodSlot())=>2+(chance(k,611)*4|0);
const egretsNow=()=>{const k=moodSlot();return EGRETS.map((q,i)=>[chance(k*7+i,97),q]).sort((a,b)=>a[0]-b[0]).slice(0,egretsUp()).map(q=>q[1])};
const egretArt=[0,1].map(peck=>{const[c,g]=mk(16,20),r=rect(g),W='#fff',D='#c9d6e2';r(6,14,1,6,INK);r(9,14,1,6,INK);r(2,8,11,7,INK);r(1,10,3,3,INK);r(3,9,9,5,W);r(2,11,5,2,D);r(4,13,6,1,D);
 if(peck){r(10,7,5,4,INK);r(11,8,3,2,W);r(13,10,2,5,INK);r(13,10,1,4,'#e8a53c')}else{r(9,1,4,9,INK);r(10,2,2,8,W);r(12,3,4,2,INK);r(12,3,3,1,'#e8a53c');r(11,2,1,1,INK)}return c});
function egretItems(g,cx,cy,t,list){if(cx>76*T||cx+VW<65*T||cy>41*T||cy+VH<33*T)return;egretsNow().forEach(([x,y,flip],i)=>{const X=Math.round(x*T-cx)-8,Y=Math.round(y*T-cy)-20;
 list.push({y:y*T,d(){const c=egretArt[REDUCED?0:+(Math.sin(t*.7+i*2.3)>.82)];if(flip)g.drawImage(c,X,Y);else{g.save();g.translate(X+16,Y);g.scale(-1,1);g.drawImage(c,0,0);g.restore()}}})})}

/* ── 流星 ── 每 METEOR_EVERY 毫秒抽一次，大多在湖中央，倒影劃過水面。回傳現在這一顆 {x, y 開始的點, q 走到哪裡 0–1} */
const METEOR_EVERY=9000,METEOR_LIFE=1300;
function meteorNow(ms=srv()){if(skyNow().star<.5)return null;const n=Math.floor(ms/METEOR_EVERY);if(chance(n,641)>.6)return null;const age=ms-n*METEOR_EVERY-chance(n,17)*(METEOR_EVERY-METEOR_LIFE);if(age<0||age>METEOR_LIFE)return null;
 const[a,b]=SIGHTS[3].at,mid=chance(n,23)<.75,x=mid?a+(chance(n,31)-.35)*13:50+chance(n,31)*48,y=mid?b+(chance(n,37)-.7)*12:10+chance(n,37)*48;return{x:x*T,y:y*T,q:age/METEOR_LIFE}}
const METEOR_WAY=[-74,40]; /* 從開始到結束往左下走幾點 */
const meteorHead=m=>({x:m.x+METEOR_WAY[0]*m.q,y:m.y+METEOR_WAY[1]*m.q});
function meteorDraw(g,r,cx,cy){const m=meteorNow();if(!m)return;const q=REDUCED?1:m.q,fade=Math.min(1,(1-m.q)*3,REDUCED?m.q*3:1);
 for(let i=0;i<26;i++){const k=q-i*.022;if(k<0)break;const X=m.x+METEOR_WAY[0]*k,Y=m.y+METEOR_WAY[1]*k;if(!lakeWet(X/T|0,Y/T|0))continue;g.globalAlpha=fade*(1-i/26);r(X-cx|0,Y-cy|0,i<3?3:2,i<3?2:1,i<5?'#ffffff':'#cfe0ff')}g.globalAlpha=1}

/* 魚：頭朝右，往上、平的、往下三張。一條一條直的往旁邊錯開，就是斜的 */
const fishArt=[-1,0,1].map(tilt=>{const[c,g]=mk(22,19),H=[4,3,2,1,2,3,4,4,4,4,4,4,3,3,2,1],draw=(e,f)=>H.forEach((h,i)=>{const y=9+Math.round((i-8)*tilt*.5);f(i+3,y,h+e,i)});
 draw(1,(x,y,h)=>{g.fillStyle=INK;g.fillRect(x-1,y-h,3,h*2)});draw(0,(x,y,h,i)=>{const p=(a,b,k)=>{g.fillStyle=k;g.fillRect(x,a,1,b)};p(y-h,h*2,i<4?'#6f8aa0':'#9fb8c8');if(i>3){p(y-h,Math.ceil(h*.6),'#5f7c92');p(y+1,h-1,'#eef6fa')}if(i===13)p(y-1,1,INK)});return c});
/* ── 跳起來的魚 ── 白天，每 16 格見方的湖面各自抽。回傳畫面裡正在跳的 [{x, y, q, way}] */
const FISH_EVERY=7000,FISH_LIFE=1000;
function fishNow(cx,cy,ms=srv()){const out=[];if(skyNow().dark>.5)return out;const n=Math.floor(ms/FISH_EVERY);
 for(let j=Math.max(0,cy/T/16|0);j<=(cy+VH)/T/16;j++)for(let i=Math.max(2,cx/T/16|0);i<=(cx+VW)/T/16;i++){const c=i*31+j*7;if(chance(n,c)>.45)continue;const age=ms-n*FISH_EVERY-chance(n,c+1)*(FISH_EVERY-FISH_LIFE);if(age<0||age>FISH_LIFE)continue;
  const x=(i+chance(n,c+2))*16|0,y=(j+chance(n,c+3))*16|0;if(lakeWet(x,y)&&lakeDeep[at(x,y)]>2)out.push({x:(x+.5)*T,y:(y+.5)*T,q:age/FISH_LIFE,way:chance(n,c+4)<.5?-1:1})}return out}
function fishDraw(g,r,cx,cy){for(const f of fishNow(cx,cy)){const q=REDUCED?.5:f.q,X=Math.round(f.x-cx+f.way*(q-.5)*26),up=Math.round(Math.sin(q*Math.PI)*17),Y=Math.round(f.y-cy)-up,tilt=q<.35?-1:q>.65?1:0;
  /* 下去和上來的水花，底下一小塊影子 */
  g.globalAlpha=.35;r(X-5,f.y-cy+1|0,10,2,'#0f2438');g.globalAlpha=1;for(const[k,at0]of[[0,0],[1,.8]]){const a=(q-at0)/.3;if(a<0||a>1)continue;const o=f.x-cx+f.way*(k?13:-13)|0,w=2+a*8|0;g.globalAlpha=1-a;r(o-w,f.y-cy|0,3,1,'#e6f4f8');r(o+w-2,f.y-cy|0,3,1,'#e6f4f8');r(o-1-a*5,f.y-cy-a*7|0,2,2,'#e6f4f8');r(o+1+a*5,f.y-cy-a*6|0,2,2,'#e6f4f8');g.globalAlpha=1}
  const c=fishArt[tilt+1];if(f.way>0)g.drawImage(c,X-11,Y-9);else{g.save();g.translate(X+11,Y-9);g.scale(-1,1);g.drawImage(c,0,0);g.restore()}}}

/* ── 金光和霧 ── 金光是夕陽的倒影，跟月亮一樣隨著看的人走 */
function goldDraw(g,r,cx,cy,t){const v=lakeGold();if(v<.03)return;const X=Math.round(VW*.3-(cx/(MW*T)-.4)*VW*.35),Y=Math.round(VH*.24);g.globalAlpha=.9*v;
 for(let i=0;i<24;i++){const h=Math.sqrt(Math.max(0,150-(i-12)**2)),dx=Math.round(Math.sin(t*1.5+i*.8)*(i>12?1.6:.6));if(i===15||i===19||i===22||!lakeWet((X+cx)/T|0,(Y+i+cy)/T|0))continue;r(X-Math.round(h)+dx,Y+i,Math.round(h)*2,1,i>15?'#ff9a5c':'#ffc277')}
 lakeGlint(r,X,Y+27,'#ffb26b',30,34,t,2,1);lakeGlint(r,X,Y+28,'#ffe0a6',24,14,t,5,1);g.globalAlpha=1}
const [fogC]=[(()=>{const[c,g]=mk(112,30),r=rect(g);for(let y=0;y<30;y++){const k=Math.sqrt(1-((y-15)/15.5)**2),w=Math.round(50*k+4*Math.sin(y*1.3)+2*Math.sin(y*2.9));if(w<4)continue;g.globalAlpha=.34*k;r(56-w,y,w*2,1,'#eef4fa');g.globalAlpha=.3*k;r(56-w*.72|0,y,w*1.44|0,1,'#eef4fa')}return c})()];
function fogDraw(g,cx,cy,t){const v=lakeFog();if(v<.03)return;const X=cx+VW/2,Y=cy+VH/2; /* 畫面中間薄一點，才看得清楚自己和船 */
 const W=64,H=30,i0=Math.floor((cx-90)/W),j0=Math.floor((cy-30)/H);
 for(let j=j0;j<=(cy+VH)/H+1;j++)for(let i=i0;i<=(cx+VW+90)/W;i++){const q=lakeDice(i,j,3),x=(i+q)*W+Math.sin(t*.09+q*50)*26,y=(j+lakeDice(i,j,4)*.6)*H+Math.sin(t*.13+q*20)*4,a=x/T|0,b=y/T|0;if(!lakeWet(a,b)||x<46*T&&b>18||lakeDeep[at(a,b)]<2)continue;
  g.globalAlpha=v*(.5+.4*lakeDice(i,j,6))*(.35+.65*skyEase(Math.hypot(x-X,(y-Y)*1.4)/90));g.drawImage(fogC,x-56-cx|0,y-15-cy|0)}g.globalAlpha=1}
