'use strict';
/* ───────── 環湖集章本 ─────────
   三種章：走到的地方（9 個，一個章是明信片的一格）、碰到的湖（6 個，js/lake/mood.js）、幫過的人（6 個，js/lake/errand.js）。
   只存在這支裝置，每個帳號分開：地方直接看原本就有的紀錄（store 的 places 和 sights，所以以前去過的都算），其他兩種記在 store 的 seals。
   沒有獎金，也不能換東西。從大地圖和船家的選單打開 */
/* 照明信片的位置排，左上到右下。sight 是只能在船上看的；hint 是還沒去過時的提示 */
const SEAL_SPOTS=[
 {id:'pier',n:'水社碼頭',hint:'湖邊有鐘的小屋，停著兩艘船'},
 {id:'walk',n:'湖畔步道',hint:'農村東北角，沿著湖走'},
 {id:'frogs',sight:true,n:'水蛙頭',hint:'九個朋友疊在一起，在湖的東北邊'},
 {id:'cafe',n:'星巴克',hint:'步道走到底，聞得到咖啡'},
 {id:'lalu',n:'拉魯島',hint:'湖中間的小島，要上岸'},
 {id:'lot3',n:'伊達邵空地',hint:'伊達邵往北，沿著湖走到底'},
 {id:'temple',n:'玄光寺',hint:'先聞到茶葉蛋，才看到碼頭'},
 {id:'stars',sight:true,n:'湖中央',hint:'把船停在星星最多的地方'},
 {id:'ita',n:'伊達邵',hint:'湖的東邊，燈籠最多的小街'}
];
/* say 碰到時說的話、now 現在是不是（sky 是 skyNow()）。near 是在湖邊或船上 */
const MOMENTS=[
 {id:'fish',n:'跳起來的魚',hint:'天亮的時候，多看水面幾眼',say:'嘩啦一聲，水面又關起來了。',now:(s,near)=>near&&fishNow(VX,VY).some(f=>moodSeen(f.x,f.y))},
 {id:'fog',n:'清晨的霧',hint:'天剛亮時到湖邊',say:'船像開在雲上面，講話會不自覺變小聲。',now:(s,near)=>near&&lakeFog(s)>.6},
 {id:'gold',n:'金色的湖',hint:'沒有雲的傍晚',say:'夕陽掉進湖裡，碎成一片一片的。',now:(s,near)=>near&&lakeGold(s)>.5},
 {id:'meteor',n:'水裡的流星',hint:'看得到星星的晚上，船停在湖中央',say:'從水面劃過去了。許願要快，湖也在聽。',now(s,near){const m=near&&meteorNow();if(!m||m.q<.2)return false;const h=meteorHead(m);return moodSeen(h.x,h.y)&&lakeWet(h.x/T|0,h.y/T|0)}},
 {id:'flood',n:'泡水的青蛙',hint:'下雨時去水蛙頭',say:'水漲起來了，下面幾隻正在練習憋氣。',now:s=>sightNow==='frogs'&&s.rain>.5&&frogsUp()<5},
 {id:'snow',n:'雪中的小島',hint:'下雪時去拉魯島',say:'整座島都白了，只剩大樹記得自己是綠的。',now:s=>(sightNow==='lalu'||placeOf(me)==='lalu')&&s.snow>.5&&s.cover>.5}
];
const SEALS_DONE='九個地方都走到了！明信片拼好了，在大地圖的集章本裡';
/* 在畫面裡看得到的地方：上面讓開按鈕，下面讓開搖桿 */
const moodSeen=(x,y)=>x>VX+8&&x<VX+VW-8&&y>VY+40&&y<VY+VH-40;

/* ── 有沒有章 ── */
const sealBook=()=>obj(obj(store.get().seals)[me]);
const spotSealed=q=>!!(q.sight?sightsSeen():obj(obj(store.get().places)[me]))[q.id];
const folkSeal=id=>'by_'+id; /* 幫過的人的章：前面加字，星巴克的店和店員才不會是同一個 */
const sealIds=()=>[...MOMENTS.map(q=>q.id),...Object.keys(ERRANDS).map(folkSeal)];
const cardFree=()=>$('sight').hidden&&!open()&&!S.z&&!C&&!landPlan&&!arrive&&clock>=partyCard&&!rankBusy(me)&&placeNow===placeAt(S.x,S.y,!!S.b); /* 可以跳卡片：沒有別的卡片，地名也說過了，也沒有在放升級的白光 */
const spotCount=()=>SEAL_SPOTS.filter(spotSealed).length,sealAll=()=>SEAL_SPOTS.length+sealIds().length,sealCount=()=>spotCount()+sealIds().filter(id=>sealBook()[id]).length;
/* 蓋一個碰到的湖或幫過的人的章，已經有了就是 false */
function sealAdd(id){const was=sealBook();if(was[id])return false;store.set({seals:{...store.get().seals,[me]:{...was,[id]:srv()}}});return true}
const sealNote=()=>{const n=sealCount();return`蓋了第 ${n} 個章`+(n===1?'，打開大地圖看集章本':'')};
/* 第一次走到一個地方時，卡片下面那行小字。places.js 和 lake.js 會問；那個地方沒有章就是空白 */
const spotNote=id=>{const q=SEAL_SPOTS.find(q=>q.id===id);return!q||!spotSealed(q)?'':spotCount()===SEAL_SPOTS.length?SEALS_DONE:sealNote()};

