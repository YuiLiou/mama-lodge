'use strict';
/* ───────── 日夜和天氣 ─────────
   全部由伺服器時間算出來（skyAt），每支手機一樣，不傳任何東西，也不影響打怪、賺錢、走路和開船。
   一天是真實的 24 分鐘。台灣時間的每個雙數整點都剛好是半夜，所以跨年那段固定的夜晚前後自然接得上。
   別的功能只要用 skyNow()；開發時網址加 ?sky=night,rain（或在主控台 skyFix('day,clear')）可以固定，只在本機有效。
   畫面分成五步，由 render.js 呼叫：skyGround 天空和窗戶（人的下面）→ skyLight 整片光線 → 燈的光暈（lakeGlow）→ skyFall 雨和雪 */
const SKY_MIN=6e4,SKY_DAY=24*SKY_MIN,SKY_SLOT=8*SKY_MIN,SKY_FADE=1e4; /* 一天多長、每段天氣平均多長（前後各差 1 分鐘，所以是 6 到 10）、換天氣幾毫秒淡入淡出 */
const SKY_AT={day:6,dusk:13,night:18,dawn:23}; /* 每個時段正中間是第幾分鐘 */
/* 跨年：台灣時間 2026-12-31 22:00 到 2027-01-01 02:00 停在半夜，下小雪 */
const SKY_PARTY=[Date.UTC(2026,11,31,14),Date.UTC(2026,11,31,18)];
const SKY_WORD={phase:{day:'白天',dusk:'傍晚',night:'晚上',dawn:'清晨'},weather:{snow:'下雪',rain:'下雨',clear:'晴天',cloudy:'陰天'}};
const skyEase=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};

/* ── 天氣 ── 第 k 段從 skySlot(k) 開始。每 16 段一組，組頭先抽好，後面一段一段接，所以不用從頭算，也不會連續兩段一樣。
   SKY_ODDS 是抽籤的份量：因為不能和前一段一樣，常見的要抽得更重一點，結果才會是雪 30、雨 20、晴 30、陰 20 */
const SKY_KINDS=['snow','rain','clear','cloudy'],SKY_SHARE=[.3,.2,.3,.2],SKY_ODDS=[.323,.177,.323,.177],skyBlocks=new Map();
const skySlot=k=>k*SKY_SLOT+(chance(k,771)-.5)*2*SKY_MIN;
function skyDraw(odds,v,...not){const w=odds.map((p,i)=>not.includes(SKY_KINDS[i])?0:p);v*=w.reduce((a,b)=>a+b);for(let i=0;i<4;i++)if(w[i]&&(v-=w[i])<0)return SKY_KINDS[i];return SKY_KINDS[w.findLastIndex(p=>p>0)]}
function skyBlock(b){let a=skyBlocks.get(b);if(a)return a;const head=n=>skyDraw(SKY_SHARE,chance(n,912));a=[head(b)];for(let i=1;i<16;i++)a.push(skyDraw(SKY_ODDS,chance(b*16+i,345),a[i-1],...(i===15?[head(b+1)]:[])));if(skyBlocks.size>9)skyBlocks.clear();skyBlocks.set(b,a);return a}
const skyFete=()=>srv()>=SKY_PARTY[0]&&srv()<SKY_PARTY[1]; /* 現在是不是跨年那四小時 */
const skyParty=k=>skySlot(k)<SKY_PARTY[1]&&skySlot(k+1)>SKY_PARTY[0];
const skyKind=k=>skyParty(k)?'snow':skyBlock(Math.floor(k/16))[(k%16+16)%16];
/* 第 k 段天氣過完，地上有沒有雪：下雪有，下雨和晴天沒有，陰天跟前一段一樣（不會連續兩段陰天） */
const SKY_PILE=6e4,SKY_MELT=2e4; /* 幾毫秒積滿、融光 */
const skyWhite=k=>{const w=skyKind(k);return+(w==='snow'||w==='cloudy'&&skyKind(k-1)==='snow')};
function skySlotAt(ms){let k=Math.floor(ms/SKY_SLOT);if(ms<skySlot(k))k--;else if(ms>=skySlot(k+1))k++;return k}

