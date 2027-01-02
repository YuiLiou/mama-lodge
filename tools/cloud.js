/* 檢查 Firebase 有沒有設定好：讀 js/core/base.js 裡的 CLOUD，實際連過去試試看。
     npm run cloud
   只會建立一個匿名身分，不會改到民宿的資料。 */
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
  /* rules2 是只有新規則才開放的空位置，拿來分辨貼的是不是帳號制的新版。沒貼就放新網頁，大家都會登入不了 */
  say((await get('rules2')).s === 200, '規則是帳號制的新版', '後台還是舊的規則。' + fix);
  /* rules3 是地圖變大的這一版才開放的：對岸、新空地、叫船都要新規則才存得進去 */
  say((await get('rules3')).s === 200, '規則有新地圖（對岸、二區、伊達邵空地）', '後台的規則還是地圖變大以前的。' + fix);
  /* rules4 是可以送禮的這一版才開放的。沒貼的話送禮會失敗並退錢，其他都照常 */
  say((await get('rules4')).s === 200, '規則有禮物', '後台的規則還不能送禮。' + fix);
  /* rules5 是每項能力可以加到 14 點的這一版才開放的，也包含更強的史萊姆（t、w）。沒貼的話，一項加超過 10 點的人會存不了等級 */
  say((await get('rules5')).s === 200, '規則有新的能力上限和更強的史萊姆', '後台的規則還是舊的，加點會存不進去。' + fix);
  /* rules6 是有技能點的這一版才開放的。沒貼的話，用了技能點的角色會存不了等級和經驗 */
  say((await get('rules6')).s === 200, '規則有技能點', '後台的規則還是舊的，強化招式之後等級會存不進去。' + fix);
  /* rules7 是最高 20 級的這一版才開放的。沒貼的話，加超過 14 點的角色存不了等級 */
  say((await get('rules7')).s === 200, '規則有 20 級', '後台的規則還是舊的，高等級的人會存不了等級。' + fix);
  /* rules8 是重生秒數收 2 秒起、可以有小數的這一版才開放的。沒貼的話，打倒的史萊姆幾乎都存不進去 */
  say((await get('rules8')).s === 200, '規則有更快的重生', '後台的規則還是舊的，打倒的史萊姆會存不進去，馬上又出現。' + fix);
  /* rules9 是有寵物的這一版才開放的。沒貼的話，買寵物會失敗並退錢，其他都照常 */
  say((await get('rules9')).s === 200, '規則有寵物', '後台的規則還不能買寵物。' + fix);
  /* rules10 是有田的這一版才開放的。沒貼的話，領不了田，也種不了東西 */
  say((await get('rules10')).s === 200, '規則有種田', '後台的規則還不能種田。' + fix);
  /* rules11 是不用房間密碼的這一版才開放的。沒貼就放新網頁，新登入的人都進不去 */
  say((await get('rules11')).s === 200, '規則不用房間密碼', '後台的規則還要房間密碼，先不要放新網頁。' + fix);
  /* rules12 是 50 級、更強的史萊姆、看得到別人打多少、伊達邵空地加大的這一版才開放的。沒貼就放新網頁，打倒強的史萊姆、21 級以上、站在新空地都存不進去 */
  say((await get('rules12')).s === 200, '規則有 50 級、新史萊姆、大的伊達邵空地', '後台的規則還是舊的，先不要放新網頁。' + fix);
  /* rules13 是地板可以鋪在圍籬、牆底下的這一版才開放的。沒貼就放新網頁，在圍籬上鋪地板會失敗並退錢，其他都照常 */
  say((await get('rules13')).s === 200, '規則有圍籬底下的地板', '後台的規則還是舊的，先不要放新網頁。' + fix);
  /* rules14 是食物可以放進背包的這一版才開放的。沒貼就放新網頁，放進背包會失敗並退錢，其他都照常 */
  say((await get('rules14')).s === 200, '規則有背包裡的食物', '後台的規則還是舊的，先不要放新網頁。' + fix);
  /* rules15 是家具可以放進背包的這一版才開放的。沒貼就放新網頁，家具放不進背包、會留在原地，其他都照常 */
  say((await get('rules15')).s === 200, '規則有背包裡的家具', '後台的規則還是舊的，先不要放新網頁。' + fix);
  /* rules16 是有成就的這一版才開放的。沒貼就放新網頁，成就只記在自己的手機，貼好之後會自動補存 */
  say((await get('rules16')).s === 200, '規則有成就', '後台的規則還是舊的，成就換手機會不見。' + fix);
  say((await get('world')).s === 401, '沒有登入帳號的人看不到民宿', fix);
  say((await get('secret')).s === 401, '以前的房間密碼不會被讀到', fix);
  say((await get('pins')).s === 401, '大家的密碼不會被讀到', fix);
  say((await get('world/names/' + encodeURIComponent('@試試看'))).s === 200, '查得到帳號有沒有人用', fix);
  say((await put('members/' + me, { k: '@試試看', pin: '0'.repeat(64) })).s === 401, '密碼不對就登入不了', fix);
})().then(() => { console.log(bad ? '還沒好，先處理上面打 ✗ 的' : '都設定好了。最後用自己的帳號登入一次遊戲，就能確認規則貼對了'); process.exitCode = bad ? 1 : 0; });
