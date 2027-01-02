/* 平衡模擬：每個角色打 6 分鐘、重複 4 次取平均，會躲一半的攻擊。
   金額是扣掉「被打死掉錢」之後真正留下來的。改了史萊姆、能力、技能或價錢之後看一下。
     npm run balance            1 級
     npm run balance -- 49      和加了 49 點（50 級）之後比較：先加攻擊用的能力（每項最多 49 點，所以是全部加攻擊），剩下的加體力，不加靈巧
     npm run balance -- 49 ca   自己決定順序：a 智力、b 力量、c 體力、d 靈巧。沒寫完的照原本的順序接下去
     npm run balance -- potions   喝藥和不喝比較：血量低於 40% 就喝補藥、攻擊藥沒了就喝，藥錢從淨賺扣掉。可以寫成 49 skills potions
     SIP=h npm run balance -- potions   只喝補藥；SIP=p 只喝攻擊藥
      ONLY=mama,lulu npm run balance   只算這幾位，調整時比較快
     DODGE=0 npm run balance      都不躲的新手（1 是每次都躲），看會不會太容易死
     TRAIN=0 npm run balance -- 49 skills   不用技能點（平常照第一、三、二招的順序練滿）
     PET=leopard:10 npm run balance   帶著 10 級的石虎（種類的代號看 house/pet.js）
     TIMES=12 npm run balance   多打幾次，數字比較穩 */
