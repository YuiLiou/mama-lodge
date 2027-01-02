# 一起改造民宿：開發規則

第一次接手先看 [docs/handoff.md](docs/handoff.md)：怎麼開工、分工、測試、上線，還有專案主人決定過的事。

單頁 canvas 遊戲，沒有框架，也沒有打包步驟。介面文字、註解和說明一律用繁體中文。

## 誰改哪裡

資料夾就是分工。只改自己組的資料夾，需要動到別組或共用的地方，就在回報裡寫清楚要改什麼，由 PM 改。

| 組別 | 資料夾 | 內容 |
|---|---|---|
| PM | `js/core/`、`tools/`、`tests/`、`index.html` 的 script 清單 | 地圖、連線、錢包、操作、鏡頭、畫面主迴圈、存取規則 |
| 戰鬥組 | `js/fight/` | 能力、技能、血量、史萊姆、戰鬥畫面 |
| 民宿組 | `js/house/` | 商品、櫃檯（買東西的地方）、蓋房子、搬家具、房間與家具的圖、寵物（[docs/pets.md](docs/pets.md)） |
| 社交組 | `js/social/` | 固定對白、對話泡泡、公共頻道、跟物品聊天 |
| 地圖組 | `js/lake/`、`js/core/places.js`、`js/core/minimap.js` | 日月潭：湖的形狀和畫面、船、景點、船上對白（[docs/lake.md](docs/lake.md)）；空地、對岸、地名提示、小地圖（[docs/map.md](docs/map.md)） |
| 農村組 | `js/farm/` | 小貨車、田、作物、農會的任務和廚房、訂單、留言和稻草人（[docs/farm.md](docs/farm.md)） |
| 音樂組 | `js/sound/` | 音樂，用程式產生，不放音檔 |
| 介紹頁 | `guide.html`、`js/guide/`、`css/guide.css` | 給朋友看的角色、職業、招式介紹，不用登入 |

- `css/style.css` 和 `index.html` 的視窗大家都會用到：只加自己的部分，不整理別人的。
- 加新檔案要在 `index.html` 加一行，順序放在同組的檔案後面。招式和職業會用到的檔案，`guide.html` 也要加。

### 介紹頁

- `guide.html#lulu` 直接打開某個角色。名字、個性、能力、職業、招式都直接讀遊戲的檔案，調整數值後會自動更新，**不要抄一份過去**。
- 只有「適合這樣的你」是手寫的，在 `js/guide/guide.js` 的 `FIT`。招式大改時看一下還對不對，不要寫數字。
- 招式示範是用遊戲的 `cast()` 真的打一場（`js/guide/stage.js`），`SCENES` 決定史萊姆站哪裡、靜止畫面取第幾秒。
- 介紹頁沒有載入連線、錢包、操作這些檔案，用到的名字由 `js/guide/stand-in.js` 代替。戰鬥檔案開始用新的共用名稱時，`npm test` 會說缺哪一個，補在那裡。

## 檔案怎麼互相用

- 所有檔案是一般的 `<script>`，照 `index.html` 的順序載入，**共用同一個全域空間**。每個檔案開頭都要有 `'use strict'`。
- 名字不能重複。同名的函式會默默蓋掉前一個，`npm test` 會抓。新功能的名字取具體一點，例如 `levelUp`，不要用 `up`。
- 檔案一載入就執行的程式，只能用排在前面的檔案。寫在函式裡的不受限制。

### 人和角色是兩回事（很重要）

人是自己取的帳號，角色是現在扮演的人物，兩者完全分開，代號也長得不一樣：

- **人**：登入的帳號，代號是 `@` 加上整理過的帳號，例如 `@阿明`、`@lulu`。`me`、`P` 的鍵、存檔裡的 `k` 和 `by` 都是人。錢、藥水、家具、房子、字條、頻道、最近動態看人，名字用 `nick(k)`，頭像用 `FACE[roleOf(k)]`。
- **改版前的人**：代號就是角色（`mama`）。家具、字條、房子、頻道裡還會看到，所以讀這些資料時用 `isWho(k)` 檢查，不要用 `isAccount(k)`。他們不會出現在畫面和名單上，也不能再登入。
- **角色**：現在扮演誰，代號是 `mama` 這種，用 `roleOf(k)` 問。專屬家具能不能買、長相（`IMG`、`FACE`）、`ABILITY`、`SKILL`、`MOVE`、`BOOST`、`SPELL`、`HUE`、`LAST`、`ROLE_JOB` 和對白的鍵都是角色。`KEYS` 只是 11 個角色，**不是人的名單**；畫面上的每個人用 `crew()`。

