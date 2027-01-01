'use strict';
/* ───────── 物品選單 ───────── 走到物品旁邊按按鈕就會打開
   各組用 ITEM.push 加動作：order 小的排前面；label(f) 回傳按鈕文字，空字串代表這件物品不能這樣做；run(f) 是按下去做的事 */
const DYE_P=20; /* 換一次顏色的價錢 */
const ITEM=[{order:20,label:()=>'搬動',run:f=>lift(f)},
 {order:25,label:f=>f.on?`看下面的${f.on.n}`:'',run:f=>f.on&&openItem(f.on)}, /* 小圓桌只有一格，上面放了東西就選不到桌子 */
 {order:30,label:f=>mayDye(f)?'換顏色':'',run:f=>dyePage(f)},
 {order:40,label:f=>isCounter(f)?'':shared(f)?'收進倉庫':f.k===me?`銷毀，${backWord(f)}`:'',run:f=>shared(f)?stash(f):scrapPage(f)}];
/* 大家都能收起來的：民宿原有的，還有改版前的人買的（那些帳號不能再登入，沒有人能銷毀） */
const shared=f=>!f.made||isOldWho(f.k);
const mayDye=f=>!f.made||f.k===me; /* 買來的只有主人能換顏色 */
const housed=f=>F[f.id]===f&&!f.gone; /* 還擺在屋裡：沒被銷毀，也沒收進倉庫 */
const lostMsg=f=>f.n+(f.gone?'剛剛被收進倉庫了':'剛剛被銷毀了');
/* 能不能動這件東西；不能就說明原因 */
function freeNow(f){const w=mover(f.id);if(housed(f)&&!w)return true;if($('item').open)$('item').close();toast(w?`${nick(w)}正在搬${f.n}`:lostMsg(f));return false}
/* 選單的每一頁都用同一個視窗：說明、中間的內容、按鈕。itemNow 是現在這件和打開時的顏色 */
let itemNow=null;
/* 同一頁重畫時（例如選了別的顏色），記得焦點在哪一顆，鍵盤才能接著選 */
const itemSpot=()=>{for(const id of['itemMore','itemActs']){const i=[...$(id).querySelectorAll('button')].indexOf(document.activeElement);if(i>=0)return()=>{const b=$(id).querySelectorAll('button')[i];if(b)b.focus()}}return()=>{}};
function itemPage(f,text,more,acts,close='關閉'){const refocus=$('item').open?itemSpot():()=>{};itemNow={f,c:f.c,dye:false};$('itemName').textContent=f.n;$('itemText').textContent=text;$('itemMore').replaceChildren(...more);$('itemActs').replaceChildren(...acts);$('itemClose').textContent=close;$('itemClose').className=close==='不換了'?'alt':'go';if(!$('item').open)show('item');refocus()}
const itemBtn=(text,fn,className='alt')=>el('button',{type:'button',className,textContent:text,onclick:fn});
const itemActs=(f,skip)=>[...ITEM].sort((a,b)=>a.order-b.order).map(q=>[q,q.run!==skip&&q.label(f)]).filter(([,t])=>t).map(([q,t])=>itemBtn(t,()=>{$('item').close();if(housed(f))q.run(f);else toast(lostMsg(f))})); /* 這件東西能做的事；skip 是不要列出來的 */
function openItem(f){if(!housed(f))return;const own=f.made&&nick(f.k);
 itemPage(f,isCounter(f)?'民宿的櫃檯，大家都能搬、能換顏色':!own?'民宿原本就有的，大家都能換顏色或收起來':f.k===me?'你買的':shared(f)?`${own}以前買的，大家都能收起來`:`${own}買的，只有${own}能換顏色或銷毀`,[],itemActs(f))}
/* 雲端資料變了：看到一半的東西不見就關掉，被換了顏色就更新 */
function itemSync(){if($('shop').open&&tab==='depot')stock();if(!$('item').open||!itemNow)return;const{f,c,dye}=itemNow;if(!housed(f)){$('item').close();toast(lostMsg(f))}else if(dye&&f.c!==c)dyePage(f)}