/* ── 光線 ── 用 overlay 疊在畫好的畫面上：0.5 是原本的樣子，大於變亮、小於變暗，白的雪和黑的外框都留得住。
   原本的圖就是夜晚，所以夜晚只加一點點藍。[第幾分鐘, 紅, 綠, 藍] */
const SKY_LIGHT=[[0,.70,.69,.62],[10.8,.70,.69,.62],[12.2,.76,.62,.46],[13.1,.62,.515,.50],[14.2,.42,.47,.585],[21.6,.42,.47,.585],[22.6,.55,.50,.60],[23.3,.70,.59,.56],[24,.70,.69,.62]];
/* 天空的顏色：上面看得到的一小條和窗戶外面 */
const SKY_AIR=[[0,'#8ccbee'],[10.8,'#8ccbee'],[12.2,'#f2b56b'],[13.1,'#a8628a'],[14.2,'#16294a'],[21.6,'#16294a'],[22.6,'#6d5f94'],[23.3,'#f0b3a0'],[24,'#8ccbee']];
function skyMix(list,u,mix){const i=list.findIndex(q=>q[0]>u),a=list[i-1],b=list[i];return mix(a,b,skyEase((u-a[0])/(b[0]-a[0])))}

/* 某個伺服器時間的天空。fix 是固定的 [時段, 天氣]，沒有就照時間 */
let skyFixed=null,skyStage=null; /* skyStage：故事模式只在自己的畫面固定成晚上（social/last-hour.js） */
function skyAt(ms,fix=null){const party=ms>=SKY_PARTY[0]&&ms<SKY_PARTY[1],k=skySlotAt(ms),age=ms-skySlot(k);
 const u=fix&&fix[0]?SKY_AT[fix[0]]:party?SKY_AT.night:((ms+SKY_AT.night*SKY_MIN-SKY_PARTY[0])%SKY_DAY+SKY_DAY)%SKY_DAY/SKY_MIN;
 const phase=u<12?'day':u<14?'dusk':u<22?'night':'dawn',dark=u<12?0:u<14?skyEase((u-12)/2):u<22?1:1-skyEase((u-22)/2);
 const weather=fix&&fix[1]||skyKind(k),was=fix&&fix[1]?weather:skyKind(k-1),q=skyEase(age/SKY_FADE),much=n=>skyParty(n)?.6:1;
 const level=w=>(weather===w?q:0)+(was===w?1-q:0),snow=fix&&fix[1]?+(weather==='snow'):(weather==='snow'?q*much(k):0)+(was==='snow'?(1-q)*much(k-1):0);
 const rain=level('rain'),clear=level('clear'),grey=rain+level('cloudy'),day=1-dark;
 const wet=fix&&fix[1]?rain:weather==='rain'?clamp(age/4e4,0,1):was==='rain'?1-skyEase(age/9e4):0;
 const old=skyWhite(k-1),now=skyWhite(k),cover=fix&&fix[1]?+(weather==='snow'):old+(now-old)*skyEase(age/(now?SKY_PILE:SKY_MELT)); /* 地上的積雪 */
 /* 陰天和雨天：顏色往灰的靠，也暗一點；下雪的白天也沒有那麼亮 */
 const c=skyMix(SKY_LIGHT,u,(a,b,v)=>[1,2,3].map(i=>a[i]+(b[i]-a[i])*v)),mean=(c[0]+c[1]+c[2])/3,g=grey*.8+(1-grey)*(1-clear)*day*.4,low=1-grey*(.09*day+.02)-rain*.04;
 const light=c.map((v,i)=>(v+(mean*[1,.965,1.05][i]-v)*g)*low);
 const air=mixHue(skyMix(SKY_AIR,u,(a,b,v)=>mixHue(a[1],b[1],v)),mixHue('#8fa0b2','#1b2536',dark),Math.min(1,grey*.85+(1-grey)*(1-clear)*day*.45));
 return{phase,dark,weather,wet,cover,snow,rain,clear,grey,day,light,air,
  lamp:skyEase((dark-.12)/.5),      /* 燈有多亮：天色一暗就開，清晨才關 */
  sun:day*clear,                    /* 陽光：水面的反光、照進窗戶的光 */
  star:dark*(1-grey)*(.6+.4*clear), /* 星星：下雪的晚上維持原本的樣子，晴天的晚上再多一點 */
  moon:skyEase(dark*2-1)*(1-grey),part:u}}
