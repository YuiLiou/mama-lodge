'use strict';
/* ───────── 寵物 ─────────
   在櫃檯的「寵物」買，買了就跟著主人走。升級只能靠吃零食，零食也在櫃檯或右下角的商城買，買好帶著，走到寵物旁邊就能餵。
   會幫主人打主人打過的史萊姆，升級會打得更痛，也會拿到配件和表演。

   雲端的 W.pets[人]，每次整筆重寫：
     o 現在跟著的是哪一種（none 是都在休息）；p 每一種的成長值；n 每一種的名字（沒取就沒有）；s 還沒餵的零食各幾份
   位置不傳：每支手機自己讓寵物沿著主人走過的路跟在後面，所以不會多花流量，也不會穿牆 */
/* n 名稱、p 價錢、like 最喜歡的零食（多長一半）、say 摸摸時的叫聲、cry 肚子餓時的叫聲、hit 1 級時打一下多痛、wait 幾秒打一下。代號會寫進存檔，上線後不要改名 */
const PETS={
 duck:{n:'小鴨',p:180,hit:3,wait:1.2,like:'a',say:['呱！','呱呱呱'],cry:'呱！呱！'},
 bunny:{n:'兔子',p:220,hit:3.2,wait:1.2,like:'a',say:['嗅嗅','（抖耳朵）'],cry:'噗！噗！'},
 cat:{n:'橘貓',p:280,hit:3.4,wait:1.2,like:'b',say:['喵～','呼嚕呼嚕'],cry:'喵！喵！'},
 shiba:{n:'柴犬',p:300,hit:5,wait:1.6,like:'c',say:['汪！','嘿嘿嘿'],cry:'汪！汪！'},
 penguin:{n:'小企鵝',p:380,hit:5.2,wait:1.5,like:'b',say:['嘎？','（拍翅膀）'],cry:'嘎！嘎！'},
 leopard:{n:'石虎',p:480,hit:6,wait:1.5,like:'c',say:['喵嗚','（瞇眼睛）'],cry:'嗷嗚～'}
};
const TREATS={a:{n:'小餅乾',p:20,x:10,f:20},b:{n:'小魚乾',p:50,x:28,f:30},c:{n:'豪華罐頭',p:120,x:75,f:50},d:{n:'乾飼料',p:8,x:0,f:25}}; /* x 成長值、f 吃了多飽。乾飼料是專案主人要的「便宜的寵物食物 只會增加飽足感 但是不會增加經驗」 */
const PET_TOP=10,TREAT_MOST=99,petNeed=l=>15*l*(l-1),PET_FULL=petNeed(PET_TOP); /* 升到第 l 級要累積多少成長值 */
const petLevel=x=>{let l=1;while(l<PET_TOP&&x>=petNeed(l+1))l++;return l};
const PET_GIFT={3:'戴上圍巾',5:'學會表演',7:'背起小背包',10:'戴上皇冠'};
/* 雲端的資料整理過才用：不認得的種類、亂寫的數字一律當作沒有 */
const petClean=new WeakMap();
function petsOf(k){const raw=obj(W.pets[k]);let c=petClean.get(raw);if(c)return c;c={o:'none',p:{},n:{},s:{}};const p=obj(raw.p),n=obj(raw.n),s=obj(raw.s);
 for(const t in PETS)if(Object.hasOwn(p,t)&&Number.isInteger(p[t])&&p[t]>=0){c.p[t]=Math.min(p[t],PET_FULL);const w=Object.hasOwn(n,t)&&typeof n[t]==='string'?plateCut(n[t]):'';if(w)c.n[t]=w}
 for(const t in TREATS)c.s[t]=Number.isInteger(s[t])?clamp(s[t],0,TREAT_MOST):0;
 if(typeof raw.o==='string'&&Object.hasOwn(c.p,raw.o))c.o=raw.o;petClean.set(raw,c);return c}
const petOut=k=>{const o=petsOf(k).o;return o==='none'?'':o},petName=(k,t)=>petsOf(k).n[t]||PETS[t].n,petLv=(k,t)=>petLevel(petsOf(k).p[t]);

