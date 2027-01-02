# 共用的函式和變數

要用別組的東西、或要新增共用名稱之前來這裡查，**不用整份看**，搜尋名字或看自己那一組就好：

```bash
grep -n "partyNow" docs/shared.md
```

每個人都會用到的十幾個（`W`、`roleOf`、`crew`、`pay`……）在 [CLAUDE.md](../CLAUDE.md)。`k` 是人、`r` 是角色。新增給別組用的名稱時，在這裡加一列。

## 畫面、操作、帳號（js/core/）

| 名稱 | 在哪 | 用途 |
|---|---|---|
| `knock()`、`openAccount()`、`pinOf()` | core/account.js、pin.js | 登入、建立帳號、把密碼算成 64 個字。只有 enter.js 會用 |
| `MENUS`、`menuKey(e,d)` | core/input.js | 可以用方向鍵選按鈕的視窗；新的選單視窗只有按鈕時，把 id 加進 `MENUS` 就好 |
| `toastT` | core/ui.js | 不是 0 就代表畫面上有提示。自己跳出來、晚一點說也沒關係的提示，要先等它變回 0，才不會蓋掉「沒有成功」這種 |
| `showHome()`、`homeStay()`、`homeResume(k)` | core/home.js | 打開回首頁的確認視窗、是不是停在首頁、進遊戲時接回上次的狀況 |
| `bodySave()`、`bodyBack(k)` | core/home.js | 在這支裝置記下／接回血量、冷卻、倒下。新增只有自己知道的狀態（像冷卻）時要一起加進 `bodyNote`，不然重新整理就會重置 |
| `drawSnowy(g,c,x,y)`、`snowed(g,f)`、`snowArt(c,g)`、`snowPen(r,h)`、`SNOW` | core/sky.js、core/base.js | 戶外的雪另外畫一層，晴天和雨天不畫，見 `docs/sky.md` |
| `skyNow()`、`skyLamp()`、`skyOpen(x,y)`、`skyFix()` | core/sky.js | 現在的時段和天氣、燈多亮、這一格是不是露天、開發時固定天氣（也可以在網址加 `?sky=night,rain`），見 `docs/sky.md` |
| `PRESS`、`WINDOWS`、`GUIDE` | core/input.js | 快捷鍵和 H 說明。加快捷鍵時三個地方要一致 |
| `flask`、`drink(k)`、`perk.brew` | core/purse.js、fight/potions.js | 帶了幾瓶藥（`h` 補藥、`p` 攻擊藥）、喝一瓶、攻擊藥的結束時間 |
| `belly`、`starving()`、`bellyCast(第幾招)`、`fillOf(食物)` | fight/hunger.js | 我的飽足度 0～100、是不是太餓（不回血還扣血）、放招式扣飽足度、這種食物會飽多少 |
| `LODGE`、`MW`、`MH` | core/map.js | 民宿那一邊有幾格寬（42）、整張地圖幾格寬（156）、幾格高（116） |
| `guideSpot()` | core/tour.js | 新手目標在地圖上的哪裡 `{x,y}`（和 `S.x`、`S.y` 同單位），不用走路或沒有目標是 `null`。會變，每次都要重新問 |
| `tourDid(id)`、`TOUR` | core/tour.js | 完成一個新手目標（`slime`、`skill`、`buy`、`point`、`boat`、`ita`），重複呼叫沒關係。進度記在 `store` 的 `tour` |
| `coachMarks`、`coachDid(id)`、`coachTick()` | core/coach.js | 發亮的框：現在框著哪些按鈕、這件事做過了（之後不再框）、每一格檢查一次。做過什麼記在 `store`，每個帳號分開 |
| `SIDE_SHY` | core/tour.js | 會蓋到左上角那一欄的訊息。畫面上方多了新的提示，把 id 和「現在有沒有顯示」加進來，左上角會先讓開 |
| `SIDE_OWN`、`BUB_CLEAR` | core/tour.js、social/skit.js | 頭上的泡泡要避開的東西：左上角那一欄、畫面上固定的按鈕。橫拿手機避不開時會先淡出，說完再回來。上半部多了新的固定按鈕就加進來 |

## 戰鬥（js/fight/）

