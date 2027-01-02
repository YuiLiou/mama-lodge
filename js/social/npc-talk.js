'use strict';
/* ───────── NPC 的對話框 ─────────
   在畫面下方，一次只說一句：字一個一個出來，說完等玩家按空白鍵（Enter、E、點畫面都可以）才換下一句；
   字還沒跑完就按，先把這一句顯示完。關掉（Esc）就是沒聽完，done 不會執行。
   npcAsk 最後一句說完會出現選項，像 RPG 一樣用選的 */
const NPC_PACE=24; /* 一秒幾個字 */
const npcCut=s=>s.match(/.+?(?:[。！？]+」?|$)/g)||[]; /* 一段話切成一句一句 */
const NPC_FACE={[STAFF]:()=>staffFace(),[DRIVER]:driverFace,[CLERK]:clerkFace,...Object.fromEntries(Object.keys(LAKE_FOLK).map(id=>['~'+id,()=>lakeFace(id)]))}; /* 角色以外的 NPC：{代號: 回傳頭像網址的函式}，新的加在這裡 */
let npcTalk=null; /* {all:[{r 角色（櫃檯人員是 STAFF，旁白是 null）, name, text}], i 第幾句, n 出來幾個字, done 全部聽完要做的事} */
/* list 是 [[角色、STAFF 或 null, 名字, 一段話], …] */
/* acts 是 [[選項, 選了要做的事（可以不填）], …]，一開始停在第一個，不用動方向鍵（專案主人決定的），
   所以把「要」放第一個、「先不要」放最後；會弄丟東西的選項（像換一件工作）不能放第一個 */
const NPC_HOLD=250; /* 選項剛出來的這幾毫秒按了不算，一路連按空白鍵才不會還沒看到問題就答應 */
const npcAsk=(list,acts)=>npcSay(list,null,acts);
function npcSay(list,done,acts=null){const all=list.flatMap(([r,name,s])=>npcCut(s).map(text=>({r,name,text})));if(!all.length)return;
 npcTalk={all,i:-1,n:0,done,acts,asked:false};$('npcActs').hidden=true;$('npcActs').replaceChildren();$('npcNext').hidden=false;npcTurn();if(!$('npcTalk').open)show('npcTalk');$('npcNext').focus()}
function npcTurn(){const o=npcTalk,l=o.all[++o.i],last=o.i===o.all.length-1,i=$('npcFace');o.n=REDUCED?l.text.length:0;
 i.hidden=!l.r;if(l.r)i.src=NPC_FACE[l.r]?NPC_FACE[l.r]():FACE[l.r].src;$('npcName').textContent=l.name;$('npcNext').setAttribute('aria-label',last?'說完了':'下一句');npcPaint()}
/* 還沒說到的字先透明地佔好位置，對話框才不會跳來跳去。這一句說完，右下角才出現 ▼ */
function npcPaint(){const{all,i,n}=npcTalk,s=all[i].text;$('npcText').textContent=s.slice(0,n|0);$('npcRest').textContent=s.slice(n|0);$('npcNext').className=n<s.length?'':'ready';if(n>=s.length&&i===all.length-1&&npcTalk.acts&&!npcTalk.asked)npcPick()}
/* 說完了，把選項排出來 */
function npcPick(){const o=npcTalk,t=Date.now();o.asked=true;const all=o.acts.map(([text,fn])=>el('button',{type:'button',className:'alt',textContent:text,onclick(e){if(e)e.stopPropagation();if(npcTalk!==o||e&&Date.now()-t<NPC_HOLD)return;npcTalk=null;$('npcTalk').close();if(fn)fn()}}));$('npcNext').hidden=true;$('npcActs').replaceChildren(...all);$('npcActs').hidden=false;all[0].focus()}
function npcNext(){const o=npcTalk;if(!o||o.asked)return;const len=o.all[o.i].text.length;
 if(o.n<len){o.n=len;npcPaint()}else if(o.i<o.all.length-1)npcTurn();else if(!o.acts){npcTalk=null;$('npcTalk').close();if(o.done)o.done();return}
 if(npcTalk&&!npcTalk.asked)$('npcNext').focus()}
/* 每一格由 update 呼叫 */
function npcTick(dt){const o=npcTalk;if(!o)return;if(!$('npcTalk').open){npcTalk=null;return}
 const len=o.all[o.i].text.length;if(o.n<len){o.n=Math.min(len,o.n+dt*NPC_PACE);npcPaint()}}
$('npcTalk').onclick=npcNext;
MENUS.push('npcTalk');
