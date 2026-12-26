'use strict';
/* ───────── 錢幣 ─────────
   第一次進來有 100 枚，之後要到門外打史萊姆才會變多。買之前可以先擺擺看，退貨只退一半 */
const START=100,LIMIT=40;
const back=f=>f.dish?0:Math.floor(f.p/2),backWord=f=>back(f)?`拿回 ${back(f)} 枚`:'不會退錢'; /* 退貨只退一半。帶回民宿的食物不退，才不能用送禮轉錢 */
let money=0,today='',owed=false,saveT,line=Promise.resolve();
const queue=f=>{const p=line.then(f);line=p.catch(()=>{});return p}; /* 錢包一次只寫一筆，順序才不會亂 */
/* 藥水瓶數：h 補藥、p 攻擊藥。flaskDue 是正在付錢的，存成功才移到 flask。
   錢包每次都是整筆重寫，少帶了就會把藥弄丟 */
const FLASKS=9,flask={h:0,p:0},flaskDue={h:0,p:0};
const purse=()=>({c:money,d:today,h:flask.h+flaskDue.h,p:flask.p+flaskDue.p});
function coin(g,x,y){const r=rect(g);r(x+5,y+1,6,14,INK);r(x+3,y+2,10,12,INK);r(x+2,y+4,12,8,INK);r(x+5,y+2,6,12,'#f0c96d');r(x+4,y+3,8,10,'#f0c96d');r(x+3,y+5,10,6,'#f0c96d');r(x+5,y+3,5,1,'#fff1b0');r(x+4,y+4,1,5,'#fff1b0');r(x+7,y+5,2,6,'#9a6f1f')}
coin($('coin').querySelector('canvas').getContext('2d'),0,0);
const price=n=>{const e=document.createElement('span'),[c,g]=mk(16,16);coin(g,0,0);c.className='px';e.className='price';e.append(c,String(n));return e};
function cash(up){const e=$('coin');e.querySelector('b').textContent=money;e.setAttribute('aria-label',`錢幣 ${money} 枚`);$('purse').replaceChildren(...price(money).childNodes);if(up){e.classList.remove('up');void e.offsetWidth;e.classList.add('up')}}
function save(now){clearTimeout(saveT);const go=()=>{owed=false;return put('world/wallet/'+me,purse(),now?{keepalive:true}:{}).catch(()=>{owed=true})};owed=true;if(now)go();else saveT=setTimeout(()=>queue(go),8000)}
function openPurse(){const o=obj(W.wallet[me]);today=new Date().toLocaleDateString('sv',{timeZone:'Asia/Taipei'});money=Number.isInteger(o.c)?o.c:START;for(const q in flask)flask[q]=Number.isInteger(o[q])?clamp(o[q],0,FLASKS):0;cash();if(!Number.isInteger(o.c))save()}
/* 付錢（n 可以是負的，代表退錢），同時寫入 map；失敗就把錢還回來。
   potion 是一起買的藥水代號。付錢途中又賺到錢或喝了藥（save 換了新的計時），就還有東西要存 */
async function pay(n,map,potion){let t;money-=n;if(potion)flaskDue[potion]++;cash();try{await queue(()=>{t=saveT;return commit({...map,['wallet/'+me]:purse()})});if(potion){flaskDue[potion]--;flask[potion]++}if(t===saveT)owed=false;return true}catch{money+=n;if(potion)flaskDue[potion]--;cash();toast('沒有成功，錢已經還給你，請再試一次');return false}}