/* 現在的天空，給每個功能用。同一格畫面只算一次 */
let skyMemo=null,skyMemoAt=-1;
function skyNow(){const n=Math.floor(srv()/50);if(n!==skyMemoAt||!skyMemo){skyMemoAt=n;skyMemo=skyAt(n*50,skyStage||skyFixed)}return skyMemo}
const skyLamp=()=>skyNow().lamp;
/* 積雪：snowed 用現在的積雪量畫 f 裡的東西，沒有雪就不畫；drawSnowy 畫一張圖和它的積雪層（c.snow） */
function snowed(g,f){const v=skyNow().cover;if(v<=0)return;const was=g.globalAlpha;g.globalAlpha=was*v;f();g.globalAlpha=was}
function drawSnowy(g,c,x,y){g.drawImage(c,x,y);if(c.snow)snowed(g,()=>g.drawImage(c.snow,x,y))}
/* 固定時段或天氣（只在本機）：'night,rain'、'day'、'clear'，空白就恢復 */
function skyFix(text=''){if(!LOCAL)return null;const a=String(text).split(/[,.]/),p=a.find(q=>q in SKY_WORD.phase),w=a.find(q=>q in SKY_WORD.weather);skyFixed=p||w?[p,w]:null;skyMemo=null;return skyFixed}
skyFix(/[?&]sky=([\w,.]+)/.exec(location.search)?.[1]);

/* ───────── 哪裡是戶外 ───────── 民宿屋裡（露台不算）和玩家蓋的屋內不下雨雪，也不跟著外面變亮變暗 */
const skyDeck=(x,y)=>look[at(x,y)]===6||floor[at(x,y)]===6||floor[at(x,y)]===10||x===LODGE-2&&y>18;
const skyOpen=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&(x>=LODGE-1||y>=YARD?!LAND_ROOF[built[at(x,y)]]&&!landShell[at(x,y)]:skyDeck(x,y));
/* 這一格看得到雨雪。玩家的牆比較高，圖會蓋到上面那一格，所以牆和牆的上面都不畫，不然看起來像下在屋裡 */
const skyWet=(x,y)=>skyOpen(x,y)&&!LAND_COVER[built[at(x,y)]]&&!(y+1<MH&&LAND_COVER[built[at(x,y+1)]]);

/* ───────── 光線 ─────────
   一格一點的小圖，只包括畫面附近的格子，放大疊上去：戶外是現在的光（陰天和雨天的湖水更灰一點）、屋裡是溫暖的光、燈的附近比較亮。
   顏色變了、鏡頭換了一格才重算，另外每半秒對一次房子有沒有變。
   整片都同一個顏色時（空地、湖上）直接塗一塊，比放大小圖快很多，skyFlat 就是那個顏色 */
const SKY_WIDE=64,[skyMap,skyPen]=mk(SKY_WIDE,SKY_WIDE);let skyInk=null,skyKey='',skyMapAt=-9,skyNear=null,skyFlat='';
/* 每格離燈多近（0 到 1）。燈的清單直接讀湖邊的，新的攤子會自己算進來 */
function skyLamps(){const m=new Float32Array(MW*MH),add=(px,py,far=3)=>{const x=px/T,y=py/T;for(let b=Math.floor(y-far);b<=y+far;b++)for(let a=Math.floor(x-far);a<=x+far;a++)if(a>=0&&b>=0&&a<MW&&b<MH){const v=1-Math.hypot(a+.5-x,b+.5-y)/far;if(v>m[at(a,b)])m[at(a,b)]=v}};
 for(const[x,y,,kind]of LAMPS)if(kind!=='bulb')add(x,y);for(const a of SHORE_ART)if(a.glow)add(a.at[0]+a.glow[0],a.at[1]-4,2+a.glow[2]/50);for(const[a,b,y]of STREET_LIGHTS)for(let x=a+20;x<b;x+=40)add(x,y+30,2.6);
 for(const x of[4,8,12,16,26])add(x*T,29.5*T,2.2);add(21*T,29.6*T,3);return m}
