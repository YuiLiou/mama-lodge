'use strict';
/* ───────── 小案件 ─────────
   一個人就能解的推理：角色變成 NPC 站在民宿各處，去問話、檢查現場，劃掉不可能的人，說出是誰、幾點、什麼腳印。設計見 docs/case.md，台詞在 case-lines.js。
   ・題目由台灣日期算出來，每天一題、大家同一題，解題過程不傳任何資料；進度只留在這支裝置（store 的 case，每個帳號分開）
   ・四個人用兩種方式各分成兩組（那時候在不在露台、穿什麼），兩種分法不一樣，所以剛好剩一個人
   ・NPC 是角色，不是玩家：只畫在自己的畫面上，不擋路、不傳到雲端，代號是 ~ 加角色（~lulu）。
     LuLu 一直都在派對餐桌旁邊；其他人接案後才出現，破案就離開
   ・要檢查的家具被收起來或搬出民宿時，由 LuLu 轉述，所以一定解得開 */
const CASE_ALL=384,CASE_STEP=155; /* 有幾種題目；每天往前跳幾題，和 384 沒有公因數，384 天內不會重複 */
const CASE_PAIR=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]];
/* 第 n 題的內容，人都是 CASE_WHO 的第幾個：out[0] 九點在露台的、out[1] 十點的；wear[0] 只穿襪子的、wear[1] 穿拖鞋的；
   hour、mark 是案發時間和腳印，odd 是紫柔說的八卦在講誰，who 是犯人 */
function caseMake(n){const cut=k=>{const v=n%k;n=n/k|0;return v},odd=cut(4),mark=cut(2),hour=cut(2),fb=cut(2),fa=cut(2),b=cut(2),a=n%3;
 const flip=(p,f)=>f?[p[1],p[0]]:p,out=flip(CASE_PAIR[a],fa),wear=flip(CASE_PAIR[[0,1,2].filter(i=>i!==a)[b]],fb);
 return{out,wear,hour,mark,odd,who:CASE_WHO.findIndex((_,i)=>!out[hour].includes(i)&&wear[mark].includes(i))}}
const caseFill=(s,q)=>s.replace(/\{(\w)\}/g,(_,k)=>q[k]),caseName=i=>CAST[CASE_WHO[i]].n,casePairName=a=>a.map(caseName).join('和');
/* 某一條線索的內容：嫌疑人和證人說的話，或現場的痕跡 */
function caseClue(id,q){const i=CASE_WHO.indexOf(id),h=CASE_HOUR[q.hour];if(i>=0)return caseFill(CASE_FOLK[id].out,caseTea(i,q));
 if(id==='kucha')return caseFill(CASE_SEEN.kucha.out,{h});if(id==='zirou')return caseFill(CASE_SEEN.zirou.out,{x:CASE_FOLK[CASE_WHO[q.odd]].odd});
 return caseFill(CASE_TRACE[id],{m:CASE_MARK[q.mark],a:casePairName(q.wear[0]),b:casePairName(q.wear[1])})}
/* 第 i 個人幾點在露台、和誰、另一個時間是幾點 */
function caseTea(i,q){const n=q.out[0].includes(i)?0:1;return{h:CASE_HOUR[n],o:CASE_HOUR[1-n],y:caseName(q.out[n].find(j=>j!==i))}}

