# 開 Firebase 的步驟

由專案主人自己做，免費方案不需要信用卡。後台的選單名稱可能會因為語言或改版稍有不同。

1. **建立專案**：到 https://console.firebase.google.com/ 登入，建立專案，名稱例如 `mama-lodge`。Google Analytics 用不到，可以關掉。
2. **建立資料庫**：Databases & Storage → Realtime Database → 建立資料庫（不是 Firestore）。位置選新加坡 `asia-southeast1`，**之後不能改**。模式選「鎖定模式」。
3. **貼規則**：資料庫的「規則」分頁，把原本的內容全部刪掉，貼上整份 `tools/rules.json`，按發布。
4. **設通關密語**：「資料」分頁，在最上層新增 `secret`，底下再新增 `code`，值填通關密語。
   - 至少 8 個字，**要有英文字母**。只填數字會被存成數字，大家都會登入不了。
   - 不要用 `2027`，那是公開的試玩密語。
5. **開匿名登入**：Security → Authentication → 登入方式 → 開啟「匿名」。
6. **拿網址和金鑰**：
   - 資料庫網址在「資料」分頁最上面，像 `https://xxx-default-rtdb.asia-southeast1.firebasedatabase.app`。
   - 齒輪 → 專案設定 → 一般 → 你的應用程式 → 新增網頁應用程式（不用勾 Hosting），設定裡的 `apiKey` 就是金鑰。
7. 填進 `js/core/base.js` 的 `CLOUD`，執行 `npm run cloud` 檢查。

`apiKey` 和資料庫網址本來就會公開在網頁裡，可以放心提交。**通關密語和服務帳戶的私密金鑰（.json 檔）不可以**寫進專案。

想在自己電腦上連到正式資料庫，網址加上 `?cloud`：http://localhost:8780/?cloud 。沒加就只會用本機存檔。
