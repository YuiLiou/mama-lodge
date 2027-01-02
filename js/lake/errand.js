'use strict';
/* ───────── 湖邊的人請你跑腿 ─────────
   攤子的老闆頭上有「！」就是有事要幫忙。和農會的小工作（farm/chores.js）不一樣：這裡是去看、去數、去問，再回來告訴對方。
   一次一件，每個人一天一件；做完請你吃一樣東西（當場吃掉，不是錢），再給 CHORE_PAY 點（專案主人要求的，和農會的小工作一樣多），第一次會在集章本蓋章。
   點數記在 farms 的 x，規則要有田才收，所以還沒領田的人只有吃的。
   其他的都記在這支裝置（store 的 errand，每個帳號分開）：{now 正在做的, day 哪一天, done 今天做過誰的}。
   now 是 {id 誰的, a 今天的答案是第幾個, saw 看到幾隻／問到了／放好了, first 左上角先顯示這一件, hide 按掉了} */
/* kind：bring 帶東西來、count 去數、ask 去問 to、put 放到某個地方。
   ask 怎麼拜託、back 回來時怎麼問、thanks 道謝、treat 請吃什麼。每句最多 40 字，不推測性別，不寫價錢 */
const ERRANDS={
 eggs:{t:'送一份米給阿嬤',kind:'bring',say:'滷蛋配白飯最對味，可是米缸見底了。拿一份你種的米來，阿嬤請你吃蛋，好不好？',back:'米帶來了嗎？',thanks:'這米粒又白又胖，一看就知道有人認真澆水。來，這顆給你。',treat:'egg'},
 giftlake:{t:'數島上的白鷺鷥',kind:'count',at:'lalu',of:egretsUp,say:'我想畫一張新的明信片，可是走不開。幫我去拉魯島，數一數岸邊停了幾隻白鷺鷥好嗎？',there:'數數看，島的岸邊停了幾隻白鷺鷥？記好再回去說。',back:'你回來了！今天島上停了幾隻白鷺鷥？',thanks:'好，我把每一隻都畫進去。走了這麼遠，喝碗熱豆花再走。',treat:'douhua'},
 snacks:{t:'去問阿嬤滷鍋的祕方',kind:'ask',to:'eggs',say:'我滷的東西總是少一味。幫我去玄光寺問問阿嬤，滷鍋裡要多放什麼才香，好嗎？',
  tell:[['多放香菇','回去說，香菇要多放，味道才會厚。'],['多放茶葉','茶葉再抓一把，湖邊山上採的最好。'],['多滷一個晚上','沒有祕方啦，就是多滷一個晚上。']],back:'問到了嗎？阿嬤怎麼說？',thanks:'原來是這樣，我今晚就試！剛烤好的麻糬，你拿去吃。',treat:'mochi'},
 mushroom:{t:'送香菇到湖畔平台',kind:'put',at:[49,56.6],say:'有位老朋友每天去民宿那邊的湖畔平台看湖。幫我把這串香菇放在長椅上，好嗎？',there:'香菇放在長椅上了，還冒著煙。回去跟老闆說一聲。',back:'香菇送到了嗎？',thanks:'太好了，看湖就是要配熱的。這串是你的。',treat:'shroom'},
 tea:{t:'數水蛙頭的青蛙',kind:'count',at:'frogs',of:frogsUp,say:'每天泡茶前，我都想知道湖水多高。幫我坐船去水蛙頭，看看今天露出幾隻青蛙好嗎？',there:'靠近一點數數看，露出水面的青蛙有幾隻？記好再回去說。',back:'水蛙頭今天露出幾隻青蛙？',thanks:'那我就知道水多高了。來，這杯剛泡好。',treat:'blacktea'},
 cafe:{t:'去問燈籠的顏色',kind:'ask',to:'giftstreet',say:'我們想在門口掛一盞燈籠。幫我去伊達邵的燈籠街問問老闆，掛什麼顏色好？',
  tell:[['橘色','掛橘色的吧，看起來最暖。'],['黃色','黃色最好，晚上最亮。'],['紅色','紅色，坐在船上遠遠就看得到。']],back:'問到了嗎？燈籠要掛什麼顏色？',thanks:'好，我這就去訂一盞。這杯拿鐵請你，慢慢喝。',treat:'latte'}
};
const ERRAND_MISS='咦，好像不太對。沒關係，再去確認一次吧。';

