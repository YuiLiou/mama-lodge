/* 平衡模擬，兩個人以上：1 級新手（完全不躲）和一個 10 級的 LuLu 一起在院子裡 6 分鐘。看新手會不會因為更強的史萊姆死得更多。
   balance.js 一次只有一個人，院子等級最高的就是自己，看不到這種情況。
     node tests/balance-duo.js            兩種都跑：朋友站著看（stand）、朋友也在打（fight）
     node tests/balance-duo.js alone      沒有朋友，用來比較
     LV=5 node tests/balance-duo.js       朋友是 5 級
     ONLY=mama,lulu TIMES=12 GAME=/別的資料夾 node tests/balance-duo.js   只算這幾位、多打幾次、拿別的版本來比較
     node tests/balance-duo.js guard      1 級新手（完全不躲）和 4 個 10 級的人一起打
     node tests/balance-duo.js crowd      大家同一級、一起打（躲一半）：1、2、4、8、11 個人時，每人每分鐘賺多少、升多快。
                                          預設跑 1 級和 20 級；LV=10 只跑 10 級，N=1,4 只跑這幾種人數
     PET=leopard:10 node tests/balance-duo.js crowd   每個人都帶著 10 級的石虎
     TUNE='SORT.horn.bite=8' node tests/balance-duo.js   先改幾個數字試算，不用動遊戲的檔案
   括號裡是「還不到 5 級時死的次數」：練到 5 級之後，就算沒有朋友也會自己引來長角的。
   兩支手機各跑一份完整的遊戲，被打倒的史萊姆晚 0.1 秒送到，太早重複打倒會被拒絕，和雲端規則一樣。
   招式給隊友的加成（上妝、宵夜）沒有互相傳，所以人多時真人會再強一點 */