/* ───────── 存檔 ───────── 一次只做一件事，等存好才能做下一件，錢、零食和成長值才不會對不起來 */
let petBusy=false;
async function petSave(change,cost=0){if(petBusy||!playing)return false;const now=petsOf(me),v={o:now.o,p:{...now.p},n:{...now.n},s:{...now.s}};change(v);
 petBusy=true;const path='pets/'+me,ok=cost?await pay(cost,{[path]:v}):await queue(()=>put('world/'+path,v)).then(()=>true,()=>false);petBusy=false;
 if(ok){W.pets[me]=v;petsIn(me)}return ok}
/* 雲端的寵物變了（net.js 叫的）：同一隻升級了就放煙火。剛連上時只記下來 */
const petSeen={};
function petsIn(k){for(const j of k===undefined?Object.keys(W.pets):[k]){if(!isAccount(j))continue;const o=petsOf(j),t=petOut(j),was=petSeen[j],lv=t&&petLevel(o.p[t]);
  if(k!==undefined&&t&&was&&was.t===t&&lv>was.lv)petUp(j,t,lv);petSeen[j]={t,lv}}
 if(k===undefined||k===me){if(petPageOpen())petMenu();if($('bagBox').open)bagPage();if($('shop').open&&tab==='pet'){const e=$('shelf'),y=e.scrollTop;stock();e.scrollTop=y}}}
function petUp(k,t,lv){const q=petAt[k];if(q){q.trick=clock;fx.push({text:`${petName(k,t)} Lv.${lv}！`,color:'#ffdf80',x:q.x,y:q.y-25,vy:-12,life:1.6});if(!REDUCED)for(let i=0;i<14;i++){const a=i/14*Math.PI*2;fx.push({c:i%2?'#f0c96d':'#ff9fc0',x:q.x+Math.cos(a)*6,y:q.y-10+Math.sin(a)*5,vx:Math.cos(a)*45,vy:Math.sin(a)*36,life:.6})}}
 if(k===me)toast(`${petName(k,t)}升到 ${lv} 級！`+(PET_GIFT[lv]||'打史萊姆更痛了'))}

/* ───────── 跟著主人走 ───────── petAt[人]：x、y 位置，left 臉朝左，walk 走路的格數，still 停了幾秒，trail 主人走過的路，
   rest 主人停下來時坐的位置（主人旁邊，不然會被主人擋住看不到），px、py、calm 用來看主人停了多久 */
const petAt={},PET_GAP=19;
/* 左右兩邊先選近的，都不行才坐前面，最後才是後面。中間隔著牆或家具的不算，不然會坐到牆的另一邊 */
const petRest=(p,q)=>[[-18,2],[18,2],[-13,12],[13,12],[0,15],[0,-9]].map(([a,b],i)=>({x:p.x+a,y:p.y+b,far:(i>>1)*200+Math.hypot(p.x+a-q.x,p.y+b-q.y),a,b})).filter(o=>[.5,.75,1].every(f=>{const x=(p.x+o.a*f)/T|0,y=(p.y+o.b*f)/T|0;return walk(x,y)&&!solid[at(x,y)]})).sort((a,b)=>a.far-b.far)[0]||{x:q.x,y:q.y};

/* ───────── 幫忙打怪 ───────── 只打主人打過、還在主人附近的史萊姆，所以站著不動寵物不會自己去賺錢，也不會去惹主人不想打的。
   傷害只在主人的手機上算（strike），錢和經驗照原本的規則給主人，不用多傳資料。
   別人的寵物只是演：那個人剛揮過武器，寵物就撲向最近的史萊姆。改數字要跑 PET=leopard:10 npm run balance */
const PET_REACH=80,PET_GROW=.25,PET_BLOW={size:9,push:3,bits:2,color:'#ffdf80'};
const petHit=(t,lv)=>PETS[t].hit*(1+PET_GROW*(lv-1)),petHitText=(t,lv)=>`每 ${PETS[t].wait} 秒打 ${+petHit(t,lv).toFixed(1)}`;
const petClear=(q,o)=>[.25,.5,.75].every(f=>{const x=(q.x+(o.x-q.x)*f)/T|0,y=(q.y+(o.y-q.y)*f)/T|0;return walk(x,y)&&!solid[at(x,y)]});
function petFoe(k,p,q,seen){if(k===me?petStarving()||S.z||C||landPlan||open()||!outdoors()||dozing():p.z||placeOf(k)!=='wild'||!(clock-(p.sw??-9)<3))return null;
 let foe=null,best=PET_REACH;for(const o of seen()){if(k===me&&!(o.w&&clock-o.w.t<HOLD))continue;const d=Math.hypot(o.x-p.x,o.y-p.y);if(d<best&&petClear(q,o)){best=d;foe=o}}return foe}
