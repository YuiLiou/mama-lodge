'use strict';
/* ───────── 田 ─────────
   位置在 core/places.js 的 FIELDS（編號 0–19）和 DEMO（農會示範田）。一塊田 6×5 格，沒有田埂，整塊都能種。從左到右分成三壟，一壟 2×5 格種同一種作物，拔完草就全部能用。
   雲端（規則見 tools/rules.json）：
     W.farms[人]  p 第幾塊田、q 做完幾個任務、x 累積點數、o 哪一天交過訂單、s 稻草人的話、h 帽子、b 存了幾份材料、r0 r1 r2 每一壟 {c 作物, at 種下的時間}
     W.plots.f3   第 3 塊田是誰的。和 farms 的 p 要同一次寫入，而且對得上
     W.water[田主].r0[幫忙的人] = 那一壟的 at，所以換了新作物，舊的澆水紀錄自動失效
   長到哪裡不存，每支手機用 srv() 自己算。收成、付材料都和別的東西一起寫，不會只成功一半 */
const ROWS=3,FARM_AWAY=30*864e5; /* 幾壟；規則只收 r0–r2，要更多就得重貼規則。田主多久沒上線，田就可以讓給新的人（規則也寫了一份） */
const int=(v,most)=>Number.isInteger(v)?clamp(v,0,most):0;
/* 整理過才用：亂寫的一律當作沒有 */
function farmOf(k){const o=obj(W.farms[k]),b=obj(o.b),c={p:Number.isInteger(o.p)&&FIELDS[o.p]?o.p:-1,q:int(o.q,99),x:int(o.x,99999),o:int(o.o,99999),h:int(o.h,9),s:typeof o.s==='string'?plateCut(o.s,20):'',b:{}};
 for(const t of['rice','greens','yam','millet','tea'])c.b[t]=Object.hasOwn(b,t)?int(b[t],CROP_MOST):0;return c}
const fieldWho=n=>{const k=W.plots['f'+n];return isAccount(k)&&obj(W.farms[k]).p===n?k:''};
const fieldOf=k=>{const p=farmOf(k).p;return p>=0&&fieldWho(p)===k?p:-1};
const rowsOpen=k=>{return farmOf(k).q>=2?ROWS:0};
/* 示範田：農會的人自己種，時間到就換新的一批 */
const DEMO_CROPS=['greens','rice','yam'];
function rowOf(k,i){if(k==='demo'){const c=DEMO_CROPS[i],ms=CROPS[c].min*6e4*1.2;return{c,at:Math.floor(srv()/ms)*ms}}
 const o=obj(obj(W.farms[k])['r'+i]);return i<rowsOpen(k)&&cropOk(o.c)&&Number.isFinite(o.at)?{c:o.c,at:o.at}:null}
/* 幫這一壟澆過水的人，只算這一次種下之後的 */
const rowWet=(k,i,row=rowOf(k,i))=>row&&k!=='demo'?Object.entries(obj(obj(W.water[k])['r'+i])).filter(([w,at])=>isAccount(w)&&at===row.at).map(([w])=>w):[];
const rowTime=(k,i,row=rowOf(k,i))=>CROPS[row.c].min*6e4*(1-CROP_WET*Math.min(CROP_WETS,rowWet(k,i,row).length));
const rowLeft=(k,i,row=rowOf(k,i))=>Math.max(0,row.at+rowTime(k,i,row)-srv());
const rowStage=(k,i,row=rowOf(k,i))=>{const f=1-rowLeft(k,i,row)/rowTime(k,i,row);return f>=1?3:f>.6?2:f>.25?1:0};
const leftText=ms=>ms>=72e5?`${Math.ceil(ms/36e5)} 小時`:ms>=6e4?`${Math.ceil(ms/6e4)} 分鐘`:`${Math.ceil(ms/1e3)} 秒`;

