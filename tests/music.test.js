/* 音樂：先檢查三首曲譜，再用假的 AudioContext 把排程跑好幾分鐘，看有沒有漏拍、重複、節點一直累積 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const near = (name, got, want, gap) => { n++; if (!(Math.abs(got - want) <= gap)) { bad++; console.log('✗', name, got, '離', want, '太遠'); } };

/* ── 曲譜 ── */
const plain = load(), songs = JSON.parse(plain.run('JSON.stringify(["home","night","yard"].map(id=>({id,every:SONGS[id].every,...songScore(id)})))'));
const sum = s => s.split(' ').reduce((a, q) => a + +q.split(':')[1], 0), pc = m => m % 12;
const RANGE = { lead: [67, 86], comp: [54, 72], pad: [55, 72], bass: [40, 55] }; /* 各聲部的合理音域（MIDI 編號，60 是中央 C） */
for (const q of songs) {
  t(q.id + ' 至少 16 小節', q.bars.length >= 16); t(q.id + ' 長度', q.len, q.bars.length * 16);
  t(q.id + ' 有 A、B 段', ['A', 'B'].every(k => q.bars.some(b => b.name[0] === k)));
  q.bars.forEach((b, i) => {
    for (const k of ['lead', 'bass', 'comp']) t(`${q.id} 第 ${i + 1} 小節的 ${k} 剛好 16 格`, sum(b[k]), 16);
    if (b.beat !== undefined) t(`${q.id} 第 ${i + 1} 小節的節奏剛好 16 格`, b.beat.length, 16);
  });
  const need = q.id === 'yard' ? ['lead', 'comp', 'bass', 'beat'] : ['lead', 'comp', 'pad', 'bass'];
  for (const k of need) t(`${q.id} 每 8 小節都有 ${k}`, Array.from({ length: q.bars.length / 8 }, (_, i) => q.ev.some(e => e.part === k && e.s >= i * 128 && e.s < i * 128 + 128)).every(Boolean));
  t(q.id + ' 照時間排好', q.ev.every((e, i) => !i || e.at >= q.ev[i - 1].at)); t(q.id + ' 從第一拍開始', q.ev[0].at, 0);
  t(q.id + ' 沒有音超過結尾', q.ev.every(e => (!e.v || e.at + e.dur <= q.len + 1e-9) && e.at < q.len && e.dur > 0));
  t(q.id + ' 拍點和小節線沒有被搖擺移走', q.ev.every(e => e.s % q.every !== 0 || Math.abs(e.at - e.s) < 1e-9));
  const tones = q.ev.filter(e => e.v);
  for (const e of tones) { const [lo, hi] = RANGE[e.part]; if (e.m < lo || e.m > hi) t(`${q.id} ${e.part} 第 ${e.s} 格的音域`, e.m); near(`${q.id} 音高`, 69 + 12 * Math.log2(e.f / 440), e.m, 1e-6); }
  /* 主旋律一拍以上的長音要在和弦裡 */
  const long = tones.filter(e => e.part === 'lead' && e.len >= 4);
  for (const e of long) { const b = q.bars[e.s / 16 | 0], c = b.chords[(e.s % 16) / (16 / b.chords.length) | 0]; t(`${q.id} 第 ${(e.s / 16 | 0) + 1} 小節的長音 ${e.m} 在和弦裡`, c.some(m => pc(m) === pc(e.m))); }
  /* 同時響半拍以上的兩個音，不能只差半音或小九度 */
  for (const a of tones) for (const b of tones) if (b.m > a.m && (b.m - a.m) % 12 === 1 && b.m - a.m < 14) { const over = Math.min(a.s + a.len, b.s + b.len) - Math.max(a.s, b.s); if (over >= 2) t(`${q.id} 第 ${a.s} 格 ${a.part} ${a.m} 和 ${b.part} ${b.m} 打架`, over); }
  /* 同一條旋律不會自己疊在一起 */
  for (const k of ['lead', 'bass']) { const a = tones.filter(e => e.part === k); t(`${q.id} ${k} 一次一個音`, a.every((e, i) => !i || a[i - 1].at + a[i - 1].dur <= e.at + 1e-9)); }
}
t('深夜最慢、戶外最快', songs[1].step > songs[0].step && songs[0].step > songs[2].step);

/* ── 沒有 Web Audio 的環境 ── */
plain.run('join("afu")'); for (const f of plain.events.pointerup) f({}); plain.run('MUSIC.sync();MUSIC.tick();toggleMusic();toggleMusic();step(5)');
t('沒有 Web Audio 不出錯，也不顯示按鈕', plain.run("MUSIC.state.ctx===null&&$('musicBtn').hidden"));

