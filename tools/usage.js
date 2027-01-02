/* 估算 Firebase 免費版（每天下載 360 MB）能玩多久。
     npm run usage
   Firebase 把送出去的東西全算進來：給每個人的即時更新，加上每次寫入的回應標頭和加密的額外大小。 */
'use strict';
const load = require('../tests/game'), g = load(), size = s => Buffer.byteLength(s);
/* 用最長的情況算：10 個中文字的帳號（一個字 3 bytes）、剛聊過天、四項都有加點 */
g.run("join('jincheng','@一二三四五六七八九十');S.x=336.4;S.y=560.2;swings=123;casts=1231;talked='@一二三四五六七八九十.0ab96'");
const TLS = 29, CHUNK = 6, REPLY = 300 + TLS; /* 2026-12-25 用真的資料庫量到標頭約 260–300 bytes */
const event = (path, data) => size(`event: put\ndata: ${JSON.stringify({ path, data })}\n\n`) + TLS + CHUNK, at = 1798700000000;
const move = event('/people/@一二三四五六七八九十', { ...JSON.parse(g.run('JSON.stringify(self(true))')), at });
/* 坐船：船長多傳船號、號碼牌、方向，乘客不動就 10 秒一次。兩艘船都有人一直開，是最花流量的情況 */
g.run("[S.x,S.y]=pierSpot(me,0);boatBoard(0);S.b.t=999;BOATS[0].x=1234;BOATS[0].y=1111;BOATS[0].crew=[me]");
const sail = event('/people/@一二三四五六七八九十', { ...JSON.parse(g.run('JSON.stringify(self(true))')), at });
/* 對岸停船、叫船：最後下船（或叫船）的那個人，三分鐘內每次多帶一張短字條 */
g.run("boatNote={n:0,d:2,at:srv()}"); const noted = event('/people/@一二三四五六七八九十', { ...JSON.parse(g.run('JSON.stringify(self(true))')), at }) - sail; g.run('boatNote=null');
g.run("BOATS[0].crew=['@甲',me]"); const ride = event('/people/@一二三四五六七八九十', { ...JSON.parse(g.run('JSON.stringify(self(true))')), at });
const kill = event('/slimes/s11', { n: 123, by: '@一二三四五六七八九十', at, t: 10, w: 3.1 }), purse = event('/wallet/@一二三四五六七八九十', { c: 1234, d: '2026-12-31', h: 9, p: 9 }), level = event('/levels/@一二三四五六七八九十_jincheng', { x: 1234, a: 3, b: 3, c: 3, d: 3, e: 9, f: 1, g: 9 });
const DAY = 360e6, FULL = n => Math.min(35, 175 / n);
/* 每人每分鐘：walk 是走動的時間比例，kills 是打倒幾隻。一直打怪的隻數用 FULL，是模擬裡最多的時候：1 人 31 隻、4 人各 23 隻、11 人各 14 隻（2027-01-02，1、20、50 級差不多）。
   打怪時每次多帶 HIT bytes：打了哪幾隻、各打多少（fight/hits.js 的 h，最多 6 隻），別人才看得到扣血。
   旁邊的人也分到經驗，所以別人打倒時自己也會存等級；存檔會合併，模擬裡每分鐘最多 8.8 次（node tests/balance-duo.js crowd） */
const HIT = size(',"h":"' + '0'.repeat(24) + '"');
const rate = (n, walk, kills, hit = 0) => { const one = b => REPLY + n * b, per = 60 / (g.run(`gapFor(${n})`) / 1000); return n * (per * walk * one(move + hit) + 6 * (1 - walk) * one(move) + kills * one(kill) + Math.min(kills, 7.5) * one(purse) + Math.min(kills * n, 9) * one(level)); };
const boats = (n, caps = Math.min(2, n)) => { const one = b => REPLY + n * b, per = 60 / (g.run(`gapFor(${n})`) / 1000); return caps * per * one(sail) + (n - caps) * 6 * one(ride); };
/* 閒晃：真的讓一個角色在民宿裡閒晃半小時（旁邊有 10 個人），量平均每分鐘走幾秒、走幾趟。
   每趟停下來多傳一次（最後的位置和聊天一起），其他時間和站著不動一樣 */
