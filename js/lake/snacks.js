'use strict';
/* ───────── 食物的三選一、送禮、碼頭小吃攤 ─────────
   每一樣食物（stalls.js 的 FOODS）買的時候都可以自己吃、送給好友、帶回民宿；在空地有家的人，也可以帶回自己的家。只用名字，不畫任何店家的商標。
   ・送禮寫在雲端的 world/gifts/<收禮的帳號>/g0～g19 = {t 哪一樣, k 誰送的, at}。只有 20 個位置，所以每個人最多留 20 份，兩個人同時送到同一格時只有一個會成功
   ・付錢和送出、拿走禮物和擺進民宿都是同一次寫入，不會只成功一半
   ・帶回民宿的食物是 GOODS 裡有 dish 的家具，由下面這幾行照 FOODS 產生，退掉不退錢（purse.js 的 back），才不能用送禮轉錢
   ・收到的禮物、帶回民宿的食物都不能在有史萊姆的荒地裡吃，不然就變成免費的補藥
   看過哪些禮物只記在這支裝置（store 的 giftSeen） */
const GIFT_MOST=20;
/* 擺在民宿的樣子：一個小架子端著，c 是盤子的顏色 */
function dishArt(r,c,id){r(5,18,6,3,INK);r(6,18,4,2,c[1]);r(2,20,12,2,INK);r(3,20,10,1,c[1]);r(0,15,16,4,INK);r(1,16,14,2,c[0]);r(1,16,14,1,c[2]);FOODS[id].v((x,y,w,h,k)=>r(x,y,w,h,k))}
for(const id in FOODS)GOODS[id]={n:FOODS[id].n,only:'food',dish:true,tiny:true,need:FOODS[id].need,hue:FOODS[id].hue,w:1,d:1,e:6,p:FOODS[id].p,v(r,W,H,c){dishArt(r,c,id)}};

/* ───────── 禮物的資料 ───────── 格式不對、不認得的一律跳過 */
const giftsTo=k=>Object.entries(obj(W.gifts[k])).filter(([id,o])=>/^g1?\d$/.test(id)&&o&&Object.hasOwn(FOODS,o.t)&&isWho(o.k)&&Number.isFinite(o.at)).map(([id,o])=>({id,...o})).sort((a,b)=>b.at-a.at);
const giftSlots=k=>{const box=obj(W.gifts[k]);return Array.from({length:GIFT_MOST},(_,i)=>'g'+i).filter(id=>!Object.hasOwn(box,id))};
/* 最近動態：還沒打開的禮物 */
const giftDeeds=()=>Object.keys(W.gifts).filter(isAccount).flatMap(to=>giftsTo(to).map(o=>({k:o.k,at:o.at,t:`${nick(o.k)}送了一份${FOODS[o.t].n}給${nick(to)}`})));
/* 可以送的人：註冊過的帳號都可以。在線上的排前面，再來是最近來過的 */
const friends=()=>Object.keys(W.names).filter(k=>isAccount(k)&&k!==me).sort((a,b)=>!!here(b)-!!here(a)||(obj(W.people[b]).at||0)-(obj(W.people[a]).at||0)||nick(a).localeCompare(nick(b)));

/* ───────── 送出去 ───────── */
async function sendGift(t,to){const q=FOODS[t];if(!playing||S.z||stallBusy||!q||to===me||!Object.hasOwn(W.names,to))return false;
 const poor=stallPoor(q),free=giftSlots(to);if(poor){stallTell(poor);return false}
 if(!free.length){stallTell(`${nick(to)}的禮物已經放滿 ${GIFT_MOST} 份，等對方打開才能再送`);return false}
 stallBusy=true;const ok=await foodPay(q,{[`gifts/${to}/${free[Math.random()*free.length|0]}`]:{t,k:me,at:NOW}});stallBusy=false;
 if(!ok){stallTell(STALL_FAIL);return false}
 featMark('giver');stallBack(t);stallTell(`送出去了，${nick(to)}會收到一份${q.n}`);return true}

