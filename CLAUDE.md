# 一起改造民宿：開發規則

第一次接手先看 [docs/handoff.md](docs/handoff.md)：怎麼開工、分工、測試、上線，還有專案主人決定過的事。

單頁 canvas 遊戲，沒有框架，也沒有打包步驟。介面文字、註解和說明一律用繁體中文。

## 誰改哪裡

資料夾就是分工。只改自己組的資料夾，需要動到別組或共用的地方，就在回報裡寫清楚要改什麼，由 PM 改。

| 組別 | 資料夾 | 內容 |
|---|---|---|
| PM | `js/core/`、`tools/`、`tests/`、`index.html` 的 script 清單 | 地圖、連線、錢包、操作、鏡頭、畫面主迴圈、存取規則 |
| 戰鬥組 | `js/fight/` | 能力、技能、血量、史萊姆、戰鬥畫面 |
| 民宿組 | `js/house/` | 商品、櫃檯（買東西的地方）、蓋房子、搬家具、房間與家具的圖 |
| 社交組 | `js/social/` | 固定對白、對話泡泡、公共頻道、跟物品聊天 |
| 地圖組 | `js/lake/`、`js/core/places.js`、`js/core/minimap.js` | 日月潭：湖的形狀和畫面、船、景點、船上對白（[docs/lake.md](docs/lake.md)）；空地、對岸、地名提示、小地圖（[docs/map.md](docs/map.md)） |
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

### 常用的共用東西