| 想做的事 | 要這樣寫 | 不要這樣寫 |
|---|---|---|
| 查某個人的能力、招式、走路圖 | `ABILITY[roleOf(k)]` | `ABILITY[k]`、`ABILITY[me]` |
| 只給 LuLu 的效果 | `roleOf(k)==='lulu'` | `k==='lulu'`、`me==='lulu'` |
| 某個人的名字 | `nick(k)` | `CAST[k].n` |
| 對畫面上的每個人做事 | `for(const k of crew())` | `for(const k of KEYS)` |
| 讓每個人有點不一樣 | `whoNo(k)` | `KEYS.indexOf(k)` |
| 某一招有沒有效 | `glow('mama')`、`casting(k,'zirou')` | `aura.mama`（鍵是 `auraId(人,第幾招)`） |

`levelOf(k)`、`stat(k,i)`、`shown(k,i)`、`gained(k,i)` 這些函式要傳**人**，裡面會自己換成角色。自動測試的 `join('lulu')` 是帳號 `@lulu` 扮演 LuLu，`WHO.lulu` 是那個帳號；新功能至少要再測一次帳號和角色不同的情況：`join('lulu','@阿明')`。

帳號是別人取的字，可能是 `constructor` 這種程式自己的名字，所以代號前面一定有 `@`。拿存檔裡的字去查 `F`、`CAST` 這些表時，要用 `Object.hasOwn`、`isWho` 或 `isRole` 先檢查。

### 每個人都會用到的共用東西

| 名稱 | 在哪 | 用途 |
|---|---|---|
| `W` | core/map.js | 雲端資料的本機副本。改完畫面要更新時呼叫 `layout()` 或 `paint()` |
| `S`、`me`、`P` | core/people.js | 自己、自己的帳號代號、畫面上所有人 |
| `roleOf(k)`、`nameOf(k)`、`isRole(r)` | core/people.js | 某個人現在的角色、「阿明（LuLu）」、是不是 11 個角色之一 |
| `nick(k)`、`isAccount(k)`、`isWho(k)`、`isOldWho(k)` | core/account.js | 帳號給人看的寫法、是不是帳號、是不是人（含改版前的）、是不是改版前的人 |
| `crew()`、`here(k)`、`whoNo(k)` | core/people.js | 畫面上的每個人、是不是在線上、每人固定的一個數字 |
| `clock` | core/people.js | 進遊戲後經過的秒數，動畫和冷卻都用它 |
| `srv()`、`NOW` | core/people.js、core/net.js | 估計的伺服器時間；寫入時請伺服器填時間 |
| `put(path,v)` | core/net.js | 寫一個地方，路徑從 `world/` 開始 |
| `commit(map)` | core/net.js | 一次改好幾個地方，路徑不含 `world/`，不是全部成功就是全部沒改 |
| `pay(n,map)` | core/purse.js | 扣錢並一起寫入 `map`，失敗會退錢。買藥時第三個參數填 `h` 或 `p` |
| `store` | core/net.js | 只留在這支手機的小資料 |
| `toast(m)`、`show(id)`、`open()`、`ui()` | core/ui.js、core/input.js | 提示、開視窗、有沒有視窗開著、更新按鈕 |
| `el()`、`mk()`、`rect()` | core/base.js | 做網頁元素、開畫布、畫方塊 |
| `stat(k,i)`、`levelOf(k,r)` | fight/levels.js | 含升級的能力、等級。`k` 是人，`r` 是角色，不填就是現在的。算傷害和血量用 `stat`，算錢用 `ABILITY` |

其他的都在 [docs/shared.md](docs/shared.md)，**照名字搜尋就好，不用整份看**。加新的共用名稱時也寫在那裡。

### 做新功能時容易漏的

