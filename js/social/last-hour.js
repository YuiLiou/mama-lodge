'use strict';
/* ───────── 故事模式「最後一小時」 ─────────
   專案主人的第二季劇本，改成一個人玩：玩家暫時變成茶哥，其他人是 NPC，LuLu 是主持人。設計見 docs/last-hour.md，線索和台詞在 last-hour-lines.js。
   ・四輪，每一輪都是 23:00 到 23:59。第一輪是第 7 次，玩家以為是普通的跨年夜，拍完合照才發現時間重來
   ・**程式裡的 round 從 0 開始**：0 是第一輪，3 是第四輪。第一輪是後來加的，這樣舊進度的 1～3 不用改
   ・時間只在問話和檢查時前進，走路不花時間；時間一到，NPC 會自己走到下一個地方。沒事做可以找 LuLu 等到下一個時間（eveWait）
   ・人在民宿裡走不出去，也看不到其他玩家（eveHides）；別人看到的是一個在屋裡走動的茶哥。離開時換回原本的角色
   ・解謎過程不傳任何資料，進度只留在這支裝置（store 的 eve，每個帳號分開），關掉網頁再回來會接著玩
   ・NPC 的走近、問話、放大鏡和名字都沿用小案件（case.js 的 caseMen、caseNear、caseItems），故事進行時 caseMen 會改成這裡的人
   ・流程寫在 step：故事段落（EVE_STEP）在沒有視窗開著時自動往下跑，free 是自由調查 */
const EVE_ASK_MIN=2,EVE_LOOK_MIN=1,EVE_LATE=35,EVE_LAST=59; /* 問一次、檢查一次過幾分；第四輪幾分開始排除輪；幾分結束 */
const EVE_BELL={20:'23:20，無人機起飛了。客廳角落多了一台平板',30:'23:30，宵夜送到了！',40:'23:40，花醬還在洗碗。客廳多了一張字條',50:'23:50，呱呱睡著了，大家往客廳走'};
const EVE_IDS=[...Object.keys(EVE_CLUE),...EVE_WHO.flatMap(r=>EVE_ASK[r].map(q=>q.id))],EVE_RANKS=['again','star'];

const EVE_TICKS=EVE_GRID.flatMap(q=>EVE_WHO.map(r=>q.id+'-'+r)); /* 推理表的每一格 */
/* ───────── 進度 ───────── {on 正在玩, was 原本的角色, round 第幾輪（從 0 開始）, lap 今晚第幾次, min 23 點幾分, step 演到哪裡, late 排除輪開始了沒, got 有哪些線索和證詞,
   off 劃掉誰, tick 推理表勾了哪幾格, act 第三輪做了什麼 [提案, 結果], says 第三輪的討論選誰, fear 紫柔替我問了誰, vote [錨點, 共犯], why 動機說對了沒, tries 指認失敗幾次, end 這次的結局, best 最好的結局} */
let eveBook=null;
function eveLoad(){if(eveBook&&eveBook.k===me)return eveBook;const o=obj(obj(store.get().eve)[me]),int=(v,a,b)=>Number.isInteger(v)?clamp(v,a,b):a,who=v=>EVE_WHO.includes(v)?v:'',list=(v,ok)=>Array.isArray(v)?ok.filter(id=>v.includes(id)):[],vote=Array.isArray(o.vote)?o.vote:[];
 /* 可以直接公布真相的那一版（2026-12-27 當天）：結局演到一半、但不是自己猜出來的，回到「猜錯了」那一頁 */
 if(['end','truth','wish','fin'].includes(o.step)&&!Object.hasOwn(EVE_END,o.end))o.step='lost';
 /* 只有三輪的那一版（2026-12-29 以前）：還停在最開頭的，從新的第一輪開始。其他的 round 是 1～3，照樣接著玩 */
 if(o.step==='open'){o.round=0;o.lap=7}
 const round=int(o.round,0,3);
 return eveBook={k:me,o:typeof o.step==='string'&&(o.step==='free'||o.step==='done'||Object.hasOwn(EVE_STEP,o.step))?{on:o.on===true&&o.step!=='done',was:isRole(o.was)?o.was:'kucha',round,lap:int(o.lap,7+round,999),min:int(o.min,0,EVE_LAST),step:o.step,late:o.late===true,got:list(o.got,EVE_IDS),off:list(o.off,EVE_WHO),tick:list(o.tick,EVE_TICKS),
  act:Array.isArray(o.act)&&o.act.length===2&&o.act.every(s=>typeof s==='string')?o.act:null,says:who(o.says),fear:who(o.fear),vote:[who(vote[0]),who(vote[1])],why:o.why===true||o.end==='near',tries:int(o.tries,0,999),end:Object.hasOwn(EVE_END,o.end)?o.end:'',best:Object.hasOwn(EVE_END,o.best)?o.best:''}:null}}
const eveNow=()=>playing?eveLoad().o:null;
function eveOn(){const o=eveNow();return!!o&&o.on}
const eveFree=()=>eveOn()&&eveNow().step==='free';
const eveHides=k=>k!==me&&eveOn(); /* 故事裡看不到其他玩家 */
function eveSave(){store.set({eve:{...obj(store.get().eve),[me]:eveBook.o}})}
function eveGo(step){eveNow().step=step;eveSave()}
function eveGet(...ids){const o=eveNow();for(const id of ids)if(!o.got.includes(id))o.got.push(id)}
const eveHas=id=>eveNow().got.includes(id),eveClock=m=>['wish','fin'].includes(eveNow().step)?'00:00':`23:${String(m).padStart(2,'0')}`,eveRound=o=>`第${'一二三四'[o.round]}輪`;

/* 現在在哪一段：r0 到 r3，排除輪是 late。目標（EVE_AIM）和提示（EVE_HINT）都用它查 */
const evePart=o=>o.round===3&&o.late?'late':'r'+o.round;

/* ───────── 開始和離開 ───────── */
function eveBegin(fresh){if(eveOn()||caseOn()||roleBlock()||!playing)return;const was=roleOf(me),old=eveLoad().o;
 if(was!=='kucha'&&!changeRole('kucha'))return;
 eveBook.o=fresh||!old||old.step==='done'?{on:true,was,round:0,lap:7,min:0,step:'open',late:false,got:[],off:[],tick:[],act:null,says:'',fear:'',vote:['',''],why:false,tries:0,end:'',best:old?old.best:''}:{...old,on:true,was};
 eveMenAt='';eveShown='';eveAfter=null;eveNight=eveIntro=null;eveSave()}
function eveLeave(){const o=eveNow();if(!o)return;o.on=false;eveSave();eveAfter=null;eveNight=eveIntro=null;for(const id of ['eve','eveOpen'])if($(id).open)$(id).close();if(o.was!=='kucha')changeRole(o.was)}

/* ───────── NPC 和東西的位置 ───────── */
const evePosing=['photo','back','last','fear','sigh','vote','hit','why','miss','numb','half','end','truth'];
/* 現在大家應該站在哪裡：[代號, 位置]。代號變了，大家就走過去 */
function evePlan(o){if(['wish','fin'].includes(o.step))return['final',EVE_FINAL];if(evePosing.includes(o.step))return['photo',EVE_POSE];
 const[m,stand]=EVE_STAND.filter(([m])=>m===0||m<=o.min).at(-1);return[String(m),stand]}
let eveCast={},eveMenAt='',eveMenMap=null,eveSpots=null;
function eveProps(){reached??=reachOf(solid);if(eveSpots&&eveSpots.from===reached)return eveSpots.at;const c=counterMan(),stand={camera:[20,11]};for(const id in EVE_CLUE)if(EVE_CLUE[id].at&&!Object.values(stand).some(p=>p.join()===EVE_CLUE[id].at.join()))stand[id]=EVE_CLUE[id].at;
 const all=npcSpots({lulu:EVE_LULU,...stand},[[c.x/T-.5,c.y/T-.9]],1.5);eveSpots={from:reached,at:all};return all}