function skyPaint(s,x0,y0,w,h){const key=[x0,y0,w,h,Math.round(s.lamp*40),Math.round(s.dark*40),...s.light.map(v=>Math.round(v*400))].join();if(key===skyKey&&Math.abs(clock-skyMapAt)<.5)return;skyKey=key;skyMapAt=clock;
 skyNear??=skyLamps();skyInk??=skyPen.createImageData(SKY_WIDE,SKY_WIDE);const d=skyInk.data,dull=s.grey*s.day,out=s.light.map(v=>v*255),pond=[out[0]*(1+.2*dull),out[1],out[2]*(1-.13*dull)],home=[.54-.045*s.dark,.525-.055*s.dark,.5-.04*s.dark].map(v=>v*255),warm=[.64*255,.55*255,.44*255];
 let one=null;for(let b=0;b<h;b++)for(let a=0,j=b*SKY_WIDE*4;a<w;a++,j+=4){const i=at(x0+a,y0+b),c=skyOpen(x0+a,y0+b)?floor[i]===6?pond:out:home,v=c!==home?skyNear[i]*s.lamp:0;for(let n=0;n<3;n++)d[j+n]=c[n]+(warm[n]-c[n])*v;d[j+3]=255;one=v||one&&one!==c?false:one===null?c:one}
 if(one)skyFlat=`rgb(${one.map(Math.round)})`;else{skyFlat='';skyPen.putImageData(skyInk,0,0)}}
function skyLight(g,cx,cy){const x0=Math.max(0,Math.floor(cx/T)-1),y0=Math.max(0,Math.floor(cy/T)-1),w=Math.min(SKY_WIDE,MW-x0,Math.ceil((cx+VW)/T)+1-x0),h=Math.min(SKY_WIDE,MH-y0,Math.ceil((cy+VH)/T)+1-y0);if(w<=0||h<=0)return;skyPaint(skyNow(),x0,y0,w,h);
 g.globalCompositeOperation='overlay';if(skyFlat){g.fillStyle=skyFlat;g.fillRect(x0*T-cx,y0*T-cy,w*T,h*T)}else{g.imageSmoothingEnabled=true;g.drawImage(skyMap,0,0,w,h,x0*T-cx,y0*T-cy,w*T,h*T);g.imageSmoothingEnabled=false}g.globalCompositeOperation='source-over'}

/* ───────── 天空、窗戶、水窪 ───────── 畫在地上，人和家具的下面 */
function skyGround(g,r,cx,cy,t){const s=skyNow(),low=T-cy;
 if(cy+VH>MH*T)r(0,MH*T-cy,VW,VH,mixHue('#0a0f1a','#1f3f36',s.day)); /* 地圖南邊的外面 */
 /* 民宿北邊露出來的一條天空：晴天的晚上有星星，白天有雲 */
 if(low>0){const w=(LODGE-1)*T-cx;r(0,0,VW,-cy,s.air);if(w>0)r(0,0,w,low,s.air);
  if(s.star>.05)for(let i=0;i<40;i++){const x=i*53%(MW*T/3)|0,y=low-3-i*29%44,b=s.star*(.35+.65*Math.abs(Math.sin(t*(.6+i%5*.2)+i)));if(x-cx>0&&x-cx<Math.min(VW,w)){g.globalAlpha=b;r(x-cx,y,i%7?1:2,i%7?1:2,'#eaf2ff')}}
  if(s.day>.1)for(let i=0;i<7;i++){const x=((i*131+t*2)%(LODGE*T+80))-50-cx|0,y=low-8-i%3*11;g.globalAlpha=s.day*.75;r(x,y,Math.min(34,w-x),4,s.grey>.5?'#b4bfcb':'#fff');if(w-x>30)r(x+7,y-3,16,3,s.grey>.5?'#c3ccd6':'#fff')}g.globalAlpha=1}
 skyWindows(g,r,cx,cy,t,s);skyPuddles(g,r,cx,cy,t,s);skyPatches(g,r,cx,cy,s)}
