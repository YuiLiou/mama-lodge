'use strict';
/* ───────── 發亮的框 ─────────
   第一次用得到某個按鈕時，用黃色的框圈起來，旁邊寫一句「按這裡」。用過就不再出現，記在這支裝置（store 的 coach，每個帳號分開）。
     s0、s1、s2 三招各放過一次     point 加過能力點     train 強化過技能
   收到還沒看的禮物時也會框，每一份新的都框（看過沒有，看 lake/snacks.js 的 giftSeen）。
   框和字都按不到，不會擋住按鈕；樣式是 css/style.css 的 .coach，旁邊那句話放在 data-coach */
let coachBook=null;const coachMarks=new Map(),coachTip=(k,b)=>b?`${touch?'按這裡':`按 ${k}`}${b}`:touch?'按這裡':`按 ${k}`;
/* 這支裝置第一次看到這個帳號，而且已經 TOUR_OLD 級以上：老玩家，學會的都當成用過 */
function coachMine(){if(coachBook&&coachBook.k===me)return coachBook;const o=obj(store.get().coach)[me],did={...obj(o)};if(!o){if(levelOf(me)>=TOUR_OLD)UNLOCK.forEach((n,i)=>{if(levelOf(me)>=n)did['s'+i]=1});if(pointsUsedEver())did.point=did.train=1}return coachBook={k:me,did}}
function coachDid(id){const{did}=coachMine();if(did[id])return;did[id]=1;store.set({coach:{...store.get().coach,[me]:did}})}
function coachMark(e,tip){if(!e||coachMarks.get(e)===tip)return;coachMarks.set(e,tip);e.classList.toggle('coach',tip!==null);if(tip)e.dataset.coach=tip;else delete e.dataset.coach}
/* 每一格由 update 呼叫。要框哪些每次重新算，旁邊的字一次只寫一句，才不會疊在一起 */
function coachTick(){const{did}=coachMine();SLOTS.forEach((_,i)=>{if(aura[auraId(me,i)])coachDid('s'+i)});if(used(me))coachDid('point');if(trainUsed(me))coachDid('train');
 let told=false;SLOTS.forEach((e,i)=>{const on=!$('skills').hidden&&!did['s'+i]&&levelOf(me)>=UNLOCK[i]&&clock>=ready[i],tip=on&&!told?coachTip(i+1,`${touch?'':' '}放「${SKILL[roleOf(me)][i][0]}」`):'';if(on)told=true;coachMark(e.b,on?tip:null)});
 const gift=$('giftBtn').className.startsWith('go')&&!$('giftBtn').hidden,point=spare(me)&&!did.point||trainSpare(me)&&!did.train;
 coachMark($('pointBtn'),point?coachTip('C'):null);coachMark($('giftBtn'),gift?'按這裡打開':null);
 /* 打開加點畫面後，換框裡面的 +：先能力，再強化技能（重畫名單時是新的按鈕，所以用整個名單的樣式） */
 const e=$('folk'),now=spare(me)&&!did.point?'point':trainSpare(me)&&!did.train?'train':'';if(e.dataset.coach!==now)e.dataset.coach=now}
