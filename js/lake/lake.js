'use strict';
/* ───────── 日月潭：湖的形狀、水面、碼頭、景點 ─────────
   湖在民宿的東邊（x 從 LODGE 開始）。水是 floor 的 6，碼頭是 10；碼頭、步道和對岸能走的地方由 core/places.js 先鋪好，這裡不會蓋掉。
   其他湖岸的地面都是 0，所以人走不過去；船能不能開過去看 boat.js 的 boatFits。
   岸線、深淺先畫在一塊一塊的畫布上，看到了才畫，之後重複用；會動的水波、倒影每一格重畫。
   每一塊有晚上和白天兩張（lakePlots、lakeDays），只差在水的顏色；積雪是另外一張（lakeSnows），疊在上面；天色在變的時候才兩張疊在一起。現在多亮看 core/sky.js 的 skyNow() */
const DECKS=DOCKS.map(d=>d.deck),PIER=DECKS[0],BRIDGE={x:35,y:23,w:2,h:7}; /* BRIDGE：民宿露台外面，過湖走到步道的木棧道 */
const FROG=[93,13]; /* 九隻青蛙站的那一格 */
const lakeDice=(x,y,n=0)=>chance(x*131+n*17+3,y*57+n); /* 每格固定的亂數 */
/* 湖的輪廓：一個大圓，邊緣有幾個小灣，再放上島和岸。範圍（107、75）不跟著地圖變大，水才會一直在原來的格子上 */
{const oval=(x,y,a,b,rx,ry)=>((x-a)/rx)**2+((y-b)/ry)**2<1;
 for(let y=1;y<75;y++)for(let x=LODGE;x<107;x++){if(floor[at(x,y)])continue;const u=(x-74.5)/31,v=(y-37)/34,a=Math.atan2(v,u),d=(Math.abs(u)**2.5+Math.abs(v)**2.5)**.4;
  let wet=d<.97+.05*Math.sin(a*3+1)+.045*Math.sin(a*5+2.4)+.025*Math.sin(a*9)||x<50&&y>21&&y<31;
  if(oval(x,y,70,36,4.2,2.7)||oval(x,y,79,3,4.5,9)||oval(x,y,49,57,6.5,4.2)||oval(x,y,63,73,12,6.6)||oval(x,y,107,50,9.6,10)||oval(x,y,102,8,8,5))wet=false;
  if(wet)floor[at(x,y)]=6}}
const onDeck=(x,y)=>DECKS.some(d=>x>=d.x&&x<d.x+d.w&&y>=d.y&&y<d.y+d.h);
carve(...FROG,...FROG,0);
const lakeWet=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&floor[at(x,y)]===6;
/* 這個位置（點）在水上，或湖的那一邊沒有路的地方：沒有船的人不該在這裡 */
const lakeSpot=(px,py)=>lakeWet(px/T|0,py/T|0)||px>=LODGE*T&&!walk(px/T|0,py/T|0);

/* ───────── 水和岸 ───────── */
/* 1 是岸、0 是水。碼頭底下算水；屋子的牆邊不畫成沙灘，所以也算水 */
const lakeBank=(x,y)=>{x=clamp(x,0,MW-1);y=clamp(y,0,MH-1);return lakeWet(x,y)||onDeck(x,y)||x===FROG[0]&&y===FROG[1]?0:x<LODGE?+(y>29||y<23&&x>39):1};
/* 每格離岸（from 1）或離水（from 0）幾格 */
function lakeFar(from,most){const d=new Uint8Array(MW*MH).fill(most),q=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(lakeBank(x,y)===from){d[at(x,y)]=0;q.push(at(x,y))}
 for(let n=0;n<q.length;n++){const i=q[n],x=i%MW,y=i/MW|0;if(d[i]+1<most)for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<MW&&Y<MH&&d[at(X,Y)]>d[i]+1){d[at(X,Y)]=d[i]+1;q.push(at(X,Y))}}}return d}