| 名稱 | 在哪 | 用途 |
|---|---|---|
| `W` | core/map.js | 雲端資料的本機副本。改完畫面要更新時呼叫 `layout()` 或 `paint()` |
| `S`、`me`、`P` | core/people.js | 自己、自己的帳號代號、畫面上所有人 |
| `roleOf(k)`、`nameOf(k)`、`isRole(r)` | core/people.js | 某個人現在的角色、「阿明（LuLu）」、是不是 11 個角色之一 |
| `nick(k)`、`isAccount(k)`、`isWho(k)`、`isOldWho(k)` | core/account.js | 帳號給人看的寫法、是不是帳號、是不是人（含改版前的）、是不是改版前的人 |
| `crew()`、`here(k)`、`whoNo(k)` | core/people.js | 畫面上的每個人、是不是在線上、每人固定的一個數字 |
| `knock()`、`openAccount()`、`pinOf()` | core/account.js、pin.js | 登入、建立帳號、把密碼算成 64 個字。只有 enter.js 會用 |
| `shared(f)` | house/item.js | 是不是大家都能收進倉庫的家具（民宿原有的、改版前的人買的） |
| `MENUS`、`menuKey(e,d)` | core/input.js | 可以用方向鍵選按鈕的視窗；新的選單視窗只有按鈕時，把 id 加進 `MENUS` 就好 |
| `showHome()`、`homeStay()`、`homeResume(k)` | core/home.js | 打開回首頁的確認視窗、是不是停在首頁、進遊戲時接回上次的狀況 |
| `bodySave()`、`bodyBack(k)` | core/home.js | 在這支裝置記下／接回血量、冷卻、倒下。新增只有自己知道的狀態（像冷卻）時要一起加進 `bodyNote`，不然重新整理就會重置 |
| `changeRole(r)`、`roleBlock()`、`showRoles()` | fight/roles.js | 換成某個角色、現在為什麼不能換（空白是可以）、打開選單 |
| `roleTurned(k)`、`endSpells(k)` | fight/roles.js | 有人換了角色時要做的事、收掉某個人正在放的招式 |
| `skyNow()`、`skyLamp()`、`skyOpen(x,y)`、`skyFix()` | core/sky.js | 現在的時段和天氣、燈多亮、這一格是不是露天、開發時固定天氣（也可以在網址加 `?sky=night,rain`），見 `docs/sky.md` |
| `clock` | core/people.js | 進遊戲後經過的秒數，動畫和冷卻都用它 |
| `srv()`、`NOW` | core/people.js、core/net.js | 估計的伺服器時間；寫入時請伺服器填時間 |
| `put(path,v)` | core/net.js | 寫一個地方，路徑從 `world/` 開始 |
| `commit(map)` | core/net.js | 一次改好幾個地方，路徑不含 `world/`，不是全部成功就是全部沒改 |
| `pay(n,map)` | core/purse.js | 扣錢並一起寫入 `map`，失敗會退錢。買藥時第三個參數填 `h` 或 `p` |
| `store` | core/net.js | 只留在這支手機的小資料 |
| `toast(m)`、`show(id)`、`open()`、`ui()` | core/ui.js、core/input.js | 提示、開視窗、有沒有視窗開著、更新按鈕 |
| `el()`、`mk()`、`rect()` | core/base.js | 做網頁元素、開畫布、畫方塊 |
| `fx` | fight/slimes.js | 飄起來的數字和小碎片 |
| `stat(k,i)`、`levelOf(k,r)` | fight/levels.js | 含升級的能力、等級。`k` 是人，`r` 是角色，不填就是現在的。算傷害和血量用 `stat`，算錢用 `ABILITY` |
| `levelKey(k,r)`、`mine(r)`、`saveAllLevels()` | fight/levels.js | 等級存在雲端的哪裡、自己某個角色還沒存好的進度、把每個角色都存好 |
| `shown(k,i)`、`spare(k)`、`GROW` | fight/levels.js | 給人看的能力值（整數）、還有幾點沒加、升級的強度 |
| `SKILL[r][i]`、`MOVE`、`UNLOCK`、`cast(i)` | fight/abilities.js、moves.js、skills.js | 每個角色三招的文字、效果、幾級學會、放第幾招 |
| `jobOf(r)`、`myJob()`、`skillKind(r,i)` | fight/jobs.js、health.js | 某個角色的職業（名稱、武器、攻擊方式）、自己現在的職業、某一招的類別。`r` 是**角色**，查人要寫 `jobOf(roleOf(k))` |
| `jobTag(r)`、`jobCard(r)`、`jobIcon(r,倍)`、`kindTag(r,i)` | fight/jobs.js | 畫面上的職業小標籤、職業卡、小圖示、招式類別的小標籤。每次都給新的元素 |
| `bolt()`、`showHit(r,p)`、`slash()` | fight/jobs.js | 射出一發、演出別人的攻擊、畫揮武器 |
| `perk`、`freeze(o,秒)`、`shove()` | fight/skills.js、moves.js | 隊友加成的結束時間、定住和推開史萊姆 |
| `PRESS`、`WINDOWS`、`GUIDE` | core/input.js | 快捷鍵和 H 說明。加快捷鍵時三個地方要一致 |
| `dodgeRate(k)` | fight/levels.js | 迴避率（%），由靈巧算出來 |
| `flask`、`drink(k)`、`perk.brew` | core/purse.js、fight/potions.js | 帶了幾瓶藥（`h` 補藥、`p` 攻擊藥）、喝一瓶、攻擊藥的結束時間 |
| `housed(f)`、`saveItem(f,v,cost)`、`BASICS` | house/item.js、carry.js、core/map.js | 東西還擺著嗎、存一件家具、民宿原有的家具 |
| `LAND`、`onLand()`、`landInside()` | house/land.js | 一區從第幾列開始、我在不在任何一塊空地、我在不在玩家蓋的屋內 |
| `PLOTS`、`plotAt(x,y)` | core/places.js | 三塊空地的範圍、這一格在哪一塊（`-1` 是都不在）。不要自己寫死 `x<42` 或 `y>=46` 來判斷空地 |
| `placeAt(px,py,在船上)`、`placeOf(k)`、`placeName(px,py)` | core/places.js | 這個點是哪個地區的代號、某個人在哪個地區、地名（屋裡寫房間） |
| `mapStale`、`guideSpot()` | core/places.js、minimap.js | 設成 `true` 小地圖就會重畫地形；有定義這個函式時，小地圖會標出它回傳的 `{x,y}` 點座標 |
| `landFloor(x,y)`、`landWall(t)` | house/land.js | 這格是不是玩家鋪的地板、這個代號是不是牆 |
| `landPlan` | house/land-plan.js | 正在蓋房子時不是 `null`，和 `C`（正在搬家具）一樣要擋住其他操作 |
| `packHouse(id)`、`bagIds()`、`bagOpen(o)` | house/pack.js | 某一格所在的整棟（自己的，回傳每一格的代號）、自己背包裡有哪幾棟、把背包的一筆讀出來（壞掉的是 `null`） |
| `plateText(o)`、`plateCut(字)` | house/plate.js | `W.land` 某一格的門牌（不是門或沒寫就是空白）、把字整理成最多 10 個字。改門那一格的資料時要用 `plateKeep(新的,原本的)` 把門牌帶著 |
| `nameAsk({title,text,label,value,acts})` | house/plate.js | 有一格可以打字的小視窗，已經處理中文輸入法的 Enter。沒有 `label` 就是只有按鈕的確認視窗 |
| `outdoors()` | fight/slimes.js | 在**有史萊姆的院子裡**。空地、步道、對岸都是 `false` |
| `afloat()`、`wild()` | fight/slimes.js | 我在船上（打不到、咬不到）、我在戶外或船上（回血比較慢） |
| `LODGE`、`MW`、`MH` | core/map.js | 民宿那一邊有幾格寬（42）、整張地圖幾格寬（140）、幾格高（116） |
| `S.b`、`BOATS`、`boatSeat(k)` | lake/boat.js | 自己的座位（沒坐船是空的）、兩艘船現在的狀況、某個人坐在哪艘船（沒有就是 `null`） |
| `boatBusy()` | lake/boat.js | 在船上就提示「先下船」並回傳 `true`。新的操作如果不該在船上做，開頭加 `if(boatBusy())return` |
| `lakeSpot(px,py)`、`onPier()`、`pierSpot(k,d)` | lake/lake.js、boat.js | 這個點是不是站不了人（水上、樹林）、我在不在任何一個碼頭、某個人站在碼頭的哪裡（`d` 是第幾個碼頭，不寫就是民宿） |
| `DOCKS`、`dockHere()`、`boatNote` | core/places.js、lake/shore.js、boat.js | 四個碼頭、我在第幾個碼頭、我留的「空船停在哪裡」字條 |
| `SHORE_THINGS`、`SHORE_TALK` | lake/shore-lines.js | 岸上可以看的東西和介紹、每個角色在每個地區說的話 |
| `STALLS`、`FOODS` | lake/stalls.js | 可以買東西的攤子和店、吃的。紀念品在 `GOODS` 裡，有 `only` 的就是；說明看 docs/stalls.md |
| `giftsTo(k)`、`sendGift(t,k)`、`openGifts()` | lake/snacks.js | 某個人還沒打開的禮物、送一份食物（會扣錢）、打開收到的禮物 |
| `partyNow()`、`partyHere()`、`openParty()` | social/party.js | 正在進行的派對（沒有就是 `null`）、我是不是在派對的客廳裡、打開派對視窗。派對是一則代號 `cparty` 開頭的頻道訊息，見 [docs/party.md](docs/party.md) |
| `partyOf(id)` | social/party.js | 這則頻道訊息是不是派對：是就回傳端了哪些食物，不是就回傳 `null` |
| `caseNow()`、`caseOn()`、`caseMen()`、`caseMan(id)`、`caseOpen()` | social/case.js | 正在解的或上次結束的小案件（從來沒接過就是 `null`）、只有正在倒數時才有的那一案、現在站在民宿裡的 NPC、某個 NPC（代號是 `~` 加角色，例如 `~lulu`）、打開線索本。NPC 不是人，不在 `P` 和 `crew()` 裡，也不會傳到雲端。每個人的題目不同；解案時說話要用 `caseSay()` 才會扣 3 秒；`CASE_WHO` 的順序和 `caseMake` 上線後不能改（[docs/case.md](docs/case.md)） |
| `npcSay([[角色,名字,一段話],…],done)` | social/npc-talk.js | 畫面下方的對話框，一次說一句，按空白鍵或點畫面才換下一句。角色填 `null` 是旁白，填 `STAFF` 是櫃檯人員；`done` 全部聽完才執行，中途按 Esc 離開不會 |
| `chatSend(字)` | social/chat.js | 在頻道說一句，回傳有沒有送出 |
| `talkTo(f)`、`talking(id)` | social/things.js | 跟物品聊天 |
| `chatLines()` | social/chat.js | 畫面上的頻道訊息 |
| `ITEM.push({order,label,run})` | house/item.js | 在物品選單加一個動作 |
| `counterSpot()`、`counterMan()` | house/counter.js | 要走到哪裡才能買東西 `{x,y}`（點座標）；櫃檯人員現在站在哪裡。櫃檯會被搬動，每次都要重新問。櫃檯被收起來或整個圍住時，櫃檯人員會改站在玄關走得到的地方 |
| `counterShop()`、`landShop()` | house/counter.js、land.js | 打開櫃檯的視窗、打開蓋房子的內容（不用走到櫃檯）。兩個共用 `#shop` |
| `placeAsk(f,go)` | house/counter.js | 新東西或倉庫的東西要擺在民宿還是自己的房子。沒有房子就直接擺，不會多問 |
| `STAFF` | house/counter.js | 櫃檯人員在 `BUB`、`cues` 裡的代號。不是人也不是角色，不會傳到雲端 |
| `hurt(o)`、`strike(o,n)` | fight/ | 被咬、打中史萊姆。船上和發呆時都沒有作用 |
| `guardOf(r)`、`biteCut()`、`NOVICE` | fight/jobs.js、health.js | 某個**角色**的受傷倍率、我現在被咬一口要乘多少（含前 3 級的新手保護） |
| `dozing()`、`stir()` | fight/idle.js | 我是不是在發呆（院子裡 10 秒沒操作）、當作剛剛有操作。測試裡讓角色站很久再打史萊姆，要先 `stir()` |
| `openPoints()` | fight/point-hint.js | 直接打開加點畫面。看過的帳號記在 `store` 的 `points` |
| `guideSpot()` | core/tour.js | 新手目標在地圖上的哪裡 `{x,y}`（和 `S.x`、`S.y` 同單位），不用走路或沒有目標是 `null`。會變，每次都要重新問 |
| `tourDid(id)`、`TOUR` | core/tour.js | 完成一個新手目標（`slime`、`buy`、`point`、`boat`），重複呼叫沒關係。進度記在 `store` 的 `tour` |
| `wandering(k)`、`wanderStart()`、`wanderStop(原因)` | social/wander.js | 某個人是不是在閒晃、開始、停止。任何操作、開視窗、受傷、換角色、斷線都會自動停，新功能通常不用管（[docs/wander.md](docs/wander.md)） |
| `GOODS_FAN` | social/thing-lines.js | 某個角色遇到櫃檯買的家具時的專屬對白，鍵是「角色 商品代號」。原有家具用 `FAN_TALK` |
| `SIDE_SHY` | core/tour.js | 會蓋到左上角那一欄的訊息。畫面上方多了新的提示，把 id 和「現在有沒有顯示」加進來，左上角會先讓開 |
| `SIDE_OWN`、`BUB_CLEAR` | core/tour.js、social/skit.js | 頭上的泡泡要避開的東西：左上角那一欄、畫面上固定的按鈕。橫拿手機避不開時會先淡出，說完再回來。上半部多了新的固定按鈕就加進來 |

