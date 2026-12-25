'use strict';
/* ───────── 升級 ─────────
   雲端 world/levels/角色 = {x:經驗, a:智力加點, b:力量加點, c:體力加點}
   加 n 點要有 10*n*(n+1) 的經驗，規則也照這個算，兩邊要一起改 */
const GROW={most:14,each:10}; /* 最多加 14 點（15 級），每項最多加 10 點 */
const xpFor=n=>10*n*(n+1);
const gained=(k,i)=>clamp(obj(W.levels[k])['abc'[i]]|0,0,GROW.each);
/* 目前的能力（0 智力 1 力量 2 體力），含升級加的。只有賺錢的加成用原本的 ABILITY，升級不會讓錢變好賺 */
const stat=(k,i)=>ABILITY[k][i]+gained(k,i);
const levelOf=k=>{const x=obj(W.levels[k]).x|0;let n=0;while(n<GROW.most&&x>=xpFor(n+1))n++;return n+1};