/* ───────── 這支裝置記住的小事 ───────── clear 開墾做了哪幾處、demo 示範田哪幾批澆過、wet 看過哪些人澆水、guest 看過的最後一則留言 */
const farmNote=()=>obj(obj(store.get().farm)[me]),farmJot=v=>store.set({farm:{...store.get().farm,[me]:{...farmNote(),...v}}});

/* ───────── 存檔 ───────── 一次只做一件事。map 是要寫進雲端的，成功後先改好自己這份；
   雲端的通知有時候比較早到，已經改過的就不要蓋回去，種下的時間才會和伺服器一樣 */
let farmBusy=false;
const farmPeek=path=>JSON.stringify(path.split('/').reduce((o,q)=>obj(o)[q],W)??null);
const farmWas=map=>Object.fromEntries(Object.keys(map).map(p=>[p,farmPeek(p)]));
function farmKeep(map,was){for(const p in map)if(farmPeek(p)===was[p])patch('/'+p,map[p]&&map[p].at===NOW?{...map[p],at:srv()}:map[p])}
async function farmSave(map,tell=true){if(farmBusy||!playing)return false;const was=farmWas(map);farmBusy=true;
 const ok=await queue(()=>commit(map)).then(()=>true,()=>false);farmBusy=false;if(ok)farmKeep(map,was);else if(tell)toast('沒有存到，請再試一次');return ok}
const mine4=(...a)=>`farms/${me}/`+a.join('/');

/* ───────── 認養 ───────── */
const fieldFree=()=>FIELDS.map((_,n)=>n).filter(n=>!W.plots['f'+n]);
/* 超過 30 天沒上線的田，從最久沒來的開始 */
const fieldOld=()=>FIELDS.map((_,n)=>({n,k:W.plots['f'+n]})).filter(({k})=>k&&k!==me&&!here(k)).map(q=>({...q,at:obj(W.people[q.k]).at||0})).filter(q=>q.at>0&&q.at<srv()-FARM_AWAY).sort((a,b)=>a.at-b.at).map(q=>q.n);
const fieldFull=()=>fieldOf(me)<0&&!fieldFree().length&&!fieldOld().length;
/* 領一塊田。同一塊被別人先領走就換下一塊再試。回傳第幾塊，-1 是沒有領到 */
async function fieldClaim(){if(fieldOf(me)>=0)return fieldOf(me);if(farmBusy)return-1;const q=farmOf(me).q;
 for(const n of[...fieldFree(),...fieldOld()].slice(0,5)){if(await farmSave({['plots/f'+n]:me,[mine4('p')]:n,...(q<1?{[mine4('q')]:1}:{})},false)){if(q<1)questDone(0);return n}
  if(fieldOf(me)>=0)return fieldOf(me)}
 return-1}

/* ───────── 每一壟做什麼 ───────── */
const canSow=c=>{const{q,b}=farmOf(me),o=CROPS[c];return q>=o.q&&(!o.lv||farmerLv(me)>=o.lv)&&(!o.till||q<o.till&&b[o.gives]<o.need&&[0,1,2].every(i=>obj(rowOf(me,i)).c!==c))};
/* 第一批的排前面，這時候同一種慢的先不列，免得選錯 */
const sowList=()=>{const a=Object.keys(CROPS).filter(canSow),first=a.filter(c=>CROPS[c].till);return[...first,...a.filter(c=>!CROPS[c].till&&!first.some(f=>CROPS[f].gives===c))]};
async function sow(i,c){if(!canSow(c)||rowOf(me,i)||i>=rowsOpen(me))return false;const first=farmOf(me).q===2;
 if(!await farmSave({[mine4('r'+i)]:{c,at:NOW},[`water/${me}/r${i}`]:null,...tallyMore('sow'),...(first?{[mine4('q')]:3}:{})}))return false;
 farmPuff(me,i,'#8a6a48');if(first)questDone(2);else toast(`種下${CROPS[c].n}，${leftText(CROPS[c].min*6e4)}後可以收`);return true}