/* ───────── 進度 ───────── {d 第幾天的題目, n 第幾題, got 找到哪些線索, off 劃掉誰, miss 答錯幾次, done 解開了, told 告訴大家了} */
let caseBook=null,caseFixed=null; /* caseFixed：開發時固定第幾題，網址加 ?case=17，只在本機有效 */
function caseFix(v){caseFixed=LOCAL&&/^\d+$/.test(v??'')?v%CASE_ALL:null;return caseFixed}
caseFix(/[?&]case=(\d+)/.exec(location.search)?.[1]);
const caseDay=()=>Math.floor((srv()+288e5)/864e5),caseNo=d=>caseFixed??d*CASE_STEP%CASE_ALL; /* 台灣時間比世界標準時間早 8 小時 */
/* 正在解的，或今天已經解開的那一題；還沒接就是 null。沒解完的過了半夜可以繼續，解開的隔天就換新的 */
function caseNow(){if(!playing)return null;
 if(!caseBook||caseBook.k!==me){const o=obj(obj(store.get().case)[me]),ok=Number.isInteger(o.d)&&Number.isInteger(o.n)&&o.n>=0&&o.n<CASE_ALL,list=v=>Array.isArray(v)?v:[];
  caseBook={k:me,o:ok?{d:o.d,n:o.n,got:CASE_IDS.filter(id=>list(o.got).includes(id)),off:[0,1,2,3].filter(i=>list(o.off).includes(i)),miss:clamp(o.miss|0,0,99),done:!!o.done,told:!!o.told}:null}}
 const o=caseBook.o;return o&&!(clockAt&&(o.done&&o.d!==caseDay()||caseFixed!==null&&o.n!==caseFixed))?o:null}
function caseSave(){store.set({case:{...obj(store.get().case),[me]:caseBook.o}})}
function caseStart(){const d=caseDay();caseBook={k:me,o:{d,n:caseNo(d),got:[],off:[],miss:0,done:false,told:false}};caseHints=0;caseSave()}

/* ───────── 民宿裡的 NPC ───────── 家具一有變動，map.js 會把 reached 換成新的，這裡才重新找位置 */
const caseHome=f=>!!f&&!f.gone&&FURN.includes(f)&&tiles(f).every(([x,y])=>counterIn(x,y)),caseIsMan=id=>isRole(id);
let caseSpots=null;
function casePlace(){reached??=reachOf(solid);if(caseSpots&&caseSpots.from===reached)return caseSpots.men;const men={},c=counterMan(),used=[[c.x/T-.5,c.y/T-.9]],free=[];
 for(let y=0;y<YARD-2;y++)for(let x=0;x<LODGE;x++)if(walk(x,y)&&!solid[at(x,y)]&&reached[at(x,y)]&&ROOMS[look[at(x,y)]])free.push([x,y]);
 for(const r in CASE_STAND){const[X,Y]=CASE_STAND[r],room=look[at(X,Y)],far=([x,y])=>Math.hypot(x-X,y-Y)+(look[at(x,y)]===room?0:99),ok=free.filter(([x,y])=>used.every(([a,b])=>Math.hypot(a-x,b-y)>=2));
  const s=(ok.length?ok:free.length?free:[DOOR]).reduce((a,b)=>far(b)<far(a)?b:a);used.push(s);men[r]={r,id:'~'+r,x:(s[0]+.5)*T,y:s[1]*T+14}}
 caseSpots={from:reached,men};return men}
/* 現在站在民宿裡的：LuLu 一直都在，其他人只有調查中才在 */
function caseMen(){if(!playing||!clockAt)return[];const o=caseNow(),men=casePlace();return o&&!o.done?Object.values(men):[men.lulu]}
const caseMan=id=>caseMen().find(m=>m.id===id)||null;
const caseManName=r=>CAST[r].n+(roleOf(me)===r?'的分身':''); /* 自己也在扮演這個角色 */
const caseWhere=id=>{const m=caseIsMan(id)&&casePlace()[id],f=F[id];return ROOMS[m?look[at(m.x/T|0,m.y/T|0)]:look[at(f.x,f.y)]]?.[0]||'民宿裡'};
/* 這個人現在能做什麼：{word 按鈕上的字, mark 要不要畫放大鏡, run}。LuLu 負責接案、線索本、看結局，還有轉述不見了的東西 */
function caseManTask(r){const o=caseNow(),id='~'+r;if(talking(id))return{word:'下一句',run:()=>skipLine(id)};
 if(r!=='lulu')return o.got.includes(r)?{word:'聊聊',run:()=>caseChat(r)}:{word:'詢問',mark:true,run:()=>caseFind(r)};
 if(!o)return{word:'接案',mark:true,run:caseTake};if(o.done)return{word:'看結局',run:caseOpen};
 const lost=caseLost(o);return lost?{word:'問線索',mark:true,run:()=>caseFind(lost)}:{word:'線索本',mark:o.got.length===CASE_IDS.length,run:caseOpen}}