'use strict';
const path = require('path'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const load = require(path.join(path.resolve(process.env.GAME || path.join(__dirname, '..')), 'tests/game.js'));
const PET = process.env.PET && process.env.PET.split(':'), MIN = 6, TIMES = +process.env.TIMES || 6, LV = +process.env.LV || 10, WHO1 = '@新手', WHO2 = '@高手';
/* 每 4 格想一次：走到最近的史萊姆旁邊一直打。dodge 是躲開的機率。和 balance.js 的假玩家一樣 */
const BOT = `globalThis.dead=globalThis.young=0;globalThis.was=false;globalThis.turn=0;globalThis.bot=(n,dodge)=>{if(S.z&&!was){dead++;if(levelOf(me)<5)young++}was=S.z;if(n%4)return;joy.x=joy.y=0;held=false;if(S.z)return;
  if(S.x<LODGE*T&&S.y>=470){S.x+=WILD.x*T;S.y+=WILD.y*T}if(!outdoors()){joy.x=clamp(((S.x<LODGE*T?336:336+WILD.x*T)-S.x)/8,-1,1);joy.y=1;return}
  const o=herd().sort((a,b)=>Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0];if(!o)return;const dx=o.x-S.x,dy=o.y-S.y,d=Math.hypot(dx,dy)||1,job=myJob(),r=job.far?job.reach-10:Math.min(26,job.reach-4);
  if((o.ms>1050||o.ms<400&&!o.p.on)&&d<72){if(o.ms>1050&&o.ms<1190)turn=Math.random()>=dodge?0:Math.random()<.5?1:-1;if(turn){joy.x=-dy/d*turn;joy.y=dx/d*turn;held=d<40;return}}
  if(d>r){joy.x=dx/d;joy.y=dy/d}held=d<r+15;if(d<60){const i=[2,1,0].find(i=>levelOf(me)>=UNLOCK[i]&&clock>=ready[i]);if(i!==undefined)cast(i)}};`;
/* 把大家打倒的史萊姆送來送去。w 是重生秒數（沒寫是 40），規則讓人早 5 秒 */
const share = phones => { const slimes = {}, queue = []; return n => {
  for (const p of phones) for (; p.read < p.g.writes.length; p.read++) { const [at, v] = p.g.writes[p.read], box = at.split('/')[1]; (p.sent ??= {})[box] = (p.sent[box] || 0) + 1; if (box !== 'slimes') continue;
    const id = at.slice(13), old = slimes[id], now = p.g.run('Date.now()'); if (v.n !== (old ? old.n : 0) + 1 || old && now <= old.at + (old.w || 40) * 1000 - 5000) continue;
    slimes[id] = { ...v, at: now }; queue.push({ n: n + 3, id }); }
  while (queue.length && queue[0].n <= n) { const { id } = queue.shift(); for (const p of phones) p.g.run(`patch('slimes/${id}',${JSON.stringify(slimes[id])})`); } }; };
/* 好幾個人一起打。team 是每個人的 {k 角色, lv 等級, dodge 躲開的機率}，點數先加攻擊再加體力。回傳每個人的結果 */
async function together({ team, seed }) {
  const phones = team.map((q, i) => { const g = load({ seed }); g.run(`${process.env.TUNE || ''};${BOT}for(let i=0;i<${i * 7};i++)Math.random();
      globalThis.TEAM=${JSON.stringify(team)};TEAM.forEach((q,i)=>{P['@人'+i]={r:q.k,x:336,y:528,tx:336,ty:528,dir:0,walk:0,on:true,at:srv(),v:20};const v={x:xpFor(q.lv-1),a:0,b:0,c:0};let left=q.lv-1;for(const j of[jobOf(q.k).use,2]){const n=Math.min(left,GROW.each);v['abc'[j]]=n;left-=n}left=q.lv-1;for(const s of[0,2,1])if(q.lv>=UNLOCK[s]){const n=Math.min(left,trainMost(q.k,s));v['efg'[s]]=n;left-=n}W.levels['@人'+i+'_'+q.k]=v});
      globalThis.pals=a=>a.forEach((q,i)=>{const p=P['@人'+i];if(p!==S){Object.assign(p,q,{on:true,at:srv()});const v=W.levels['@人'+i+'_'+TEAM[i].k];if(v)v.x=q.xp}});
      join('${q.k}','@人${i}');${PET ? `W.pets[me]={o:'${PET[0]}',p:{${PET[0]}:petNeed(${+PET[1] || 1})}};` : ''}S.x=${200 + i * 29}+WILD.x*T;S.y=528+WILD.y*T;money=0;globalThis.had=xpOf(me)`); return { g, read: 0 }; }), sync = share(phones);
  for (let n = 0; n < MIN * 60 * 30; n++) { phones.forEach((p, i) => p.g.run(`step(1,false);bot(${n},${team[i].dodge})`)); sync(n);
    if (n % 10 === 0) for (let i = 0; i < 4; i++) await null; /* 讓等級存檔的那一筆送完，才會存下一筆 */
    if (n % 5 === 0) { const a = '[' + phones.map(p => p.g.run('JSON.stringify({x:S.x,y:S.y,tx:S.x,ty:S.y,z:S.z||false,xp:xpOf(me)})')).join() + ']'; for (const p of phones) p.g.run(`pals(${a})`); } }
  return phones.map((p, i) => ({ ...team[i], dead: p.g.run('dead') / MIN, young: p.g.run('young') / MIN, net: p.g.run('money') / MIN, xp: p.g.run('xpOf(me)-had') / MIN, kills: (p.sent.slimes || 0) / MIN, saves: (p.sent.levels || 0) / MIN }));
}
function play({ k, mode }) {
  const sum = { k, mode, dead: 0, young: 0, net: 0, xp: 0, pal: 0 };
  for (let seed = 1; seed <= TIMES; seed++) {
    const phones = [[k, WHO1], ...(mode === 'alone' ? [] : [['lulu', WHO2]])].map(([r, who], i) => { const g = load({ seed });
      g.run(`${process.env.TUNE || ''};${BOT}for(let i=0;i<${i * 7};i++)Math.random();for(const[k,r]of[['${WHO1}','${k}'],['${WHO2}','lulu']])P[k]={r,x:336,y:528,tx:336,ty:528,dir:0,walk:0,on:false,at:0,v:20};
        W.levels['${WHO2}_lulu']={x:xpFor(${LV - 1}),a:Math.min(10,${LV - 1}),b:0,c:0};join('${r}','${who}');S.x=${336 + i * 40}+WILD.x*T;S.y=528+WILD.y*T;money=0;globalThis.had=xpOf(me)`);
      return { g, who, read: 0 }; }), [low, pal] = phones, sync = share(phones);
    for (let n = 0; n < MIN * 60 * 30; n++) {
      low.g.run(`step(1,false);bot(${n},0)`);
      if (pal) pal.g.run(mode === 'fight' ? `step(1,false);bot(${n},.5)` : `S.x=(WILD.x+4)*T;S.y=(WILD.y+44)*T;hp=full();step(1,false)`);
      sync(n);
      if (pal && n % 3 === 0) for (const [a, b] of [[low, pal], [pal, low]]) a.g.run(`Object.assign(P['${b.who}'],${b.g.run('JSON.stringify({x:S.x,y:S.y,tx:S.x,ty:S.y,z:S.z||false,on:true})')},{at:srv()})`);
    }
    sum.dead += low.g.run('dead') / TIMES / MIN; sum.young += low.g.run('young') / TIMES / MIN; sum.net += low.g.run('money') / TIMES / MIN; sum.xp += low.g.run('xpOf(me)-had') / TIMES / MIN; if (mode === 'fight') sum.pal += pal.g.run('dead') / TIMES / MIN;
  }
  return sum;
}
if (!isMainThread) { (async () => parentPort.postMessage(await (workerData.team ? together(workerData) : play(workerData))))(); return; }
const all = async todo => { const rows = [], jobs = todo.map((job, i) => [job, i]).reverse(); await Promise.all(Array.from({ length: +process.env.LANES || 2 }, async () => { for (let q; q = jobs.pop();) rows[q[1]] = await new Promise((ok, no) => new Worker(__filename, { workerData: q[0] }).once('message', ok).once('error', no)); })); return rows; };
const mean = (a, key) => a.reduce((n, r) => n + r[key], 0) / a.length;
(async () => {
  const what = process.argv[2], roles = load().run('KEYS.join()').split(',');
  if (what === 'crowd') { /* 每種人數都讓 11 個角色上場一樣多次，才能互相比較 */
    for (const lv of process.env.LV ? [LV] : [1, 20]) { let one = null; console.log(`\n大家都是 ${lv} 級，一起打 ${MIN} 分鐘`);
      for (const n of (process.env.N || '1,2,4,8,11').split(',').map(Number)) { const runs = n === 11 ? +process.env.TIMES || 2 : 11, a = (await all(Array.from({ length: runs }, (_, r) => ({ seed: r + 1, team: Array.from({ length: n }, (_, i) => ({ k: roles[(r + i * (n === 2 ? 5 : 1)) % 11], lv, dodge: .5 })) })))).flat(), v = key => mean(a, key); one ??= { net: v('net'), xp: v('xp') };
        console.log(`${n} 人\t每人每分鐘淨賺 ${v('net').toFixed(1)} 枚（${(v('net') / one.net).toFixed(2)} 倍，最高 ${Math.max(...roles.map(k => mean(a.filter(r => r.k === k), 'net'))).toFixed(0)}），經驗 ${v('xp').toFixed(1)}（${one.xp ? (v('xp') / one.xp).toFixed(2) : '—'} 倍），死 ${v('dead').toFixed(2)} 次，打倒 ${v('kills').toFixed(1)} 隻，等級存檔 ${v('saves').toFixed(1)} 次`); } }
    return; }
  if (what === 'guard') { const keys = (process.env.ONLY || roles.join()).split(','), a = await all(keys.flatMap(k => Array.from({ length: TIMES }, (_, s) => ({ seed: s + 1, team: [{ k, lv: 1, dodge: 0 }, ...[1, 2, 3, 4].map(i => ({ k: roles[(roles.indexOf(k) + i * 2 + s) % 11], lv: LV, dodge: .5 }))] })))), low = a.map(r => r[0]);
    console.log(`\n1 級新手，完全不躲，和 4 個 ${LV} 級的人一起打`); for (const k of keys) { const q = low.filter(r => r.k === k); console.log(`${load().run(`CAST['${k}'].n`)}\t每分鐘死 ${mean(q, 'dead').toFixed(2)} 次（${mean(q, 'young').toFixed(2)}），淨賺 ${mean(q, 'net').toFixed(0)} 枚，經驗 ${mean(q, 'xp').toFixed(0)}`); }
    console.log(`平均\t每分鐘死 ${mean(low, 'dead').toFixed(3)} 次，淨賺 ${mean(low, 'net').toFixed(1)} 枚，經驗 ${mean(low, 'xp').toFixed(1)}`); return; }
  const modes = process.argv[2] ? [process.argv[2]] : ['stand', 'fight'], keys = (process.env.ONLY || load().run('KEYS.join()')).split(','), todo = modes.flatMap(mode => keys.map(k => ({ k, mode }))).reverse(), rows = [];
  await Promise.all(Array.from({ length: +process.env.LANES || 2 }, async () => { for (let job; job = todo.pop();) rows.push(await new Promise((ok, no) => new Worker(__filename, { workerData: job }).once('message', ok).once('error', no))); }));
  const NAME = { alone: '沒有朋友', stand: `旁邊站著 ${LV} 級的朋友`, fight: `和 ${LV} 級的朋友一起打` }, name = JSON.parse(load().run('JSON.stringify(Object.fromEntries(KEYS.map(k=>[k,CAST[k].n])))'));
  for (const mode of modes) { const a = rows.filter(r => r.mode === mode).sort((p, q) => q.dead - p.dead), avg = key => a.reduce((n, r) => n + r[key], 0) / a.length; console.log(`\n1 級新手，完全不躲，${NAME[mode]}`);
    for (const r of a) console.log(`${name[r.k]}\t每分鐘死 ${r.dead.toFixed(2)} 次（${r.young.toFixed(2)}），淨賺 ${r.net.toFixed(0)} 枚，經驗 ${r.xp.toFixed(0)}` + (mode === 'fight' ? `（朋友死 ${r.pal.toFixed(2)} 次）` : ''));
    console.log(`平均\t每分鐘死 ${avg('dead').toFixed(3)} 次（${avg('young').toFixed(3)}），淨賺 ${avg('net').toFixed(1)} 枚，經驗 ${avg('xp').toFixed(1)}`); }
})();
