'use strict';
/* ───────── 小案件 ─────────
   一個人就能解的推理：角色變成 NPC 站在民宿各處，去問話、檢查現場，劃掉不可能的人，說出是誰、幾點、什麼腳印。設計見 docs/case.md，台詞在 case-lines.js，說話的框框在 npc-talk.js。
   ・每個人的題目都不一樣：第一次隨機抽，之後每接一案就換一題，384 題內不重複。解完或時間到可以馬上再接
   ・接案後倒數三分鐘。看對話時時鐘停著，但每問一次花 3 秒；線索本開著時時鐘照走。答案只能說一次，答錯或時間到就是失敗，會公布犯人
   ・解題過程不傳任何資料；進度和剩下的時間只留在這支裝置（store 的 case，每個帳號分開），關掉網頁再回來會接著算
   ・四個人用兩種方式各分成兩組（那時候在不在露台、穿什麼），兩種分法不一樣，所以剛好剩一個人
   ・NPC 是角色，不是玩家：只畫在自己的畫面上，不擋路、不傳到雲端，代號是 ~ 加角色（~lulu）。
     LuLu 一直都在派對餐桌旁邊；其他人接案後才出現，破案就離開
   ・要檢查的家具被收起來或搬出民宿時，由 LuLu 轉述，所以一定解得開 */
const CASE_ALL=384,CASE_STEP=155; /* 有幾種題目；再接一案時往前跳幾題，和 384 沒有公因數，384 題內不會重複 */
const CASE_TIME=180,CASE_ASK=3,CASE_FAST=[75,120]; /* 一案幾秒；問一次、檢查一次花幾秒；幾秒內破案算神速名偵探、名偵探（最快大約 45 秒） */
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

/* ───────── 進度 ───────── {n 第幾題, left 剩幾秒, got 找到哪些線索, off 劃掉誰, done 結束了, lost 失敗了, wrong 答錯時說的 [誰,幾點,腳印]（時間到是 null）, seen 看過結局, told 告訴大家了, best 最快幾秒破案（0 是還沒有）}
   改成計時之前的進度沒有 left，不接著用，只記得做過哪一題 */
let caseBook=null,caseFixed=null; /* caseFixed：開發時固定第幾題，網址加 ?case=17，只在本機有效 */
function caseFix(v){caseFixed=LOCAL&&/^\d+$/.test(v??'')?v%CASE_ALL:null;return caseFixed}
caseFix(/[?&]case=(\d+)/.exec(location.search)?.[1]);
function caseLoad(){if(caseBook&&caseBook.k===me)return caseBook;const o=obj(obj(store.get().case)[me]),ok=Number.isInteger(o.n)&&o.n>=0&&o.n<CASE_ALL,list=v=>Array.isArray(v)?v:[],num=(v,b)=>Number.isFinite(v)?clamp(v,0,b):0;
 return caseBook={k:me,last:ok?o.n:null,o:ok&&Number.isFinite(o.left)?{n:o.n,left:num(o.left,CASE_TIME),got:CASE_IDS.filter(id=>list(o.got).includes(id)),off:[0,1,2,3].filter(i=>list(o.off).includes(i)),done:!!o.done,lost:!!o.lost,wrong:Array.isArray(o.wrong)&&o.wrong.length===3&&o.wrong.every((v,i)=>Number.isInteger(v)&&v>=0&&v<(i?2:4))?o.wrong:null,seen:!!o.seen,told:!!o.told,best:num(o.best,CASE_TIME)}:null}}
/* 正在解的，或上一次結束的那一案；從來沒接過就是 null */
function caseNow(){if(!playing)return null;const o=caseLoad().o;return o&&!(caseFixed!==null&&o.n!==caseFixed)?o:null}
const caseOn=()=>{const o=caseNow();return o&&!o.done?o:null};
function caseSave(){store.set({case:{...obj(store.get().case),[me]:caseBook.o}})}
function caseStart(){const b=caseLoad(),n=caseFixed??(b.last===null?Math.random()*CASE_ALL|0:(b.last+CASE_STEP)%CASE_ALL),best=b.o?b.o.best:0;
 caseBook={k:me,last:n,o:{n,left:CASE_TIME,got:[],off:[],done:false,lost:false,wrong:null,seen:false,told:false,best}};caseSave()}
