'use strict';
/* ───────── 線上派對 ─────────
   有帶食物回民宿的人可以辦派對：選幾樣端上桌（端上去的會吃光），在公共頻道發一則訊息，之後 5 分鐘客廳就是派對。說明見 docs/party.md。
   ・沒有新的雲端欄位。派對就是那則頻道訊息，代號是 cparty＋時間 8 個字＋亂碼 2 個字＋每份食物 1 個字（PARTY_CODE），最多 24 個字
   ・發訊息和刪掉食物家具是同一次寫入，不會只成功一半
   ・什麼時候開始、剩多久、誰的派對，都由訊息的伺服器時間算出來，每支手機一樣，進行中不用再傳任何東西
   ・派對進行中再發的派對訊息就是加菜，算進同一場；兩個人同時開始也會變成同一場
   ・吃了幾次、看過哪場的橫幅，只留在這支裝置 */
const PARTY={long:3e5,rest:6e5,most:8,bites:3}; /* 一場多久、同一個人辦完多久才能再辦（毫秒）、一次最多端幾份、每個人每場可以拿幾次 */
/* 每種食物一個字，會寫進雲端，上線後不能改，新的食物用還沒用過的字（t 到 z、0 到 9） */
const PARTY_CODE={egg:'a',tofu:'b',douhua:'c',shroom:'d',kingshroom:'e',soup:'f',blacktea:'g',milktea:'h',teacake:'i',latte:'j',cocoa:'k',cinnamon:'l',cheesecake:'m',quiche:'n',mochi:'o',fishsoup:'p',eelstick:'q',teaice:'r',guabao:'s',riceball:'t',stirgreens:'u',bakedyam:'v',milletsoup:'w',teajelly:'x'};
const partyFoodOf=c=>Object.keys(PARTY_CODE).find(t=>PARTY_CODE[t]===c&&Object.hasOwn(FOODS,t));
const partyId=ts=>'cparty'+Math.floor(Date.now()).toString(36).padStart(8,'0').slice(-8)+Math.random().toString(36).slice(2,4).padEnd(2,'0')+ts.map(t=>PARTY_CODE[t]).join('');
/* 是派對訊息就回傳端了哪些食物，不是就回傳 null。不認得的食物跳過 */
const partyOf=id=>{const m=/^cparty[0-9a-z]{10}([0-9a-z]{1,8})$/.exec(id);return m&&[...m[1]].map(partyFoodOf).filter(Boolean)};

/* ───────── 有哪幾場 ───────── 照伺服器時間排，第一則起 5 分鐘內的都算同一場。頻道有變時由 chat.js 的 log 呼叫 */
let partyBook=[];
function partySync(){const book=[];
 for(const[id,o]of Object.entries(W.chat).filter(([id,o])=>o&&isWho(o.k)&&Number.isFinite(o.at)&&partyOf(id)).sort((a,b)=>a[1].at-b[1].at||(a[0]<b[0]?-1:1))){
  let p=book.at(-1);if(!p||o.at>=p.end)book.push(p={k:o.k,at:o.at,end:o.at+PARTY.long,ids:[],food:[],by:new Set()});
  p.ids.push(id);p.by.add(o.k);for(const t of partyOf(id))p.food.push({t,k:o.k})}
 partyBook=book}
/* 正在進行的那一場，沒有就是 null。還沒跟伺服器對過時就先不說，手機的時鐘可能不準 */
function partyNow(){const p=partyBook.at(-1);return p&&clockAt&&playing&&srv()<p.end?p:null}
const partyLeft=p=>clamp(p.end-srv(),0,PARTY.long),partyClock=p=>{const s=Math.ceil(partyLeft(p)/1000);return`${s/60|0}:${String(s%60).padStart(2,'0')}`};
const PARTY_ROOM=1,partyIn=(x,y)=>look[at(x/T|0,y/T|0)]===PARTY_ROOM; /* 客廳 */
const partyHere=()=>!!partyNow()&&!S.b&&partyIn(S.x,S.y);
const partyFolk=()=>crew().filter(k=>here(k)&&!P[k].z&&!boatSeat(k)&&partyIn(P[k].x,P[k].y)).sort();
/* 食物的名字，同樣的只寫一次，太多樣就寫「等幾樣」 */
const partyNames=ts=>{const a=[...new Set(ts)].map(t=>FOODS[t].n);return a.length>3?`${a.slice(0,3).join('、')}等 ${a.length} 樣`:a.join('、')};

