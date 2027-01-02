'use strict';
/* ───────── 偷菜 ─────────
   別人的作物熟了還沒收，走過去可以偷一份，放進自己的材料。田主收成一份都不會少（專案主人：「改成完全不影響朋友」），
   但是每壟能偷的份數有限，不然材料會拿不完：
   一壟 4、6 份的最多被偷 1 份，8、10 份的最多 2 份（不同的人各一份，同一個人每次種下只能偷一次）。
   第一批（任務用的）和示範田不能偷；自己要先交完第一批米才能偷，任務才不會亂掉。
     W.loot[田主].r0.s0 = {k 誰偷的, at 那一壟種下的時間}，只有 s0、s1 兩個位置（規則也寫了一份）。換了新作物，舊的自動失效
   偷到的和自己的材料同一次寫入；兩個人同時搶同一個位置，雲端只收先到的 */
const LOOT_SLOTS=['s0','s1'];
const lootMost=c=>CROPS[c].till?0:clamp(CROPS[c].get>>2,1,LOOT_SLOTS.length);
/* 這一次種下之後被誰偷過 */
const lootBy=(k,i,row=rowOf(k,i))=>row&&k!=='demo'?LOOT_SLOTS.map(s=>obj(obj(obj(W.loot[k])['r'+i])[s])).filter(o=>isAccount(o.k)&&o.at===row.at).map(o=>o.k).slice(0,lootMost(row.c)):[];
function canLoot(k,i,row=rowOf(k,i)){if(!row||!isAccount(k)||k===me||farmOf(me).q<5||rowLeft(k,i,row)>0)return false;const by=lootBy(k,i,row);return by.length<lootMost(row.c)&&!by.includes(me)}
/* 收成、重新播種時一起清掉；沒有被偷過就不用多寫 */
const lootClear=i=>obj(W.loot[me])['r'+i]?{[`loot/${me}/r${i}`]:null}:{};
async function loot(k,i){const row=rowOf(k,i);if(!canLoot(k,i,row)){toast('慢了一步，已經不能偷了');return false}const{gives}=CROPS[row.c],had=farmOf(me).b[gives];
 if(had>=CROP_MOST){toast(`${cropStock(gives)}已經有 ${CROP_MOST} 份了，先用掉一些`);return false}
 const box=obj(obj(W.loot[k])['r'+i]),s=LOOT_SLOTS.find(s=>obj(box[s]).at!==row.at);
 if(!await farmSave({[`loot/${k}/r${i}/${s}`]:{k:me,at:row.at},[mine4('b',gives)]:had+1},false)){toast('沒有偷到，可能被收走了，再看一次');return false}
 farmPuff(k,i,'#f0cf62');fx.push({text:`+1 ${cropStock(gives)}`,color:'#fff1b0',x:S.x,y:S.y-50,vy:-12,life:1.8});toast(`從${nick(k)}的田偷到 1 份${cropStock(gives)}，對方的不會少`);return true}
