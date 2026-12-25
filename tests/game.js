/* 不開瀏覽器就把整個遊戲跑起來：假的網頁元素、固定的時間和亂數，同樣的操作每次結果都一樣。
     const g = require('./game')();          載入 index.html 列出的全部檔案
     g.run('join("afu"); step(60); money')   在遊戲裡執行程式，可以直接用遊戲的變數和函式
   另外提供 join(角色)、step(幾格)，每格 1/30 秒。換 seed 就換一個開始時間和一組亂數。寫到雲端的東西都記在 g.writes，不會真的送出 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const scripts = html => [...html.matchAll(/<script src="(js\/[^"?]+)[^"]*"/g)].map(m => m[1]);

module.exports = function load({ sources, width = 375, height = 812, hash = false, seed = 0, host = 'localhost', search = '', cloud = '' } = {}) {
  sources ??= scripts(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')).map(f => ({ f, code: fs.readFileSync(path.join(ROOT, f), 'utf8') }));
  const ids = {}, writes = [], digest = crypto.createHash('sha1'), events = {};
  const pen = () => new Proxy({}, {
    get: (o, k) => k in o ? o[k] : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => { if (hash) digest.update(String(k) + a.map(x => typeof x === 'object' ? '#' : x).join()); },
    set: (o, k, v) => { o[k] = v; if (hash && typeof v !== 'object') digest.update(String(k) + v); return true; }
  });
  class El {
    constructor(tag = 'div') { Object.assign(this, { tagName: tag.toUpperCase(), children: [], childNodes: [], dataset: {}, attrs: {}, textContent: '', className: '', value: '', hidden: false, open: false, offsetWidth: 60, scrollHeight: 0, scrollTop: 0, clientHeight: 0, on: {} });
      this.style = { setProperty() {} }; this.classList = { add() {}, remove() {}, toggle() {} }; }
    get firstElementChild() { return this.children[0] ??= new El(); } get lastElementChild() { return this.children[1] ??= (this.firstElementChild, new El()); }
    append(...c) { this.children.push(...c); } before() {} after() {} replaceChildren(...c) { this.children = c; }
    setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(k, f) { (this.on[k] ??= []).push(f); }
    querySelector() { return this.kid ??= new El('canvas'); } querySelectorAll() { return []; } closest() { return new El('dialog'); }
    getContext() { return this.pen ??= pen(); } getBoundingClientRect() { return { left: 0, top: 0, right: width, bottom: height, width, height }; }
    showModal() { this.open = true; } close() { this.open = false; } focus() {} blur() {} remove() {} setPointerCapture() {}
  }
  const document = { hidden: false, activeElement: null, documentElement: new El(), getElementById: id => ids[id] ??= new El(), createElement: t => new El(t),
    querySelectorAll: () => [], querySelector: q => q === 'dialog[open]' ? Object.values(ids).find(e => e.open) || null : null, addEventListener() {} };
  const never = () => new Promise(() => {}), saved = {};
  const ctx = vm.createContext({ document, console, URLSearchParams, Image: class extends El {}, EventSource: class { addEventListener() {} close() {} }, fetch: never,
    localStorage: { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } }, location: { origin: 'http://test', hostname: host, search }, matchMedia: () => ({ matches: false }),
    innerWidth: width, innerHeight: height, performance: { now: () => 0 }, requestAnimationFrame() {}, setInterval() {}, setTimeout: () => 0, clearTimeout() {},
    addEventListener: (k, f) => (events[k] ??= []).push(f), record: (p, v) => writes.push([p, JSON.parse(JSON.stringify(v))]) });
  ctx.window = ctx.top = ctx;
  vm.runInContext('{let s=' + (20271231 + seed) + ';Math.random=()=>(s=s*16807%2147483647)/2147483647;let t=Date.UTC(2026,11,31,12)+' + seed * 36e5 + ';Date.now=()=>t;globalThis.pass=ms=>{t+=ms}}', ctx);
  for (const { f, code } of sources) vm.runInContext(cloud ? code.replace(/^const CLOUD=.*$/m, `const CLOUD={db:'${cloud}',key:'x'};`) : code, ctx, { filename: f });
  vm.runInContext(`put=async(p,v)=>record(p,v);commit=async m=>{for(const k in m)record('world/'+k,m[k])};
    function join(k){me=k;S=P[k]={x:DOOR[0]*T+8,y:DOOR[1]*T+10,dir:0,walk:0,c:''};playing=online=true;session=1;openPurse();hp=full();safe=clock+2;ui()}
    function step(n=1,draw=true){for(let i=0;i<n;i++){pass(1000/30);update(1/30);if(draw)render()}}`, ctx);
  return { run: code => vm.runInContext(code, ctx), writes, ids, events, picture: () => digest.copy().digest('hex') };
};
module.exports.scripts = scripts;
