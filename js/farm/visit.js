'use strict';
/* ───────── 田邊的木牌、留言簿、稻草人、回來時的摘要 ─────────
   W.guest[田主][留言的人] = {t 字、s 印章、at}。每人在同一塊田只留一則，再寫就換掉舊的；田主可以刪。字是別人寫的，一律用 textContent */
const STAMPS=['很棒','加油','好香','路過'],WORD_LONG=20; /* 順序會寫進存檔，只能往後加 */
const HATS=[['斗笠',0],['花環',10],['紅頭巾',30],['小皇冠',60]];
const hatNext=x=>{const h=HATS.find(([,n])=>n>x);return h?`滿 ${h[1]} 點，稻草人可以戴${h[0]}`:'稻草人的帽子都拿到了'};
const guestsOf=k=>Object.entries(obj(W.guest[k])).filter(([w,o])=>isAccount(w)&&o&&Number.isFinite(o.at)&&STAMPS[o.s]).map(([w,o])=>({k:w,t:typeof o.t==='string'?plateCut(o.t,WORD_LONG):'',s:o.s,at:o.at})).sort((a,b)=>b.at-a.at);

/* ───────── 視窗 ───────── */
function guestLine(o,own){return el('li',{},rolePic(roleOf(o.k)),el('div',{},el('b',{textContent:nick(o.k)}),el('span',{textContent:o.t||'（蓋了一個章）'}),el('small',{textContent:ago(o.at)})),el('i',{className:'stamp',textContent:STAMPS[o.s]}),...(own?[Object.assign(itemBtn('刪掉',()=>guestDrop(o.k)),{title:`刪掉${nick(o.k)}的留言`})]:[]))}
function fieldPage(n,note=''){const k=n<0?'demo':fieldWho(n),own=k===me,acts=[],shut=fn=>()=>{$('item').close();fn()};farmRedo=()=>fieldPage(n,note);
 if(k==='demo'||!k){coopCard=el('div',{className:'farmCard'});itemPage({n:k?'農會示範田':'空的田',c:null},k?'農會的人種給大家看的，也可以幫忙澆水。':farmStep()<1?'還沒有人種。到農會報到，就能領一塊田。':'還沒有人種，等新的鄰居來。',[coopCard],[]);itemNow=null;return}
 const f=farmOf(k),all=guestsOf(k),rows=Array.from({length:rowsOpen(k)},(_,i)=>{const row=rowOf(k,i);return row?`${CROPS[row.c].n}${rowLeft(k,i,row)>0?`還要 ${leftText(rowLeft(k,i,row))}`:'可以收了'}`:'空著'}).join('、')||'還在整理';
 if(!own)acts.push(itemBtn(all.some(o=>o.k===me)?'換一則留言':'留言',shut(()=>guestAsk(k)),'go'));
 if(own&&farmerLv(me))acts.push(itemBtn('看農夫證',farmerPage));
 if(own&&Object.keys(DECOS).some(c=>decoOf(me,c)))acts.push(itemBtn('擺裝飾',()=>decoPage()));
 if(own&&f.q>=8){acts.push(itemBtn('稻草人說的話',shut(scareAsk)));HATS.forEach(([h,need],i)=>{if(f.x>=need&&i!==f.h)acts.push(itemBtn(`稻草人戴${h}`,()=>scareHat(i)))})}
 coopCard=el('div',{className:'farmCard'},...(own?[farmStock(),el('small',{textContent:`累積 ${f.x} 點，還有 ${decoSpare()} 點可以換裝飾。${hatNext(f.x)}`})]:f.s&&f.q>=8?[el('p',{textContent:`稻草人說：「${f.s}」`})]:[]),el('ul',{className:'guests'},...all.slice(0,20).map(o=>guestLine(o,own))),...(all.length?[]:[el('small',{textContent:own?'還沒有人留言。去別人的田留一句，對方會看到你。':'還沒有人留言，當第一個吧。'})]));
 itemPage({n:(own?'我的田':`${nick(k)}的田`)+farmerSignText(k),c:null},note||rows,[coopCard],acts);itemNow=null}
