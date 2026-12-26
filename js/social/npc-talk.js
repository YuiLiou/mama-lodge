'use strict';
/* ───────── NPC 的對話框 ─────────
   在畫面下方，一次只說一句：字一個一個出來，說完等玩家按空白鍵（Enter、E、點畫面都可以）才換下一句；
   字還沒跑完就按，先把這一句顯示完。關掉（Esc）就是沒聽完，done 不會執行 */
const NPC_PACE=24; /* 一秒幾個字 */
const npcCut=s=>s.match(/.+?(?:[。！？]+」?|$)/g)||[]; /* 一段話切成一句一句 */
let npcTalk=null; /* {all:[{r 角色（櫃檯人員是 STAFF，旁白是 null）, name, text}], i 第幾句, n 出來幾個字, done 全部聽完要做的事} */
/* list 是 [[角色、STAFF 或 null, 名字, 一段話], …] */
function npcSay(list,done){const all=list.flatMap(([r,name,s])=>npcCut(s).map(text=>({r,name,text})));if(!all.length)return;
 npcTalk={all,i:-1,n:0,done};npcTurn();if(!$('npcTalk').open)show('npcTalk');$('npcNext').focus()}
function npcTurn(){const o=npcTalk,l=o.all[++o.i],last=o.i===o.all.length-1,i=$('npcFace');o.n=REDUCED?l.text.length:0;
 i.hidden=!l.r;if(l.r)i.src=l.r===STAFF?staffFace():FACE[l.r].src;$('npcName').textContent=l.name;$('npcNext').setAttribute('aria-label',last?'說完了':'下一句');npcPaint()}
/* 還沒說到的字先透明地佔好位置，對話框才不會跳來跳去。這一句說完，右下角才出現 ▼ */
function npcPaint(){const{all,i,n}=npcTalk,s=all[i].text;$('npcText').textContent=s.slice(0,n|0);$('npcRest').textContent=s.slice(n|0);$('npcNext').className=n<s.length?'':'ready'}
function npcNext(){const o=npcTalk;if(!o)return;const len=o.all[o.i].text.length;
 if(o.n<len){o.n=len;npcPaint()}else if(o.i<o.all.length-1)npcTurn();else{npcTalk=null;$('npcTalk').close();if(o.done)o.done();return}
 $('npcNext').focus()}
/* 每一格由 update 呼叫 */
function npcTick(dt){const o=npcTalk;if(!o)return;if(!$('npcTalk').open){npcTalk=null;return}
 const len=o.all[o.i].text.length;if(o.n<len){o.n=Math.min(len,o.n+dt*NPC_PACE);npcPaint()}}
$('npcTalk').onclick=npcNext;
MENUS.push('npcTalk');
