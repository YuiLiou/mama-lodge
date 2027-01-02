'use strict';
/* ───────── 史萊姆 ─────────
   平常的位置只看伺服器時間和編號，每個人算出來都一樣，不必傳來傳去；
   有人靠近時，牠在那個人的畫面上會撲過去，離開後再跳回原路。雲端只記「第幾次被打倒、什麼時候」。
   扣血算在自己這邊，打倒時所有打過牠的人都拿得到錢。
   荒地裡有高等級的人，下一隻可能是更強的：打倒牠的人算好第幾階，寫在 t（1–10，第 0 階不寫；下一隻是小惡魔時再加 10），每個人看到的才會一樣。
   人多、大家等級高時重生得比較快：一樣由打倒牠的人算好幾秒，寫在 w（2–39，可以有一位小數，沒寫就是 40 秒） */
const HOMES=[[5,33],[12,31],[16,40],[5,40],[12,38],[20,42],[27,34],[26,42],[34,33],[38,34],[34,40],[38,42]].map(([x,y])=>[x+WILD.x,y+WILD.y]),REST=40000,HOP=1500;
const SORT={green:{n:'綠色',hp:20,bite:4,quick:.5,pay:2,xp:2,c:['#6fcf6a','#a9eda0','#3f9a4c']},blue:{n:'藍色',hp:55,bite:9,pay:4,xp:4,c:['#5fa8ec','#b0dcff','#356fb8']},gold:{n:'金色',hp:110,bite:13,pay:15,xp:15,c:['#f3c94f','#fff0ae','#b5842a']},
 /* quick 是重生時間再乘幾倍：綠色最弱，但是最快回來（專案主人要求的）
    更強的五種。rest 是每跳幾下就在原地喘口氣一次，越強的喘得越少。lv 是荒地裡要有幾級的人才會出現；自己還沒到 lv 級的人：沒打過牠就不會被撲，打了牠會還手，但只咬 GENTLE 倍 */
 horn:{n:'長角',lv:5,rest:2,hp:90,bite:10,pay:4,xp:8,c:['#a679e6','#dcc4ff','#6a45a8']},lava:{n:'岩漿',lv:10,rest:2,hp:160,bite:20,pay:5,xp:14,c:['#e8573f','#ffb27a','#96281f']},
 /* 魔物兔：撲得比史萊姆遠（far），三跳才喘一次。小惡魔（小魔王，boss）：見下面的 IMPS */
 hare:{n:'魔物兔',lv:10,rest:3,far:58,beast:true,hp:130,bite:17,pay:5,xp:13,c:['#8d7bb0','#cfc2e8','#57497a']},imp:{n:'小惡魔',lv:10,rest:3,far:50,beast:true,boss:true,hp:500,bite:26,pay:36,xp:80,c:['#c9384e','#ff8f8a','#7a1c33']},
 ice:{n:'冰晶',lv:20,rest:2,hp:260,bite:35,pay:7,xp:24,c:['#58c9dc','#d2f8ff','#2b7f99']},bolt:{n:'雷電',lv:30,rest:3,hp:400,bite:44,pay:9,xp:38,c:['#4a5fd0','#a9bcff','#28327f']},dark:{n:'暗影',lv:40,rest:4,hp:600,bite:54,pay:12,xp:60,c:['#4b3a5e','#8f74b5','#271b36']}};
/* 第幾階會出現哪些強的：[種類, 累計比例]，剩下的是原本的綠、藍、金。階數越高，弱的越少 */
const TIERS=[[],[['horn',1/2]],[['horn',.3],['hare',.6],['lava',.85]],[['horn',.1],['hare',.3],['lava',.55],['ice',.9]],[['hare',.15],['lava',.35],['ice',.62],['bolt',.92]],[['hare',.1],['ice',.3],['bolt',.58],['dark',.95]]],TIER_LV=[5,10,20,30,40];
/* 小惡魔（專案主人：「10等以後會開始遭遇魔物兔、小惡魔（小魔王）」）：第 2 階起才有，同時最多一隻。
   專案主人後來又要求「不用連續出現在同一個地方 這樣沒有魔王感 要等玩家變多的時候出現機率再提升」，所以照伺服器時間排：
   每 every 毫秒換一個位置，12 個位置輪完一圈（36 分鐘）才會回到同一個。開頭 open 毫秒內，那個位置的史萊姆第一次被打倒，就看荒地裡有幾個人（rate：[至少幾個人, 機率]）決定下一隻是不是牠。
   所以兩次出現至少隔 every-open。由打倒的人算好寫在 t（加 BOSS_T），每個人看到的才會一樣。
   IMPS 是第 2–5 階的 [血量, 咬一口, 錢, 經驗]，荒地裡等級越高的越強。血量不能超過 1295，別人打了多少只傳得到這麼多（hits.js） */