const caseLost=o=>CASE_IDS.find(id=>!o.got.includes(id)&&!caseIsMan(id)&&!caseHome(F[id]));
/* core/update.js 找最近的東西時會問；(px,py) 是面前的那一點。減 12 是讓人比旁邊的家具優先 */
function caseNear(px,py){let best=null;for(const m of caseMen()){if(Math.hypot(m.x-S.x,m.y-S.y)>=30)continue;const d=Math.hypot(m.x-px,m.y-py)-12;if(!best||d<best.d)best={npc:m.r,x:m.x,y:m.y-32,d}}
 if(best){const q=caseManTask(best.npc);best.word=q.word;best.use=()=>{if(playing&&!S.z){caseTurn(best);q.run()}}}return best}
function caseTurn(m){const x=m.x-S.x,y=m.y+32-S.y;S.dir=Math.abs(x)>Math.abs(y)?(x<0?1:2):(y<0?3:0)}
/* 問完之後的閒聊，只有自己看得到：先說自己的，再演和我現在角色的那一段（lines.js 的 DUET） */
const caseTold={};
function caseChat(r){const id='~'+r,mine=roleOf(me),n=caseTold[r]=((caseTold[r]??-1)+1)%2;if(!n)return perform(me,id,[[id,(CASE_FOLK[r]||CASE_SEEN[r]).say]]);
 if(mine===r)return perform(me,id,CASE_TWIN.map(l=>[l[0]==='p'?me:id,selfWord(r,l.slice(2))]));
 const flip=KEYS.indexOf(mine)>KEYS.indexOf(r),d=DUET[flip?r+' '+mine:mine+' '+r]||[];perform(me,id,d.map(l=>[(l[0]==='a')!==flip?me:id,l.slice(2)]))}

/* ───────── 找線索 ───────── */
function caseTake(){if(!caseFree()||caseNow()||!clockAt)return;caseStart();caseGo('open')}
function caseFind(id){const o=caseNow();if(!caseFree()||!o||o.done||o.got.includes(id))return;o.got.push(id);caseSave();caseSaid=id;caseGo('clue')}
/* 物品選單：派對餐桌也能接案，現場的東西可以檢查 */
function caseItem(f){const o=caseNow();if(f.id==='buffet')return!clockAt?null:!o?['調查甜甜圈失竊案',caseTake]:o.done?['看今天的案件',caseOpen]:['打開線索本',caseOpen];
 return o&&!o.done&&Object.hasOwn(CASE_TRACE,f.id)&&!o.got.includes(f.id)&&caseHome(f)?['檢查',()=>caseFind(f.id)]:null}
ITEM.push({order:4,label:f=>caseItem(f)?.[0]||'',run:f=>caseItem(f)?.[1]()});

/* ───────── 說出答案 ───────── 回傳 win 全對、luck 人對其他有錯、out 那時候在露台、feet 腳印不合 */
function caseJudge(q,who,hour,mark){return who===q.who?hour===q.hour&&mark===q.mark?'win':'luck':q.out[q.hour].includes(who)?'out':'feet'}
const caseRank=o=>CASE_RANK[Math.min(o.miss,CASE_RANK.length-1)];
/* 給提示：還有沒問的就說在哪裡，都問過就說怎麼合起來看 */
let caseHints=0;
function caseHint(o){const id=CASE_IDS.find(id=>!o.got.includes(id));if(!id)return CASE_LULU[caseHints++%2?'mark':'hour'];const man=caseIsMan(id);
 return caseFill(CASE_LULU[man?'ask':caseHome(F[id])?'look':'left'],{f:man?caseManName(id):F[id].n,r:caseWhere(id)})}