'use strict';
const load = require('./game'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), MIN = 6, TIMES = +process.env.TIMES || 4, SKILLS = process.argv.includes('skills') || !!(workerData && workerData.skills), POTIONS = process.argv.includes('potions'), SIP = process.env.SIP || 'hp', DODGE = +(process.env.DODGE ?? .5), PET = process.env.PET && process.env.PET.split(':');
function play({ k, points, order, sip }) {
  const sum = { k, points, sip, cost: 0, kills: 0, net: 0, dead: 0, xp: 0, low: 1e9, high: 0 };
  for (let seed = 1; seed <= TIMES; seed++) {
  const g = load({ seed }); /* 每次都用全新的世界 */
  const o = JSON.parse(g.run(`(()=>{me='${k}';W.farms[me]={p:0,q:8,x:20,b:{farmlv:2}};/* 正式農夫，戰鬥才升得過 15 級 */{let left=${points};const v={x:xpFor(left),a:0,b:0,c:0,d:0};for(const q of'${order}'+(myJob().use?'bc':'ac')){const n=Math.min(left,GROW.each-v[q]);v[q]+=n;left-=n}{let m=${process.env.TRAIN==='0'?0:points};for(const s of[0,2,1]){if(${points}+1<UNLOCK[s])continue;const n=Math.min(m,trainMost('${k}',s));v['efg'[s]]=n;m-=n}}if(${points})W.levels[LVL['${k}']]=v}join('${k}');${PET?`W.pets[me]={o:'${PET[0]}',p:{${PET[0]}:petNeed(${+PET[1]||1})}};`:''}const had=xpOf(me);S.x=336;S.y=528;money=0;let dead=0,was=false,turn=0,cost=0;
  for(let n=0;n<${MIN}*60*30;n++){step(1,false);if(S.z&&!was)dead++;was=S.z;if(n%4)continue;joy.x=joy.y=0;held=false;if(S.z)continue;${sip ? "flask.h=flask.p=9;if('" + SIP + "'.includes('h')&&hp<full()*.4&&drink('h'))cost+=POTION.h.p;if('" + SIP + "'.includes('p')&&outdoors()&&clock>=perk.brew&&drink('p'))cost+=POTION.p.p;" : ''}if(S.x<LODGE*T&&S.y>=470){S.x+=WILD.x*T;S.y+=WILD.y*T}if(!outdoors()){joy.x=clamp(((S.x<LODGE*T?336:336+WILD.x*T)-S.x)/8,-1,1);joy.y=1;continue}
   const o=herd().sort((a,b)=>Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0];if(!o)continue;const dx=o.x-S.x,dy=o.y-S.y,d=Math.hypot(dx,dy)||1,job=myJob(),r=job.far?job.reach-10:Math.min(26,job.reach-4);
   if((o.ms>1050||o.ms<400&&!o.p.on)&&d<72){if(o.ms>1050&&o.ms<1190)turn=Math.random()<${1-DODGE}?0:Math.random()<.5?1:-1;if(turn){joy.x=-dy/d*turn;joy.y=dx/d*turn;held=d<40;continue}}
   if(d>r){joy.x=dx/d;joy.y=dy/d}held=d<r+15;if(d<60){const i=[${SKILLS?'2,1,':''}0].find(i=>levelOf(me)>=UNLOCK[i]&&clock>=ready[i]);if(i!==undefined)cast(i)}}
  return JSON.stringify({n:CAST['${k}'].n,net:money-cost,cost,kills:Object.values(W.slimes).reduce((n,o)=>n+o.n,0),dead,xp:xpOf(me)-had})})()`));
  sum.n = o.n; sum.net += o.net / TIMES; sum.dead += o.dead / TIMES; sum.xp += o.xp / TIMES; sum.cost += o.cost / TIMES; sum.kills += o.kills / TIMES; sum.low = Math.min(sum.low, o.net / MIN); sum.high = Math.max(sum.high, o.net / MIN);
  }
  return sum;
}
/* 一個角色一個執行緒，最多同時用掉一半的核心 */
if (!isMainThread) { parentPort.postMessage(play(workerData)); return; }
(async () => {
  const points = Math.max(0, Math.min(49, +process.argv[2] || 0)), order = (process.argv[3] || '').replace(/[^abcd]/g, ''), rows = [];
  const todo = (process.env.ONLY || load().run('KEYS.join()')).split(',').flatMap(k => POTIONS ? [false, true].map(sip => ({ k, points, order, skills: SKILLS, sip })) : (points ? [0, points] : [0]).map(points => ({ k, points, order, skills: SKILLS })));
  const lane = async () => { for (let job; job = todo.pop();) rows.push(await new Promise((ok, no) => new Worker(__filename, { workerData: job }).once('message', ok).once('error', no))); };
  await Promise.all(Array.from({ length: Math.max(1, require('os').cpus().length >> 1) }, lane));
  if (POTIONS) { /* 滿級不再得經驗，所以也看打倒幾隻 */
    const off = rows.filter(r => !r.sip).sort((a, b) => b.net - a.net), per = v => (v / MIN).toFixed(1), all = (key, sip) => rows.filter(r => r.sip === sip).reduce((n, r) => n + r[key], 0);
    for (const r of off) { const q = rows.find(u => u.k === r.k && u.sip); console.log(`${r.n}\t不喝 → 喝：每分鐘淨賺 ${per(r.net)} → ${per(q.net)} 枚（藥錢 ${per(q.cost)}），經驗 ${per(r.xp)} → ${per(q.xp)}，打倒 ${per(r.kills)} → ${per(q.kills)} 隻，死 ${per(r.dead)} → ${per(q.dead)} 次`); }
    const rate = key => all(key, false) ? (all(key, true) / all(key, false)).toFixed(2) + ' 倍' : '沒有'; return console.log(`平均：淨賺 ${rate('net')}（目標不超過 1.03 倍），經驗 ${rate('xp')}，打倒 ${rate('kills')}，死亡 ${rate('dead')}`); }
  const base = rows.filter(r => !r.points).sort((a, b) => b.net - a.net), min = v => Math.round(v / MIN);
  for (const r of base) {
    const up = rows.find(u => u.k === r.k && u.points);
    console.log(`${r.n}\t每分鐘 ${min(r.net)} 枚（${Math.round(r.low)}–${Math.round(r.high)}），死 ${(r.dead / MIN).toFixed(1)} 次，經驗 ${min(r.xp)}` + (up ? `　加 ${points} 點：${min(up.net)} 枚（${(up.net / r.net).toFixed(2)} 倍），死 ${(up.dead / MIN).toFixed(1)} 次` : ''));
  }
  if (points) { const all = up => rows.filter(r => !!r.points === up).reduce((n, r) => n + r.net, 0); console.log(`平均 ${(all(true) / all(false)).toFixed(2)} 倍（50 級的目標 1.8～2.6 倍，等級越高越好賺）`); }
})();
