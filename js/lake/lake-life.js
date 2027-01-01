'use strict';
/* ───────── 在日月潭過日子 ─────────
   船家、櫃檯人員、攤子老闆開口的第一句，像每天見面的鄰居：聊天氣、聊湖、聊剛煮好什麼（專案主人要的是「在日月潭生活的感覺」，不是介紹店家）。
   「rain|話」是那種天氣或時段才說的（snow rain clear cloudy、dawn day dusk night），沒有寫的隨時都能說。
   每句最多 40 字，用那個人自己的口氣，不推測性別，不要寫價錢 */
const LAKE_LIFE={
 boat:['snow|船篷剛掃完雪，等一下又要掃了。','rain|雨打在湖上很好聽，船篷夠大，淋不到你。','clear|今天看得到對岸的樹，一棵一棵的。','dawn|這麼早？湖上的霧還沒散，最安靜就是現在。','dusk|再晚一點，伊達邵的燈籠就會亮了。','night|晚上我開慢一點，不要吵到睡在湖邊的鳥。','我每天繞這座湖，還是看不膩。','剛剛有條大魚跳起來，你要是早來一點就看到了。'],
 staff:['snow|回來啦？鞋子上的雪踩一踩再進來。','rain|外面在下雨吧，先把傘靠在門邊。','dawn|起得真早，湖上的霧正漂亮。','night|還沒睡啊？玄關的燈我都留著。','clear|天氣這麼好，床單曬一下就乾了。','回來啦，今天過得怎麼樣？','剛泡好一壺紅茶，整個玄關都是香的。'],
 eggs:['snow|來來來，靠鍋子近一點，這裡最暖。','rain|雨天的滷鍋特別香，你有沒有聞到？','dawn|第一鍋剛滷好，你今天是頭一個。','night|剩最後半鍋了，吃完阿嬤就收攤。','又瘦了喔？來，吃顆蛋再走。','這鍋是用湖邊山上的茶葉滷的，滷了好幾個鐘頭。'],
 giftlake:['snow|下雪天沒什麼人，我都坐在窗邊看湖。','rain|進來躲雨也可以，不買沒關係。','clear|今天窗外那片湖比店裡什麼都好看。','我在這裡開店好久了，湖每天都長得不一樣。','你坐船來的？船家剛剛還在這裡喝茶。'],
 snacks:['snow|手都凍紅了，先來鍋子旁邊烘一下。','rain|下雨天船比較少，東西都留給熟客。','night|今晚風大，吃點熱的再坐船。','剛下船吧？我看你走路還在晃。','剛起鍋，再晚一點就被隔壁攤的人買走了。'],
 mushroom:['snow|下雪天烤香菇，整條街都圍過來。','rain|一下雨，山上的香菇就長得快。','dusk|天快黑了，炭火看起來特別紅。','香菇早上才從魚池的山裡採下來。','等一下喔，這一面再烤一下就好。'],
 tea:['snow|外面白成這樣，茶要喝燙一點的。','rain|雨天的茶最慢涼，可以坐久一點。','dawn|第一泡最香，你來得剛好。','這茶就種在魚池的山坡上，走路就到。','坐啊，不趕時間吧？湖又不會跑。'],
 giftstreet:['snow|燈籠上積了雪，我捨不得拍掉。','night|晚上來才對，整條街的燈籠都亮了。','dusk|你等一下，燈籠馬上就要亮了。','今天又逛到這裡來啦？慢慢看。','我每天開店前，都先走到碼頭看一下湖。'],
 cafe:['snow|窗邊的位子剛空出來，正好看雪。','rain|下雨了，很多人進來就不想走。','dawn|早安，機器剛熱好，你是第一杯。','night|快打烊了，不過還來得及煮一杯。','今天也坐老位子嗎？','從這裡看出去，剛好看得到船繞過來。'],
 kitchen:['snow|火生好了，先烤烤手再煮。','鍋子剛洗好，材料放桌上就行。','昨天有人在這裡煮飯糰，香到我也跑來吃。','煮好記得分我聞一下。']
};
/* 開口的第一句。先說和現在天氣、時段有關的，再說平常的，輪流換；剛剛才說過話就不再寒暄，回傳空白 */
const lakeTold={},LAKE_QUIET=45;
function lakeWord(id){const o=lakeTold[id]??={n:0,at:-99};if(clock-o.at<LAKE_QUIET){o.at=clock;return''}o.at=clock;
 const sky=skyNow(),all=LAKE_LIFE[id].map(s=>s.includes('|')?s.split('|'):['',s]),now=all.filter(([w])=>w===sky.weather||w===sky.phase),plain=all.filter(([w])=>!w),n=o.n++,a=n%2===0&&now.length?now:plain;return a[(n>>1)%a.length][1]}
/* 聊聊：多說一句平常的 */
const lakeChat=id=>{const a=LAKE_LIFE[id].filter(s=>!s.includes('|')),o=lakeTold[id]??={n:0,at:-99};return a[(o.c=(o.c??-1)+1)%a.length]};

/* ── 大頭照 ── 20×20：h 頭髮、hat 帽子或頭巾、top 衣服 */
const LAKE_FOLK={
 boat:{n:'船家',h:'#4a4038',hat:'#e8c873',top:'#386488'},
 eggs:{n:'茶葉蛋阿嬤',h:'#c9c9d2',bun:1,top:'#8a4f7d'},
 giftlake:{n:'紀念品店老闆',h:'#5a3d2b',top:'#3f7d5a'},
 snacks:{n:'小吃攤老闆',h:'#2f2a33',hat:'#c9484f',top:'#fbf0d2'},
 mushroom:{n:'烤香菇老闆',h:'#3a2c26',hat:'#8a5d39',top:'#c9773f'},
 tea:{n:'紅茶攤老闆',h:'#6b6470',top:'#a33f38'},
 giftstreet:{n:'燈籠街老闆',h:'#2f2a33',bun:1,top:'#d9903f'},
 cafe:{n:'星巴克店員',h:'#7a4a2c',hat:'#2f5f4a',top:'#2f6f52'}
};
const lakeShots={};
const lakeFace=id=>lakeShots[id]??=(()=>{const[e,g]=mk(20,20),r=rect(g),q=LAKE_FOLK[id];if(q.bun){r(7,0,6,4,INK);r(8,1,4,3,q.h)}
 r(4,3,12,13,INK);r(5,4,10,5,q.h);r(6,7,8,8,'#f0c8a4');r(5,7,1,4,q.h);r(14,7,1,4,q.h);r(7,9,1,2,INK);r(12,9,1,2,INK);r(6,11,1,1,'#e89a86');r(13,11,1,1,'#e89a86');r(8,12,4,1,'#a9573f');
 if(q.hat){r(3,2,14,5,INK);r(4,3,12,3,q.hat);r(4,5,12,1,'#00000033')}r(3,15,14,5,INK);r(4,16,12,4,q.top);r(8,15,4,2,'#fbf0d2');return e.toDataURL()})();
/* 湖邊的人開口：先寒暄，再說正事。at 是一開始停在第幾個選項，不填是最後一個 */
function lakeAsk(id,text,acts,at){npcAsk([['~'+id,LAKE_FOLK[id].n,lakeWord(id)+text]],acts,at)}
const lakeSay=(id,text)=>npcSay([['~'+id,LAKE_FOLK[id].n,text]]);
