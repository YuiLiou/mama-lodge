'use strict';
/* ───────── 搬家具 ───────── */
const mover=id=>KEYS.find(k=>k!==me&&here(k)&&P[k].c===id);
function lift(f){if(f.made&&!F[f.id])return;const w=mover(f.id);if(w)return toast(`${CAST[w].n}正在搬${f.n}`);C={f,x:f.x,y:f.y,why:''};hold()}
function hold(){keys.clear();stickOff();$('undo').textContent=C.fresh?'不買了':'放回原位';$('sell').hidden=!(C.f.made&&!C.fresh&&C.f.k===me);$('sell').textContent=`退 ${back(C.f)}`;$('drop').textContent=C.fresh?`買 ${C.f.p}`:'放在這裡';$('sell').setAttribute('aria-label',`退掉，拿回 ${back(C.f)} 枚`);$('drop').setAttribute('aria-label',C.fresh?`放在這裡，花 ${C.f.p} 枚買下`:'放在這裡');ui();aim(C.x,C.y);beat()}
function aim(x,y){const f=C.f;C.x=clamp(x,0,MW-f.w);C.y=clamp(y,0,MH-f.d);C.why=problem(f,C.x,C.y);const e=$('carryText');e.textContent=C.why||(touch?`拖曳${f.n}到想放的地方`:`用方向鍵或滑鼠移動${f.n}`);e.classList.toggle('bad',!!C.why);$('drop').disabled=!!C.why}
function put_down(ok){if(!C)return;const{f,x,y,fresh}=C;if(ok){C.why=problem(f,x,y);if(C.why)return aim(x,y)}C=null;ui();if(fresh)return ok?buy(f,x,y):showShop();if(ok&&(x!==f.x||y!==f.y))place(f,x,y)}
/* 先在自己的畫面放好，沒存成功再放回去 */
async function place(f,x,y){const box=f.made?'made':'items',old=W[box][f.id],v={...(f.made?old:{}),x,y,px:f.x,py:f.y,by:me,at:srv()};W[box][f.id]=v;layout();
 try{await put(`world/${box}/${f.id}`,{...v,at:NOW});toast(`${f.n}放好了`)}catch{if(W[box][f.id]===v){if(old)W[box][f.id]=old;else delete W[box][f.id];layout()}toast('沒有存到，請再試一次')}}