const lakeDeep=lakeFar(1,8),lakeInland=lakeFar(0,8);
const lakeSoft=(x,y)=>{let n=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)n+=lakeBank(x+a,y+b);return n/9}; /* 岸線磨圓 */
const lakeMine=(x,y)=>x>=LODGE||x===LODGE-1&&y<23||floor[at(x,y)]===6||floor[at(x,y)]===10||floor[at(x,y)]===14; /* 這格地面歸這裡畫 */
const DEPTH=['#34748c','#2b6482','#235473','#1d4766','#193d5b','#163551'],PLOT=128,lakePlots={},lakeSnows={};
const DEPTH_DAY=['#4ba3b4','#4096ae','#378aa6','#317f9f','#2c7698','#286d91'],lakeDays={};
/* 只重畫一格用的筆（伊達邵空地蓋房子時）；那一塊還沒畫過就沒有 */
function lakePen(x,y){const k=(x*T/PLOT|0)+'_'+(y*T/PLOT|0),all=[lakePlots[k],lakeDays[k]].filter(Boolean).map(c=>rect(c.getContext('2d')));return all.length?snowPen((...a)=>{for(const r of all)r(...a)},lakeSnows[k].getContext('2d')):null} /* 畫布的原點在 lakePlot 已經移好了，直接用地圖座標 */
const lakeSnow=(i,j)=>lakeSnows[i+'_'+j]??=(()=>{const[c,g]=mk(PLOT,PLOT);g.translate(-i*PLOT,-j*PLOT);return c})();
/* 岸邊那一圈雪融掉之後的樣子 */
const LAKE_SAND={'#b4c6d6':'#8f8a62','#e2ebf4':'#b7a57c'};
function lakePlot(i,j,day=false){return(day?lakeDays:lakePlots)[i+'_'+j]??=(()=>{const[c,g]=mk(PLOT,PLOT),r=snowPen(rect(g),lakeSnow(i,j).getContext('2d')),N=PLOT/T,deeps=day?DEPTH_DAY:DEPTH;g.translate(-i*PLOT,-j*PLOT);
 for(let y=j*N;y<Math.min(MH,(j+1)*N);y++)for(let x=i*N;x<Math.min(MW,(i+1)*N);x++){if(!lakeMine(x,y))continue;
  const land=lakeBank(x,y),X=x*T,Y=y*T,soft=[],deep=[],f=floor[at(x,y)],paved=land&&f>8;if(land)groundTile(r,landDice(x,y),f||(lakeInland[at(x,y)]>2?0:8),x,y);
  if(built[at(x,y)])landGround(x,y,r);if(paved)continue; /* 鋪好的路邊緣是直的，不磨圓 */
  for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){soft.push(lakeSoft(x+a,y+b));deep.push(lakeDeep[at(clamp(x+a,0,MW-1),clamp(y+b,0,MH-1))])}
  if(soft.every(v=>v===1))continue;
  const mix=(m,u,v)=>{const a=u<.5?0:1,b=v<.5?0:1,p=u+.5-a,q=v+.5-b,k=b*3+a;return(m[k]*(1-p)+m[k+1]*p)*(1-q)+(m[k+3]*(1-p)+m[k+4]*p)*q};
  for(let b=0;b<T;b++){let was=null,from=0;const flush=to=>{if(was){if(LAKE_SAND[was])r(X+from,Y+b,to-from,1,LAKE_SAND[was]);r(X+from,Y+b,to-from,1,was)}};
   for(let a=0;a<T;a++){const px=X+a,py=Y+b,u=(a+.5)/T,v=(b+.5)/T;let f=mix(soft,u,v);if(f>.15&&f<.85)f+=.045*(Math.sin(px*.23+py*.11)+Math.sin(py*.31-px*.07));
    let k;if(f>.72)k=null;else if(f>.66)k='#b4c6d6';else if(f>.57)k='#e2ebf4';else if(f>.52)k='#3a4654';else if(f>.485)k=day?'#cfeaf0':'#a9cbd8';else if(f>.4)k=day?'#6cbcc6':'#4b8ea0';
    else k=deeps[clamp(Math.floor(mix(deep,u,v)*.85-.5+.35*Math.sin(px*.06+Math.sin(py*.05)*2)+((px+py)&1)*.22),0,5)];
    if(land===0&&k===null)k='#e2ebf4';if(k!==was){flush(a);was=k;from=a}}flush(T)}}
 return c})()}
