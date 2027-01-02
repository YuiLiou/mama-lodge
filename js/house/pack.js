'use strict';
/* ───────── 拆整棟房子和背包 ─────────
   「蓋房子」裡選「拆房子」，點房子的任何一格就選到整棟：自己蓋的、上下左右相連的牆、門、窗、地板、圍籬（小路不算）。
   選好可以「收進背包」（不退錢，之後免費再蓋）或「拆掉」（退一半）。背包在雲端，換手機也在：
     W.bags[帳號][b0–b9] = {o,n,w,h,c,s,at}
       o 原本在哪一格（規則會檢查這一格真的在同一次寫入裡拆掉，房子才不會變成兩棟）
       n 自己取的名字（可以沒有）、w h 幾格寬幾格深、s 門牌 {d第幾格: 字}（可以沒有）
       c 每一格一個字，由左到右、由上到下：BAG_CODE 的第幾個字就是房子的代號，_ 是空的。上線後不能改
       f 和 c 一樣長，上面有東西的格子底下鋪的地板（0–9），_ 是沒有（整棟都沒有就不寫）
   收、拆、從背包蓋出來，都和錢包在同一次寫入，不是全部成功就是全部沒改 */
const BAG_MOST=10,PACK_MOST=120,PACK_SIDE=40,PACK_BOX=600; /* 最多幾棟、一棟幾格、最長幾格、連空格一起算最多幾格 */
const BAG_CODE='0123456789abcdefghijklmnopqrstuvwxyzABCD';
const PACK_KINDS=['wall','door','floor','window','fence'];

/* ───────── 背包裡的一棟 ───────── cells 是 [橫, 直, 代號, 門牌, 底下的地板]，橫直從左上角算起 */
function bagWrap(cells){const x0=Math.min(...cells.map(c=>c[0])),y0=Math.min(...cells.map(c=>c[1])),w=Math.max(...cells.map(c=>c[0]))-x0+1,h=Math.max(...cells.map(c=>c[1]))-y0+1,a=Array(w*h).fill('_'),b=[...a],s={};
 for(const[x,y,t,text,low=-1]of cells){const i=(y-y0)*w+x-x0;a[i]=BAG_CODE[t];if(low>=0)b[i]=String(low);if(text)s['d'+i]=text}return{w,h,c:a.join(''),...(b.some(q=>q!=='_')?{f:b.join('')}:{}),...(Object.keys(s).length?{s}:{})}}
/* 讀出來；壞掉的回傳 null，不認得的格子跳過 */
function bagOpen(o){if(!o||typeof o!=='object'||!(Number.isInteger(o.w)&&o.w>0&&Number.isInteger(o.h)&&o.h>0)||typeof o.c!=='string'||o.c.length!==o.w*o.h||o.c.length>PACK_BOX)return null;
 const s=obj(o.s),under=typeof o.f==='string'&&o.f.length===o.c.length?o.f:'',cells=[];[...o.c].forEach((q,i)=>{const t=BAG_CODE.indexOf(q);if(LAND_OF[t])cells.push([i%o.w,i/o.w|0,t,plateText({t,s:s['d'+i]}),LAND_OF[t]!=='floor'&&/\d/.test(under[i])?+under[i]:-1])});
 return cells.length?{w:o.w,h:o.h,c:o.c,f:under,cells,n:(typeof o.n==='string'?plateCut(o.n):'')||(cells.find(c=>c[3])||[])[3]||bagSize(o)}:null}
const bagSize=o=>`${o.w}×${o.h} 的房子`,bagMine=()=>obj(W.bags[me]),bagIds=()=>Object.keys(bagMine()).filter(id=>/^b\d$/.test(id)&&bagOpen(bagMine()[id])).sort();
const bagFree=()=>Array.from({length:BAG_MOST},(_,i)=>'b'+i).find(id=>!bagMine()[id])||''; /* 空的位置，沒有就是滿了 */
/* 拿在手上，給 landStart 用 */
function bagHold(id){const b=bagOpen(bagMine()[id]);if(!b)toast('這棟房子已經不在背包裡了');return b&&{bag:id,...b}}
/* 手上這棟還在不在背包裡（可能在別的地方蓋掉了） */
const bagThere=h=>{const b=bagOpen(bagMine()[h.bag]);return!!b&&b.c===h.c&&b.f===h.f};
/* 雲端的背包變了，由 core/net.js 呼叫 */
function bagSync(k){if(k!==undefined&&k!==me)return;if(landPlan)landPlan.next=0;if($('bagBox').open)bagPage();if($('shop').open&&tab==='land'){const e=$('shelf'),y=e.scrollTop;stock();e.scrollTop=y}}

