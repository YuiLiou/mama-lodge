'use strict';
/* ───────── 介面 ───────── */
let toastT;function toast(m){const e=$('toast');e.textContent=m;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>{toastT=0;e.classList.remove('on')},2600)} /* toastT 不是 0 就代表提示還在畫面上 */
const open=()=>!!document.querySelector('dialog[open]');
function ago(at){const s=Math.max(0,(srv()-at)/1000);return s<60?'剛剛':s<3600?`${s/60|0} 分鐘前`:s<86400?`${s/3600|0} 小時前`:`${s/86400|0} 天前`}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d&&d.id!=='kicked'){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});d.addEventListener('close',()=>{if(!open()&&document.activeElement)document.activeElement.blur();ui()})});
function show(d){keys.clear();stickOff();$(d).showModal();ui()}
function card(k,text,when,note){$('who').querySelector('img').src=FACE[roleOf(k)].src;$('whoName').textContent=nick(k);$('whoText').textContent=text;$('whoWhen').textContent=when;const t=$('tear');t.hidden=!(note&&k===me);t.onclick=async()=>{$('talk').close();try{await put('world/notes/'+note,null);toast('字條撕掉了')}catch{toast('沒有成功，請再試一次')}};show('talk')}
$('noteBtn').onclick=()=>{if(C)return;$('msgText').value=W.msgs[me]||'';$('msgText').placeholder=CAST[roleOf(me)].line;show('write')};
$('stickNote').onclick=async()=>{if(boatBusy('船上貼不住字條，下船再貼'))return;const text=$('noteText').value.trim();if(!text)return $('noteText').focus();const b=$('stickNote');b.disabled=true;
 try{await put(`world/notes/n${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`,{k:me,text,x:clamp(S.x/T|0,0,MW-1),y:clamp(S.y/T|0,0,MH-1),at:NOW});$('noteText').value='';$('write').close();toast('字條貼好了')}catch{toast('沒有貼成功，請再試一次')}b.disabled=false};
$('saveMsg').onclick=async()=>{const b=$('saveMsg');b.disabled=true;try{await put('world/msgs/'+me,$('msgText').value.trim()||null);$('write').close();toast('留言存好了')}catch{toast('沒有存到，請再試一次')}b.disabled=false};
/* 最近動態：誰搬了什麼、貼了什麼。搬動可以還原，收起來的可以拿出來。
   家具的資料只留最後一次動作，從欄位看出是哪一種（記號的說明在 house/carry.js） */
function deed(id,o,made){const n=F[id].n;
 if(o.gone===true)return{t:`把${n}收進倉庫`,b:'拿出來',run:()=>takeOut(F[id])};
 if(o.gone===false)return{t:`從倉庫拿出${n}`};
 if(o.px===DYED&&o.py===DYED)return{t:made||COLORS[o.c]?`把${n}換了顏色`:`把${n}恢復原色`};
 if(o.x===o.px&&o.y===o.py)return{t:`擺了新的${n}`};
 return{t:`搬了${n}`,b:'搬回去',run(){const f=F[id],w=mover(id);$('news').close();if(!f||f.gone)return toast(`${n}已經不在這裡了`);const why=w?`${nick(w)}正在搬`:problem(f,o.px,o.py);if(why)return toast('搬不回去：'+why);place(f,o.px,o.py)}}}
$('feedBtn').onclick=()=>{if(C)return;const e=$('feed');e.textContent='';
 const all=[...['items','made'].flatMap(box=>Object.entries(W[box]).filter(([id,o])=>Object.hasOwn(F,id)&&isWho(o.by)).map(([id,o])=>{const d=deed(id,o,box==='made');return{...d,k:o.by,at:o.at,t:nick(o.by)+d.t}})),...Object.entries(W.styles).filter(([id,o])=>ROOMS[id.slice(1)]&&isWho(o.by)).map(([id,o])=>({k:o.by,at:o.at,t:`${nick(o.by)}換了${ROOMS[id.slice(1)][0]}的樣子`})),...Object.values(W.notes).filter(o=>isWho(o.k)).map(o=>({k:o.k,at:o.at,t:`${nick(o.k)}貼了字條：「${o.text}」`})),...landDeeds(),...giftDeeds()].sort((a,b)=>b.at-a.at).slice(0,20);
 if(!all.length){const l=document.createElement('li');l.textContent='還沒有人動過。走到家具旁邊，當第一個搬的人吧。';e.append(l)}
 for(const a of all){const l=document.createElement('li'),i=new Image,d=document.createElement('div'),s=document.createElement('small');i.src=FACE[roleOf(a.k)].src;i.alt='';i.className='px';d.textContent=a.t;s.textContent=ago(a.at);d.append(s);l.append(i,d);
  if(a.run)l.append(el('button',{type:'button',textContent:a.b,onclick:a.run}));
  e.append(l)}
 show('news')};
