'use strict';
/* ───────── 成就 ─────────
   專案主人：「新增成就系統 例如吃遍伊達邵美食 可以解成就」。按 J，或從「線上」名單、大地圖打開。
   ・進度直接看原本就有的紀錄（吃過什麼、集章本、等級、寵物、房子、農夫等級），所以以前做過的都算；只有沒紀錄的兩件事用 featMark 記。
   ・解開的寫在雲端 world/feats/<自己>/<代號> = 時間，只能加不能改，換手機也在。這支裝置的 store 也留一份，雲端沒存到就晚一點補存。
     吃過什麼、集章本、featMark 本來就只記在這支裝置，所以還沒解開的進度換手機會重新算。
   ・沒有錢、經驗和東西可以拿：賺錢只能靠打史萊姆。
   代號（id）會寫進存檔，只能用 12 個以內的英文小寫字母，上線後不能改，只能往後加 */
const featFoods=list=>{const a=list(),left=a.filter(id=>!tasted()[id]);return{n:a.length-left.length,all:a.length,left:left.map(id=>FOODS[id].n)}};
const stallFoods=place=>()=>STALLS.filter(s=>s.place===place&&s.food).flatMap(s=>s.food);
const bestLevel=()=>Math.max(...KEYS.map(r=>levelOf(me,r))),petKinds=()=>Object.keys(petsOf(me).p);
const featCount=(n,all)=>({n:Math.min(n,all),all}),featFlag=id=>featCount(obj(obj(store.get().featMarks)[me])[id]?1:0,1);
/* see() 回傳 {n 做到多少, all 要多少, left 還差哪些（可以沒有）} */
const FEATS=[
 {g:'美食',c:'#e8a04f',list:[
  {id:'itafood',n:'吃遍伊達邵',t:'碼頭小吃、烤香菇、紅茶攤，每一樣都吃過',see:()=>featFoods(stallFoods('ita'))},
  {id:'templefood',n:'阿嬤的鍋底',t:'玄光寺茶葉蛋攤的每一樣都吃過',see:()=>featFoods(stallFoods('temple'))},
  {id:'cafefood',n:'窗邊的老位子',t:'星巴克的每一樣都吃過',see:()=>featFoods(stallFoods('cafe'))},
  {id:'farmfood',n:'自己種自己煮',t:'農會廚房的每一道都吃過',see:()=>featFoods(()=>Object.keys(FOODS).filter(id=>FOODS[id].need))},
  {id:'allfood',n:'日月潭吃透透',t:'所有食物都吃過一次',see:()=>featFoods(()=>Object.keys(FOODS))}]},
 {g:'日月潭',c:'#5fb0c9',list:[
  {id:'spots',n:'環湖一圈',t:'集章本的九個地方都走到',see:()=>featCount(spotCount(),SEAL_SPOTS.length)},
  {id:'moods',n:'湖的每一張臉',t:'碰到六種難得的湖',see:()=>featCount(MOMENTS.filter(q=>sealBook()[q.id]).length,MOMENTS.length)},
  {id:'folk',n:'湖邊的好幫手',t:'幫過湖邊每一位老闆的忙',see:()=>{const a=Object.keys(ERRANDS);return featCount(a.filter(id=>sealBook()[folkSeal(id)]).length,a.length)}}]},
 {g:'打史萊姆',c:'#d8606a',list:[
  ...[[10,'levelten','史萊姆看到會緊張'],[30,'levelthirty','荒地的老面孔'],[50,'levelfifty','荒地我家後院']].map(([lv,id,n])=>({id,n,t:`任何一個角色升到 ${lv} 級`,see:()=>featCount(bestLevel(),lv)})),
  {id:'threeroles',n:'一人分飾三角',t:'三個角色都升到 10 級',see:()=>featCount(KEYS.filter(r=>levelOf(me,r)>=10).length,3)}]},
 {g:'生活',c:'#6fb36a',list:[
  {id:'house',n:'有自己的家',t:'在空地蓋 20 格',see:()=>featCount(landMine(),20)},
  {id:'furniture',n:'家具控',t:'同時擺出 20 件自己的家具',see:()=>featCount(Object.values(W.made).filter(o=>o&&o.k===me&&Object.hasOwn(GOODS,o.t)&&!GOODS[o.t].dish).length,20)},
  {id:'farmer',n:'正式農夫',t:'在農會升到正式農夫',see:()=>featCount(farmerLv(me),2)},
  {id:'farmtop',n:'農會的驕傲',t:'農夫升到最高級',see:()=>featCount(farmerLv(me),RANKS.length)},
  {id:'petfirst',n:'多一雙筷子',t:'帶第一隻寵物回家',see:()=>featCount(petKinds().length,1)},
  {id:'petbest',n:'養得真好',t:'一隻寵物長到 10 級',see:()=>featCount(Math.max(0,...petKinds().map(t=>petLv(me,t))),10)},
  {id:'giver',n:'有好吃的想到你',t:'送一份食物給好友',see:()=>featFlag('giver')},
  {id:'jackpot',n:'今天手氣很好',t:'扭蛋機抽中大獎家具',see:()=>featFlag('jackpot')}]}];