function petHunt(k,t,q,o,dt){const x=o.x+(q.x<o.x?-13:13)-q.x,y=o.y+1-q.y,d=Math.hypot(x,y),v=Math.min(d,150*dt);q.trail.length=0;q.rest=null;q.still=0;if(d>1){q.x+=x*v/d;q.y+=y*v/d;q.walk+=dt*12}else q.walk=0;q.left=o.x<q.x;
 if(clock<q.bite||Math.hypot(o.x-q.x,o.y-q.y)>20)return;q.bite=clock+PETS[t].wait;q.bitAt=clock;if(k===me)strike(o,petHit(t,petLv(k,t)),PET_BLOW)}
const petHides=k=>!P[k]||!!boatSeat(k); /* 船上看不到寵物 */
function petTick(dt){petHunger();let all=null;const seen=()=>all??=herd();for(const k in petAt)if(!P[k]||!petOut(k))delete petAt[k];
 for(const k of crew()){const t=petOut(k);if(!t)continue;const p=P[k],q=petAt[k]??={x:p.x,y:p.y,left:false,walk:0,still:9,trail:[],trick:-9,rest:null,px:p.x,py:p.y,calm:0,bite:0,bitAt:-9};
  if(!here(k)){q.x=p.x-17;q.y=p.y+3;q.trail.length=0;q.walk=0;q.still=99;continue} /* 主人睡著了，就睡在旁邊 */
  if(Math.hypot(p.x-q.px,p.y-q.py)>.5){q.px=p.x;q.py=p.y;q.calm=0;q.rest=null}else q.calm+=dt;
  const last=q.trail.at(-1)||q;if(Math.hypot(p.x-last.x,p.y-last.y)>4)q.trail.push({x:p.x,y:p.y});
  const far=Math.hypot(p.x-q.x,p.y-q.y);if(far>110||petHides(k)){q.x=p.x;q.y=p.y;q.trail.length=0;q.walk=0;q.rest=null;continue}
  const foe=petFoe(k,p,q,seen);if(foe){petHunt(k,t,q,foe,dt);continue}
  if(q.rest||far<=PET_GAP){q.trail.length=0;if(!q.rest&&q.calm>.3)q.rest=petRest(p,q);
   const o=q.rest,dx=o?o.x-q.x:0,dy=o?o.y-q.y:0,d=Math.hypot(dx,dy);if(d>1){const v=Math.min(d,60*dt);q.x+=dx*v/d;q.y+=dy*v/d;q.walk+=dt*9;q.still=0;if(Math.abs(dx)>1)q.left=dx<0}else{if(q.walk)q.left=p.x<q.x;q.walk=0;q.still+=dt}continue}
  let go=Math.min(150,60+(far-PET_GAP)*5)*dt;q.still=0;q.walk+=dt*9;
  while(go>0){const a=q.trail[0]||p,dx=a.x-q.x,dy=a.y-q.y,d=Math.hypot(dx,dy);if(Math.abs(dx)>.5)q.left=dx<0;if(d<=go){q.x=a.x;q.y=a.y;go-=d;if(!q.trail.length)break;q.trail.shift()}else{q.x+=dx*go/d;q.y+=dy*go/d;go=0}}}}