| 名稱 | 在哪 | 用途 |
|---|---|---|
| `changeRole(r)`、`roleBlock()`、`showRoles()` | fight/roles.js | 換成某個角色、現在為什麼不能換（空白是可以）、打開選單 |
| `roleTurned(k)`、`endSpells(k)` | fight/roles.js | 有人換了角色時要做的事、收掉某個人正在放的招式 |
| `hitMark(o,n)`、`hitNote()`、`hitSeen(p,h)`、`hitLive(i,n)` | fight/hits.js | 記下我打了多少、要傳給別人的字（`people` 的 `h`）、收到別人的、別人把這一隻打到剩多少 |
| `fx` | fight/slimes.js | 飄起來的數字和小碎片 |
| `levelKey(k,r)`、`mine(r)`、`saveAllLevels()` | fight/levels.js | 等級存在雲端的哪裡、自己某個角色還沒存好的進度、把每個角色都存好 |
| `shown(k,i)`、`grown(k,i)`、`spare(k)`、`GROW` | fight/levels.js | 給人看的能力值（整數）、比原本多了幾點（自己加的 `gained` 再加上升級自動加的）、還有幾點沒加、升級的強度 |
| `SKILL[r][i]`、`MOVE`、`UNLOCK`、`cast(i)` | fight/abilities.js、moves.js、skills.js | 每個角色三招的文字、效果、幾級學會、放第幾招 |
| `jobOf(r)`、`myJob()`、`skillKind(r,i)` | fight/jobs.js、health.js | 某個角色的職業（名稱、武器、攻擊方式）、自己現在的職業、某一招的類別。`r` 是**角色**，查人要寫 `jobOf(roleOf(k))` |
| `jobTag(r)`、`jobCard(r)`、`jobIcon(r,倍)`、`kindTag(r,i)` | fight/jobs.js | 畫面上的職業小標籤、職業卡、小圖示、招式類別的小標籤。每次都給新的元素 |
| `bolt()`、`showHit(r,p)`、`slash()`、`trail()`、`pop(b)` | fight/jobs.js | 射出一發、演出別人的攻擊、畫揮武器、揮出去的光、打中炸開的光 |
| `perk`、`freeze(o,秒)`、`shove()` | fight/skills.js、moves.js | 隊友加成的結束時間、定住和推開史萊姆 |
| `trained(k,第幾招)`、`trainSpare(k)`、`skillCool(k,第幾招)`、`levelNote(k,r)` | fight/levels.js | 某一招強化幾級、還有幾點技能點、強化後的冷卻秒數、等級存到雲端的那一筆 |
| `trainMost(r,第幾招)` | fight/abilities.js | 這一招最多強化幾級（加傷害的 20，其他 9） |
| `TRAIN`、`trainUp(r,第幾招,種類,幾級)`、`trainText()`、`trainRule()` | fight/abilities.js | 技能點的強度、強化加了多少、給人看的寫法。招式扣血用 `smite(u,o,n)`（fight/moves.js）才會算進去 |
| `dodgeRate(k)` | fight/levels.js | 迴避率（%），由靈巧算出來 |
| `near`、`nearWho()` | core/people.js | 旁邊最近的東西；`nearWho()` 是旁邊的人，不是人就是空字串。買來的家具也有 `k`（主人），**不要用 `near.k` 判斷是不是人** |
| `outdoors()` | fight/slimes.js | 在**史萊姆荒地裡**（伊達邵南邊）。農村、空地、步道、荒地入口都是 `false` |
| `afloat()`、`wild()` | fight/slimes.js | 我在船上（打不到、咬不到）、我在戶外或船上（回血比較慢） |
| `hurt(o)`、`strike(o,n)` | fight/ | 被咬、打中史萊姆。船上和發呆時都沒有作用 |
| `guardOf(r)`、`biteCut()`、`NOVICE` | fight/jobs.js、health.js | 某個**角色**的受傷倍率、我現在被咬一口要乘多少（含前 3 級的新手保護） |
| `dozing()`、`stir()` | fight/idle.js | 我是不是在發呆（荒地裡 10 秒沒操作）、當作剛剛有操作。測試裡讓角色站很久再打史萊姆，要先 `stir()` |
| `openPoints()` | fight/point-hint.js | 直接打開加點畫面。看過的帳號記在 `store` 的 `points` |
| `farmHeld()`、`farmStuck()`、`farmHow()` | fight/levels.js | 農夫資格不夠，被擋在 15、25、35、45 級了嗎（`FARM_GATES`）、經驗也滿了嗎、還差什麼的說明 |
| `IMP`、`IMPS`、`SORT.x.beast`、`boss` | fight/slimes.js | 小惡魔多久換位置、幾個人時的機率（`impNext`、`impAt(i)`）、四種強度；`beast` 是不叫史萊姆的魔物，`boss` 會寫名字、血條比較長 |
| `yardTier()`、`slimeKind(i,n,t)`、`restOf(o)` | fight/slimes.js | 荒地裡的等級算第幾階（0–10）、第 i 隻的第 n 次是哪一種、這一筆幾毫秒後重生。只有打倒的人算 `t` 和 `w`，其他人照存下來的看 |
| `spotOf(i)`、`nearXp(i,sort)`、`NEARBY` | fight/slimes.js、combat.js | 某一隻現在（或剛被打倒時）在哪裡、旁邊的人分到經驗、多近和分多少 |
| `bars(k,滿格)`、`BAR_TOP` | fight/health.js | 能力條、滿級也放得下的長度（1 級的畫面用 10） |
| `yardTop()`、`yardUps()`、`restFor(人數,共升幾級)`、`yardRest(種類)` | fight/slimes.js | 荒地裡最高幾級、每個人升過的級數加起來、這樣的荒地幾秒重生、現在打倒的幾秒重生 |
| `wastedPoints()`、`blowOf(job,d)`、`TAP` | fight/health.js、jobs.js | 有幾點加在沒有效果的能力上、近戰打中的手感、平常的手感 |
| `cutTop()` | core/update.js | 第三招的橫幅從哪裡開始畫（角色腳下）。介紹頁另外寫在 `stand-in.js` |

