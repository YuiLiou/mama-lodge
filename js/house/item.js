'use strict';
/* ───────── 物品選單 ───────── 走到物品旁邊按按鈕就會打開
   各組用 ITEM.push 加動作：order 小的排前面；label(f) 回傳按鈕文字，空字串代表這件物品不能這樣做；run(f) 是按下去做的事 */
const ITEM=[{order:20,label:()=>'搬動',run:f=>lift(f)}];
function openItem(f){if(!F[f.id])return;$('itemName').textContent=f.n;$('itemText').textContent=f.made&&CAST[f.k]?`${CAST[f.k].n}買的`:'民宿原本就有的';
 $('itemActs').replaceChildren(...[...ITEM].sort((a,b)=>a.order-b.order).map(q=>[q,q.label(f)]).filter(([,t])=>t).map(([q,t])=>el('button',{type:'button',className:'alt',textContent:t,onclick(){$('item').close();if(F[f.id])q.run(f)}})));show('item')}