const petPose=(k,q)=>!here(k)||q.still>40?4:q.walk?REDUCED?0:1+(q.walk|0)%2:q.still>1.5?3:0;
function petItems(g,r,cx,cy,t){const list=[];for(const k in petAt){const q=petAt[k],kind=petOut(k);if(!kind||petHides(k))continue;const x=Math.round(q.x-cx),y=Math.round(q.y-cy);if(x<-20||y<-10||x>VW+20||y>VH+30)continue;
  list.push({y:q.y-.5,d(){const lv=petLv(k,kind),a=clock-q.trick,show=a<1.2&&!REDUCED,hop=show?Math.abs(Math.sin(a*8))*(lv>=5?9:4)|0:0,left=show&&lv>=5?(a*8|0)%2===1:q.left, /* 5 級以上會轉圈 */
    b=(clock-q.bitAt)/.25,jab=b<1&&!REDUCED?Math.sin(Math.PI*b)*7*(q.left?-1:1)|0:0; /* 往前撞一下 */
   g.fillStyle='#00000044';g.fillRect(x-6,y-1,12,3);g.drawImage(petPic(kind,show?0:petPose(k,q),left,lv,show?PET_FACE.glad:!REDUCED&&(t+whoNo(k)%5)%3.7<.14?PET_FACE.shut:0),x-PET_W/2+jab,y-PET_W+1-hop);
   if(petCries(k,q)){const X=x-9,Y=y-PET_W-15;r(X+1,Y,18,17,INK);r(X,Y+1,20,15,INK);r(X+1,Y+1,18,15,'#fff8e6');r(x-1,Y+16,4,3,INK);r(x,Y+15,2,3,'#fff8e6');g.drawImage(petTreat(PETS[kind].like),X+2,Y+2,16,14)}
   if(lv>=PET_TOP&&!REDUCED){const n=t*1.4+whoNo(k)%7,i=n|0;g.globalAlpha=1-n%1;r(x-10+i*7%20,y-6-i*11%18,1,3,'#fff1b0');r(x-11+i*7%20,y-5-i*11%18,3,1,'#fff1b0');g.globalAlpha=1}}})}
 return list}
/* 名字只在自己的寵物按得到、或站在主人旁邊時出現 */
const petCries=(k,q)=>k===me&&clock-(q.cry??-9)<2.6&&petStarving(); /* 頭上有沒有餓的泡泡；有的時候名字先讓開 */
const petTagEl=el('span',{className:'pet'});petTagEl.hidden=true;$('tags').append(petTagEl);
function petTag(cx,cy){const k=near&&near.pet?me:nearWho(),q=k&&petAt[k],t=q&&!petHides(k)&&!petCries(k,q)?petOut(k):'';petTagEl.hidden=!t;if(!t)return;const s=`${petName(k,t)} Lv.${petLv(k,t)}`;if(petTagEl.textContent!==s){petTagEl.textContent=s;petTagEl.w=0}tagged.push({e:petTagEl,x:(q.x-cx)*scale,y:(q.y-cy-23)*scale,first:1})}

/* ───────── 摸摸、餵零食 ───────── 旁邊沒有別的東西時，按鈕才是寵物。荒地裡要打史萊姆，不算 */
function petNear(){const q=petAt[me];return q&&petOut(me)&&!petHides(me)&&!outdoors()&&(!onLand()||landInside())&&Math.hypot(q.x-S.x,q.y-S.y)<34?{pet:true,word:'寵物',x:q.x,y:q.y-8,use:()=>petMenu('')}:null}
let petCard=null;const petPageOpen=()=>$('item').open&&!!petCard&&$('itemMore').children[0]===petCard;
const petBar=x=>{const l=petLevel(x),top=l>=PET_TOP,a=petNeed(l),b=top?1:petNeed(l+1)-a;return el('div',{className:'petBar'},(()=>{const i=el('i');i.style.width=(top?100:Math.floor((x-a)/b*100))+'%';return i})(),el('span',{textContent:top?'已經是最高級':`再吃 ${petNeed(l+1)-x} 點升級`}))};
function petShot(t,lv,pose=0,mood=0){const[c,g]=mk(PET_W,PET_W);g.drawImage(petPic(t,pose,false,lv,mood),0,0);return c}
let petTold=''; /* 剛剛餵了什麼；雲端回來重畫時要留著 */
function petMenu(note=petTold){petTold=note;const t=petOut(me);if(!t){if(petPageOpen())$('item').close();return}const o=petsOf(me),lv=petLevel(o.p[t]),full=o.p[t]>=PET_FULL,next=Object.keys(PET_GIFT).find(l=>l>lv),pic=petShot(t,lv,3,note&&!note.startsWith('沒有')?PET_FACE.glad:0);
 pic.className='px';pic.setAttribute('aria-hidden','true');petCard=el('div',{className:'petCard'},pic,el('div',{},el('b',{textContent:`${PETS[t].n} Lv.${lv}`}),petBar(o.p[t]),tummyBar(t),el('small',{textContent:petHitText(t,lv)}),el('br'),el('small',{textContent:next?`${next} 級會${PET_GIFT[next]}`:'配件都拿到了'})));
 const feed=Object.entries(TREATS).filter(([k])=>o.s[k]).map(([k,q])=>{const w=petWait(t,k);return Object.assign(itemBtn(w>0?`${q.n}，${leftText(w)}後才吃得下`:`餵${q.n}，剩 ${o.s[k]} 份`+(PETS[t].like===k?'（最喜歡）':''),()=>petFeed(k),'go'),{disabled:w>0})}),others=Object.keys(o.p).filter(k=>k!==t);
 itemPage({n:petName(me,t),c:null},note||(petStarving()?'肚子好餓，不想打史萊姆。'+(feed.length?'':'按「商城」可以買零食和飼料。'):full?'已經長到最大了，還是很喜歡你。':feed.length?feed.every(b=>b.disabled)?'吃得好飽，晚一點再餵吧。':'想吃點什麼嗎？':'零食吃完了，按「商城」可以買。'),[petCard],[itemBtn('摸摸',()=>{$('item').close();petPat()}),...feed,itemBtn('取名字',()=>{$('item').close();petCall(t)}),...others.map(k=>itemBtn(`換${petName(me,k)}出門`,()=>{$('item').close();petSwap(k)})),itemBtn('讓寵物休息',()=>{$('item').close();petSwap('none')})]);itemNow=null}