function sowPage(i){const all=sowList();if(!all.length){toast('現在沒有種子，先到農會看看');return}if(all.length===1)return sow(i,all[0]);
 itemPage({n:'播種',c:null},'一塊田分成三區，這一區 10 格會種同一種。種子不用錢，熟了放著也不會壞。',[],all.map(c=>{const b=itemBtn('',()=>{$('item').close();sow(i,c)},'alt farmPick');b.append(cropIcon(c),el('span',{},el('b',{textContent:CROPS[c].n}),el('small',{textContent:`${leftText(CROPS[c].min*6e4)}，收 ${CROPS[c].get} 份，現在有 ${farmOf(me).b[CROPS[c].gives]} 份`})));return b}),'先不要');itemNow=null}
async function reap(i){const row=rowOf(me,i);if(!row||rowLeft(me,i,row)>0)return false;const{gives,get,n}=CROPS[row.c],had=farmOf(me).b[gives],now=Math.min(CROP_MOST,had+get),help=rowWet(me,i,row).filter(k=>k!==me);
 if(had>=CROP_MOST){toast(`${cropStock(gives)}已經有 ${CROP_MOST} 份了，先用掉一些再收`);return false}
 if(!await farmSave({[mine4('r'+i)]:null,[mine4('b',gives)]:now,[`water/${me}/r${i}`]:null}))return false;
 farmPuff(me,i,'#f0cf62');fx.push({text:`+${now-had} ${cropStock(gives)}`,color:'#fff1b0',x:S.x,y:S.y-50,vy:-12,life:1.8});say(me,HARVEST_TALK[roleOf(me)],4);
 toast(`收成${CROPS[row.c].as||n} ${now-had} 份`+(help.length?`，${farmNames(help)}幫你澆過水`:''));return true}
const farmNames=a=>a.slice(0,3).map(nick).join('、')+(a.length>3?`等 ${a.length} 人`:'');
/* 還能不能澆：正在長、自己沒澆過、還沒滿三次 */
function canWet(k,i,row=rowOf(k,i)){if(!row||rowLeft(k,i,row)<=0)return false;if(k==='demo')return farmOf(me).q===3||obj(farmNote().demo)['r'+i]!==row.at;const w=rowWet(k,i,row);return!w.includes(me)&&w.length<CROP_WETS}
async function wet(k,i){const row=rowOf(k,i);if(!canWet(k,i,row))return false;const{q,x}=farmOf(me),quest=q===3&&k!==me;
 if(k==='demo'){if(quest&&!await farmSave({[mine4('q')]:4}))return false;farmJot({demo:{...obj(farmNote().demo),['r'+i]:row.at}})}
 else if(!await farmSave({[`water/${k}/r${i}/${me}`]:row.at,...(k!==me?{[mine4('x')]:x+1,...tallyMore('aid')}:{}),...(quest?{[mine4('q')]:4}:{})}))return false;
 farmPuff(k,i,'#8fd0ff');if(quest){questDone(3);tripTell()}else toast(k==='demo'?'幫示範田澆了水，農會的人說謝謝':k===me?'澆好了，長得更快了':`幫${nick(k)}澆了水，拿到 1 點`);if(k!==me)await choreStep('water');return true}
/* 灑水、翻土的小點點 */
function farmPuff(k,i,c){if(REDUCED)return;const n=k==='demo'?DEMO:FIELDS[fieldOf(k)];if(!n)return;for(let a=0;a<24;a++)fx.push({c:a%3?c:'#eef6ff',x:(n.x+i*2+.2+(a*.17)%1.6)*T,y:(n.y+.6+a%5)*T,vx:(a%5-2)*9,vy:-26-a%4*7,g:95,life:.5+a%4*.1})}

/* ───────── 要花一點時間的事 ───────── 兩種，一次都只做一份（一顆石頭、一把草），走開就停：
   ・自動（farmAuto）：除草、拔草、搬石頭、挖水路、搬米袋。按一下，進度條自己跑完
   ・連續按（farmWork）：收成。電腦連按空白鍵，手機連點畫面哪裡都可以（core/input.js 的 pointerdown），按滿才完成，JOB_REST 秒沒有按也會停 */
