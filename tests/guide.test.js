/* 介紹頁：11 個角色和三招都在、資料和遊戲一致、網址打得開、每一招的示範都真的演得完 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), net = require('net'), { spawn } = require('child_process'), load = require('./game');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let n = 0, bad = 0; const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const html = read('guide.html'), files = load.scripts(html), sources = change => files.map(f => ({ f, code: change ? change(f, read(f)) : read(f) }));
/* 一個元素裡看得到的字。測試用的假元素沒有真的排版，自己把每一層接起來 */
const words = e => typeof e === 'string' ? e : e.children.length ? e.children.map(words).join('｜') : String(e.textContent);
const open = change => { const g = load({ sources: sources(change) }); g.run('$("sheet").scrollIntoView=()=>{};$("castTitle").focus=()=>{}'); return g; };

t('不會連線', files.some(f => /core\/(net|people|purse|enter)\.js/.test(f)), false);
const g = open(), KEYS = g.run('KEYS.join()').split(','), data = JSON.parse(g.run('JSON.stringify({CAST,ABILITY,SKILL,UNLOCK,NAMES})')), sheet = () => words(g.ids.sheet);
t('11 個角色', KEYS.length, 11);
t('名單和遊戲一樣', g.ids.roster.children.map(a => a.href).join(), KEYS.map(k => '#' + k).join());
t('建議剛好每人一句', g.run('Object.keys(FIT).sort().join()'), [...KEYS].sort().join());
for (const k of KEYS) {
  g.run(`location.hash='#${k}';goTo()`); const page = sheet(), has = (what, s) => t(`${k} 的${what}：${s}`, page.includes(s));
  has('名字', data.CAST[k].n); has('台詞', data.CAST[k].line); has('個性', data.ABILITY[k][4]); has('建議', g.run(`FIT.${k}`));
  data.NAMES.forEach(([w], i) => has('能力', `${w}｜｜${data.ABILITY[k][i]}`)); /* 中間是能力條 */
  data.SKILL[k].forEach(([name, cool, , info, shout], i) => { for (const s of [name, `冷卻 ${cool} 秒`, info, shout, i ? `${data.UNLOCK[i]} 級學會` : '一開始就會']) has('招式', s); });
  t(k + ' 三招都有示範', g.run('films.length'), 3);
  t(k + ' 在名單上有標示', g.ids.roster.children.filter(a => a.attrs['aria-current']).map(a => a.dataset.k).join(), k);
  t(k + ' 看完放回原本的能力', g.run('me===""||KEYS.includes(me)'));
}
const last = sheet(); g.run("location.hash='#nobody';goTo()"); t('不認得的網址不會壞', sheet(), last);

/* 數值和說明不能抄一份在介紹頁裡：遊戲改了，這裡就要跟著變 */
const mine = html + files.filter(f => f.startsWith('js/guide/')).map(read).join('');
for (const k of KEYS) for (const s of [data.ABILITY[k][4], data.CAST[k].line, ...data.SKILL[k].flatMap(q => [q[3], q[4]])]) t('沒有另外抄一份：' + s, mine.includes(s), false);
{ const h = open((f, code) => f.endsWith('abilities.js') ? code.replace("'閃光燈',14", "'測試招式',77") : code); h.run("location.hash='#kucha';goTo()"); t('改了招式就跟著變', /測試招式.*冷卻 77 秒/.test(words(h.ids.sheet))); }