function petPat(){const q=petAt[me],t=petOut(me);if(!q||!t)return;q.trick=clock;q.still=0;fx.push({text:PETS[t].say[Math.random()*2|0],size:10,color:'#fff',x:q.x,y:q.y-27,vy:-8,life:1.2});for(let i=0;i<3;i++)fx.push({text:'♥',size:9,color:'#ff9fc0',x:q.x-8+i*8,y:q.y-19,vy:-16-i*5,life:.9})}
/* ── 飽足度 ── 0 到 100，吃零食會變飽，裝不下就要等，PET_HUNGRY 毫秒從全飽到全餓（專案主人要求的：不能連續餵）。
   每隻分開算，記在這支裝置（store 的 petFed），不傳到雲端 */
const PET_HUNGRY=4*36e5;
const petFed=()=>obj(obj(store.get().petFed)[me]);
function petTummy(t){const o=obj(petFed()[t]);return Number.isFinite(o.v)&&Number.isFinite(o.at)?clamp(o.v-Math.max(0,srv()-o.at)/PET_HUNGRY*100,0,100):PET_START}
const petFill=(t,v)=>store.set({petFed:{...store.get().petFed,[me]:{...petFed(),[t]:{v,at:srv()}}}});
/* 專案主人：「寵物如果飽足度太低 就會叫 也不會幫忙打怪」。低於 PET_LOW 就是太餓，餵飽一點馬上恢復。
   剛買的、換了裝置沒有紀錄的，從 PET_START 開始算，才不會一帶回家就餓著。別人的寵物餓不餓沒有傳，所以別人手機上看到的還是會撲 */
const PET_LOW=20,PET_START=40,PET_CRY=7; /* PET_CRY 幾秒叫一次 */
const petStarving=()=>{const t=petOut(me);return!!t&&petTummy(t)<PET_LOW};
let petCryAt=0,petWarned='';
/* 專案主人：「離線最多只掉到40%」。離線（關掉網頁、手機鎖住、換到別的程式）超過 PET_AWAY 才算，休息中的寵物也一樣。
   離開時高於 PET_REST 的最多掉到 PET_REST，離開時就比它低的停在原本那裡，不會因為離線變飽。
   petLastOn 是這個帳號在這支裝置上最後一次在玩的時間，每 15 秒記一次 */