const caseUsed=o=>Math.max(1,Math.round(CASE_TIME-o.left)); /* 花了幾秒，含問話扣的 */
const caseClock=s=>{s=Math.ceil(s);return`${s/60|0}:${String(s%60).padStart(2,'0')}`},caseSpan=s=>s<60?`${s} 秒`:`${s/60|0} 分${s%60?` ${s%60} 秒`:'鐘'}`;
/* 解案時說話：先扣 3 秒，看對話時時鐘停著（caseTick） */
function caseSay(list,done){const o=caseOn();if(o){o.left=Math.max(0,o.left-CASE_ASK);caseSave()}npcSay(list,done)}

/* ───────── 民宿裡的 NPC ───────── 家具一有變動，map.js 會把 reached 換成新的，這裡才重新找位置 */
const caseHome=f=>!!f&&!f.gone&&FURN.includes(f)&&tiles(f).every(([x,y])=>counterIn(x,y)),caseIsMan=id=>isRole(id);
let caseSpots=null;
/* 每個人想站的格子（stand）換成真的站得下的：被家具擋住就找同一個房間最近的空位，和 used 裡的位置至少隔 gap 格。故事模式也用 */
function npcSpots(stand,used,gap=2){reached??=reachOf(solid);used=[...used];const out={},free=[];
 for(let y=0;y<YARD-2;y++)for(let x=0;x<LODGE;x++)if(walk(x,y)&&!solid[at(x,y)]&&reached[at(x,y)]&&ROOMS[look[at(x,y)]])free.push([x,y]);
 for(const r in stand){const[X,Y]=stand[r],room=look[at(X,Y)],far=([x,y])=>Math.hypot(x-X,y-Y)+(look[at(x,y)]===room?0:99),ok=free.filter(([x,y])=>used.every(([a,b])=>Math.hypot(a-x,b-y)>=gap));
  const s=(ok.length?ok:free.length?free:[DOOR]).reduce((a,b)=>far(b)<far(a)?b:a);used.push(s);out[r]=s}
 return out}
function casePlace(){reached??=reachOf(solid);if(caseSpots&&caseSpots.from===reached)return caseSpots.men;const men={},c=counterMan(),at=npcSpots(CASE_STAND,[[c.x/T-.5,c.y/T-.9]]);
 for(const r in at)men[r]={r,id:'~'+r,x:(at[r][0]+.5)*T,y:at[r][1]*T+14};caseSpots={from:reached,men};return men}
/* 現在站在民宿裡的：LuLu 一直都在，其他人只有調查中才在 */
function caseMen(){if(!playing)return[];if(eveOn())return eveMen();const men=casePlace();return caseOn()?Object.values(men):[men.lulu]}
const caseMan=id=>caseMen().find(m=>m.id===id)||null;
const caseManName=r=>CAST[r].n+(roleOf(me)===r?'的分身':''); /* 自己也在扮演這個角色 */
const caseWhere=id=>{const m=caseIsMan(id)&&casePlace()[id],f=F[id];return ROOMS[m?look[at(m.x/T|0,m.y/T|0)]:look[at(f.x,f.y)]]?.[0]||'民宿裡'};
/* 這個人現在能做什麼：{word 按鈕上的字, mark 要不要畫放大鏡, run}。LuLu 負責接案、線索本、還沒看完的結局，還有轉述不見了的東西 */
function caseManTask(r){if(eveOn())return eveTask(r);const o=caseNow();
 if(r!=='lulu')return o.got.includes(r)?{word:'聊聊',run:()=>caseChat(r)}:{word:'詢問',mark:true,run:()=>caseFind(r)};
 if(!o||o.done&&o.seen)return{word:'接案',mark:true,run:()=>evePage('pick')};if(o.done)return{word:'看結局',mark:true,run:caseEnding};
 const lost=caseLost(o);return lost?{word:'問線索',mark:true,run:()=>caseFind(lost)}:{word:'線索本',mark:o.got.length===CASE_IDS.length,run:caseOpen}}