/* 大家現在在哪裡。snap 是直接就定位（剛進來、時間重來），不然就用走的 */
function eveMen(snap){const o=eveNow(),[at0,stand]=evePlan(o),pose=at0==='photo'||at0==='final',spots=eveProps(),key=at0+o.lap;if(!snap&&eveMenAt===key&&eveMenMap===reached)return Object.values(eveCast);
 const props=Object.values(spots),to=npcSpots(stand,pose?[EVE_ME,spots.lulu]:props,pose?1:1.4);snap=snap||!eveMenAt||REDUCED;eveMenAt=key;eveMenMap=reached;
 const seat=(r,[x,y])=>{const m=eveCast[r]??={r,id:'~'+r,x:0,y:0,dir:0,walk:0,path:[],fresh:true},px=(x+.5)*T,py=y*T+14;m.still=pose;m.path=snap||m.fresh?[]:evePath([m.x/T|0,m.y/T|0],[x,y]);if(!m.path.length){m.x=px;m.y=py}m.fresh=false};
 seat('lulu',spots.lulu);for(const r in to)seat(r,to[r]);return Object.values(eveCast)}
/* 在民宿裡走得到的最短路，每一步是一格；走不到就是空的 */
function evePath([ax,ay],[bx,by]){const from=new Map([[at(bx,by),-1]]),q=[[bx,by]];for(let n=0;n<q.length&&!from.has(at(ax,ay));n++)for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=q[n][0]+a,y=q[n][1]+b;if(counterIn(x,y)&&walk(x,y)&&!solid[at(x,y)]&&!from.has(at(x,y))){from.set(at(x,y),at(...q[n]));q.push([x,y])}}
 const out=[];for(let i=from.get(at(ax,ay));i!==undefined&&i>=0;i=from.get(i))out.push([i%MW,i/MW|0]);return out}
function eveWalk(dt){for(const m of eveMen()){let left=78*dt;while(m.path.length&&left>0){const[x,y]=m.path[0],dx=(x+.5)*T-m.x,dy=y*T+14-m.y,d=Math.hypot(dx,dy);if(d<=left){m.x+=dx;m.y+=dy;left-=d;m.path.shift();continue}
  m.x+=dx/d*left;m.y+=dy/d*left;left=0;m.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?1:2):(dy<0?3:0)}m.walk=m.path.length?m.walk+dt*8:0}}
/* 呱呱 23:50 之後睡著，合照時也在睡 */
const eveAsleep=r=>{const o=eveNow();return r==='guagua'&&(o.step==='photo'||o.step==='back'||o.step==='free'&&o.min>=50)};
const eveWhere=r=>{const m=eveMen().find(m=>m.r===r),p=m.path.at(-1)||[m.x/T|0,m.y/T|0];return ROOMS[look[at(...p)]]?.[0]||'民宿裡'};

/* ───────── 走過去、按按鈕 ───────── */
/* 這個人現在問得到的問題 */
const eveTopics=r=>{const o=eveNow();return EVE_ASK[r].filter(q=>!eveHas(q.id)&&q.r<=o.round&&(!q.late||o.late)&&(o.round>q.r||!q.at||o.min>=q.at)&&(q.need||[]).every(eveHas))};
/* 第二輪起分成重點和閒聊：閒聊沒有放大鏡、不花時間、不算證詞。第一輪不分 */
const eveChat=q=>!!q.chat&&eveNow().round>0,eveKeys=r=>eveTopics(r).filter(q=>!eveChat(q));
/* 這一輪的重點和能看的都做完了，就提醒玩家去找 LuLu */
const eveNoMore=()=>!eveThings().some(q=>q.mark)&&!EVE_WHO.some(r=>!eveAsleep(r)&&eveKeys(r).length);
/* 小案件問某個 NPC 能做什麼時，故事裡由這裡回答 */
function eveTask(r){const o=eveNow();if(r==='lulu')return{word:'找 LuLu',mark:eveFree()&&(o.round===2&&!o.act||eveNoMore()),run:()=>evePage('lulu')};
 return{word:eveAsleep(r)?'叫醒':'問話',mark:eveFree()&&!eveAsleep(r)&&eveKeys(r).length>0,run:()=>{eveWith=r;evePage('npc')}}}
/* 現在看得到的東西：還沒到出現的時間（from）就沒有。同一個位置只留最新的那一件（字條每一輪多一行） */
function eveThings(){const o=eveNow(),spots=eveProps(),all={};for(const id in EVE_CLUE){const q=EVE_CLUE[id];if(!q.at||q.r>o.round||(q.from||0)>o.min)continue;const p=spots[id]||spots[Object.keys(EVE_CLUE).find(j=>spots[j]&&EVE_CLUE[j].at.join()===q.at.join())];all[p.join()]={id,p,art:q.art,n:q.n,mark:!eveHas(id)}}
 return[...Object.values(all),{id:'camera',p:spots.camera,art:'camera',n:'茶哥的相機',mark:false}].map(q=>({...q,x:(q.p[0]+.5)*T,y:q.p[1]*T+14}))}
function eveNear(px,py){if(!eveFree())return null;let best=caseNear(px,py);for(const q of eveThings()){if(Math.hypot(q.x-S.x,q.y-S.y)>=26)continue;const d=Math.hypot(q.x-px,q.y-py)-6;if(!best||d<best.d)best={eve:q.id,x:q.x,y:q.y-14,d,word:q.id==='camera'?'看相機':q.mark?'檢查':'再看一次',use:()=>eveLook(q.id)}}return best}

/* ───────── 問話和檢查 ───────── */
const eveLines=(list,r)=>list.map(s=>s.startsWith('p:')?eveSpeak('kucha',s.slice(2)):s[0]==='-'?eveSpeak(null,s.slice(1)):eveSpeak(r,s)),eveSpeak=(r,s)=>[r,r?CAST[r].n:'　',eveFill(s)];
/* 台詞裡的 {lap} 是今晚第幾次、{past} 是前面有幾次：猜錯重來會一直增加，不能寫死 */
const eveFill=s=>s.replace('{lap}',eveNow().lap).replace('{past}',eveNow().lap-1);
/* 聽完最後一句才算問過，也才花時間 */
function eveAsk(r,q){if(!eveFree()||!eveTopics(r).includes(q))return;if($('eve').open)$('eve').close();
 npcSay([eveSpeak('kucha',q.q),...eveLines(q.a,r)],()=>{if(!eveFree()||eveHas(q.id))return;eveGet(q.id);const was=eveNow().min,chat=eveChat(q);eveSpend(q.free||chat?0:EVE_ASK_MIN);if(eveFree()&&!eveBell(was)){if(!chat)toast('記在線索本了');if(eveTopics(r).length&&!eveAsleep(r))evePage('npc')}})}
function eveLook(id){if(!eveFree()||!caseFree())return;if(id==='camera')return evePage(eveNow().round<3?'shoot':'lens');
 const was=eveNow().min;eveClueAt=id;if(!eveHas(id)){eveGet(id);eveSpend(EVE_LOOK_MIN);eveBell(was)}evePage('clue')}
/* 時間往前走。到了就換下一段：第四輪先進排除輪，其他的收尾 */
function eveSpend(n){const o=eveNow();o.min=Math.min(EVE_LAST,o.min+n);if(o.round===3&&!o.late&&o.min>=EVE_LATE)o.step='late';else if(o.min>=EVE_LAST)eveClose();eveSave()}
function eveBell(was){const o=eveNow(),m=Object.keys(EVE_BELL).find(m=>was<m&&o.min>=m);if(m)toast(EVE_BELL[m]);return!!m}
function eveClose(){const o=eveNow();o.min=EVE_LAST;eveGo(o.round===3?o.late?'last':'late':o.round===2&&!o.act?'act':o.round?'table':'photo')}
/* 沒事做的時候，找 LuLu 等到下一件事發生：重點都做完了，就直接等到又有新東西的時間，不用一段一段等。第四輪不用等，直接開始排除輪 */
const eveNext=()=>{const o=eveNow(),now=o.min,all=o.round<3?Object.keys(EVE_BELL).map(Number).filter(m=>m>now):[];if(!all.length)return 0;
 const news=eveNoMore()&&all.find(m=>{o.min=m;const yes=!eveNoMore();o.min=now;return yes});return news||all[0]};
