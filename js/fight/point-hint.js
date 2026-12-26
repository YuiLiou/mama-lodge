'use strict';
/* ───────── 加點提示 ─────────
   有點數沒加，左上角就有一顆按鈕，按了直接開加點畫面。
   每個帳號第一次有點數時，會在安全的時候自動打開一次；記在這支裝置（store 的 points），已經加過點的人不會再跳出來 */
const POINT_QUIET=1.2,POINT_HOLD=.9; /* 手停下來幾秒才自動打開、打開後幾秒內按什麼都不算 */
let pointSeen='',pointHoldTill=0,pointKnown='';
const pointsUsedEver=()=>used(me)>0||trainUsed(me)>0||KEYS.some(r=>{const o=obj(W.levels[levelKey(me,r)]);return(o.a|0)+(o.b|0)+(o.c|0)+(o.d|0)+(o.e|0)+(o.f|0)+(o.g|0)>0});
/* 這個帳號已經看過加點畫面了嗎。看過就記著，不用每一格都讀一次 */
function pointTaught(){if(pointKnown===me)return true;if(!obj(store.get().points)[me]&&!pointsUsedEver())return false;pointKnown=me;return true}
function pointTeach(){if(pointTaught())return;store.set({points:{...store.get().points,[me]:1}});pointKnown=me}
/* 現在自動打開會不會打擾：沒有在做別的事，手停下來了，附近也沒有史萊姆 */
const pointCalm=()=>playing&&!open()&&!C&&!landPlan&&!S.b&&!S.z&&!stirring()&&clock-touchedAt>=POINT_QUIET&&clock-swungAt>=POINT_QUIET&&clock-hurtAt>=CALM&&!(outdoors()&&around(SIGHT+24).length);
let touchedAt=0;for(const t of['keydown','keyup','pointerdown','pointerup'])addEventListener(t,()=>{touchedAt=clock},true);
function openPoints(){if(!playing||C||landPlan||S.z||open())return false;pointTeach();teamList();show('team');$('team').scrollTop=0;const e=$('folk').querySelector('.now');if(e)e.scrollIntoView({block:'nearest'});return true}
/* 每一格由 update 呼叫 */
function pointTick(){const a=spare(me),s=trainSpare(me),n=a+s,b=$('pointBtn'),m=a&&s?`升級了！能力 ${a} 點、技能 ${s} 點`:a?`升級了！可加 ${a} 點`:s?`技能點還有 ${s} 點`:'';if(stirring())touchedAt=clock;
 if(m!==pointSeen){pointSeen=m;b.textContent=m}b.hidden=!n||S.z||!!S.b;if(!n)return;
 if($('team').open)return pointTeach();
 if(!pointKnown||pointKnown!==me)if(pointCalm()&&!pointTaught()&&openPoints())pointHoldTill=clock+POINT_HOLD}
$('pointBtn').onclick=openPoints;
/* 剛自動打開的那一瞬間，連點的手還沒停，按到什麼都不算 */
for(const t of['click','keydown'])$('team').addEventListener(t,e=>{if(clock<pointHoldTill){e.preventDefault();e.stopImmediatePropagation()}},true);
