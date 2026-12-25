'use strict';
/* ───────── 對話 ─────────
   按「聊聊」會演一段固定對白。先演這一對專屬的，再聊就換對方的口頭禪。
   只要把「找誰、第幾段」跟著位置傳出去，旁邊的人就會看到同一段；離線的人用說夢話的 */
const BUB={},met={};let cues=[],talked='';
function say(k,text,sec){let b=BUB[k];if(!b){b=BUB[k]={e:document.createElement('span')};$('says').append(b.e)}b.e.textContent=text;b.e.hidden=false;b.w=b.e.offsetWidth;b.until=clock+sec}
const hush=k=>{if(BUB[k])BUB[k].until=0};
function skit(a,b,v){const l=[];
 if(v%3===0){const flip=KEYS.indexOf(a)>KEYS.indexOf(b),d=DUET[flip?b+' '+a:a+' '+b]||[];for(const x of d)l.push([(x[0]==='a')!==flip?a:b,x.slice(2)])}
 else l.push([b,[CAST[b].line,...SOLO[b]][{1:0,2:1,4:2,5:0}[v]||0]],[a,ECHO[a][v>>1&1]]);
 if(typeof W.msgs[b]==='string')l.push([b,'留言：'+W.msgs[b]]);
 cues=cues.filter(q=>![q.k,q.o].some(k=>k===a||k===b));hush(a);hush(b);let t=clock;for(const[k,text]of l){const d=1.4+text.length*.11;cues.push({t,k,o:k===a?b:a,text,d});t+=d}}
function greet(k){const mine=cues.filter(q=>(q.k===k&&q.o===me)||(q.k===me&&q.o===k));
 if(mine.length){const d=mine[0].t-clock;for(const q of mine)q.t-=d;return} /* 再按一次就跳到下一句 */
 const v=(met[k]??-1)+1;met[k]=v%6;talked=`${k}.${v%6}${Math.random().toString(36).slice(2,4)}`;S.dir=Math.abs(P[k].x-S.x)>=Math.abs(P[k].y-S.y)?(P[k].x<S.x?1:2):(P[k].y<S.y?3:0);skit(me,k,v%6);beat()}
function lines(){cues=cues.filter(q=>{if(q.t>clock)return true;hush(q.o);if(P[q.k])say(q.k,here(q.k)?q.text:'（夢話）'+q.text,q.d+.3),BUB[q.k].o=q.o;return false})}
function bubbles(cx,cy){for(const k in BUB){const b=BUB[k],p=P[k];if(!p||b.until<clock||open()){b.e.hidden=true;continue}const x=(p.x-cx)*scale,y=(p.y-cy-(here(k)?31:20))*scale-26,off=x<-30||y<0||x>innerWidth+30||y>innerHeight+60;b.e.hidden=off;if(off)continue;
 const w=b.w||(b.w=b.e.offsetWidth),l=clamp(x-w/2,6,Math.max(6,innerWidth-w-6));b.e.style.setProperty('--tip',clamp(x-l-3,14,w-20)+'px');b.e.style.transform=`translate(${Math.round(l)}px,max(66px,calc(${Math.round(y)}px - 100%)))`}}