function eveWait(){const was=eveNow().min,m=eveNext();if(!eveFree()||!m)return;eveSpend(m-was);eveBell(was)}
/* 這一輪還沒看的東西，LuLu 會先收進線索本，所以重要的線索不會錯過。第一輪不收，下一輪還看得到 */
const eveSweep=()=>eveGet(...Object.keys(EVE_CLUE).filter(id=>EVE_CLUE[id].r<=eveNow().round));

/* ───────── 流程 ───────── 沒有視窗開著時，eveTick 會照 step 往下演。演到一半按 Esc 就跳過這一段；重新整理會從這一段的開頭再來 */
let eveAfter=null,eveHold=0,eveFlash=-9,eveShown='';
function eveRun(list,next){eveAfter=next;npcSay(list.map(([r,s])=>eveSpeak(r,s)),()=>{const f=eveAfter;eveAfter=null;if(f)f()})}
/* 只要看過就往下走的頁面，關掉就是看完了 */
function eveRead(page,next){const id=page+eveNow().lap;if(eveShown===id)return eveGo(next);eveShown=id;evePage(page)}
function eveSnap(hold){eveFlash=clock;eveHold=clock+hold;eveMen(true);S.x=(EVE_ME[0]+.5)*T;S.y=EVE_ME[1]*T+14;S.dir=0;if(block(S.x,S.y))[S.x,S.y]=[DOOR[0]*T+8,DOOR[1]*T+10]}
/* 時間重來的轉場：畫面變黑，時鐘從 23:59 倒轉到 23:00，再亮起來。reset 在全黑的時候執行，大家換位置就不會被看到。wait 是先等幾秒，讓快門的閃光演完。
   還沒全黑就關掉網頁的話，進度還是重來之前，回來會再演一次 */
const EVE_FADE=.5,EVE_BLACK=1.7,EVE_WAKE=.7;
let eveNight=null;
function eveRewind(wait,reset){eveNight={at:clock+wait,reset,lap:eveNow().lap+1};eveNightTick()}
function eveNightTick(){const q=eveNight,box=$('eveDark'),d=q?clock-q.at:-1;if(box.hidden!==d<0)box.hidden=d<0;if(d<0)return;
 const end=EVE_FADE+EVE_BLACK;if(d>=end+EVE_WAKE){eveNight=null;box.hidden=true;return}
 box.style.opacity=String(d<EVE_FADE?d/EVE_FADE:d<end?1:1-(d-end)/EVE_WAKE);
 const back=clamp((d-EVE_FADE)/(EVE_BLACK*.6),0,1),m=REDUCED?back<1?EVE_LAST:0:Math.round(EVE_LAST*(1-back)**2),now=`23:${String(m).padStart(2,'0')}`,lap=m?'':`第 ${q.lap} 次`;
 if($('eveDarkTime').textContent!==now)$('eveDarkTime').textContent=now;if($('eveDarkLap').textContent!==lap)$('eveDarkLap').textContent=lap;
 if(q.reset&&d>=EVE_FADE){const f=q.reset;q.reset=null;f()}}
/* 有字的黑畫面（故事開頭、每一輪結束的回顧）：變黑之後，rows 一列一列浮出來，全部跑完才出現往下走的按鈕（go），中途點畫面不會跳過，也不放提示（專案主人決定的）。電腦按 Esc 可以直接跳過。
   gap 是隔幾秒出來一列；after 是看完後馬上要做的事，畫面會留著黑的；沒有 after 就慢慢亮起來。skip 是按 Esc 時做的事，平常跟 after 一樣，有下一頁時要另外給，才會連下一頁一起跳過；dark 是接著上一頁，一開始就是黑的 */
const EVE_FIRST=.3,EVE_LINE=.65,EVE_ROW=.2,EVE_FACE=.12; /* 變黑後幾秒出來第一列；一句話、回顧的一列、一個人，各隔幾秒。專案主人說要快一點（2026-12-29） */
let eveIntro=null;
function eveCurtain({name,time,rows,gap,go,cls='',after=null,skip=after,dark=false}){const box=$('eveOpen');eveIntro={at:clock-(dark?EVE_FADE:0),out:0,gap,after,skip};box.className=cls;box.setAttribute('aria-label',name);$('eveOpenTime').textContent=time;for(const e of rows)e.base=e.className;$('eveOpenText').replaceChildren(...rows);$('eveOpenNext').textContent=go;$('eveOpenNext').disabled=true;eveIntroTick();if(!box.open)show('eveOpen');box.scrollTop=0}
const eveIntroAll=q=>clock-q.at>=EVE_FADE+EVE_FIRST+q.gap*$('eveOpenText').children.length;
function eveIntroTick(){const q=eveIntro,box=$('eveOpen');if(!q)return;if(q.at<clock&&!box.open){eveIntro=null;if(q.skip)q.skip();return}
 const d=clock-q.at,all=eveIntroAll(q);[...$('eveOpenText').children].forEach((e,i)=>{const on=(e.base+(all||d>=EVE_FADE+EVE_FIRST+q.gap*i?' on':'')).trim();if(e.className!==on)e.className=on});const b=$('eveOpenNext');if(all&&b.disabled&&!q.out){b.disabled=false;b.focus({preventScroll:true})}
 box.style.opacity=String(q.out?Math.max(0,1-(clock-q.out)/EVE_WAKE):Math.min(1,d/EVE_FADE));if(q.out&&clock-q.out>=EVE_WAKE){eveIntro=null;box.close()}}
$('eveOpenNext').onclick=()=>{const q=eveIntro;if(!q||q.out||!eveIntroAll(q))return;if(q.after){eveIntro=null;q.after();if(!eveIntro)$('eveOpen').close();return}else q.out=clock;eveIntroTick()};
const evePrologue=()=>eveCurtain({name:'故事開頭',time:'23:00',rows:EVE_PROLOGUE.map(s=>el('p',{textContent:s})),gap:EVE_LINE,go:'今晚有誰？',skip:null,after:eveWhoIsWho});
/* 開頭第二頁：簡單的人物介紹。稱號用 EVE_ALIAS，一個人一個，不寫誰可疑 */
const eveWhoIsWho=()=>eveCurtain({name:'人物介紹',time:'',rows:[el('h2',{textContent:'今晚在民宿的人'}),...EVE_WHO.map(r=>el('div',{className:'eveHello'},caseFace(r),el('b',{textContent:CAST[r].n}),el('span',{textContent:EVE_ALIAS[r]}))),el('p',{className:'hint',textContent:'LuLu 是主持人，卡住了就去問 LuLu。'})],gap:EVE_FACE,go:'開始',cls:'eveMeet',dark:true});
/* 一輪結束的黑畫面。第二輪有兩頁：先說關鍵線索，再列玩家查到的 */
function eveRoundEnd(o,after){if(o.round!==1)return eveRecap(o,after);
 eveCurtain({name:'關鍵線索',time:'23:59',rows:EVE_KEY.map((s,i)=>el('p',{textContent:s,className:i===EVE_KEY.length-1?'eveKey':''})),gap:EVE_LINE,go:'看查到的線索',after:()=>eveRecap(o,after,true),skip:after})}
