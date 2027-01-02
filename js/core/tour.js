'use strict';
/* ───────── 新手目標 ─────────
   進門後左上角的小框，六個目標照順序來。做到哪裡記在這支裝置（store 的 tour，每個帳號分開），不傳到雲端，也不給錢和經驗。
   第一次在這支裝置登入時，先從雲端的等級、家具、加點推出已經做過的事；TOUR_OLD 級以上，或前三件都做過的人，直接當成老玩家不顯示。
   坐船沒有記在雲端，只能看這支裝置逛過的景點；伊達邵看有沒有吃過那裡的東西；換裝置時升過級的、用過加點的，都當成用過特殊技能。按掉之後，可以從「線上」名單或 H 說明再打開 */
const TOUR_KILLS=3,TOUR_OLD=4;
const pierMid=()=>({x:(PIER.x+PIER.w/2)*T,y:(PIER.y+PIER.h/2)*T});
const cheapest=()=>Math.min(...Object.values(GOODS).filter(q=>!q.own&&!q.only).map(q=>q.p));
/* t 目標、spot 要去哪裡（不用走路就是 null）、how 一句怎麼做。要坐船的用 way 現問（lake/trip.js），回傳 spot、how 那些 */
const wildHow=()=>near&&near.truck==='farm'?`按${touch?'「搭車去打怪」':'空白鍵'}`:placeOf(me)==='camp'?'往南走進荒地':placeOf(me)==='lodge'?touch?'拖曳畫面，往南出大門':'方向鍵走路，往南出大門':'跟著箭頭，搭小貨車過去';
const skillHow=()=>`靠近史萊姆，按${touch?'右下角的':' 1 放'}「${SKILL[roleOf(me)][0][0]}」`; /* 第一招一開始就會 */
const TOUR=[
 {id:'slime',t:`打倒 ${TOUR_KILLS} 隻史萊姆`,spot:truckWay,how:()=>!outdoors()?wildHow():tourMine().kills?skillHow():`靠近牠，按住${touch?'圓鈕':'空白鍵'}`},
 {id:'skill',t:'放一次特殊技能',spot:truckWay,how:()=>outdoors()?skillHow():wildHow()},
 {id:'buy',t:'買一件家具擺好',spot:()=>money<cheapest()?truckWay():counterSpot(),how:()=>money<cheapest()?'錢不夠，先打史萊姆':near&&near.word==='買東西'?`按${touch?'「買東西」':'空白鍵'}，挑一件`:'跟著箭頭，找玄關的櫃檯'},
 {id:'point',t:'用掉第一個加點',spot:()=>spare(me)?null:truckWay(),how(){if(spare(me))return touch?'按上面的黃色按鈕':'按 C，或上面的黃色按鈕';const{got,need}=xpStep();return`打史萊姆，還差 ${need-got} 經驗`}},
 {id:'boat',t:'坐一次船',spot:pierMid,how:()=>onPier()?`走到船邊，按${touch?'「坐船」':'空白鍵'}`:'跟著箭頭，到水社碼頭'},
 {id:'ita',t:ITA_GO,sail:true,way:()=>itaWay()}
];
/* 這個帳號的紀錄：kills 打倒幾隻、did 做過哪些、off 按掉了。第一次問的時候才從 store 讀 */
let tourBook=null,tourCheer=null;
function tourMine(){if(tourBook&&tourBook.k===me)return tourBook;const was=obj(store.get().tour)[me],o=obj(was),b=tourBook={k:me,kills:clamp(o.kills|0,0,TOUR_KILLS),did:{...obj(o.did)},off:!!o.off,farmOff:!!o.farmOff};tourCheer=null;
 const xp=Math.max(...KEYS.map(r=>cloudXp(levelKey(me,r))));
 if(xp>=xpFor(1))b.did.slime=1;if(Object.values(W.made).some(q=>q&&q.k===me))b.did.buy=1;if(pointsUsedEver())b.did.point=1;if(Object.keys(sightsSeen()).length)b.did.boat=1;if(STALLS.some(s=>s.place==='ita'&&s.food&&s.food.some(i=>tasted()[i])))b.did.ita=1;if(b.did.slime&&(!was||b.did.point))b.did.skill=1;
 if(!was&&(xp>=xpFor(TOUR_OLD-1)||b.did.slime&&b.did.buy&&b.did.point))b.off=true;tourSave();return b}
