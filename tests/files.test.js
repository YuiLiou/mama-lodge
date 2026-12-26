/* 檔案有沒有接好：平行開發最容易在合併時弄壞的地方。
   兩個網頁分開檢查：index.html 是遊戲，guide.html 是介紹頁（借用一部分遊戲檔案，加上自己的 js/guide/） */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { scripts } = require('./game');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), bad = [];
const all = fs.readdirSync(path.join(ROOT, 'js'), { recursive: true }).map(f => 'js/' + f.split(path.sep).join('/')).filter(f => f.endsWith('.js')), isGuide = f => f.startsWith('js/guide/');
for (const f of all) {
  const code = read(f);
  if (!code.startsWith("'use strict'") && !/\*\/\s*'use strict'/.test(code.slice(0, 1500))) bad.push(`${f} 開頭少了 'use strict'`);
  if (/^(<{7}|={7}|>{7})/m.test(code)) bad.push(`${f} 有沒解完的合併衝突`);
}
/* 一個網頁：own 是一定要全部列進去、裡面用到的元素也都要在這一頁的檔案 */
function page(name, own) {
  const html = read(name), list = scripts(html), owner = {}, seen = new Set();
  for (const f of all) if (own(f) && !list.includes(f)) bad.push(`${f} 沒有加進 ${name}`);
  for (const f of list) { if (!all.includes(f)) bad.push(`${name} 列了不存在的 ${f}`); if (list.indexOf(f) !== list.lastIndexOf(f)) bad.push(`${name} 重複列了 ${f}`); }
  /* 同一頁的檔案共用同一個空間，同名的函式會默默蓋掉前一個 */
  for (const f of list.filter(f => all.includes(f))) for (const line of read(f).split('\n')) if (/^\S/.test(line)) for (const m of line.matchAll(/(?:^|[;}])\s*(?:async )?function (\w+)\(/g)) { if (owner[m[1]]) bad.push(`${name} 的函式 ${m[1]} 重複：${owner[m[1]]} 和 ${f}`); owner[m[1]] = f; }
  try { new vm.Script(list.map(f => all.includes(f) ? read(f) : '').join('\n')); } catch (e) { bad.push(`${name} 全部接起來有錯：${e.message}`); }
  for (const [, id] of html.matchAll(/ id="([^"]+)"/g)) { if (seen.has(id)) bad.push(`${name} 網頁元素 id 重複：${id}`); seen.add(id); }
  for (const f of list.filter(f => all.includes(f) && own(f))) for (const [, id] of read(f).matchAll(/\$\('(\w+)'\)/g)) if (!seen.has(id)) bad.push(`${f} 用到 ${name} 不存在的元素 #${id}`);
  /* 連到專案裡的檔案和網頁都要存在 */
  for (const [, , u] of html.matchAll(/ (src|href)="([^"#?:]+)(?:[?#][^"]*)?"/g)) if (!fs.existsSync(path.join(ROOT, u))) bad.push(`${name} 連到不存在的 ${u}`);
  return list;
}
const game = page('index.html', f => !isGuide(f)), guide = page('guide.html', isGuide);
for (const f of game) if (isGuide(f)) bad.push(`${f} 是介紹頁的檔案，不要放進 index.html`);
/* docs/numbers.md 是從程式算出來的，改了數字要重新產生 */
try { if (require('../tools/numbers').build() !== read('docs/numbers.md')) bad.push('docs/numbers.md 不是最新的，跑一次 npm run numbers'); } catch (e) { bad.push('產生不了 docs/numbers.md：' + e.message); }
try { JSON.parse(read('tools/rules.json')); } catch (e) { bad.push('rules.json 格式錯誤：' + e.message); }
bad.forEach(b => console.log('✗ ' + b)); console.log(bad.length ? `檔案 ${bad.length} 個問題` : `遊戲 ${game.length} 個、介紹頁 ${guide.length} 個檔案都接好了`); process.exitCode = bad.length ? 1 : 0;