/* 回顧：第一輪是大家在忙什麼，第二輪是得到的線索，第三輪是有嫌疑的人。在 LuLu 把沒看的東西收進線索本之前做，所以列的都是玩家自己查到的 */
function eveRecap(o,after,dark=false){const row=(...kids)=>el('div',{className:'eveSeen'},...kids),line=(a,b)=>el('div',{},el('b',{textContent:a}),el('span',{textContent:b})),rows=[];
 if(!o.round){for(const r of EVE_WHO){const s=(EVE_BUSY[r].find(([id])=>eveHas(id))||[])[1];if(s)rows.push(row(caseFace(r),line(CAST[r].n,s)))}const left=EVE_WHO.length-rows.length;if(left)rows.push(el('p',{className:'hint',textContent:rows.length?`還有 ${left} 個人沒聊到。`:'還沒有跟誰聊到。'}));
  return eveCurtain({name:'今晚的大家',time:'23:59',rows:[el('h2',{textContent:'今晚，大家在忙什麼'}),...rows],gap:EVE_ROW,go:'等煙火',cls:'recap',after,dark})}
 if(o.round===1){const all=Object.keys(EVE_CLUE).filter(id=>EVE_CLUE[id].r<=1&&id!=='flow'),got=all.filter(eveHas),said=EVE_WHO.flatMap(r=>EVE_ASK[r]).filter(q=>eveHas(q.id)&&!q.chat).length,left=all.length-got.length;
  rows.push(...got.map(id=>row(line(EVE_CLUE[id].n,EVE_CLUE[id].k))),el('p',{textContent:said?`還問到 ${said} 則證詞。`:'還沒有問到證詞。'}));if(left)rows.push(el('p',{className:'hint',textContent:`沒看到的 ${left} 件，LuLu 會收進線索本。`}))}
 else{for(const r of eveSuspects(o))rows.push(row(caseFace(r[0]),line(CAST[r[0]].n,r[1])));rows.push(el('p',{className:'hint',textContent:rows.length?'可疑，不代表就是。每個人都有秘密。':'還沒有查到誰可疑。多問幾個人看看。'}))}
 eveCurtain({name:eveRound(o)+'回顧',time:'23:59',rows:[el('h2',{textContent:`${eveRound(o)}，${o.round===1?'得到的線索':'有嫌疑的人'}`}),...rows],gap:EVE_ROW,go:'回到 23:00',cls:'recap',after,dark})}
/* 有疑點、還沒被玩家劃掉的人。圓桌討論時說的那個人一定會列 */
const eveSuspects=o=>EVE_WHO.map(r=>[r,o.says===r?'你覺得這個人早就記得':o.off.includes(r)?'':(EVE_DOUBT[r].find(([id])=>eveHas(id))||['',''])[1]]).filter(([,s])=>s);
/* 猜錯了：閃光、變黑，回到 23:00 */
const eveWrong=()=>{eveSnap(1.2);eveRewind(1.2,()=>{const o=eveNow();o.lap++;o.min=0;eveGo('lost');eveMen(true)})};
const EVE_STEP={
 open(o){if(eveShown==='open'+o.lap)return eveRun(EVE_SCENE.open,()=>eveGo('card'));eveShown='open'+o.lap;evePrologue()},
 card:o=>eveRead('card',o.round?'dream':'env'),env:()=>eveRead('env','dream'),
 dream:o=>{if(!o.round){o.min=5;return eveGo('free')}eveRun(EVE_SCENE.dream[o.round-1],()=>{if(o.round===1)eveGet('flow');o.min=5;eveGo('free')})},
 act:()=>evePage('act'),
 table(o){if(o.round===2&&!eveHas('legend'))return eveRun(EVE_SCENE.legend,()=>{eveGet('legend');eveSave()});evePage('table')},
 photo:o=>eveRun(o.round?EVE_SCENE.photo:EVE_SCENE.whisper,()=>{eveSnap(1.8);eveGo('back')}),
 back(o){const turn=dark=>eveRewind(dark?-EVE_FADE:0,()=>{if(o.round)eveSweep();o.round=Math.min(3,o.round+1);o.lap++;o.min=0;eveGo('wake');eveMen(true)});if(o.round<3)eveRoundEnd(o,()=>turn(true));else turn(false)},
 wake:o=>o.round===1?eveRun(EVE_SCENE.loop,()=>eveGo('card')):eveRun(EVE_SCENE.back,()=>eveGo('env')),
 late:o=>eveRun(EVE_SCENE.late,()=>{o.min=Math.max(o.min,EVE_LATE);eveSweep();eveGet('video','unlock','album','invite');o.late=true;eveGo('free')}),
 last:()=>eveRun(EVE_SCENE.last,()=>eveGo('fear')),fear:()=>evePage('fear'),
 sigh:o=>eveRun([['zirou','你最怕明年發生什麼事？'],[o.fear||'mama',EVE_FEAR[o.fear||'mama'][0]],['zirou',EVE_FEAR[o.fear||'mama'][1]],...EVE_SCENE.sigh],()=>eveGo('vote')),
 vote:()=>evePage('vote'),
 hit:()=>eveRun([['lulu',`……沒錯。錨點是${CAST[EVE_ANCHOR].n}。`],['lulu','那麼，是為什麼？汝只能說一次。']],()=>eveGo('why')),why:()=>evePage('why'),
 miss:()=>eveRun(EVE_SCENE.miss,eveWrong),numb:()=>eveRun(EVE_SCENE.numb,eveWrong),half:()=>eveRun(EVE_SCENE.half,eveWrong),lost:()=>evePage('lost'),
 end(){eveRun([['lulu',`完美結局。共犯，是${CAST[EVE_AID].n}。`],EVE_SCENE.self,EVE_SCENE.aid],()=>eveGo('truth'))},
 truth:()=>eveRun(EVE_TRUTH.map(s=>['lulu',s]),()=>eveGo('wish')),
 wish:()=>eveRun([['lulu','最後，每個人說一件最想帶進 2027 的事。'],...EVE_WISH,...EVE_SCENE.bye],()=>{eveSnap(2);if(EVE_RANKS.indexOf(eveNow().end)>EVE_RANKS.indexOf(eveNow().best))eveNow().best=eveNow().end;eveGo('fin')}),
 fin:()=>evePage('fin') /* 按「回到民宿」才會離開；不小心點到外面或按 Esc，會再打開，合照才不會不見 */
};
function eveVote(who,aid){const o=eveNow();if(!eveOn()||o.step!=='vote'||!EVE_WHO.includes(who)||!EVE_WHO.includes(aid)||who===aid)return;o.vote=[who,aid];if(who!==EVE_ANCHOR)o.tries++;eveGo(who===EVE_ANCHOR?'hit':'miss')}
function eveReason(a,b){const o=eveNow();if(!eveOn()||o.step!=='why')return;const ok=a===EVE_WHY[0].yes&&b===EVE_WHY[1].yes,all=ok&&o.vote[1]===EVE_AID;o.why=ok;if(all)o.end=o.tries?'again':'star';else o.tries++;eveGo(all?'end':ok?'half':'numb')}
/* 錨點、動機、共犯有一個不對就回到第四輪，線索都還在。要自己猜出來才看得到真相，不能直接公布答案（專案主人決定的） */
function eveAgain(){const o=eveNow();if(!eveOn()||o.step!=='lost')return;o.min=5;o.vote=['',''];o.why=false;eveGo('free');eveMen(true)}

/* 每一格由 update 呼叫 */
let eveWas=false,eveBtnText='';
function eveTick(dt){const on=eveOn(),o=eveNow(),b=$('eveBtn');
 if(on!==eveWas){eveWas=on;$('view').classList.toggle('story',on);$('leftSide').classList.toggle('story',on);skyStage=on?['night','clear']:null;skyMemo=null;if(!on){eveCast={};eveMenAt='';eveAfter=null}else if(wanderNow)wanderStop();ui()}
 b.hidden=!on;eveNightTick();eveIntroTick();if(!on)return;const m=`${eveRound(o)}　${eveClock(o.min)}　線索本`,aim=EVE_AIM[evePart(o)];if(m+aim!==eveBtnText){eveBtnText=m+aim;b.replaceChildren(el('span',{textContent:m}),el('small',{textContent:aim}))}
 if(roleOf(me)!=='kucha')S.r='kucha';if(!S.b&&!counterIn(S.x/T|0,S.y/T|0)){S.x=DOOR[0]*T+8;S.y=DOOR[1]*T+10} /* 在別的裝置換了角色或走到外面 */
 eveWalk(dt);if(eveAfter&&!npcTalk){const f=eveAfter;eveAfter=null;f()}
 if(eveAfter||eveNight||clock<eveHold||o!==eveNow()||!o.on||!caseFree())return;const f=EVE_STEP[o.step];if(f)f(o)}