function tourSave(){const{k,kills,did,off,farmOff}=tourBook;store.set({tour:{...store.get().tour,[k]:{kills,did,...(off?{off:1}:{}),...(farmOff?{farmOff:1}:{})}}})}
/* 現在的目標；全部做完就沒有。新帳號先做農會的前五個任務（farm/quests.js），收成第一批米之後接上面六個，最後才是農會剩下的。
   等第一批米長大時，先帶去坐船吃茶葉蛋、逛伊達邵（lake/trip.js）。接了農會的小工作（farm/chores.js）就先顯示那一件；湖邊的人託的事（lake/errand.js）也是，兩個都有就先顯示後來接的。
   off 是不看這六個（老玩家一開始就是），farmOff 是連農會的也按掉了 */
const tourOld=()=>{const q=TOUR.find(q=>!tourMine().did[q.id]);return q&&q.way?{...q,...q.way()}:q};
function tourGoal(){const c=choreGoal(),e=errandGoal();if(e&&(!c||e.errand.first))return e;if(c)return c;const b=tourMine(),f=tripGoal()||farmGoal(),o=tourOld();return b.off?b.farmOff?o||f||undefined:f||o:f&&f.farm<5?f:o||f||undefined}
/* 看不看得到：不看新手目標的人，只有農會的任務還會出現 */
const tourOn=()=>{const b=tourMine();return!!choreGoal()||!!errandGoal()||!b.off||!b.farmOff&&!!farmGoal()};
function tourDid(id){const b=tourMine(),now=tourGoal();if(b.did[id])return;b.did[id]=1;tourSave();if(!tourOn()||!now||now.id!==id)return;tourParty(now.t,b.off||tourOld()?'':'六個目標都完成了！')}
/* 慶祝一下。end 是整組都做完時說的話；農會的任務做完也用這個 */
function tourParty(t,end){tourCheer={t,end,left:end?5:2.6};
 fx.push({text:'目標完成！',color:'#fff1b0',x:S.x,y:S.y-58,vy:-9,life:2});if(!REDUCED)for(let i=0;i<20;i++){const a=i*.314;fx.push({c:['#f0c96d','#fff6d0','#9fe0c0'][i%3],x:S.x+Math.cos(a)*7,y:S.y-14+Math.sin(a)*6,vx:Math.cos(a)*62,vy:Math.sin(a)*48-14,g:70,life:.6+i%4*.08})}}
/* 打倒一隻（combat.js 的 down）。沒有輪到這個目標時也算 */
function tourKill(){const b=tourMine();if(b.did.slime)return;b.kills++;if(b.kills>=TOUR_KILLS)tourDid('slime');else tourSave()}
/* 給小地圖用：現在的目標在地圖上的哪裡（和 S.x、S.y 同單位），沒有要去的地方就是 null */
function guideSpot(){if(!playing||!S||!tourOn())return null;const q=tourGoal();return q?truckVia(q.spot()):null}
/* 按掉、再打開 */
const tourHidden=()=>playing&&!tourOn()&&!!tourGoal();
function tourShow(on){tourMine().off=tourMine().farmOff=!on;tourCheer=null;tourSave();if(on){for(const d of['team','help'])if($(d).open)$(d).close()}else toast(touch?'要再看，按左上角的「線上」':'要再看，按 H 打開說明')}
$('tourOff').onclick=()=>obj(tourGoal()).id==='errand'?errandJot({hide:1}):choreGoal()?choreJot({hide:1}):tourShow(false);$('helpTour').onclick=()=>tourShow(true);
const tourAgain=()=>tourHidden()?[el('button',{type:'button',className:'alt turnBtn tourAgain',textContent:'看新手目標',onclick:()=>tourShow(true)})]:[];

/* ── 箭頭 ── 沿著走得到的路指，不會指向牆壁。從目的地往外算每格幾步，家具會搬，所以每兩秒重算 */
let tourMap=null,tourMapAt=-9,tourMapFor=0;
function tourSteps(p){const i=at(p.x/T|0,p.y/T|0);if(tourMap&&tourMapFor===i&&clock-tourMapAt<2&&clock>=tourMapAt)return tourMap;
 const m=new Uint16Array(MW*MH).fill(65535),q=[i];m[i]=0;for(let n=0;n<q.length;n++)for(const d of[1,-1,MW,-MW]){const j=q[n]+d;if(j>=0&&j<m.length&&!solid[j]&&m[j]===65535){m[j]=m[q[n]]+1;q.push(j)}}
 tourMapFor=i;tourMapAt=clock;return tourMap=m}