const PET_REST=40,PET_AWAY=6e4;
let petLastOn={k:'',at:0,saved:0};
function petOffline(){const now=srv();if(petLastOn.k!==me)petLastOn={k:me,at:+obj(store.get().petLastOn)[me]||0,saved:0};
 if(now-petLastOn.at>PET_AWAY)for(const[t,o]of Object.entries(petFed())){if(!o||!Number.isFinite(o.v)||!Number.isFinite(o.at))continue;
  const left=clamp(o.v-Math.max(0,petLastOn.at-o.at)/PET_HUNGRY*100,0,100),low=Math.min(left,PET_REST);if(petTummy(t)<low)petFill(t,low)}
 petLastOn.at=now;if(Math.abs(now-petLastOn.saved)>=15e3){petLastOn.saved=now;store.set({petLastOn:{...store.get().petLastOn,[me]:now}})}}
/* 每一格由 petTick 呼叫：記下開始的飽足度、餓了就叫、每次變餓說一次要怎麼辦 */
function petHunger(){if(!playing)return;petOffline();const t=petOut(me),q=petAt[me];if(!t)return;if(!petFed()[t])petFill(t,PET_START);
 if(!petStarving()){petWarned='';return}if(!q||petHides(me)||S.z||open()||arrive)return;
 if(clock>=petCryAt||petCryAt>clock+PET_CRY){petCryAt=clock+PET_CRY;q.cry=clock;fx.push({text:PETS[t].cry,size:10,color:'#ffb27a',x:q.x,y:q.y-42,vy:-5,life:1.8})}
 if(petWarned!==t&&!toastT&&!C&&!landPlan){petWarned=t;toast(`${petName(me,t)}太餓了，不幫忙打史萊姆。${outdoors()?'回民宿':'走到牠旁邊'}餵牠吃點東西吧`)}}
/* 還要幾毫秒才吃得下這一種，0 是現在就可以 */
const petWait=(t,k)=>Math.max(0,petTummy(t)+TREATS[k].f-100)/100*PET_HUNGRY;
const tummyBar=t=>{const v=Math.round(petTummy(t)),i=el('i');i.style.width=v+'%';return el('div',{className:'petBar tummy'},i,el('span',{textContent:`飽足度 ${v}%`}))};
const petGain=(t,k)=>Math.round(TREATS[k].x*(PETS[t].like===k?1.5:1));
async function petFeed(k){const t=petOut(me),o=petsOf(me);if(petBusy||!t||!o.s[k])return false;if(petWait(t,k)>0){if(petPageOpen())petMenu('吃得好飽，晚一點再餵吧。');return false}const top=o.p[t]>=PET_FULL,n=petGain(t,k),was=petLevel(o.p[t]);
 const ok=await petSave(v=>{v.s[k]--;v.p[t]=Math.min(PET_FULL,v.p[t]+n)}),lv=petLv(me,t);if(ok)petFill(t,petTummy(t)+TREATS[k].f);
 if(petPageOpen())petMenu(ok?(lv>was?`升到 ${lv} 級！${PET_GIFT[lv]||'打史萊姆更痛了'}`:top||!n?'好吃！肚子飽一點了':`好吃！成長值 +${n}`+(PETS[t].like===k?'，最喜歡這個了':'')):'沒有存到，請再試一次');return ok}
function petCall(t){nameAsk({title:'取名字',text:`大家站在你旁邊時看得到，最多 ${PLATE_LONG} 個字，免費。`,label:'名字',value:petsOf(me).n[t]||'',hold:PETS[t].n,acts:[['就叫這個',v=>petRename(t,v),'go']]})}
async function petRename(t,s){if(!Object.hasOwn(petsOf(me).p,t))return;const ok=await petSave(v=>{if(s)v.n[t]=s;else delete v.n[t]});toast(ok?`以後就叫${petName(me,t)}`:'名字沒有存到，請再試一次')}
async function petSwap(t){const ok=await petSave(v=>{v.o=t});if(ok)delete petAt[me];const s=!ok?'沒有存到，請再試一次':t==='none'?'寵物去休息了，按「商城」可以再帶出來':`${petName(me,t)}跟著你了`;if($('shop').open&&tab==='pet')petSay(s);else toast(s);return ok}

/* ───────── 右下角的「商城」 ───────── 專案主人：「右下角新增快捷鍵 商城 可以購買寵物零食」「商城也可以購買藥水」。按 K 或圓按鈕，不用走到櫃檯；
   荒地裡那個位置是第三招，所以不顯示按鈕；按 K 也不開，不然用鍵盤的人可以一直補攻擊藥，手機不行（一直喝，50 級大約多賺一成半）。mallButton 每一格由 landTick 呼叫 */
