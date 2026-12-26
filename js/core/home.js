'use strict';
/* ───────── 回首頁 ─────────
   首頁就是進門畫面。先把進度一次存完，確定存好了才重新載入頁面：
   重新載入最乾淨，換別人登入時，前一個人的錢、招式、對話都不會留著。
   store 的 home 是「停在首頁」的記號，有它就不會自動進遊戲（enter.js 的 start 會問 homeStay），真的進去之後才拿掉。
   血量和冷卻記在 store 的 body（看下面的「身體狀況」），重新整理和回首頁都不能拿來補血 */
const HOME_WAIT=6000; /* 最多等幾毫秒，超過就問玩家怎麼辦 */
let homeStep='',homeRun=0; /* homeStep：空白是沒有要離開，save 正在存，fail 存不進去、等玩家決定，gone 要走了 */
const homePause=ms=>new Promise(ok=>setTimeout(ok,ms));
const homeOusted=()=>obj(W.people[me]).s>session; /* 存到一半，同一個人在別的地方打開了：那邊的進度比較新，不能蓋過去 */

/* ── 視窗 ── */
function showHome(){if(!playing||C||landPlan||open())return;if(S.z)return toast('醒來之後再回首頁');homePage();show('goHome')}
function homePage(){const[title,text,...acts]={
  '':['回到首頁？','你的進度都會保留。',['回首頁',homeGo,'go'],['繼續玩',()=>$('goHome').close()],['讓角色自己閒晃',()=>{$('goHome').close();wanderStart()}]],
  save:['正在存檔','存好就回首頁，請等一下。'],gone:['正在回首頁','請等一下。'],
  fail:['進度還沒存好','網路好像不太穩。現在離開，最後這一小段的位置、錢和經驗可能會不見。',['再試一次',homeGo,'go'],['回到遊戲',homePlay],['仍然離開',homeForce,'alt danger']]}[homeStep];
 $('homeTitle').textContent=title;$('homeText').textContent=text;$('homeActs').replaceChildren(...acts.map(a=>itemBtn(...a)));
 if(!homeStep)$('homeActs').children[1].autofocus=true} /* 打怪時誤觸，再按到空白鍵也只是繼續玩 */
$('homeBtn').onclick=showHome;
$('goHome').addEventListener('cancel',e=>{if(homeStep&&homeStep!=='fail')e.preventDefault()});
/* 存檔時點到視窗外面不能關掉；存不進去時關掉，就是回到遊戲 */
$('goHome').addEventListener('close',()=>{if(homeStep==='fail')homePlay();else if(homeStep&&!$('goHome').open)$('goHome').showModal()});

/* ── 存檔 ── 錢、藥水、經驗、加點、位置和離線一次寫完：不是全部成功，就是全部沒改。
   經驗和 levels.js 的 saveLevels 一樣先移到 fly，就算逾時之後其實有寫進去，也不會重複加 */
async function homeWrite(){const map={['wallet/'+me]:purse(),['people/'+me]:self(false)},sent=[];
 for(const id in growing){const m=growing[id],{k,r}=m;if(k!==me||!unsaved(r))continue;const d=gained(k,3,r),v=map['levels/'+id]={x:xpOf(k,r),a:gained(k,0,r),b:gained(k,1,r),c:gained(k,2,r),...(d?{d}:{})},f=m.fly={x:v.x,n:m.more,pick:m.pick,now:false};m.more=0;sent.push([id,m,f,v])}
 try{await commit(map);for(const[id,m,f,v]of sent){if(cloudXp(id)<=v.x)W.levels[id]=v;if(m.fly===f){m.fly=null;m.fails=0;if(m.pick===f.pick)m.pick=null}}}
 catch(e){for(const[id,m,f]of sent)if(m.fly===f){m.fly=null;if(cloudXp(id)<f.x)m.more+=f.n}throw e}}
/* 先等正在路上的寫入都到了再寫，比較舊的才不會後來居上 */
async function homeSave(run){const late=()=>{if(run!==homeRun)throw fail('late')};
 while(busy||Object.values(growing).some(m=>m.fly)){await homePause(50);late()}
 return queue(()=>{late();if(homeOusted())throw fail('ousted');clearTimeout(saveT);return homeWrite()})}
async function homeGo(){if(S.z){$('goHome').close();return toast('醒來之後再回首頁')}
 const run=++homeRun;homeStep='save';playing=false;ui();MUSIC.sync();homePage(); /* 遊戲先停住，存的時候才不會又變 */
 try{await Promise.race([homeSave(run),homePause(HOME_WAIT).then(()=>{throw fail('timeout')})])}
 catch{if(run!==homeRun)return;homeRun++;if(homeOusted()){homeStep='';return leave()}homeStep='fail';return homePage()}
 homeExit()}
function homeExit(){homeStep='gone';bodySave();if(es)es.close();es=null;clearTimeout(againT);store.set({home:true});location.reload()}
/* 存不進去，玩家還是要走：盡量送出去，和直接關掉網頁一樣 */
function homeDump(){if(homeOusted())return;owed=true;playing=true;away();playing=false}
async function homeForce(){homeStep='gone';homePage();homeDump();await homePause(400);homeExit()}
function homePlay(){homeRun++;homeStep='';$('goHome').close();if(homeOusted())return leave();playing=true;sentAt=-1e9;save();ui();MUSIC.sync()}
/* 存到一半就關掉網頁或切走 */
addEventListener('pagehide',()=>{if(homeStep==='save'||homeStep==='fail')homeDump()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(homeStep==='save'||homeStep==='fail'))homeDump()});