/* 買完或不買了：回清單。只賣一樣的（船上買蛋）沒有清單，留在同一頁 */
const stallOne=()=>(stallNow.s.food||[]).length===1&&!stallNow.s.gift,stallBack=t=>{if($('stall').open)stallOne()?stallTurn(t):stallTurn('',t)};
/* ───────── 選了一樣食物之後 ───────── stallNow.way：'' 三個選擇、'to' 選朋友、帳號 是確認送給這個人 */
const foodWay=(way,i=0)=>{stallNow.way=way;$('stallNote').textContent='';stallPage();if($('stall').open)stallFocus(i)};
function foodPage(){const{pick:t,way}=stallNow,q=FOODS[t],poor=stallPoor(q),btn=(text,fn,main,off)=>Object.assign(itemBtn(text,fn,main?'go':'alt'),{disabled:!!off});
 const pad=el('canvas',{width:16,height:16,className:'px'});pad.getContext('2d').drawImage(q.img,0,0);pad.style.width='112px';const pic=el('div',{className:'giftPad'},pad);
 if(way==='to'){const all=friends();$('stallText').textContent=`${q.n}要送給誰？`;$('stallMore').textContent=all.length?'不在線上也可以送，下次進來就會收到。':'還沒有別的帳號。等有人來玩，就可以送禮了。';
  $('stallGoods').replaceChildren(el('div',{className:'friends'},...all.map(k=>el('button',{type:'button',onclick:()=>foodWay(k)},rolePic(roleOf(k)),el('span',{},el('b',{textContent:nick(k)}),el('small',{textContent:here(k)?'在線上':'不在線上'}))))));
  $('stallActs').replaceChildren(btn('回上一步',()=>foodWay('',2)));return}
 $('stallGoods').replaceChildren(pic);
 if(way){const full=!giftSlots(way).length;$('stallText').textContent=`送一份${q.n}給${nick(way)}`;$('stallMore').textContent=poor||(full?`${nick(way)}的禮物已經放滿 ${GIFT_MOST} 份，等對方打開才能再送。`:'送出去就不能拿回來了。');
  $('stallActs').replaceChildren(btn(`送出，${foodCost(q)}`,()=>sendGift(t,way),true,poor||full),btn('換一個人',()=>foodWay('to')));return}
 const ways=mailWays(t,GOODS[t].hue),why=mailWhy(ways,'帶回');$('stallText').textContent=(q.need?`${q.n}，要用${foodCost(q)}`:`${q.n}，一份 ${foodCost(q)}`)+`，飽足度 +${fillOf(t)}`;$('stallMore').textContent=poor||why||(ways.length>1?'帶回去之後可以搬、可以吃掉，退掉不會退錢。':`帶回民宿會先放在玄關附近，之後可以搬、可以吃掉，退掉不會退錢。${MAIL_TIP}`);
 $('stallActs').replaceChildren(btn('自己吃',()=>buyFood(t),true,poor),btn('放進背包',()=>foodBag(t),true,poor||mealWhy()),btn('送給好友',()=>foodWay('to'),true,poor),...ways.map(([z,n,no])=>btn(`帶回${n}`,()=>foodHome(t,z),true,poor||no)),stallOne()?btn('不買了',()=>$('stall').close()):btn('看別的',()=>stallTurn('',t)))}
async function foodHome(t,z=-1){if(!playing||S.z||stallBusy)return false;const q=FOODS[t],poor=stallPoor(q);if(poor){stallTell(poor);return false}
 const room=await mailHome(t,GOODS[t].hue,q.p,{},(_,map)=>foodPay(q,map),z);if(!room)return false;tourDid('buy');stallBack(t);stallTell(`${q.n}寄到${room}了，回去可以搬到喜歡的地方`);return true}