/* 碰到難得的湖。每一格由 boat.js 的 boatTick 呼叫；正在忙、或有別的卡片時先不說 */
let momentAt=-9,momentNext=null; /* 剛碰到的那一種和幾秒時說：魚跳完、流星劃完才跳卡片，不會擋住 */
function momentTick(){if(!playing||clock-momentAt<.3&&clock>=momentAt)return;momentAt=clock;if(!cardFree()||clock<hurtAt+5)return;
 if(momentNext){if(clock<momentNext.at)return;const{q}=momentNext;momentNext=null;if(sealAdd(q.id))placeCard(q.n,q.say,sealNote(),'place first long',4.5);return}
 const s=skyNow(),near=!!S.b||['pier','walk','lalu'].includes(placeOf(me)),had=sealBook(),q=MOMENTS.find(q=>!had[q.id]&&q.now(s,near));if(q)momentNext={q,at:clock+1.3}}

/* ───────── 章的圖 ───────── 24×24，一個顏色。p 畫上去、h 挖空 */
const SEAL_ART={
 pier(p){p(5,11,14,2);p(6,13,2,7);p(11,13,2,7);p(16,13,2,7);p(15,4,2,7);p(13,3,6,4);p(4,21,5,1);p(12,21,7,1)},
 walk(p){p(4,8,16,2);p(4,13,16,2);for(const x of[5,11,17])p(x,5,2,13);p(3,20,7,1);p(13,20,8,1)},
 frogs(p,h){for(const[x,y,w]of[[5,16,14],[7,11,10],[8,6,8]]){p(x,y,w,4);p(x+1,y-1,2,1);p(x+w-3,y-1,2,1);h(x+2,y+1,1,1);h(x+w-3,y+1,1,1)}p(3,21,18,1)},
 cafe(p,h){p(6,9,10,10);p(16,11,3,1);p(18,12,1,4);p(16,16,3,1);p(5,20,13,1);h(8,11,1,6);p(8,4,1,3);p(11,3,1,4);p(14,4,1,3)},
 lalu(p){p(8,4,8,3);p(6,6,12,5);p(8,11,8,1);p(11,12,2,5);p(6,17,12,1);p(4,18,16,2);p(3,21,6,1);p(14,21,7,1)},
 lot3(p,h){for(let i=0;i<7;i++)p(12-i,4+i,i*2,1);p(7,11,10,8);h(11,14,2,5);p(3,20,18,1);p(4,16,1,4);p(19,15,1,5)},
 temple(p,h){p(8,4,8,1);p(6,5,12,2);p(4,7,16,2);p(3,9,2,1);p(19,9,2,1);p(6,10,2,9);p(16,10,2,9);p(10,12,4,7);h(12,12,1,7);p(4,19,16,2)},
 stars(p){for(const[x,y,n]of[[11,8,4],[5,15,2],[18,17,2],[18,5,1],[5,5,1]]){p(x-n+1,y,n*2-1,1);p(x,y-n+1,1,n*2-1);if(n>3)p(x-1,y-1,3,3)}p(8,20,8,1)},
 ita(p,h){p(11,3,2,2);p(7,5,10,1);p(6,6,12,9);p(7,15,10,1);p(11,16,2,5);p(10,18,1,3);p(13,18,1,3);h(9,6,1,9);h(14,6,1,9)},
 fish(p,h){p(8,8,8,7);p(6,10,13,3);p(4,7,3,3);p(4,13,3,3);h(15,10,1,1);p(4,19,5,1);p(12,20,8,1);p(10,4,1,2);p(14,3,1,3)},
 fog(p){p(7,5,12,2);p(3,9,13,2);p(8,13,13,2);p(4,17,12,2);p(18,9,3,2);p(3,13,3,2)},
 gold(p){p(9,5,6,1);p(7,6,10,2);p(6,8,12,4);p(4,14,16,1);p(7,16,10,1);p(9,18,6,1);p(10,20,4,1)},
 meteor(p){p(6,14,4,4);p(5,15,6,2);p(7,13,2,6);for(let i=0;i<9;i++)p(10+i,13-i,i<5?2:1,1);p(17,13,1,3);p(16,14,3,1);p(5,6,1,1)},
 flood(p,h){p(7,8,10,6);p(7,6,3,2);p(14,6,3,2);h(8,7,1,1);h(15,7,1,1);h(10,11,4,1);p(3,15,18,1);p(5,18,6,1);p(13,18,7,1);for(const x of[4,19,12])p(x,3,1,2)},
 snow(p){p(11,4,2,16);p(4,11,16,2);for(const[x,y]of[[6,6],[7,7],[8,8],[17,6],[16,7],[15,8],[6,17],[7,16],[8,15],[17,17],[16,16],[15,15]])p(x,y,1,1);p(9,5,1,1);p(14,5,1,1);p(9,18,1,1);p(14,18,1,1)}
};
const sealPics={};
/* got 是紅色的章，不然只有剪影 */
function sealPic(id,got){const k=id+got;if(!sealPics[k]){const[c,g]=mk(28,28),r=rect(g),paper=got?'#fbf0d2':'#142132',ink=got?'#c23a3f':'#33475f',q=(x,y,w,h)=>r(x+2,y+2,w,h,ink);
  r(2,0,24,28,ink);r(0,2,28,24,ink);r(1,1,26,26,ink);r(2,2,24,24,paper);
  if(SEAL_ART[id])SEAL_ART[id](q,(x,y,w,h)=>r(x+2,y+2,w,h,paper));
  else{const f=LAKE_FOLK[id.slice(3)];if(f.bun)q(10,2,4,3);if(f.hat)q(5,4,14,3);q(7,5,10,10);r(10,11,1,2,paper);r(15,11,1,2,paper);r(12,14,3,1,paper);q(5,16,14,6)}
  sealPics[k]=c}
 const e=el('canvas',{width:28,height:28,className:'px'});e.getContext('2d').drawImage(sealPics[k],0,0);e.setAttribute('aria-hidden','true');return e}