## 不能破壞的事

- **錢**：買賣要用 `pay()`，錢和東西才會一起成功或一起失敗。賺錢只能靠打史萊姆，家具要有點貴。
- **櫃檯**：`reception` 是大家買東西的地方，不能收進倉庫，也不能搬出民宿。商品加上 `only` 就不會出現在櫃檯。
- **存檔代號**：商品、角色、房間的代號會寫進存檔，上線後不要改名。
- **人和角色**：用之前先想清楚是哪一種（見上面「人和角色是兩回事」）。`KEYS` 的順序會寫進對話的代號裡，不能改。
- **密碼**：`js/core/pin.js` 的鹽、次數和整理方式改了，大家都會登入不了。房間密碼和密碼不能寫進網址、`store`、console 或錯誤訊息，也不能把 `pinOf` 改成直接回傳原本的密碼。帳號的格式在 `core/account.js` 和 `tools/rules.json` 各檢查一次，要一起改。
- **派對的食物代號**：`PARTY_CODE`（social/party.js）一種食物一個字，會寫進頻道訊息的代號，上線後不能改也不能重排。新增食物要配一個還沒用過的字。
- **房子的代號**：`W.land` 的 `t`（0–39）對照表寫在 house/land.js 開頭，上線後不能改號。背包用 `BAG_CODE`（house/pack.js）把代號存成字，順序也不能改。
- **雲端用量**：Firebase 免費版每天只能下載 360 MB、同時 100 個連線。能由伺服器時間算出來的東西（例如史萊姆的位置）就不要傳。位置每秒最多傳 3 次，人越多越慢（`gap()`）。`people` 的 `x` 平常是整數，多 0.5 代表在閒晃，不要拿去做別的用途。每次寫入都要再花約 330 bytes 的回應，能合併的寫入就合併；改到傳輸時跑 `npm run usage`。
- **新的雲端欄位**：一定要同時改 `tools/rules.json` 和 `tests/rules.test.js`，由 PM 處理。上線時**先請專案主人重貼規則，再放新網頁**。
- **別人寫的字**：留言、字條、頻道一律用 `textContent`，不能用 `innerHTML`。
- **畫面**：先看 375 寬的手機。鏡頭跟著人，不要顯示整棟全景。按鈕至少 44px。角色名字不要推測性別。
- 不要放第二季劇本的內容或真相，也不要放密碼、信箱等個人資料。