const JOB_TAPS=12,JOB_REST=3,JOB_HUSH=.6,JOB_SEC=3,PART_SEC=1.5; /* 整塊田、一小份各要幾秒 */
/* 按滿之後還在連按的那幾下不算，停手 JOB_HUSH 秒才能做下一件，不然拔完草會直接種下去 */
let jobHush=-9;
let farmJob=null,jobLast=null; /* jobLast 是剛按滿、還在存的那件，畫面才不會閃一下又長回來 */
function farmWork(text,taps,done,field=''){if(farmJob)return farmTap();if(farmBusy)return;farmJob=jobLast={text,taps,n:0,rest:JOB_REST,done,field,x:S.x,y:S.y};farmTap()}
/* steps 是畫面上分幾下動（草少一把、石頭鬆一點），sec 是總共幾秒 */
function farmAuto(text,sec,done,field,steps=PART_TAPS){if(farmJob||farmBusy)return;farmJob=jobLast={text,taps:steps,n:0,sec,run:0,done,field,x:S.x,y:S.y};farmDust()}
function farmTap(){const j=farmJob;if(!j||j.sec||open())return false;j.n++;j.rest=JOB_REST;farmDust();if(j.n>=j.taps)farmEnd(j);return true}
function farmDust(){if(!REDUCED)for(let i=0;i<6;i++)fx.push({c:i%2?'#8a6a48':'#6fae5a',x:S.x+(i-2.5)*4,y:S.y,vx:(i-2.5)*14,vy:-46-i%3*12,g:150,life:.5})}
function farmEnd(j){farmJob=null;jobHush=clock+JOB_HUSH;j.done()}
function farmRun(j,dt){j.run+=dt;const n=Math.min(j.taps,Math.floor(j.run/j.sec*j.taps));if(n>j.n){j.n=n;farmDust()}if(j.run>=j.sec)farmEnd(j)}
/* ───────── 走到田邊 ───────── 由 core/update.js 找最近的東西時問。px、py 是腳下的位置（點） */
function fieldSpot(px,py){const x=px/T,y=py/T,hit=q=>x>=q.x&&x<q.x+6&&y>=q.y&&y<q.y+5.3,n=hit(DEMO)?-1:FIELDS.findIndex(hit);if(n<0&&!hit(DEMO))return null;const q=n<0?DEMO:FIELDS[n];return{k:n<0?'demo':fieldWho(n),n,at:q,row:Math.floor((x-q.x)/2)}}
/* 站在木牌旁邊（上面、下面）是哪一塊田，-2 是沒有 */
function signSpot(px,py){const x=px/T,y=py/T,hit=q=>x>q.x-1.1&&x<q.x+(y<q.y+5?0:.6)&&y>q.y+2.8&&y<q.y+6.1;return hit(DEMO)?-1:FIELDS.findIndex(hit)<0?-2:FIELDS.findIndex(hit)}
function farmNear(px,py){if(farmJob)return{farm:1,word:farmJob.sec?farmJob.text+'中':touch?'連續點！':'連續按！',use:farmTap,x:S.x,y:S.y-20,d:-99};if(clock<jobHush)return{farm:1,word:'好了！',use(){if(!jobLast.sec)jobHush=clock+JOB_HUSH},x:S.x,y:S.y-20,d:-99};const c=choreNear(px,py)||clearNear(px,py)||coopNear(px,py);if(c)return c;
 const look=(n,d)=>{const q=n<0?DEMO:FIELDS[n];return{farm:1,word:'看看田',use:()=>fieldPage(n),x:(q.x-.5)*T,y:(q.y+4)*T-4,d}},w=signSpot(px,py);if(w>-2)return look(w,-9);
 const f=fieldSpot(px,py);if(!f)return null;const{k,at,n,row:i}=f,own=k===me,on=(word,use,d=-9)=>({farm:1,word,use,x:(at.x+1+i*2)*T,y:at.y*T-2,d,plot:{at,i}}); /* 有事可做時先做田裡的事，旁邊站著人也一樣；只是看看的時候讓給人 */
 if(!k)return look(n,9);const row=rowOf(k,i);
 if(own&&!rowsOpen(me))return on('拔草',()=>farmAuto('拔草',JOB_SEC,async()=>{if(await farmSave({[mine4('q')]:2}))questDone(1)},'weed',JOB_TAPS));
 if(!row)return own?on('播種',()=>sowPage(i)):look(n,9);const left=rowLeft(k,i,row);
 if(left<=0)return own?on('收成',()=>farmOf(me).b[CROPS[row.c].gives]>=CROP_MOST?reap(i):farmWork('收成',JOB_TAPS,()=>reap(i),'r'+i)):look(n,9);
 if(canWet(k,i,row))return on(own?'澆水':'幫忙澆水',()=>wet(k,i));
 return on(`還要${leftText(left).replace(' ','').replace('鐘','')}`,()=>toast(`${CROPS[row.c].n}還要 ${leftText(left)}`+(own&&rowWet(k,i,row).length<CROP_WETS?'。請朋友幫忙澆水，會長得更快':'')),9)}

