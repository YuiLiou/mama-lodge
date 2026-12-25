/* 上線前執行：在 index.html 和 guide.html 的每個 js 和 css 網址後面加上內容的指紋。
   檔案有改，網址就會變，手機才不會拿到一半新一半舊的版本。
     npm run stamp
   平常開發不用跑，免得大家的 index.html 一直衝突。 */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), ROOT = path.join(__dirname, '..');
for (const page of ['index.html', 'guide.html']) {
  const FILE = path.join(ROOT, page);
  let n = 0; const html = fs.readFileSync(FILE, 'utf8').replace(/(src|href)="((?:js|css)\/[^"?]+|unstick\.js)(?:\?[^"]*)?"/g, (_, a, f) => { n++; return `${a}="${f}?v=${crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8)}"`; });
  fs.writeFileSync(FILE, html); console.log(`${page}：${n} 個檔案都加上版本號了`);
}
