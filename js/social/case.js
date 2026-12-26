'use strict';
/* ───────── 小案件 ─────────
   一個人就能解的推理：去問五件家具昨晚看到什麼，劃掉不可能的人，說出是誰、幾點、什麼腳印。設計見 docs/case.md，台詞在 case-lines.js。
   ・題目由台灣日期算出來，每天一題、大家同一題，解題過程不傳任何資料；進度只留在這支裝置（store 的 case，每個帳號分開）
   ・四個人用兩種方式各分成兩組（那時候在不在露台、穿什麼），兩種分法不一樣，所以剛好剩一個人
   ・嫌疑人是角色（CASE_WHO），不是玩家
   ・家具被收起來或搬出民宿時，由登記櫃檯轉述，所以一定解得開 */
const CASE_ALL=384,CASE_STEP=155; /* 有幾種題目；每天往前跳幾題，和 384 沒有公因數，384 天內不會重複 */
const CASE_PAIR=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]],CASE_IDS=Object.keys(CASE_CLUE);
/* 第 n 題的內容，人都是 CASE_WHO 的第幾個：out[0] 九點在露台的、out[1] 十點的；wear[0] 只穿襪子的、wear[1] 穿拖鞋的；
   hour、mark 是案發時間和腳印，odd 是沙發說的八卦在講誰，who 是犯人 */
function caseMake(n){const cut=k=>{const v=n%k;n=n/k|0;return v},odd=cut(4),mark=cut(2),hour=cut(2),fb=cut(2),fa=cut(2),b=cut(2),a=n%3;
 const flip=(p,f)=>f?[p[1],p[0]]:p,out=flip(CASE_PAIR[a],fa),wear=flip(CASE_PAIR[[0,1,2].filter(i=>i!==a)[b]],fb);
 return{out,wear,hour,mark,odd,who:CASE_WHO.findIndex((_,i)=>!out[hour].includes(i)&&wear[mark].includes(i))}}
const caseFill=(s,q)=>s.replace(/\{(\w)\}/g,(_,k)=>q[k]),caseName=i=>CAST[CASE_WHO[i]].n,casePairName=a=>a.map(caseName).join('和');
/* 某件家具說的話 */
function caseClue(id,q){if(id==='sofa')return CASE_FOLK[CASE_WHO[q.odd]].odd;const p=id==='deck'?q.out:q.wear;
 return caseFill(CASE_CLUE[id],{h:CASE_HOUR[q.hour],m:CASE_MARK[q.mark],a:casePairName(p[0]),b:casePairName(p[1])})}

/* ───────── 進度 ───────── {d 第幾天的題目, n 第幾題, got 問過哪些家具, off 劃掉誰, miss 答錯幾次, done 解開了, told 告訴大家了} */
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

/* ───────── 去問誰 ───────── */
const caseHome=f=>!!f&&!f.gone&&FURN.includes(f)&&tiles(f).every(([x,y])=>counterIn(x,y));
const caseSpot=id=>caseHome(F[id])?F[id]:F.reception; /* 不在民宿裡的，由登記櫃檯轉述 */
/* 這件家具現在能做什麼：{t 按鈕上的字, id 要問哪一條線索, 沒有就是打開視窗, mark 要不要畫放大鏡}，沒事就是 null */
function caseTask(f){const o=caseNow();if(!o)return clockAt&&f===caseSpot('buffet')?{t:'調查甜甜圈失竊案',mark:true}:null;
 const id=o.done?'':CASE_IDS.find(id=>!o.got.includes(id)&&caseSpot(id)===f);if(id)return{t:'調查',id,mark:true};
 return f===caseSpot('buffet')?{t:o.done?'看今天的案件':'打開線索本',mark:!o.done&&o.got.length===CASE_IDS.length}:null}
function caseRun(f){const q=caseTask(f);if(!q||!caseFree())return;const o=caseNow();
 if(q.id){o.got.push(q.id);caseSave();casePage='clue';caseSaid=q.id}
 else if(!o){caseStart();casePage='open'}else casePage=o.done?'end':'book';
 caseShow()}
ITEM.push({order:4,label:f=>caseTask(f)?.t||'',run:caseRun});
/* 登記櫃檯自己也不在民宿裡時（舊的存檔），櫃檯人員的選單用這個（house/counter.js） */
const caseDesk=()=>{const q=caseTask(F.reception);return q?[itemBtn(q.t,()=>{$('item').close();caseRun(F.reception)})]:[]};