/* ───────── 開始和加菜 ───────── */
const partyFood=()=>FURN.filter(f=>myDish(f)&&Object.hasOwn(PARTY_CODE,f.t)&&!mover(f.id));
/* 現在為什麼不能端菜，空白就是可以 */
function partyNo(){if(!online)return'連線中斷，連上之後再辦派對';if(!clockAt)return'還在對時，等一下再試';
 if(S.b||placeAt(S.x,S.y)!=='lodge')return'先回民宿再辦派對';
 const p=partyNow();if(p&&p.by.has(me))return'這場派對你已經端過菜了';
 const mine=partyBook.filter(q=>q.k===me).at(-1),wait=mine&&!p?mine.end+PARTY.rest-srv():0;if(wait>0)return`你剛辦完派對，再等 ${Math.ceil(wait/6e4)} 分鐘才能再辦`;
 return partyFood().length?'':'先去對岸買點吃的帶回來'}
let partyBusy=false;
async function partyServe(ids){if(!playing||S.z||C||partyBusy||stallBusy)return false;const no=partyNo();if(no){partySay(no);return false}
 const all=partyFood().filter(f=>ids.includes(f.id)).slice(0,PARTY.most);if(!all.length){partySay('先選要端上桌的食物');return false}
 const join=!!partyNow(),ts=all.map(f=>f.t),id=partyId(ts),old={},map={['chat/'+id]:{k:me,text:join?`派對加菜！端來${partyNames(ts)}，快來客廳～`:`在客廳辦派對！有${partyNames(ts)}，快回民宿～`,at:NOW}};
 /* 食物先從畫面上拿走，免得送出途中又被吃掉或搬走；沒送成功就原封不動放回去 */
 partyBusy=true;for(const f of all){old[f.id]=W.made[f.id];map['made/'+f.id]=null;delete W.made[f.id]}layout();
 let ok=true;try{await queue(()=>commit(map))}catch{ok=Object.hasOwn(W.chat,id)} /* 回應斷掉但其實有送到：訊息已經從雲端回來了 */
 partyBusy=false;
 if(!ok){for(const i in old)if(!Object.hasOwn(W.made,i))W.made[i]=old[i];layout();partySay('派對沒有開成，食物都還在，請再試一次');return false}
 if(!Object.hasOwn(W.chat,id)){W.chat[id]={...map['chat/'+id],at:srv()};heard(id)}
 if(!playing)return true;if($('party').open)$('party').close();
 if(join)toast('端上桌了，大家都收到廣播');return true} /* 新開的派對有橫幅，不用再提示 */

/* ───────── 過去參加 ───────── */
const partyStay=()=>S.z?'你倒下了，醒來再過去':S.b?'先靠岸，下船之後再過去':C?'先放下手上的東西':landPlan?'先把蓋房子的工具收起來':clock-hurtAt<CALM?`剛被史萊姆打到，先喘口氣，再等 ${Math.ceil(CALM-(clock-hurtAt))} 秒`:'';
/* 客廳裡空的一格：先找不擋路的，都有人就只要站得下。從離食物最近的十格裡隨便挑一格，一過去就看得到餐桌 */
function partySpot(){const free=[];for(let i=0;i<look.length;i++)if(look[i]===PARTY_ROOM&&!solid[i]&&canReach(i%MW,i/MW|0)&&crew().every(k=>k===me||wanderAway(i,P[k])>=14))free.push(i);
 const good=free.filter(wanderStand),q=partyTable(),far=i=>Math.hypot((i%MW+.5)*T-q.x-16,(i/MW|0)*T-q.y-16),a=(good.length?good:free).sort((a,b)=>far(a)-far(b)).slice(0,10);return a.length?a[Math.random()*a.length|0]:-1}
function partyGo(){if(!playing||!partyNow())return false;const no=partyStay();if(no){partySay(no);return false}if(partyHere())return false;
 const i=partySpot();if(i<0){partySay('客廳站滿了，等一下再過去');return false}
 if($('party').open)$('party').close();endSpells(me);soon.length=0;held=false;near=null;S.x=(i%MW+.5)*T;S.y=(i/MW|0)*T+11;S.tx=S.ty=undefined;S.dir=0;S.walk=0;cam.x=S.x;cam.y=S.y;ui();beat(true);toast('到客廳了，桌上的都可以拿來吃');return true}