function guestAsk(k){const was=guestsOf(k).find(o=>o.k===me);nameAsk({title:`留言給${nick(k)}`,text:`最多 ${WORD_LONG} 個字，不寫字只蓋章也可以。選一個章就會送出。`,label:'留言',long:WORD_LONG,value:was?was.t:'',hold:'路過來看看你的田',acts:STAMPS.map((s,i)=>[`蓋「${s}」`,v=>guestWrite(k,v,i),i?'alt':'go'])})}
async function guestWrite(k,t,s){if(k===me||!isAccount(k))return false;const ok=await farmSave({[`guest/${k}/${me}`]:{...(t?{t}:{}),s,at:NOW}});if(ok)toast(`留在${nick(k)}的田邊了`);return ok}
async function guestDrop(k){const ok=await farmSave({[`guest/${me}/${k}`]:null});if(ok)fieldPage(fieldOf(me));return ok}
function scareAsk(){nameAsk({title:'稻草人說的話',text:`路過的人都看得到，最多 ${WORD_LONG} 個字。`,label:'一句話',long:WORD_LONG,value:farmOf(me).s,hold:'歡迎來看我的田',acts:[['就說這句',v=>scareSay(v),'go']]})}
async function scareSay(s){const ok=await farmSave({[mine4('s')]:s||null});if(ok)toast(s?'稻草人記住了':'稻草人不說話了');return ok}
async function scareHat(h){if(farmOf(me).x<HATS[h][1])return false;const ok=await farmSave({[mine4('h')]:h});if(ok)fieldPage(fieldOf(me),`稻草人換上${HATS[h][0]}了`);return ok}

/* ───────── 有人來過 ───────── 不在的時候和在線上的時候都一樣說：還沒看過的澆水、偷菜和留言，挑空檔講一次，記在這支裝置 */
function farmHello(){if(fieldOf(me)<0||!$('toast')||$('toast').className==='on')return;const seen=farmNote(),had=Array.isArray(seen.wet)?seen.wet:[],wet=[],who=new Set(),hadLoot=Array.isArray(seen.loot)?seen.loot:[],took=[],thief=new Set();
 for(let i=0;i<ROWS;i++){const row=rowOf(me,i);for(const k of rowWet(me,i,row)){if(k===me)continue;const id=`${i}${k}${row.at}`;wet.push(id);if(!had.includes(id))who.add(k)}
  for(const k of lootBy(me,i,row)){const id=`${i}${k}${row.at}`;took.push(id);if(!hadLoot.includes(id))thief.add(k)}}
 const all=guestsOf(me).filter(o=>o.k!==me),last=+seen.guest||0,said=all.filter(o=>o.at>last).map(o=>o.k);if(!who.size&&!said.length&&!thief.size)return;
 farmJot({wet,loot:took,guest:Math.max(last,all.length?all[0].at:0)});toast([who.size?`${farmNames([...who])}幫你的田澆了水`:'',thief.size?`${farmNames([...thief])}來偷菜，你的沒有少`:'',said.length?`${farmNames(said)}在你的田邊留言`:''].filter(Boolean).join('，'))}

/* ───────── 稻草人 ───────── 長得像田主現在的角色，插在木樁上。還沒有的時候只有一根木樁 */
const postArt=lakeArt(5,16,r=>{r(0,0,5,16,INK);r(1,1,3,14,'#a9764a');r(1,1,3,2,'#f2f7fc')});
const scares={};
function scareArt(role,h){return scares[role+h]??=(()=>{const[c,g]=mk(36,46),r=rect(g);r(16,30,4,16,INK);r(17,30,2,15,'#a9764a');r(1,26,34,4,INK);r(2,27,32,2,'#c9955c');for(const x of[1,31])for(let i=0;i<3;i++)r(x+i,24+i%2,1,8,'#e8c66a');
 g.drawImage(IMG[role],0,0,32,32,2,8,32,32);
 if(h===1){for(let i=0;i<7;i++){r(10+i*2,11+i%2,3,3,INK);r(10+i*2,11+i%2,2,2,['#ff9fc0','#f0c96d','#8fd06a'][i%3])}}
 else if(h===2){r(9,9,18,6,INK);r(10,10,16,4,'#d9434f');r(11,11,2,1,'#fff');r(17,12,2,1,'#fff');r(23,11,2,1,'#fff')}
 else if(h===3){r(11,5,14,9,INK);r(12,9,12,4,'#f0c96d');for(const x of[12,17,22])r(x,6,2,3,'#f0c96d');r(17,10,2,2,'#d9434f')}
 else{for(let i=0;i<8;i++){r(17-i*2,5+i,2+i*4,1,i%3===2?'#b98a3e':'#e0b85e')}r(2,12,32,3,INK);r(3,12,30,1,'#f0cf7a');r(3,13,30,1,'#b98a3e')}
 return c})()}
