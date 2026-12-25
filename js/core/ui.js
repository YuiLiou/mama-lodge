'use strict';
/* ───────── 介面 ───────── */
let toastT;function toast(m){const e=$('toast');e.textContent=m;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2600)}
const open=()=>!!document.querySelector('dialog[open]');
function ago(at){const s=Math.max(0,(srv()-at)/1000);return s<60?'剛剛':s<3600?`${s/60|0} 分鐘前`:s<86400?`${s/3600|0} 小時前`:`${s/86400|0} 天前`}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d&&d.id!=='kicked'){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});d.addEventListener('close',()=>{document.activeElement&&document.activeElement.blur();ui()})});
function show(d){keys.clear();stickOff();$(d).showModal();ui()}
function card(k,text,when,note){$('who').querySelector('img').src=FACE[k].src;$('whoName').textContent=CAST[k].n;$('whoText').textContent=text;$('whoWhen').textContent=when;const t=$('tear');t.hidden=!(note&&k===me);t.onclick=async()=>{$('talk').close();try{await put('world/notes/'+note,null);toast('字條撕掉了')}catch{toast('沒有成功，請再試一次')}};show('talk')}
$('noteBtn').onclick=()=>{if(C)return;$('msgText').value=W.msgs[me]||'';$('msgText').placeholder=CAST[me].line;show('write')};
$('stickNote').onclick=async()=>{const text=$('noteText').value.trim();if(!text)return $('noteText').focus();const b=$('stickNote');b.disabled=true;
 try{await put(`world/notes/n${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`,{k:me,text,x:clamp(S.x/T|0,0,MW-1),y:clamp(S.y/T|0,0,MH-1),at:NOW});$('noteText').value='';$('write').close();toast('字條貼好了')}catch{toast('沒有貼成功，請再試一次')}b.disabled=false};
$('saveMsg').onclick=async()=>{const b=$('saveMsg');b.disabled=true;try{await put('world/msgs/'+me,$('msgText').value.trim()||null);$('write').close();toast('留言存好了')}catch{toast('沒有存到，請再試一次')}b.disabled=false};
/* 最近動態：誰搬了什麼、貼了什麼。搬動可以還原 */
$('feedBtn').onclick=()=>{if(C)return;const e=$('feed');e.textContent='';
 const all=[...[...Object.entries(W.items),...Object.entries(W.made)].filter(([id,o])=>F[id]&&CAST[o.by]).map(([id,o])=>o.x===o.px&&o.y===o.py?{k:o.by,at:o.at,t:`${CAST[o.by].n}擺了新的${F[id].n}`}:{k:o.by,at:o.at,t:`${CAST[o.by].n}搬了${F[id].n}`,id,o}),...Object.entries(W.styles).filter(([id,o])=>ROOMS[id.slice(1)]&&CAST[o.by]).map(([id,o])=>({k:o.by,at:o.at,t:`${CAST[o.by].n}換了${ROOMS[id.slice(1)][0]}的樣子`})),...Object.values(W.notes).filter(o=>CAST[o.k]).map(o=>({k:o.k,at:o.at,t:`${CAST[o.k].n}貼了字條：「${o.text}」`}))].sort((a,b)=>b.at-a.at).slice(0,20);
 if(!all.length){const l=document.createElement('li');l.textContent='還沒有人動過。走到家具旁邊，當第一個搬的人吧。';e.append(l)}
 for(const a of all){const l=document.createElement('li'),i=new Image,d=document.createElement('div'),s=document.createElement('small');i.src=FACE[a.k].src;i.alt='';i.className='px';d.textContent=a.t;s.textContent=ago(a.at);d.append(s);l.append(i,d);
  if(a.id){const b=document.createElement('button');b.type='button';b.textContent='搬回去';b.onclick=()=>{const f=F[a.id],w=mover(a.id),why=w?`${CAST[w].n}正在搬`:problem(f,a.o.px,a.o.py);$('news').close();if(why)return toast('搬不回去：'+why);place(f,a.o.px,a.o.py)};l.append(b)}
  e.append(l)}
 show('news')};
