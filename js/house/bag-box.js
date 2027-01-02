'use strict';
/* ───────── 背包視窗和右下角的「背包」按鈕 ─────────
   專案主人：「右下角新增 快捷鍵 背包 像蓋房子一樣的快捷鍵格式」「食物要能放到背包中」。按 I 或右下角的圓鈕打開，裡面有：
   ・食物：自己放進去的，寫在雲端的 world/gifts/<自己>/p0～p19 = {t 哪一樣, k 自己, at}，和禮物同一個地方，所以換手機也在；
     好友送的禮物（g0～g19，見 lake/snacks.js）也列在一起，兩邊各有 20 個位置，背包滿了不會害朋友送不進來
   ・家具：自己買的、抽到的、畫的都可以（專案主人：「背包應該要也能放家具 只是要限定件數」），最多 FURN_BAG 件，和食物分開算，也不算在家裡的 40 件裡。
     寫在 world/gifts/<自己>/f0～f9 = {t 哪一樣, c 顏色, k 自己, at, art 畫的內容（只有畫才有）}。收進去、擺出來都和家具的資料同一次寫入，不會變兩件
   ・寵物的零食和飼料各有幾份（專案主人：「背包要能查看 目前身上有幾份飼料」），存在 pets 裡，這裡只是看得到，不算在 20 份裡面
   ・收起來的房子：pack.js 的 bagShelf
   食物放進去的方法：買的時候選「放進背包」，或走到帶回來的食物旁邊選「放進背包」。拿出來：吃掉，或擺到民宿、自己的家。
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

/* ───────── 背包裡的家具 ───────── 食物有自己的 20 份，所以不能放在這裡 */
const FURN_BAG=10; /* 最多幾件，tools/rules.json 的 gifts 只開放 f0～f9，要一起改 */
const furnsOf=()=>Object.entries(obj(W.gifts[me])).filter(([id,o])=>/^f\d$/.test(id)&&o&&Object.hasOwn(GOODS,o.t)&&!GOODS[o.t].dish&&COLORS[o.c]).map(([id,o])=>({id,t:o.t,c:o.c,art:isArt(o.art)?o.art:'',at:+o.at||0})).sort((a,b)=>b.at-a.at);
const furnSlot=()=>{const box=obj(W.gifts[me]);return Array.from({length:FURN_BAG},(_,i)=>'f'+i).find(id=>!Object.hasOwn(box,id))||''};
const bagAble=f=>!!f.made&&f.k===me&&!f.dish; /* 民宿原有的是大家的，要收就收進倉庫 */
async function furnBag(f){if(!playing||S.z||C||stallBusy||!bagAble(f)||!freeNow(f))return false;const id=furnSlot();if(!id){toast(`背包的家具滿了，最多 ${FURN_BAG} 件`);return false}
 const old=W.made[f.id],v={t:f.t,c:f.c,k:me,...(f.art?{art:f.art}:{})};stallBusy=true;
 const ok=await queue(()=>commit({[`gifts/${me}/${id}`]:{...v,at:NOW},['made/'+f.id]:null})).then(()=>true,()=>false);stallBusy=false;
 if(!ok){toast('沒有成功，家具還在原地，請再試一次');return false}
 (W.gifts[me]=obj(W.gifts[me]))[id]??={...v,at:srv()};if(W.made[f.id]===old){delete W.made[f.id];layout()}giftsIn();toast(`${f.n}放進背包了，${bagHow()}打開`);return true}
/* 擺出來：先問要擺哪裡，再拿在手上選位置，按「放在這裡」才真的拿出來 */
function furnOut(o){const why=S.b?'先下船再擺家具':outdoors()?'這裡有史萊姆，先離開荒地再擺家具':mineCount()>=LIMIT?`每個人最多擺 ${LIMIT} 件，先收起來或退掉幾件`:'';if(why)return stallTell(why);
 const f=goods(o.t,o.c,o.art,'new');f.k=me;$('bagBox').close();placeAsk(f,z=>{if(C||!obj(W.gifts[me])[o.id])return toast(`${f.n}已經不在背包裡了`);const[x,y]=roomFor(f,z);C={f,x,y,why:'',fresh:true,bag:o.id};hold()})}