## 民宿和蓋房子（js/house/）

| 名稱 | 在哪 | 用途 |
|---|---|---|
| `shared(f)` | house/item.js | 是不是大家都能收進倉庫的家具（民宿原有的、改版前的人買的） |
| `housed(f)`、`saveItem(f,v,cost)`、`BASICS` | house/item.js、carry.js、core/map.js | 東西還擺著嗎、存一件家具、民宿原有的家具 |
| `LAND`、`onLand()`、`landInside()` | house/land.js | 農村的田從第幾列開始、我在不在任何一塊空地、我在不在玩家蓋的屋內 |
| `landFloor(x,y)`、`landWall(t)` | house/land.js | 這格是不是玩家鋪的地板、這個代號是不是牆 |
| `landParts(o)`、`landJoin(p)`、`landLow(x,y)` | house/land.js | 一格的兩層：`{top,low}` 上面的東西和底下的地板，沒有是 -1；變回存檔的 `t`、`f`；這一格上面有東西時底下的地板。`landAt` 只回答上面那一層 |
| `yardGoods(t)`、`f.yard` | house/goods.js、core/map.js | 這種商品、這件家具能不能放在空地沒鋪地板的草地上 |
| `mailHomes()`、`mailPlan(t,c,z)` | lake/stalls.js | 可以寄到哪些自己的家 `[[第幾塊空地, 怎麼稱呼]]`；寄過去會怎樣，`z` 是 -1 就是民宿 |
| `landRefund(o)`、`landCost(c,o)` | house/land.js | 整格拆掉退多少、把 `o` 改成 `c` 要多少錢（沒變的那一層不算） |
| `landPlan` | house/land-plan.js | 正在蓋房子時不是 `null`，和 `C`（正在搬家具）一樣要擋住其他操作 |
| `isBed(f)`、`bedOf(p)`、`bedMine()`、`lieDown(f)`、`getUp()`、`bedHome(k,f)` | house/bed.js | 是不是能躺的床、某個人躺在哪張床上（沒有是 `undefined`）、我躺著嗎、躺下、起來、這張床是不是在自己蓋的房子裡 |
| `paintTap(x,y)`、`landButton()`、`landPick`、`landAsk(種類)`、`landBegin(工具)` | house/paint.js、land-plan.js | 選要換顏色的房子、右下角的圓鈕、現在選的樣式、先挑樣式再開始蓋、從選單開始蓋（會先挑樣式；`landStart` 不會） |
| `featsOpen()`、`featMark(id)`、`featGot(id)` | social/feats.js | 打開成就、記下一件沒有別的紀錄可以看的事、有沒有解開。清單是 `FEATS` |
| `furnsOf()`、`furnBag(f)`、`furnOut(o)` | house/bag-box.js | 背包裡的家具、把自己的家具收進背包、拿出來擺。最多 `FURN_BAG` 件；正在擺的時候 `C.bag` 是哪一格 |
| `openBag()`、`mealsOf()`、`mealIn(t,send)`、`foodBag(t)`、`dishBag(f)` | house/bag-box.js | 打開背包、背包裡自己放的食物、和付錢或拿走家具一起放進去、買了放進背包、擺出來的收進背包 |
| `petStarving()`、`petTummy(t)` | house/pet.js | 跟著自己的寵物是不是太餓（不幫忙打）、某一種的飽足度 |
| `packHouse(id)`、`bagIds()`、`bagOpen(o)` | house/pack.js | 某一格所在的整棟（自己的，回傳每一格的代號）、自己背包裡有哪幾棟、把背包的一筆讀出來（壞掉的是 `null`） |
| `plateText(o)`、`plateCut(字)` | house/plate.js | `W.land` 某一格的門牌（不是門或沒寫就是空白）、把字整理成最多 10 個字。改門那一格的資料時要用 `plateKeep(新的,原本的)` 把門牌帶著 |
| `nameAsk({title,text,label,value,acts})` | house/plate.js | 有一格可以打字的小視窗，已經處理中文輸入法的 Enter。沒有 `label` 就是只有按鈕的確認視窗 |
| `ITEM.push({order,label,run})` | house/item.js | 在物品選單加一個動作 |
| `counterSpot()`、`counterMan()` | house/counter.js | 要走到哪裡才能買東西 `{x,y}`（點座標）；櫃檯人員現在站在哪裡。櫃檯會被搬動，每次都要重新問。櫃檯被收起來或整個圍住時，櫃檯人員會改站在玄關走得到的地方 |
| `gachaPage(f)`、`gachaTurn(f)` | house/gacha.js | 玄關的扭蛋機：打開、轉一次。價錢 `GACHA_P`，獎品和機率 `GACHA` |
| `openMall()` | house/pet.js | 右下角的「商城」：不用走到櫃檯就能買寵物、零食、飼料、藥水（`MALL_TABS`）。一樣是 `#shop`，`shopMall` 是現在開的是不是商城 |
| `counterShop()`、`landShop()` | house/counter.js、land.js | 打開櫃檯的視窗、打開蓋房子的內容（不用走到櫃檯）。兩個共用 `#shop`，`shopLand` 是現在開的是不是蓋房子，看得到的分頁不一樣（`LAND_TABS`） |
| `placeAsk(f,go)` | house/counter.js | 新東西或倉庫的東西要擺在民宿還是自己的房子。沒有房子就直接擺，不會多問 |
| `deskAt(x,y,f)`、`deskUp(f,x,y)`、`f.on` | core/map.js | 這一格的桌子、小東西放在桌上時圖要往上幾點、這件東西現在放在哪張桌子上（沒有是 `null`）。小東西是 `GOODS` 的 `tiny`，桌子是 `top`；民宿原有的桌子（餐桌、派對餐桌、露台桌、修圖桌、流理台、鞋櫃）的 `top` 寫在 core/map.js。桌子最多兩格深 |
| `WARES` | house/shop.js | 櫃檯「家具」的分類。新的家具要放進其中一類，`npm test` 會檢查 |
| `petOut(k)`、`petName(k,t)`、`petLv(k,t)` | house/pet.js | 這個人帶著哪一種寵物（沒有是空字串）、名字、等級。`k` 是人，`t` 是種類。位置在 `petAt[k]` |
| `petHit(t,lv)` | house/pet.js | 某種寵物在某一級打一下多痛 |
| `STAFF` | house/counter.js | 櫃檯人員在 `BUB`、`cues` 裡的代號。不是人也不是角色，不會傳到雲端 |

