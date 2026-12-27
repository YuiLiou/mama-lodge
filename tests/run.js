/* 一次跑完所有測試，好幾份同時跑，不用一份一份等：
     npm test                  全部
     npm test -- slimes play   只跑這幾份，改到一半時用；交件前要全部跑一次
   有問題的那一份會把 ✗ 印出來。LANES=1 可以改成一份一份跑 */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
/* 久的先跑，總時間才會短 */
const SLOW = ['play', 'tough', 'wander', 'slimes', 'map', 'boat', 'newbie', 'stalls', 'case', 'sky', 'train'], rank = n => (SLOW.indexOf(n) + 1 || 99);
const all = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).map(f => f.slice(0, -8)).sort((a, b) => rank(a) - rank(b)), only = process.argv.slice(2), odd = only.filter(n => !all.includes(n));
if (odd.length) { console.log(`沒有這份測試：${odd.join('、')}。有的是：${all.join('、')}`); process.exit(1); }
const jobs = all.filter(n => !only.length || only.includes(n)).flatMap(n => n === 'play' ? [[n, 1], [n, 2], [n, 3]] : [[n, 0]]), lanes = Math.max(1, +process.env.LANES || Math.min(6, os.cpus().length)), began = Date.now(), failed = [];
const go = ([n, part]) => new Promise(ok => { const p = spawn(process.execPath, [path.join(__dirname, n + '.test.js')], { env: { ...process.env, PART: part || '' } }); let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', d => { out += d; });
  p.on('close', (code, signal) => { if (code !== 0) failed.push(n + (part ? ` 第 ${part} 段` : '') + (signal ? `（${signal}）` : '')); process.stdout.write(out || `${n} 沒有印出結果\n`); ok(); }); });
Promise.all(Array.from({ length: lanes }, async () => { for (let j; j = jobs.shift();) await go(j); })).then(() => {
  console.log(`\n${failed.length ? '✗ 沒通過：' + failed.join('、') : '全部通過'}（${Math.round((Date.now() - began) / 1000)} 秒）`); process.exitCode = failed.length ? 1 : 0; });