/* ───────── 吃東西 ───────── 記下每次吃的時間，落在這一場裡的才算；兩場併成一場、重新整理都不會算錯 */
const partyAte=p=>(obj(store.get().party)[me]||[]).filter(t=>t>=p.at-5e3&&t<p.end).length;
function partyEat(t){const p=partyNow();if(!p||S.z||C)return false;if(!partyHere()){partySay('先到客廳才吃得到');return false}
 const n=partyAte(p);if(n>=PARTY.bites){partySay('這場你已經吃了 '+PARTY.bites+' 份，留一點給別人');return false}
 if(clock-ateAt<3){partySay('嘴巴還是滿的，先吞下去');return false}
 const all=[...new Set(p.food.map(q=>q.t))],id=all.includes(t)?t:all[Math.random()*all.length|0];if(!id)return false;
 store.set({party:{...obj(store.get().party),[me]:[...(obj(store.get().party)[me]||[]).filter(t=>t>srv()-36e5),Math.round(srv())]}});
 if($('party').open)$('party').close();const left=PARTY.bites-n-1;eatFood(id,2+Math.random()*PARTY_TALK.eat[roleOf(me)].length|0);
 toast(`拿了一份${FOODS[id].n}，`+(left?`還可以拿 ${left} 次`:'這場的份都吃完了'));return true}

/* ───────── 視窗 ───────── 兩頁：''看派對、'serve' 選要端什麼 */
MENUS.push('party');
let partyPageNow='',partyPick=new Set(),partyKey='';
const partySay=m=>{if($('party').open)$('partyNote').textContent=m;else toast(m)};
const partyPic=t=>{const c=el('canvas',{width:16,height:16,className:'px'});c.getContext('2d').drawImage(FOODS[t].img,0,0);return c};
function openParty(){if(!playing||S.z||C||landPlan||open()||!partyNow())return;partyPageNow='';partyShow()}
/* 選食物。沒有食物或不能辦，就直接說原因。first 是一定要勾的那一件 */
function openServe(first){const no=partyNo();if(no)return partySay(no);const a=partyFood().sort((p,q)=>(q===first)-(p===first));partyPick=new Set(a.slice(0,PARTY.most).map(f=>f.id));partyPageNow='serve';partyShow()}
function partyShow(){$('partyNote').textContent='';partyKey='';partyPaint();if(!$('party').open)show('party');const b=$('partyActs').querySelectorAll('button:not([disabled])')[0]||$('partyShut');b.focus()}
/* 內容有變才重畫，重畫時記得焦點在第幾顆按鈕 */
function partyPaint(){const p=partyNow(),serve=partyPageNow==='serve';if(!serve&&!p){$('party').close();return}
 const at0=p?partyClock(p):'',text=serve?`端上桌的會被大家吃光，不會留下來。最多 ${PARTY.most} 份，選好會在公共頻道廣播。`:`還有 ${at0}，在民宿的客廳。`;if($('partyText').textContent!==text)$('partyText').textContent=text;
 const mine=partyFood(),folk=p?partyFolk():[],no=partyStay(),inside=partyHere(),n=p?partyAte(p):0,key=[serve,p&&p.ids.join(),mine.map(f=>f.id).join(),[...partyPick].join(),folk.map(k=>k+roleOf(k)).join(),no,inside,n,partyBusy,partyNo()].join('|');
 if(key===partyKey)return;partyKey=key;
 const spots=()=>[...$('party').querySelectorAll('button')],i=spots().indexOf(document.activeElement),btn=(text,fn,main,off)=>Object.assign(itemBtn(text,fn,main?'go':'alt'),{disabled:!!off});
 $('partyTitle').textContent=serve?p?'派對加菜':'辦派對':`${nick(p.k)}的派對`;$('partyWho').hidden=$('partyFolk').hidden=serve;
 if(serve){if(!partyBusy)for(const id of partyPick)if(!mine.some(f=>f.id===id))partyPick.delete(id);const full=partyPick.size>=PARTY.most;
  $('partyFood').replaceChildren(...mine.map(f=>{const on=partyPick.has(f.id),b=el('button',{type:'button',disabled:partyBusy||!on&&full,onclick(){on?partyPick.delete(f.id):partyPick.add(f.id);$('partyNote').textContent='';partyPaint()}},partyPic(f.t),el('span',{textContent:f.n}),el('small',{textContent:on?'✓ 端上桌':'留著'}));b.setAttribute('aria-pressed',String(on));return b}));
  $('partyActs').replaceChildren(btn(partyBusy?'端菜中……':p?`端出 ${partyPick.size} 份加菜`:`端出 ${partyPick.size} 份，開始派對`,()=>{const go=partyServe([...partyPick]);partyPaint();go.then(()=>{if($('party').open)partyPaint()})},true,partyBusy||!partyPick.size),btn('先不要',()=>{$('party').close()}))}
 else{const many={};for(const q of p.food)(many[q.t]??=[]).push(q.k);const left=PARTY.bites-n;
  $('partyFood').replaceChildren(...Object.entries(many).map(([t,by])=>el('button',{type:'button',disabled:!inside||!left,onclick:()=>partyEat(t)},partyPic(t),el('span',{textContent:FOODS[t].n+(by.length>1?` ×${by.length}`:'')}),el('small',{textContent:[...new Set(by)].map(nick).join('、')+'帶的'}))));
  $('partyWho').textContent=folk.length?`在客廳的有 ${folk.length} 個人`:'客廳還沒有人，當第一個吧';
  $('partyFolk').replaceChildren(...folk.map(k=>{const i=new Image;i.src=FACE[roleOf(k)].src;i.alt='';i.className='px';return el('span',{},i,k===me?'你':nick(k))}));
  const more=!partyNo();
  $('partyActs').replaceChildren(...(inside?[btn(left?`隨便拿一份，還有 ${left} 次`:'你的份都吃完了',()=>partyEat(),true,!left)]:[btn('過去參加',partyGo,true,no)]),...(more?[btn('我也要加菜',()=>openServe())]:[]));
  if(!inside&&no)$('partyActs').append(el('p',{className:'hint',textContent:no}))}
 if($('party').open&&i>=0){const a=spots(),b=[a[i],...a].find(b=>b&&!b.disabled);if(b)b.focus()}}