/* ───────── 待開墾的三處 ───────── 每個人自己做自己的，做到哪裡記在這支裝置 */
const CLEARS=[{x:2,y:38,word:'除草'},{x:12,y:39,word:'搬石頭'},{x:34,y:39,word:'挖水路'}];
const clearDone=i=>{const q=farmOf(me).q;return q>5||q===5&&!!obj(farmNote().clear)[i]},clearLeft=()=>CLEARS.map((_,i)=>i).filter(i=>!clearDone(i));
async function clearEnd(i){const clear={...obj(farmNote().clear),[i]:1};if(Object.keys(clear).length>=CLEARS.length&&!await farmSave({[mine4('q')]:6}))return;farmJot({clear});if(farmOf(me).q>=6)questDone(5);else toast(`做好了，還有 ${clearLeft().length} 處`)}
/* 石頭一顆一顆搬、水路一段一段挖：走到哪一個旁邊就做哪一個，按一下花 PART_SEC 秒做完。做過的記在這支裝置（farmNote 的 rocks、ditch）。
   at 是離那一處左上角幾格 */
const PART_TAPS=5,PARTS={1:{note:'rocks',at:[[.8,1.1],[3,1.3],[5.2,1],[1.6,3],[3.8,3.3],[5.5,2.9]],said:n=>`搬走一顆，還有 ${n} 顆`,left:n=>`${n} 顆`},
 2:{note:'ditch',at:[0,1,2,3,4].map(i=>[.8+i*1.1,2.2]),said:n=>`挖通一段，還有 ${n} 段`,left:n=>`${n} 段`}};
const partDone=(i,a)=>clearDone(i)||!!obj(farmNote()[PARTS[i].note])[a],partsLeft=i=>PARTS[i].at.map((_,a)=>a).filter(a=>!partDone(i,a)),partSpot=(i,a)=>({x:(CLEARS[i].x+PARTS[i].at[a][0])*T,y:(CLEARS[i].y+PARTS[i].at[a][1])*T});
const partNext=(i,px,py)=>partsLeft(i).map(a=>{const q=partSpot(i,a);return{a,...q,d:Math.hypot(q.x-px,q.y-py)}}).sort((p,q)=>p.d-q.d)[0];
async function partOff(i,a){const p=PARTS[i];farmJot({[p.note]:{...obj(farmNote()[p.note]),[a]:1}});const n=partsLeft(i).length;if(n)toast(p.said(n));else await clearEnd(i)}
function clearNear(px,py){if(farmOf(me).q!==5)return null;const x=px/T,y=py/T,i=CLEARS.findIndex(c=>x>c.x-.4&&x<c.x+6.4&&y>c.y-.4&&y<c.y+4.6);if(i<0||clearDone(i))return null;const word=CLEARS[i].word;
 if(PARTS[i]){const o=partNext(i,px,py);if(!o)return{farm:1,word,use:()=>clearEnd(i),x:px,y:py-20,d:-9};if(o.d>1.8*T)return null;return{farm:1,word,use:()=>farmAuto(word,PART_SEC,()=>partOff(i,o.a),`part${i}_${o.a}`),x:o.x,y:o.y-14,d:-9}}
 return{farm:1,word,use:()=>farmAuto(word,JOB_SEC,()=>clearEnd(i),'clear'+i,JOB_TAPS),x:(CLEARS[i].x+3)*T,y:(CLEARS[i].y+1)*T,d:-9}}

