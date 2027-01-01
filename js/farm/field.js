'use strict';
/* ───────── 田 ─────────
   位置在 core/places.js 的 FIELDS（編號 0–19）和 DEMO（農會示範田）。一塊田連田埂 6×5 格，裡面三壟，一壟 4 格種同一種作物；現在開放兩壟。
   雲端（規則見 tools/rules.json）：
     W.farms[人]  p 第幾塊田、q 做完幾個任務、x 累積點數、o 哪一天交過訂單、s 稻草人的話、h 帽子、b 存了幾份材料、r0 r1 每一壟 {c 作物, at 種下的時間}
     W.plots.f3   第 3 塊田是誰的。和 farms 的 p 要同一次寫入，而且對得上
     W.water[田主].r0[幫忙的人] = 那一壟的 at，所以換了新作物，舊的澆水紀錄自動失效
   長到哪裡不存，每支手機用 srv() 自己算。收成、付材料都和別的東西一起寫，不會只成功一半 */
const ROWS=2,FARM_AWAY=30*864e5; /* 開放幾壟；田主多久沒上線，田就可以讓給新的人（規則也寫了一份） */
const int=(v,most)=>Number.isInteger(v)?clamp(v,0,most):0;
/* 整理過才用：亂寫的一律當作沒有 */
function farmOf(k){const o=obj(W.farms[k]),b=obj(o.b),c={p:Number.isInteger(o.p)&&FIELDS[o.p]?o.p:-1,q:int(o.q,99),x:int(o.x,99999),o:int(o.o,99999),h:int(o.h,9),s:typeof o.s==='string'?plateCut(o.s,20):'',b:{}};
 for(const t of['rice','greens','yam','millet'])c.b[t]=Object.hasOwn(b,t)?int(b[t],CROP_MOST):0;return c}
const fieldWho=n=>{const k=W.plots['f'+n];return isAccount(k)&&obj(W.farms[k]).p===n?k:''};
const fieldOf=k=>{const p=farmOf(k).p;return p>=0&&fieldWho(p)===k?p:-1};
const rowsOpen=k=>{const q=farmOf(k).q;return q>=6?2:q>=2?1:0};
/* 示範田：農會的人自己種，時間到就換新的一批 */
const DEMO_CROPS=['greens','rice'];
function rowOf(k,i){if(k==='demo'){const c=DEMO_CROPS[i],ms=CROPS[c].min*6e4*1.2;return{c,at:Math.floor(srv()/ms)*ms}}
 const o=obj(obj(W.farms[k])['r'+i]);return i<rowsOpen(k)&&cropOk(o.c)&&Number.isFinite(o.at)?{c:o.c,at:o.at}:null}
/* 幫這一壟澆過水的人，只算這一次種下之後的 */
const rowWet=(k,i,row=rowOf(k,i))=>row&&k!=='demo'?Object.entries(obj(obj(W.water[k])['r'+i])).filter(([w,at])=>isAccount(w)&&at===row.at).map(([w])=>w):[];
const rowTime=(k,i,row=rowOf(k,i))=>CROPS[row.c].min*6e4*(1-CROP_WET*Math.min(CROP_WETS,rowWet(k,i,row).length));
const rowLeft=(k,i,row=rowOf(k,i))=>Math.max(0,row.at+rowTime(k,i,row)-srv());
const rowStage=(k,i,row=rowOf(k,i))=>{const f=1-rowLeft(k,i,row)/rowTime(k,i,row);return f>=1?3:f>.6?2:f>.25?1:0};
const leftText=ms=>ms>=36e5?`${Math.ceil(ms/36e5)} 小時`:ms>=6e4?`${Math.ceil(ms/6e4)} 分鐘`:`${Math.ceil(ms/1e3)} 秒`;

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
const canSow=c=>{const{q,b}=farmOf(me);return c==='firstrice'?q>=2&&q<5&&b.rice<2&&!rowOf(me,0):q>=CROPS[c].q};
const sowList=()=>Object.keys(CROPS).filter(canSow);
async function sow(i,c){if(!canSow(c)||rowOf(me,i)||i>=rowsOpen(me))return false;const first=farmOf(me).q===2;
 if(!await farmSave({[mine4('r'+i)]:{c,at:NOW},[`water/${me}/r${i}`]:null,...(first?{[mine4('q')]:3}:{})}))return false;
 farmPuff(me,i,'#8a6a48');if(first)questDone(2);else toast(`種下${CROPS[c].n}，${leftText(CROPS[c].min*6e4)}後可以收`);return true}
