/* 坐船：湖和岸、上下船、不能躲怪，還有好幾支手機一起玩時畫面一不一樣。
   後半段每支手機各跑一份完整的遊戲，中間用假的雲端（有延遲、會斷線、時鐘不一樣）互相傳位置 */
'use strict';
const crypto = require('crypto'), load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
/* 測試裡用角色代號稱呼每個人（mama 就是扮成馬馬的帳號 @馬馬），真正的代號在 WHO */
const WHO = JSON.parse(load().run('JSON.stringify(WHO)'));
const HEAD = "globalThis.who=k=>KEYS.find(r=>WHO[r]===k)||k;globalThis.pier=()=>{S.b=null;S.x=576;S.y=384;hurtAt=-99};globalThis.sail=(x,y,s=1)=>{joy.x=x;joy.y=y;step(Math.round(s*30),false);joy.x=joy.y=0};globalThis.words=()=>$('toast').textContent;";
const game = (k = 'mama', o) => { const g = load(o); g.run(`${HEAD}join('${k}');pier();step(2)`); return g; };

/* ── 地圖 ── */
function map() {
  const g = game(), r = g.run;
  /* 雲端存的是座標，民宿和空地（x 小於 42）一格都不能變。碼頭三排是唯一加上去的地方，先當成水再比 */
  const old = r('(()=>{const a=[];for(let y=0;y<MH;y++)for(let x=0;x<LODGE;x++)a.push(floor[at(x,y)]===10?6:floor[at(x,y)]);return a.join()})()');
  t('原本的地圖一格都沒變', crypto.createHash('sha1').update(old).digest('hex'), '525f7a13c4f1f7917fefe4cb133d08ba4268cbdd'); t('地圖大小', r('[LODGE,MW,MH].join()'), '42,108,76');
  t('民宿碼頭走得到', r('walk(35,23)&&walk(36,25)&&!solid[at(35,24)]')); t('民宿以外的地面都走不到', r('(()=>{for(let y=0;y<MH;y++)for(let x=LODGE;x<MW;x++)if(walk(x,y))return x+","+y;return ""})()'), '');
  t('碼頭上不能放家具', r("problem(F.sofa,35,23,F.sofa)!==''") || r("problem.length>=0&&!!problem(F.sofa,35,23)"));
  /* 每個景點都開得到，而且從那裡回得了家 */
  t('景點都在同一片水上', r('SIGHTS.filter(s=>{const m=boatWay();for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(m[at(x,y)]<65535&&Math.hypot(x-s.at[0],y-s.at[1])<s.far)return false;return true}).map(s=>s.id).join()'), '');
  t('介紹不會同時搶著跳', r('SIGHTS.every((a,i)=>SIGHTS.every((b,j)=>i===j||Math.hypot(a.at[0]-b.at[0],a.at[1]-b.at[1])>=a.far+b.far))'));
  t('船停的地方開得動', r('BOATS.every(b=>boatFits(...b.dock)&&boatByPier(b))'));
  /* 空船從湖上任何一個角落都回得來 */
  t('空船都回得了家', r(`(()=>{const m=boatWay(),lost=[];for(let i=0;i<MW*MH;i+=37){if(m[i]===65535)continue;const b=BOATS[i%2];b.x=(i%MW+.5)*T;b.y=((i/MW|0)+.5)*T;let s=0;while(!boatDocked(b)&&s++<1500)boatHome(b,1/30);if(!boatDocked(b))lost.push(i)}return lost.join()})()`), '');
}
/* ── 台詞 ── */
function words() {
  const r = game().run, clean = "s=>typeof s==='string'&&s.trim()!==''&&s.length<=40&&!/[{}]|undefined|(?<!其)他|她/.test(s)";
  for (const q of ['CAPTAIN', 'RIDER', 'EGG_TALK']) t(q + ' 每個角色都有', r(`KEYS.filter(k=>!(${q}[k]&&${q}[k].length>=2&&${q}[k].every(${clean}))).join()+Object.keys(${q}).filter(k=>!CAST[k]).join()`), '');
  t('專屬對白的角色都存在', r(`Object.keys(BOAT_DUET).filter(q=>{const a=q.split(' ');return a.length!==2||a[0]===a[1]||!a.every(k=>CAST[k])}).join()`), '');
  t('專屬對白', r(`[...Object.values(BOAT_DUET),...BOAT_TWINS].flat().filter(s=>!/^[ab]:/.test(s)||!(${clean})(s.slice(2))).join()`), '');
  t('景點介紹', r(`SIGHTS.filter(s=>![s.n,s.first,...s.again].every(x=>x&&!/undefined|他|她/.test(x))).map(s=>s.id).join()`), '');
  t('每種組合都聊得起來', r(`(()=>{const f=${clean},wrong=[];for(const a of KEYS)for(const b of KEYS)for(let s=0;s<40;s++){const l=boatTalk([a,b,'afu'],s*7919);if(!l.length||!l.every(([i,x])=>i>=0&&i<3&&f(x)))wrong.push(a+b+s)}return wrong.slice(0,5).join()})()`), '');
}
/* ── 一個人 ── */
async function alone() {
  for (const who of ['mama', 'lulu']) {
    const g = game('mama'), r = g.run; if (who !== 'mama') r(`changeRole('${who}');pier();step()`); const as = `扮成 ${who}：`;
    t(as + '碼頭上的按鈕', r("$('act').textContent"), '坐船'); r('S.y=300;step()'); t(as + '離開碼頭就沒有', r("near&&'boat' in near||false"), false); t(as + '不在碼頭不能上船', r('boatBoard(0)'), false);
    r('pier();hurtAt=clock-2;'); t(as + '剛受傷不能上船', r('boatBoard(0)'), false); t(as + '有說要等幾秒', r('words()').includes('秒後再上船')); r('hurtAt=clock-5.1;step()'); t(as + '五秒後可以', r('interact();!!S.b'));
    t(as + '是船長', r('BOATS[S.b.n].crew[0]===me&&words().includes("船長")')); t(as + '傳出去的樣子', /^[01]1[a-p]$/.test(r('boatSelf(true).b'))); t(as + '離開時傳碼頭', r("JSON.stringify([self(false).b,floor[at(self(false).x/T|0,self(false).y/T|0)]])"), '[null,10]');
    /* 亂開三分鐘：不會上岸、不會撞進碼頭，沒有賺到錢和經驗，也沒有被咬 */
    r('money=100;globalThis.dry=0;globalThis.far=0;for(let i=0;i<180;i++){const a=Math.random()*6.283;joy.x=Math.cos(a);joy.y=Math.sin(a);for(let j=0;j<30;j++){step(1,false);const b=BOATS[S.b.n];if(!boatFits(b.x,b.y))dry++;far=Math.max(far,b.x)}}joy.x=joy.y=0');
    t(as + '不會開上岸', r('dry'), 0); t(as + '開得出去', r('far>900')); t(as + '不會賺錢', r('money'), 100); t(as + '沒有經驗', r('Object.values(growing).reduce((n,m)=>n+m.more,0)'), 0);
    t(as + '不在戶外也不在空地', r('outdoors()||onLand()'), false);
    r('hp=full()/2;safe=0;hurtAt=-99;globalThis.was=hp;for(const o of herd())hurt(o)'); t(as + '不會被咬', r('hp===was'));
    r('for(const o of herd()){o.x=S.x;o.y=S.y;strike(o,999)}'); t(as + '打不到史萊姆', r('money+Object.keys(wounds).length'), 100);
    r('ready=[0,0,0];casts=0;cast()'); t(as + '不能放招', r('casts'), 0); r('hp=full()/2;globalThis.was=hp;step(30,false)'); t(as + '回血照戶外的速度', r('Math.abs((hp-was)/full()-.04)<.004'));
    /* 離碼頭太遠不能直接下船 */
    r('BOATS[S.b.n].x=81*T;BOATS[S.b.n].y=49*T;step(2)'); t(as + '湖中央的按鈕', r("$('act').textContent+boatReady()"), '下船false'); r('interact()'); t(as + '跳出選單', r("$('boatMenu').open&&!!S.b"));
    r("$('boatActs').children[0].onclick()"); t(as + '請船家載回去', r("!S.b&&onPier()&&!$('boatMenu').open"));
    r('step(30*40,false)'); t(as + '空船自己回來', r('BOATS.every(boatDocked)'));
    r('pier();step();interact();step(2)'); t(as + '靠碼頭可以下船', r("$('act').textContent+boatReady()"), '下船true'); r('interact()'); t(as + '下在碼頭上', r('!S.b&&onPier()&&!block(S.x,S.y)'));
    r('pier();boatBoard(1);S.z=true;deadAt=clock;step(2)'); t(as + '倒下就不在船上', r('!S.b')); r('step(170,false)'); t(as + '在玄關醒來', r('!S.z&&!lakeSpot(S.x,S.y)'));
    /* 船上不能動家具和房子 */
    r("pier();boatBoard(0);money=999;W.made={};layout();tryOut('chair',2)"); t(as + '不能擺家具', r('!!C'), false); r('landStart&&landStart(1)'); t(as + '不能蓋房子', r('!!landPlan'), false);
  }
  /* 碼頭上站滿人時，還是按得到坐船；正對著人就是聊聊 */
  { const h = game(), q = h.run; q("for(const[k,x,y]of[['afu',588,384],['lulu',566,396],['alu',590,400]])P[WHO[k]]={r:k,x,y,tx:x,ty:y,dir:0,walk:0,on:true,at:srv(),v:20};pier();S.dir=0;step()"); t('人很多也能坐船', q("$('act').textContent"), '坐船'); q('S.dir=2;step()'); t('正對著人就是聊聊', q("$('act').textContent"), '聊聊'); }
  /* 景點：第一次有紀錄，只存在這支裝置，每個人分開記 */
  const g = game(), r = g.run; r('boatBoard(0)');
  for (const id of r('SIGHTS.map(s=>s.id).join()').split(',')) { r(`{const s=SIGHTS.find(s=>s.id==='${id}'),b=BOATS[0];let best=99;for(let y=0;y<MH;y++)for(let x=LODGE;x<MW;x++){const d=Math.hypot(x+.5-s.at[0],y+.5-s.at[1]);if(boatWay()[at(x,y)]<65535&&d<best){best=d;b.x=(x+.5)*T;b.y=(y+.5)*T}}}step(2)`); t('介紹 ' + id, r(`$('sightName').textContent===SIGHTS.find(s=>s.id==='${id}').n&&!$('sight').hidden&&!!sightsSeen()['${id}']`)); }
  t('全部逛完', r("$('sightNew').textContent===SIGHTS_DONE")); t('紀錄不會傳到雲端', g.writes.some(([p, v]) => JSON.stringify([p, v]).includes('sights')), false); t('換人就重新算', r("(()=>{const k=me;me=WHO.afu;const n=Object.keys(sightsSeen()).length;me=k;return n})()"), 0);
  r('step(300,false)'); t('介紹會自己收起來', r("$('sight').hidden"));
  /* 茶葉蛋 */
  r('BOATS[0].x=62.3*T;BOATS[0].y=60.4*T;money=12;step(2)'); t('蛋攤的按鈕', r("$('act').textContent"), '買茶葉蛋'); await r('buyEgg()'); t('花五枚', r('money'), 7); t('別人看得到', r("/^~egg\\.[01][a-z0-9]{3}$/.test(talked)")); r('step(120,false)'); await r('buyEgg()'); r('step(120,false)'); await r('buyEgg()'); t('錢不夠買不了', r('money'), 2);
  r("P[WHO.afu]={r:'afu',x:9,y:9,tx:9,ty:9,dir:0,walk:0,on:true,at:srv(),v:20,e:''};W.people[WHO.afu]={r:'afu',x:9,y:9,d:0,on:true,s:1,at:srv(),e:'~egg.1ab'};crowd(WHO.afu)"); t('別人買蛋會說話', r('!!BUB[WHO.afu]&&BUB[WHO.afu].until>clock'));
  /* 重新進來 */
  for (const [name, x, y, pier] of [['湖中央', 1300, 780, true], ['露台外的水', 500, 440, true], ['對岸', 1700, 60, true], ['客廳', 336, 200, false]]) {
    const h = load(), q = h.run; q(`${HEAD}read=async()=>null;listen=()=>first();W.people[WHO.mama]={r:'mama',x:${x},y:${y},d:0,on:false,s:5,at:srv(),b:'01a'}`); await q("enter(WHO.mama)"); t('重新進來：' + name, q('onPier()'), pier); t('不會在水上：' + name, q('lakeSpot(S.x,S.y)||!!S.b'), false); }
  /* 回首頁 */
  { const h = game('mama'), q = h.run; q('boatBoard(0);sail(1,.1,6)'); t('開出去了', q('BOATS[0].x>700')); await q('homeWrite()'); const m = h.writes.filter(([p]) => p === 'world/people/' + WHO.mama).pop()[1]; t('回首頁存的是碼頭', [m.on, m.b, q(`floor[at(${m.x}/T|0,${m.y}/T|0)]`)].join(), 'false,,10'); q('bodySave()'); t('身體狀況存得起來', q('store.get().body[WHO.mama].hp>0')); }
  /* 號碼牌的格式和奇怪的資料 */
  t('看得懂', r("JSON.stringify([boatRead('03'),boatRead('112p')])"), '[{"n":0,"t":3,"h":-1},{"n":1,"t":12,"h":15}]'); t('亂寫的不理', r("['','21a','00','01q','0','01aa',3,null,{},'0 1','01234'].map(boatRead).every(v=>v===null)"));
  t('代號可以是中文', r("(()=>{const T0=srv();for(const[k,b]of[['@小明','02'],['@阿花','02'],['@z','01b']]){P[k]={x:0,y:0,tx:0,ty:0,on:true,at:T0};W.people[k]={x:0,y:0,on:true,at:T0,b}}S.b=null;const a=boatCrew(0).join();for(const k of['@小明','@阿花','@z']){delete P[k];delete W.people[k]}return a})()"), ['@z', ...['@小明', '@阿花'].sort()].join());
}

