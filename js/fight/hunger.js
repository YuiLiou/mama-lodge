'use strict';
/* ───────── 飽足度 ───────── 專案主人要求的：吃東西會飽，太餓會一直扣血。
   0 到 100，只有自己知道，和血量一起記在這支裝置（core/home.js 的 bodyNote），沒有寫到雲端。
   ・HUNGER.last 秒從全飽到全餓。沒在玩的時候不會餓：離線、倒下、自動閒晃、躺在床上、很久沒動（放著手機去忙）
   ・放招式會多餓一點（HUNGER.cast，第一、二、三招各扣多少），真的放出來才算；普通攻擊不扣，新手才不會還沒賺到錢就餓了
   ・HUNGER.low 以下算太餓：不會自己回血，還一直扣血，但是最少留 1 滴，不會直接餓倒。技能和補藥照樣補得到血
   ・倒下醒來至少有 HUNGER.wake，沒錢買吃的人才不會一直倒下
   ・每一種食物多飽看種類（lake/stalls.js 的 kind），越貴的種類越飽 */
const HUNGER={last:2700,low:20,warn:40,wake:35,drain:.01,still:60,cast:[.1,.3,.5]},FILL={drink:15,egg:25,bite:25,sweet:25,soup:40,snack:40,farm:40};
let belly=100,bellyTold=0,bellyLost=0,bellySeen='',bellyAt=0,bellyPos=''; /* bellyAt 是上次有在動的時間 */
const starving=()=>belly<=HUNGER.low,fillOf=id=>FILL[FOODS[id].kind];
function eatFill(id){belly=Math.min(100,belly+fillOf(id));bellyTold=starving()?2:belly<=HUNGER.warn?1:0;bellyLost=0;bellyBar();return`飽足度 ${Math.round(belly)}%`}
const bellyCast=slot=>{belly=Math.max(0,belly-HUNGER.cast[slot])};
/* 去哪裡吃：手邊有的先說 */
const foodHint=()=>giftsTo(me).length?'打開收到的禮物就有得吃':mealsOf().length?'背包裡有食物可以吃':FURN.some(myDish)?'你帶回去的食物還在，走過去就能吃':farmOf(me).q>=5?'去農會的廚房煮，或坐船到對岸買':money<FOODS.egg.p?'先打史萊姆賺一點錢，再坐船到對岸買':'從水社碼頭坐船，對岸有很多好吃的';
const bellyRest=()=>!!S.z||wandering(me)||!!bedOf(S)||clock-bellyAt>=HUNGER.still;
function bellyTick(dt){bellyBar();const pos=`${S.x|0}_${S.y|0}`;if(stirring()||open()||pos!==bellyPos){bellyAt=clock;bellyPos=pos}if(bellyRest())return;belly=Math.max(0,belly-dt*100/HUNGER.last);
 if(starving()&&hp>1){const was=hp;hp=Math.max(1,hp-full()*HUNGER.drain*dt);bellyLost+=was-hp;const n=Math.floor(bellyLost);if(n>=Math.max(1,full()*HUNGER.drain*5)){bellyLost-=n;fx.push({text:`肚子餓 -${n}`,color:'#ffb27a',x:S.x,y:S.y-54,vy:-10,life:1.4})}}
 const now=starving()?2:belly<=HUNGER.warn?1:0;if(now>bellyTold&&!toastT&&!open()&&!C&&!landPlan&&!arrive){bellyTold=now;toast((now>1?'太餓了，血會一直少！':'肚子有點餓了。')+foodHint())}}
/* 經驗條旁邊的飽足度。太餓會變紅、一閃一閃 */
function bellyBar(){const e=$('foodBar'),v=Math.round(belly),low=starving(),id=v+'_'+low;if(id===bellySeen)return;bellySeen=id;e.firstElementChild.style.width=v+'%';e.lastElementChild.textContent=`飽足 ${v}%`;e.classList.toggle('low',low);e.setAttribute('aria-label',`飽足度 ${v}%`+(low?'，太餓了，正在扣血':''))}
