'use strict';
/* ───────── 錢幣 ─────────
   第一次進來有 100 枚，之後要到門外打史萊姆才會變多。買之前可以先擺擺看，退貨只退一半 */
const START=100,LIMIT=40;
const back=f=>Math.floor(f.p/2); /* 退貨只退一半 */
let money=0,today='',owed=false,saveT,line=Promise.resolve();
const queue=f=>{const p=line.then(f);line=p.catch(()=>{});return p}; /* 錢包一次只寫一筆，順序才不會亂 */
const purse=()=>({c:money,d:today});
function coin(g,x,y){const r=rect(g);r(x+5,y+1,6,14,INK);r(x+3,y+2,10,12,INK);r(x+2,y+4,12,8,INK);r(x+5,y+2,6,12,'#f0c96d');r(x+4,y+3,8,10,'#f0c96d');r(x+3,y+5,10,6,'#f0c96d');r(x+5,y+3,5,1,'#fff1b0');r(x+4,y+4,1,5,'#fff1b0');r(x+7,y+5,2,6,'#9a6f1f')}
coin($('coin').querySelector('canvas').getContext('2d'),0,0);
const price=n=>{const e=document.createElement('span'),[c,g]=mk(16,16);coin(g,0,0);c.className='px';e.className='price';e.append(c,String(n));return e};
function cash(up){const e=$('coin');e.querySelector('b').textContent=money;e.setAttribute('aria-label',`錢幣 ${money} 枚`);$('purse').replaceChildren(...price(money).childNodes);if(up){e.classList.remove('up');void e.offsetWidth;e.classList.add('up')}}
function save(now){clearTimeout(saveT);const go=()=>{owed=false;return put(`world/wallet/${me}`,purse(),now?{keepalive:true}:{}).catch(()=>{owed=true})};owed=true;if(now)go();else saveT=setTimeout(()=>queue(go),2500)}
function openPurse(){const o=obj(W.wallet[me]);today=new Date().toLocaleDateString('sv',{timeZone:'Asia/Taipei'});money=Number.isInteger(o.c)?o.c:START;cash();if(!Number.isInteger(o.c))save()}
/* 付錢（n 可以是負的，代表退錢），同時寫入 map；失敗就把錢還回來 */
async function pay(n,map){money-=n;cash();try{await queue(()=>commit({...map,['wallet/'+me]:purse()}));owed=false;return true}catch{money+=n;cash();toast('沒有成功，錢已經還給你，請再試一次');return false}}