function skyWindows(g,r,cx,cy,t,s){
 /* 屋裡的三扇窗：外面的天空、湖、雨雪，晴天有陽光照進來 */
 const y=2*T+2-cy;if(y>-40&&y<VH)for(const w of WINS){const x=w*T+1-cx|0;if(x>VW||x<-24)continue;
  r(x,y,24,4,s.air);r(x,y+4,24,3,mixHue(mixHue('#5b9fc0','#23446c',s.dark),'#5d6f82',s.grey*.5));
  if(s.moon>.3){g.globalAlpha=s.moon;r(x+17,y+1,2,2,'#f4f0d0');g.globalAlpha=1}else if(s.sun>.3)r(x+17,y,3,3,'#fff3b0');
  if(s.star>.7)for(let i=0;i<4;i++)r(x+2+i*37%15,y+i%3,1,1,'#dfe9ff');
  if(s.snow>.05){g.globalAlpha=.8;for(let i=0;i<9*s.snow;i++)r(x+(i*7+Math.sin(t*.6+i)*2+24)%24|0,y+(i*3+t*(5+i%3*3))%7|0,1,1,'#eef4ff')}
  if(s.rain>.05){g.globalAlpha=.7;for(let i=0;i<7*s.rain;i++){const q=(i*3+t*26)%7|0;r(x+(i*5+24-(q>>1))%24,y+q,1,2,'#c9dcf2')}}g.globalAlpha=1;
  r(x+11,y,1,7,INK);
  if(s.sun>.05){g.globalAlpha=.16*s.sun;for(const[a,b,W,h]of[[0,14,24,6],[2,20,25,8],[5,28,26,9]])r(x+a,y+b,W,h,'#fff2b8');g.globalAlpha=1}}
 /* 民宿外牆的窗和門燈：白天不亮 */
 const Y=28*T+2-cy;if(s.lamp<1&&Y>-8&&Y<VH){g.globalAlpha=1-s.lamp;for(const w of[3,7,11,15,25]){const x=w*T+1-cx;if(x>VW||x<-18)continue;r(x,Y,8,7,'#7fa9c4');r(x+10,Y,8,7,'#7fa9c4');r(x,Y,8,2,'#cfe6f2');r(x+10,Y,8,2,'#cfe6f2')}for(const x of[19*T,22*T+8])r(x+2-cx,Y,4,6,'#c9d2d8');g.globalAlpha=1}}
/* 玩家的窗戶：晚上的光照在外面的地上（人的下面）；白天的玻璃是天空的顏色（land.js 的 landStand 叫） */
function skyPatches(g,r,cx,cy,s){if(s.lamp<.05)return;const[x0,y0,x1,y1]=landSeen(cx,cy);for(let y=Math.max(20,y0);y<=y1;y++)for(let x=x0;x<=x1;x++){if(!built[at(x,y-1)]||LAND_OF[landAt(x,y-1)]!=='window'||landHigh(landAt(x,y))||LAND_ROOF[built[at(x,y)]])continue;const X=x*T-cx,Y=y*T-cy;g.globalAlpha=s.lamp;r(X+1,Y+1,14,9,'rgba(255,214,120,.2)');r(X+3,Y+1,10,5,'rgba(255,226,150,.22)');g.globalAlpha=1}}
function skyGlass(g,X,Y){const s=skyNow();if(g!==cv||s.lamp>=1)return; /* 選單裡的縮圖不換 */
 const was=g.globalAlpha,r=rect(g);g.globalAlpha=was*(1-s.lamp);for(const x of[5,11]){r(X+x,Y+19,4,3,'#d8ecf5');r(X+x,Y+23,4,4,'#8fbdd6')}g.globalAlpha=was}