/* ───────── 每一格 ───────── */
let farmSince=0,farmLook=0,farmMoved=false;
function farmTick(dt){if(farmJob){const j=farmJob;if(Math.hypot(S.x-j.x,S.y-j.y)>6||S.z||S.b||C||landPlan||open()||!j.sec&&(j.rest-=dt)<=0){farmJob=null;toast(j.sec?'走開就停下來了，回去再按一下':`停下來了，要連續${touch?'點畫面':'按空白鍵'}才會完成`)}else if(j.sec)farmRun(j,dt)}
 rankShineTick();farmerBar();choreBirds();if((farmLook-=dt)>0)return;farmLook=1;rankLook();if(farmSince===0)farmSince=clock;if(clock-farmSince<5||open()||C||landPlan||S.z||S.b||farmBusy)return;
 if(rankFor(farmOf(me).x)>farmerLv(me)&&farmerLv(me))return void rankCheck();if(farmerLv(me)&&farmNote().rankSaid===undefined)farmJot({rankSaid:farmerLv(me)});
 if(rankGift())return;
 /* 太久沒來，田讓給別人了：換一塊空的。作物和進度都在 */
 if(farmOf(me).q>0&&fieldOf(me)<0&&!farmMoved){farmMoved=true;if(fieldFull())return toast('你太久沒來，田先讓給別人了。現在都滿了，有空田會再幫你安排');return void fieldClaim().then(n=>{farmMoved=n<0;if(n>=0)toast('你太久沒來，田讓給別人了。幫你換到新的一塊，作物和進度都還在')})}
 farmHello()}
/* 雲端有變（net.js 呼叫） */
function farmIn(top,k){if(!top||top==='plots'||top==='farms')mapStale=true;if(!me)return;if(k===me||!top)farmMoved=false;if(farmPageOpen())farmRedo()}

/* ───────── 畫面 ───────── */
const soil=(w,h)=>lakeArt(w*T,h*T,r=>{r(0,0,w*T,h*T,'#5f4630');r(1,1,w*T-2,h*T-2,'#8f7048');r(1,1,w*T-2,2,'#a9875a');for(let i=0;i<w*2;i++)r(i*8+(i*5%4),(i*37)%(h*T-4)+1,3,1,'#76593a');
 for(let i=0;i<w;i++)if(i%2)r(i*T+2,0,7,1,'#f2f7fc')}),clearArt=soil(6,4);