/* 光在水面的倒影：一條一條往下、左右晃。c 顏色，n 幾條，w 最寬，lit 多亮（沒寫就是燈，白天不亮） */
function lakeGlint(r,x,y,c,n,w,t,s=0,lit=skyLamp()){n=Math.round(n*lit);for(let i=0;i<n;i++){const X=Math.round(x+Math.sin(t*1.7+i*1.9+s)*(1+i*.35)),Y=Math.round(y+i*3),q=Math.max(1,Math.round((w-i*w/n*.6)*(.65+.35*Math.sin(t*2.3+i*2.4+s))));if(lakeWet((X+VX)/T|0,(Y+VY)/T|0))r(X-(q>>1),Y,q,1,c)}}
/* 燈：[點x, 點y, 顏色, 種類, 倒影離燈多遠]。post 是立在岸邊的燈，bulb 是掛著的小燈泡 */
const LAMP_C='#ffd98a',LAMPS=[];
for(let x=30;x<40;x++)if(x!==35)LAMPS.push([x*T+(x>35?12:4),BRIDGE.y*T-9,['#ffd98a','#ff9d7a','#ffe9b0','#9fe0c0'][x%4],'bulb',14]);
for(const y of[5,11,17])LAMPS.push([42*T+11,y*T,LAMP_C,'post',0]);
for(const[x,y]of[[559,400],[593,448],[881,594],[881,628],[991,1000],[1025,1000],[1535,879],[1535,913],[1119,666],[1153,666]])LAMPS.push([x,y,LAMP_C,'deck',7]);

function lakeUnder(g,r,cx,cy,t){VX=cx;VY=cy;const x0=Math.max(0,Math.floor(cx/T)),y0=Math.max(0,Math.floor(cy/T)),x1=Math.min(MW-1,Math.floor((cx+VW)/T)),y1=Math.min(MH-1,Math.floor((cy+VH)/T));
 if(x1<28)return;const sky=skyNow();
 for(let j=Math.floor(y0*T/PLOT);j<=Math.floor(y1*T/PLOT);j++)for(let i=Math.floor(Math.max(28,x0)*T/PLOT);i<=Math.floor(x1*T/PLOT);i++){const X=i*PLOT-cx,Y=j*PLOT-cy;if(sky.day<1)g.drawImage(lakePlot(i,j),X,Y);if(sky.day>0){g.globalAlpha=sky.day;g.drawImage(lakePlot(i,j,true),X,Y);g.globalAlpha=1}snowed(g,()=>g.drawImage(lakeSnow(i,j),X,Y))}
 /* 水波、星星的倒影；晴朗的白天是一閃一閃的陽光 */
 const gold=lakeGold(sky),wave=[mixHue('#2f5b80','#3e8fb0',sky.day),mixHue(mixHue('#3f7096','#6db9cd',sky.day),'#f0a868',gold*.75),mixHue(mixHue('#6fa9b8','#a8dde4',sky.day),'#ffd08a',gold)];
 for(let y=y0;y<=y1;y++)for(let x=Math.max(28,x0);x<=x1;x++){if(floor[at(x,y)]!==6)continue;const q=lakeDice(x,y),deep=lakeDeep[at(x,y)],X=x*T-cx,Y=y*T-cy;
  if(q<.5&&deep>1){const s=Math.sin(t*1.1+q*40),w=Math.round(5+q*8+s*2);r(X+q*18+Math.sin(t*.5+q*9)*3|0,Y+(q*97%13|0),w,1,wave[+(s>.2)])}
  else if(deep<2&&q<.8){const s=Math.sin(t*1.4+x*.9+y*1.3);if(s>0)r(X+3+s*4|0,Y+5+(q*7|0),6,1,wave[2])}
  const near=Math.hypot(x-SIGHTS[3].at[0],y-SIGHTS[3].at[1])<7,k=near?.62:.13+.12*sky.clear*sky.dark,s=lakeDice(x,y,5);
  if(sky.sun>.05&&deep>1&&s<.3){const b=REDUCED?.5:Math.sin(t*(1.6+s*4)+s*90);if(b>.15){g.globalAlpha=sky.sun*b;const a=X+(s*173%12|0),c=Y+(s*311%14|0);r(a,c,3,1,'#fffdf0');if(b>.75)r(a+1,c-1,1,3,'#fffdf0');g.globalAlpha=1}}
  if(sky.star>.05&&deep>2&&s<k){const b=.5+.5*Math.sin(t*(1.3+s*3)+s*60);g.globalAlpha=(REDUCED?.8:.25+b*.75)*Math.min(1,sky.star*1.67);const a=X+(s*173%14|0),c=Y+(s*311%14|0);r(a,c,1,1,'#eaf2ff');if(near&&s<.2){r(a-1,c,3,1,'#cfe0ff');r(a,c-1,1,3,'#cfe0ff')}g.globalAlpha=1}}
 /* 月亮的倒影跟著看的人走；雲多的晚上沒有月亮 */
 if(sky.moon>.03){const X=Math.round(VW*.72-(cx/(MW*T)-.4)*VW*.35),Y=Math.round(VH*.24);g.globalAlpha=sky.moon;for(let i=0;i<22;i++){const h=Math.sqrt(Math.max(0,121-(i-10.5)**2)),gap=i===13||i===17||i===20,dx=Math.round(Math.sin(t*1.5+i*.8)*(i>11?1.4:.6));if(!gap&&lakeWet((X+cx)/T|0,(Y+i+cy)/T|0))r(X-Math.round(h)+dx,Y+i,Math.round(h)*2,1,i>14?'#e9dfae':'#f8f2d6')}
  for(const[a,b,w]of[[-5,5,4],[2,8,3],[-2,11,5]])if(lakeWet((X+cx)/T|0,(Y+b+cy)/T|0))r(X+a,Y+b,w,2,'#e0d7ae');
  g.globalAlpha=.75*sky.moon;lakeGlint(r,X,Y+25,'#e9dfae',13,20,t,0,1);g.globalAlpha=1}
 goldDraw(g,r,cx,cy,t);meteorDraw(g,r,cx,cy);fishDraw(g,r,cx,cy); /* 會變的湖：lake/mood.js */
 for(const[x,y,c,kind,off]of LAMPS)if(kind!=='bulb'||off){const X=x-cx,Y=y-cy;if(X>-20&&X<VW+20&&Y>-50&&Y<VH+10)lakeGlint(r,X,Y+(kind==='post'?6:off),c,kind==='bulb'?6:9,kind==='bulb'?6:9,t,x)}
 boatWakes(g,r,cx,cy,t);
 const rail=c=>g.drawImage(c,28*T,22*T,12*T,T,28*T-cx,22*T-cy,12*T,T);rail(bgC);snowed(g,()=>rail(bgC.snow)); /* 露台欄杆蓋在水上 */
 for(const d of[...DECKS,BRIDGE])lakeDeck(g,r,d,cx,cy)}