$('eveBtn').onclick=()=>{if(eveOn()&&caseFree()&&!eveAfter&&!eveNight)evePage('book')};

/* ───────── 視窗 ───────── */
MENUS.push('eve');
let eveView='',eveWith='',eveClueAt='',eveFaqAt=0,eveTab='clue',evePick={},eveBack='',eveOpenAt=-9;
/* 剛跳出來的 0.25 秒內不算，免得連點對話時不小心選到。重畫時記得焦點在第幾顆 */
function evePage(view,keep){if(!keep&&(eveView!==view||!$('eve').open))evePick={};eveView=view;eveOpenAt=clock;$('eveNote').textContent=view==='table'&&evePick.tell||'';evePaint();if(!$('eve').open)show('eve');$('eve').scrollTop=0;const b=$('eve').querySelectorAll('button:not([disabled])')[0];if(b)b.focus()}
const eveBtn=(text,fn,cls='alt')=>itemBtn(text,()=>{if(clock-eveOpenAt>=.25)fn()},cls),eveShut=(text='關閉',cls='go')=>eveBtn(text,()=>$('eve').close(),cls);
function evePaint(){const o=eveNow(),spots=()=>[...$('eve').querySelectorAll('button')],was=spots().indexOf(document.activeElement),[title,body,acts]=EVE_PAGE[eveView](o);
 $('eveTitle').textContent=title;const t=$('eveTime');t.hidden=!eveOn();t.textContent=eveOn()?eveClock(o.min):'';$('eveBody').replaceChildren(...body);$('eveActs').replaceChildren(...acts);
 if($('eve').open&&was>=0){const b=spots()[was];if(b&&!b.disabled)b.focus()}}
const eveP=(text,className='')=>el('p',{textContent:text,className}),eveH=text=>el('h3',{textContent:text}),evePaper=(title,text)=>el('div',{className:'evePaper'},...(title?[el('b',{textContent:title})]:[]),el('p',{textContent:text}));
const eveList=rows=>el('dl',{className:'eveList'},...rows.flatMap(([a,b])=>[el('dt',{textContent:a}),el('dd',{textContent:b})]));
const eveStack=(...b)=>el('div',{className:'eveStack'},...b);
/* 線索本的一條：先看到標題和一行重點，按下去才看全文 */
const eveOpened=new Set,eveFold=(id,title,line,full)=>{const on=eveOpened.has(id),b=el('button',{type:'button',onclick(){if(!eveOpened.delete(id))eveOpened.add(id);evePaint()}},el('b',{textContent:title}),el('span',{textContent:line}));b.setAttribute('aria-expanded',String(on));return el('div',{className:'eveFold'},b,...(on?[full]:[]))};
/* 選一個人；not 是不能選的。eveChoose 的 bad 是已經答錯、不能再選的 */
const eveFaces=(key,title,not='')=>eveChoose(key,title,EVE_WHO.filter(r=>r!==not).map(r=>[r,caseFace(r),el('span',{textContent:CAST[r].n}),...(eveNow().off.includes(r)?[el('small',{textContent:'劃掉了'})]:[])]),'who');
const eveChoose=(key,title,list,cls='',bad=[])=>el('section',{className:cls},eveH(title),el('div',{className:'casePick'},...list.map(([v,...kids])=>{const b=el('button',{type:'button',onclick(){evePick[key]=v;evePaint()}},...kids);b.setAttribute('aria-pressed',String(evePick[key]===v));b.disabled=bad.includes(v);return b})));
/* 要回答問題時翻線索本，先看比對；要指認時先看推理表 */
const eveToBook=()=>eveBtn('翻線索本',()=>{eveBack=eveView;eveTab=['vote','lost'].includes(eveView)?'grid':'match';evePage('book',true)});
const eveSend=(text,ok,fn)=>Object.assign(eveBtn(text,fn,'go'),{disabled:!ok});
const eveDone=fn=>()=>{$('eve').close();fn()}; /* 先關視窗再做事 */

const EVE_BOOK={
 clue:o=>o.got.some(id=>EVE_CLUE[id])?[0,1,2,3,4].flatMap(r=>{const all=Object.keys(EVE_CLUE).filter(id=>EVE_CLUE[id].r===r&&o.got.includes(id));return all.length?[eveH(['第一輪','第二輪','第三輪','第四輪','排除輪'][r]),...all.map(id=>eveFold(id,EVE_CLUE[id].n,EVE_CLUE[id].k,evePaper('',EVE_CLUE[id].t)))]:[]}):[eveP('還沒有證物。有放大鏡的東西，都可以檢查。','hint')],
 who:o=>[el('ul',{className:'caseFolk eveFolk'},...EVE_WHO.map(r=>{const off=o.off.includes(r),b=eveBtn(off?'放回來':'劃掉',()=>{o.off=off?o.off.filter(j=>j!==r):[...o.off,r];eveSave();evePaint()}),notes=EVE_ASK[r].filter(q=>o.got.includes(q.id)),main=notes.filter(q=>!eveChat(q)),rest=notes.filter(eveChat);b.setAttribute('aria-label',b.textContent+CAST[r].n);
  return el('li',{className:off?'off':''},caseFace(r),el('div',{},el('b',{textContent:CAST[r].n}),el('span',{textContent:`${EVE_ALIAS[r]}${o.step==='free'?`，在${eveWhere(r)}`:''}`})),b,...(notes.length?[eveFold('who-'+r,main.length?`證詞 ${main.length} 則`:`閒聊 ${rest.length} 則`,'',el('ul',{},...main.map(q=>el('li',{textContent:q.n})),...rest.map(q=>el('li',{className:'chat',textContent:'閒聊：'+q.n}))))]:[]))}))],
 /* 照事情比對。一條都沒有的不列，才不會先說出要查什麼 */
 match:o=>{const all=EVE_MATCH.map(([n,rows])=>[n,rows.filter(([id])=>o.got.includes(id))]).filter(([,rows])=>rows.length);return all.length?[eveP('查到的線索，照事情排在一起。','hint'),...all.flatMap(([n,rows])=>[eveH(n),el('ul',{className:'eveMatch'},...rows.map(([,s])=>el('li',{textContent:s})))])]:[eveP('還沒有可以比對的線索。先去問話、看東西。','hint')]},
 grid:o=>eveGrid(o),
 mine:o=>[...EVE_ENVELOPE.slice(0,Math.max(1,o.round)).map((s,i)=>evePaper(`信封${'一二三'[i]}`,s)),...(o.act?[evePaper(`一起行動：${o.act[0]}`,o.act[1])]:[]),...EVE_DREAM.slice(0,o.round).map((a,i)=>eveFold('dream-'+i,`呱呱的夢話，第${'二三四'[i]}輪`,'三句裡有一句是胡話',evePaper('',a.map((s,j)=>`${j+1}. ${s}`).join('\n'))))],
 rule:o=>!o.round?[eveH('怎麼玩'),eveList(EVE_RULES.filter(([k])=>k==='時間')),eveH('你的角色'),eveList(EVE_CARD)]:[eveH('要查出什麼'),eveList(EVE_GOAL),eveH('怎麼玩'),eveList(EVE_RULES),eveH('你的角色'),eveList(EVE_CARD)]
};
/* 推理表：上面是選到那一欄的問題和查到的事實，下面讓玩家自己勾。三欄都勾的人整列變金色，只看玩家勾了什麼，不管對不對 */
let eveCol='';
function eveGrid(o){const on=q=>q.open.some(eveHas),live=EVE_GRID.filter(on),col=live.find(q=>q.id===eveCol)||live[0];if(!col)return[eveP('還沒有可以打勾的事。先去問話、看東西。','hint')];
 const cell=(q,r)=>{const id=q.id+'-'+r,yes=o.tick.includes(id),b=el('button',{type:'button',textContent:on(q)&&yes?'✓':'',disabled:!on(q),onclick(){o.tick=yes?o.tick.filter(j=>j!==id):[...o.tick,id];eveCol=q.id;eveSave();evePaint()}});b.setAttribute('aria-label',`${CAST[r].n}，${on(q)?q.n:'還沒查到'}`);b.setAttribute('aria-pressed',String(yes));return b};
 return[eveP(col.q,'eveQ'),el('ul',{className:'eveMatch'},...col.rows.filter(([id])=>eveHas(id)).map(([,s])=>el('li',{textContent:s})),...(col.rows.some(([id])=>eveHas(id))?[]:[el('li',{textContent:'還沒有查到是誰。'})])),
  el('div',{className:'eveGrid'},el('span',{}),...EVE_GRID.map(q=>{const b=el('button',{type:'button',className:'head',textContent:on(q)?q.n:'？',disabled:!on(q),onclick(){eveCol=q.id;evePaint()}});b.setAttribute('aria-pressed',String(q===col));if(!on(q))b.setAttribute('aria-label','還沒查到');return b}),
   ...EVE_WHO.flatMap(r=>[el('b',{className:EVE_GRID.every(q=>o.tick.includes(q.id+'-'+r))?'all':o.off.includes(r)?'off':''},caseFace(r),el('span',{textContent:CAST[r].n})),...EVE_GRID.map(q=>cell(q,r))])),
  eveP('點格子打勾。勾錯沒關係，LuLu 不會說。','hint'),...(live.length===EVE_GRID.length?[eveP('許願、寫字條、架平板的，會不會是同一個人？')]:[])]}