/* 田：沒有田埂，整塊都是翻過的土 */
const fieldArt=lakeArt(6*T,5*T,r=>{r(0,0,96,80,'#6b4a30');for(let j=0;j<5;j++){const y=j*T;r(0,y+13,96,3,'#4a3322');r(0,y,96,1,'#7d583a');for(let i=0;i<24;i++)r(i*4+1,y+3+(i*7+j*3)%9,2,1,i%2?'#80593a':'#563a25')}});
const weedArt=lakeArt(16,14,r=>{for(const[x,h]of[[1,6],[4,10],[7,7],[10,11],[13,6]]){r(x,14-h,2,h,'#3f7d4a');r(x,14-h,1,h-2,'#7fb85f');r(x-1,15-h,1,3,'#7fb85f')}}),rockArt=lakeArt(18,14,r=>{r(2,2,14,12,INK);r(0,5,18,8,INK);r(1,6,16,6,'#8b91a0');r(3,3,12,4,'#aab1c0');r(4,3,5,2,'#d6dbe6');r(3,10,12,2,'#6b7182')});
const fieldSign=lakeArt(18,22,r=>{r(8,12,3,10,INK);r(9,12,1,9,'#a9764a');r(0,1,18,12,INK);r(1,2,16,10,'#e0b67c');r(1,2,16,2,'#f2f7fc');r(3,6,11,1,'#6b452e');r(3,8,8,1,'#6b452e')});
const wetLook=(k,i,row)=>k==='demo'?obj(farmNote().demo)['r'+i]===row.at:rowWet(k,i,row).length>0;
/* 田的泥土，畫在人和東西下面 */
function farmUnder(g,r,cx,cy){const see=(x,y,w,h)=>x*T-cx<VW&&(x+w)*T>cx&&y*T-cy<VH&&(y+h)*T>cy;if(!see(1,30,40,45))return;
 for(const[i,c]of CLEARS.entries())if(see(c.x,c.y,6,4)){const X=c.x*T-cx,Y=c.y*T-cy;drawSnowy(g,clearArt,X,Y);if(i===2){r(X+4,Y+28,88,5,'#5f4630');for(let a=0;a<5;a++)if(partDone(2,a))r(X+4+a*88/5|0,Y+26,18,10,'#3b2a1c');else if(farmJob&&farmJob.field==='part2_'+a)r(X+4+a*88/5|0,Y+28,18*farmJob.n/farmJob.taps|0,6,'#3b2a1c'); /* 挖過的先是乾的溝，全部挖通才有水 */
   if(clearDone(2)){r(X+4,Y+28,88,6,'#4f8ea6');for(let j=0;j<5;j++)r(X+8+j*17+(REDUCED?0:clock*6%9|0),Y+30,6,1,'#a9dcec')}}}
 for(const[n,q]of[[-1,DEMO],...FIELDS.entries()])if(see(q.x,q.y,6,5)){const X=q.x*T-cx,Y=q.y*T-cy,k=n<0?'demo':fieldWho(n);g.drawImage(fieldArt,X,Y);if(!k)continue;
  for(let i=0;i<ROWS;i++){const row=rowOf(k,i);if(row&&wetLook(k,i,row)){g.globalAlpha=.35;r(X+i*2*T,Y,2*T,5*T,'#1f2c3a');g.globalAlpha=1}}}
 /* 現在按下去會動到哪一區 */
 if(near&&near.plot&&!farmJob){const{at:q,i}=near.plot,X=(q.x+i*2)*T-cx,Y=q.y*T-cy;g.globalAlpha=.6;for(const x of[X,X+2*T-6])for(const y of[Y,Y+5*T-1])r(x,y,6,1,'#fff1b0');for(const x of[X,X+2*T-1])for(const y of[Y,Y+5*T-6])r(x,y,1,6,'#fff1b0');g.globalAlpha=1}}