const w = load(); w.run("join('lulu','@閒晃');for(let i=0;i<10;i++){const x=(5+i*3+(i>7?3:0))*T+8,y=(i%2?8:21)*T+11;P['@'+i]={r:KEYS[i],x,y,tx:x,ty:y,dir:0,walk:0,on:true,at:9e15,v:20}}S.y-=48;online=true;wanderStart();globalThis.walked=0;globalThis.trips=0;globalThis.was=false;for(let i=0;i<54000;i++){step(1,false);const go=!!wanderNow.path;if(go){walked+=1/30;if(!was)trips++}was=go}");
const walk = w.run("walked/30"), trips = w.run('trips/30'), stroll = n => n * (walk / (g.run(`gapFor(${n})`) / 1000) + 6 * (1 - walk / 60) + trips) * (REPLY + n * (move + 2)); /* x 多了 .5，兩個字 */
const still = n => n * 6 * (REPLY + n * move);
const time = m => m >= 1440 ? '整天' : m >= 60 ? `${(m / 60).toFixed(1)} 小時` : `${m.toFixed(0)} 分`;
console.log(`傳一次位置：每個收到的人 ${move} bytes，加上寫入的回應 ${REPLY} bytes\n坐船：船長一次 ${sail} bytes，乘客一次 ${ride} bytes（兩艘船都一直在開，其他人坐著）\n空船停在對岸或叫船：那個人每次多 ${noted} bytes，最多 ${g.run('BOAT_STAY/6e4')} 分鐘\n閒晃：平均每分鐘走 ${walk.toFixed(1)} 秒、${trips.toFixed(1)} 趟\n\n線上人數\t一般玩\t一直打怪\t坐船\t全員閒晃`);
for (const n of [2, 4, 6, 8, 11, 16, 20]) console.log(`${n} 人\t${time(DAY / rate(n, .3, 3))}\t${time(DAY / rate(n, .85, FULL(n), HIT))}\t${time(DAY / boats(n))}\t${time(DAY / stroll(n))}`);
const mb = b => (b * 60 / 1e6).toFixed(1) + ' MB'; console.log(`\n11 個人一小時：一般玩 ${mb(rate(11, .3, 3))}、一直打怪 ${mb(rate(11, .85, FULL(11), HIT))}、全員閒晃 ${mb(stroll(11))}、全員站著不動 ${mb(still(11))}`);

/* 線上派對（js/social/party.js）：11 個人都在、每個人都端 8 份（一則訊息加 8 筆刪除，一次寫入）、每個人都過去一次、吃 3 次。
   過去和吃各多傳一次位置。倒數、菜單、彩帶都是自己算的，不用傳 */
{ const n = 11, k = '@一二三四五六七八九十', id = 'cparty' + 'z'.repeat(18), many = f => { const data = { ['chat/' + id]: { k, text: '字'.repeat(80), at } }; for (let i = 0; i < f; i++) data['made/m' + at.toString(36) + i] = null; return size(`event: patch\ndata: ${JSON.stringify({ path: '/', data })}\n\n`) + TLS + CHUNK; };
  const one = b => REPLY + n * b, most = n * one(many(8)) + n * 4 * one(move), plain = one(many(3)) + n * 4 * one(move);
  console.log(`\n線上派對：一則訊息加 8 份食物，每個收到的人 ${many(8)} bytes。11 個人的一場：一個人端 3 份、大家都過去吃 3 次，多 ${(plain / 1000).toFixed(0)} KB；11 個人都端 8 份，多 ${(most / 1000).toFixed(0)} KB（一天 360 MB 的 ${(most / DAY * 100).toFixed(2)}%）`); }

/* 種田（js/farm）：生長是自己算的，不用傳；只有按下去的那一次要傳 */
{ const n = 11, k = '@一二三四五六七八九十', send = data => REPLY + n * (size(`event: patch\ndata: ${JSON.stringify({ path: '/', data })}\n\n`) + TLS + CHUNK), f = `farms/${k}/`, sow = send({ [f + 'r0']: { c: 'millet', at }, [`water/${k}/r0`]: null }), water = send({ [`water/${k}/r0/${k}`]: at, [f + 'x']: 1234 }), reap = send({ [f + 'r0']: null, [f + 'b/millet']: 99, [`water/${k}/r0`]: null }), day = 20 * (6 * (sow + reap) + 12 * water);
  console.log(`\n種田（11 人在線，全部加起來）：播種 ${sow} bytes、澆水 ${water} bytes、收成 ${reap} bytes。20 塊田每天各種 6 壟、幫忙澆 12 次：${(day / 1e6).toFixed(1)} MB（一天 360 MB 的 ${(day / DAY * 100).toFixed(1)}%）`); }