/* 木棧碼頭：底下有影子，兩邊有木樁和積雪 */
function lakeDeck(g,r,d,cx,cy){const home=d===BRIDGE,x=d.x*T-cx,y=d.y*T-cy-(home?10:0),w=d.w*T,h=d.h*T+(home?10:0);if(x>VW+20||y>VH+20||x+w<-20||y+h<-20)return;const wide=d.w>d.h;
 r(x-1,y+h,w+2,5,'#0f2438');r(x-1,y,w+2,h+1,INK);
 if(wide)for(let i=0;i<w;i+=4)r(x+i,y,3,h,i%12?'#9a7750':'#8a6a47');else for(let i=0;i<h;i+=4)r(x,y+i,w,3,i%12?'#9a7750':'#8a6a47');
 r(x,y,wide?w:1,wide?1:h,'#c9a87a');
 snowed(g,()=>{if(wide)for(let i=6;i<w;i+=22){r(x+i,y+1,7,2,'#e8f0fb');r(x+i+9,y+h-3,5,2,'#d5e2ee')}else for(let i=home?14:6;i<h;i+=17){r(x+1,y+i,5,2,'#e8f0fb');r(x+w-6,y+i+7,5,2,'#d5e2ee')}});
 const post=(a,b)=>{r(a-1,b-9,5,14,INK);r(a,b-8,3,12,'#7a5638');r(a,b-8,1,12,'#a97e54');snowed(g,()=>r(a-1,b-10,5,2,'#f2f7fc'))};
 if(wide)for(let i=0;i<=w;i+=32){post(x+i-1,y+1);post(x+i-1,y+h+2)}else for(let i=home?9:0;i<=h;i+=home?25:27){post(x-3,y+i+2);post(x+w,y+i+2)}}