/* ───────── 收到的禮物 ───────── 左上角的按鈕和 #giftBox 視窗 */
MENUS.push('giftBox');
let giftWho='',giftKnown=new Set();
const giftSeen=()=>+obj(store.get().giftSeen)[me]||0;
/* 雲端的禮物有變（net.js 呼叫）。剛登入時只更新按鈕，玩到一半收到才跳提示 */
function giftsIn(){if(!me)return;const all=giftsTo(me),news=all.filter(o=>!giftKnown.has(o.id+o.at));if(giftWho===me&&playing&&news.length)toast(`${nick(news[0].k)}送你一份${FOODS[news[0].t].n}`);
 giftWho=me;giftKnown=new Set(all.map(o=>o.id+o.at));giftBadge();if($('giftBox').open)giftPages();if($('bagBox').open)bagPage()}
function giftBadge(){const all=giftsTo(me),fresh=all.some(o=>o.at>giftSeen()),b=$('giftBtn');b.hidden=!all.length;b.className=fresh?'go':'alt';b.textContent=fresh?`收到 ${all.length} 份禮物`:`禮物 ${all.length} 份`}
function openGifts(){if(!playing||C||landPlan||S.z||open())return;$('giftNote').textContent='';giftPages();show('giftBox');giftFocus(0)}$('giftBtn').onclick=openGifts;
const giftKeys=()=>[...$('giftList').querySelectorAll('button')],giftFocus=i=>{const a=giftKeys(),b=a[Math.min(i,a.length-1)]||$('giftKeep');b.focus()};
/* 一份食物一列：圖、誰送的、可以怎麼做。背包視窗（house/bag-box.js）也用這個，自己放進去的 o.k 是自己 */
function giftRow(o){const q=FOODS[o.t],c=el('canvas',{width:16,height:16,className:'px'});c.getContext('2d').drawImage(q.img,0,0);
 return el('li',{},c,el('div',{},el('b',{textContent:q.n}),el('small',{textContent:(o.k===me?'':`${nick(o.k)}送的，${ago(o.at)}，`)+`飽足度 +${fillOf(o.t)}`})),el('div',{className:'giftDo'},itemBtn('吃掉',()=>eatGift(o),'go'),itemBtn('帶回民宿',()=>placeGift(o)),...mailHomes().map(([z,n])=>itemBtn(`帶回${n}`,()=>placeGift(o,z)))))}
function giftPages(){const all=giftsTo(me),i=giftKeys().indexOf(document.activeElement);if(all.length)store.set({giftSeen:{...store.get().giftSeen,[me]:Math.max(giftSeen(),all[0].at)}});giftBadge();
 $('giftText').textContent=all.length?`最多留 ${GIFT_MOST} 份。吃掉會把血補滿、也會飽，還可以帶回民宿${mailHomes().length?'或自己的家':''}。`:'禮物都打開了。';$('giftKeep').textContent=all.length?'先留著':'關閉';
 $('giftList').replaceChildren(...all.map(giftRow));
 if($('giftBox').open&&i>=0)giftFocus(i)}
/* 這份禮物還在不在。編號會重複使用，所以時間也要一樣 */
const giftStill=o=>obj(obj(W.gifts[me])[o.id]).at===o.at,giftGone=o=>{if(giftStill(o))delete W.gifts[me][o.id];giftsIn()};
async function eatGift(o){if(!playing||S.z||stallBusy||!giftStill(o))return false;
 if(outdoors()){stallTell('這裡有史萊姆，先到安全的地方再吃');return false}if(clock-ateAt<3){stallTell('嘴巴還是滿的，先吞下去');return false}
 stallBusy=true;try{await commit({[`gifts/${me}/${o.id}`]:null})}catch{stallTell('沒有成功，請再試一次');return false}finally{stallBusy=false}
 giftGone(o);if(playing){const s=`吃了${o.k===me?'背包裡的':nick(o.k)+'送的'}${FOODS[o.t].n}。`+eatFood(o.t);toast(s);if($('bagBox').open)$('bagNote').textContent=s}return true}
async function placeGift(o,z=-1){if(!playing||S.z||stallBusy||!giftStill(o))return false;const room=await mailHome(o.t,GOODS[o.t].hue,0,{[`gifts/${me}/${o.id}`]:null},pay,z);if(!room)return false;
 giftGone(o);stallTell(`${FOODS[o.t].n}寄到${room}了`);return true}

