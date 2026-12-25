/* 上線後執行：把網站上的每個檔案抓下來，和這裡的比對，確認 GitHub Pages 已經換成新版。
     node tools/live.js            比對正式網站
     node tools/live.js 網址/      比對別的網址
   GitHub Pages 要一兩分鐘才會更新，剛推上去時有幾個不同是正常的，等一下再跑一次。 */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), URL_ = process.argv[2] || 'https://yuiliou.github.io/mama-lodge/';
const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => /^(index|guide)\.html$|^(js|css|images)\/|^favicon|^unstick/.test(f)), total = files.length;
(async () => { let same = 0;
  await Promise.all(Array.from({ length: 12 }, async () => { for (let f; f = files.pop();) { try { const r = await fetch(URL_ + f + '?t=' + Date.now()), b = Buffer.from(await r.arrayBuffer()); if (r.ok && b.equals(fs.readFileSync(path.join(ROOT, f)))) same++; else console.log(`✗ ${f} 不一樣（${r.status}）`); } catch (e) { console.log(`✗ ${f} 抓不到（${e.message}）`); } } }));
  console.log(`線上 ${same}／${total} 個檔案和這裡一樣`); process.exitCode = same === total ? 0 : 1; })();
