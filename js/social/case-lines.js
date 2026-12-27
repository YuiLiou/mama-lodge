'use strict';
/* 小案件共用的台詞（流程在 case.js，設計在 docs/case.md）。三個故事各有一個檔案：case-donut.js、case-router.js、case-slime.js。
   NPC 一次只說一句，句子用「。！？」分開（npc-talk.js），所以一句不要太長。不要推測角色性別。
   一個故事要有：
   name 標題、short 分享時的案名、who 四個嫌疑人（順序會決定題目，上線後不能改）、all 有幾題、step 再接到時往前跳幾題（沒有就隨機抽）、
   make(n) 第 n 題的內容（一定有 who 犯人、odd 八卦在講誰，都是 who 的第幾個；上線後不能改算法）、ids(q) 線索的順序、clue(id,q) 線索的內容、
   note(i,q) 線索本裡嫌疑人旁邊的字、asks(q) 要回答的題目、key(q) 正確答案、lim 每一題有幾個選項、solved(q)、mine(a,q) 結局的說明、
   order 是不是排順序的、gossip 說八卦的人、stand 站的位置、open again late end 是 LuLu 說的話，
   folk 四個嫌疑人（say 閒聊、own 自白、odd 八卦、why 八卦的真相）、seen 證人和說八卦的人（out 線索、say 閒聊、why 揭曉八卦前說的）、
   away 和案子無關的四個人說的話：他們也會在民宿裡，可以聊聊，但沒有線索，所以不要寫會讓人誤會的事 */
const CASE_PLOT={};
const caseFill=(s,q)=>s.replace(/\{(\w)\}/g,(_,k)=>q[k]);
/* 站的位置 [第幾格, 第幾格]，被家具擋住就站到同一個房間最近的空位。不要緊貼著要檢查的東西，不然會按到人。LuLu 一直都在，要排第一個 */
const CASE_SPOT={lulu:[22,6],kitchen:[9,10],living:[16,10],studio:[33,10],bedroom:[7,22],door:[24,23],deck:[32,21]};
/* 和案子無關的四個人（away）照順序站這裡：走廊、廚房、器材室、客廳 */
const CASE_REST=[[14,15],[4,5],[31,6],[23,10]];
const CASE_LULU={
 how:['頭上有放大鏡的人，都可以問。有放大鏡的東西，可以檢查，順序隨便。沒有放大鏡的人，只能陪汝聊聊。','汝只有三分鐘，答案也只能說一次。別人說話時，吾會讓時間停住，每次收三秒當作代價。準備好了嗎？……開始。'],
 go:'一樣三分鐘，答案只能說一次。……開始。',
 told:'{f}被搬走之前，吾先看過了。',
 win:'完美破案。汝之眼，已不輸吾之闇影之眼。',
 miss:'可惜。汝的推理，和線索對不上。',
 self:'……等等，那不就是我嗎？'
};
/* 和扮演同一個角色的 NPC 閒聊：p 是玩家，i 是 NPC */
const CASE_TWIN=['p:你……長得好像我。','i:這句話應該是我說的。'];
const CASE_RANK=['神速名偵探','名偵探','見習偵探'];
const CASE_WRONG='冤案製造者',CASE_LATE='晚了一步的偵探';
const CASE_TELL='我花了 {s}，破了{n}，稱號是{x}！';