/* 每次登入或重新整理，都要把整間民宿下載一次。帳號只會增加，所以估算有多少帳號時會變多大 */
const snapshot = (people, made, cells) => { const W = { people: {}, wallet: {}, levels: {}, names: {}, pets: {}, msgs: {}, made: {}, land: {}, notes: {}, chat: {}, farms: {}, plots: {}, water: {}, loot: {}, guest: {} }, who = i => '@' + String.fromCodePoint(0x4e00 + i) + '二三四五', me = JSON.parse(g.run('JSON.stringify(self(true))'));
  for (let i = 0; i < people; i++) { const k = who(i); W.people[k] = { ...me, at }; W.wallet[k] = { c: 1234, d: '2026-12-31', h: 2, p: 2 }; W.names[k] = k.slice(1); W.pets[k] = { o: 'leopard', p: { leopard: 1350, cat: 300 }, n: { leopard: '字'.repeat(5) }, s: { a: 9, b: 9, c: 9 } }; W.msgs[k] = '字'.repeat(20); for (const r of ['mama', 'lulu', 'afu']) W.levels[k + '_' + r] = { x: 1234, a: 3, b: 3, c: 3, d: 3 }; }
  /* 20 塊田都有人，每塊兩壟都有三個人澆過、8 則留言 */
  for (let i = 0; i < Math.min(20, people); i++) { const k = who(i), by = n => Object.fromEntries(Array.from({ length: n }, (_, j) => [who((i + j + 1) % people), 0])); W.plots['f' + i] = k; W.farms[k] = { p: i, q: 8, x: 123, o: 20819, h: 2, s: '字'.repeat(20), b: { rice: 12, greens: 12, yam: 12, millet: 12 }, r0: { c: 'greens', at }, r1: { c: 'millet', at } }; W.water[k] = {}; for (const r of ['r0', 'r1']) W.water[k][r] = Object.fromEntries(Object.keys(by(3)).map(w => [w, at])); W.guest[k] = Object.fromEntries(Object.keys(by(8)).map(w => [w, { t: '字'.repeat(20), s: 1, at }])); }
  for (let i = 0; i < made; i++) W.made['m' + at.toString(36) + i] = { t: 'chair', c: 1, k: who(i % people), x: 20, y: 20, px: 20, py: 20, by: who(i % people), at };
  for (let i = 0; i < cells; i++) W.land[`${i % 40}_${82 + (i / 40 | 0)}`] = { x: i % 40, y: 82, t: 1, by: who(i % people), at };
  for (let i = 0; i < 60; i++) W.chat['c' + at.toString(36) + i] = { k: who(i % people), text: '字'.repeat(20), at };
  return event('/', W); };
/* 兩塊空地全部蓋滿就是這麼多格，再多人也不會超過 */
const full = g.run('(()=>{let n=0;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)n+=landSpot(x,y);return n})()');
/* 背包和門牌：一棟 25 格的小屋、最大的一棟（120 格，連空格 600，每扇門都有門牌的情況不算）、門牌一塊 */
const bagOf = (cells, box) => JSON.stringify({ o: '110_30', n: '阿明的家', w: box / 5, h: 5, c: 'a'.repeat(cells) + '_'.repeat(box - cells), s: { d22: '阿明的家' }, at }), bagSizeOf = (cells, box) => size('"b0":,') + size(bagOf(cells, box)), plateSize = size(',"s":"一二三四五六七八九十"');
console.log(`\n登入時多下載：背包裡每棟小木屋 ${bagSizeOf(25, 25)} bytes，最大的一棟 ${bagSizeOf(120, 600)} bytes，門牌每塊最多 ${plateSize} bytes`);
console.log(`  30 個帳號各收 2 棟小木屋、掛 2 塊門牌：多 ${(30 * 2 * (bagSizeOf(25, 25) + plateSize) / 1000).toFixed(1)} KB；30 個帳號背包都塞滿最大的 10 棟：多 ${Math.round(300 * bagSizeOf(120, 600) / 1000)} KB`);
console.log(`整棟收或整棟蓋，每個線上的人要下載：25 格收 ${size(JSON.stringify(Object.fromEntries(Array.from({ length: 25 }, (_, i) => ['land/110_' + (20 + i), null])))) + bagSizeOf(25, 25)} bytes、蓋 ${25 * size(JSON.stringify({ 'land/110_30': { x: 110, y: 30, t: 10, by: '@一二三四五', at } }))} bytes`);
console.log('\n每次登入要下載（每人練 3 個角色）');
for (const [p, m, c] of [[11, 60, 600], [30, 150, 600], [100, 400, 600], [11, 60, 1500], [30, 150, full], [100, 400, full]]) { const b = snapshot(p, m, c); console.log(`${p} 個帳號、${m} 件家具、房子 ${c} 格\t${Math.round(b / 1000)} KB，一天登入 100 次用掉 ${(b * 100 / DAY * 100).toFixed(1)}%`); }