## 聊天、派對、閒晃（js/social/）

| 名稱 | 在哪 | 用途 |
|---|---|---|
| `partyNow()`、`partyHere()`、`openParty()` | social/party.js | 正在進行的派對（沒有就是 `null`）、我是不是在派對的客廳裡、打開派對視窗。派對是一則代號 `cparty` 開頭的頻道訊息，見 [docs/party.md](party.md) |
| `partyOf(id)` | social/party.js | 這則頻道訊息是不是派對：是就回傳端了哪些食物，不是就回傳 `null` |
| `skyStage` | core/sky.js | 只把自己畫面的天空固定成某個時段和天氣，`null` 是照平常的時間 |
| `npcSay([[角色,名字,一段話],…],done)` | social/npc-talk.js | 畫面下方的對話框，一次說一句，按空白鍵或點畫面才換下一句。角色填 `null` 是旁白，填 `STAFF` 是櫃檯人員；`done` 全部聽完才執行，中途按 Esc 離開不會 |
| `lakeWord(誰)`、`lakeAsk(誰,正事,選項)`、`LAKE_FOLK` | lake/lake-life.js | 湖邊的人開口的第一句（看天氣和時段，剛說過就不再寒暄）、先寒暄再問、船家和老闆的名字與頭像 |
| `arrive` | lake/arrive.js | 新帳號第一次進門正在看湖，不是就是 `null`。這時候不能走路、按鈕收起來，會跳出來的東西要先檢查 |
| `lakeScene(g,w,h,x,y,t)` | lake/arrive.js | 在別的畫布上畫湖的一塊，不畫人，`x`、`y` 是正中間 |
| `tripGoal()`、`tripTurn(to)` | lake/trip.js | 等第一批米時去坐船的目標（沒有就是 `null`）；在船上往 `to`（第幾個碼頭，或 `frogs` 這種只能在船上看的景點）要指幾度，照開得過去的水路算 |
| `shoreWay(to,spot,how)` | lake/trip.js | 做左上角的目標時，走路和坐船該指哪裡、寫什麼。已經在那一邊的岸上就照 `spot`、`how` |
| `lakeFog()`、`lakeGold()`、`frogsUp()`、`egretsUp()`、`meteorNow()`、`fishNow()` | lake/mood.js | 現在的湖是什麼樣子，每支手機一樣 |
| `sealAdd(代號)`、`spotNote(地方)`、`sealsOpen()` | lake/seals.js | 蓋一個章（已經有就是 `false`）、第一次走到一個地方那行小字、打開集章本 |
| `cardFree()` | lake/seals.js | 現在可不可以跳卡片（沒有視窗、沒有別的卡片、地名也說過了） |
| `errandNow()`、`errandGoal()`、`errandAt(攤子)` | lake/errand.js | 正在做的跑腿、左上角的目標、這個老闆現在有沒有事（`want`、`back`、`ask`、`wait`） |
| `npcAsk([[角色,名字,一段話],…],[[選項,做什麼],…])`、`NPC_FACE` | social/npc-talk.js | 說完出現選項的對話，像 RPG。一開始停在第一個選項，所以把「要」放第一個、「先不要」放最後；會弄丟東西的（換一件工作）不能放第一個。選項剛出來 0.25 秒內按了不算。新的 NPC 在 `NPC_FACE` 加頭像函式 |
| `chatSend(字)` | social/chat.js | 在頻道說一句，回傳有沒有送出 |
| `talkTo(f)`、`talking(id)` | social/things.js | 跟物品聊天 |
| `chatLines()` | social/chat.js | 畫面上的頻道訊息 |
| `wandering(k)`、`wanderStart()`、`wanderStop(原因)` | social/wander.js | 某個人是不是在閒晃、開始、停止。任何操作、開視窗、受傷、換角色、斷線都會自動停，新功能通常不用管（[docs/wander.md](wander.md)） |
| `GOODS_FAN` | social/thing-lines.js | 某個角色遇到櫃檯買的家具時的專屬對白，鍵是「角色 商品代號」。原有家具用 `FAN_TALK` |

