/* 不開瀏覽器就把整個遊戲跑起來：假的網頁元素、固定的時間和亂數，同樣的操作每次結果都一樣。
     const g = require('./game')();          載入 index.html 列出的全部檔案
     g.run('join("afu"); step(60); money')   在遊戲裡執行程式，可以直接用遊戲的變數和函式
   另外提供 join(角色, 帳號)、step(幾格)，每格 1/30 秒。帳號不寫就用和角色同名的（WHO.mama 是 @馬馬），
   所以測試平常就在用中文帳號；等級的鍵用 LVL.mama（馬馬練馬馬）和 LVL.mama_lulu；想讓人和角色不同，寫 join('lulu','@阿明')。plain 是沒有 crypto.subtle 的瀏覽器。換 seed 就換一個開始時間和一組亂數。join 會當成已經看過加點畫面，要測自動打開就先寫 newcomer=true；也當成農會的任務都做完了，要從頭做就先寫 farmer=true；也當成成就都解過了，要測成就先寫 newfeats=true。寫到雲端的東西都記在 g.writes，不會真的送出。
   live 是本機伺服器的網址：這時候時間、亂數、連線都是真的，phone 是這支手機記住的東西（account.test.js 用） */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const scripts = html => [...html.matchAll(/<script src="(js\/[^"?]+)[^"]*"/g)].map(m => m[1]);