const caseLost=o=>CASE_IDS.find(id=>!o.got.includes(id)&&!caseIsMan(id)&&!caseHome(F[id]));
/* core/update.js 找最近的東西時會問；(px,py) 是面前的那一點。減 12 是讓人比旁邊的家具優先 */
function caseNear(px,py){let best=null;for(const m of caseMen()){if(Math.hypot(m.x-S.x,m.y-S.y)>=30)continue;const d=Math.hypot(m.x-px,m.y-py)-12;if(!best||d<best.d)best={npc:m.r,x:m.x,y:m.y-32,d}}
 if(best){const q=caseManTask(best.npc);best.word=q.word;best.use=()=>{if(playing&&!S.z){caseTurn(best);q.run()}}}return best}
function caseTurn(m){const x=m.x-S.x,y=m.y+32-S.y;S.dir=Math.abs(x)>Math.abs(y)?(x<0?1:2):(y<0?3:0)}
/* 說話：某個 NPC、我自己 */
const caseSpeak=(r,text)=>[r,caseManName(r),text],caseMe=text=>[roleOf(me),nick(me),text];
/* 問完之後的閒聊：先說自己的，再演和我現在角色的那一段（lines.js 的 DUET） */
const caseTold={};
function caseChat(r){const mine=roleOf(me),n=caseTold[r]=((caseTold[r]??-1)+1)%2;if(!n)return caseSay([caseSpeak(r,(CASE_FOLK[r]||CASE_SEEN[r]).say)]);
 if(mine===r)return caseSay(CASE_TWIN.map(l=>(l[0]==='p'?caseMe:s=>caseSpeak(r,s))(selfWord(r,l.slice(2)))));
 const flip=KEYS.indexOf(mine)>KEYS.indexOf(r),d=DUET[flip?r+' '+mine:mine+' '+r]||[];caseSay(d.map(l=>(l[0]==='a')!==flip?caseMe(l.slice(2)):caseSpeak(r,l.slice(2))))}

/* ───────── 找線索 ───────── */
/* 第一次接案說明全部的規則，之後長話短說。說完（或按 Esc 跳過）就開始倒數 */
function caseTake(){if(!caseFree()||caseOn())return;const first=!caseNow();caseStart();npcSay((first?CASE_LULU.open:CASE_LULU.again).map(s=>caseSpeak('lulu',s)))}
/* 聽完最後一句才會記進線索本，中途離開就要再問一次 */
function caseFind(id){const o=caseNow();if(!caseFree()||!o||o.done||o.got.includes(id))return;const text=caseClue(id,caseMake(o.n));
 caseSay(caseIsMan(id)?[caseSpeak(id,text)]:caseHome(F[id])?[[null,F[id].n,text]]:[caseSpeak('lulu',caseFill(CASE_LULU.told,{f:F[id].n})),caseSpeak('lulu',text)],()=>{if(caseNow()!==o||o.done||o.got.includes(id))return;
  o.got.push(id);caseSave();const n=CASE_IDS.length-o.got.length;toast(n?`記在線索本了，還有 ${n} 條線索`:'線索到齊了！打開線索本說出答案')})}
/* 物品選單：派對餐桌也能接案，現場的東西可以檢查 */
function caseItem(f){const o=caseNow();if(f.id==='buffet')return!o?['調查甜甜圈失竊案',caseTake]:o.done?['看上次的結果',caseOpen]:['打開線索本',caseOpen];
 return o&&!o.done&&Object.hasOwn(CASE_TRACE,f.id)&&!o.got.includes(f.id)&&caseHome(f)?['檢查',()=>caseFind(f.id)]:null}
ITEM.push({order:4,label:f=>caseItem(f)?.[0]||'',run:f=>caseItem(f)?.[1]()});

/* ───────── 說出答案 ───────── */
const caseRight=(q,who,hour,mark)=>who===q.who&&hour===q.hour&&mark===q.mark;
const caseRank=o=>o.lost?o.wrong?CASE_WRONG:CASE_LATE:CASE_RANK[CASE_FAST.filter(s=>caseUsed(o)>s).length];

