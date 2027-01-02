'use strict';
/* ───────── 農會的小工作 ───────── 交完第一批米（CHORE_FROM）就能找農會的人接，等作物的時候有事做，一次一件。每做完一件都有 CHORE_PAY 點，不限一天幾件（專案主人決定的）。
   正在做的那一件記在這支裝置（farmNote 的 chore）：{kind 哪一種, n 做了幾份, all 要幾份, done 拔掉哪幾把, hold 手上抱著米袋, to 送到哪一攤, ready 做完了但點數還沒存到, hide 按掉了左上角的目標}。
   舊存檔的 farms 裡可能有 b/chore（以前每天只有 3 件有點數時記件數用的），現在不看了，但作物的 gives 還是不要取名叫 chore */
const CHORE_PAY=2,CHORE_FROM=5;
/* t 左上角的目標、say 農會的人怎麼說、all 要做幾份 */
const CHORES={
 weed:{t:'幫農會除草',all:4,say:()=>'農會西南邊的空地又長草了，幫我拔 4 把。'},
 carry:{t:'幫農會搬米袋',all:2,say:()=>'小貨車載了 2 袋米來，放在車子旁邊，幫我抱回農會門口。'},
 water:{t:'幫鄰居澆水',all:2,say:o=>`有幾塊田看起來乾乾的，幫忙澆 ${o.all} 次水吧。示範田也算。`},
 send:{t:'送東西到湖邊',all:1,say:o=>`${CHORE_GIFT[o.to]}，麻煩送去給${PLACES[choreStall(o).place].n}的${LAKE_FOLK[o.to].n}。坐船吹吹風，不急。`},
 birds:{t:'幫農會趕麻雀',all:3,lv:3,say:()=>'示範田停了 3 群麻雀，正在偷吃。你走過去，牠們就會飛走。'} /* lv 是農夫第幾級才會輪到 */
};
const CHORE_GIFT={eggs:'這籃是早上撿的雞蛋',giftlake:'這疊是包禮物的紙',snacks:'這袋是剛碾好的小米',mushroom:'這把是田裡拔的青蔥',tea:'這包是今天曬好的茶葉',giftstreet:'這捲是糊燈籠的紙',cafe:'這箱是牧場送來的鮮奶'};
const CHORE_THANKS={eggs:'你看這蛋多圓，阿嬤等一下就拿去滷。',giftlake:'紙剛好用完，你來得真巧。',snacks:'小米一到，麻糬就有得做了。',mushroom:'有蔥才香，謝謝你跑這一趟。',tea:'先放著，我泡一杯給你暖暖手。',giftstreet:'這下今晚又能多掛一盞燈籠了。',cafe:'鮮奶來了，窗邊那位客人等好久了。'};
const choreStall=o=>STALLS.find(s=>s.id===o.to);

/* ── 現在這一件 ── 這支裝置記的東西可能壞掉，認不得就當作沒有 */
function choreNow(){const o=obj(farmNote().chore);return farmOf(me).q>=CHORE_FROM&&typeof o.kind==='string'&&Object.hasOwn(CHORES,o.kind)&&o.n>=0&&o.all>0&&(o.kind!=='send'||typeof o.to==='string'&&Object.hasOwn(CHORE_GIFT,o.to))?o:null}
const choreJot=v=>farmJot({chore:v&&{...choreNow(),...v}});

/* 別人的田和示範田裡，現在澆得到水的那幾區；每秒重看一次 */
let choreWetAt=-9,choreWets=[];
function choreDry(){if(clock<choreWetAt||clock-choreWetAt>1){choreWetAt=clock;choreWets=[[DEMO,'demo'],...FIELDS.map((q,n)=>[q,fieldWho(n)])].flatMap(([q,k])=>k&&k!==me?[0,1,2].filter(i=>canWet(k,i)).map(i=>({x:(q.x+1+i*2)*T,y:(q.y+2.5)*T})):[])}return choreWets}

/* ── 接工作 ── 照順序輪，不會連續兩次一樣；沒有田要澆的時候跳過澆水，那塊空地還沒開墾完就跳過除草，等級還不到的也跳過 */
function choreTake(){const was=choreNow(),last=was?was.kind:farmNote().choreLast,no=farmNote().choreNo|0;choreWetAt=-9;const dry=choreDry().length,list=Object.keys(CHORES),i=list.indexOf(last),from=i<0?farmDay():i+1,kind=list.map((_,n)=>list[(from+n)%list.length]).find(k=>!(CHORES[k].lv>farmerLv(me))&&(k==='water'?dry:k!=='weed'||farmOf(me).q>5));
 const o={kind,n:0,all:kind==='water'?Math.min(CHORES.water.all,dry):CHORES[kind].all,...(kind==='send'?{to:STALLS[(farmDay()*3+no)%STALLS.length].id}:{})};farmJot({chore:o,choreNo:no+1});errandLater();
 coopTell(CHORES[kind].say(o)+`做完有 ${CHORE_PAY} 點。`)}
