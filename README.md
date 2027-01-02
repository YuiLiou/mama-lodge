# 一起改造民宿

馬馬娛樂公司的朋友一起玩的像素小遊戲：出門打史萊姆賺錢，回來買家具、換地板、畫畫，大家住同一間民宿。

**▶ 開始玩：https://yuiliou.github.io/mama-lodge/**

手機和電腦的瀏覽器都能玩，不用安裝。想先看角色和招式：[角色介紹](https://yuiliou.github.io/mama-lodge/guide.html)。

| 指令 | 做什麼 |
|---|---|
| `npm start` | 在 http://localhost:8780/ 試玩 |
| `npm start -- --lan` | 同一個 Wi-Fi 的手機也連得到 |
| `npm test` | 檢查檔案、每個角色玩一輪、存取規則、登入和好幾支手機一起玩 |
| `npm run cloud` | 檢查 Firebase 有沒有設定好 |
| `npm run usage` | 估算 Firebase 免費版夠玩多久 |
| `npm run stamp` | 上線前加上檔案版本號 |
| `npm run balance` | 模擬每個角色每分鐘賺多少、死幾次 |

第一次玩：自己取一組帳號和密碼就能進來，不用信箱，也不用申請。一個帳號可以玩全部 11 個角色，每個角色分開練。密碼忘了沒辦法找回。

不用安裝任何套件，只需要 Node 20 以上。試玩的存檔在 `.save/`，不會進到 git。

角色、職業和招式的介紹在 `guide.html`，不用登入就能看；網址後面加 `#lulu` 會直接打開那個角色。內容直接讀遊戲的檔案，不用另外更新。

第一次接手先看 [docs/handoff.md](docs/handoff.md)，要改程式先看 [CLAUDE.md](CLAUDE.md)，接下來要做什麼看 [docs/roadmap.md](docs/roadmap.md)。