/* ───────── 吃掉帶回民宿的食物 ───────── 物品選單的「吃掉」。別人的不能吃，雲端的規則也不准刪 */
const myDish=f=>!!f.dish&&f.k===me;
async function eatDish(f){if(!playing||S.z||stallBusy||!myDish(f)||!freeNow(f))return false;
 if(outdoors()){toast('這裡有史萊姆，先到安全的地方再吃');return false}if(clock-ateAt<3){toast('嘴巴還是滿的，先吞下去');return false}
 stallBusy=true;const ok=await saveItem(f,null);stallBusy=false;if(ok&&playing)toast(`吃了${f.n}。`+eatFood(f.t));return ok}
ITEM.push({order:15,label:f=>myDish(f)?'吃掉':'',run:f=>eatDish(f)});

/* ───────── 攤子的樣子 ───────── 比別的攤子長一點，掛一排燈籠，招牌畫小吃 */
const snackCart=lakeArt(66,58,r=>{const S='#f2f7fc',G='#f0c96d';
 for(const x of[4,59]){r(x,14,3,44,INK);r(x+1,14,1,42,'#8a5d39')}
 r(15,0,36,13,INK);r(16,1,34,11,'#fbf0d2');r(15,0,36,2,S);
 r(19,4,6,6,INK);r(20,5,4,4,'#f0c96d');r(28,3,2,9,'#c98a4a');r(27,3,4,6,INK);r(28,4,2,4,'#fbf0d2');r(34,4,5,3,INK);r(35,5,3,2,'#c98a5a');r(35,7,3,4,'#e0a94a');r(41,5,7,5,INK);r(42,6,5,3,'#fff');r(42,7,5,1,'#8a4a24');
 for(let i=0;i<10;i++){const k=i%2?'#f4efe2':'#c9484f';r(i*6+3,12,6,11,INK);r(i*6+3,13,6,8,k);r(i*6+4,21,4,1,k)}r(2,11,62,3,INK);r(3,11,60,2,S);
 r(4,24,58,1,INK);for(const x of[8,20,41,53]){r(x+2,24,1,2,INK);r(x,26,6,8,INK);r(x+1,27,4,6,x%3?'#ff8a5a':'#ffd15a');r(x+2,27,1,6,'#fff3cf');r(x+2,34,2,2,'#d9434f')}
 r(28,24,11,5,INK);r(29,25,9,3,'#c9484f');r(29,28,9,9,INK);r(30,29,7,7,'#f0c8a0');r(31,31,1,2,INK);r(35,31,1,2,INK);r(32,34,3,1,'#b3323e');r(27,36,13,8,INK);r(28,37,11,7,'#3f6f8f');r(31,37,5,7,'#fbf0d2');
 r(2,42,62,16,INK);r(3,43,60,3,'#e0b67c');r(3,46,60,11,'#8a5d39');for(let i=0;i<5;i++){r(6+i*12,48,8,7,INK);r(7+i*12,49,6,5,['#f0c96d','#c9484f','#fbf0d2','#c98a5a','#5a9c62'][i])}
 r(6,38,9,5,INK);for(const x of[7,10,12])r(x,39,2,3,'#f0b84a');r(17,37,8,6,INK);r(18,38,6,2,'#e0a94a');r(18,40,6,2,'#fff');r(42,33,2,10,INK);r(46,33,2,10,INK);r(42,34,1,7,'#fbf0d2');r(46,34,1,7,'#fbf0d2');r(52,37,9,6,INK);r(53,38,7,4,'#fff');r(53,40,7,1,'#8a4a24')});
SHORE_ART.push({at:[102.5*T,61*T],glow:[0,-26,110],smoke:[-12,-22],img:snackCart});
for(const x of[101,102,103])BLOCKS.push(at(x,60));
for(const s of[-25,24])LAMPS.push([102.5*T+s,61*T-28,'#ffb27a','bulb',0]);
