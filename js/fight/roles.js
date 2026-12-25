'use strict';
/* ───────── 換角色 ─────────
   每個人都能扮成 11 個角色的任何一個，好幾個人用同一個也可以。人和角色的分別寫在 core/people.js 的 roleOf。
   雲端只在 people/人 多一個 r，是本人時不寫；等級存在哪裡寫在 levels.js */
/* 現在能不能換：空白代表可以，否則是原因 */
const roleBlock=()=>S.z?'醒來之後再換角色':C?'先把手上的家具放好再換':landPlan?'先蓋好房子再換':outdoors()?'回到屋裡或空地再換':'';

/* 某個人正在放的招式全部收掉，沒演完的結尾（爆炸、敲下去）也不會發生 */
function endSpells(k){for(const id in aura)if(aura[id].k===k)delete aura[id]}
/* 換好的那一瞬間，自己和別人的畫面都會跑一次。講到一半的對話也停掉，口氣才不會前後不同 */
function roleTurned(k){endSpells(k);if(cues.some(q=>q.k===k||q.o===k))stopTalk(k);const p=P[k],c=HUE[roleOf(k)];roll();if(REDUCED||!here(k))return;
 for(let i=0;i<20;i++){const a=i*.314;fx.push({c:i%3?c:'#fff',x:p.x+Math.cos(a)*7,y:p.y-14+Math.sin(a)*10,vx:Math.cos(a)*46,vy:Math.sin(a)*40-10,g:60,life:.4+i%5*.08})}}

/* 換成角色 r。血量維持原本的百分比，冷卻（ready）和攻擊藥沿用，隊友給的加成收掉，才不能拿來補血或重置冷卻。
   舊角色還沒存的經驗和加點留在 levels.js 的 growing 裡繼續存 */
function changeRole(r){if(!playing||!isRole(r)||r===roleOf(me))return false;const why=roleBlock();if(why){toast(why);return false}
 const was=full(),part=hp/was;S.r=r===me?'':r;const k=full()/was,left=Math.min(full(),full()*part);hp=Math.max(1,left);bloodOwed=bloodOwed*k+hp-left; /* 補到 1 滴的零頭先欠著 */
 perk.might=perk.haste=perk.fast=0;soon.length=0;held=false;roleTurned(me);
 toast(r===me?`變回${CAST[me].n}了`:`你現在是${CAST[r].n}，${levelOf(me)} 級`);beat(true);return true}

/* ───────── 選單 ───────── 先選角色，看過能力和招式再確定 */
function showRoles(){if(!playing)return;const why=roleBlock();if(why){if($('team').open)$('team').close();return toast(why)}
 if($('team').open)$('team').close();else if(open())return;roleList();show('roles');$('roles').scrollTop=0}
function rolePage(title,hint,more,acts){$('rolesTitle').textContent=title;$('rolesHint').textContent=hint;$('roleMore').replaceChildren(...more);$('roleActs').replaceChildren(...acts)}
const rolePic=r=>{const i=new Image;i.src=FACE[r].src;i.alt='';i.className='px';return i};
function roleList(){const now=roleOf(me);
 rolePage('換角色','每個角色分開練，換回來等級還在。錢和家具都是你的，不會變。',[el('div',{className:'cast'},...KEYS.map(r=>{const marks=[r===now?'使用中':'',r===me?'本人':''].filter(Boolean),b=el('button',{type:'button',onclick:()=>roleLook(r)},rolePic(r),CAST[r].n,jobTag(r),el('small',{textContent:`${levelOf(me,r)} 級`}),el('small',{className:'mark',textContent:marks.join(' ')}));
  b.dataset.r=r;b.setAttribute('aria-pressed',r===now);return b}))],[itemBtn('關閉',()=>$('roles').close(),'go')])}
function roleLook(r){const now=r===roleOf(me),n=levelOf(me,r);
 rolePage(CAST[r].n,xpOf(me,r)?`你練到 ${n} 級`:'你還沒練過，從 1 級開始',[el('div',{className:'roleLook'},rolePic(r),el('div',{},el('p',{textContent:ABILITY[r][4]}),bars(me,20,null,r))),jobCard(r),...moveList(r)],
  [Object.assign(itemBtn(now?'使用中':`換成${CAST[r].n}`,()=>{$('roles').close();changeRole(r)},'go'),{disabled:now}),itemBtn('看別的角色',()=>{roleList();$('roles').scrollTop=0})]);$('roles').scrollTop=0}