/* ───────── 立起來的東西 ───────── 每張圖的底部中間對準 at */
const lakeArt=(w,h,f)=>{const[c,g]=mk(w,h);f(snowArt(c,g));return c}; /* 用到 SNOW 的顏色就會畫在積雪那一層 */
const LAKE_ART=[
 /* 水蛙頭：九隻青蛙疊羅漢 */
 {at:[FROG[0]*T+8,FROG[1]*T+16],frogs:true,img:lakeArt(34,76,r=>{
  r(3,70,28,5,'#0f2438');r(1,67,32,5,INK);r(2,67,30,4,'#7f8b96');r(4,67,26,1,'#b6c2cc');
  for(let i=0;i<9;i++){const w=[26,24,22,20,18,17,15,14,12][i],x=17-(w>>1),h=9-(i>3?1:0)-(i>6?1:0),y=[59,52,45,38,32,26,20,14,8][i],a=i%2?'#6f9c5a':'#5b8a50',b=i%2?'#93bd78':'#7dab68';
   r(x-1,y+1,w+2,h-1,INK);r(x+1,y,w-2,h,INK);r(x,y+2,w,h-3,a);r(x+2,y+1,w-4,2,b);
   for(const e of[x+1,x+w-5]){r(e-1,y-3,6,5,INK);r(e,y-2,4,3,b);r(e+1,y-1,2,1,INK)}r(x+4,y+h-4,w-8,1,'#2f4a30');r(x-2,y+h-3,3,3,INK);r(x+w-1,y+h-3,3,3,INK)}
  r(12,3,10,2,'#f2f7fc');r(2,58,3,2,'#f2f7fc');r(28,51,3,2,'#f2f7fc')})},
 /* 玄光寺：兩層屋頂，在石階上面 */
 {at:[70*T,77*T],img:lakeArt(110,74,r=>{
  const roof=(x,y,w,h)=>{for(let i=0;i<h;i++){const e=Math.round((h-i)*1.6);r(x+e-1,y+i,w-e*2+2,1,INK);r(x+e,y+i,w-e*2,1,i%3?'#c26a3c':'#a85530')}r(x-3,y+h-2,w+6,3,INK);r(x-2,y+h-2,w+4,2,'#dd8a50');r(x-4,y+h-5,4,3,INK);r(x+w,y+h-5,4,3,INK);r(x+Math.round(h*1.6),y-1,w-Math.round(h*3.2),2,'#f2f7fc');r(x+6,y+h-4,14,2,'#f2f7fc');r(x+w-24,y+h-4,12,2,'#f2f7fc')};
  r(8,36,94,37,INK);r(9,37,92,35,'#a8443a');r(9,37,92,3,'#8a352d');roof(4,18,102,20);r(30,12,50,10,INK);r(31,12,48,9,'#a8443a');roof(26,0,58,13);
  for(const x of[14,30,76,92]){r(x-1,39,6,33,INK);r(x,39,4,32,'#d9604c');r(x,39,1,32,'#f08a70')}
  r(42,46,26,27,INK);r(43,47,24,25,'#5a2620');r(54,47,2,25,INK);for(const x of[46,60])for(const y of[52,58,64])r(x,y,3,2,'#f0c96d');
  r(40,40,30,6,INK);r(41,41,28,4,'#24406a');for(const x of[45,53,61]){r(x,42,4,2,'#f0c96d')}
  for(const x of[24,84]){r(x-1,41,8,10,INK);r(x,42,6,8,'#ffcf7a');r(x,45,6,1,'#e8804f');r(x+2,51,2,3,'#d9434f')}
  r(6,71,98,3,'#5d6875');r(6,71,98,1,'#dbe6f0')})},
 /* 茶葉蛋攤：棚子、大鍋和阿嬤 */
 {at:[59*T+2,67*T+9],stall:true,img:lakeArt(46,44,r=>{
  r(3,10,3,33,INK);r(40,10,3,33,INK);r(4,11,1,31,'#a9764a');r(41,11,1,31,'#a9764a');
  r(17,16,12,16,INK);r(18,17,10,8,'#f0c8a0');r(17,14,12,5,INK);r(18,14,10,4,'#c9ced6');r(21,12,4,3,'#c9ced6');r(20,20,2,2,INK);r(25,20,2,2,INK);r(22,23,3,1,'#b3323e');r(17,25,12,8,'#7a5a9a');r(19,27,8,6,'#efe6d0');
  r(4,29,38,14,INK);r(5,30,36,3,'#c98a4a');r(5,33,36,9,'#8a5d39');r(8,34,22,7,INK);r(9,35,20,5,'#fbf0d2');for(const x of[11,17,23]){r(x,36,4,3,'#7a4a2a');r(x+1,36,1,1,'#c98a4a')}
  r(29,22,13,10,INK);r(30,24,11,7,'#5d6875');r(30,24,11,2,'#4a2a1a');r(32,23,3,2,'#8a5430');r(37,23,3,2,'#8a5430');
  for(let i=0;i<8;i++){r(i*5+2,2,6,11,INK);r(i*5+3,3,4,8,i%2?'#f4efe2':'#d9434f');r(i*5+3,10,4,2,i%2?'#d8cdb6':'#a8323c')}r(2,1,42,3,INK);r(3,1,40,2,'#f2f7fc')})},
 /* 伊達邵：岸邊兩間、小街上五間亮著燈的小店 */
 ...[[1613,752,'#c9573f','#f6d9a0'],[1606,808,'#3f7d8c','#ffe9b8'],[1690,864,'#8a5fa0','#ffdca0'],[1802,864,'#4f8a5a','#ffe2a0'],[1862,862,'#c9573f','#ffe9b8'],[1922,864,'#3f6fa8','#f6d9a0'],[1982,862,'#b8763a','#ffdca0']].map(([x,y,c,lit])=>({at:[x,y],img:lakeArt(48,46,r=>{
  r(3,14,42,31,INK);r(4,15,40,29,'#c9a87a');r(4,15,40,4,'#a5845a');for(let i=0;i<14;i++){const e=14-i;r(e-1,i+2,48-e*2+2,1,INK);r(e,i+2,48-e*2,1,i%4?c:mixHue(c,INK,.25))}r(13,1,22,3,'#f2f7fc');r(4,13,12,3,'#f2f7fc');r(31,13,9,3,'#f2f7fc');
  r(7,24,21,16,INK);r(8,25,19,14,lit);r(17,25,1,14,INK);r(8,31,19,1,INK);r(10,33,4,6,c);r(20,34,5,5,'#d9566b');r(31,25,11,20,INK);r(32,26,9,18,'#6b452e');r(33,28,7,6,lit);for(let i=0;i<7;i++)r(6+i*5,20,5,4,i%2?'#f4efe2':c);r(5,19,38,1,INK)})})),
 /* 拉魯島：島邊一圈矮樁 */
 {at:[73*T+6,39*T+6],img:lakeArt(20,18,r=>{r(9,8,3,10,INK);r(10,9,1,8,'#a9764a');r(1,1,18,9,INK);r(2,2,16,7,'#a9764a');r(2,2,16,1,'#d8ae7f');r(5,4,3,3,'#fbf0d2');r(10,4,5,1,'#fbf0d2');r(10,6,4,1,'#fbf0d2');r(1,0,18,2,'#f2f7fc')})}
];
/* 樹：湖岸兩三格寬的一排，再往裡面稀疏一點；路和空地外面也圍一圈。樹比人高，種在路的南邊會蓋住路，所以留兩格 */
const nearPave=(x,y,n)=>{for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++)if(walk(x+a,y+b)&&x+a>40&&floor[at(x+a,y+b)]!==10)return true;return false};
const LAKE_TREES=[];for(let y=2;y<MH;y++)for(let x=LODGE;x<MW;x++){const d=lakeInland[at(x,y)],q=lakeDice(x,y,9);if(floor[at(x,y)]||[1,2].some(n=>walk(x,y-n))||walk(x-1,y-1)||walk(x+1,y-1))continue;const wood=x>55&&nearPave(x,y,5)&&q<.42;if(lakeBank(x,y)&&!onDeck(x,y)&&!(x>55&&x<77&&y>63&&y<77)&&!(x>96&&x<130&&y>40&&y<54)&&Math.hypot(x-FROG[0],y-FROG[1]-1)>3.6&&(Math.hypot(x-70,y-36)<5?q<.6&&y<36:wood||d>0&&d<8&&q<(d<4?.3:.16)&&(x>43||y<3)))LAKE_TREES.push([x,y])}
function lakeItems(g,r,cx,cy,t){const list=boatItems(g,r,cx,cy,t);if(cx+VW<41*T)return list;egretItems(g,cx,cy,t,list);
 for(const[x,y]of LAKE_TREES){const X=x*T-7-cx,Y=(y+1)*T-44-cy;if(X<-30||Y<-44||X>VW||Y>VH)continue;list.push({y:(y+.8)*T,d(){g.globalAlpha=.3;r(X+6,Y+41,18,3,'#000');g.globalAlpha=1;drawSnowy(g,treeC,X,Y)}})}
 for(const a of LAKE_ART){const X=a.at[0]-(a.img.width>>1)-cx,Y=a.at[1]-a.img.height-cy;if(X<-a.img.width||Y<-a.img.height||X>VW||Y>VH)continue;list.push({y:a.at[1],d(){if(a.frogs)return frogDraw(g,r,a.img,X,Y,t);drawSnowy(g,a.img,X,Y);if(a.stall)for(let i=0;i<4;i++){const q=REDUCED?i/4:(t*.5+i/4)%1;g.globalAlpha=.7*(1-q);r(X+34+Math.sin(q*6+i)*3|0,Y+20-q*20|0,3,3,'#eef4fa');g.globalAlpha=1}}})}
 return list}