/* ── 記錄 ── */
const errandNote=()=>obj(obj(store.get().errand)[me]),errandSave=v=>store.set({errand:{...store.get().errand,[me]:{...errandNote(),...v}}});
function errandNow(){const o=obj(errandNote().now);return typeof o.id==='string'&&Object.hasOwn(ERRANDS,o.id)?o:null}
const errandJot=v=>errandSave({now:{...errandNow(),...v}});
const errandDone=id=>errandNote().day===farmDay()&&!!obj(errandNote().done)[id];
/* 這個人現在有沒有事要拜託。阿嬤要的米，交完第一批米之後才問，不然會搶走農會要的 */
const errandFree=id=>Object.hasOwn(ERRANDS,id)&&!errandNow()&&!errandDone(id)&&(ERRANDS[id].kind!=='bring'||farmOf(me).q>=CHORE_FROM);
const errandReady=(o=errandNow())=>!!o&&(ERRANDS[o.id].kind==='bring'?farmOf(me).b.rice>0:!!o.saw);
/* 這一攤現在和跑腿有什麼關係：want 有事要拜託、back 等你回來說、ask 要去問的人、wait 還在等你，都沒有就是空白 */
function errandAt(id){const o=errandNow();if(!o)return errandFree(id)?'want':'';if(o.id===id)return errandReady(o)?'back':'wait';return ERRANDS[o.id].to===id&&!o.saw?'ask':''}

/* ── 對話 ── stalls.js 的 stallGreet 會問：回傳要多的選項；整段都換掉的話，直接說完回傳 null */
function errandActs(s){const at=errandAt(s.id),o=errandNow(),shop=[s.word,()=>openStall(s)];
 if(at==='want')return[['需要幫忙嗎',()=>errandOffer(s.id)]];
 if(at==='wait')return[['這件先不做',()=>{errandSave({now:null});lakeSay(s.id,'沒關係，有空再說。')}]];
 if(at==='ask'){lakeAsk(s.id,`${LAKE_FOLK[o.id].n}託你來的嗎？`,[['問問看',()=>{errandJot({saw:1});lakeSay(s.id,errandTell(o)[1])}],shop,['先不用']],0);return null}
 if(at==='back'){lakeAsk(s.id,ERRANDS[o.id].back,[...errandReplies(o).map(([text,ok])=>[text,()=>ok?errandEnd(o.id):errandMiss(o.id)]),['等一下再說']],0);return null}
 return[]}
const errandTell=o=>{const a=ERRANDS[o.id].tell;return a[(o.a|0)%a.length]};
/* 回來要怎麼回答：[說的話, 對不對]。數東西的時候給三個連著的數字，對的那個不會都在中間 */
function errandReplies(o){const q=ERRANDS[o.id];if(q.kind==='bring')return[['給阿嬤一份米',true]];if(q.kind==='put')return[['放在長椅上了',true]];
 if(q.kind==='ask')return q.tell.map((t,i)=>[t[0],i===(o.a|0)%q.tell.length]);const from=Math.max(1,o.saw-(o.a|0)%3);return[0,1,2].map(i=>[`${from+i} 隻`,from+i===o.saw])}
const errandPay=()=>farmOf(me).q>0?CHORE_PAY:0;
function errandOffer(id){lakeAsk(id,ERRANDS[id].say,[['好，我去',()=>errandTake(id)],['下次吧']])}
function errandTake(id){if(!errandFree(id))return;errandSave({now:{id,a:chance(farmDay()*9+Object.keys(ERRANDS).indexOf(id),whoNo(me)+211)*3|0,first:1}});errandCard=-9;toast(`${ERRANDS[id].t}，${errandPay()?`做完有 ${errandPay()} 點。`:''}跟著左上角的目標走`)}
function errandMiss(id){errandJot({saw:0});lakeSay(id,ERRAND_MISS)}
let errandBusy=false;
async function errandEnd(id){const o=errandNow(),q=ERRANDS[id];if(errandBusy||!o||o.id!==id||!errandReady(o))return false;
 /* 點數和米同一次寫入，沒存到就還在手上 */
 const pay=errandPay(),map={...(q.kind==='bring'?spend({rice:1}):{}),...(pay?{[mine4('x')]:farmOf(me).x+pay}:{})};
 if(Object.keys(map).length){errandBusy=true;const ok=await farmSave(map);errandBusy=false;if(!ok)return false}
 errandSave({now:null,day:farmDay(),done:{...(errandNote().day===farmDay()?obj(errandNote().done):{}),[id]:1}});const first=sealAdd(folkSeal(id));tourParty(q.t,'');tourCheer.chore=1;
 npcSay([['~'+id,LAKE_FOLK[id].n,q.thanks]],()=>{if(playing&&!S.z)toast((pay?`拿到 ${pay} 點！`:'')+`吃了${FOODS[q.treat].n}。`+eatFood(q.treat)+(first?`，${sealNote()}`:''))});return true}