const featAll=()=>FEATS.flatMap(g=>g.list.map(q=>({...q,c:g.c})));
const featLocal=()=>obj(obj(store.get().feats)[me]),featCloud=()=>obj(W.feats[me]);
const featGot=id=>Object.hasOwn(featCloud(),id)||Object.hasOwn(featLocal(),id);
const featSum=()=>`${featAll().filter(q=>featGot(q.id)).length}／${featAll().length}`;
/* 沒有別的紀錄可以看的事，做到的時候記一筆 */
function featMark(id){const all=obj(store.get().featMarks);if(obj(all[me])[id])return;store.set({featMarks:{...all,[me]:{...obj(all[me]),[id]:1}}})}

/* ── 每一格由 update.js 呼叫，兩秒看一次。解開就先記下來，等沒有別的卡片時再慶祝 ── */
let featAt=0,featSaveAt=0,featSaving=false,featNews={k:'',list:[]};
function featTick(){if(!playing)return;if(featNews.k!==me)featNews={k:me,list:[]};
 if(clock>=featAt||featAt>clock+2){featAt=clock+2;const fresh=featAll().filter(q=>{if(featGot(q.id))return false;const s=q.see();return s.all>0&&s.n>=s.all});
  if(fresh.length){const now=srv();store.set({feats:{...store.get().feats,[me]:{...featLocal(),...Object.fromEntries(fresh.map(q=>[q.id,now]))}}});featNews.list.push(...fresh);featSaveAt=0;if($('feats').open)featPage()}
  featSave()}
 if(featNews.list.length&&!momentNext&&!toastT&&cardFree()&&clock>=hurtAt+5){const a=featNews.list.splice(0),more=a.length>1;
  placeCard(more?`解開 ${a.length} 個成就`:a[0].n,more?a.map(q=>q.n).slice(0,3).join('、')+(a.length>3?'…':''):a[0].t,`${more?'':'解開成就！'}${touch?'從左上角「線上」':'按 J '}看全部`,'place first long',5);
  if(!REDUCED)for(let i=0;i<20;i++){const q=i*.314;fx.push({c:['#f0c96d','#fff6d0','#9fe0c0'][i%3],x:S.x+Math.cos(q)*7,y:S.y-14+Math.sin(q)*6,vx:Math.cos(q)*62,vy:Math.sin(q)*48-14,g:60,life:.9})}}}
/* 還沒存到雲端的補存；沒成功十分鐘後再試 */
async function featSave(){if(featSaving||clock<featSaveAt&&featSaveAt<=clock+600)return;const k=me,box=featCloud(),mine=featLocal(),ids=featAll().map(q=>q.id).filter(id=>Object.hasOwn(mine,id)&&!Object.hasOwn(box,id));if(!ids.length)return;
 featSaving=true;try{await queue(()=>commit(Object.fromEntries(ids.map(id=>[`feats/${k}/${id}`,NOW]))));W.feats[k]={...Object.fromEntries(ids.map(id=>[id,srv()])),...obj(W.feats[k])}}catch{featSaveAt=clock+600}featSaving=false}

/* ───────── 視窗 ───────── */
function featPic(c,got){const[e,g]=mk(20,24),r=rect(g),a=got?c:'#33475f',b=got?'#f0c96d':'#4a5f78',d=got?'#fff1b0':'#6a7f98';
 r(4,0,5,10,a);r(11,0,5,10,a);r(7,2,6,8,a);r(6,8,8,1,INK);r(4,9,12,1,INK);r(3,10,14,11,INK);r(5,21,10,2,INK);r(5,10,10,11,b);r(4,12,12,7,b);r(6,11,5,1,d);r(5,12,1,4,d);
 if(got){r(9,13,2,6,'#8a5a20');r(7,15,6,2,'#8a5a20')}else r(9,14,2,3,'#1d2b42');e.className='px';e.setAttribute('aria-hidden','true');return e}
function featRow(q){const got=featGot(q.id),s=q.see(),left=s.left||[],more=!got&&left.length&&left.length<s.all?`還差：${left.slice(0,4).join('、')}${left.length>4?`，共 ${left.length} 樣`:''}`:'';
 return el('li',{className:got?'got':''},featPic(q.c,got),el('div',{},el('b',{textContent:q.n}),el('span',{textContent:q.t}),...(more?[el('small',{textContent:more})]:[])),el('em',{textContent:got?'解開了':`${s.n}／${s.all}`}))}
function featPage(){$('featSum').textContent=featSum();$('featList').replaceChildren(...FEATS.flatMap(g=>[el('h3',{textContent:`${g.g} ${g.list.filter(q=>featGot(q.id)).length}／${g.list.length}`}),el('ul',{className:'feats'},...g.list.map(q=>featRow({...q,c:g.c})))]))}
function featsOpen(){if(!playing||S.z||C||landPlan||open())return;featPage();show('feats');$('feats').scrollTop=0}
for(const[id,box]of[['mapFeats','map'],['teamFeats','team']])$(id).onclick=()=>{$(box).close();featsOpen()};