/* ───────── 說出答案 ───────── 回傳 win 全對、luck 人對其他有錯、out 那時候在露台、feet 腳印不合 */
function caseJudge(q,who,hour,mark){return who===q.who?hour===q.hour&&mark===q.mark?'win':'luck':q.out[q.hour].includes(who)?'out':'feet'}
const caseRank=o=>CASE_RANK[Math.min(o.miss,CASE_RANK.length-1)];
/* 給提示：還有沒問的就說在哪裡，都問過就說怎麼合起來看 */
let caseHints=0;
function caseHint(o){const id=CASE_IDS.find(id=>!o.got.includes(id));if(!id)return CASE_LULU[caseHints++%2?'mark':'hour'];
 const f=F[id];return caseHome(f)?caseFill(CASE_LULU.find,{f:f.n,r:ROOMS[look[at(f.x,f.y)]]?.[0]||'民宿裡'}):caseFill(CASE_LULU.left,{f:f.n})}

/* ───────── 視窗 ───────── 五頁：open 開場、clue 剛問到的線索、book 線索本、ask 說出答案、end 結局 */
MENUS.push('case');
let casePage='book',caseSaid='',casePick={};
const caseFree=()=>playing&&!S.z&&!S.b&&!C&&!landPlan&&!open();
const caseFace=r=>{const i=new Image;i.src=FACE[r].src;i.alt='';i.className='px';return i};
/* LuLu 說話。自己正在扮演 LuLu 時，就當成內心的聲音 */
const caseLulu=(...a)=>el('div',{className:'caseSay'},caseFace('lulu'),el('div',{},el('b',{textContent:roleOf(me)==='lulu'?'LuLu（內心的聲音）':'LuLu'}),...a.map(textContent=>el('p',{textContent}))));
function caseOpen(){if(!caseFree()||!caseNow())return;casePage=caseNow().done?'end':'book';caseShow()}
function caseGo(page){casePage=page;caseShow()}
function caseShow(){$('caseNote').textContent='';casePaint();if(!$('case').open)show('case');$('case').scrollTop=0;const b=$('caseActs').querySelectorAll('button:not([disabled])')[0];if(b)b.focus()}
const caseShut=(text='繼續調查',cls='go')=>itemBtn(text,()=>$('case').close(),cls);
/* 換頁或選了東西就重畫，重畫時記得焦點在第幾顆按鈕 */
function casePaint(){const o=caseNow();if(!o){$('case').close();return}const q=caseMake(o.n),spots=()=>[...$('case').querySelectorAll('button')],was=spots().indexOf(document.activeElement);
 const[title,body,acts]=CASE_PAGE[casePage](o,q);$('caseTitle').textContent=title;$('caseBody').replaceChildren(...body);$('caseActs').replaceChildren(...acts);
 if($('case').open&&was>=0){const b=spots()[was];if(b&&!b.disabled)b.focus()}}
