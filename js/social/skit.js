'use strict';
/* ───────── 對話 ─────────
   按「聊聊」會演一段固定對白。先演這一對專屬的，再聊就換對方的口頭禪。
   只要把「找誰、第幾段」跟著位置傳出去，旁邊的人就會看到同一段；離線的人用說夢話的 */
const BUB={},met={};let cues=[],talked='',linesAt=0;
/* 對話的雙方用代號表示：人是角色代號，物品是 # 加上物品代號。
   standing 回傳還擺在屋裡的物品；被退掉、收起來或正拿在自己手上就沒有 */
const standing=id=>{const f=id[0]==='#'&&F[id.slice(1)];return f&&FURN.includes(f)&&!(C&&C.f.id===f.id)?f:null};
function say(k,text,sec){let b=BUB[k];if(!b){b=BUB[k]={e:document.createElement('span')};if(k[0]==='#'){b.e.className='thing';b.e.dataset.n=F[k.slice(1)].n}$('says').append(b.e)}b.e.textContent=text;b.e.hidden=false;b.w=b.e.offsetWidth;b.h=b.e.offsetHeight;b.o='';b.until=clock+sec}
const hush=k=>{if(BUB[k])BUB[k].until=0};
/* 結束 k 正在進行的對話，對方的泡泡也收掉 */
function stopTalk(k){cues=cues.filter(q=>q.k!==k&&q.o!==k);for(const j in BUB)if(j===k||BUB[j].o===k)hush(j)}
/* a 和 b 輪流說 l：[[誰, 說什麼], …] */
function perform(a,b,l){stopTalk(a);stopTalk(b);let t=clock;for(const[k,text]of l){const d=1.4+text.length*.11;cues.push({t,k,o:k===a?b:a,text,d});t+=d}}
const talking=k=>cues.find(q=>(q.k===k&&q.o===me)||(q.k===me&&q.o===k));
/* 聊到一半再按一次就跳到下一句；沒有在聊就回傳 false */
function skipLine(k){const n=talking(k);if(!n)return false;const d=n.t-clock;for(const q of cues)if(q.k===me||q.o===me)q.t-=d;return true}
function skit(a,b,v){if(!Object.hasOwn(CAST,b))return;const l=[];
 if(v%3===0){const flip=KEYS.indexOf(a)>KEYS.indexOf(b),d=DUET[flip?b+' '+a:a+' '+b]||[];for(const x of d)l.push([(x[0]==='a')!==flip?a:b,x.slice(2)])}
 else l.push([b,[CAST[b].line,...SOLO[b]][{1:0,2:1,4:2,5:0}[v]||0]],[a,ECHO[a][v>>1&1]]);
 if(typeof W.msgs[b]==='string')l.push([b,'留言：'+W.msgs[b]]);
 perform(a,b,l)}
function greet(k){if(skipLine(k))return;
 const v=(met[k]??-1)+1;met[k]=v%6;talked=`${k}.${v%6}${Math.random().toString(36).slice(2,4)}`;S.dir=Math.abs(P[k].x-S.x)>=Math.abs(P[k].y-S.y)?(P[k].x<S.x?1:2):(P[k].y<S.y?3:0);skit(me,k,v%6);beat()}
function lines(){const dt=clock-linesAt;linesAt=clock;
 if(open()){for(const q of cues)if(q.k===me||q.o===me)q.t+=dt;for(const k in BUB)if(k===me||BUB[k].o===me)BUB[k].until+=dt} /* 開著視窗看不到泡泡，自己的對話先暫停 */
 for(const q of cues)if((q.k[0]==='#'&&!standing(q.k))||(q.o[0]==='#'&&!standing(q.o)))q.gone=true;
 cues=cues.filter(q=>{if(q.gone)return false;if(q.t>clock)return true;hush(q.o);const f=standing(q.k),p=P[f?q.o:q.k];
  if(p){say(q.k,f||here(q.k)?q.text:'（夢話）'+q.text,q.d+.3);BUB[q.k].o=q.o;if(f)BUB[q.k].under=p.y<(f.y+f.d)*T+2}return false})}
/* 泡泡的位置。物品的泡泡在物品上方；人站在物品後面、旁邊或上面時改放下方，才不會蓋住人 */
function bubbles(cx,cy){for(const k in BUB){const b=BUB[k],f=standing(k),p=f||P[k];if(!p||b.until<clock||open()){b.e.hidden=true;if(k[0]==='#'&&!f){b.e.remove();delete BUB[k]}continue}
 let x,y,off;const w=b.w||(b.w=b.e.offsetWidth),h=b.h||(b.h=b.e.offsetHeight);
 if(f){x=((f.x+f.w/2)*T-cx)*scale;const q=P[b.o],end=((f.y+f.d)*T-cy)*scale;y=b.under?Math.min(end+12,innerHeight-h-8):end-f.h*scale-12;
  if(!b.under&&q&&Math.abs((q.x-cx)*scale-x)<w/2+40)y=Math.min(y,(q.y-cy-31)*scale-26);off=x<-w/2||x>innerWidth+w/2||end<60||y>innerHeight+60}
 else{x=(p.x-cx)*scale;y=(p.y-cy-(here(k)?31:20))*scale-26;off=x<-30||y<0||x>innerWidth+30||y>innerHeight+60}
 b.e.hidden=off;if(off)continue;if(f)b.e.classList.toggle('under',b.under);
 const edge=b.under&&y+h>innerHeight-204?110:6,l=clamp(x-w/2,6,Math.max(6,innerWidth-w-edge)); /* 太低時往左讓開右下角的按鈕 */
 b.e.style.setProperty('--tip',clamp(x-l-3,14,w-20)+'px');b.e.style.transform=b.under?`translate(${Math.round(l)}px,${Math.round(y)}px)`:`translate(${Math.round(l)}px,max(66px,calc(${Math.round(y)}px - 100%)))`}}