/* ── 假的 AudioContext ── 時間自己推，記下每個音什麼時候響 */
function stage(saved = {}, opt = {}) {
  const g = load(), log = { notes: [], live: 0, most: 0, late: 0, made: 0, ctxs: [] }, timers = new Map(); let id = 0, time = 0;
  class Param { constructor(v = 0) { this.value = v; this.goal = v; } setValueAtTime(v) { if (!Number.isFinite(v)) throw Error('壞掉的數值'); this.goal = v; return this; }
    linearRampToValueAtTime(v, at) { if (!Number.isFinite(v + at)) throw Error('壞掉的數值'); this.goal = v; return this; } setTargetAtTime(v, at, s) { if (!Number.isFinite(v + at) || !(s > 0)) throw Error('壞掉的數值'); this.goal = v; return this; } cancelScheduledValues() { return this; } }
  class Node { constructor(c) { this.c = c; this.to = new Set(); for (const k of ['gain', 'frequency', 'Q', 'delayTime']) this[k] = new Param(); } connect(x) { this.to.add(x); return x; } disconnect() { this.to.clear(); } }
  class Source extends Node { setPeriodicWave() {} start(at) { if (at < this.c.currentTime - 1e-9) log.late++; this.at = at; this.end ??= at + .2; log.live++; log.made++; log.most = Math.max(log.most, log.live); this.c.playing.add(this); log.notes.push({ at, f: this.frequency.value, beat: !!this.buffer }); } stop(at) { this.end = at; } }
  class Ctx { constructor() { this.state = 'suspended'; this.currentTime = 0; this.playing = new Set(); this.destination = new Node(this); this.sampleRate = 44100; log.ctxs.push(this); }
    createGain() { return new Node(this); } createBiquadFilter() { return new Node(this); } createDelay() { return new Node(this); } createOscillator() { return new Source(this); } createBufferSource() { return new Source(this); }
    createBuffer(a, n) { const d = new Float32Array(n); return { getChannelData: () => d }; } createPeriodicWave() { return {}; }
    set(s) { if (this.state === s) return; this.state = s; if (this.onstatechange) this.onstatechange(); }
    async resume() { if (opt.locked) throw Error('NotAllowed'); this.set('running'); } async suspend() { this.set('suspended'); } async close() { this.set('closed'); } }
  g.run('globalThis').AudioContext = Ctx; const w = g.run('globalThis');
  w.setInterval = (f, ms) => { timers.set(++id, { f, ms, at: time + ms, again: true }); return id; }; w.setTimeout = (f, ms) => { timers.set(++id, { f, ms, at: time + ms }); return id; }; w.clearInterval = w.clearTimeout = i => timers.delete(i);
  const poke = (k = 'pointerup') => { for (const f of g.events[k]) f({ code: '', target: {} }); };
  /* 往前走 s 秒，每 50 毫秒一步 */
  const run = async s => { for (let i = 0; i < s * 20; i++) { time += 50; g.run('pass(50)'); await null;
    for (const c of log.ctxs) if (c.state === 'running' && !c.frozen) { c.currentTime += .05; for (const o of c.playing) if (o.end <= c.currentTime) { c.playing.delete(o); log.live--; o.onended && o.onended(); if (o.to.size) log.leak = true; } }
    for (const [i, q] of [...timers]) if (q.at <= time && timers.has(i)) { if (q.again) q.at = time + q.ms; else timers.delete(i); q.f(); } } };
  if (Object.keys(saved).length) g.run(`store.set(${JSON.stringify(saved)})`);
  return { g, log, run, poke, timers, state: () => g.run('MUSIC.state'), out: () => g.run('MUSIC.state').scene, stall: ms => { for (const c of log.ctxs) c.currentTime += ms / 1000; } };
}
const inside = 'S.x=344;S.y=400;', yard = 'S.x=336+WX;S.y=560+WY;', noon = 'Date.UTC(2026,11,31,5)', deep = 'Date.UTC(2026,11,31,6)', newYear = 'Date.UTC(2026,11,31,16)'; /* 台灣下午一點是遊戲的白天，下午兩點是遊戲的晚上 */
const setClock = (s, v) => s.g.run(`pass(${v}-Date.now())`);
const enter = async (s, place = inside, at = noon) => { setClock(s, at); s.g.run(`join('afu');${place}MUSIC.sync()`); s.poke(); await s.run(.1); };