const caseClueRow=(id,q)=>el('li',{},el('b',{textContent:F[id].n}),el('span',{textContent:caseClue(id,q)}));
/* 一排只能選一個的按鈕 */
const caseChoose=(key,text,list,cls='')=>el('section',{className:cls},el('h3',{textContent:text}),el('div',{className:'casePick'},...list.map(([v,...kids])=>{const b=el('button',{type:'button',onclick(){casePick[key]=v;$('caseNote').textContent='';casePaint()}},...kids);b.setAttribute('aria-pressed',String(casePick[key]===v));return b})));
const CASE_PAGE={
 open:()=>[CASE_NAME,[caseLulu(...CASE_LULU.open),el('p',{className:'hint',textContent:CASE_LULU.how})],[caseShut('開始調查'),itemBtn('看線索本',()=>caseGo('book'))]],
 clue(o,q){const f=F[caseSaid],home=caseHome(f),all=o.got.length===CASE_IDS.length;
  return[`${home?f.n:'登記櫃檯'}說……`,[...(home?[]:[el('p',{textContent:caseFill(CASE_DESK,{f:f.n})})]),el('p',{className:'caseQuote',textContent:`「${caseClue(caseSaid,q)}」`}),el('p',{className:'hint',textContent:all?CASE_LULU.all:`記在線索本了，還有 ${CASE_IDS.length-o.got.length} 件家具沒問。`})],
   all?[itemBtn('打開線索本',()=>caseGo('book'),'go'),caseShut('先關起來','alt')]:[caseShut(),itemBtn('打開線索本',()=>caseGo('book'))]]},
 book(o,q){const all=o.got.length===CASE_IDS.length;return[CASE_NAME,[
   el('h3',{textContent:`線索 ${o.got.length}／${CASE_IDS.length}`}),el('ul',{className:'caseClues'},...o.got.map(id=>caseClueRow(id,q)),...(all?[]:[el('li',{className:'none',textContent:`還有 ${CASE_IDS.length-o.got.length} 件家具沒問，找有放大鏡的。`})])),
   el('h3',{textContent:'嫌疑人'}),el('ul',{className:'caseFolk'},...CASE_WHO.map((r,i)=>{const off=o.off.includes(i),b=itemBtn(off?'放回來':'劃掉',()=>{o.off=off?o.off.filter(j=>j!==i):[...o.off,i];caseSave();casePaint()});b.setAttribute('aria-label',`${b.textContent}${caseName(i)}`);
    return el('li',{className:off?'off':''},caseFace(r),el('div',{},el('b',{textContent:caseName(i)+(roleOf(me)===r?'（這是你）':'')}),el('span',{textContent:`「${CASE_FOLK[r].say}」`})),b)}))],
   [Object.assign(itemBtn(all?'說出答案':'線索到齊才能說出答案',()=>{casePick={};caseGo('ask')},'go'),{disabled:!all}),itemBtn('給我提示',()=>{$('caseNote').textContent='LuLu：'+caseHint(o)}),caseShut('關閉','alt')]]},
 ask(o,q){const{who,hour,mark}=casePick,left=[who,hour,mark].filter(v=>!Number.isInteger(v)).length;return['說出答案',[el('div',{className:'caseAsk'},
   caseChoose('who','是誰？',CASE_WHO.map((r,i)=>[i,caseFace(r),el('span',{textContent:caseName(i)}),...(o.off.includes(i)?[el('small',{textContent:'劃掉了'})]:[])]),'who'),
   caseChoose('hour','幾點動手的？',CASE_HOUR.map((s,i)=>[i,el('span',{textContent:s})])),caseChoose('mark','留下什麼腳印？',CASE_MARK.map((s,i)=>[i,el('span',{textContent:s})])))],
   [Object.assign(itemBtn(left?`還有 ${left} 題沒選`:'就是這樣！',()=>caseAnswer(who,hour,mark),'go'),{disabled:!!left}),itemBtn('回線索本',()=>caseGo('book'))]]},
 end(o,q){const r=CASE_WHO[q.who];return['破案了！',[
   caseLulu(CASE_LULU.win),el('div',{className:'caseSay own'},caseFace(r),el('div',{},el('b',{textContent:`犯人是${caseName(q.who)}`}),el('p',{textContent:`「${CASE_FOLK[r].own}」`}),...(roleOf(me)===r?[el('p',{textContent:selfWord(r,CASE_LULU.self)})]:[]))),
   el('p',{className:'caseRank'},'你的稱號：',el('b',{textContent:caseRank(o)})),el('p',{textContent:`沙發說的那件事，後來也弄清楚了：${CASE_FOLK[CASE_WHO[q.odd]].why}`}),caseLulu(CASE_LULU.end),el('p',{className:'hint',textContent:'明天會有新的線索，犯人也不一定是同一個。'})],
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
/* 放大鏡：還沒問過的家具上面。正對著的那一件已經有箭頭，就不畫 */
function caseMarks(g,r,cx,cy,t){if(!playing||C||landPlan)return;
 for(const id of new Set(['buffet',...CASE_IDS].map(id=>caseSpot(id)))){if(id===near||!caseHome(id)||!caseTask(id)?.mark)continue;
  const x=Math.round((id.x+id.w/2)*T-cx)-6,y=(id.y+id.d)*T-id.h-cy-15+(Math.sin(t*3+id.x)>0?1:0);if(x<-12||y<-14||x>VW||y>VH)continue;
  r(x+2,y,6,1,INK);r(x+1,y+1,8,1,INK);r(x,y+2,10,6,INK);r(x+1,y+8,8,1,INK);r(x+2,y+9,6,1,INK);r(x+8,y+8,3,3,INK);r(x+10,y+10,3,3,INK);
  r(x+2,y+1,6,8,'#f0c96d');r(x+1,y+2,8,6,'#f0c96d');r(x+3,y+2,4,6,'#d9f2ff');r(x+2,y+3,6,4,'#d9f2ff');r(x+3,y+3,2,1,'#fff');r(x+3,y+4,1,1,'#fff');r(x+9,y+9,1,1,'#c98f4a');r(x+10,y+10,2,2,'#c98f4a')}}
