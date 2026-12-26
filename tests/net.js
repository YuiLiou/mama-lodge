/* 好幾支手機一起玩：每支各跑一份完整的遊戲，中間用假的雲端（有延遲、會斷線、時鐘不一樣）互相傳位置。
   boat.test.js 和 map.test.js 共用。net(t) 給檢查用的 t，回傳 Net */
'use strict';
const load = require('./game');
/* 測試裡用角色代號稱呼每個人（mama 就是扮成馬馬的帳號 @馬馬），真正的代號在 WHO */
const WHO = JSON.parse(load().run('JSON.stringify(WHO)'));
const HEAD = "globalThis.who=k=>KEYS.find(r=>WHO[r]===k)||k;globalThis.pier=()=>{S.b=null;S.x=576;S.y=384;hurtAt=-99};globalThis.sail=(x,y,s=1)=>{joy.x=x;joy.y=y;step(Math.round(s*30),false);joy.x=joy.y=0};globalThis.words=()=>$('toast').textContent;";
/* 天氣固定成晴天：假的網頁分不出提示還在不在，換天氣的提示會蓋掉要檢查的那句 */
const game = (k = 'mama', o) => { const g = load(o); g.run(`${HEAD}skyFix('clear');join('${k}');pier();step(2)`); return g; };

const net = t => class Net {
  constructor(ks, { lag = 120, skew = {} } = {}) { this.now = 0; this.lag = lag; this.queue = []; this.cloud = {}; this.sent = {}; this.phones = {};
    for (const k of ks) { const g = game(k); g.run(`performance.now=Date.now;pass(${skew[k] || 0})`); this.base ??= g.run('Date.now()') - (skew[k] || 0); g.read = g.writes.length; this.phones[k] = g; this.sent[k] = 0; } }
  /* 玩到一半才進來的人：place 是上次離開的位置（不寫就在碼頭），一進來就拿到雲端現在的樣子 */
  add(k, sources) { const g = game(k, sources && { sources }); g.run(`performance.now=Date.now;pass(${this.now}+${this.base}-Date.now())`); g.run('for(const b of BOATS){b.x=b.dock[0];b.y=b.dock[1];b.goal=undefined}'); g.read = g.writes.length; this.phones[k] = g; this.sent[k] = 0; for (const j in this.cloud) if (j !== k) this.give(k, j); return g; }
  on(k, code) { return this.phones[k].run(code); }
  async tick(sec, watch) { for (let i = 0; i < sec * 30; i++) { this.now += 1000 / 30;
    for (const k in this.phones) { const g = this.phones[k]; if (g.gone) continue; g.run('step(1,false)'); await null; await null; await null;
      for (; g.read < g.writes.length; g.read++) { const [p, v] = g.writes[g.read]; if (p !== 'world/people/' + WHO[k] || g.cut) continue; this.sent[k]++; this.queue.push({ due: this.now + this.lag, k, v: { ...v, at: Math.round(this.base + this.now) } }); } }
    while (this.queue.length && this.queue[0].due <= this.now) { const { k, v } = this.queue.shift(); this.cloud[k] = v; for (const j in this.phones) this.give(j, k); }
    watch && watch(); } }
  give(j, k) { const g = this.phones[j]; if (!g.cut && !g.gone) g.run(`W.people['${WHO[k]}']=${JSON.stringify(this.cloud[k])};crowd('${WHO[k]}')`); }
  cut(k) { this.phones[k].cut = true; } back(k) { this.phones[k].cut = false; for (const j in this.cloud) this.give(k, j); }
  /* 關掉網頁：最後送一筆離線 */
  close(k) { const g = this.phones[k], v = JSON.parse(g.run('JSON.stringify(self(false))')); g.gone = true; this.queue.push({ due: this.now + this.lag, k, v: { ...v, at: Math.round(this.base + this.now) } }); }
  see(code, but = []) { return Object.keys(this.phones).filter(k => !this.phones[k].gone && !this.phones[k].cut && !but.includes(k)).map(k => this.on(k, code)); }
  same(name, code) { const a = this.see(code); t(name, new Set(a).size === 1 ? 'same' : a.join(' | '), 'same'); return a[0]; }
  close2(name, most) { const a = this.see('JSON.stringify(BOATS.map(b=>[b.x,b.y]))').map(s => JSON.parse(s)); let d = 0; for (const p of a) for (const q of a) for (const i of [0, 1]) d = Math.max(d, Math.hypot(p[i][0] - q[i][0], p[i][1] - q[i][1])); t(`${name}（差 ${d.toFixed(1)}）`, d <= most); }
};
module.exports = { WHO, HEAD, game, net };