/* ───────── 換顏色 ───────── 先預覽，按確定才付錢。c 是 null 代表原色，只有原有家具才有 */
function dyePage(f,c=f.c){if(!mayDye(f)||!freeNow(f))return;
 const img=f.made?goodsPic(f.t,c,f.art):basicPic(f,c),pad=el('canvas',{width:img.width,height:img.height,className:'px'}),z=Math.max(2,Math.min(4,Math.floor(150/Math.max(img.width,img.height)))),same=c===f.c,poor=c===null?0:DYE_P-money;
 pad.getContext('2d').drawImage(img,0,0);pad.style.width=img.width*z+'px';pad.setAttribute('aria-label','換色後的樣子');
 const more=[el('div',{className:'dyed'},pad),hues(c,i=>dyePage(f,i),()=>{})];
 if(!f.made&&f.c!==null)more.push(pressed(itemBtn('原本的顏色',()=>dyePage(f,null),'alt was'),c===null));
 itemPage(f,!same&&poor>0?`還差 ${poor} 枚，搭小貨車去打史萊姆賺錢吧`:`換一次 ${DYE_P} 枚`+(f.made?'':'，恢復原色免費'),more,
  [Object.assign(itemBtn(same?'選一個新顏色':c===null?'恢復原色，免費':`換成${COLORS[c][0]}，${DYE_P} 枚`,()=>{$('item').close();dye(f,c)},'go'),{disabled:same||poor>0})],'不換了');
 itemNow.dye=true}
async function dye(f,c){const p=c===null?0:DYE_P;if(c===f.c||!mayDye(f)||!freeNow(f))return;if(money<p)return toast(`還差 ${p-money} 枚，搭小貨車去打史萊姆賺錢吧`);
 const v={...(f.made?W.made[f.id]:{x:f.x,y:f.y}),px:DYED,py:DYED,by:me,at:srv(),...(p?{c}:{})};
 if(await saveItem(f,v,p))toast(p?`${f.n}換成${COLORS[c][0]}了`:`${f.n}恢復原色了`)}

/* ───────── 銷毀與收起來 ───────── 買來的只有主人能銷毀；大家共用的（shared）只能收進倉庫，隨時可以拿出來 */
function scrapPage(f){if(!freeNow(f))return;const t=Date.now(); /* 剛跳出來時不算，免得連點兩下就銷毀 */
 itemPage(f,'銷毀後就沒有了，不能復原。',[],[itemBtn(`確定銷毀，${backWord(f)}`,()=>{if(Date.now()-t<500)return;$('item').close();scrap(f)},'alt danger')],'留著')}
async function scrap(f,word='銷毀'){if(!f.made||f.k!==me||!freeNow(f))return;if(await saveItem(f,null,-back(f)))toast(`${word}${f.n}，${backWord(f)}`)}
async function stash(f){if(isCounter(f))return toast('櫃檯要留著，大家才買得到東西');if(!shared(f)||!freeNow(f))return;if(await saveItem(f,{...(f.made?keepMade(f):keepHue(f)),x:f.x,y:f.y,px:f.x,py:f.y,by:me,at:srv(),gone:true}))toast(`${f.n}收好了，到櫃檯的「倉庫」拿得回來`)}
function takeOut(f){if(boatBusy())return;const no=()=>{const w=mover(f.id);return!f.gone?`${f.n}已經被拿出來了`:w?`${nick(w)}正在搬${f.n}`:''};if(no())return toast(no());
 placeAsk(f,z=>{for(const d of['shop','news'])if($(d).open)$(d).close();if(no())return toast(no());const[x,y]=roomFor(f,z);C={f,x,y,why:'',out:true};hold()})} /* 選要擺哪裡的時候，可能被別人先拿走 */