/* 燈和光暈，畫在最上面。所有的光暈都從 lakeGlow 畫，白天會自己收掉；燈泡的顏色用 lampHue */
const glowC=(()=>{const[c,g]=mk(64,64),q=g.createRadialGradient(32,32,1,32,32,32);q.addColorStop(0,'rgba(255,218,130,.42)');q.addColorStop(.35,'rgba(255,205,110,.17)');q.addColorStop(1,'rgba(255,200,100,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return c})();
const lakeGlow=(g,x,y,z=64)=>{const lit=skyLamp(),was=g.globalAlpha;if(lit<.03)return;g.globalAlpha=was*lit;g.drawImage(glowC,Math.round(x-z/2),Math.round(y-z/2),z,z);g.globalAlpha=was};
const lampHues={},lampHue=c=>{const n=Math.round(skyLamp()*8);return n===8?c:lampHues[c+n]??=mixHue('#cdd6dc',c,n/8)};
function lakeSky(g,r,cx,cy,t){if(cx+VW<28*T)return;
 for(const[x,y,c,kind]of LAMPS){const X=x-cx,Y=y-cy;if(X<-40||Y<-40||X>VW+40||Y>VH+60)continue;
  if(kind==='bulb'){r(X-1,Y-1,3,4,INK);r(X,Y,1,2,lampHue(c));r(X-1,Y,3,1,lampHue(c));lakeGlow(g,X,Y,22)}
  else{if(kind==='post'){r(X-1,Y-17,4,24,INK);r(X,Y-16,2,22,'#5d6875')}else r(X,Y-15,1,6,INK);r(X-3,Y-23,8,9,INK);r(X-2,Y-22,6,7,lampHue(c));r(X-1,Y-21,4,3,lampHue('#fff3cf'));snowed(g,()=>r(X-3,Y-24,8,2,'#f2f7fc'));lakeGlow(g,X+1,Y-18)}}
 for(const[x,y,z]of[[1602,741,70],[1595,797,70],[1679,853,70],[1791,853,70],[1851,851,70],[1911,853,70],[1971,851,70],[1120,1210,110],[957,1062,70]])if(x-cx>-60&&y-cy>-60&&x-cx<VW+60&&y-cy<VH+60)lakeGlow(g,x-cx,y-cy,z);
 boatLights(g,cx,cy);fogDraw(g,cx,cy,t);errandMarks(g,r,cx,cy,t)}

/* ───────── 路標 ───────── 畫面只看得到附近，所以在邊緣指出碼頭和最近的兩個景點。右上角讓給小地圖 */
const wayTags={};
function lakeWay(cx,cy){const b=S&&S.b&&playing&&!open()?BOATS[S.b.n]:null,want=[];$('lakeWay').hidden=!b;if(!b)return;
 const seen=sightsSeen(),far=s=>Math.hypot(s.at[0]*T-b.x,s.at[1]*T-b.y),near=[...SIGHTS].sort((p,q)=>!!seen[p.id]-!!seen[q.id]||far(p)-far(q)).slice(0,2);
 want.push({id:'home',n:PLACES.pier.n,x:(PIER.x+PIER.w/2)*T,y:(PIER.y+PIER.h/2)*T},...SIGHTS.filter(s=>near.includes(s)||far(s)<14*T).map(s=>({id:s.id,n:s.n,x:s.at[0]*T,y:s.at[1]*T-(s.id==='frogs'?90:s.id==='temple'?-14:40)})));
 const low=innerHeight<480,box=sightHide?$('sight').getBoundingClientRect():null,L=54,R=innerWidth-54,U=low?112:136,D=innerHeight-(touch?low?90:236:64),mx=clamp((b.x-cx)*scale,L,R),my=clamp((b.y-cy)*scale,U,D),done=[];
 for(const id in wayTags)if(!want.some(w=>w.id===id))wayTags[id].hidden=true;
 for(const w of want){let e=wayTags[w.id];if(!e){e=wayTags[w.id]=el('span',{},el('i'),el('b',{textContent:w.n}));$('lakeWay').append(e)}
  let x=(w.x-cx)*scale,y=(w.y-cy)*scale;const inside=x>L&&x<R&&y>U&&y<D;
  if(!inside){const dx=x-mx,dy=y-my,k=Math.min(dx>0?(R-mx)/dx:dx<0?(L-mx)/dx:9,dy>0?(D-my)/dy:dy<0?(U-my)/dy:9,1);e.firstElementChild.style.transform=`rotate(${Math.round(Math.atan2(dy,dx)*57.3)}deg)`;x=mx+dx*k;y=my+dy*k}
  if(low&&!inside&&y<my&&Math.abs(x-mx)<110)x=mx+(x<mx?-110:110); /* 橫的手機：讓開船和頭上的名字 */
  if(x>innerWidth-190&&y<miniFoot()+14)y=miniFoot()+14;
  for(const q of done)if(Math.abs(q[0]-x)<100&&Math.abs(q[1]-y)<28)y=q[1]+(y<q[1]&&q[1]-30>U?-30:30);
  done.push([x,y]);e.hidden=w.id===sightNow||!!box&&x+50>box.left&&x-50<box.right&&y+12>box.top&&y-12<box.bottom;e.classList.toggle('here',inside);e.classList.toggle('new',w.id!=='home'&&!seen[w.id]);e.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`}}

/* ───────── 景點 ───────── 看過哪些只存在這支裝置，每個人分開記 */
const sightsSeen=()=>obj(obj(store.get().sights)[me]);
let sightNow='',sightHide=0;const sightTimes={},sightAt={}; /* sightAt：什麼時候介紹過，剛介紹完就不再跳地名（core/places.js） */
function sightTick(b){if(sightHide&&clock>sightHide){sightHide=0;$('sight').hidden=true}
 if(!b){sightNow='';return}const away=s=>Math.hypot(b.x-s.at[0]*T,b.y-s.at[1]*T)/T;
 const now=SIGHTS.find(s=>s.id===sightNow);if(now&&away(now)>now.far+3)sightNow='';
 const s=SIGHTS.find(s=>away(s)<s.far);if(!s||s.id===sightNow||open()||clock<partyCard)return;sightNow=s.id;sightAt[s.id]=clock;
 const seen=sightsSeen(),first=!seen[s.id],n=sightTimes[s.id]=(sightTimes[s.id]||0)+1;
 if(first){seen[s.id]=srv();store.set({sights:{...store.get().sights,[me]:seen}})}
 $('sightName').textContent=s.n;$('sightText').textContent=s.id==='frogs'&&frogsUp()<9?FROGS_LOW[first?0:1]:first?s.first:s.again[n%s.again.length];$('sightNew').textContent=first?spotNote(s.id)||'下船走走，就能蓋章':'';
 $('sight').className=s.at[1]*T<b.y-24?'low':'';$('sight').hidden=false;sightHide=clock+(first?7:4.5)}