/* ───────── 明信片 ───────── 畫的是現在的湖，所以每次打開天氣和日夜都不一樣。走到一個地方亮一格，九格都亮了自己也在畫面裡 */
const CARD=[216,126];
function sealCard(c){const[w,h]=CARD,g=c.getContext('2d'),r=rect(g),all=spotCount()===SEAL_SPOTS.length;g.imageSmoothingEnabled=false;lakeScene(g,w,h,70.6*T,37.4*T,REDUCED?0:clock);
 if(all){const X=w/2+2,Y=h/2+13;person(g,roleOf(me),X,Y,0,0);g.font='bold 15px system-ui,sans-serif';g.textAlign='left';g.lineJoin='round';g.lineWidth=4;g.strokeStyle=INK;g.strokeText('日月潭',9,h-10);g.fillStyle='#ffe9a8';g.fillText('日月潭',9,h-10)}
 else SEAL_SPOTS.forEach((q,i)=>{if(spotSealed(q))return;const x=i%3*w/3,y=(i/3|0)*h/3;r(x,y,w/3,h/3,'#1a2839');r(x,y,w/3,1,'#33475f');r(x,y,1,h/3,'#33475f');g.drawImage(sealPic(q.id,false),2,2,24,24,x+24,y+9,24,24)});
 r(0,0,w,3,'#fbf0d2');r(0,h-3,w,3,'#fbf0d2');r(0,0,3,h,'#fbf0d2');r(w-3,0,3,h,'#fbf0d2')}

/* ───────── 視窗 ───────── */
const sealRow=(list)=>el('ul',{className:'seals'},...list.map(({id,n,hint,got})=>el('li',{className:got?'got':''},sealPic(id,got),el('b',{textContent:got||!hint?n:'？？？'}),el('small',{textContent:got?'':hint}))));
function sealsOpen(){if(!playing||S.z||C||landPlan||open())return;const had=sealBook(),n=spotCount(),all=SEAL_SPOTS.length,some=(list)=>list.filter(q=>q.got).length;
 const spots=SEAL_SPOTS.map(q=>({...q,got:spotSealed(q)})),moods=MOMENTS.map(q=>({...q,got:!!had[q.id]})),folk=Object.keys(ERRANDS).map(id=>({id:folkSeal(id),n:LAKE_FOLK[id].n,hint:`在${PLACES[STALLS.find(s=>s.id===id).place].n}`,got:!!had[folkSeal(id)]}));
 $('sealSum').textContent=`${sealCount()}／${sealAll()}`;const c=$('sealCard');[c.width,c.height]=CARD;sealCard(c);c.setAttribute('aria-label',n===all?'日月潭的明信片':`明信片，拼好 ${n} 格，一共 ${all} 格`);
 $('sealText').textContent=n===all?`寄件人：${nick(me)}。畫的是現在的湖，換個天氣再打開，就是另一張。`:`走到一個地方就亮一格，還差 ${all-n} 格。`;
 $('sealList').replaceChildren(...[['走到的地方',spots],['碰到的湖',moods],['幫過的人',folk]].flatMap(([t,list])=>[el('h3',{textContent:`${t} ${some(list)}／${list.length}`}),...(list===folk&&some(list)<list.length?[el('p',{textContent:'攤子老闆頭上有「！」，就是有事想請你幫忙。'})]:[]),sealRow(list)]));show('seals');$('seals').scrollTop=0}
$('mapSeals').onclick=()=>{$('map').close();sealsOpen()};