/* ───────── 選單 ───────── go 會關掉選單再開始，見 land.js 的 landShelf */
const packStart=(go,tool)=>()=>landMine()?go(tool):toast('你還沒有蓋房子');
const packMenu=go=>[el('div',{className:'packMenu'},...[['pack','拆房子','整棟收進背包，或拆掉拿錢'],['paint','換顏色','整棟換牆和地板，收一半的錢'],['sign','門牌','在門旁邊寫上名字']].map(([k,n,t])=>el('button',{type:'button',className:'alt',onclick:packStart(go,k)},el('b',{textContent:n}),el('small',{textContent:t}))))];
function bagShelf(go){const ids=bagIds();if(!ids.length)return[];
 return[el('h3',{textContent:`背包，${ids.length}／${BAG_MOST} 棟`}),el('p',{className:'hint',textContent:'點一棟，選地方蓋出來，不用錢。'}),el('div',{className:'goods bags'},...ids.map(id=>{const b=bagOpen(bagMine()[id]);return tile(landShot(b.cells,b.w,b.h),b.n,`${b.cells.length} 格`,()=>go('bag',id))}))]}

/* ───────── 選整棟 ───────── landPlan.pack：id 點到的那一格，其他由 packReview 算 */
const packCell=id=>landRead(id)>=0&&W.land[id].by===me&&(PACK_KINDS.includes(LAND_OF[W.land[id].t])||landParts(W.land[id]).low>=0); /* 小路底下有地板就算房子 */
function packHouse(id){const all=new Set([id]);for(const q of all){const{x,y}=W.land[q];for(const[a,b]of Object.values(STEP)){const n=landId(x+a,y+b);if(packCell(n))all.add(n)}}return[...all]}
const packing=()=>!!landPlan&&landPlan.tool==='pack'&&!!landPlan.pack;
/* 牆畫得比一格高，點到牆的上半部也算。再點一次就取消 */
function packTap(x,y){const p=landPlan,id=[landId(x,y),landId(x,y+1)].find(packCell),o=W.land[landId(x,y)];
 if(!id)return landHint(!o?'要點自己蓋的房子':o.by!==me?`這是${landWho(o.by)}蓋的`:'小路不算房子，用「拆除」一格一格拆');
 p.pack=packing()&&p.pack.ids.includes(id)?null:{id};p.hint='';landRefresh()}
/* 由 landReview 呼叫：幾格、退多少錢、能不能收。why 是收和拆都不行的原因，no 是只有不能收的原因 */
function packReview(s){const p=landPlan,q=p.pack;if(!q)return;if(p.tool!=='pack'||!packCell(q.id)){p.pack=null;return}
 const ids=q.ids=packHouse(q.id),all=ids.map(id=>W.land[id]);q.held=new Set();q.why=q.no='';q.back=all.reduce((n,o)=>n+landRefund(o),0);delete q.f;Object.assign(q,bagWrap(all.map(o=>[o.x,o.y,o.t,plateText(o),LAND_OF[o.t]==='floor'?-1:landParts(o).low])));
 for(const o of all){const why=landHeld(o.x,o.y,s);if(why){q.held.add(landId(o.x,o.y));q.why||=why}}
 q.why||=landSealed(new Map(),new Set(ids),q.held);
 if(ids.length>PACK_MOST)q.no=`有 ${ids.length} 格，一棟最多收 ${PACK_MOST} 格`;else if(q.w>PACK_SIDE||q.h>PACK_SIDE||q.c.length>PACK_BOX)q.no='太長了，收不進背包';else if(!bagFree())q.no=`背包滿了，最多 ${BAG_MOST} 棟`;
 q.key=ids.map(id=>id+'.'+W.land[id].t+'.'+landParts(W.land[id]).low).join()}
