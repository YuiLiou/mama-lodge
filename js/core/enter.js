'use strict';
/* ───────── 進門 ─────────
   同一張表單有三步：in 登入、new 沒有這個帳號要不要建立、role 新帳號選第一個角色。
   真正的登入（knock、openAccount）在 account.js。房間密碼和密碼只留在輸入框裡，不存起來，也不寫進網址和訊息 */
let doorStep='in',doorBusy=false,choice='',picked=null,pending=null; /* pending：等著建立的 {code,k,name,word,pin} */
const DOOR_NET='連不上民宿，請檢查網路後再試一次。';
const doorSay=(m,id)=>{const e=$('err');e.textContent=m;if(id)$(id).focus();if(m)e.scrollIntoView({block:'nearest'})}; /* 訊息在按鈕上面，要捲到看得見 */
KEYS.forEach(k=>{const b=document.createElement('button'),i=new Image;b.type='button';b.dataset.k=k;b.setAttribute('aria-pressed','false');i.src=`images/pixel/face/${k}.png`;i.alt='';i.className='px';b.append(i,CAST[k].n,jobTag(k));b.onclick=()=>choose(k);$('pick').append(b)});
/* 選角色：k 是角色 */
function choose(k){choice=k;for(const b of $('pick').children)b.setAttribute('aria-pressed',b.dataset.k===k);$('mine').replaceChildren(jobCard(k),el('p',{textContent:ABILITY[k][4]}),bars(me,10,null,k),...moveList(k));doorLook()}
/* 按鈕上的字和能不能按，都看現在是哪一步 */
function doorLook(){const b=$('enter'),back=$('doorBack');for(const[id,s]of[['signIn','in'],['makeNew','new'],['firstRole','role']])$(id).hidden=doorStep!==s;
 homeOn.disabled=b.disabled=back.disabled=doorBusy;back.hidden=doorStep==='in';back.textContent=doorStep==='new'?'回去改帳號':'用別的帳號登入';
 b.textContent=doorBusy?'請等一下':doorStep==='in'?'進入民宿':doorStep==='new'?`建立「${pending.name}」`:choice?`用${CAST[choice].n}進入民宿`:'先選一個角色';if(doorStep==='role'&&!choice)b.disabled=true}
function doorWait(on){doorBusy=on;doorLook()}
function doorTo(step){doorStep=step;doorSay('');$('pinAgain').value='';doorLook();$('join').scrollTop=0}
function door(msg=''){$('wait').hidden=true;$('form').hidden=false;$('localHint').hidden=!LOCAL;doorLook();doorSay(msg)}
const doorFill=k=>{$('account').value=nickFrom(k,store.get().n)};
$('peek').onclick=()=>{const on=$('pin').type==='password',b=$('peek');$('pin').type=on?'text':'password';b.textContent=on?'隱藏':'顯示';b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'隱藏密碼':'顯示密碼')};
$('doorBack').onclick=()=>{if(doorBusy)return;if(doorStep==='role')return homeExit();pending=null;doorTo('in');$('account').focus()};

