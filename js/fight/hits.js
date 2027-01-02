'use strict';
/* ───────── 看得到別人打了多少 ─────────
   每個人的史萊姆血量是自己這支手機算的，所以別人扣了多少要傳過來：跟著位置一起送（people 的 h），不另外寫一次。
   h 最多 6 隻、每隻 4 個字：第幾隻（0–b）、牠是第幾次（除以 36 的餘數）、我總共打了多少（兩個字，36 進位）。
   傳的是總共，不是這一下，漏掉一筆也補得回來。荒地裡只有自己時不傳 */
const HIT_KEEP=2.5,HIT_MOST=6,dealt={}; /* dealt：我打過的，{第幾隻:{n, sum 總共, t}} */
function hitMark(o,n){const was=dealt[o.i],q=was&&was.n===o.n?was:dealt[o.i]={n:o.n,sum:0};q.sum+=n;q.t=clock}
const b36=(n,len)=>Math.round(n).toString(36).padStart(len,'0');
function hitNote(){const a=Object.entries(dealt).filter(([,q])=>clock-q.t<HIT_KEEP);if(!a.length||yardFolk().length<2)return'';
 return a.sort((p,q)=>q[1].t-p[1].t).slice(0,HIT_MOST).map(([i,q])=>b36(+i,1)+b36(q.n%36,1)+b36(Math.min(1295,q.sum),2)).join('')}
/* 別人打的：hitBy 是那一隻被打最多的人打了多少，血條照牠畫（art.js 的 blob） */
const hitBy={},hitLive=(i,n)=>{const q=hitBy[i];return q&&q.n===n%36&&clock-q.t<20?q:null};
/* 收到某個人的 h（people.js 的 seat）。第一次看到這個人只記下來，不把以前打的跳出來 */
function hitSeen(p,h){const first=!p.hits,mine=p.hits??={};if(typeof h!=='string')return;
 for(const[,a,b,c]of h.matchAll(/([0-9ab])([0-9a-z])([0-9a-z]{2})/g)){const i=parseInt(a,36),n=parseInt(b,36),sum=parseInt(c,36),was=mine[i],add=sum-(was&&was.n===n&&clock-was.t<60?was.sum:0);mine[i]={n,sum,t:clock};
  if(add<=0)continue;const q=hitBy[i];if(!q||q.n!==n||sum>q.sum||clock-q.t>20)hitBy[i]={n,sum,t:clock};if(first||!playing)continue;
  /* 剛被打倒的那一隻已經不在了，數字跳在牠最後的位置 */
  const g=obj(W.slimes['s'+i]).n|0,o=n===g%36?slime(i):null,at=o?[o.x,o.y]:g&&n===(g-1)%36&&path[i]&&path[i].n===g-1?spotOf(i):null;
  if(at)fx.push({text:String(add),size:10,color:'#ffd08a',x:at[0]+(Math.random()-.5)*16,y:at[1]-25,vy:-20,life:.8})}}