function sowPage(i){const all=sowList();if(!all.length){toast('現在沒有種子，先到農會看看');return}if(all.length===1)return sow(i,all[0]);
 itemPage({n:'播種',c:null},'整壟種同一種。種子不用錢，熟了放著也不會壞。',[],all.map(c=>{const b=itemBtn('',()=>{$('item').close();sow(i,c)},'alt farmPick');b.append(cropIcon(c),el('span',{},el('b',{textContent:CROPS[c].n}),el('small',{textContent:`${leftText(CROPS[c].min*6e4)}，收 ${CROPS[c].get} 份，現在有 ${farmOf(me).b[CROPS[c].gives]} 份`})));return b}),'先不要');itemNow=null}
async function reap(i){const row=rowOf(me,i);if(!row||rowLeft(me,i,row)>0)return false;const{gives,get,n}=CROPS[row.c],had=farmOf(me).b[gives],now=Math.min(CROP_MOST,had+get),help=rowWet(me,i,row).filter(k=>k!==me);
 if(had>=CROP_MOST){toast(`${CROPS[gives].n}已經有 ${CROP_MOST} 份了，先用掉一些再收`);return false}
 if(!await farmSave({[mine4('r'+i)]:null,[mine4('b',gives)]:now,[`water/${me}/r${i}`]:null}))return false;
 farmPuff(me,i,'#f0cf62');fx.push({text:`+${now-had} ${CROPS[gives].n}`,color:'#fff1b0',x:S.x,y:S.y-50,vy:-12,life:1.8});say(me,HARVEST_TALK[roleOf(me)],4);
 toast(`收成${n} ${now-had} 份`+(help.length?`，${farmNames(help)}幫你澆過水`:''));return true}
const farmNames=a=>a.slice(0,3).map(nick).join('、')+(a.length>3?`等 ${a.length} 人`:'');
/* 還能不能澆：正在長、自己沒澆過、還沒滿三次 */
function canWet(k,i,row=rowOf(k,i)){if(!row||rowLeft(k,i,row)<=0)return false;if(k==='demo')return farmOf(me).q===3||obj(farmNote().demo)['r'+i]!==row.at;const w=rowWet(k,i,row);return!w.includes(me)&&w.length<CROP_WETS}
async function wet(k,i){const row=rowOf(k,i);if(!canWet(k,i,row))return false;const{q,x}=farmOf(me),quest=q===3&&k!==me;
 if(k==='demo'){if(quest&&!await farmSave({[mine4('q')]:4}))return false;farmJot({demo:{...obj(farmNote().demo),['r'+i]:row.at}})}
 else if(!await farmSave({[`water/${k}/r${i}/${me}`]:row.at,...(k!==me?{[mine4('x')]:x+1}:{}),...(quest?{[mine4('q')]:4}:{})}))return false;
 farmPuff(k,i,'#8fd0ff');if(quest)questDone(3);else toast(k==='demo'?'幫示範田澆了水，農會的人說謝謝':k===me?'澆好了，長得更快了':`幫${nick(k)}澆了水，拿到 1 點`);return true}
/* 灑水、翻土的小點點 */
function farmPuff(k,i,c){if(REDUCED)return;const n=k==='demo'?DEMO:FIELDS[fieldOf(k)];if(!n)return;for(let a=0;a<24;a++)fx.push({c:a%3?c:'#eef6ff',x:(n.x+1+(a*.17)%4)*T,y:(n.y+1.3+i+(a%4)*.18)*T,vx:(a%5-2)*9,vy:-26-a%4*7,g:95,life:.5+a%4*.1})}