- **視窗**：只有按鈕的選單視窗把 id 加進 `MENUS`，才能用方向鍵。加快捷鍵時 `PRESS`、`WINDOWS`、`GUIDE` 要一致。
- **擋住其他操作**：正在搬家具（`C`）、蓋房子（`landPlan`）、在船上（`boatBusy()`）時不該做的事，開頭要先檢查。
- **只有自己知道的狀態**（像冷卻）：加進 `bodyNote`，不然重新整理就會重置。
- **畫面上方的新提示**加進 `SIDE_SHY`，**新的固定按鈕**加進 `BUB_CLEAR` 或 `SIDE_OWN`，才不會互相蓋住。
- **判斷空地**用 `PLOTS`、`plotAt()`，不要自己寫死 `x<42` 或 `y>=46`。`outdoors()` 只有在史萊姆荒地（伊達邵南邊）裡才是 `true`，一出大門的農村不是。
- **會移動的位置**（`counterSpot()`、`guideSpot()`）每次都要重新問。
- **史萊姆**：是哪一種看打倒那一刻存下來的 `t`，幾秒重生看 `w`，不要用這支手機自己看到的人數或 `Math.random()` 決定，不然每個人看到的會不一樣。
- **測試**裡讓角色站很久再打史萊姆，要先 `stir()`，不然會變成發呆。

## 不能破壞的事

- **錢**：買賣要用 `pay()`，錢和東西才會一起成功或一起失敗。賺錢只能靠打史萊姆，家具要有點貴。
- **櫃檯**：`reception` 是大家買東西的地方，不能收進倉庫，也不能搬出民宿。商品加上 `only` 就不會出現在櫃檯。
- **存檔代號**：商品、角色、房間的代號會寫進存檔，上線後不要改名。
- **人和角色**：用之前先想清楚是哪一種（見上面「人和角色是兩回事」）。`KEYS` 的順序會寫進對話的代號裡，不能改。
- **密碼**：`js/core/pin.js` 的鹽、次數和整理方式改了，大家都會登入不了。密碼不能寫進網址、`store`、console 或錯誤訊息，也不能把 `pinOf` 改成直接回傳原本的密碼。帳號的格式在 `core/account.js` 和 `tools/rules.json` 各檢查一次，要一起改。
- **派對的食物代號**：`PARTY_CODE`（social/party.js）一種食物一個字，會寫進頻道訊息的代號，上線後不能改也不能重排。新增食物要配一個還沒用過的字。
- **成就的代號**：`FEATS`（social/feats.js）的 `id` 會寫進存檔，上線後不能改，只能往後加。成就不能給錢。
- **房子的代號**：`W.land` 的 `t`（0–39）對照表寫在 house/land.js 開頭，上線後不能改號。背包用 `BAG_CODE`（house/pack.js）把代號存成字，順序也不能改。
- **寵物的代號**：`PETS`、`TREATS`（house/pet.js）的鍵會寫進存檔，上線後不能改。寵物只能打主人打過的史萊姆，不能掛著讓寵物自己賺錢。
- **田的編號和作物代號**：`FIELDS` 的順序（core/places.js）、`CROPS` 的鍵、`STAMPS` 的順序會寫進存檔，上線後不能改，只能往後加。作物不能賣錢。偷菜不會讓主人的收成變少，但每壟能偷的份數有限（`lootMost`）。收成、煮菜、交東西都要和扣掉的材料同一次寫入（`farmSave`、`foodPay`）。
- **雲端用量**：Firebase 免費版每天只能下載 360 MB、同時 100 個連線。能由伺服器時間算出來的東西（例如史萊姆的位置）就不要傳。位置每秒最多傳 3 次，人越多越慢（`gap()`）。`people` 的 `x` 平常是整數，多 0.5 代表在閒晃，不要拿去做別的用途。每次寫入都要再花約 330 bytes 的回應，能合併的寫入就合併；改到傳輸時跑 `npm run usage`。
- **新的雲端欄位**：一定要同時改 `tools/rules.json` 和 `tests/rules.test.js`，由 PM 處理。上線時**先請專案主人重貼規則，再放新網頁**。
- **別人寫的字**：留言、字條、頻道一律用 `textContent`，不能用 `innerHTML`。
- **畫面**：先看 375 寬的手機。鏡頭跟著人，不要顯示整棟全景。按鈕至少 44px。角色名字不要推測性別。
- 第二季劇本《最後一小時》已在 2027-01-01 從遊戲拿掉（專案主人決定的），不要加回來，**任何地方都不要提到真相**。其他還沒公開的劇本和草稿要先問。不要放密碼、信箱等個人資料。

## 提交的規則

- 作者和提交者都只填專案主人，不要填 Claude。新的環境第一次提交前先設定（這是 GitHub 的隱藏信箱，不要換成真的信箱）：

  ```bash
  git config user.name YuiLiou && git config user.email 13531669+YuiLiou@users.noreply.github.com && git config commit.gpgsign false
  ```