/* 上面那一條列的字，由 landRefresh 呼叫 */
function packWords(tap){const p=landPlan,q=p.pack;return q?{sum:`${q.w}×${q.h}，共 ${q.ids.length} 格`,why:q.why||q.no,help:`拆掉拿回 ${q.back} 枚`}:p.n?null:{sum:'',why:clock<p.till?p.hint:'',help:`${tap}自己的房子，整棟會一起選起來`}}
function packButtons(w){const q=landPlan.pack,a=$('landPack'),b=$('landOk');a.hidden=!w;b.className=w?'alt danger':'go';if(!w)return;a.textContent=landBusy?'存檔中':'收進背包';a.disabled=landBusy||!q||!!(q.why||q.no);b.textContent='拆掉';b.disabled=landBusy||!q||!!q.why;$('landNo').textContent='離開'}
/* 選到的格子變成藍色，外圍描一圈；放著家具、不能收的那幾格是紅色 */
function packOver(r,cx,cy){const q=landPlan.pack,all=new Set(q.ids);for(const id of q.ids){const{x,y}=obj(W.land[id]);if(x===undefined)continue;const X=x*T-cx,Y=y*T-cy,c='#d8f0ff';if(X<-T||Y<-T||X>VW||Y>VH)continue;
  const top=!all.has(landId(x,y-1)),up=top&&landTall(landAt(x,y))?11:0; /* 牆比一格高，最上面那一排要多塗一點 */
  r(X,Y-up,T,T+up,q.held.has(id)?'rgba(224,85,95,.65)':'rgba(86,176,255,.5)');if(top)r(X,Y-up,T,2,c);if(!all.has(landId(x,y+1)))r(X,Y+T-2,T,2,c);if(!all.has(landId(x-1,y)))r(X,Y-up,2,T+up,c);if(!all.has(landId(x+1,y)))r(X+T-2,Y-up,2,T+up,c)}}

/* ───────── 收進背包、拆掉 ───────── keep 是收進背包 */
function packAsk(keep){if(!packing()||landBusy)return;landRefresh();const q=landPlan.pack;if(!q||q.why||keep&&q.no)return;const{key}=q;
 if(keep)return nameAsk({title:'收進背包',text:'不退錢，之後可以免費蓋在別的地方。門牌會一起帶著。',label:'取個名字（可以不寫）',hold:q.s?Object.values(q.s)[0]:bagSize(q),acts:[['收進背包',v=>packAway(true,key,v),'go']]});
 nameAsk({title:'拆掉整棟？',text:`${q.ids.length} 格都會不見，拿回 ${q.back} 枚。想留著房子，就改選「收進背包」。`,acts:[[`拆掉，拿回 ${q.back} 枚`,()=>packAway(false,key),'alt danger']]})}
async function packAway(keep,key,name){const p=landPlan;if(!p||landBusy)return;landReview();const q=p.pack;if(!q||q.key!==key||q.why||keep&&q.no){landRefresh();return toast('房子剛剛有變動，請再看一次')}
 const land=W.land,ids=q.ids,was={},map={},slot=keep&&bagFree(),bag=keep&&{o:ids[0],...(name?{n:name}:{}),w:q.w,h:q.h,c:q.c,...(q.f?{f:q.f}:{}),...(q.s?{s:q.s}:{}),at:srv()};
 for(const id of ids){was[id]=land[id];delete land[id];map['land/'+id]=null}
 if(keep){(W.bags[me]=bagMine())[slot]=bag;map[`bags/${me}/${slot}`]={...bag,at:NOW}}
 landBusy=true;p.pack=null;landSync(...ids);landRefresh();
 const ok=await packPay(keep?0:-q.back,map,async()=>await read('world/land/'+ids[0])===null);landBusy=false;
 if(ok)toast(keep?'收進背包了，按「蓋房子」拿出來':`拆好了，拿回 ${q.back} 枚`);
 else{ /* 途中重新連上的話，W 已經換成雲端的樣子，就以那一份為準 */
  if(W.land===land){for(const id of ids)land[id]??=was[id];landSync(...ids)}if(keep&&bagMine()[slot]===bag)delete W.bags[me][slot];if(landPlan===p&&p.tool==='pack')p.pack={id:q.id};toast('沒有成功，房子還在原地，請再試一次')}
 if(landPlan)landRefresh()}
/* 和 pay 一樣，但是失敗時先問雲端 done()：斷線的那一刻可能其實已經寫進去了，這時候還原會變成兩棟 */
const PACK_WAIT=5000;
async function packPay(cost,map,done){if(await pay(cost,map))return true;
 const late=new Promise(ok=>setTimeout(()=>ok(false),PACK_WAIT));if(!await Promise.race([done().catch(()=>false),late]))return false;
 money-=cost;cash();save();return true}
/* 從背包蓋出來之後失敗：背包裡沒有了，就看地上有沒有。兩邊都沒有代表畫面是舊的，重新整理整間民宿的資料 */
const bagDone=(slot,id,old)=>async()=>{if(await read(`world/bags/${me}/${slot}`))return false;const o=await read('world/land/'+id);if(o&&o.by===me&&o.at!==old)return true;listen();return false};