/* 三首各跑超過兩輪：響的音要和曲譜一個一個對得上，時間差不到 1 毫秒 */
const whole = async (id, place, at) => {
  const s = stage(); s.g.run(`skyFix(${at === noon ? "'day'" : "'night'"})`); await enter(s, place, at); const q = songs.find(q => q.id === id), secs = q.len * q.step;
  t(id + ' 選對曲子', s.out(), id); await s.run(secs * 2 + 5);
  const got = s.log.notes, t0 = got[0].at; let off = 0;
  got.forEach((o, i) => { const e = q.ev[i % q.ev.length], k = Math.floor(i / q.ev.length); if (Math.abs(o.at - t0 - (k * q.len + e.at) * q.step) > .001 || !o.beat && Math.abs(o.f - e.f) > .01) off++; });
  t(id + ' 沒有漏拍或走音', off, 0); t(id + ' 跑完兩輪', got.length > q.ev.length * 2); t(id + ' 沒有排在過去的音', s.log.late, 0);
  t(id + ` 同時最多 ${s.log.most} 個音，沒有累積`, s.log.most < 60); t(id + ' 用完的線路都拆掉', !s.log.leak); t(id + ' 只有一個計時器', [...s.timers.values()].filter(q => q.again).length, 1);
  s.g.run('toggleMusic()'); await s.run(1); t(id + ' 關掉就暫停', s.log.ctxs[0].state, 'suspended');
};
const swap = async () => {
  const s = stage(); setClock(s, noon); s.poke(); await s.run(.2); t('進遊戲前不出聲', s.log.made, 0); t('進遊戲前不耗電', s.log.ctxs[0].state, 'suspended');
  await enter(s); await s.run(10); const d = () => s.state().decks, i0 = d().home.i, start = i0 > 0; t('屋裡有在放', start);
  s.g.run(yard); await s.run(1.2); t('走出去換戶外的歌', s.out(), 'yard'); t('屋裡的歌淡出', d().home.rig.out.gain.goal, 0); t('戶外的歌淡入', d().yard.rig.out.gain.goal, 1);
  s.g.run(inside); await s.run(1); t('很快回來接著放，沒有重來', d().home.i > i0 && d().home.live); t('音量轉回來', d().home.rig.out.gain.goal, 1);
  s.g.run(yard); await s.run(8); const h = d().home.i, k = Math.ceil(songs[0].ev[h].s / 16); t('淡完就不再排', d().home.live, false);
  s.log.notes.length = 0; s.g.run(inside); await s.run(1); t('隔一陣子回來從下一小節接', d().home.i > h && k > 0); const f = songs[0].ev.find(e => e.s >= k * 16).f; t('接的是小節的第一個音', s.log.notes.some(o => Math.abs(o.f - f) < .01));
  /* 在門口每 0.3 秒來回踩：不會一直換 */
  const seen = []; for (let i = 0; i < 40; i++) { s.g.run(i % 2 ? yard : inside); await s.run(.3); seen.push(s.out()); } t('門口來回踩不會一直換歌', seen.filter((x, i) => i && x !== seen[i - 1]).length < 14); t('來回踩也沒有累積', s.log.most < 60);
  /* 遊戲的晚上放安靜的版本：進屋時決定；待在屋裡天黑了，要等整首放完才換，不會唱到一半換歌 */
  const sky = p => s.g.run(`skyFix('${p}')`), song = i => songs[i].len * songs[i].step, loops = i => s.log.ctxs[0].currentTime - d()[songs[i].id].t0;
  sky('day'); s.g.run(yard); await s.run(3); s.g.run(inside); await s.run(4); t('白天進屋放平常的', s.out(), 'home');
  sky('night'); await s.run(4); t('待在屋裡天黑了，歌先不換', s.out(), 'home'); await s.run(song(0) - loops(0) - 8); t('放到快結束還是同一首', s.out(), 'home'); await s.run(10); t('整首放完換成安靜的版本', s.out(), 'night');
  sky('day'); await s.run(4); t('天亮了也先不換', s.out(), 'night'); s.g.run(yard); await s.run(3); s.g.run(inside); await s.run(3); t('出門再回來就換回平常的', s.out(), 'home');
  sky('night'); s.g.run(yard); await s.run(3); t('戶外晚上還是戶外的歌', s.out(), 'yard'); s.g.run(inside); await s.run(3); t('晚上進屋放安靜的版本', s.out(), 'night');
};
/* 客廳有派對時放戶外那首；離開客廳或派對結束，換回屋裡的歌 */
const ball = async () => { const s = stage(); await enter(s); await s.run(3); t('派對前放平常的歌', s.out(), 'home');
  s.g.run("clockAt=1;W.names['@甲']='甲';W.chat.cpartymy3t4er4ika={k:'@甲',text:'派對',at:srv()};log()"); await s.run(3); t('人在別的地方，歌不變', s.out(), 'home'); s.g.run('S.x=18*T+8;S.y=9*T+11'); await s.run(3); t('走進客廳換熱鬧的歌', s.out(), 'yard');
  s.g.run('W.chat={};log()'); await s.run(3); t('派對結束換回來', s.out(), 'home'); };