/* ───────── 視窗 ───────── 五頁：open 開場、clue 剛找到的線索、book 線索本、ask 說出答案、end 結局 */
MENUS.push('case');
let casePage='book',caseSaid='',casePick={};
const caseFree=()=>playing&&!S.z&&!S.b&&!C&&!landPlan&&!open();
const caseFace=r=>{const i=new Image;i.src=FACE[r].src;i.alt='';i.className='px';return i};
/* 某個角色說的話 */
const caseTalk=(r,name,cls,...a)=>el('div',{className:'caseSay '+cls},caseFace(r),el('div',{},el('b',{textContent:name}),...a.map(textContent=>el('p',{textContent}))));
const caseLulu=(...a)=>caseTalk('lulu',caseManName('lulu'),'',...a);
function caseOpen(){if(!caseFree()||!caseNow())return;casePage=caseNow().done?'end':'book';caseShow()}
function caseGo(page){casePage=page;caseShow()}
function caseShow(){$('caseNote').textContent='';casePaint();if(!$('case').open)show('case');$('case').scrollTop=0;const b=$('caseActs').querySelectorAll('button:not([disabled])')[0];if(b)b.focus()}
const caseShut=(text='繼續調查',cls='go')=>itemBtn(text,()=>$('case').close(),cls);
/* 換頁或選了東西就重畫，重畫時記得焦點在第幾顆按鈕 */
function casePaint(){const o=caseNow();if(!o){$('case').close();return}const q=caseMake(o.n),spots=()=>[...$('case').querySelectorAll('button')],was=spots().indexOf(document.activeElement);
 const[title,body,acts]=CASE_PAGE[casePage](o,q);$('caseTitle').textContent=title;$('caseBody').replaceChildren(...body);$('caseActs').replaceChildren(...acts);
 if($('case').open&&was>=0){const b=spots()[was];if(b&&!b.disabled)b.focus()}}