$('partyBtn').onclick=openParty;
ITEM.push({order:5,label:f=>f.id==='buffet'&&partyNow()?'吃派對的食物':'',run:()=>openParty()},
 {order:12,label:f=>f.id==='buffet'||myDish(f)?partyNow()?'派對加菜':'辦派對':'',run:f=>openServe(f)});

/* ───────── 每一格 ───────── 由 update 呼叫：左上角的倒數、橫幅、角色說話、結束 */
let partyBtnText='',partyWas=null,partyCard=-1; /* partyCard：橫幅顯示到什麼時候，這段時間地名和景點先等一下 */
const partyTold=new Set();let partyVoice={ids:[],said:{},next:0};
function partyTick(){const p=partyNow(),b=$('partyBtn'),m=p?`${nick(p.k)}的派對 ${partyClock(p)}`:'';if(m!==partyBtnText){partyBtnText=m;b.textContent=m}b.hidden=!p||!!S.z;
 if($('party').open)partyPaint();
 if(!p){if(partyWas){if($('party').open)$('party').close();if(!S.b&&partyIn(S.x,S.y))toast(`派對結束了，謝謝${nick(partyWas.k)}請客`);partyWas=null}return}
 partyWas=p;partyBanner(p);partyVoices(p)}
/* 每場派對每個人看一次。正在搬東西、蓋房子、開視窗時先等，剛好有地名在畫面上也等它消失 */
function partyBanner(p){if(p.ids.some(id=>partyTold.has(id))){for(const id of p.ids)partyTold.add(id);return}
 if(open()||C||landPlan||S.z||sightHide)return;for(const id of p.ids)partyTold.add(id);partyCard=clock+6;
 const food=partyNames(p.food.map(q=>q.t));
 placeCard(p.k===me?'你的派對開始了！':`${nick(p.k)}在辦派對！`,food?`客廳有${food}`:'大家都在客廳',partyHere()?'走到餐桌旁邊，或按左上角拿東西吃':'按左上角的派對按鈕，可以直接過去','party',6)}
/* 客廳裡的每個人輪流說一句。說哪一句由派對和人算出來，每支手機一樣；半路才知道有派對的手機，已經在場的人就不補說 */
function partyVoices(p){if(!p.ids.some(id=>partyVoice.ids.includes(id))){partyVoice={ids:[],said:{},next:clock+3};if(srv()-p.at>3e4)for(const k of partyFolk())partyVoice.said[k]=1}partyVoice.ids=p.ids;
 if(clock<partyVoice.next||open())return;
 for(const k of partyFolk()){if(partyVoice.said[k]||wanderChat(k)||BUB[k]&&BUB[k].until>clock)continue;partyVoice.said[k]=1;const a=PARTY_TALK.start[roleOf(k)];say(k,a[thingDice(p.ids[0]+k)%a.length],4);partyVoice.next=clock+2.2;return}}