/* 玩法用到時才說一句：第一次問話說時間，第一次看到金色框說金色框。問過就不再說 */
const eveTips=(o,all)=>{const asked=EVE_WHO.flatMap(r=>EVE_ASK[r]).filter(q=>o.got.includes(q.id)),gold=q=>q.need&&q.need[0]!=='flow';
 return[...(all.length&&!asked.some(q=>!q.free)?[`每問一題，故事裡的時間會過 ${EVE_ASK_MIN} 分鐘。`]:[]),...(all.some(gold)&&!asked.some(gold)?['金色框的問題，是找到線索後才能問的。']:[])].map(s=>eveP(s,'hint'))};
const eveWhyNot=o=>{const[a,b]=o.vote,s=a!==EVE_ANCHOR?EVE_NOT[a]:o.why?b&&(EVE_NOT_AID[b]||EVE_NOT_AID.other):EVE_NOT_WHY;return s?[eveP(s,'eveQ')]:[]};
/* 可以問的問題，重點在前面。第一輪不分 */
const eveAskList=(r,all)=>{const one=q=>{const b=eveBtn(q.q,()=>eveAsk(r,q));if(q.need&&q.need[0]!=='flow')b.className='alt proof';return b},key=all.filter(q=>!eveChat(q)),chat=all.filter(eveChat),cap=(s,...kids)=>kids.length?[eveP(s,'eveCap'),...kids]:[];
 return eveStack(...(eveNow().round?[...cap('重點',...key.map(one)),...cap('閒聊，不花時間',...chat.map(one))]:all.map(one)))};
