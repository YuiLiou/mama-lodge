# 一起改造民宿

馬馬娛樂公司 11 個人一起玩的像素小遊戲：出門打史萊姆賺錢，回來買家具、換地板、畫畫，大家住同一間民宿。

| 指令 | 做什麼 |
|---|---|
| `npm start` | 在 http://localhost:8780/ 試玩，通關密語 `2027` |
| `npm start -- --lan` | 同一個 Wi-Fi 的手機也連得到 |
| `npm test` | 檢查檔案、每個角色玩一輪、存取規則 |
| `npm run cloud` | 檢查 Firebase 有沒有設定好 |
| `npm run usage` | 估算 Firebase 免費版夠玩多久 |
| `npm run stamp` | 上線前加上檔案版本號 |
| `npm run balance` | 模擬每個角色每分鐘賺多少、死幾次 |

不用安裝任何套件，只需要 Node 20 以上。試玩的存檔在 `.save/`，不會進到 git。

角色、職業和招式的介紹在 `guide.html`，不用登入就能看；網址後面加 `#lulu` 會直接打開那個角色。內容直接讀遊戲的檔案，不用另外更新。

要改程式先看 [CLAUDE.md](CLAUDE.md)，接下來要做什麼看 [docs/roadmap.md](docs/roadmap.md)。