/* ───────── 畫面 ───────── */
/* 站著的人輕輕跳：只把圖往上移 0 到 2 點，位置沒有變 */
function partyHop(k){const p=P[k];if(REDUCED||p.walk||!partyNow()||!partyIn(p.x,p.y))return 0;return Math.max(0,Math.round(Math.sin(clock*7+whoNo(k)%7)*2))}
const PARTY_BULB=['#ff8a84','#f0c96d','#9fe0c0','#94bff0','#ffc0dc'];
/* 食物擺在派對餐桌上；餐桌被收起來或搬出客廳，就擺在客廳地毯的野餐墊上。畫在哪裡 {x, y 左上角的點, up 立面高, mat 是不是野餐墊} */
function partyTable(){const f=F.buffet;return f&&!f.gone&&look[at(f.x,f.y)]===PARTY_ROOM?{x:f.x*T,y:(f.y+f.d)*T-f.h,sort:(f.y+f.d/2)*T,mat:false}:{x:19*T+8,y:5*T,sort:0,mat:true}}
function partyItems(g,r,cx,cy){const p=partyNow();if(!p||cx>28*T||cy>12*T)return[];const q=partyTable(),x=q.x-cx,y=q.y-cy;
 return[{y:q.sort,d(){if(q.mat){r(x-3,y-1,40,34,INK);for(let j=0;j<4;j++)for(let i=0;i<5;i++)r(x-2+i*8,y+j*8,i===4?6:8,8,(i+j)%2?'#f4efe2':'#d9566b')}
  else{r(x+1,y+1,30,27,'#d9566b');r(x+1,y+1,30,2,'#ef8f8a');for(let i=0;i<5;i++)r(x+1+i*6,y+28,5,3,i%2?'#f4efe2':'#d9566b')}
  /* 桌子只擺得下 6 份，一排 3 份，排在正中間；加菜之後擺最新的，全部的菜單在視窗裡 */
  const a=p.food.slice(-6),rows=Math.ceil(a.length/3);a.forEach(({t},i)=>{const j=i/3|0,n=Math.min(3,a.length-j*3);g.drawImage(FOODS[t].img,x+8-(n-1)*5+i%3*11-(n>1?1:0),y+4-(rows-1)*6+j*11)})}}]}
/* 燈串、三角彩旗、彩紙，由 render 呼叫。彩紙每 11 秒飄一陣 */
function partyOver(g,r,cx,cy){const p=partyNow();if(!p||cx>28*T||cy>12*T)return;const x0=14*T-cx,n=14*T,sag=(i,w,h)=>Math.round(h*4*(i%w/w)*(1-i%w/w));
 for(let i=0;i<n;i+=2)r(x0+i,T+3+sag(i,56,7)-cy,2,1,'#f4efe2');
 for(let i=5;i<n;i+=14){const y=T+4+sag(i,56,7)-cy,c=PARTY_BULB[(i/14|0)%5];for(let j=0;j<7;j++)r(x0+i-4+(j+1>>1),y+j,9-(j+1>>1)*2,1,c)}
 for(let i=0;i<n;i+=2)r(x0+i,3*T-4+sag(i,75,10)-cy,2,1,'#2a2433');
 for(let i=6;i<n;i+=12){const y=3*T-3+sag(i,75,10)-cy,m=i/12|0,on=REDUCED||(Math.floor(clock*1.6)+m)%3;if(on){g.globalAlpha=.28;r(x0+i-3,y-2,8,9,PARTY_BULB[m%5]);g.globalAlpha=1}r(x0+i-1,y,4,5,INK);r(x0+i,y+1,2,3,on?PARTY_BULB[m%5]:'#6d6478')}
 if(REDUCED)return;const wave=Math.floor(clock/11);
 for(let i=0;i<26;i++){const q=(clock%11-chance(i,wave)*2.5)/4.5;if(q<=0||q>=1)continue;const x=x0+6+chance(i*7,wave+3)*(n-12)+Math.sin(q*9+i)*5,y=2*T+q*(6+chance(i*3,wave)*3)*T-cy;g.globalAlpha=q>.8?(1-q)*5:1;r(Math.round(x),Math.round(y),2,Math.sin(q*20+i)>0?3:1,PARTY_BULB[i%5])}g.globalAlpha=1}