module.exports = function load({ sources, width = 375, height = 812, hash = false, seed = 0, host = 'localhost', search = '', cloud = '', plain = false, live = '', phone = {} } = {}) {
  sources ??= scripts(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')).map(f => ({ f, code: fs.readFileSync(path.join(ROOT, f), 'utf8') }));
  const ids = {}, writes = [], digest = crypto.createHash('sha1'), events = {};
  const pen = () => new Proxy({}, {
    get: (o, k) => k in o ? o[k] : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'createImageData' ? (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) : (...a) => { if (hash) digest.update(String(k) + a.map(x => typeof x === 'object' ? '#' : x).join()); },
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
    toDataURL() { return 'data:,'; } getContext() { return this.pen ??= pen(); } getBoundingClientRect() { return { left: 0, top: 0, right: width, bottom: height, width, height }; }
    showModal() { this.open = true; } close() { this.open = false; } focus() { document.activeElement = this; } blur() { if (document.activeElement === this) document.activeElement = null; } remove() {} scrollIntoView() {} setPointerCapture() {}
  }
  const document = { hidden: false, activeElement: null, documentElement: new El(), getElementById: id => ids[id] ??= new El(), createElement: t => new El(t),
    querySelectorAll: () => [], querySelector: q => { if (q === 'dialog[open]') for (const k in ids) if (ids[k].open) return ids[k]; return null; }, addEventListener() {} };
  const never = () => new Promise(() => {}), saved = phone, open = new Set(), timers = new Set();
  /* 真的連線：照規格讀伺服器送來的 event 和 data */
  class Stream {
    constructor(url) { this.on = {}; this.stop = new AbortController(); open.add(this); this.read(url).catch(() => {}).finally(() => { if (open.has(this) && this.onerror) this.onerror(); }); }
    addEventListener(k, f) { this.on[k] = f; } close() { open.delete(this); this.stop.abort(); }
    async read(url) { const r = await fetch(url, { headers: { Accept: 'text/event-stream' }, signal: this.stop.signal }), text = new TextDecoder(); let rest = '';
      for await (const part of r.body) { const all = (rest + text.decode(part, { stream: true })).split('\n\n'); rest = all.pop(); for (const m of all) { const [, k, data] = m.match(/^event: (.*)\ndata: ([^]*)$/); if (open.has(this) && this.on[k]) this.on[k]({ data }); } } }
  }
  const ctx = vm.createContext({ document, console, crypto: plain ? undefined : crypto.webcrypto, TextEncoder, URLSearchParams, Image: live ? class extends El { set src(v) { queueMicrotask(() => this.onload && this.onload()); } } : class extends El {}, EventSource: live ? Stream : class { addEventListener() {} close() {} }, fetch: live ? (...a) => fetch(...a) : never,
    localStorage: { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } }, location: { origin: live || 'http://test', hostname: host, search, reload() {} }, matchMedia: () => ({ matches: false }),
    innerWidth: width, innerHeight: height, performance: { now: () => 0 }, requestAnimationFrame() {}, setInterval() {}, setTimeout: live ? (f, ms) => { const t = setTimeout(f, ms); timers.add(t); return t; } : () => 0, clearTimeout: live ? clearTimeout : () => {},
    addEventListener: (k, f, first) => { const a = events[k] ??= []; f.first = !!first; a.splice(first ? a.filter(q => q.first).length : a.length, 0, f); }, /* 第三個參數是 true 的先跑，和瀏覽器一樣 */ record: (p, v) => writes.push([p, JSON.parse(JSON.stringify(v))]) });
  ctx.window = ctx.top = ctx;
  if (!live) vm.runInContext('{let s=' + (20271231 + seed) + ';Math.random=()=>(s=s*16807%2147483647)/2147483647;let t=Date.UTC(2026,11,31,12)+' + seed * 36e5 + ';Date.now=()=>t;globalThis.pass=ms=>{t+=ms}}', ctx);
  for (const { f, code } of sources) vm.runInContext(cloud ? code.replace(/^const CLOUD=.*$/m, `const CLOUD={db:'${cloud}',key:'x'};`) : code, ctx, { filename: f });
  if (!live) vm.runInContext(`put=async(p,v)=>record(p,v);patchAt=async(p,m)=>{for(const k in m)record((p?p+'/':'')+k,m[k])};
    /* NPC 的對話框：npcHeard 整段說了什麼、npcOpts 一直按到出現選項、npcChoose 選一個（開頭對就算） */
    globalThis.npcHeard=()=>npcTalk?npcTalk.all.map(l=>l.text).join(''):'';globalThis.npcOpts=()=>{for(let i=0;i<40&&npcTalk&&!npcTalk.asked;i++)$('npcTalk').onclick();return npcTalk?$('npcActs').children.map(b=>b.textContent).join():''};globalThis.npcChoose=s=>{npcOpts();const b=npcTalk&&$('npcActs').children.find(b=>b.textContent.startsWith(s));if(!b)throw Error('沒有選項：'+s);b.onclick()};
    var WX=WILD.x*T,WY=WILD.y*T; /* 史萊姆荒地是以前的院子往東、往南搬過去的：S.x=336+WX;S.y=560+WY */
    var WHO={},LVL={},newcomer=false,farmer=false,rankless=false,newfeats=false; /* newfeats 是 true 時成就從零開始；平常當成都解過了，才不會多跳卡片、多寫雲端 */ /* rankless 是 true 時還沒登記成農夫；平常當成已經是正式農夫，戰鬥才能升過 15 級 */ /* farmer 是 true 時，從農會的第一個任務開始；平常當成都做完了、有自己的田 */ /* newcomer 是 true 時，第一次有點數會自動打開加點畫面，和真的新玩家一樣 */
    if(typeof accountOf==='function'){for(const k of KEYS)WHO[k]=accountOf(CAST[k].n).k;W.names['@lulu']='LuLu';for(const k of KEYS){LVL[k]=levelKey(WHO[k],k);for(const r of KEYS)LVL[k+'_'+r]=levelKey(WHO[k],r)}}
    function join(r,k=WHO[r]){me=k;S=P[k]={x:DOOR[0]*T+8,y:DOOR[1]*T+10,dir:0,walk:0,c:'',r};if(typeof pointTaught==='function'&&!newcomer)store.set({points:{...store.get().points,[k]:1}});if(typeof featAll==='function'&&!newfeats){store.set({feats:{...store.get().feats,[k]:Object.fromEntries(featAll().map(q=>[q.id,1]))}});featSaving=true}if(typeof farmIn==='function'&&!farmer){const p=KEYS.indexOf(r);W.plots['f'+p]??=k;W.farms[k]??={p:W.plots['f'+p]===k?p:19,q:8,x:0,...(rankless?{}:{b:{farmlv:2}})};if(p>=0&&W.plots['f'+p]!==k)W.plots.f19=k}playing=online=true;session=1;openPurse();hp=full();safe=clock+2;ui()}
    function step(n=1,draw=true){for(let i=0;i<n;i++){pass(1000/30);update(1/30);if(draw)render()}}`, ctx);
  vm.runInContext(`/* 蓋房子的測試用的三種現成房子。landHouse 回傳 [橫, 直, 代號]；draftHouse 畫成草稿（不寫位置就找放得下的地方），回傳左上角；bagHouse 放一棟到背包 */
    var TEST_HOUSES=[[5,5,[[1,1],[3,1]]],[7,6,[[1,1],[5,1],[2,0],[4,0]]],[9,6,[[1,1],[3,1],[5,1],[7,1],[2,0],[6,0]]]];
    function landHouse(i,look,ground){const[w,h,wins]=TEST_HOUSES[i],a=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)a.push([x,y,x&&y&&x<w-1&&y<h-1?ground:y===h-1&&x===w>>1?20+look:wins.some(([c,front])=>c===x&&y===(front?h-1:0))?30+look:10+look]);return a}
    function draftHouse(i,x,y){if(!landPlan)landStart('wall');const[w,h]=TEST_HOUSES[i],cells=landHouse(i,0,0);if(x===undefined)[x,y]=landRoom({w,h,cells});for(const[a,b,t]of cells)if(landSpot(x+a,y+b))landPlan.cells.set(landId(x+a,y+b),{x:x+a,y:y+b,t});landRefresh();return[x,y]}
    function bagHouse(i,id='b0'){(W.bags[me]??={})[id]={o:'5_90',at:1,...bagWrap(landHouse(i,0,0))}}`, ctx);
  return { run: code => vm.runInContext(code, ctx), writes, ids, events, picture: () => digest.copy().digest('hex'), phone: saved, close() { for (const e of [...open]) e.close(); timers.forEach(clearTimeout); } };
};
module.exports.scripts = scripts;