const caseClueRow=(id,q)=>el('li',{},el('b',{textContent:caseIsMan(id)?caseManName(id):F[id].n}),el('span',{textContent:caseClue(id,q)}));
/* 一排只能選一個的按鈕 */
const caseChoose=(key,text,list,cls='')=>el('section',{className:cls},el('h3',{textContent:text}),el('div',{className:'casePick'},...list.map(([v,...kids])=>{const b=el('button',{type:'button',onclick(){casePick[key]=v;$('caseNote').textContent='';casePaint()}},...kids);b.setAttribute('aria-pressed',String(casePick[key]===v));return b})));
const CASE_PAGE={
 open:()=>[CASE_NAME,[caseLulu(...CASE_LULU.open),el('p',{className:'hint',textContent:CASE_LULU.how})],[caseShut('開始調查'),itemBtn('看線索本',()=>caseGo('book'))]],
 clue(o,q){const id=caseSaid,all=o.got.length===CASE_IDS.length,text=caseClue(id,q),lost=!caseIsMan(id)&&!caseHome(F[id]);
  return[lost?'LuLu 先看過了':caseIsMan(id)?`詢問${caseManName(id)}`:`檢查${F[id].n}`,[...(lost?[caseLulu(caseFill(CASE_LULU.told,{f:F[id].n}))]:[]),caseIsMan(id)?caseTalk(id,caseManName(id),'own',`「${text}」`):el('p',{className:'caseQuote',textContent:text}),el('p',{className:'hint',textContent:all?CASE_LULU.all:`記在線索本了，還有 ${CASE_IDS.length-o.got.length} 條線索。`})],
   all?[itemBtn('打開線索本',()=>caseGo('book'),'go'),caseShut('先關起來','alt')]:[caseShut(),itemBtn('打開線索本',()=>caseGo('book'))]]},
 book(o,q){const all=o.got.length===CASE_IDS.length,rest=CASE_IDS.filter(id=>!o.got.includes(id)&&!CASE_WHO.includes(id)),tell=o.got.filter(id=>!CASE_WHO.includes(id));return[CASE_NAME,[
   el('h3',{textContent:`線索 ${o.got.length}／${CASE_IDS.length}`}),el('ul',{className:'caseClues'},...tell.map(id=>caseClueRow(id,q)),...(rest.length?[el('li',{className:'none',textContent:'還沒找：'+rest.map(id=>caseIsMan(id)?`${caseManName(id)}（${caseWhere(id)}）`:caseHome(F[id])?`${F[id].n}（${caseWhere(id)}）`:`${F[id].n}（問 LuLu）`).join('、')})]:[])),
   el('h3',{textContent:'嫌疑人'}),el('ul',{className:'caseFolk'},...CASE_WHO.map((r,i)=>{const off=o.off.includes(i),c=caseTea(i,q),b=itemBtn(off?'放回來':'劃掉',()=>{o.off=off?o.off.filter(j=>j!==i):[...o.off,i];caseSave();casePaint()});b.setAttribute('aria-label',`${b.textContent}${caseName(i)}`);
    return el('li',{className:off?'off':''},caseFace(r),el('div',{},el('b',{textContent:caseName(i)+(roleOf(me)===r?'（這是你）':'')}),el('span',{textContent:o.got.includes(r)?`${c.h}和${c.y}在露台，${c.o}在屋裡。`:`還沒問，在${caseWhere(r)}。`})),b)}))],
   [Object.assign(itemBtn(all?'說出答案':'線索到齊才能說出答案',()=>{casePick={};caseGo('ask')},'go'),{disabled:!all}),itemBtn('給我提示',()=>{$('caseNote').textContent='LuLu：'+caseHint(o)}),caseShut('關閉','alt')]]},
 ask(o,q){const{who,hour,mark}=casePick,left=[who,hour,mark].filter(v=>!Number.isInteger(v)).length;return['說出答案',[el('div',{className:'caseAsk'},
   caseChoose('who','是誰？',CASE_WHO.map((r,i)=>[i,caseFace(r),el('span',{textContent:caseName(i)}),...(o.off.includes(i)?[el('small',{textContent:'劃掉了'})]:[])]),'who'),
   caseChoose('hour','幾點動手的？',CASE_HOUR.map((s,i)=>[i,el('span',{textContent:s})])),caseChoose('mark','留下什麼腳印？',CASE_MARK.map((s,i)=>[i,el('span',{textContent:s})])))],
   [Object.assign(itemBtn(left?`還有 ${left} 題沒選`:'就是這樣！',()=>caseAnswer(who,hour,mark),'go'),{disabled:!!left}),itemBtn('回線索本',()=>caseGo('book'))]]},
 end(o,q){const r=CASE_WHO[q.who];return['破案了！',[
   caseLulu(CASE_LULU.win),el('div',{className:'caseSay own'},caseFace(r),el('div',{},el('b',{textContent:`犯人是${caseName(q.who)}`}),el('p',{textContent:`「${CASE_FOLK[r].own}」`}),...(roleOf(me)===r?[el('p',{textContent:selfWord(r,CASE_LULU.self)})]:[]))),
   el('p',{className:'caseRank'},'你的稱號：',el('b',{textContent:caseRank(o)})),el('p',{textContent:`紫柔說的那件事，後來也弄清楚了：${CASE_FOLK[CASE_WHO[q.odd]].why}`}),caseLulu(CASE_LULU.end),el('p',{className:'hint',textContent:'明天會有新的線索，犯人也不一定是同一個。'})],
   [Object.assign(itemBtn(caseTelling?'送出中……':o.told?'已經告訴大家了':'告訴大家',caseTell,'alt'),{disabled:o.told||caseTelling}),caseShut('關閉')]]}
};
function caseAnswer(who,hour,mark){const o=caseNow();if(!o||o.done||o.got.length<CASE_IDS.length)return'';const q=caseMake(o.n),r=caseJudge(q,who,hour,mark);
 if(r==='win'){o.done=true;caseSave();caseGo('end');return r}
 o.miss++;caseSave();$('caseNote').textContent='LuLu：'+caseFill(CASE_LULU[r],{x:caseName(who),m:CASE_MARK[q.mark],o:CASE_MARK[1-q.mark]});return r}