/* ───────── 視窗 ───────── 三頁：book 線索本、ask 說出答案、end 結局 */
MENUS.push('case');
let casePage='book',casePick={};
const caseFree=()=>playing&&!S.z&&!S.b&&!C&&!landPlan&&!open();
const caseFace=r=>{const i=new Image;i.src=FACE[r].src;i.alt='';i.className='px';return i};
function caseOpen(){if(!caseFree()||!caseNow())return;casePage=caseNow().done?'end':'book';caseShow()}
function caseGo(page){casePage=page;caseShow()}
function caseShow(){$('caseNote').textContent='';caseCopy=false;if(casePage==='end'&&!caseNow().seen){caseNow().seen=true;caseSave()}casePaint();if(!$('case').open)show('case');$('case').scrollTop=0;const b=$('caseActs').querySelectorAll('button:not([disabled])')[0];if(b)b.focus()}
const caseShut=(text='繼續調查',cls='go')=>itemBtn(text,()=>$('case').close(),cls);
/* 換頁或選了東西就重畫，重畫時記得焦點在第幾顆按鈕 */
function casePaint(){const o=caseNow();if(!o){$('case').close();return}const q=caseMake(o.n),spots=()=>[...$('case').querySelectorAll('button')],was=spots().indexOf(document.activeElement);
 const[title,body,acts]=CASE_PAGE[casePage](o,q);$('caseTitle').textContent=title;caseTimePaint();$('caseBody').replaceChildren(...body);$('caseActs').replaceChildren(...acts);
 if($('case').open&&was>=0){const b=spots()[was];if(b&&!b.disabled)b.focus()}}
