/* 檢查 Firebase 有沒有設定好：讀 js/core/base.js 裡的 CLOUD，實際連過去試試看。
     npm run cloud
   只會建立一個匿名身分，不會改到民宿的資料，也不需要通關密語。 */
'use strict';
const fs = require('fs'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, '../js/core/base.js'), 'utf8').match(/^const CLOUD=(\{.*?\});/m);
const { db, key } = new Function('return ' + code[1])(), DB = db.replace(/\/+$/, '');
const AUTH = process.env.CLOUD_AUTH || 'https://identitytoolkit.googleapis.com/v1'; /* 測試這個工具時才會換掉 */
let bad = 0; const say = (ok, name, fix) => { if (!ok) bad++; console.log(ok ? '✓ ' + name : `✗ ${name}\n  → ${fix}`); return ok; };
const ask = async (url, body) => { try { const r = await fetch(url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { s: r.status, j: await r.json().catch(() => null) }; } catch (e) { return { s: 0, j: null }; } };
(async () => {
  if (!say(!!(db && key), '網址和金鑰都填了', '把資料庫網址和網頁 API 金鑰填進 js/core/base.js 的 CLOUD')) return;
  if (!process.env.CLOUD_AUTH && !say(/^https:\/\/[a-z0-9-]+(\.firebaseio\.com|\.[a-z0-9-]+\.firebasedatabase\.app)$/.test(DB), '資料庫網址的格式正確', '應該像 https://xxx-default-rtdb.asia-southeast1.firebasedatabase.app')) return;
  const open = await ask(DB + '/world.json?shallow=true');
  if (!say(open.s && open.s !== 404, '找得到資料庫', '檢查網址有沒有打錯，還有資料庫建好了沒')) return;
  say(open.s === 401, '沒登入的人看不到資料', '現在是任何人都能讀的狀態，請把 tools/rules.json 貼到「規則」分頁並發布');
  const u = await ask(`${AUTH}/accounts:signUp?key=${key}`, { returnSecureToken: true }), why = u.j?.error?.message || '';
  if (!say(u.s === 200, '可以匿名登入', /ADMIN_ONLY|NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(why) ? '到 Authentication 的「登入方式」開啟「匿名」' : `檢查金鑰有沒有貼錯（${why || '連不上'}）`)) return;
  const me = u.j.localId, get = p => ask(`${DB}/${p}.json?auth=${u.j.idToken}`), put = (p, v) => ask(`${DB}/${p}.json?x-http-method-override=PUT&auth=${u.j.idToken}`, v);
  const fix = '規則和 tools/rules.json 不一樣，請整份重貼一次並發布';
  say((await get('world')).s === 401, '沒有通關密語的人看不到民宿', fix);
  say((await get('secret')).s === 401, '通關密語不會被讀到', fix);
  say((await get('pins')).s === 401, '大家的密碼不會被讀到', fix);
  say((await put('members/' + me, { code: '不是這個 ' + Math.random(), k: 'mama', pin: '0000' })).s === 401, '亂猜密語進不去', fix);
})().then(() => { console.log(bad ? '還沒好，先處理上面打 ✗ 的' : '都設定好了。最後用正確的通關密語登入一次遊戲，就能確認規則貼對了'); process.exitCode = bad ? 1 : 0; });