/* 在頻道說一句，不會說出犯人 */
let caseTelling=false;
async function caseTell(){const o=caseNow();if(!o||!o.done||o.told||caseTelling)return false;if(!online){$('caseNote').textContent='連線中斷，連上之後再說';return false}
 caseTelling=true;casePaint();const ok=await chatSend(selfWord(roleOf(me),caseFill(CASE_TELL,{x:caseRank(o)})));caseTelling=false;
 if(ok){o.told=true;caseSave()}if($('case').open){$('caseNote').textContent=ok?'':'沒有送出，請再試一次';casePaint()}return ok}

/* ───────── 畫面 ───────── */
$('caseBtn').onclick=caseOpen;
/* 每一格由 update 呼叫：調查中、人在民宿裡，左上角才有線索本 */
let caseBtnText='';
function caseTick(){const o=caseNow(),b=$('caseBtn'),on=!!o&&!o.done&&!S.z&&!S.b&&!wandering(me)&&placeAt(S.x,S.y)==='lodge',m=o?`線索本 ${o.got.length}／${CASE_IDS.length}`:'';
 if(m!==caseBtnText){caseBtnText=m;b.textContent=m}b.hidden=!on}
/* NPC：站著，偶爾往旁邊看；有人靠近就轉過去 */
function caseItems(g,cx,cy,t){return caseMen().flatMap((m,i)=>{const x=Math.round(m.x-cx),y=Math.round(m.y-cy);if(x<-20||y<-4||x>VW+20||y>VH+36)return[];const a=S.x-m.x,b=S.y-m.y;
 return[{y:m.y,d(){person(g,m.r,x,y,!S.b&&Math.hypot(a,b)<40?Math.abs(a)>Math.abs(b)?(a<0?1:2):(b<0?3:0):[0,0,1,0,0,2][((t/2|0)+i*2)%6],0)}}]})}
/* 頭上的名字，和大家的名字一起排，才不會疊在一起 */
const caseTag={};
function caseTags(cx,cy){const men=caseMen();for(const r in caseTag)if(!men.some(m=>m.r===r))caseTag[r].hidden=true;
 for(const m of men){const e=caseTag[m.r]??=(()=>{const e=el('span',{className:'staff'});$('tags').append(e);return e})(),x=m.x-cx,y=m.y-31-cy,s=caseManName(m.r);if(e.textContent!==s){e.textContent=s;e.w=0}if(!(e.hidden=x<-40||y<0||x>VW+40||y>VH+40))tagged.push({e,x:x*scale,y:y*scale,first:1})}}
/* 放大鏡：還沒問的人、還沒檢查的東西。正對著的那一個已經有箭頭，就不畫 */
function caseMarks(g,r,cx,cy,t){if(!playing||C||landPlan)return;const up=33+Math.ceil(20/scale),o=caseNow();
 const all=[...caseMen().filter(m=>!(near&&near.npc===m.r)&&caseManTask(m.r).mark).map(m=>[m.x,m.y-up]),...(o&&!o.done?Object.keys(CASE_TRACE).map(id=>F[id]).filter(f=>f!==near&&!o.got.includes(f.id)&&caseHome(f)).map(f=>[(f.x+f.w/2)*T,(f.y+f.d)*T-f.h]):[])];
 for(const[X,Y]of all){const x=Math.round(X-cx)-6,y=Math.round(Y-cy)-15+(Math.sin(t*3+X)>0?1:0);if(x<-12||y<-14||x>VW||y>VH)continue;
  r(x+2,y,6,1,INK);r(x+1,y+1,8,1,INK);r(x,y+2,10,6,INK);r(x+1,y+8,8,1,INK);r(x+2,y+9,6,1,INK);r(x+8,y+8,3,3,INK);r(x+10,y+10,3,3,INK);
  r(x+2,y+1,6,8,'#f0c96d');r(x+1,y+2,8,6,'#f0c96d');r(x+3,y+2,4,6,'#d9f2ff');r(x+2,y+3,6,4,'#d9f2ff');r(x+3,y+3,2,1,'#fff');r(x+3,y+4,1,1,'#fff');r(x+9,y+9,1,1,'#c98f4a');r(x+10,y+10,2,2,'#c98f4a')}}