let mallTab='pet'; /* 停在上次看的那一頁 */
function openMall(){if(!playing||C||landPlan||S.z||open())return;if(outdoors())return toast('這裡有史萊姆，先離開荒地再逛商城');if(!shopLand&&!shopMall)counterTab=tab;shopLand=false;shopMall=true;tab=mallTab;petWord='';showShop();$('shelf').scrollTop=0}
function mallButton(){const on=playing&&!S.z&&!C&&!landPlan&&!open()&&!arrive&&!outdoors();if($('mallBtn').hidden===on)$('mallBtn').hidden=!on}
$('mallBtn').onclick=()=>{$('mallBtn').blur();openMall()};

/* ───────── 櫃檯的「寵物」 ───────── petSay 的字寫在這一頁上面，因為提示會被視窗蓋住 */
let petWord='',petNote=null;
function petSay(s){petWord=s;if(petNote)petNote.textContent=s}
/* 先問要不要買（專案主人：「購買寵物用品 要新增是否確定購買的選項」）。錢不夠、帶不下的不用問，直接說原因。
   開著不到 0.4 秒的不算，連點兩下才不會直接買下去 */
let askAt=0;
const petYes=(p,go)=>itemBtn(`確定購買，${p} 枚`,()=>{if(Date.now()-askAt<400)return;$('item').close();go()},'go');
const petLeft=p=>`要 ${p} 枚，你有 ${money} 枚，買完剩 ${money-p} 枚。`;
function petAskPage(what,p,pic,more,go){pic.className='px';pic.setAttribute('aria-hidden','true');itemPage({n:`買${what}？`,c:null},petLeft(p),[el('div',{className:'petCard'},pic),...more],[petYes(p,go)],'先不要');itemNow=null;$('itemClose').className='alt'}
function petAsk(t){const{n,p}=PETS[t];if(petBusy)return;if(money<p)return buyPet(t);askAt=Date.now();petAskPage(n,p,petShot(t,1),[],()=>buyPet(t));$('itemActs').children[0].focus()}
/* 零食和飼料可以選份數（專案主人：「購買寵物飼料的確認畫面 新增可以選擇份數」），最多到錢夠、帶得下的份數 */
const treatMax=k=>Math.min(TREAT_MOST-petsOf(me).s[k],Math.floor(money/TREATS[k].p));
function treatAsk(k){if(petBusy)return;if(treatMax(k)<1||!Object.keys(petsOf(me).p).length)return buyTreat(k);askAt=Date.now();treatPage(k,1);$('itemActs').children[0].focus()}
function treatPage(k,n){const q=TREATS[k],top=treatMax(k);n=clamp(n,1,Math.max(1,top));const btn=(text,to,label,on)=>{const b=itemBtn(text,()=>treatPage(k,to),on?'go':'alt');b.disabled=to<1||to>top;b.setAttribute('aria-label',label);return b};
 petAskPage(`${q.n} ${n} 份`,q.p*n,treatPic(k),[el('div',{className:'lots',role:'group'},btn('－',n-1,'少一份'),el('b',{textContent:`${n} 份`}),btn('＋',n+1,'多一份')),el('div',{className:'lots'},...[1,5,10].map(i=>btn(`${i} 份`,i,`買 ${i} 份`,i===n)))],()=>buyTreat(k,n));
 if(document.activeElement&&document.activeElement.disabled||document.activeElement===document.body)$('itemActs').children[0].focus()}
async function buyPet(t){const p=PETS[t].p;if(petBusy||Object.hasOwn(petsOf(me).p,t))return false;if(money<p){petSay(`還差 ${p-money} 枚，搭小貨車去打史萊姆賺錢吧`);return false}
 const ok=await petSave(v=>{v.p[t]=0;v.o=t},p);if(ok)delete petAt[me];petSay(ok?`${PETS[t].n}跟你回家了！走到旁邊可以摸摸、取名字`:'沒有成功，錢已經還給你，請再試一次');return ok}