/* 職業 */
if (fs.existsSync(path.join(ROOT, 'js/fight/jobs.js'))) t('guide.html 要在 levels.js 前面加上 js/fight/jobs.js', files.includes('js/fight/jobs.js'));
if (g.run("typeof JOB!=='undefined'")) {
  t('看得到職業', g.ids.jobs.hidden, false); t('6 個職業', g.ids.jobPick.children.map(words).map(s => s.split('｜').pop()).join(), g.run('Object.values(JOB).map(j=>j.n).join()'));
  t('每人剛好一個職業', g.run('BOOK.flatMap(j=>j.who).sort().join()'), [...KEYS].sort().join());
  for (const id of g.run('Object.keys(JOB).join()').split(',')) {
    const j = JSON.parse(g.run(`pickJob('');pickJob('${id}');JSON.stringify({...JOB.${id},who:KEYS.filter(k=>ROLE_JOB[k][0]==='${id}')})`)), info = words(g.ids.jobInfo);
    for (const s of [j.info, j.arms, ...Object.values(j.kinds).map(k => k[0]), ...j.who.map(k => data.CAST[k].n)]) t(`${j.n}寫了 ${s}`, info.includes(s));
    t(j.n + '只留自己的角色', g.ids.roster.children.filter(a => !a.hidden).map(a => a.dataset.k).join(), j.who.join()); t(j.n + '換到自己的角色', g.run('BOOK.find(j=>j.id===jobNow).who.includes(shownRole)'));
  }
  g.run('$("allRoles").onclick()'); t('看全部', g.ids.roster.children.every(a => !a.hidden));
  for (const k of KEYS) { g.run(`showRole('${k}')`); for (const i of [0, 1, 2]) t(`${k} 第 ${i + 1} 招有類別`, sheet().includes(g.run(`skillKind('${k}',${i}).n`))); }
  g.run("pickJob('mage');location.hash='#ange';goTo()"); t('網址指到別的職業時取消篩選', g.run('jobNow+shownRole'), 'ange');
} else t('沒有職業資料就不顯示', /id="jobs"[^>]*hidden/.test(html));

/* 每一招從頭演到尾，每一格都畫。招式要真的放得出來，人不能倒下 */
for (const k of KEYS) for (const i of [0, 1, 2]) try {
  g.run(`{const[c,g]=mk(172,128);setStage('${k}',${i});globalThis.fired=false;globalThis.touched=false;while(act.t<act.last){stepStage(1/30);drawStage(g,172,128);fired||=!!aura[bid('${k}',${i})];touched||=money>0||Object.keys(wounds).length>0||hp<full()||Object.values(path).some(p=>p.stuck)||Object.values(perk).some(v=>v>0)}}`);
  t(`${k} 第 ${i + 1} 招放得出來`, g.run('fired')); t(`${k} 第 ${i + 1} 招有效果`, g.run('touched')); t(`${k} 第 ${i + 1} 招沒有倒下`, !g.run('S.z'));
  g.run(`{const[c,g]=mk(172,128);snapshot(g,172,128,'${k}',${i})}`); t(`${k} 第 ${i + 1} 招有靜止畫面`, g.run('act.cast'));
} catch (e) { bad++; console.log(`✗ ${k} 第 ${i + 1} 招的示範出錯。如果是遊戲新增的共用名稱，補在 js/guide/stand-in.js：`, e.stack.split('\n').slice(0, 3).join('\n')); }

/* 試玩伺服器開得到這一頁用到的每個檔案 */
(async () => {
  const s = net.createServer().listen(0, '127.0.0.1'); await new Promise(ok => s.on('listening', ok)); const port = s.address().port; await new Promise(ok => s.close(ok));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lodge-guide-')), p = spawn(process.execPath, [path.join(ROOT, 'tools/serve.js')], { env: { ...process.env, PORT: port, LODGE_DB: path.join(dir, 'world.json') } });
  try {
    await new Promise((ok, no) => { p.stdout.once('data', ok); p.once('exit', () => no(new Error('伺服器沒有開起來'))); });
    const urls = ['guide.html', ...[...html.matchAll(/ (?:src|href)="([^"#]+)"/g)].map(m => m[1]), ...KEYS.flatMap(k => [`images/pixel/${k}.png`, `images/pixel/face/${k}.png`])];
    for (const u of new Set(urls)) t('開得到 ' + u, (await fetch(`http://127.0.0.1:${port}/${u}`)).status, 200);
  } catch (e) { bad++; console.log('✗', e.message); } finally { p.kill(); }
  console.log(bad ? `介紹頁 ${n} 項檢查，${bad} 項失敗` : `介紹頁 ${n} 項檢查通過`); process.exitCode = bad ? 1 : 0;
})();