/* 每一頁回傳 [標題, 內容, 按鈕] */
const EVE_PAGE={
 /* ── 還沒開始 ── */
 pick:()=>{const o=eveNow(),go=o&&o.step!=='done';return['要調查哪一件事？',[eveStack(eveBtn('三分鐘小案件（隨機一個故事）',eveDone(caseTake),'go'),eveBtn(go?`${EVE_NAME}（${eveRound(o)}，繼續）`:`${EVE_NAME}（四輪的長篇故事）`,()=>evePage('intro'),'go'))],[eveShut('先不要','alt')]]},
 intro:()=>{const o=eveNow(),go=o&&o.step!=='done';return[EVE_NAME,[eveP('跨年夜的最後一小時。拍完大合照，就要一起倒數了……應該是這樣才對。'),eveP('會看到第二季劇本的全部真相。之後要參加真人場的人，先不要打開！','eveWarn'),eveP('你會暫時變成茶哥，問話、找線索，四輪之後說出真相。猜錯會重來。'),eveP('隨時可以離開，進度存在這支裝置。','hint'),...(o&&o.best?[eveP(`最好的結局：${EVE_END[o.best].name}（${EVE_END[o.best].rank}）`,'hint')]:[])],
  [eveBtn(go?'繼續調查':'開始',eveDone(()=>eveBegin(false)),'go'),...(go?[eveBtn('從頭開始',()=>evePage('renew'))]:[]),...(o&&o.best?[eveBtn('看真相',()=>evePage('truth'))]:[]),eveShut('先不要','alt')]]},
 renew:()=>['從頭開始？',[eveP('線索和進度會全部清掉，不能復原。')],[eveBtn('清掉，從頭開始',eveDone(()=>eveBegin(true)),'alt danger'),eveBtn('回上一頁',()=>evePage('intro'),'go')]],
 truth:()=>['真相',EVE_TRUTH.map(s=>eveP(s)),[eveBtn('回上一頁',()=>evePage('intro'),'go')]],
 /* ── 進行中 ── */
 card:o=>o.round?['要查出三件事',[eveList(EVE_GOAL),eveP('小心，每個人都會為了自己的秘密說謊。','hint')],[eveShut('開始調查')]]
  :['你是茶哥',[eveP('傳說級攝影師，黃金底片記憶卡的主人。23:59 要拍今年最後一張大合照。'),eveP('在那之前，先去看看大家今晚都在忙什麼。')],[eveShut('拆信封一')]],
 /* 信封一在第一輪，第二輪沒有信封，信封二、三在第三、四輪 */
 env:o=>[`信封${'一二三'[Math.max(0,o.round-1)]}`,[evePaper(o.round?`茶哥｜第 ${o.lap} 次，23:00`:'茶哥｜23:00',EVE_ENVELOPE[Math.max(0,o.round-1)]),eveP('只有你知道。線索本裡隨時能再看。','hint')],[eveShut('收好了')]],
 npc:o=>{const r=eveWith,sleep=eveAsleep(r),all=sleep?[]:eveTopics(r);return[CAST[r].n,[el('div',{className:'caseSay own'},caseFace(r),el('div',{},el('b',{textContent:EVE_ALIAS[r]}),eveP(sleep?EVE_SLEEP:EVE_HI[r][Math.max(0,o.round-1)]))),
   all.length?eveAskList(r,all):eveP(sleep?'下一輪再來問吧。':`現在沒有新的問題可以問。找到別的線索，或晚一點再來。${eveNext()?'找 LuLu 可以等時間過去。':''}`,'hint'),
   ...eveTips(o,all)],[eveShut('先走了','alt')]]},
 clue:()=>{const q=EVE_CLUE[eveClueAt];return[q.n,[evePaper('',q.t)],[eveShut('記下來')]]},
 lens:()=>['茶哥的相機',[evePaper('信封三',EVE_ENVELOPE[2])],[eveShut()]],
 shoot:o=>!o.round?['大合照',[eveP(`現在是 ${eveClock(o.min)}。拍完合照，就等著一起倒數了。`),eveP('還想跟誰聊聊，就先不要拍。','hint')],[eveBtn('喊大家合照',eveDone(eveClose),'go'),eveShut('再聊一下','alt')]]
  :['大合照',[eveP(o.round===2&&!o.act?'還沒決定要改變哪一件事。拍完合照，這一輪就結束了。':`現在是 ${eveClock(o.min)}。拍完合照，這一輪就結束了。`),eveP('沒看的東西會收進線索本，沒問的話下一輪還能問。','hint')],[eveBtn('喊大家合照',eveDone(eveClose),'go'),eveShut('再調查一下','alt')]],
 lulu:o=>['LuLu',[eveP(!o.round?'23:59 拍大合照。在那之前，先去跟大家聊聊。':o.round<3?`${eveRound(o)}，今晚第 ${o.lap} 次。23:59 之前，去問清楚。`:o.late?'排除輪開始了。準備好，就來投票。':`第四輪，今晚第 ${o.lap} 次。23:35 開始排除輪。`),eveP('現在要想的：'+EVE_AIM[evePart(o)],'eveQ'),eveStack(...(o.round===2?[Object.assign(eveBtn(o.act?`一起行動：${o.act[0]}`:'一起行動：改變今晚的一件事',()=>evePage('act'),'go'),{disabled:!!o.act})]:[]),
   ...(eveNext()?[eveBtn(`等到 ${eveClock(eveNext())}`,eveDone(eveWait))]:[]),...(o.round<3?[eveBtn('結束這一輪，拍合照',()=>evePage('shoot'))]:o.late?[eveBtn('我想好了，開始投票',eveDone(eveClose),'go')]:[eveBtn('不等了，開始排除輪',eveDone(()=>eveGo('late')),'go')]),
   eveBtn('給我一點提示',eveHint),...(o.round?[eveBtn('我有問題',()=>evePage('faq'))]:[]))],[eveShut('回去調查'),eveBtn('先離開故事',()=>evePage('quit'))]],
 faq:()=>['問 LuLu',[eveStack(...EVE_FAQ.map(([q],i)=>eveBtn(q,()=>{eveFaqAt=i;evePage('answer')})))],[eveBtn('回上一頁',()=>evePage('lulu'),'go')]],
 answer:()=>{const[q,a]=EVE_FAQ[eveFaqAt];return[q,[el('div',{className:'caseSay own'},caseFace('lulu'),el('div',{},el('b',{textContent:'LuLu'}),eveP(a)))],[eveBtn('問別的',()=>evePage('faq'),'go'),eveShut('回去調查','alt')]]},
 quit:()=>['先離開故事？',[eveP('會換回原本的角色。進度會留著，之後找 LuLu 就能接著玩。')],[eveBtn('離開',eveLeave,'go'),eveShut('繼續調查','alt')]],
 book:o=>{if(!o.round&&['match','grid'].includes(eveTab))eveTab='clue';return['線索本',[el('div',{className:o.round?'eveTabs six':'eveTabs'},...[['clue','證物'],['who','人物'],...(o.round?[['match','比對'],['grid','推理']]:[]),['mine','信封'],['rule','規則']].map(([k,t])=>{const b=el('button',{type:'button',textContent:t,onclick(){eveTab=k;evePaint();$('eve').scrollTop=0}});b.setAttribute('aria-pressed',String(eveTab===k));return b})),...EVE_BOOK[eveTab](o)],
  [eveBack?eveBtn('回上一頁',()=>{const v=eveBack;eveBack='';evePage(v,true)},'go'):eveShut(),...(eveBack?[]:[eveBtn('先離開故事',()=>evePage('quit'))])]]},
 act(o){const k=evePick.kind,back=eveBtn('換一種',()=>{evePick={};evePaint()}),pick=(label,result,follow)=>eveDone(()=>eveActs(label,result,follow));
  if(k==='other')return['改變今晚的一件事',[eveStack(...EVE_OTHER.map(([a,b])=>eveBtn(a,pick(a,b,false))))],[back]];
  if(k)return[k==='follow'?'要跟蹤誰？':'要看誰的手機？',[el('div',{className:'who'},el('div',{className:'casePick'},...EVE_WHO.map(r=>{const b=eveBtn('',pick(k==='follow'?`跟蹤${CAST[r].n}`:`看${CAST[r].n}的手機`,(k==='follow'?EVE_FOLLOW:EVE_PHONE)[r],k==='follow'));b.className='';b.textContent='';b.append(caseFace(r),el('span',{textContent:CAST[r].n}));return b})))],[back]];
  return['一起行動',[eveP('改變今晚的一件事。只有一次。'),eveStack(eveBtn('跟蹤某個人',()=>{evePick={kind:'follow'};evePaint()},'go'),eveBtn('看某個人的手機',()=>{evePick={kind:'phone'};evePaint()},'go'),eveBtn('別的辦法',()=>{evePick={kind:'other'};evePaint()},'go'))],[o.step==='act'?eveBtn('什麼都不改變',eveDone(()=>{o.act=['什麼都沒做','今晚跟上一輪一模一樣。'];eveGo('table')})):eveShut('再想想','alt')]]},
 table(o){const q=EVE_TABLE[o.round-1],p=evePick.a;if(o.round===1)return['圓桌討論',[eveP(q.q,'eveQ'),eveChoose('a','',q.pick.map((s,i)=>[i,el('span',{textContent:s})]),'one',evePick.bad)],[eveSend('就是這樣',Number.isInteger(p),()=>eveTable(p)),eveToBook()]];
  return['圓桌討論',[eveP(q.q,'eveQ'),eveFaces('a','','guagua')],[eveSend('我覺得是這個人',!!p,()=>eveTable(p)),eveToBook()]]},
 fear:()=>['你最懷疑誰？',[eveP('紫柔會問那個人：「你最怕明年發生什麼事？」'),eveFaces('a','')],[eveSend('請紫柔問',!!evePick.a,eveDone(()=>{eveNow().fear=evePick.a;eveGo('sigh')})),eveToBook()]],
 vote(){const{who,aid}=evePick,same=who&&who===aid;$('eveNote').textContent=same?'錨點和共犯不能是同一個人。':'';return['投票',[eveFaces('who','誰是錨點？讓時間停住的人'),eveFaces('aid','誰是共犯？在幫忙隱瞞的人')],[eveSend('就是這兩個人',who&&aid&&!same,eveDone(()=>eveVote(evePick.who,evePick.aid))),eveToBook()]]},
 why(){const{a,b}=evePick;return[`${CAST[EVE_ANCHOR].n}為什麼這樣做？`,[el('div',{className:'eveTwo'},...EVE_WHY.map((q,i)=>eveChoose('ab'[i],q.q,q.pick.map((s,j)=>[j,el('span',{textContent:s})]),'one')))],[eveSend('這就是原因',Number.isInteger(a)&&Number.isInteger(b),eveDone(()=>eveReason(evePick.a,evePick.b))),eveToBook()]]},
 /* 說一個不可能的理由，但是不說答案 */
 lost:o=>['時鐘又回到 23:00',[eveP(o.vote[0]===EVE_ANCHOR?o.why?`${CAST[EVE_ANCHOR].n}和原因都對了，但是共犯不是${CAST[o.vote[1]]?.n||'那個人'}。`:`你說中了${CAST[EVE_ANCHOR].n}，但是原因不對。`:`你指認了${CAST[o.vote[0]]?.n||'一個人'}，今晚還是重來了。`),...eveWhyNot(o),eveP('線索都還留著，回到第四輪再想想。卡住了可以找 LuLu 要提示。','hint')],[eveBtn('回到第四輪',eveDone(eveAgain),'go'),eveToBook()]],
 fin:o=>['2027，00:00:01',[eveCard(o),eveP(`${touch?'長按':'在圖片上按右鍵，'}可以存成圖片。`,'hint')],[eveBtn('回到民宿',()=>{eveNow().step='done';eveLeave()},'go')]]
};
function eveActs(label,result,follow){const o=eveNow();if(!eveOn()||o.act)return;const text=result+(follow?EVE_LOST:'');o.act=[label,text];if(o.step==='act')o.step='table';eveSave();npcSay([eveSpeak('lulu',text)])}
/* 第一題答對才會往下走：答錯時 LuLu 說那一項哪裡不對，那一項變暗，再選一次；翻線索本回來提示還在。第二題不說對不對，不管選誰都說同一句 */
function eveTable(p){const o=eveNow(),q=EVE_TABLE[o.round-1];if(!eveOn()||o.step!=='table')return;
 if(o.round===1&&p!==q.yes){const tell='LuLu：'+q.no[p];evePick={bad:[...(evePick.bad||[]),p],tell};evePaint();$('eveNote').textContent=tell;const b=$('eveBody').querySelectorAll('button:not([disabled])')[0];if(b)b.focus();return}
 $('eve').close();if(o.round===2)o.says=p;eveSave();eveRun([['lulu',o.round===1?q.right:q.told]],()=>eveGo('photo'))}