## 農村（js/farm/）

| 名稱 | 在哪 | 用途 |
|---|---|---|
| `farmOf(k)` | farm/field.js | 某個人的田：第幾塊 `p`、做完幾個任務 `q`、點數 `x`、材料 `b`。亂寫的資料會當作沒有，**不要直接讀 `W.farms`** |
| `fieldOf(k)`、`fieldWho(n)` | farm/field.js | 某個人是第幾塊田（-1 是沒有）、第幾塊田是誰的 |
| `rowOf(k,i)`、`rowLeft(k,i)`、`rowStage(k,i)`、`rowWet(k,i)` | farm/field.js | 某一壟種了什麼、還要幾毫秒、長到第幾階段（3 是熟了）、誰澆過水。`k` 可以是 `'demo'` |
| `canLoot(k,i)`、`loot(k,i)`、`lootBy(k,i)`、`lootMost(作物)`、`lootClear(i)` | farm/loot.js | 我現在能不能偷這一壟、偷一份、誰偷過、最多被偷幾份、收成時要一起清掉的紀錄 |
| `farmSave(map)` | farm/field.js | 一次寫好幾個地方，成功才改畫面。一次只做一件 |
| `farmWork(字,幾秒,做完)` | farm/field.js | 按一下就自己跑進度條的事，走開就停 |
| `CROPS`、`needText(need)` | farm/crops.js | 作物和料理材料的寫法 |
| `choreNow()`、`choreStep(哪一種)`、`choreFor(攤子)` | farm/chores.js | 手上的農會小工作、做好一份、這一攤是不是在等東西 |
| `farmerLv(k)`、`farmerTitle(k)`、`rankShine(人,大字,第幾級,播完做什麼)`、`rankBusy(k)` | farm/farmer.js | 農夫等級（0 是還沒登記）、稱號、升級的白光、是不是正在放 |
| `DECOS`、`decoOf(k,鍵)`、`decoSpare()` | farm/decor.js | 田邊的裝飾、某個人有沒有和擺在哪、自己還能用幾點 |
| `questDone(i)`、`farmGoal()` | farm/quests.js | 慶祝任務完成、現在該做的農會任務（給新手引導） |
| `foodPay(q,map)` | farm/coop.js | 付一份食物：錢和材料在同一次寫入。買、送、帶回家都用它 |
| `truckAsk(id)`、`truckGo(id)`、`truckVia(p)` | farm/truck.js | 司機用對話框問要不要搭小貨車（按鈕都用這個）、直接出發、要去湖的這一邊時先指向小貨車 |

