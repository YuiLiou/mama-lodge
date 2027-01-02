'use strict';
/* ───────── 搬家具 ───────── */
const mover=id=>crew().find(k=>k!==me&&here(k)&&P[k].c===id);
function lift(f){if(boatBusy()||f.gone||f.made&&!F[f.id])return;const w=mover(f.id);if(w)return toast(`${nick(w)}正在搬${f.n}`);C={f,x:f.x,y:f.y,why:''};hold()}
/* C.fresh 是還沒付錢的新家具，C.out 是剛從倉庫拿出來的原有家具，C.bag 是從背包拿出來的（也算 fresh，但是不用錢，見 bag-box.js） */
function hold(){keys.clear();stickOff();$('undo').textContent=C.bag?'放回背包':C.fresh?'不買了':C.out?'放回倉庫':'放回原位';$('sell').hidden=!(C.f.made&&!C.fresh&&C.f.k===me);$('sell').textContent=back(C.f)?`退 ${back(C.f)}`:'收走';$('drop').textContent=C.fresh&&!C.bag?`買 ${C.f.p}`:'放在這裡';$('sell').setAttribute('aria-label',`退掉，拿回 ${back(C.f)} 枚`);$('drop').setAttribute('aria-label',C.fresh&&!C.bag?`放在這裡，花 ${C.f.p} 枚買下`:'放在這裡');ui();aim(C.x,C.y);beat()}
function aim(x,y){const f=C.f;C.x=clamp(x,0,MW-f.w);C.y=clamp(y,0,MH-f.d);C.why=problem(f,C.x,C.y);const e=$('carryText');e.textContent=C.why||(touch?`拖曳${f.n}到想放的地方`:`用方向鍵或滑鼠移動${f.n}`);e.classList.toggle('bad',!!C.why);$('drop').disabled=!!C.why}
function put_down(ok){if(!C)return;const{f,x,y,fresh,out,bag}=C;if(ok){C.why=problem(f,x,y);if(C.why)return aim(x,y)}C=null;ui();if(bag)return ok?bagSet(f,x,y,bag):openBag();if(fresh)return ok?buy(f,x,y):showShop();if(ok&&(out||x!==f.x||y!==f.y))place(f,x,y)}
/* 離自己最近、放得下的位置；人在戶外時從大門口找，在蓋好的房子裡就從腳邊找；沒鋪地板也能放的東西，站在空地上就從腳邊找。home 是選了擺在自己房子的第幾塊空地（house/counter.js），-2 是一定從民宿大門口找 */
function roomFor(f,home=-1){if(home>=0)return homeRoom(f,home);const[a,b]=home===-2||(S.y>=(YARD-2)*T||S.x>=LODGE*T)&&(isCounter(f)||!(f.yard?onLand():landInside()))?DOOR:[S.x/T|0,S.y/T|0];let best=[a,b],bd=1e9;
 for(let y=b-5;y<=b+5;y++)for(let x=a-6;x<=a+6;x++){const d=Math.hypot(x+f.w/2-a-.5,y+f.d/2-b-1.5);if(d<bd&&!problem(f,x,y)){bd=d;best=[x,y]}}
 return best}

/* 家具的資料怎麼看出最後做了什麼（最近動態會用到）：
   gone:true 收進倉庫；gone:false 從倉庫拿出來；px、py 都是 DYED 換顏色；px、py 和 x、y 一樣是新買的；其他是搬動。
   左上角 (0,0) 是牆外，家具不可能從那裡搬過來，所以拿來當換顏色的記號 */
const DYED=0;
const keepHue=f=>f.c===null?{}:{c:f.c}; /* 原有家具每次都要整筆重寫，顏色要一起帶著 */
const keepMade=f=>{const{gone,...o}=W.made[f.id];return o}; /* 買來的也是整筆重寫，只有倉庫的記號不能跟著帶 */
/* 先改自己的畫面，再存到雲端；沒存成功就還原，但這段時間別人又改過的話以別人的為準。
   v 是 null 代表刪掉；cost 是要付的錢（負的代表退錢），不用錢就不填。所有寫入都排隊，先做的先存 */
async function saveItem(f,v,cost=0){const box=f.made?'made':'items',old=W[box][f.id],set=o=>{if(o)W[box][f.id]=o;else delete W[box][f.id];layout()},saved=v&&{...v,at:NOW};set(v);
 const ok=cost?await pay(cost,{[`${box}/${f.id}`]:saved}):await queue(()=>put(`world/${box}/${f.id}`,saved)).then(()=>true,()=>{toast('沒有存到，請再試一次');return false});
 if(!ok&&(W[box][f.id]??null)===v)set(old);return ok}
async function place(f,x,y){if(f.made&&!W.made[f.id])return toast(`${f.n}剛剛被銷毀了`);
 if(await saveItem(f,{...(f.made?keepMade(f):keepHue(f)),x,y,px:f.x,py:f.y,by:me,at:srv(),...(f.gone?{gone:false}:{})}))toast(`${f.n}放好了`)}