async function bagSet(f,x,y,slot){const box=obj(W.gifts[me]),was=box[slot];if(!was)return toast(`${f.n}已經不在背包裡了`);
 const id='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),v={t:f.t,c:f.c,k:me,x,y,px:x,py:y,by:me,at:srv(),...(f.art?{art:f.art}:{})};W.made[id]=v;delete box[slot];layout();giftsIn();
 const ok=await queue(()=>commit({['made/'+id]:{...v,at:NOW},[`gifts/${me}/${slot}`]:null})).then(()=>true,()=>false);if(ok)return toast(`${f.n}擺好了`);
 if(W.made[id]===v)delete W.made[id];(W.gifts[me]=obj(W.gifts[me]))[slot]??=was;layout();giftsIn();toast('沒有成功，家具還在背包裡，請再試一次')}
ITEM.push({order:35,label:f=>bagAble(f)?'放進背包':'',run:f=>furnBag(f)});

/* ───────── 視窗 ───────── */
MENUS.push('bagBox');
function openBag(){if(!playing||C||landPlan||S.z||open())return;$('bagNote').textContent='';bagPage();show('bagBox');const b=bagKeys()[0]||$('bagShut');b.focus()}
const bagKeys=()=>[...$('bagFood').querySelectorAll('button'),...$('bagGoods').querySelectorAll('button'),...$('bagHouse').querySelectorAll('button')];
/* 寵物零食：四種都列，沒有的寫 0 份。沒養寵物又一份都沒有就不顯示 */
function bagTreats(){const o=petsOf(me),all=Object.keys(TREATS);if(!Object.keys(o.p).length&&!all.some(k=>o.s[k]))return[];
 return[el('h3',{textContent:'寵物零食和飼料'}),el('p',{className:'hint',textContent:'走到寵物旁邊按圓鈕就能餵，「商城」買得到。'}),el('div',{className:'goods'},...all.map(k=>{const pic=treatPic(k);pic.className='px';return el('div',{className:'bagTreat'+(o.s[k]?'':' none')},pic,el('span',{textContent:TREATS[k].n}),el('b',{textContent:`${o.s[k]} 份`}))}))]}
/* 雲端有變時 giftsIn、bagSync 會再叫一次，焦點留在差不多的位置 */
function bagPage(){const i=bagKeys().indexOf(document.activeElement),mine=mealsOf(),got=giftsTo(me);
 $('bagText').textContent=mine.length+got.length?`食物 ${mine.length}／${MEAL_MOST} 份${got.length?`，好友送的 ${got.length} 份`:''}。吃掉會把血補滿、也會飽。`:'還沒有食物。買吃的時候選「放進背包」，或走到帶回來的食物旁邊放進來。';
 $('bagFood').replaceChildren(...[...mine,...got].map(giftRow));
 const all=furnsOf();$('bagGoods').replaceChildren(el('h3',{textContent:`家具，${all.length}／${FURN_BAG} 件`}),el('p',{className:'hint',textContent:all.length?'點一件，選地方擺出來，不用錢。':'還沒有。走到自己買的家具旁邊，選「放進背包」。'}),...(all.length?[el('div',{className:'goods bags'},...all.map(o=>tile(goodsPic(o.t,o.c,o.art),GOODS[o.t].n,COLORS[o.c][0],()=>furnOut(o))))]:[]));
 $('bagPet').replaceChildren(...bagTreats());
 const houses=bagShelf((tool,id)=>{if(S.b)return stallTell('先下船再蓋房子');$('bagBox').close();landBegin(tool,id)});
 if(houses.length)houses[0].textContent=`收起來的房子，${bagIds().length}／${BAG_MOST} 棟`;
 $('bagHouse').replaceChildren(...(houses.length?houses:[el('h3',{textContent:'收起來的房子'}),el('p',{className:'hint',textContent:'還沒有。「蓋房子」的「拆房子」可以把整棟收進背包。'})]));
 if($('bagBox').open&&i>=0){const a=bagKeys();(a[Math.min(i,a.length-1)]||$('bagShut')).focus()}}

/* ───────── 右下角的圓按鈕 ───────── 每一格由 landTick 呼叫 */
function bagButton(){const on=playing&&!S.z&&!C&&!landPlan&&!open()&&!arrive&&!outdoors();if($('bagBtn').hidden===on)$('bagBtn').hidden=!on}
$('bagBtn').onclick=()=>{$('bagBtn').blur();openBag()};