/* ───────── 花一點時間做的事 ───────── 按一下就開始，站著不動等它做完；走開就停 */
let farmJob=null;
function farmWork(text,sec,done){if(farmJob||farmBusy)return;farmJob={text,sec,left:sec,done,x:S.x,y:S.y}}
/* ───────── 走到田邊 ───────── 由 core/update.js 找最近的東西時問。px、py 是腳下的位置（點） */
function fieldSpot(px,py){const x=px/T,y=py/T,hit=q=>x>q.x+.3&&x<q.x+5.7&&y>q.y+.3&&y<q.y+5.3;if(hit(DEMO))return{k:'demo',n:-1,at:DEMO,row:Math.floor(y-DEMO.y-1)};const n=FIELDS.findIndex(hit);return n<0?null:{k:fieldWho(n),n,at:FIELDS[n],row:Math.floor(y-FIELDS[n].y-1)}}
function farmNear(px,py){if(farmJob)return{farm:1,word:farmJob.text,use(){},x:S.x,y:S.y-20,d:-20};const c=clearNear(px,py)||coopNear(px,py);if(c)return c;const f=fieldSpot(px,py);if(!f)return null;const{k,at,n}=f,i=Math.max(0,f.row),own=k===me,sign={farm:1,word:'看看田',use:()=>fieldPage(n),x:(at.x+.5)*T,y:(at.y+4)*T-4,d:9},on=(word,use,d=-9)=>({farm:1,word,use,x:(at.x+3)*T,y:(at.y+1.3+i)*T,d}); /* 有事可做時先做田裡的事，旁邊站著人也一樣；只是看看的時候讓給人 */
 if(!k||i>=ROWS)return sign;const row=rowOf(k,i);
 if(own&&i>=rowsOpen(me))return i===0?on('拔草',()=>farmWork('拔草中',2.5,async()=>{if(await farmSave({[mine4('q')]:2}))questDone(1)})):on('還沒開墾',()=>toast('這一壟都是草。做完農會的開墾任務就能用'),9);
 if(!row)return own?on('播種',()=>sowPage(i)):sign;const left=rowLeft(k,i,row);
 if(left<=0)return own?on('收成',()=>reap(i)):sign;
 if(canWet(k,i,row))return on(own?'澆水':'幫忙澆水',()=>wet(k,i));
 return on(`還要${leftText(left).replace(' ','').replace('鐘','')}`,()=>toast(`${CROPS[row.c].n}還要 ${leftText(left)}`+(own&&rowWet(k,i,row).length<CROP_WETS?'。請朋友幫忙澆水，會長得更快':'')),9)}

/* ───────── 待開墾的三處 ───────── 每個人自己做自己的，做到哪裡記在這支裝置 */
const CLEARS=[{x:2,y:38,word:'除草',doing:'除草中'},{x:12,y:39,word:'搬石頭',doing:'搬石頭中'},{x:34,y:39,word:'挖水路',doing:'挖水路中'}];
const clearDone=i=>{const q=farmOf(me).q;return q>5||q===5&&!!obj(farmNote().clear)[i]},clearLeft=()=>CLEARS.map((_,i)=>i).filter(i=>!clearDone(i));
function clearNear(px,py){if(farmOf(me).q!==5)return null;const x=px/T,y=py/T,i=CLEARS.findIndex(c=>x>c.x-.4&&x<c.x+6.4&&y>c.y-.4&&y<c.y+4.6);if(i<0||clearDone(i))return null;
 return{farm:1,word:CLEARS[i].word,use:()=>farmWork(CLEARS[i].doing,3,async()=>{const clear={...obj(farmNote().clear),[i]:1};if(Object.keys(clear).length>=CLEARS.length&&!await farmSave({[mine4('q')]:6}))return;farmJot({clear});if(farmOf(me).q>=6)questDone(5);else toast(`做好了，還有 ${clearLeft().length} 處`)}),x:(CLEARS[i].x+3)*T,y:(CLEARS[i].y+1)*T,d:-9}}