async function buyTreat(k,n=1){const q=TREATS[k],o=petsOf(me),p=q.p*n;if(petBusy)return false;if(!Object.keys(o.p).length){petSay('先帶一隻寵物回家，再買零食');return false}
 if(o.s[k]+n>TREAT_MOST){petSay(`${q.n}最多帶 ${TREAT_MOST} 份`);return false}if(money<p){petSay(`還差 ${p-money} 枚，搭小貨車去打史萊姆賺錢吧`);return false}
 const ok=await petSave(v=>{v.s[k]+=n},p);petSay(ok?`買了 ${n} 份${q.n}，現在有 ${petsOf(me).s[k]} 份`:'沒有成功，錢已經還給你，請再試一次');return ok}
const petTreats={},petTreat=k=>petTreats[k]??=treatPic(k); /* 泡泡裡的圖，每種只畫一次 */
function treatPic(k){const[c,g]=mk(20,18),r=rect(g);if(k==='a'){r(3,3,14,12,INK);r(4,4,12,10,'#d99a55');r(4,4,12,2,'#f0c080');for(const[x,y]of[[6,7],[11,6],[8,11],[13,10]])r(x,y,2,2,'#7a4522')}
 else if(k==='b'){r(2,6,13,7,INK);r(3,7,11,5,'#9fb4c8');r(3,7,11,2,'#dfe9f2');r(14,4,4,4,INK);r(14,11,4,4,INK);r(14,7,3,5,INK);r(15,5,2,2,'#9fb4c8');r(15,12,2,2,'#9fb4c8');r(4,8,2,2,INK)}
 else if(k==='d'){r(2,8,16,9,INK);r(3,9,14,7,'#5fa8ec');r(3,9,14,1,'#b0dcff');r(4,4,12,5,INK);for(const[x,y]of[[5,6],[8,5],[11,5],[14,6],[6,7],[9,7],[12,7]])r(x,y,2,2,(x+y)%2?'#c98a4b':'#a5682f');r(8,11,4,3,'#fff6dc')}
 else{r(2,3,16,13,INK);r(3,4,14,3,'#dfe3ea');r(3,8,14,7,'#c9484f');r(3,8,14,1,'#ef8f8a');r(7,9,6,5,'#fbf0d2');r(8,10,4,2,'#8a5d39');r(8,4,4,1,'#8e98a3')}return c}
function petShelf(e){const o=petsOf(me),mine=Object.keys(o.p),left=Object.keys(PETS).filter(t=>!mine.includes(t)),group=(...c)=>el('div',{className:'goods'},...c);
 petNote=el('p',{className:'potionNote',textContent:petWord||'寵物會跟著你走，還會幫你打你打過的史萊姆。吃零食就會升級，升級後打得更痛，也會拿到配件。太久沒餵會一直叫，也不幫忙打。'});petNote.setAttribute('role','status');e.append(petNote);
 if(mine.length){const who=[el('h3',{textContent:'我的寵物，點一下換誰出門'}),group(...mine.map(t=>tile(petShot(t,petLevel(o.p[t]),t===o.o?0:4),`${petName(me,t)} Lv.${petLevel(o.p[t])}`,t===o.o?'跟著你':'休息中',()=>petSwap(t===o.o?'none':t),t===o.o)))],food=[
  el('h3',{textContent:'零食和飼料，走到寵物旁邊就能餵'}),group(...Object.entries(TREATS).map(([k,q])=>{const like=mine.filter(t=>PETS[t].like===k).map(t=>petName(me,t));const b=tile(treatPic(k),`${q.n}，有 ${o.s[k]} 份`,q.p,()=>treatAsk(k));b.append(el('span',{className:'hint',style:'margin:0',textContent:like.length?`${like.join('、')}最喜歡`:q.x?`成長值 ${q.x}`:`只會飽，+${q.f}%`}));return b}))];e.append(...(shopMall?[...food,...who]:[...who,...food]))} /* 商城把零食排在最前面 */
 if(left.length)e.append(el('h3',{textContent:mine.length?'再帶一隻回家':'帶一隻回家'}),group(...left.map(t=>{const b=tile(petShot(t,1),PETS[t].n,PETS[t].p,()=>petAsk(t));b.append(el('span',{className:'hint',style:'margin:0',textContent:petHitText(t,1)}));return b})))}