function farmItems(g,r,cx,cy,t){const list=[],put=(img,x,y,base)=>{const X=Math.round(x-cx),Y=Math.round(y-cy);if(X<-img.width||Y<-img.height||X>VW||Y>VH)return;list.push({y:base,d(){drawSnowy(g,img,X,Y)}})};if(cx>43*T||cy>76*T||cy+VH<26*T)return list;
 put(coopArt,COOP.x*T-2,(COOP.y+3)*T-coopArt.height,(COOP.y+3)*T-3);
 choreItems(put);
 if(!clearDone(0))for(let a=0;a<8;a++){if(farmJob&&farmJob.field==='clear0'&&a<farmJob.n/farmJob.taps*8)continue;const c=CLEARS[0],x=(c.x+.3+(a*.73)%5)*T,y=(c.y+1+a%4*.9)*T;put(weedArt,x,y-14,y)}
 for(const a of partsLeft(1)){const q=partSpot(1,a),n=farmJob&&farmJob.field==='part1_'+a?farmJob.n:0;put(rockArt,q.x-T/2+(n&&!REDUCED?n%2?1:-1:0),q.y-14-n,q.y)} /* 越按越鬆 */
 for(const[n,q]of[[-1,DEMO],...FIELDS.entries()]){if((q.x-1)*T-cx>VW||(q.x+7)*T<cx||(q.y-1)*T-cy>VH||(q.y+6)*T<cy)continue;const k=n<0?'demo':fieldWho(n),open=k==='demo'?ROWS:k?rowsOpen(k):0;if(k&&k!=='demo')decoItems(put,q,n,k,t);
  put(fieldSign,(q.x-1)*T-1,(q.y+5)*T-22,(q.y+5)*T-4);if(k&&k!=='demo'&&farmOf(k).q>=8){const e=scareArt(roleOf(k),farmOf(k).h);put(e,(q.x+6)*T-10,(q.y+1)*T-e.height+(REDUCED?0:Math.sin(t*1.5+n)>.6?1:0),(q.y+1)*T-4)}else if(k!=='demo')put(postArt,(q.x+6)*T+5,(q.y+1)*T-16,(q.y+1)*T-4);
  const job=k===me?farmJob||farmBusy&&jobLast:null,done=w=>job&&job.field===w?job.n/job.taps:0; /* 拔草、收成時一把一把變少 */
  for(let i=0;i<3;i++){const row=i<ROWS&&k?rowOf(k,i):null,s=row?rowStage(k,i,row):0;for(let a=0;a<10;a++){const c=i*2+a%2,j=a>>1,x=(q.x+c)*T,y=(q.y+1+j)*T;
    if(row&&a*7%10<done('r'+i)*10)continue;if(row)put(cropPic(row.c,s),x+(REDUCED||s<2?0:Math.round(Math.sin(t*1.7+a+i*2)*.6)),y-23,y-5);else if(i>=open&&(j*6+c)*7%30>=done('weed')*30)put(weedArt,x,y-15,y-5)}
   if(row&&s===3&&k===me&&!REDUCED){const u=(t*.8+i*.5)%1,a=(t*.8+i*.5|0)*3%10;list.push({y:(q.y+5)*T,d(){g.globalAlpha=1-u;const X=(q.x+i*2+a%2)*T+8-cx|0,Y=(q.y+1+(a>>1))*T-20-u*8-cy|0;r(X,Y-2,1,5,'#fff6d0');r(X-2,Y,5,1,'#fff6d0');g.globalAlpha=1}})}}}
 return list}
/* 做到一半的時候，頭上的進度 */
function farmOver(g,r,cx,cy){decoGlow(g,cx,cy);choreOver(g,cx,cy);rankOver(g,cx,cy);if(!farmJob)return;const x=Math.round(S.x-cx),y=Math.round(S.y-cy)-46,f=farmJob.sec?Math.min(1,farmJob.run/farmJob.sec):farmJob.n/farmJob.taps;r(x-19,y,38,7,INK);r(x-18,y+1,36,5,'#4a4456');r(x-18,y+1,Math.round(36*f),5,'#8fd06a')}
/* 農會和每塊田的名字，和門牌一起顯示（house/plate.js 的 plateTags） */
function farmPlates(){if(cam.x>46*T||cam.y<22*T||cam.y>82*T)return[];const a=[{id:'coop',x:COOP.x+2.4,y:COOP.y-1.4,s:'魚池鄉農會'},{id:'demo',x:DEMO.x+2.5,y:DEMO.y-.1,s:'農會示範田'}];
 FIELDS.forEach((q,n)=>{const k=fieldWho(n);if(!k)return;const o=farmOf(k);a.push({id:'field'+n,x:q.x+2.5,y:q.y-.1,s:(k===me?'我的田':`${nick(k)}的田`)+farmerSignText(k)});if(o.q>=8&&o.s)a.push({id:'scare'+n,x:q.x+5.8,y:q.y-1.5,s:o.s})});return a}