/* ── 走到了 ── 每一格由 boat.js 的 boatTick 呼叫。數的時候一直記最後看到的數量，漲水了也不會說錯 */
const errandHere=(o,q=ERRANDS[o.id])=>q.kind==='count'?sightNow===q.at||placeOf(me)===q.at:q.kind==='put'&&!S.b&&Math.hypot(S.x/T-q.at[0],S.y/T-q.at[1])<1.9;
let errandCard=-9; /* 還沒說的話：走到的時候剛好有別的卡片，就等它收起來 */
function errandTick(){if(!playing)return;const o=errandNow();if(!o||!errandHere(o)){errandCard=-9;return}const q=ERRANDS[o.id],saw=q.kind==='put'?1:q.of();if(o.saw!==saw)errandJot({saw});
 if(errandCard<0&&cardFree()){errandCard=clock;placeCard(q.t,q.there,'','low',6)}}

/* ── 左上角的目標 ── */
const stallSpot=id=>{const{at:[x,y]}=STALLS.find(s=>s.id===id);return()=>({x:x*T,y:y*T})},stallDock=id=>Math.max(0,DOCK_LAND.findIndex(a=>a.includes(STALLS.find(s=>s.id===id).place)));
function errandWay(o){const q=ERRANDS[o.id],go=(id,how)=>shoreWay(stallDock(id),stallSpot(id),()=>near&&near.stall===id?`按${touch?`「${near.word}」`:'空白鍵'}`:how);
 if(errandHere(o))return{spot:()=>null,how:()=>q.kind==='count'?'數好了就回去說':'放好了，回去說一聲'};
 if(errandReady(o))return go(o.id,`回去找${LAKE_FOLK[o.id].n}`);
 if(q.kind==='bring')return shoreWay(0,()=>rowSpot(riceRow()),()=>'先種一批米，收一份帶來');
 if(q.kind==='ask')return go(q.to,`去找${LAKE_FOLK[q.to].n}`);
 if(q.kind==='put')return shoreWay(0,()=>({x:q.at[0]*T,y:q.at[1]*T}),()=>'在湖畔步道中間的平台');
 return shoreWay(q.at==='lalu'?3:q.at,()=>({x:70.5*T,y:37.5*T}),()=>'繞著島數一數')}
function errandGoal(){const o=errandNow();return o&&!o.hide?{id:'errand',t:ERRANDS[o.id].t,errand:o,sail:true,...errandWay(o)}:null}
/* 後來又接了農會的小工作：先顯示那一件，做完再換回來（farm/chores.js 的 choreTake） */
const errandLater=()=>{if(errandNow())errandJot({first:0})};

/* ── 「！」 ── 有事要拜託是黃色，等你回去說是綠色。由 lake.js 的 lakeSky 畫 */
function errandMarks(g,r,cx,cy,t){if(!playing)return;for(const s of STALLS){const at=errandAt(s.id);if(!at||at==='wait')continue;const x=Math.round(s.tip[0]-cx)+13,y=Math.round(s.tip[1]-cy)-14+(Math.sin(t*3)>0?1:0);if(x<-12||y<-4||x>VW+12||y>VH+16)continue;
  const c=at==='want'?'#ffd15a':'#8fe0a8';r(x-5,y-8,11,14,INK);r(x-6,y-7,13,12,INK);r(x-5,y-7,11,12,c);r(x-2,y+6,5,2,INK);r(x-1,y+5,3,2,c);r(x-1,y-5,3,5,INK);r(x-1,y+1,3,2,INK)}}