$('form').onsubmit=async e=>{e.preventDefault();if(doorBusy)return;
 if(doorStep==='role'){if(choice&&picked)picked(choice);return}
 const make=doorStep==='new',a=make?pending:accountOf($('account').value),code=make?a.code:$('code').value.trim(),word=make?a.word:$('pin').value;
 if(!code)return doorSay('還沒填房間密碼','code');if(a.why)return doorSay(a.why,'account');if(pinWhy(word))return doorSay(pinWhy(word),'pin');
 if(make&&pinWord($('pinAgain').value)!==pinWord(word))return doorSay($('pinAgain').value?'兩次的密碼不一樣，請再輸入一次。忘了剛才打什麼，就回去看一下':'請再輸入一次密碼','pinAgain');
 doorSay('');doorWait(true);
 try{const pin=make?a.pin:await pinOf(a.k,word),got=make?await openAccount(code,a.k,a.name,pin):await knock(code,a.k,pin);
  if(got==='in'){store.set({k:a.k,n:a.name,...(store.get().k===a.k?{}:{as:undefined})});homeStay();await enter(a.k)}
  else if(got==='new'){pending={code,k:a.k,name:a.name,word,pin};doorTo('new');$('newTitle').textContent=`沒有「${a.name}」這個帳號，要建立嗎？`;doorBusy=false;$('pinAgain').focus()}
  else{pending=null;doorTo('in');doorBusy=false;doorLook();if(got==='room')doorSay('房間密碼不對，請再看一次。英文大小寫也要一樣。','code');
   else doorSay(make?`剛剛有人先用了「${a.name}」，請換一個帳號。`:`「${a.name}」已經有人用了，但是密碼不對。這是你的帳號就再試一次；第一次來玩，請換一個帳號。`,make?'account':'pin')}}
 catch{doorSay(DOOR_NET)}
 doorWait(false)};

/* 新帳號還沒有角色：選好才進去。等的時候已經連上線了，所以按下去馬上就能玩 */
function firstRole(k){door();doorTo('role');doorWait(false);$('roleTitle').textContent=`${nick(k)}，選一個角色開始玩`;
 return new Promise(ok=>{picked=r=>{picked=null;ok(r)}})}
async function enter(k){
 await read('world/msgs/'+k); /* 先確認有權限，沒有就回到進門畫面 */
 me=k;await new Promise((ok,no)=>{const t=setTimeout(()=>{first=null;no(fail('timeout'))},12000);first=()=>{first=null;clearTimeout(t);ok()};retry=0;listen()});
 pending=null;const had=obj(W.people[k]),role=isRole(had.r)?had.r:await firstRole(k),o=W.people[k]; /* 沿用上次的角色 */
 S=P[k]={x:DOOR[0]*T+8+(whoNo(k)%5-2)*9,y:DOOR[1]*T+10,dir:0,walk:0,c:'',r:role};
 if(o&&walk(o.x/T|0,o.y/T|0)&&!LAND_SHUT[built[at(o.x/T|0,o.y/T|0)]]){S.x=o.x;S.y=o.y;S.dir=clamp(o.d|0,0,3)}else if(o&&(lakeSpot(o.x,o.y)||o.x>=LODGE*T))[S.x,S.y]=pierSpot(k,dockFor(o.x,o.y)); /* 上次停在水上又沒有船了，或在對岸的位置被牆蓋住 */
 session=Math.max(Date.now(),(o&&o.s||0)+1);playing=true;cam.x=S.x;cam.y=S.y;$('join').hidden=true;$('code').value=$('pin').value=$('pinAgain').value='';document.activeElement&&document.activeElement.blur();
 openPurse();hp=full();homeResume(k);safe=clock+2;resize();roll();beat(true);if(o)toast('歡迎回來，看看哪裡變了');else lakeArrive(arriveTalk)}
async function start(){
 try{await Promise.all(KEYS.flatMap(k=>[[IMG,`images/pixel/${k}.png`],[FACE,`images/pixel/face/${k}.png`]].map(([o,u])=>new Promise((ok,no)=>{const i=new Image;i.onload=ok;i.onerror=no;i.src=u;o[k]=i}))))}catch{$('wait').textContent='圖片載入失敗，請重新整理';return}
 if(LOCAL)try{const r=await fetch(`${DB}/world.json`);if(r.status!==401)throw 0}catch{$('wait').textContent='民宿還在準備中，晚點再來。';return}
 const{k}=store.get();if(!isAccount(k)||homeStay())return door(); /* 改版前記的是角色代號，要重新登入 */
 try{await enter(k)}catch(e){doorFill(k);doorTo('in');door(e.status===401?'要重新登入，請再填一次。':DOOR_NET)}}
layout();paint();resize();requestAnimationFrame(loop);start();