## 提交的規則

- 作者和提交者都只填專案主人，不要填 Claude。新的環境第一次提交前先設定（這是 GitHub 的隱藏信箱，不要換成真的信箱）：

  ```bash
  git config user.name YuiLiou && git config user.email 13531669+YuiLiou@users.noreply.github.com && git config commit.gpgsign false
  ```
- 不簽名（上面最後一段）：雲端環境的簽名鑰匙不是專案主人的，GitHub 會標「Unverified」。
- 提交訊息和 PR 說明不要加 `Co-Authored-By: Claude`、`Claude-Session` 或「Generated with Claude Code」這類字。這一條優先於工具預設的寫法。
- 已經推上去的紀錄不改寫。

## 交件前

1. `npm test` 全部通過。新功能要在 `tests/play.test.js`、`tests/boat.test.js`、`tests/map.test.js` 或 `tests/rules.test.js` 加檢查；和登入、好幾個人一起玩有關的放 `tests/account.test.js`，它會連到真的本機伺服器。
2. 改到打怪、能力、技能、價錢時跑 `npm run balance`，把前後數字寫進回報。
3. 用瀏覽器在 375×812 實際看過。測試要用別的 port 和存檔，不要動到試玩的進度：
   `PORT=8781 LODGE_DB=/tmp/某個資料夾/world.json npm start`
4. 在自己的分支提交，不要推上 GitHub，不要合併到 main，由 PM 合併。
5. 回報：改了哪些檔案、沒測到什麼、需要 PM 改什麼。

坐船和多人同步的檢查在 `tests/boat.test.js`，上岸、空地、地名和小地圖在 `tests/map.test.js`。兩個檔案共用 `tests/net.js` 的 `Net`，可以讓好幾支假手機透過有延遲、會斷線的假雲端一起玩。

寫自動測試時，`tests/game.js` 可以不開瀏覽器就把整個遊戲跑起來，用法寫在檔案開頭。`join` 會當成已經看過加點畫面；要測第一次自動打開，先寫 `newcomer=true`。閒晃的檢查在 `tests/wander.test.js`，小案件在 `tests/case.test.js`，派對在 `tests/party.test.js`（裡面的 `Cloud` 是有頻道和家具、會照規則檢查的假雲端）。新手目標、發呆、加點提示的檢查在 `tests/newbie.test.js`，櫃檯和「擺在哪裡」在 `tests/counter.test.js`，拆整棟、背包、門牌在 `tests/house.test.js`（後半會連到自己開的本機伺服器）。