const eveHints={}; /* 每一段各自從第一則開始 */
function eveHint(){const o=eveNow(),k=evePart(o),a=EVE_HINT[k].filter(s=>!(eveHas('legend')&&s.includes('傳說')));$('eveNote').textContent='LuLu：'+a[(eveHints[k]=(eveHints[k]??-1)+1)%a.length]}

/* 最後那張全員到齊的合照：日月潭的跨年煙火，茶哥在最右邊 */
function eveCard(o){const W=640,H=560,[c,g]=mk(W,H),r=rect(g),end=EVE_END[o.end]||EVE_END.again;
 for(let i=0;i<14;i++)r(0,i*24,W,24,['#0b1230','#0d1536','#10193c','#121d43','#152149','#18264f','#1b2a55','#1f2f5b','#233461','#283a67','#2d406d','#334673','#394d79','#40547f'][i]);
 for(let i=0;i<60;i++)r(i*97%W,i*53%200,2,2,i%3?'#8fa6cf':'#fff');
 for(const[x,y,s,a,b]of[[120,96,66,'#ffd76e','#fff3c4'],[330,70,78,'#ff8fa8','#ffe0e6'],[530,104,62,'#8fe0ff','#e4f8ff'],[230,170,40,'#b6f29a','#f0ffe4'],[440,176,44,'#d6a8ff','#f4e6ff']])for(let i=0;i<16;i++)for(let d=.25;d<=1;d+=.15){const t=i*Math.PI/8;r(Math.round(x+Math.cos(t)*s*d)-2,Math.round(y+Math.sin(t)*s*d+d*d*8)-2,4,4,d>.8?a:b)}
 for(let x=0;x<W;x+=8){const h=26+Math.round(Math.abs(Math.sin(x*.011)*34+Math.sin(x*.027)*14)/8)*8;r(x,262-h,8,h+2,'#16233a')}
 r(0,262,W,74,'#1c3558');for(let i=0;i<46;i++)r(i*83%W,268+i*29%64,18+i%3*10,2,['#ffd76e55','#ff8fa855','#8fe0ff55'][i%3]);
 for(let x=0;x<W;x+=32){r(x,336,31,H-336,'#6d4a30');r(x,336,31,3,'#8a6242')}
 const put=(k,x,y)=>{g.fillStyle='#00000055';g.fillRect(x+26,y+84,44,8);g.drawImage(IMG[k],0,0,32,32,x,y,96,96)},back=['gage','zirou','lulu','jincheng','afu'],front=['huajiang','guagua','alu','mama','ange','kucha'];
 back.forEach((k,i)=>put(k,64+i*100,318));front.forEach((k,i)=>put(k,14+i*100+(k==='kucha'?6:0),366));
 r(0,470,W,90,'#0f1a2b');r(0,470,W,4,'#f0c96d');const txt=(t,x,y,z,col,al='left')=>{g.font=`700 ${z}px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif`;g.fillStyle=col;g.textAlign=al;g.fillText(t,x,y)};
 txt('2027 全員到齊',24,512,30,'#fff');txt(EVE_NAME,24,544,18,'#9fb2c8');txt(end.name,W-24,508,24,'#f0c96d','right');txt(`茶哥・${end.rank}`,W-24,542,18,'#fff','right');
 let e=c;try{const i=new Image;i.src=c.toDataURL('image/png');e=i}catch{}
 e.className='caseCard eveCard';e[e===c?'ariaLabel':'alt']=`2027 的全員大合照。${end.name}，稱號是${end.rank}。`;return e}

/* ───────── 畫面 ───────── 要檢查的東西，x、y 是腳邊的中間 */
const eveLegs=(r,x,y)=>{r(x-1,y-14,2,13,INK);r(x-5,y-2,2,2,INK);r(x-4,y-5,2,3,INK);r(x+3,y-2,2,2,INK);r(x+2,y-5,2,3,INK)};
const EVE_ART={
 camera(r,x,y){eveLegs(r,x,y);r(x-7,y-23,14,10,INK);r(x-6,y-22,12,8,'#4a5568');r(x-3,y-21,6,6,'#0f1a2b');r(x-2,y-20,4,4,'#8fd0ff');r(x-4,y-25,5,2,INK);r(x+3,y-22,2,2,'#f0c96d')},
 tablet(r,x,y){eveLegs(r,x,y);r(x-8,y-25,16,12,INK);r(x-7,y-24,14,10,'#5aa8d8');r(x-5,y-22,6,2,'#fff');r(x-5,y-19,9,1,'#d9f2ff')},
 memo(r,x,y){r(x-6,y-9,12,9,'#00000055');r(x-6,y-11,12,10,INK);r(x-5,y-10,10,8,'#fbf0d2');for(const i of[0,2,4])r(x-4,y-9+i,i===4?4:8,1,'#7a6a55');r(x+2,y-5,2,2,INK)},
 phone(r,x,y){r(x-4,y-13,8,13,INK);r(x-3,y-12,6,10,'#6fcf9a');r(x-2,y-8,2,1,'#fff');r(x,y-9,1,3,'#fff');r(x+1,y-7,2,1,'#fff')},
 bag(r,x,y){r(x-7,y-13,14,13,INK);r(x-6,y-12,12,11,'#d9a05f');r(x-6,y-12,12,2,'#b97f41');r(x-3,y-16,6,4,INK);r(x-2,y-15,4,3,'#1d2a3d');r(x-4,y-8,8,5,'#fff');r(x-3,y-6,6,1,'#e0555f')},
 ticket(r,x,y){r(x-8,y-9,16,8,INK);r(x-7,y-8,14,6,'#eaf6ff');r(x-7,y-8,14,2,'#3a7bc0');r(x+3,y-8,1,6,'#9fb2c8');r(x-5,y-5,6,1,'#5b6b7d')},
 ledger(r,x,y){r(x-8,y-11,16,11,INK);r(x-7,y-10,7,8,'#fff');r(x,y-10,7,8,'#f0ead8');for(const i of[0,2,4]){r(x-6,y-9+i,4,1,'#7a6a55');r(x+1,y-9+i,4,1,'#7a6a55');r(x+5,y-9+i,1,1,INK)}}
};
function eveItems(g,r,cx,cy){if(!eveOn())return[];return eveThings().map(q=>({y:q.y,d(){const x=Math.round(q.x-cx),y=Math.round(q.y-cy);r(x-7,y-1,14,2,'#00000044');EVE_ART[q.art](r,x,y)}}))}
/* 睡著的呱呱：躺下來，頭上有 Z */
function eveNap(g,r,x,y,t){g.save();g.translate(x,y-7);g.rotate(-Math.PI/2);g.drawImage(IMG.guagua,0,0,32,32,-12,-16,32,32);g.restore();const n=(t*.8|0)%3;for(let i=0;i<=n;i++){const a=x-14-i*5,b=y-18-i*6;r(a,b,4,1,'#fff');r(a+2,b+1,1,1,'#fff');r(a+1,b+2,1,1,'#fff');r(a,b+3,4,1,'#fff')}}
/* 快門的閃光 */
function eveOver(g){const d=clock-eveFlash;if(!eveOn()||d<0||d>.7)return;g.fillStyle=`rgba(255,255,255,${(REDUCED?.35:1)*(1-d/.7)})`;g.fillRect(0,0,VW,VH)}