/* 做好一份；最後一份做完就領點數 */
async function choreStep(kind,v={}){const o=choreNow();if(!o||o.kind!==kind||o.ready)return false;choreWetAt=-9;choreJot({...v,n:o.n+1});if(o.n+1>=o.all)return chorePay();return true}
async function chorePay(){const o=choreNow();if(!o||o.n<o.all)return false;
 if(!await farmSave({[mine4('x')]:farmOf(me).x+CHORE_PAY},false)){choreJot({ready:1});toast('工作做好了，但點數沒有存到，回農會再領一次');return false}
 farmJot({chore:null,choreLast:o.kind});tourParty(CHORES[o.kind].t,'');tourCheer.chore=1;toast(`做好了，拿到 ${CHORE_PAY} 點！農會還有別的工作`);return true}
/* 農會的人：現在這件做到哪裡，和選單要多哪一個選項 */
function choreTalk(){const o=choreNow();return!o?`農會還有小工作可以做，做完一件有 ${CHORE_PAY} 點。`:o.ready?'剛剛那件工作做得很好，點數還沒給你。':`你手上的工作是${CHORES[o.kind].t}，${choreHow(o)}。`}
/* 農會的選項，last 是排在最後面的：換工作會丟掉做到一半的，不能放在一開始停的第一個 */
const choreActs=last=>{const o=choreNow();return last?o&&!o.ready?[['換一件工作',choreTake]]:[]:!o?[['接小工作',choreTake]]:o.ready?[['領點數',chorePay]]:[]};

/* ── 要去哪裡、怎麼做 ── 左上角的目標和小地圖用 */
const CHORE_WEEDS=[[.9,1.2],[3.1,1.6],[4.9,1.1],[2.2,3.2]],choreWeed=a=>({x:(CLEARS[0].x+CHORE_WEEDS[a][0])*T,y:(CLEARS[0].y+CHORE_WEEDS[a][1])*T});
const choreWeeds=o=>CHORE_WEEDS.map((_,a)=>a).filter(a=>!obj(o.done)[a]);
/* 示範田的三群麻雀：走到旁邊就飛走，不用按。飛走的那一段只有自己看得到 */
const CHORE_FLOCKS=[[.9,1.7],[3.1,4.1],[5.2,1.9]],choreFlock=a=>({a,x:(DEMO.x+CHORE_FLOCKS[a][0])*T,y:(DEMO.y+CHORE_FLOCKS[a][1])*T});
const choreFlocks=o=>CHORE_FLOCKS.map((_,a)=>a).filter(a=>!obj(o.done)[a]);
let choreFled=[];
function choreBirds(){choreFled=choreFled.filter(q=>clock-q.at<1.4);const o=choreNow();if(!o||o.kind!=='birds'||o.ready||farmBusy||S.z||S.b||C||landPlan||open())return;const q=nearSpot(choreFlocks(o).map(choreFlock));if(!q||q.d>1.3*T)return;
 const left=choreFlocks(o).length-1;choreFled.push({...q,at:clock,way:S.x<q.x?1:-1});choreStep('birds',{done:{...obj(o.done),[q.a]:1}});if(left)toast(`飛走了，還有 ${left} 群`)}
const CHORE_BAGS=[[30.2,33.7],[31.2,34.3]],choreBag=i=>({x:CHORE_BAGS[i][0]*T,y:CHORE_BAGS[i][1]*T});
const nearSpot=a=>a.map(q=>({...q,d:Math.hypot(q.x-S.x,q.y-S.y)})).sort((p,q)=>p.d-q.d)[0];
function choreSpot(o){if(o.ready)return coopDoor();if(o.kind==='weed')return nearSpot(choreWeeds(o).map(choreWeed))||coopDoor();if(o.kind==='birds')return nearSpot(choreFlocks(o).map(choreFlock))||coopDoor();if(o.kind==='carry')return o.hold?coopDoor():choreBag(Math.min(o.n,1));
 if(o.kind==='water')return nearSpot(choreDry())||coopDoor();const s=choreStall(o);return shoreFrom()||S.b?{x:s.at[0]*T,y:s.at[1]*T}:pierMid()}
function choreHow(o){if(o.ready)return'回農會領點數';if(o.kind==='weed')return`還有 ${choreWeeds(o).length} 把，在農會西南邊`;if(o.kind==='birds')return`還有 ${choreFlocks(o).length} 群，走過去就飛走`;if(o.kind==='carry')return o.hold?'抱到農會門口放下':`還有 ${o.all-o.n} 袋，在小貨車旁邊`;
 if(o.kind==='water')return choreDry().length?`還要澆 ${o.all-o.n} 次，示範田也算`:'現在沒有田要澆，回農會換一件';return`${shoreFrom()||S.b?'':'坐船去'}${PLACES[choreStall(o).place].n}找${LAKE_FOLK[o.to].n}`}