/* 下雨時出現在路上和草地的水窪，雨停後一分半鐘慢慢乾掉。位置固定 */
const skyDice=(x,y,n=0)=>chance(x*97+n*13+5,y*61+n);
function skyPuddles(g,r,cx,cy,t,s){if(s.wet<.03)return;const c=mixHue('#4a6a92',s.air,.12+.5*s.day),hi=mixHue('#93b2d3','#eef7ff',s.day);
 for(let y=Math.max(YARD,Math.floor(cy/T));y<=Math.min(MH-1,(cy+VH)/T);y++)for(let x=Math.max(0,Math.floor(cx/T));x<=Math.min(MW-1,(cx+VW)/T);x++){const f=floor[at(x,y)];if(f<7||f===10||f===11||f===13||built[at(x,y)]||landShell[at(x,y)])continue; /* 木板會漏水，不積 */const q=skyDice(x,y);if(q>(f===8?.05:.15))continue;
  const w=14+(q*997%6|0),X=x*T+(skyDice(x,y,1)*6|0)-3-cx,Y=y*T+2+(skyDice(x,y,2)*5|0)-cy;g.globalAlpha=s.wet*.72;r(X+3,Y,w-7,1,c);r(X+1,Y+1,w-3,2,c);r(X,Y+3,w,3,c);r(X+4,Y+6,w-6,1,c);g.globalAlpha=s.wet*.6;r(X+3,Y+2,w>>1,1,hi);r(X+w-6,Y+4,4,1,hi)}
 g.globalAlpha=1}

/* ───────── 雨和雪 ───────── 只畫在戶外的格子上，跟著地圖不跟著鏡頭。減少動態效果時不動，也少很多 */
function skyFall(g,r,cx,cy,t){const s=skyNow(),area=VW*VH*(REDUCED?.35:1),open=(X,Y)=>skyWet((X+cx)/T|0,(Y+cy)/T|0),wrap=(v,m)=>((v%m)+m)%m;
 if(s.snow>.02){g.fillStyle='#eef4ff';const n=Math.min(260,area/620)*s.snow;for(let i=0;i<n;i++){const z=i%3,k=z===2?2:1,X=wrap(i*47.3+Math.sin(t*.9+i)*5+t*3-cx,VW)|0,Y=wrap(i*31.7+t*(9+z*7)-cy,VH)|0;if(!open(X,Y)||k>1&&!open(X+1,Y+1))continue;g.globalAlpha=.75*(.55+z*.2);g.fillRect(X,Y,k,k)}}
 if(s.rain>.02){const n=Math.min(230,area/560)*s.rain;g.fillStyle=s.day>.5?'#eaf3ff':'#a9c3e6';
  for(const z of[0,1]){g.globalAlpha=z?.66:.42;for(let i=z;i<n;i+=2){const v=(z?300:230)+i%5*12,Y=wrap(i*83.7+t*v-cy,VH)|0,X=wrap(i*47.3-t*v*.3-cx,VW)|0;if(!open(X,Y)||!open(X+1,Y)||!open(X,Y-8)||!open(X+1,Y-8))continue;g.fillRect(X,Y-3,1,4);g.fillRect(X+1,Y-(z?8:6),1,z?5:3)}} /* 用小方塊畫：貼小圖在沒有顯示卡加速的手機上會慢幾十倍 */
  if(!REDUCED){const m=Math.min(70,area/2200)*s.rain;for(let i=0;i<m;i++){const q=t*2.6+i*.37,n=Math.floor(q),a=q-n,X=wrap(chance(i,n)*VW*7-cx,VW)|0,Y=wrap(chance(n,i+31)*VH*7-cy,VH)|0,x=(X+cx)/T|0,y=(Y+cy)/T|0;if(!open(X-5,Y)||!open(X+5,Y)||!open(X-5,Y-5)||!open(X+5,Y-5))continue;
    if(floor[at(x,y)]===6){const w=1+a*5|0;g.globalAlpha=.6*(1-a);g.fillRect(X-w,Y,1,1);g.fillRect(X+w,Y,1,1);g.fillRect(X-(w>>1),Y-(w>>1),w,1);g.fillRect(X-(w>>1),Y+(w>>1),w,1)}
    else if(a<.5){const h=a*8|0;g.globalAlpha=.65;g.fillRect(X-1-h,Y-h,1,1);g.fillRect(X+1+h,Y-h,1,1);g.fillRect(X,Y-h-1,1,1)}}}}
 g.globalAlpha=1}