const caseClueRow=(id,q)=>el('li',{},el('b',{textContent:caseIsMan(id)?caseManName(id):F[id].n}),el('span',{textContent:caseClue(id,q)}));
/* 一排只能選一個的按鈕 */
const caseChoose=(key,text,list,cls='')=>el('section',{className:cls},el('h3',{textContent:text}),el('div',{className:'casePick'},...list.map(([v,...kids])=>{const b=el('button',{type:'button',onclick(){casePick[key]=v;$('caseNote').textContent='';casePaint()}},...kids);b.setAttribute('aria-pressed',String(casePick[key]===v));return b})));
const CASE_PAGE={
 book(o,q){const all=o.got.length===CASE_IDS.length,rest=CASE_IDS.filter(id=>!o.got.includes(id)&&!CASE_WHO.includes(id)),tell=o.got.filter(id=>!CASE_WHO.includes(id));return[CASE_NAME,[
   el('h3',{textContent:`線索 ${o.got.length}／${CASE_IDS.length}`}),el('ul',{className:'caseClues'},...tell.map(id=>caseClueRow(id,q)),...(rest.length?[el('li',{className:'none',textContent:'還沒找：'+rest.map(id=>caseIsMan(id)?`${caseManName(id)}（${caseWhere(id)}）`:caseHome(F[id])?`${F[id].n}（${caseWhere(id)}）`:`${F[id].n}（問 LuLu）`).join('、')})]:[])),
   el('h3',{textContent:'嫌疑人'}),el('ul',{className:'caseFolk'},...CASE_WHO.map((r,i)=>{const off=o.off.includes(i),c=caseTea(i,q),b=itemBtn(off?'放回來':'劃掉',()=>{o.off=off?o.off.filter(j=>j!==i):[...o.off,i];caseSave();casePaint()});b.setAttribute('aria-label',`${b.textContent}${caseName(i)}`);
    return el('li',{className:off?'off':''},caseFace(r),el('div',{},el('b',{textContent:caseName(i)+(roleOf(me)===r?'（這是你）':'')}),el('span',{textContent:o.got.includes(r)?`${c.h}和${c.y}在露台，${c.o}在屋裡。`:`還沒問，在${caseWhere(r)}。`})),b)}))],
   [Object.assign(itemBtn(all?'說出答案':'線索到齊才能說出答案',()=>{casePick={};caseGo('ask')},'go'),{disabled:!all}),caseShut('關閉','alt')]]},
 ask(o,q){const{who,hour,mark}=casePick,left=[who,hour,mark].filter(v=>!Number.isInteger(v)).length;return['說出答案',[el('div',{className:'caseAsk'},
   caseChoose('who','是誰？',CASE_WHO.map((r,i)=>[i,caseFace(r),el('span',{textContent:caseName(i)}),...(o.off.includes(i)?[el('small',{textContent:'劃掉了'})]:[])]),'who'),
   caseChoose('hour','幾點動手的？',CASE_HOUR.map((s,i)=>[i,el('span',{textContent:s})])),caseChoose('mark','留下什麼腳印？',CASE_MARK.map((s,i)=>[i,el('span',{textContent:s})]))),el('p',{className:'hint caseOnce',textContent:'只能回答一次，答錯就失敗。'})],
   [Object.assign(itemBtn(left?`還有 ${left} 題沒選`:'就是這樣！',()=>caseAnswer(who,hour,mark),'go'),{disabled:!!left}),itemBtn('回線索本',()=>caseGo('book'))]]},
 end(o,q){const r=CASE_WHO[q.who],again=itemBtn('再接一案',()=>{$('case').close();caseTake()},o.lost?'go':'alt');
  const who=el('div',{className:'caseSay own'},caseFace(r),el('div',{},el('b',{textContent:`犯人是${caseName(q.who)}`}),el('p',{textContent:`${CASE_HOUR[q.hour]}動手，留下${CASE_MARK[q.mark]}的印子。`})));
  if(o.lost)return[o.wrong?'答錯了':'時間到了',[who,...(o.wrong?[el('p',{textContent:`你說的是${caseName(o.wrong[0])}、${CASE_HOUR[o.wrong[1]]}、${CASE_MARK[o.wrong[2]]}。`})]:[]),el('p',{className:'caseRank'},'你的稱號：',el('b',{textContent:caseRank(o)})),el('p',{className:'hint',textContent:'再接一案，線索會全部換過。'})],[again,caseShut('關閉')]];
  return['破案了！',[caseCard(o,q),el('p',{className:'hint',textContent:`${caseUsed(o)===o.best?'這是你最快的一次！':`你最快的一次是 ${caseSpan(o.best)}。`}${touch?'長按':'在圖片上按右鍵，'}可以存成圖片。`}),...(caseCopy?[Object.assign(el('textarea',{id:'caseCopy',readOnly:true,rows:3,value:caseShareText(o)+caseLink()}),{ariaLabel:'分享文字'})]:[])],
   [itemBtn('分享成就',caseShare,'go'),Object.assign(itemBtn(caseTelling?'送出中……':o.told?'說過了':'在頻道說',caseTell,'alt'),{disabled:o.told||caseTelling}),again,caseShut('關閉','alt')]]}
};
/* 結局：LuLu、犯人自白、紫柔說明八卦，都說完才看成績。失敗的沒有八卦 */
function caseEnding(){const o=caseNow();if(!o||!o.done)return;const q=caseMake(o.n),r=CASE_WHO[q.who];
 npcSay([caseSpeak('lulu',o.wrong?CASE_LULU.miss:o.lost?CASE_LULU.late:CASE_LULU.win),caseSpeak(r,CASE_FOLK[r].own),...(roleOf(me)===r?[caseMe(selfWord(r,CASE_LULU.self))]:[]),...(o.lost?[]:[caseSpeak('zirou',CASE_SEEN.zirou.why+CASE_FOLK[CASE_WHO[q.odd]].why)]),caseSpeak('lulu',CASE_LULU.end)],()=>caseGo('end'))}
/* 只能回答一次：三題有一題錯就是失敗，直接看結局 */
function caseAnswer(who,hour,mark){const o=caseOn();if(!o||o.got.length<CASE_IDS.length)return'';const win=caseRight(caseMake(o.n),who,hour,mark);o.done=true;
 if(win){const s=caseUsed(o);o.best=o.best?Math.min(o.best,s):s}else{o.lost=true;o.wrong=[who,hour,mark]}
 caseSave();$('case').close();caseEnding();return win?'win':'miss'}