/* 跨年那四小時畫面一直是晚上，屋裡照樣放平常的歌 */
const fete = async () => { const s = stage(); await enter(s, inside, newYear); await s.run(3); t('跨年那一刻是遊戲的晚上', s.g.run('skyNow().dark'), 1); t('跨年時屋裡放平常的歌', s.out(), 'home'); s.g.run(yard); await s.run(3); s.g.run(inside); await s.run(3); t('跨年時出門再回來也一樣', s.out(), 'home'); };
const power = async () => {
  const s = stage(); await enter(s); await s.run(5); const c = s.log.ctxs[0];
  s.g.run('S.z=true'); await s.run(1); t('倒下時變悶', s.state().low); s.g.run('S.z=false'); await s.run(1); t('醒來恢復', s.state().low, false);
  s.g.run('document.hidden=true;MUSIC.sync()'); await s.run(.1); t('切走就暫停', c.state, 'suspended'); const m = s.log.made; await s.run(20); t('切走時不排音', s.log.made, m); t('切走時沒有計時器', s.state().timer, false);
  s.g.run('document.hidden=false;MUSIC.sync()'); await s.run(3); t('回來接著放', s.log.made > m && c.state === 'running');
  c.set('interrupted'); await s.run(1); t('來電結束後恢復', c.state, 'running');
  s.stall(3000); await s.run(2); t('手機卡住三秒也不會補一堆音', s.log.late, 0);
  c.frozen = true; await s.run(3); s.poke(); await s.run(3); t('時間卡死時，碰一下畫面就重開', s.log.ctxs.length === 2 && s.log.ctxs[1].currentTime > 1 && c.state === 'closed');
  s.g.run('playing=false;MUSIC.sync()'); await s.run(1); t('被請出去就停', s.log.ctxs[1].state, 'suspended');
};
const button = async () => {
  const s = stage(), hid = () => s.g.run("MUSIC.sync();$('musicBtn').hidden"), pressed = () => s.g.run("$('musicBtn').getAttribute('aria-pressed')");
  t('進門前沒有按鈕', hid()); await enter(s); t('玩的時候有按鈕', hid(), false); t('預設開啟', pressed(), 'true'); t('預設音量偏小', s.state().vol <= .5);
  s.g.run("show('news')"); t('開視窗時收起來', hid()); s.g.run("$('news').close();tryOut('chair',2)"); t('搬家具時收起來', hid()); s.g.run('put_down(false);$("shop").close()'); t('放下後出現', hid(), false);
  await s.run(2); s.g.run('toggleMusic()'); t('關掉的樣子', pressed(), 'false'); await s.run(1); const m = s.log.made; await s.run(5); t('關掉後不再排音', s.log.made, m); t('記在手機', s.g.run('store.get().music'), false);
  s.poke(); await s.run(1); t('關掉後碰畫面不會自己開', s.log.ctxs[0].state, 'suspended');
  for (let i = 0; i < 9; i++) { s.g.run('toggleMusic()'); await s.run(.1); } await s.run(2); t('連按九下後是開的', pressed() === 'true' && s.log.ctxs[0].state === 'running' && s.log.made > m); t('連按後只有一個計時器', [...s.timers.values()].filter(q => q.again).length, 1);
  s.g.run('MUSIC.volume(.2)'); t('音量記在手機', s.g.run('store.get().musicVol'), .2); t('沒有寫東西到雲端', s.g.writes.every(([p]) => !/music|vol/i.test(p)));
  const l = stage({}, { locked: true }); await enter(l); await l.run(3); t('瀏覽器不准播放時安靜等待', l.log.made, 0);
};
Promise.all([whole('home', inside, noon), whole('night', inside, deep), whole('yard', yard, noon), swap(), fete(), ball(), power(), button()])
  .catch(e => { bad++; console.log('✗ 音樂', e.stack.split('\n').slice(0, 5).join('\n')); })
  .then(() => { console.log(`音樂 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0; });