/* ───────── 告訴玩家 ───────── 小地圖角落的圖示、大地圖的一句話、換天氣的小提示、第一次遇到時角色說的話 */
const [skyIcon,skyIconPen]=mk(16,12);skyIcon.id='skyIcon';skyIcon.className='px';$('mini').append(skyIcon);
function skyIconDraw(s){const r=rect(skyIconPen),dim=s.weather==='rain'||s.weather==='cloudy';skyIconPen.clearRect(0,0,16,12);
 if(s.dark>.5){r(5,1,5,8,'#f8f2d6');r(4,2,7,6,'#f8f2d6');r(3,3,1,4,'#f8f2d6');r(7,1,4,5,'#0b1320');r(8,2,4,3,'#0b1320');if(!dim){r(12,2,1,1,'#fff');r(14,6,1,1,'#fff')}}
 else{const c=s.dark>.02?'#ff9d5a':'#ffd15a';r(5,3,6,6,c);r(6,2,4,8,c);r(4,4,8,4,c);if(!dim){r(7,0,2,1,c);r(7,11,2,1,c);r(1,5,2,2,c);r(13,5,2,2,c)}}
 if(s.weather!=='clear'){const c=s.weather==='rain'?'#9fb0c4':'#e3ebf3';r(6,5,7,2,c);r(4,6,11,2,c);if(s.weather==='rain')for(const x of[5,9,13]){r(x,9,1,2,'#7fc0ff');r(x-1,11,1,1,'#7fc0ff')}else if(s.weather==='snow')for(const[x,y]of[[5,9],[9,10],[13,9],[7,11]])r(x,y,1,1,'#fff');else r(3,8,12,1,'#aab6c4')}}
const skySay=s=>`現在是${SKY_WORD.phase[s.phase]}，${SKY_WORD.weather[s.weather]}`;
const SKY_NEWS={snow:'開始飄雪了',rain:'下雨了，屋裡比較暖',clear:'雲散開了，天氣放晴',cloudy:'天陰下來了'};
let skySaid='',skyWas='',skySince=0,skyWho='';
/* 每一格由 update.js 呼叫 */
function skyTick(){const s=skyNow(),said=skySay(s);if(skyWho!==me){skyWho=me;skySince=clock;skyWas=s.weather}
 if(said!==skySaid){skySaid=said;$('mapSky').textContent=said;skyIcon.title=said;skyIconDraw(s)}
 const calm=!open()&&!S.z&&!C&&!landPlan;
 /* 剛好有別的提示、開著視窗或在打架時就不說，圖示已經換了 */
 if(s.weather!==skyWas){skyWas=s.weather;skySince=clock;if(calm&&$('toast').className!=='on'&&clock>hurtAt+5)toast(SKY_NEWS[s.weather])}
 else if(calm&&clock-skySince>14&&clock-skySince<200)skyFirst(s)}
/* 第一次遇到這種天氣：人在戶外、沒有在忙的時候說一句。只有自己看得到，每個帳號記在這支裝置 */
function skyFirst(s){const seen=obj(obj(store.get().sky)[me]);if(seen[s.weather]){skySince=-999;return}
 if(S.b||!skyOpen(S.x/T|0,S.y/T|0)||BUB[me]&&BUB[me].until>clock||cues.some(q=>q.k===me||q.o===me)||outdoors()&&target(80)||s[{snow:'snow',rain:'rain',clear:'clear',cloudy:'grey'}[s.weather]]<.5)return;
 say(me,SKY_TALK[s.weather][roleOf(me)],4.5);store.set({sky:{...store.get().sky,[me]:{...seen,[s.weather]:1}}});skySince=-999}