/* 分享到遊戲外面：系統分享（含圖片）→ 複製文字 → 顯示文字讓人自己複製。圖片和文字只有角色，不會有帳號 */
let caseFile=null,caseCopy=false;
const caseShareText=o=>`我在《一起改造民宿》花了 ${caseSpan(caseUsed(o))}，破了甜甜圈失竊案，稱號是「${caseRank(o)}」！`;
function caseLink(){return location.protocol==='https:'?' '+location.href.split(/[?#]/)[0]+'?openExternalBrowser=1':''} /* 這個參數讓 LINE 用外面的瀏覽器打開 */
async function caseShare(){const o=caseNow();if(!o||!o.done||o.lost)return'';const nav=window.navigator||{},m=caseShareText(o)+caseLink();
 if(nav.share){const tries=[{text:m}];if(caseFile&&nav.canShare&&nav.canShare({files:[caseFile]}))tries.unshift({files:[caseFile],text:m});
  for(const d of tries)try{await nav.share(d);return'share'}catch(e){if(e.name==='AbortError')return''}}
 try{await nav.clipboard.writeText(m);$('caseNote').textContent='已複製，可以貼給朋友了';return'copy'}catch{caseCopy=true;casePaint();$('caseNote').textContent='請複製上面的文字';const e=$('caseBody').querySelector('textarea');e.focus();if(e.select)e.select();return'text'}}
/* 偵探報告：畫成一張圖，手機可以長按儲存 */
function caseCard(o,q){const W=640,H=640,[c,g]=mk(W,H),r=rect(g),me1=roleOf(me),bad=CASE_WHO[q.who];
 const txt=(t,x,y,z,col=INK,al='left')=>{g.font=`700 ${z}px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif`;g.fillStyle=col;g.textAlign=al;g.fillText(t,x,y)},face=(k,x,y,s)=>{r(x-4,y-4,s+8,s+8,INK);r(x,y,s,s,'#33435a');g.drawImage(FACE[k],x,y,s,s)};
 r(0,0,W,H,'#ead9ae');r(0,0,W,12,'#b3323e');r(0,H-12,W,12,'#b3323e');
 txt('一起改造民宿',40,58,22,'#7a5a3a');txt('已破案',W-40,60,26,'#b3323e','right');txt('偵探報告',40,120,48);r(40,142,W-80,3,INK);
 face(me1,44,170,160);txt('偵探',236,196,20,'#7a5a3a');txt(CAST[me1].n,236,236,36);txt('稱號',236,280,20,'#7a5a3a');txt(caseRank(o),236,322,36,'#b3323e');
 r(40,358,W-80,2,'#b79f6c');txt('破案時間',40,396,22,'#7a5a3a');txt(caseSpan(caseUsed(o)),40,440,38);txt('最快紀錄',W-40,396,22,'#7a5a3a','right');txt(caseSpan(o.best),W-40,440,38,INK,'right');
 r(40,466,W-80,2,'#b79f6c');face(bad,44,490,96);txt('犯人',164,520,20,'#7a5a3a');txt(CAST[bad].n,164,566,36);txt(CASE_NAME,W-40,582,20,'#7a5a3a','right');
 caseFile=null;let e=c;try{const s=c.toDataURL('image/png'),i=new Image;i.src=s;e=i;caseFile=new File([Uint8Array.from(atob(s.split(',')[1]),a=>a.charCodeAt(0))],'detective-report.png',{type:'image/png'})}catch{}
 e.className='caseCard';e[e===c?'ariaLabel':'alt']=caseShareText(o)+`犯人是${CAST[bad].n}。`;return e}
/* 在頻道說一句，不會說出犯人 */
let caseTelling=false;
async function caseTell(){const o=caseNow();if(!o||!o.done||o.lost||o.told||caseTelling)return false;if(!online){$('caseNote').textContent='連線中斷，連上之後再說';return false}
 caseTelling=true;casePaint();const ok=await chatSend(selfWord(roleOf(me),caseFill(CASE_TELL,{s:caseSpan(caseUsed(o)),x:caseRank(o)})));caseTelling=false;
 if(ok){o.told=true;caseSave()}if($('case').open){$('caseNote').textContent=ok?'':'沒有送出，請再試一次';casePaint()}return ok}

/* ───────── 畫面 ───────── */
$('caseBtn').onclick=()=>{if(!boatBusy())caseOpen()};
/* 每一格由 update 呼叫：倒數，左上角顯示剩下的時間（人在哪裡都看得到，按了打開線索本） */
let caseBtnText='',caseSecond=-1;
function caseTimePaint(){const o=caseOn(),e=$('caseTime');e.hidden=!o;if(o){e.textContent=caseClock(o.left);e.className=o.left<=30?'hurry':''}}
function caseTick(dt=0){const o=caseOn(),b=$('caseBtn');
 if(o&&!npcTalk){o.left=Math.max(0,o.left-dt);const s=Math.ceil(o.left);if(s!==caseSecond){caseSecond=s;caseSave();caseTimePaint();if(s===30)toast('剩下 30 秒')}if(!s)caseOver(o)}
 if(caseLate&&caseFree()){const q=caseNow();caseLate=false;if(q&&q.done&&!q.seen)caseEnding()}
 const on=!!caseOn()&&!S.z,m=on?`${caseClock(o.left)}　線索 ${o.got.length}／${CASE_IDS.length}`:'';if(m!==caseBtnText){caseBtnText=m;b.textContent=m;b.className=on&&o.left<=30?'hurry':''}b.hidden=!on}
/* 時間到：正在做別的事（打字、坐船、倒下）就先提示，忙完才說結局 */
let caseLate=false;
function caseOver(o){o.done=o.lost=true;caseSave();if($('case').open)$('case').close();caseLate=true;toast('三分鐘到了')}
/* NPC：站著，偶爾往旁邊看；有人靠近就轉過去 */
function caseItems(g,cx,cy,t){return caseMen().flatMap((m,i)=>{const x=Math.round(m.x-cx),y=Math.round(m.y-cy);if(x<-20||y<-4||x>VW+20||y>VH+36)return[];const a=S.x-m.x,b=S.y-m.y;
 return[{y:m.y,d(){if(eveOn()&&eveAsleep(m.r))return eveNap(g,rect(g),x,y,t);if(m.still||m.path&&m.path.length)return person(g,m.r,x,y,m.path.length?m.dir:0,(m.walk|0)%4);person(g,m.r,x,y,!S.b&&Math.hypot(a,b)<40?Math.abs(a)>Math.abs(b)?(a<0?1:2):(b<0?3:0):[0,0,1,0,0,2][((t/2|0)+i*2)%6],0)}}]})}
/* 頭上的名字，和大家的名字一起排，才不會疊在一起 */
const caseTag={};
function caseTags(cx,cy){const men=caseMen();for(const r in caseTag)if(!men.some(m=>m.r===r))caseTag[r].hidden=true;
 for(const m of men){const e=caseTag[m.r]??=(()=>{const e=el('span',{className:'staff'});$('tags').append(e);return e})(),x=m.x-cx,y=m.y-31-cy,s=caseManName(m.r);if(e.textContent!==s){e.textContent=s;e.w=0}if(!(e.hidden=x<-40||y<0||x>VW+40||y>VH+40))tagged.push({e,x:x*scale,y:y*scale,first:1})}}
/* 放大鏡：還沒問的人、還沒檢查的東西。正對著的那一個已經有箭頭，就不畫 */
function caseMarks(g,r,cx,cy,t){if(!playing||C||landPlan)return;const up=33+Math.ceil(20/scale),o=caseNow();
 const all=[...(eveFree()?eveThings().filter(q=>q.mark&&!(near&&near.eve===q.id)).map(q=>[q.x,q.y-24]):[]),...caseMen().filter(m=>!(near&&near.npc===m.r)&&caseManTask(m.r).mark).map(m=>[m.x,m.y-up]),...(o&&!o.done?Object.keys(CASE_TRACE).map(id=>F[id]).filter(f=>f!==near&&!o.got.includes(f.id)&&caseHome(f)).map(f=>[(f.x+f.w/2)*T,(f.y+f.d)*T-f.h]):[])];
 for(const[X,Y]of all){const x=Math.round(X-cx)-6,y=Math.round(Y-cy)-15+(Math.sin(t*3+X)>0?1:0);if(x<-12||y<-14||x>VW||y>VH)continue;
  r(x+2,y,6,1,INK);r(x+1,y+1,8,1,INK);r(x,y+2,10,6,INK);r(x+1,y+8,8,1,INK);r(x+2,y+9,6,1,INK);r(x+8,y+8,3,3,INK);r(x+10,y+10,3,3,INK);
  r(x+2,y+1,6,8,'#f0c96d');r(x+1,y+2,8,6,'#f0c96d');r(x+3,y+2,4,6,'#d9f2ff');r(x+2,y+3,6,4,'#d9f2ff');r(x+3,y+3,2,1,'#fff');r(x+3,y+4,1,1,'#fff');r(x+9,y+9,1,1,'#c98f4a');r(x+10,y+10,2,2,'#c98f4a')}}