/* ── 首頁 ── 停在首頁時，上面多一顆「用某某繼續」 */
const homeOn=el('button',{type:'button',className:'go'}),homeSay=el('p',{className:'homeSay'}),homeBox=el('div',{className:'homeBox',hidden:true},homeOn,homeSay,el('p',{className:'hint',textContent:'想換帳號，就在下面重新登入。'}));
homeSay.setAttribute('role','alert');$('ask').before(homeBox);
/* store 記著上次登入的帳號：k 代號、n 給人看的寫法、as 最後扮演的角色 */
function homeStay(){const{k,n,as,home}=store.get();if(!home||!isAccount(k))return false;const i=new Image;i.src=FACE[isRole(as)?as:KEYS[0]].src;i.alt='';i.className='px';
 homeOn.replaceChildren(i,el('span',{textContent:`用${nickFrom(k,n)}繼續`}));homeOn.onclick=()=>homeContinue(k);homeSay.textContent='';homeBox.hidden=false;return true}
async function homeContinue(k){if(doorBusy)return;doorWait(true);homeSay.textContent='';
 /* 把留言原樣寫回去，確認這支裝置現在登入的還是這個帳號，不然進去以後什麼都存不了 */
 try{const at='world/msgs/'+k;await put(at,await read(at));await enter(k)}
 catch(x){homeSay.textContent=x.status===401?`要重新登入才能用「${nickFrom(k,store.get().n)}」，請填下面的欄位。`:'連不上民宿，請檢查網路後再試一次。';if(x.status===401)doorFill(k)}
 doorWait(false)}
/* 進到遊戲時由 enter.js 呼叫。揮劍和招式的次數接著數，別人才不會看到我一進來就放招 */
function homeResume(k){const o=obj(W.people[k]);
 if(Number.isInteger(o.w))swings=o.w;if(Number.isInteger(o.q))casts=o.q;
 bodyBack(k);store.set({home:undefined,as:roleOf(k)})}

/* ── 身體狀況 ── 血量、冷卻、倒下只有自己知道，沒有寫到雲端。所以每秒在這支裝置記一次，離開頁面時再記一次；
   進遊戲時接回來，離開了幾秒就照遊戲的規則過幾秒。這樣重新整理、關掉再開、回首頁，都和站著等一樣，不會比較划算。
   每個人分開記，換人登入再換回來也一樣。時間都存成「還剩幾秒」。
   招式的冷卻最多等於現在這個角色那一招的冷卻：更新後冷卻變短，才不會還要等舊的秒數 */
const bodyNote=()=>{const left=t=>Math.max(0,t-clock);return{at:Date.now(),hp,owe:bloodOwed,calm:left(hurtAt+CALM),cool:ready.map(left),sip:left(sipAt),brew:left(perk.brew),...(S.z?{down:left(deadAt+WAKE),...fell}:{})}};
function bodySave(){if(me&&S)store.set({body:{...store.get().body,[me]:bodyNote()}})}
function bodyBack(k){const h=obj(obj(store.get().body)[k]),num=v=>Math.max(0,+v||0);if(!num(h.at))return;
 const gone=num((Date.now()-h.at)/1000),rest=v=>Math.max(0,num(v)-gone),left=v=>clock+rest(v);
 ready=SKILL[roleOf(k)].map(([,cool],i)=>Math.min(clock+cool,left(obj(h.cool)[i])));sipAt=left(h.sip);perk.brew=left(h.brew);
 if('down'in h){const wait=Math.min(WAKE,rest(h.down));if(wait){hp=0;S.z=true;deadAt=clock-WAKE+wait;fell={by:String(h.by||''),lost:num(h.lost)};showDead()}
  else{S.x=cam.x=DOOR[0]*T+8;S.y=cam.y=DOOR[1]*T+10;S.dir=0} /* 等的時間已經過了，直接在玄關醒來 */
  return}
 if(num(h.hp)){hp=Math.min(full(),num(h.hp)+mend()*(wild()?num(gone-num(h.calm)):gone));bloodOwed=num(h.owe);hurtAt=left(h.calm)-CALM}}
setInterval(()=>{if(playing&&!document.hidden)bodySave()},1000);
addEventListener('pagehide',()=>{if(playing)bodySave()});
/* 同一個瀏覽器開了兩個分頁，另一頁換了帳號登入：這一頁已經存不了東西，先停下來 */
addEventListener('storage',()=>{const{k}=store.get();if(playing&&isAccount(k)&&k!==me)leave()});
/* 被請出去時也可以回首頁。進度在另一邊，這裡不存 */
$('takeover').after(el('button',{type:'button',className:'alt',textContent:'回首頁',onclick:homeExit}));

/* ── 快捷鍵和圖示 ── */
WINDOWS.Digit0=['goHome',showHome];GUIDE.splice(GUIDE.findIndex(([k])=>k[0]==='H'),0,[['0'],'回首頁']);
{const r=rect($('homeBtn').querySelector('canvas').getContext('2d'));
 r(11,2,2,4,'#b3c0d2');for(let i=0;i<7;i++)r(7-i,1+i,2+i*2,1,i%3===2?'#c9573f':'#e8804f');r(3,8,10,6,'#ead9ae');r(3,8,10,1,'#b89a63');r(7,10,3,4,'#7a4a2a');r(4,10,2,2,'#8fd0ff');r(11,10,1,2,'#8fd0ff')}