function choreGoal(){const o=choreNow();return o&&!o.hide?{id:'chore',t:CHORES[o.kind].t,chore:o,spot:()=>choreSpot(o),how:()=>farmJob?jobHow():choreHow(o)}:null}

/* ── 走過去做 ── field.js 的 farmNear 會問 */
function choreNear(px,py){const o=choreNow();if(!o||o.ready)return null;
 if(o.kind==='weed'){const q=choreWeeds(o).map(a=>({a,...choreWeed(a)})).map(q=>({...q,d:Math.hypot(q.x-px,q.y-py)})).sort((a,b)=>a.d-b.d)[0];if(!q||q.d>1.5*T)return null;return{farm:1,word:'除草',use:()=>farmWork('除草',PART_SEC,()=>choreStep('weed',{done:{...obj(o.done),[q.a]:1}}),'chore'+q.a),x:q.x,y:q.y-14,d:-40}}
 if(o.kind!=='carry')return null;
 if(o.hold)return coopNear(px,py)?{farm:1,word:'放下米袋',use:()=>choreStep('carry',{hold:0}),x:(COOP.x+3)*T,y:(COOP.y+1.6)*T,d:-40}:null;
 const q=choreBag(Math.min(o.n,1));return Math.hypot(q.x-px,q.y-py)<1.4*T?{farm:1,word:'搬米袋',use:()=>farmWork('搬米袋',PART_SEC,()=>{if(choreNow())choreJot({hold:1});toast('抱好了，拿到農會門口')},'chorebag'),x:q.x,y:q.y-16,d:-40}:null}
/* 攤子老闆等的就是這個（lake/stalls.js 的 stallNear、stallGreet 會問） */
const choreFor=id=>{const o=choreNow();return!!o&&!o.ready&&o.kind==='send'&&o.to===id};
async function choreGive(id){if(!choreFor(id))return false;const ok=await choreStep('send');lakeSay(id,CHORE_THANKS[id]);return ok}

/* ── 畫面 ── */
const bagArt=lakeArt(16,15,r=>{r(1,3,14,12,INK);r(4,0,8,4,INK);r(5,1,6,3,'#efe3c2');r(2,4,12,10,'#efe3c2');r(2,4,12,2,'#fff8e4');r(5,3,6,1,'#a9764a');r(5,8,6,3,'#4b8a66')});
const birdArt=f=>lakeArt(16,14,r=>{r(3,2,10,11,INK);r(2,4,12,8,INK);r(4,3,8,9,'#fff6e4');r(3,5,10,6,'#fff6e4');r(4,3,8,3,'#a8582f');r(3,5,2,1,'#a8582f');r(9,6,2,2,INK);r(6,6,2,2,'#3b2a1c');r(12,6,3,3,INK);r(12,7,2,1,'#f0b93e');
 if(f){r(0,0,7,6,INK);r(1,1,5,4,'#a8582f');r(2,2,3,1,'#e0a06a')}else{r(0,6,7,5,INK);r(1,7,5,3,'#a8582f');r(2,8,3,1,'#e0a06a');r(5,13,1,1,INK);r(9,13,1,1,INK)}}),birdPics=[birdArt(0),birdArt(1)];
const BIRD_AT=[[-15,0],[0,-8],[14,3]];
function choreItems(put){if(!REDUCED)for(const q of choreFled){const u=clock-q.at;BIRD_AT.forEach(([x,y],i)=>put(birdPics[(clock*12+i|0)%2],q.x+x-8+q.way*u*(60+i*16),q.y+y-14-u*(70+i*12),q.y+200))}
 const o=choreNow();if(!o||o.ready)return;
 if(o.kind==='weed')for(const a of choreWeeds(o)){const q=choreWeed(a),n=farmJob&&farmJob.field==='chore'+a?farmJob.n:0;put(weedArt,q.x-8+(n&&!REDUCED?n%2?1:-1:0),q.y-14-(n>>1),q.y)}
 /* 低頭吃的時候一跳一跳 */
 if(o.kind==='birds')for(const a of choreFlocks(o)){const q=choreFlock(a);BIRD_AT.forEach(([x,y],i)=>put(birdPics[0],q.x+x-8,q.y+y-14-(!REDUCED&&(clock*2.2+a*.7+i*1.3)%3<.35?2:0),q.y+y+22))} /* 畫在前面那一排作物上面，才看得到 */
 if(o.kind==='carry')for(let i=o.n+(o.hold?1:0);i<o.all;i++){const q=choreBag(i);put(bagArt,q.x-8,q.y-15-(i===o.n&&farmJob&&farmJob.field==='chorebag'?farmJob.n:0),q.y)}}
/* 抱著的米袋，畫在胸前；頭上會被名字蓋住 */
function choreOver(g,cx,cy){const o=choreNow();if(o&&o.kind==='carry'&&o.hold&&!S.z&&!S.b)g.drawImage(bagArt,Math.round(S.x-cx)-8,Math.round(S.y-cy)-14)}