/* ───────── 每一格 ───────── */
let farmSince=0,farmLook=0,farmMoved=false;
function farmTick(dt){if(farmJob){const j=farmJob;if(Math.hypot(S.x-j.x,S.y-j.y)>4||S.z||S.b||C||landPlan||open()){farmJob=null;toast('停下來了，再按一次就能繼續')}else if((j.left-=dt)<=0){farmJob=null;j.done()}else if(!REDUCED&&Math.random()<dt*9)fx.push({c:Math.random()<.5?'#8a6a48':'#6fae5a',x:S.x+(Math.random()-.5)*20,y:S.y,vx:(Math.random()-.5)*40,vy:-40,g:130,life:.5})}
 if((farmLook-=dt)>0)return;farmLook=1;if(farmSince===0)farmSince=clock;if(clock-farmSince<5||open()||C||landPlan||S.z||S.b||farmBusy)return;
 /* 太久沒來，田讓給別人了：換一塊空的。作物和進度都在 */
 if(farmOf(me).q>0&&fieldOf(me)<0&&!farmMoved){farmMoved=true;if(fieldFull())return toast('你太久沒來，田先讓給別人了。現在都滿了，有空田會再幫你安排');return void fieldClaim().then(n=>{farmMoved=n<0;if(n>=0)toast('你太久沒來，田讓給別人了。幫你換到新的一塊，作物和進度都還在')})}
 farmHello()}
/* 雲端有變（net.js 呼叫） */
function farmIn(top,k){if(!top||top==='plots'||top==='farms')mapStale=true;if(!me)return;if(k===me||!top)farmMoved=false;if(farmPageOpen())farmRedo()}

/* ───────── 畫面 ───────── */
const soil=(w,h,dry)=>lakeArt(w*T,h*T,r=>{r(0,0,w*T,h*T,'#5f4630');r(1,1,w*T-2,h*T-2,'#8f7048');r(1,1,w*T-2,2,'#a9875a');for(let i=0;i<w*2;i++)r(i*8+(i*5%4),(i*37)%(h*T-4)+1,3,1,'#76593a');
 if(dry)return;for(let j=0;j<h-2;j++){const y=(j+1)*T;r(T,y,(w-2)*T,T,'#4a3322');r(T+1,y+2,(w-2)*T-2,T-4,'#6b4a30');for(let i=0;i<(w-2)*4;i++)r(T+2+i*4,y+3+(i*7)%9,2,1,i%2?'#80593a':'#563a25')}
 for(let i=0;i<w;i++)if(i%2)r(i*T+2,0,7,1,'#f2f7fc')}),fieldArt=soil(6,5),clearArt=soil(6,4,true);
const weedArt=lakeArt(16,14,r=>{for(const[x,h]of[[1,6],[4,10],[7,7],[10,11],[13,6]]){r(x,14-h,2,h,'#3f7d4a');r(x,14-h,1,h-2,'#7fb85f');r(x-1,15-h,1,3,'#7fb85f')}}),rockArt=lakeArt(18,14,r=>{r(2,2,14,12,INK);r(0,5,18,8,INK);r(1,6,16,6,'#8b91a0');r(3,3,12,4,'#aab1c0');r(4,3,5,2,'#d6dbe6');r(3,10,12,2,'#6b7182')});
const fieldSign=lakeArt(18,22,r=>{r(8,12,3,10,INK);r(9,12,1,9,'#a9764a');r(0,1,18,12,INK);r(1,2,16,10,'#e0b67c');r(1,2,16,2,'#f2f7fc');r(3,6,11,1,'#6b452e');r(3,8,8,1,'#6b452e')});
const wetLook=(k,i,row)=>k==='demo'?obj(farmNote().demo)['r'+i]===row.at:rowWet(k,i,row).length>0;
/* 田的泥土，畫在人和東西下面 */
function farmUnder(g,r,cx,cy){const see=(x,y,w,h)=>x*T-cx<VW&&(x+w)*T>cx&&y*T-cy<VH&&(y+h)*T>cy;if(!see(1,30,40,45))return;
 for(const[i,c]of CLEARS.entries())if(see(c.x,c.y,6,4)){const X=c.x*T-cx,Y=c.y*T-cy;drawSnowy(g,clearArt,X,Y);if(i===2&&clearDone(2)){r(X+4,Y+26,88,10,'#3b2a1c');r(X+4,Y+28,88,6,'#4f8ea6');for(let j=0;j<5;j++)r(X+8+j*17+(REDUCED?0:clock*6%9|0),Y+30,6,1,'#a9dcec')}else if(i===2){r(X+4,Y+28,88,5,'#5f4630')}}
 for(const[n,q]of[[-1,DEMO],...FIELDS.entries()])if(see(q.x,q.y,6,5)){const X=q.x*T-cx,Y=q.y*T-cy,k=n<0?'demo':fieldWho(n);drawSnowy(g,fieldArt,X,Y);if(!k)continue;
  for(let i=0;i<ROWS;i++){const row=rowOf(k,i);if(row&&wetLook(k,i,row)){g.globalAlpha=.35;r(X+T,Y+(i+1)*T+1,4*T,T-2,'#1f2c3a');g.globalAlpha=1}}}}