/* ── 好幾支手機 ── */
class Net {
  constructor(ks, { lag = 120, skew = {} } = {}) { this.now = 0; this.lag = lag; this.queue = []; this.cloud = {}; this.sent = {}; this.phones = {};
    for (const k of ks) { const g = game(k); g.run(`performance.now=Date.now;pass(${skew[k] || 0})`); this.base ??= g.run('Date.now()') - (skew[k] || 0); g.read = g.writes.length; this.phones[k] = g; this.sent[k] = 0; } }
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
}
const CREW = 'BOATS.map(b=>b.crew.map(who).join("+")).join()';
async function ride() {
  const w = new Net(['mama', 'afu', 'lulu', 'gage', 'alu'], { skew: { afu: 7000, lulu: -4000 } }); await w.tick(1);
  for (const [k, say] of [['mama', '船長'], ['afu', '在開船'], ['lulu', '在開船'], ['gage', '在開船']]) { t(k + ' 上船', w.on(k, 'boatBoard(0)')); t(k + ' 的提示', w.on(k, 'words()').includes(say)); await w.tick(.5); }
  t('先上的開船，後面照順序坐', w.same('大家看到的座位', CREW), 'mama+afu+lulu+gage,'); t('滿了不能上', w.on('alu', 'boatBoard(0)'), false); t('滿了的提示', w.on('alu', 'boatSay(0)').includes('坐滿')); t('另一艘可以', w.on('alu', "boatSay(1).includes('空船')"));
  t('有寫誰在開', w.on('alu', "(()=>{const c=BOATS[0].crew;BOATS[0].crew=c.slice(0,2);const s=boatSay(0);BOATS[0].crew=c;return s})()"), '花生號：馬馬在開，還有 2 個位子');
  /* 開出去：每個人看到的船、坐的位子都一樣，移動時不會跳 */
  let jump = 0, last = null; const from = { ...w.sent }, t0 = w.now; w.on('mama', 'joy.x=1;joy.y=.12');
  await w.tick(8, () => { const [x, y] = JSON.parse(w.on('gage', 'JSON.stringify([BOATS[0].x,BOATS[0].y])')); if (last) jump = Math.max(jump, Math.hypot(x - last[0], y - last[1])); last = [x, y]; });
  t('別人看也開出去了', w.see('BOATS[0].x>1000').every(Boolean)); w.close2('開船時大家的畫面差不多', 60); t(`別人看不會跳（最多 ${jump.toFixed(1)} 點）`, jump < 9); t('乘客跟著船', w.see('Math.hypot(P[WHO.lulu].x-BOATS[0].x,P[WHO.lulu].y-BOATS[0].y)<30&&Math.hypot(P[WHO.mama].x-BOATS[0].x,P[WHO.mama].y-BOATS[0].y)<30').every(Boolean));
  t('乘客幾乎不用傳', ['afu', 'lulu', 'gage'].every(k => w.sent[k] - from[k] <= 2)); t('船長照原本的速度傳', w.sent.mama - from.mama <= (w.now - t0) / w.on('mama', 'gap()') + 2);
  w.on('mama', 'joy.x=joy.y=0'); await w.tick(5); w.close2('停下來就完全一樣', 1.5); t('船上聊天大家看到一樣', w.see("BUB[WHO.mama]&&BUB[WHO.mama].e?1:0").every((v, i, a) => v === a[0]));
  /* 船長在湖中央下船：下一位從原地接手 */
  const at0 = JSON.parse(w.on('gage', 'JSON.stringify([BOATS[0].x,BOATS[0].y])')); w.on('mama', "boatOff('')"); await w.tick(1.5); t('下一位接手', w.same('換人後的座位', CREW), 'afu+lulu+gage,'); t('接手的人有提示', w.on('afu', "words()").includes('船長'));
  const at1 = JSON.parse(w.on('gage', 'JSON.stringify([BOATS[0].x,BOATS[0].y])')); t('船沒有跳走', Math.hypot(at0[0] - at1[0], at0[1] - at1[1]) < 6); t('下船的人在碼頭', w.see('P[WHO.mama].x<592&&P[WHO.mama].x>560').every(Boolean)); w.on('afu', 'joy.x=-1'); await w.tick(4); t('新船長開得動', w.see(`Math.abs(BOATS[0].x-${at1[0]})>120`).every(Boolean)); w.on('afu', 'joy.x=0'); await w.tick(4); w.close2('換人後停下來一樣', 1.5);
  /* 船長突然斷線：十幾秒後換人；斷線的人回來排到最後 */
  w.cut('afu'); await w.tick(17); t('斷線後換下一位', w.same('斷線後的座位', CREW), 'lulu+gage,'); w.on('lulu', 'joy.y=-1'); await w.tick(3); w.on('lulu', 'joy.y=0'); w.back('afu'); await w.tick(4); t('回來的人排到最後', w.same('回來後的座位', CREW), 'lulu+gage+afu,'); w.close2('回來後位置一樣', 1.5);
  /* 船長關掉網頁；大家都下船後空船回碼頭 */
  w.close('lulu'); await w.tick(1.5); t('關網頁馬上換人', w.same('關網頁後的座位', CREW), 'gage+afu,'); t('關網頁的人不在水上', w.see('!lakeSpot(P[WHO.lulu].x,P[WHO.lulu].y)').every(Boolean));
  w.on('gage', "boatOff('')"); w.on('afu', "boatOff('')"); await w.tick(1); t('全部下船', w.same('空船', CREW), ','); await w.tick(45); t('大家看到的船都回碼頭了', w.see('BOATS.every(boatDocked)').every(Boolean)); t('沒有人在水上', w.see('Object.keys(P).every(k=>!lakeSpot(P[k].x,P[k].y))').every(Boolean));
}
/* 同時搶位子 */
async function race() {
  const w = new Net(['mama', 'afu', 'lulu', 'gage', 'alu', 'ange'], { lag: 400 }); await w.tick(1);
  w.on('mama', 'boatBoard(0)'); w.on('afu', 'boatBoard(0)'); t('當下都以為自己是船長', w.on('mama', 'who(BOATS[0].crew[0])') + w.on('afu', 'who(BOATS[0].crew[0])'), 'mamaafu'); await w.tick(2);
  t('最後只有一位船長', w.same('搶完的座位', CREW), 'afu+mama,'); w.close2('搶完位置一樣', 1.5);
  for (const k of ['lulu', 'gage', 'alu', 'ange']) w.on(k, 'boatBoard(0)'); await w.tick(3); const crew = w.same('四個人搶兩個位子', CREW); t('剛好坐滿', crew, 'afu+mama+lulu+gage,'); t('沒搶到的人在碼頭上', ['alu', 'ange'].every(k => w.on(k, '!S.b&&onPier()')) && w.see('!lakeSpot(P[WHO.alu].x,P[WHO.alu].y)&&!lakeSpot(P[WHO.ange].x,P[WHO.ange].y)').every(Boolean)); t('有告訴沒搶到的人', w.on('alu', 'words()').includes('坐滿'));
  /* 兩艘船一起開，在湖上碰到也不會疊在一起太久 */
  w.on('alu', 'boatBoard(1)'); await w.tick(1); w.on('afu', 'joy.x=1'); w.on('alu', 'joy.x=1'); await w.tick(6); w.on('afu', 'joy.x=0'); w.on('alu', 'joy.x=0'); await w.tick(5); w.close2('兩艘船都一樣', 1.5); t('兩艘船沒有疊住', w.on('afu', 'Math.hypot(BOATS[0].x-BOATS[1].x,BOATS[0].y-BOATS[1].y)>40')); t('船都在水上', w.see('BOATS.every(b=>boatFits(b.x,b.y))').every(Boolean));
  /* 船長一個人在船上短暫斷線：船還是他的 */
  w.cut('alu'); await w.tick(18); t('一個人斷線，別人看到空船', w.on('gage', 'BOATS[1].crew.length'), 0); w.back('alu'); await w.tick(3); t('回來後還在開', w.same('單人回來', CREW), 'afu+mama+lulu+gage,alu'); await w.tick(2); w.close2('單人回來位置一樣', 2);
}
/* 切到別的 App 幾秒再回來：別人馬上接手，回來的人坐最後一位 */
async function pause() {
  const w = new Net(['mama', 'afu', 'lulu']); await w.tick(1); w.on('mama', 'boatBoard(0)'); await w.tick(.5); w.on('afu', 'boatBoard(0)'); await w.tick(1); const g = w.phones.mama;
  w.close('mama'); await w.tick(5); t('切走就換人', w.same('切走後的座位', CREW), 'afu,'); g.gone = false; g.run('pass(5000);sentAt=-1e9'); for (const j in w.cloud) w.give('mama', j); await w.tick(2); t('回來坐最後一位', w.same('切回來的座位', CREW), 'afu+mama,'); w.close2('切回來位置一樣', 1.5);
}
/* 扮成別的角色時也一樣：座位看人，說話看角色 */
async function roles() {
  const w = new Net(['mama', 'afu']); w.on('mama', "changeRole('lulu');pier()"); w.on('afu', "changeRole('lulu');pier()"); await w.tick(1); w.on('mama', 'boatBoard(1)'); await w.tick(.5); w.on('afu', 'boatBoard(1)'); await w.tick(.5);
  t('同一個角色兩個人', w.same('座位看人', CREW), ',mama+afu'); w.on('mama', "changeRole('gage')"); await w.tick(1); t('船上換角色不影響座位', w.same('換角色後', CREW), ',mama+afu'); t('長相跟著換', w.see("roleOf(WHO.mama)").every(v => v === 'gage')); t('名字有寫角色', w.on('afu', 'boatSay(1)').includes('馬馬（嘎哥）'));
}
(async () => { for (const [name, f] of [['地圖', map], ['台詞', words], ['一個人', alone], ['一起坐', ride], ['搶位子', race], ['切走', pause], ['換角色', roles]]) try { await f(); } catch (e) { bad++; console.log('✗ ' + name, e.stack.split('\n').slice(0, 5).join('\n')); } console.log(`坐船 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0; })();
