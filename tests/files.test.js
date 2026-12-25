/* 檔案有沒有接好：平行開發最容易在合併時弄壞的地方 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { scripts } = require('./game');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), bad = [];
const html = read('index.html'), list = scripts(html);
const all = fs.readdirSync(path.join(ROOT, 'js'), { recursive: true }).map(f => 'js/' + f.split(path.sep).join('/')).filter(f => f.endsWith('.js'));
for (const f of all) if (!list.includes(f)) bad.push(`${f} 沒有加進 index.html`);
for (const f of list) if (!all.includes(f)) bad.push(`index.html 列了不存在的 ${f}`);
const owner = {};
for (const f of list.filter(f => all.includes(f))) {
  const code = read(f);
  if (!code.startsWith("'use strict'") && !/\*\/\s*'use strict'/.test(code.slice(0, 1500))) bad.push(`${f} 開頭少了 'use strict'`);
  if (/^(<{7}|={7}|>{7})/m.test(code)) bad.push(`${f} 有沒解完的合併衝突`);
  /* 全部檔案共用同一個空間，同名的函式會默默蓋掉前一個 */
  for (const line of code.split('\n')) if (/^\S/.test(line)) for (const m of line.matchAll(/(?:^|[;}])\s*(?:async )?function (\w+)\(/g)) { if (owner[m[1]]) bad.push(`函式 ${m[1]} 重複：${owner[m[1]]} 和 ${f}`); owner[m[1]] = f; }
}
try { new vm.Script(list.map(f => all.includes(f) ? read(f) : '').join('\n')); } catch (e) { bad.push('全部接起來有錯：' + e.message); }
const seen = new Set(); for (const [, id] of html.matchAll(/ id="([^"]+)"/g)) { if (seen.has(id)) bad.push(`網頁元素 id 重複：${id}`); seen.add(id); }
for (const f of list.filter(f => all.includes(f))) for (const [, id] of read(f).matchAll(/\$\('(\w+)'\)/g)) if (!seen.has(id)) bad.push(`${f} 用到不存在的元素 #${id}`);
try { JSON.parse(read('tools/rules.json')); } catch (e) { bad.push('rules.json 格式錯誤：' + e.message); }
bad.forEach(b => console.log('✗ ' + b)); console.log(bad.length ? `檔案 ${bad.length} 個問題` : `檔案 ${list.length} 個都接好了`); process.exitCode = bad.length ? 1 : 0;