function farmItems(g,r,cx,cy,t){const list=[],put=(img,x,y,base)=>{const X=Math.round(x-cx),Y=Math.round(y-cy);if(X<-img.width||Y<-img.height||X>VW||Y>VH)return;list.push({y:base,d(){drawSnowy(g,img,X,Y)}})};if(cx>43*T||cy>76*T||cy+VH<26*T)return list;
 put(coopArt,COOP.x*T-2,(COOP.y+3)*T-coopArt.height,(COOP.y+3)*T-3);
 for(const[i,c]of CLEARS.entries()){if(clearDone(i)||i===2)continue;for(let a=0;a<8;a++){const x=(c.x+.3+(a*.73)%5)*T,y=(c.y+1+a%4*.9)*T;put(i?rockArt:weedArt,x,y-14,y)}}
 for(const[n,q]of[[-1,DEMO],...FIELDS.entries()]){if(q.x*T-cx>VW||(q.x+6)*T<cx||(q.y-1)*T-cy>VH||(q.y+6)*T<cy)continue;const k=n<0?'demo':fieldWho(n),open=k==='demo'?ROWS:k?rowsOpen(k):0;
  put(fieldSign,q.x*T-1,(q.y+5)*T-22,(q.y+5)*T-4);if(k&&k!=='demo'&&farmOf(k).q>=8){const e=scareArt(roleOf(k),farmOf(k).h);put(e,(q.x+5)*T-10,(q.y+1)*T-e.height+(REDUCED?0:Math.sin(t*1.5+n)>.6?1:0),(q.y+1)*T-4)}else if(k!=='demo')put(postArt,(q.x+5)*T+5,(q.y+1)*T-16,(q.y+1)*T-4);
  for(let i=0;i<3;i++){const y=(q.y+2+i)*T,row=i<ROWS&&k?rowOf(k,i):null,s=row?rowStage(k,i,row):0;for(let a=0;a<4;a++){const x=(q.x+1+a)*T;
    if(row)put(cropPic(row.c,s),x+(REDUCED||s<2?0:Math.round(Math.sin(t*1.7+a+i*2)*.6)),y-23,y-5);else if(i>=open)put(weedArt,x,y-15,y-5)}
   if(row&&s===3&&k===me&&!REDUCED){const u=(t*.8+i*.5)%1;list.push({y:y-4,d(){g.globalAlpha=1-u;const X=(q.x+1+((t*.8+i*.5|0)*3)%4)*T+8-cx|0,Y=y-20-u*8-cy|0;r(X,Y-2,1,5,'#fff6d0');r(X-2,Y,5,1,'#fff6d0');g.globalAlpha=1}})}}}
 return list}
/* 花時間做事時，頭上的進度 */
function farmOver(g,r,cx,cy){if(!farmJob)return;const x=Math.round(S.x-cx),y=Math.round(S.y-cy)-46,f=1-farmJob.left/farmJob.sec;r(x-19,y,38,7,INK);r(x-18,y+1,36,5,'#4a4456');r(x-18,y+1,Math.round(36*f),5,'#8fd06a')}
/* 農會和每塊田的名字，和門牌一起顯示（house/plate.js 的 plateTags） */
function farmPlates(){if(cam.x>46*T||cam.y<22*T||cam.y>82*T)return[];const a=[{id:'coop',x:COOP.x+2.4,y:COOP.y-1.4,s:'魚池鄉農會'},{id:'demo',x:DEMO.x+2.5,y:DEMO.y+.4,s:'農會示範田'}];
 FIELDS.forEach((q,n)=>{const k=fieldWho(n);if(!k)return;const o=farmOf(k);a.push({id:'field'+n,x:q.x+2,y:q.y+.4,s:k===me?'我的田':`${nick(k)}的田`});if(o.q>=8&&o.s)a.push({id:'scare'+n,x:q.x+4.8,y:q.y-1.5,s:o.s})});return a}
