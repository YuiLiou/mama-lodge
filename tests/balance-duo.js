/* 平衡模擬，兩個人：1 級新手（完全不躲）和一個 10 級的 LuLu 一起在院子裡 6 分鐘。看新手會不會因為更強的史萊姆死得更多。
   balance.js 一次只有一個人，院子等級最高的就是自己，看不到這種情況。
     node tests/balance-duo.js            兩種都跑：朋友站著看（stand）、朋友也在打（fight）
     node tests/balance-duo.js alone      沒有朋友，用來比較
     LV=5 node tests/balance-duo.js       朋友是 5 級
     ONLY=mama,lulu TIMES=12 GAME=/別的資料夾 node tests/balance-duo.js   只算這幾位、多打幾次、拿別的版本來比較
     TUNE='SORT.horn.bite=8' node tests/balance-duo.js   先改幾個數字試算，不用動遊戲的檔案
   括號裡是「還不到 5 級時死的次數」：練到 5 級之後，就算沒有朋友也會自己引來長角的。
   兩支手機各跑一份完整的遊戲，被打倒的史萊姆晚 0.1 秒送到，太早重複打倒會被拒絕，和雲端規則一樣 */
'use strict';
const path = require('path'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const load = require(path.join(path.resolve(process.env.GAME || path.join(__dirname, '..')), 'tests/game.js'));
const MIN = 6, TIMES = +process.env.TIMES || 6, LV = +process.env.LV || 10, WHO1 = '@新手', WHO2 = '@高手';
/* 每 4 格想一次：走到最近的史萊姆旁邊一直打。dodge 是躲開的機率。和 balance.js 的假玩家一樣 */
const BOT = `globalThis.dead=globalThis.young=0;globalThis.was=false;globalThis.turn=0;globalThis.bot=(n,dodge)=>{if(S.z&&!was){dead++;if(levelOf(me)<5)young++}was=S.z;if(n%4)return;joy.x=joy.y=0;held=false;if(S.z)return;
  if(onLand()){joy.x=clamp((496-S.x)/8,-1,1);joy.y=Math.abs(S.x-496)<9?-1:0;return}if(S.y<470){joy.x=clamp((336-S.x)/8,-1,1);joy.y=1;return}
  const o=herd().sort((a,b)=>Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0];if(!o)return;const dx=o.x-S.x,dy=o.y-S.y,d=Math.hypot(dx,dy)||1,job=myJob(),r=job.far?job.reach-10:Math.min(26,job.reach-4);
  if((o.ms>1050||o.ms<400&&!o.p.on)&&d<72){if(o.ms>1050&&o.ms<1190)turn=Math.random()>=dodge?0:Math.random()<.5?1:-1;if(turn){joy.x=-dy/d*turn;joy.y=dx/d*turn;held=d<40;return}}
  if(d>r){joy.x=dx/d;joy.y=dy/d}held=d<r+15;if(d<60){const i=[2,1,0].find(i=>levelOf(me)>=UNLOCK[i]&&clock>=ready[i]);if(i!==undefined)cast(i)}};`;
function play({ k, mode }) {
  const sum = { k, mode, dead: 0, young: 0, net: 0, xp: 0, pal: 0 };
  for (let seed = 1; seed <= TIMES; seed++) {
    const phones = [[k, WHO1], ...(mode === 'alone' ? [] : [['lulu', WHO2]])].map(([r, who], i) => { const g = load({ seed });
      g.run(`${process.env.TUNE || ''};${BOT}for(let i=0;i<${i * 7};i++)Math.random();for(const[k,r]of[['${WHO1}','${k}'],['${WHO2}','lulu']])P[k]={r,x:336,y:528,tx:336,ty:528,dir:0,walk:0,on:false,at:0,v:20};
        W.levels['${WHO2}_lulu']={x:xpFor(${LV - 1}),a:Math.min(10,${LV - 1}),b:0,c:0};join('${r}','${who}');S.x=${336 + i * 40};S.y=528;money=0;globalThis.had=xpOf(me)`);
      return { g, who, read: 0 }; }), [low, pal] = phones, slimes = {}, queue = [];
    for (let n = 0; n < MIN * 60 * 30; n++) {
      low.g.run(`step(1,false);bot(${n},0)`);
      if (pal) pal.g.run(mode === 'fight' ? `step(1,false);bot(${n},.5)` : `S.x=4*T;S.y=44*T;hp=full();step(1,false)`);
      for (const p of phones) for (; p.read < p.g.writes.length; p.read++) { const [at, v] = p.g.writes[p.read]; if (!at.startsWith('world/slimes/')) continue;
        const id = at.slice(13), old = slimes[id], now = p.g.run('Date.now()'); if (v.n !== (old ? old.n : 0) + 1 || old && now <= old.at + 35000) continue;
        slimes[id] = { ...v, at: now }; queue.push({ n: n + 3, id }); }
      while (queue.length && queue[0].n <= n) { const { id } = queue.shift(); for (const p of phones) p.g.run(`patch('slimes/${id}',${JSON.stringify(slimes[id])})`); }
      if (pal && n % 3 === 0) for (const [a, b] of [[low, pal], [pal, low]]) a.g.run(`Object.assign(P['${b.who}'],${b.g.run('JSON.stringify({x:S.x,y:S.y,tx:S.x,ty:S.y,z:S.z||false,on:true})')},{at:srv()})`);
    }
    sum.dead += low.g.run('dead') / TIMES / MIN; sum.young += low.g.run('young') / TIMES / MIN; sum.net += low.g.run('money') / TIMES / MIN; sum.xp += low.g.run('xpOf(me)-had') / TIMES / MIN; if (mode === 'fight') sum.pal += pal.g.run('dead') / TIMES / MIN;
  }
  return sum;
}
if (!isMainThread) { parentPort.postMessage(play(workerData)); return; }
(async () => {
  const modes = process.argv[2] ? [process.argv[2]] : ['stand', 'fight'], keys = (process.env.ONLY || load().run('KEYS.join()')).split(','), todo = modes.flatMap(mode => keys.map(k => ({ k, mode }))).reverse(), rows = [];
  await Promise.all(Array.from({ length: +process.env.LANES || 2 }, async () => { for (let job; job = todo.pop();) rows.push(await new Promise((ok, no) => new Worker(__filename, { workerData: job }).once('message', ok).once('error', no))); }));
  const NAME = { alone: '沒有朋友', stand: `旁邊站著 ${LV} 級的朋友`, fight: `和 ${LV} 級的朋友一起打` }, name = JSON.parse(load().run('JSON.stringify(Object.fromEntries(KEYS.map(k=>[k,CAST[k].n])))'));
  for (const mode of modes) { const a = rows.filter(r => r.mode === mode).sort((p, q) => q.dead - p.dead), avg = key => a.reduce((n, r) => n + r[key], 0) / a.length; console.log(`\n1 級新手，完全不躲，${NAME[mode]}`);
    for (const r of a) console.log(`${name[r.k]}\t每分鐘死 ${r.dead.toFixed(2)} 次（${r.young.toFixed(2)}），淨賺 ${r.net.toFixed(0)} 枚，經驗 ${r.xp.toFixed(0)}` + (mode === 'fight' ? `（朋友死 ${r.pal.toFixed(2)} 次）` : ''));
    console.log(`平均\t每分鐘死 ${avg('dead').toFixed(3)} 次（${avg('young').toFixed(3)}），淨賺 ${avg('net').toFixed(1)} 枚，經驗 ${avg('xp').toFixed(1)}`); }
})();
