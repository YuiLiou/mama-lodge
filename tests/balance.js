/* 平衡模擬：每個角色打 6 分鐘、重複 4 次取平均，會躲一半的攻擊。
   金額是扣掉「被打死掉錢」之後真正留下來的。改了史萊姆、能力、技能或價錢之後看一下。
     npm run balance              只用第一招
     npm run balance -- skills    15 級、三招都學會，好了就放（不算升級加的點數） */
'use strict';
const load = require('./game'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), MIN = 6, TIMES = 4, SKILLS = process.argv.includes('skills') || !!(workerData && workerData.skills);
function play(k) {
  const sum = { net: 0, dead: 0, low: 1e9, high: 0 };
  for (let seed = 1; seed <= TIMES; seed++) {
  const g = load({ seed }); /* 每次都用全新的世界 */
  const o = JSON.parse(g.run(`(()=>{join('${k}');${SKILLS ? 'W.levels[me]={x:9999,a:0,b:0,c:0};' : ''}S.x=336;S.y=528;money=0;let dead=0,was=false,turn=0;
  for(let n=0;n<${MIN}*60*30;n++){step(1,false);if(S.z&&!was)dead++;was=S.z;if(n%4)continue;joy.x=joy.y=0;held=false;if(S.z)continue;if(S.y<470){joy.x=clamp((336-S.x)/8,-1,1);joy.y=1;continue}
   const o=herd().sort((a,b)=>Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0];if(!o)continue;const dx=o.x-S.x,dy=o.y-S.y,d=Math.hypot(dx,dy)||1,r=mage()?75:26;
   if((o.ms>1050||o.ms<400&&!o.p.on)&&d<72){if(o.ms>1050&&o.ms<1190)turn=Math.random()<.5?0:Math.random()<.5?1:-1;if(turn){joy.x=-dy/d*turn;joy.y=dx/d*turn;held=d<40;continue}}
   if(d>r){joy.x=dx/d;joy.y=dy/d}held=d<r+15;if(d<60){const i=[2,1,0].find(i=>levelOf(me)>=UNLOCK[i]&&clock>=ready[i]);if(i!==undefined)cast(i)}}
  return JSON.stringify({n:CAST['${k}'].n,net:money,dead})})()`));
  sum.n = o.n; sum.net += o.net / TIMES; sum.dead += o.dead / TIMES; sum.low = Math.min(sum.low, o.net / MIN); sum.high = Math.max(sum.high, o.net / MIN);
  }
  return sum;
}
/* 一個角色一個執行緒，最多同時用掉一半的核心 */
if (!isMainThread) { parentPort.postMessage(play(workerData.k)); return; }
(async () => {
  const todo = load().run('KEYS.join()').split(','), rows = [], lane = async () => { for (let k; k = todo.pop();) rows.push(await new Promise((ok, no) => new Worker(__filename, { workerData: { k, skills: SKILLS } }).once('message', ok).once('error', no))); };
  await Promise.all(Array.from({ length: Math.max(1, require('os').cpus().length >> 1) }, lane));
  rows.sort((a, b) => b.net - a.net).forEach(r => console.log(`${r.n}\t每分鐘 ${Math.round(r.net / MIN)} 枚（${Math.round(r.low)}–${Math.round(r.high)}），每分鐘死 ${(r.dead / MIN).toFixed(1)} 次`));
})();