/* 往哪個方向走（度數，0 是右邊、90 是下面）；已經到附近或走不到就是 null */
function tourTurn(p){if(!p)return null;const m=tourSteps(p);let i=at(S.x/T|0,S.y/T|0);if(m[i]===65535||m[i]<2)return null;
 for(let n=0;n<4;n++){let best=i;for(const d of[1,-1,MW,-MW])if(m[i+d]<m[best])best=i+d;i=best}
 return Math.round(Math.atan2(((i/MW|0)+.5)*T-S.y,(i%MW+.5)*T-S.x)*4/Math.PI)*45}

/* ── 小框 ── 每一格由 update 呼叫 */
/* 出現在畫面上方的訊息，和怎麼看它現在有沒有顯示：真的碰到左邊這一欄時，這一欄先讓開。以後多了別的，在這裡加一個。頭上的泡泡也算，不然橫拿手機時會被蓋住 */
const SIDE_OWN=['partyBtn','pointBtn','giftBtn','tour','wanderBtn','wanderBar'];
const SIDE_SHY={toast:e=>e.className==='on',sight:e=>!e.hidden,landOut:e=>!e.hidden};
function sideShy(){const a=Object.keys(SIDE_SHY).map(id=>$(id)).filter((e,i)=>e&&Object.values(SIDE_SHY)[i](e));for(const k in BUB)if(!BUB[k].e.hidden)a.push(BUB[k].e);if(!a.length)return false;const own=SIDE_OWN.map(id=>$(id)).filter(e=>!e.hidden).map(e=>e.getBoundingClientRect());
 return a.some(e=>{const q=e.getBoundingClientRect();return own.some(b=>q.left<b.right+4&&q.right>b.left-4&&q.top<b.bottom+4&&q.bottom>b.top-4)})}
let tourSeen='',sideSeen=false;
function tourTick(dt){if(S.b)tourDid('boat');if(SLOTS.some((_,i)=>aura[auraId(me,i)]))tourDid('skill');if(used(me)||trainUsed(me))tourDid('point');itaTick(open()||!!C||!!landPlan||!!S.z);
 const b=tourMine(),q=tourGoal(),busy=open()||!!C||!!landPlan||!!S.z,shy=!busy&&sideShy();if(shy!==sideSeen){sideSeen=shy;$('leftSide').classList.toggle('shy',shy)}
 if(tourCheer&&!busy&&!shy&&(tourCheer.left-=dt)<=0)tourCheer=null;
 const on=!S.z&&(!!tourCheer||!!q&&tourOn()&&(!S.b||!!q.sail));$('tour').hidden=!on;if(!on||busy)return;
 const c=tourCheer,to=c?null:truckVia(q.spot()),turn=!to||(q.still?q.still():q.id==='boat'?onPier():outdoors()&&wildAt(to.x,to.y))?null:S.b?tripTurn(q.to):tourTurn(to),text=c?c.end||`完成：${c.t}`:q.t,count=!c&&q.id==='slime'?`${b.kills}／${TOUR_KILLS}`:!c&&q.chore?`${q.chore.n}／${q.chore.all}`:'',how=c?c.end?'自由玩吧，南邊還能蓋房子':'做得好！':to&&to.back?'跟著箭頭，搭小貨車回農村':q.how(),key=[text,count,how,turn].join();
 if(key===tourSeen)return;tourSeen=key;$('tourText').textContent=text;$('tourHow').textContent=how;$('tour').classList.toggle('yes',!!c);$('tourOff').hidden=!!c;
 const a=$('tourArrow');a.hidden=turn===null;if(turn!==null)a.style.transform=`rotate(${turn}deg)`;
 $('tourPips').replaceChildren(...((c||q).chore||(c||q).errand?[]:q&&q.farm!==undefined?QUESTS.map((_,i)=>el('i',{className:i<q.farm?'on':i===q.farm?'now':''})):TOUR.map(g=>el('i',{className:b.did[g.id]?'on':q&&g.id===q.id?'now':''}))),count)}