## 湖、對岸、地圖（js/lake/、js/core/places.js、minimap.js）

| 名稱 | 在哪 | 用途 |
|---|---|---|
| `PLOTS`、`plotAt(x,y)` | core/places.js | 兩塊空地的範圍、這一格在哪一塊（`-1` 是都不在）。不要自己寫死 `x<42` 或 `y>=46` 來判斷空地 |
| `placeAt(px,py,在船上)`、`placeOf(k)`、`placeName(px,py)` | core/places.js | 這個點是哪個地區的代號、某個人在哪個地區、地名（屋裡寫房間） |
| `mapStale`、`guideSpot()` | core/places.js、minimap.js | 設成 `true` 小地圖就會重畫地形；有定義這個函式時，小地圖會標出它回傳的 `{x,y}` 點座標 |
| `S.b`、`BOATS`、`boatSeat(k)` | lake/boat.js | 自己的座位（沒坐船是空的）、兩艘船現在的狀況、某個人坐在哪艘船（沒有就是 `null`） |
| `boatBusy()` | lake/boat.js | 在船上就提示「先下船」並回傳 `true`。新的操作如果不該在船上做，開頭加 `if(boatBusy())return` |
| `lakeSpot(px,py)`、`onPier()`、`pierSpot(k,d)` | lake/lake.js、boat.js | 這個點是不是站不了人（水上、樹林）、我在不在任何一個碼頭、某個人站在碼頭的哪裡（`d` 是第幾個碼頭，不寫就是水社碼頭） |
| `DOCKS`、`dockHere()`、`boatNote` | core/places.js、lake/shore.js、boat.js | 四個碼頭、我在第幾個碼頭、我留的「空船停在哪裡」字條 |
| `SHORE_THINGS`、`SHORE_TALK` | lake/shore-lines.js | 岸上可以看的東西和介紹、每個角色在每個地區說的話 |
| `STALLS`、`FOODS` | lake/stalls.js | 可以買東西的攤子和店、吃的。紀念品在 `GOODS` 裡，有 `only` 的就是；說明看 docs/stalls.md |
| `giftsTo(k)`、`sendGift(t,k)`、`openGifts()` | lake/snacks.js | 某個人還沒打開的禮物、送一份食物（會扣錢）、打開收到的禮物 |
