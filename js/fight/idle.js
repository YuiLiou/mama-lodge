'use strict';
/* ───────── 發呆 ─────────
   在院子裡連續 DOZE 秒沒有任何操作，史萊姆就不再撲過來，也咬不到；一有操作馬上恢復正常。
   只看自己這支裝置，不用傳到雲端。不能拿來占便宜：發呆時 strike（slimes.js）打不到史萊姆，回血照原本的規則。
   按著攻擊鈕、方向鍵或搖桿不放，都算有在操作 */
const DOZE=10;
let stirredAt=0,hiddenAt=0; /* 上次有操作的時間（clock）、畫面被收起來的時間 */
const stirring=()=>held||keys.size>0||joy.id!==null||Math.hypot(joy.x,joy.y)>.15;
const dozing=()=>playing&&!!S&&!S.z&&clock-stirredAt>=DOZE&&!stirring()&&outdoors();
const stir=()=>{stirredAt=clock};
/* 每一格由 fight 呼叫。不在院子、開著視窗、手上有東西時本來就咬不到，回到院子再重新數 */
function dozeTick(){if(stirring()||open()||C||landPlan||S.z||!outdoors())stir()}
for(const t of['keydown','pointerdown'])addEventListener(t,stir,true);
/* 切到別的分頁或鎖螢幕時遊戲是停住的，不會被咬。離開超過 DOZE 秒才回來，先當作還在發呆，碰一下畫面才開始 */
function dozeAway(hidden){if(hidden){hiddenAt=Date.now();held=false;keys.clear();stickOff()}else if(hiddenAt&&Date.now()-hiddenAt>=DOZE*1000)stirredAt=clock-DOZE}
document.addEventListener('visibilitychange',()=>{if(playing)dozeAway(document.hidden)});