- 不簽名（上面最後一段）：雲端環境的簽名鑰匙不是專案主人的，GitHub 會標「Unverified」。
- 提交訊息和 PR 說明不要加 `Co-Authored-By: Claude`、`Claude-Session` 或「Generated with Claude Code」這類字。這一條優先於工具預設的寫法。
- 已經推上去的紀錄不改寫。

## 交件前

1. `npm test` 全部通過（好幾份同時跑，約 1～2 分鐘）。改到一半時只跑有關的，例如 `npm test -- slimes play`；平衡先用 `ONLY=mama,lulu` 只算兩三個角色，多人模擬最後才跑一次。新功能要加檢查（放哪裡見下表）。測試裡寫死的舊數字可以改成新的，不可以把檢查刪掉或放寬。
2. 改到打怪、能力、技能、價錢時跑 `npm run balance`，把前後數字寫進回報，目標在 [docs/levels.md](docs/levels.md) 的「平衡的目標」。再跑 `npm run numbers` 更新 [docs/numbers.md](docs/numbers.md)。
3. 用瀏覽器在 375×812 實際看過。測試要用別的 port 和存檔，不要動到試玩的進度：
   `PORT=8781 LODGE_DB=/tmp/某個資料夾/world.json npm start`
4. 在自己的分支提交，不要推上 GitHub，不要合併到 main，由 PM 合併。
5. 回報：改了哪些檔案、沒測到什麼、需要 PM 改什麼。

### 測試放哪裡

不開瀏覽器就能跑整個遊戲：`tests/game.js`，用法寫在檔案開頭。`join` 會當成已經看過加點畫面；要測第一次自動打開，先寫 `newcomer=true`。也會當成農會的任務都做完了、有自己的田；要從頭做先寫 `farmer=true`。成就也當成都解過了，要測成就先寫 `newfeats=true`。好幾個人一起玩用 `tests/net.js` 的 `Net`，可以讓好幾支假手機透過有延遲、會斷線的假雲端連在一起。

| 內容 | 檔案（`tests/`） |
|---|---|
| 發亮的框（`core/coach.js`） | `newbie.test.js` |
| 看得到別人打了多少（`fight/hits.js`） | `slimes.test.js` |
| 打怪、招式、加點、買賣，其他沒有專用檔案的 | `play.test.js` |
| 技能點、強化招式 | `train.test.js` |
| 站著被圍住會不會打不死 | `tough.test.js` |
| 更強的史萊姆、重生、旁邊的人分經驗 | `slimes.test.js` |
| 新手目標、發呆、加點提示 | `newbie.test.js` |
| 櫃檯、「擺在哪裡」、家具分類、東西放在桌上 | `counter.test.js` |
| 成就 | `feats.test.js` |
| 背包裡的家具 | `bag.test.js` |
| 扭蛋機（含獎品平均不能比花的錢多） | `gacha.test.js` |
| 寵物 | `pet.test.js` |
| 拆整棟、背包、門牌、換顏色、地板樣式、躺床（後半會連到自己開的本機伺服器） | `house.test.js` |
| 農村：小貨車、種田、任務、留言、偷菜（最後連到自己開的本機伺服器） | `farm.test.js` |
| 坐船、多人同步 | `boat.test.js` |
| 登入畫面的湖、第一次進門的鏡頭和對話、等米時去坐船 | `arrive.test.js` |
| 上岸、空地、地名、小地圖 | `map.test.js` |
| 會變的湖、集章本、湖邊的跑腿 | `seals.test.js` |
| 攤子、小吃、送禮 | `stalls.test.js` |
| 飽足度 | `hunger.test.js` |
| 閒晃 | `wander.test.js` |
| 派對（裡面的 `Cloud` 是有頻道和家具、會照規則檢查的假雲端） | `party.test.js` |
| 雲端規則 | `rules.test.js` |
| 登入、好幾個人（連到真的本機伺服器） | `account.test.js` |
| 音樂、日夜和天氣 | `music.test.js`、`sky.test.js` |
| 介紹頁、檔案有沒有接好、`numbers.md` 是不是最新 | `guide.test.js`、`files.test.js` |
| 平衡模擬（不在 `npm test` 裡） | `balance.js`、好幾個人用 `balance-duo.js` |
