'use strict';
/* ───────── 背包視窗和右下角的「背包」按鈕 ─────────
   專案主人：「右下角新增 快捷鍵 背包 像蓋房子一樣的快捷鍵格式」「食物要能放到背包中」。按 I 或右下角的圓鈕打開，裡面有：
   ・食物：自己放進去的，寫在雲端的 world/gifts/<自己>/p0～p19 = {t 哪一樣, k 自己, at}，和禮物同一個地方，所以換手機也在；
     好友送的禮物（g0～g19，見 lake/snacks.js）也列在一起，兩邊各有 20 個位置，背包滿了不會害朋友送不進來
   ・寵物的零食和飼料各有幾份（專案主人：「背包要能查看 目前身上有幾份飼料」），存在 pets 裡，這裡只是看得到，不算在 20 份裡面
   ・收起來的房子：pack.js 的 bagShelf
   放進去的方法：買的時候選「放進背包」，或走到帶回來的食物旁邊選「放進背包」。拿出來：吃掉，或擺到民宿、自己的家。
   和禮物一樣，有史萊姆的荒地裡不能吃，所以那裡不顯示按鈕（那個位置是招式），按 I 還是打得開 */
const MEAL_MOST=20;
const mealsOf=()=>Object.entries(obj(W.gifts[me])).filter(([id,o])=>/^p1?\d$/.test(id)&&o&&Object.hasOwn(FOODS,o.t)&&Number.isFinite(o.at)).map(([id,o])=>({id,t:o.t,k:me,at:o.at})).sort((a,b)=>b.at-a.at);
const mealSlot=()=>{const box=obj(W.gifts[me]);return Array.from({length:MEAL_MOST},(_,i)=>'p'+i).find(id=>!Object.hasOwn(box,id))||''};
const mealWhy=()=>mealSlot()?'':`背包的食物滿了，最多 ${MEAL_MOST} 份`;
/* 放一份進背包，和付錢、拿走家具同一次寫入。send(map) 真的去存，成功才出現在背包裡 */
async function mealIn(t,send){const id=mealSlot(),path=`gifts/${me}/${id}`;if(!id)return false;
 stallBusy=true;let ok;try{ok=await send({[path]:{t,k:me,at:NOW}})}catch{ok=false}finally{stallBusy=false}
 if(ok){if(!W.gifts[me]||typeof W.gifts[me]!=='object')W.gifts[me]={};W.gifts[me][id]??={t,k:me,at:srv()};giftsIn()}return ok}
/* 買的時候直接放進背包 */
async function foodBag(t){if(!playing||S.z||stallBusy)return false;const q=FOODS[t],no=stallPoor(q)||mealWhy();if(no){stallTell(no);return false}
 if(!await mealIn(t,map=>foodPay(q,map))){stallTell(STALL_FAIL);return false}
 tourDid('buy');stallBack(t);stallTell(`${q.n}放進背包了，${bagHow()}打開`);return true}
const bagHow=()=>touch?'按右下角的「背包」':'按 I ';
/* 已經擺出來的食物收進背包。只有自己的可以 */
async function dishBag(f){if(!playing||S.z||stallBusy||!myDish(f)||!freeNow(f))return false;const no=mealWhy();if(no){toast(no);return false}
 const old=W.made[f.id];if(!await mealIn(f.t,map=>queue(()=>commit({...map,['made/'+f.id]:null})).then(()=>true))){toast('沒有成功，食物還在原地，請再試一次');return false}
 if(W.made[f.id]===old){delete W.made[f.id];layout()}toast(`${f.n}放進背包了，${bagHow()}打開`);return true}
ITEM.push({order:16,label:f=>myDish(f)?'放進背包':'',run:f=>dishBag(f)});

/* ───────── 視窗 ───────── */
MENUS.push('bagBox');
function openBag(){if(!playing||C||landPlan||S.z||open())return;$('bagNote').textContent='';bagPage();show('bagBox');const b=bagKeys()[0]||$('bagShut');b.focus()}
const bagKeys=()=>[...$('bagFood').querySelectorAll('button'),...$('bagHouse').querySelectorAll('button')];
/* 寵物零食：四種都列，沒有的寫 0 份。沒養寵物又一份都沒有就不顯示 */
function bagTreats(){const o=petsOf(me),all=Object.keys(TREATS);if(!Object.keys(o.p).length&&!all.some(k=>o.s[k]))return[];
 return[el('h3',{textContent:'寵物零食和飼料'}),el('p',{className:'hint',textContent:'走到寵物旁邊按圓鈕就能餵，「商城」買得到。'}),el('div',{className:'goods'},...all.map(k=>{const pic=treatPic(k);pic.className='px';return el('div',{className:'bagTreat'+(o.s[k]?'':' none')},pic,el('span',{textContent:TREATS[k].n}),el('b',{textContent:`${o.s[k]} 份`}))}))]}
/* 雲端有變時 giftsIn、bagSync 會再叫一次，焦點留在差不多的位置 */
function bagPage(){const i=bagKeys().indexOf(document.activeElement),mine=mealsOf(),got=giftsTo(me);
 $('bagText').textContent=mine.length+got.length?`食物 ${mine.length}／${MEAL_MOST} 份${got.length?`，好友送的 ${got.length} 份`:''}。吃掉會把血補滿、也會飽。`:'還沒有食物。買吃的時候選「放進背包」，或走到帶回來的食物旁邊放進來。';
 $('bagFood').replaceChildren(...[...mine,...got].map(giftRow));
 $('bagPet').replaceChildren(...bagTreats());
 const houses=bagShelf((tool,id)=>{if(S.b)return stallTell('先下船再蓋房子');$('bagBox').close();landBegin(tool,id)});
 if(houses.length)houses[0].textContent=`收起來的房子，${bagIds().length}／${BAG_MOST} 棟`;
 $('bagHouse').replaceChildren(...(houses.length?houses:[el('h3',{textContent:'收起來的房子'}),el('p',{className:'hint',textContent:'還沒有。「蓋房子」的「拆房子」可以把整棟收進背包。'})]));
 if($('bagBox').open&&i>=0){const a=bagKeys();(a[Math.min(i,a.length-1)]||$('bagShut')).focus()}}

/* ───────── 右下角的圓按鈕 ───────── 每一格由 landTick 呼叫 */
function bagButton(){const on=playing&&!S.z&&!C&&!landPlan&&!open()&&!arrive&&!outdoors();if($('bagBtn').hidden===on)$('bagBtn').hidden=!on}
$('bagBtn').onclick=()=>{$('bagBtn').blur();openBag()};