const IMP={every:18e4,open:1e5,rate:[[1,.3],[2,.5],[3,.7],[5,.9],[8,1]]},BOSS_T=10,IMPS=[[500,26,36,80],[750,42,46,130],[1000,54,58,200],[1250,64,72,300]].map(([hp,bite,pay,xp],i)=>i?{...SORT.imp,hp,bite,pay,xp}:SORT.imp); /* 圖在 art.js 一起放 */
const chance=(a,b)=>{let h=(Math.imul(a+1,374761393)+Math.imul(b+7,668265263))|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
/* 荒地裡（在線上、不在屋裡也不在船上）等級最高的人決定第幾階：5、10、20、30、40 級起各是 1、2、3、4、5。
   荒地裡每個人都 HARD 級以上時再加 5：強的會多一半，留給新手的只剩 3 隻（專案主人說難度太低） */
const HARD=10;
const yardFolk=()=>crew().filter(k=>here(k)&&placeOf(k)==='wild');
function yardTier(){const a=yardFolk().map(k=>levelOf(k)),n=Math.max(0,...a),t=TIER_LV.filter(v=>n>=v).length;return t&&Math.min(...a)>=HARD?t+5:t}
/* 倒下後幾秒重生：PACE 是 [荒地裡至少幾個人, 秒數]，再看 ups：荒地裡每個人升過的級數全部加起來。
   任何一個人升一級，離 least 秒就再近 each 倍，所以每次有人升級都會更快（專案主人要的：「場上每次都有人升級就要再加快」）。
   規則只收 2–39，least 不能更小；改了要跑 balance-duo.js crowd 和 npm run usage */
const PACE=[[1,14],[2,12],[3,10],[5,9],[8,8],[11,7]],HASTE={each:.13,least:3};
const yardTop=()=>Math.max(0,...yardFolk().map(k=>levelOf(k)));
const restFor=(n,ups)=>Math.round((HASTE.least+((PACE.filter(q=>n>=q[0]).at(-1)||PACE[0])[1]-HASTE.least)*(1-HASTE.each)**ups)*10)/10;
const yardUps=()=>yardFolk().reduce((n,k)=>n+levelOf(k)-1,0),yardRest=(sort={})=>Math.max(2,Math.round(restFor(yardFolk().length,yardUps())*(sort.quick||1)*10)/10);
const restOf=o=>Number.isFinite(o.w)&&o.w>=2&&o.w<=39?o.w*1000:REST;
/* 第 i 隻的第 n 次是哪一種，只看編號和第幾階 t。平常只有偶數號會變強，荒地裡一定有一半是原本的綠、藍、金；
   t 超過 5（每個人都 HARD 級以上）時，只有 1、5、9 號一定是原本的。超過 BOSS_T 就是小惡魔 */
function slimeKind(i,n,t){const boss=t>BOSS_T;if(boss)t-=BOSS_T;const s=t>5?t-5:t;if(boss&&s>1)return IMPS[s-2];if(boss)t=0;
 const v=chance(i*31+5,n),u=t&&(i%2===0||t>5&&i%4===3)?chance(i*31+11,n):1,q=TIERS[s].find(q=>u<q[1]);return SORT[q?q[0]:v<.03?'gold':v<.38?'blue':'green']}
/* 第 i 號現在有沒有小惡魔（還沒重生出來的也算） */
const impAt=i=>{const o=obj(W.slimes['s'+i]);return Number.isInteger(o.t)&&o.t>BOSS_T+1&&o.t<=BOSS_T*2&&o.t!==BOSS_T+6&&stime()-o.at-restOf(o)<LINGER};
const impHome=turn=>turn*5%12,impRate=n=>(IMP.rate.filter(q=>n>=q[0]).at(-1)||IMP.rate[0])[1];
/* 剛打倒第 i 號（第 t 階），下一隻是不是小惡魔。要在改 W.slimes 之前問，才知道這一輪是不是第一次被打倒 */
function impNext(i,t){if((t>5?t-5:t)<2)return false;const now=stime(),turn=Math.floor(now/IMP.every),was=obj(W.slimes['s'+i]).at;
 return i===impHome(turn)&&now%IMP.every<IMP.open&&!(was>=turn*IMP.every)&&chance(turn,77)<impRate(yardFolk().length)&&!HOMES.some((_,j)=>impAt(j))}
/* 強的史萊姆重生後 LINGER 毫秒沒有被打倒，就變回原本的；正在打的（HOLD 秒內打中過）等打完再變 */
const LINGER=300000,HOLD=10,GENTLE=.5;
/* 強的史萊姆比較重：撲幾次（SORT 的 rest），就在原地喘口氣，這時候不會咬人。h 是第幾跳 */
const puff=(sort,h)=>!!sort.rest&&h%sort.rest===1;
const wounds={},fx=[];let swings=0,swungAt=-9,tick=0,held=false,told=false;
/* 在有史萊姆的荒地裡。入口前的空地、小街、船上都不算，史萊姆不會過去 */
const outdoors=()=>!!S&&!S.b&&wildAt(S.x,S.y);
/* 在船上（S.b）、湖邊的步道或對岸：打不到史萊姆，史萊姆也咬不到。wild 是在戶外，回血比較慢；入口前的空地和屋裡一樣快，才有地方喘口氣 */
const afloat=()=>!!S&&(!!S.b||S.x>=(LODGE-.8)*T&&!outdoors()),wild=()=>outdoors()||afloat()&&(!!S.b||!campAt(S.x,S.y));
const stime=()=>Date.now()+tick;
/* 史萊姆跳得到的範圍：把一個位置（點）拉回荒地裡面。招式把牠們搬走、定住時也用這個 */
const wildKeep=(x,y)=>{x=clamp(x,(WILD.x+1.6)*T,(WILD.x+40.4)*T);return[x,clamp(y,(WILD.y+(x>(WILD.x+27.5)*T?30.6:29.7))*T,(WILD.y+44.6)*T)]};
const path={},LEAP=520,SIGHT=72;
const prey=()=>playing&&!C&&!landPlan&&!S.z&&outdoors()&&clock>safe-.8&&!open()&&!glow('zirou')&&!dozing();
/* 起跳時決定落點：看得到人就撲過去（一次最多 far；rest 是在原地喘口氣），不然沿原路，跑遠了就慢慢跳回來 */
function leap(a,p,home,on,tame,rest,far=40){const d=Math.hypot(S.x-a[0],S.y-a[1]);if(!tame&&prey()&&d<SIGHT){if(rest)return[...a];const k=Math.min(1,far/(d||1));return wildKeep(a[0]+(S.x-a[0])*k,a[1]+(S.y-a[1])*k)}
 const h=Math.hypot(home[0]-a[0],home[1]-a[1]);return on||h<=64?home:[a[0]+(home[0]-a[0])*64/h,a[1]+(home[1]-a[1])*64/h]}
function slime(i){const o=obj(W.slimes['s'+i]),n=o.n|0,now=stime(),age=n?now-o.at-restOf(o):9e9;if(age<0)return null;
 let w=wounds[i]&&wounds[i].n===n?wounds[i]:null,sort=slimeKind(i,n,age<LINGER&&Number.isInteger(o.t)&&o.t>0&&o.t<=BOSS_T*2?o.t:0);
 if(w&&w.sort.lv&&w.sort!==sort){if(clock-w.t<HOLD)sort=w.sort;else{delete wounds[i];w=null}}
 const low=levelOf(me)<(sort.lv||0),tame=low&&!w,u=now/HOP+chance(i,99),h=Math.floor(u);
 const to=h=>[(HOMES[i][0]+.5+(chance(i,h)-.5)*4)*T,(HOMES[i][1]+.6+(chance(h,i+50)-.5)*2.4)*T];
 let p=path[i];if(p&&p.n===n&&p.stuck){const[x,y]=p.stuck;p.sort=sort;if(clock<p.till)return{i,n,sort,w,low,tame,p,ms:LEAP*2,hit:w?Math.max(0,1-(clock-w.t)/.25):0,x,y,z:0,q:1,grow:1};p=path[i]={n,h,a:[x,y],b:[x,y],on:false}}
 if(!p||p.n!==n||h>p.h+1||h<p.h-1)p=path[i]={n,h,a:to(h-1),b:to(h),on:true};
 else if(h===p.h+1){const home=to(h),b=leap(p.b,p,home,p.on,tame,puff(sort,h),sort.far);p=path[i]={n,h,a:p.b,b,on:b===home}}
 p.sort=sort;const ms=Math.max(0,(u-p.h)*HOP),q=Math.min(1,ms/LEAP),k=w?Math.max(0,1-(clock-w.t)/.25):0;
 return{i,n,sort,w,low,tame,p,ms,hit:k,x:p.a[0]+(p.b[0]-p.a[0])*q+(w?w.dx*k*(w.push||TAP.push):0),y:p.a[1]+(p.b[1]-p.a[1])*q+(w?w.dy*k*(w.push||TAP.push):0),z:Math.sin(Math.PI*q)*(p.on?9:13),q,grow:Math.min(1,age/400)}}
/* 牠現在（或剛被打倒時）在哪裡，不含被打中的晃動。每支手機會差一點，因為牠會撲向不同的人 */
function spotOf(i){const p=path[i];if(p.stuck&&clock<p.till)return p.stuck;const q=clamp((stime()+chance(i,99)*HOP-p.h*HOP)/LEAP,0,1);return[p.a[0]+(p.b[0]-p.a[0])*q,p.a[1]+(p.b[1]-p.a[1])*q]}
const herd=()=>HOMES.map((_,i)=>slime(i)).filter(Boolean);
/* 面前最近的史萊姆；r 是伸手可及的距離 */
const target=r=>herd().map(o=>({o,d:Math.hypot(o.x-S.x,o.y-S.y)})).filter(a=>a.d<r).sort((a,b)=>a.d-b.d)[0]?.o;
/* 打中一隻：扣血、跳數字，沒血就倒下。blow 是手感（jobs.js 的 blowOf），只影響畫面，不寫就是平常的 */
function strike(o,n,blow=TAP){if(afloat()||dozing())return;const last=wounds[o.i]&&wounds[o.i].n===o.n?wounds[o.i]:null;if(obj(W.slimes['s'+o.i]).n>o.n)return;if(o.p.weak>clock)n*=2;n*=might();hitMark(o,n); /* 升級後的傷害有小數，血量照實扣，畫面上四捨五入 */
 const dx=o.x-S.x,dy=o.y-S.y,d=Math.hypot(dx,dy),w=wounds[o.i]={n:o.n,hp:(last?last.hp:o.sort.hp)-n,t:clock,dx:d?dx/d:0,dy:d?dy/d:0,push:blow.push,sort:last?last.sort:o.sort,x:o.x,y:o.y};
 fx.push({text:String(Math.round(n)),size:blow.size,color:blow.color||'#fff',x:o.x+(Math.random()-.5)*10,y:o.y-20,vy:-22,life:.6});if(w.hp>.01)return splat(o,blow.bits);
 const tier=yardTier(),t=impNext(o.i,tier)?tier+BOSS_T:tier,rest=yardRest(slimeKind(o.i,o.n+1,t)),v={n:o.n+1,by:me,...(t?{t}:{}),...(rest*1000<REST?{w:rest}:{})};W.slimes['s'+o.i]={...v,at:stime()};down(o.i);put('world/slimes/s'+o.i,{...v,at:NOW}).catch(()=>{})}
const FACES=[[0,1],[-1,0],[1,0],[0,-1]];
/* 普通攻擊：速度、範圍、傷害都看職業（jobs.js 的 JOB）。遠距射出東西，近戰打面前的每一隻 */
function swing(){const role=roleOf(me),job=jobOf(role);if(S.z||C||landPlan||!outdoors()||clock-swungAt<job.wait)return;swungAt=S.sw=clock;swings=(swings+1)%1000;
 const t=target(job.far?job.reach:job.reach+6);if(t&&(!S.walk||job.far)){const dx=t.x-S.x,dy=t.y-S.y,d=Math.hypot(dx,dy)||1;if(!S.walk)S.dir=Math.abs(dx)>=Math.abs(dy)?(dx<0?1:2):(dy<0?3:0);if(job.far)return bolt(S,role,dx/d,dy/d,power(),t.i)}
 const[vx,vy]=FACES[S.dir];if(job.far)return bolt(S,role,vx,vy,power());
 for(const o of herd()){const dx=o.x-S.x,dy=o.y-S.y,d=Math.hypot(dx,dy);if(d>job.reach||d>15&&dx*vx+dy*vy<d*job.arc)continue;strike(o,power(),blowOf(job,d))}}
