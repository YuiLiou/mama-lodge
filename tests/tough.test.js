/* 會不會打不死：站著不動被一群史萊姆圍住，三招輪流放，沒強化和強化滿都要試。每一招的冷卻夠不夠長在 play.test.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
/* 6 隻打不死的史萊姆圍著一個 6 級的人，站著不動。上一招的保護結束才放下一招，是最會拖的放法。
   算的是「不會受傷，或附近的史萊姆全部被定住」占多少時間 */
const surround = (k, min, more = 'x:xpFor(6),a:0,b:0,c:0', seed = 1) => { const g = load({ seed }); return JSON.parse(g.run(`(()=>{HOMES.forEach((h,i)=>{[h[0],h[1]]=i<6?[WILD.x+20+i%3,WILD.y+38+(i/3|0)*2]:[-50,-50]});for(const q in SORT)SORT[q].hp=1e12;
  W.levels[LVL.${k}]={${more}};join('${k}');const x=S.x=21.5*T+WX,y=S.y=39.5*T+WY;let n=0,held=0,dead=0,turn=0;
  for(let f=0;f<${min}*1800;f++){stir();S.x=x;S.y=y;step(1,false);if(S.z){dead++;wake();S.x=x;S.y=y;safe=0}
   const by=herd().filter(o=>Math.hypot(o.x-x,o.y-y)<SIGHT),safeNow=glow('zirou')||by.length>0&&by.every(o=>o.p.stuck&&clock<o.p.till);n++;held+=safeNow;if(safeNow)continue;
   const i=[0,1,2].map(q=>(turn+q)%3).find(q=>clock>=ready[q]);if(i!==undefined){cast(i);turn=i+1}}
  return JSON.stringify({held:held/n,dead})})()`)); };
for (const k of ['jincheng', 'zirou', 'alu', 'huajiang', 'afu']) { const { held } = surround(k, 2); t(`${k} 三招輪流放，還是有四分之一的時間會被咬（${Math.round(held * 100)}%）`, held > 0 && held < .75); }
t('安哥一直補血，被圍住站著不動還是會倒', surround('ange', 4).dead > 0);
/* 技能點練滿也一樣：冷卻變短的那幾招不能變成一直定住 */
for (const [k, f, g] of [['jincheng', 9, 0], ['jincheng', 0, 9], ['zirou', 9, 0], ['zirou', 0, 9], ['alu', 9, 0], ['huajiang', 0, 9], ['afu', 9, 0], ['gage', 9, 0]]) { const { held } = surround(k, 2, `x:3800,a:0,b:0,c:0,e:9,f:${f},g:${g}`); t(`${k} 強化之後，還是有四分之一的時間會被咬（${Math.round(held * 100)}%）`, held > 0 && held < .75); }
t('安哥把技能點都給宵夜，被圍住站著不動還是會倒（三次裡至少兩次）', [1, 2, 3].filter(seed => surround('ange', 6, 'x:xpFor(7),a:0,b:0,c:0,e:7,f:0,g:0', seed).dead > 0).length >= 2);

console.log(`打不死 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
