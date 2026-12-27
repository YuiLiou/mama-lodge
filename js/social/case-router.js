'use strict';
/* 小案件二「路由器搬家了」：四個人裡只有犯人說謊，和別人或現場對不上的就是犯人。證人和說八卦的人說的都是真的。
   with 是和別人一起（y 誰、r 房間），one 是自己一個人（r 房間、v 看到什麼）。
   除了犯人的謊話，任何兩個人的話都不能互相矛盾：with 不要寫兩個人在做什麼（一個說聊天、一個說沒說話就矛盾了） */
const ROUTER_WHO=['mama','gage','alu','zirou'];
/* 四個房間：f 要檢查的家具、see 兩種樣子（一個人待在那裡時會看到的）、now 檢查時的紀錄。順序會決定題目 */
const ROUTER_ROOM=[
 {n:'客廳',f:'tv',see:['電視在播球賽','電視在播連續劇'],now:['觀看紀錄寫著：昨晚十點，球賽。','觀看紀錄寫著：昨晚十點，連續劇。']},
 {n:'器材室',f:'desk',see:['修圖桌上是雪景的照片','修圖桌上是貓的照片'],now:['編輯紀錄寫著：昨晚十點，雪景的照片。','編輯紀錄寫著：昨晚十點，貓的照片。']},
 {n:'客房',f:'bed1',see:['床上是格子棉被','床上是條紋棉被'],now:['床上是格子棉被，還有一張紙條：「昨晚九點換的，還沒有人動過。」','床上是條紋棉被，還有一張紙條：「昨晚九點換的，還沒有人動過。」']},
 {n:'露台',f:'scope',see:['望遠鏡對著湖','望遠鏡對著山'],now:['望遠鏡對著湖。螺絲從昨晚九點就鎖死了，轉不動。','望遠鏡對著山。螺絲從昨晚九點就鎖死了，轉不動。']}];
const ROUTER_PAIR=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
/* say[i]：第 i 個人說自己在 r 房間，y 是一起的人（自己一個人就沒有），v 是看到第幾種樣子；scene 是要檢查的兩個房間和真正的樣子；
   by 是靠什麼確定的：scene 的第幾個，2 是別人說的話。一定有兩個人真的在一起。kind：0 兩個人都說自己一個人在同一間、1 看到的東西不對、2 假裝和別人一起。上線後不能改 */
function routerMake(n){const cut=k=>{const v=n%k;n=n/k|0;return v},odd=cut(4),kind=cut(3),pair=ROUTER_PAIR[cut(6)],rest=[0,1,2,3].filter(i=>!pair.includes(i)),turn=cut(2),good=rest[turn],who=rest[1-turn];
 const r1=cut(4),r2=[0,1,2,3].filter(r=>r!==r1)[cut(3)],r3=[0,1,2,3].filter(r=>r!==r1&&r!==r2)[cut(2)],v=cut(2),z=n%2,say=[];let scene;
 if(kind<2){for(const i of[0,1])say[pair[i]]={r:r1,y:pair[1-i]};say[good]={r:r2,v};say[who]=kind?{r:r3,v:1-z}:{r:r2,v:1-v};scene=[[r2,v],[r3,z]]}
 else{const b=pair[z],m=pair[1-z];say[b]={r:r2,y:m};say[m]={r:r2,y:b};say[who]={r:r1,y:b};say[good]={r:r3,v};scene=[[r3,v],[r1,r2>r3?1:0]]}
 scene.sort((a,b)=>a[0]-b[0]);return{say,scene,kind,odd,who,by:kind===2?2:scene.findIndex(s=>s[0]===say[who].r)}}
const routerThing=(q,i)=>i===2?'別人說的話':F[ROUTER_ROOM[q.scene[i][0]].f].n,routerName=i=>CAST[ROUTER_WHO[i]].n;
CASE_PLOT.router={
 name:'路由器搬家了',short:'路由器搬家案',who:ROUTER_WHO,all:13824,make:routerMake,gossip:'ange',
 ids:q=>['afu',...ROUTER_WHO,...q.scene.map(s=>ROUTER_ROOM[s[0]].f),'ange'],
 stand:{afu:CASE_SPOT.door,mama:CASE_SPOT.living,gage:CASE_SPOT.studio,alu:CASE_SPOT.deck,zirou:CASE_SPOT.bedroom,ange:CASE_SPOT.kitchen},
 clue(id,q){const s=q.say[ROUTER_WHO.indexOf(id)];if(s)return s.y===undefined?caseFill(this.folk[id].one,{r:ROUTER_ROOM[s.r].n,v:ROUTER_ROOM[s.r].see[s.v]}):caseFill(this.folk[id].with,{r:ROUTER_ROOM[s.r].n,y:routerName(s.y)});
  if(id==='afu')return this.seen.afu.out;const e=q.scene.find(s=>ROUTER_ROOM[s[0]].f===id);return ROUTER_ROOM[e[0]].now[e[1]]},
 note(i,q){const s=q.say[i],R=ROUTER_ROOM[s.r];return s.y===undefined?`說自己一個人在${R.n}，${R.see[s.v]}。`:`說和${routerName(s.y)}在${R.n}。`},
 lim:[4,3],key:q=>[q.who,q.by],
 asks:q=>[{text:'說謊的是誰？',who:true},{text:'最後靠什麼確定的？',list:[0,1,2].map(i=>routerThing(q,i))}],
 solved(q){const s=q.say[q.who],R=ROUTER_ROOM[s.r];return s.y===undefined?`說自己一個人在${R.n}，可是${F[R.f].n}對不上。`:`說和${routerName(s.y)}在${R.n}，可是${routerName(s.y)}和${routerName(q.say[s.y].y)}在一起。`},
 mine:(a,q)=>`你說的是${routerName(a[0])}，靠的是${routerThing(q,a[1])}。`,
 open:['昨晚十點，民宿與外界的聯繫，斷了。今天早上，路由器在冰箱裡被找到。它很冷，吾也很冷。','馬馬、嘎哥、阿嚕、紫柔，其中一個人拔了它。阿甫和安哥好像也知道些什麼。','這四個人裡，只有犯人說謊，另外三個人說的都是真的。','誰的話和別人對不上，或是和現場對不上，誰就有問題。'],
 again:['路由器，又搬家了。線索全都換了，說謊的人也不一定是同一個。'],
 late:'三分鐘到了。說謊的人，已經把話練熟了。',
 end:'聯繫恢復了。吾有九十九則訊息，全是花生醬廣告。',
 folk:{
  mama:{with:'昨晚十點喔？我跟{y}一起在{r}啊～',one:'昨晚十點喔？我一個人在{r}啊。{v}，我記得～',say:'網路費？我沒有在看帳單喔～',own:'啊，被你發現了～我聽說網路費要漲，想說拔掉就不用繳。……原來還是要繳喔？放冰箱，是因為沒有人會去找。我忘了還有安哥。',odd:'昨天下午，馬馬對著扭蛋機說了很久的話。',why:'馬馬是在拜託扭蛋機吐出隱藏版。'},
  gage:{with:'昨晚十點整，本席與{y}同在{r}，全程出席。',one:'昨晚十點整，本席獨自在{r}。{v}，請列入紀錄。',say:'本席支持徹查。但不支持查本席。',own:'本席只是想開一場沒有人滑手機的會。結果大家都去找網路，沒有人出席。冰箱，是本席認定的中立場所。',odd:'昨天下午，嘎哥敲了三下桌子，可是旁邊一個人都沒有。',why:'嘎哥是在練習宣布散會。'},
  alu:{with:'十點，我和{y}在{r}。畫面很平衡。',one:'十點，我一個人在{r}留白。{v}，我看了很久。',say:'路由器的形狀，本來就不適合那個位置。',own:'它的燈是冷的，那面牆是暖的。我忍了很久。放進冰箱以後，構圖終於對了。',odd:'今天早上，阿嚕盯著冰箱門看了十分鐘，沒有打開。',why:'阿嚕是覺得磁鐵貼歪了，在想要不要移。'},
  zirou:{with:'十點我跟{y}在{r}，你可以去問。',one:'十點我一個人在{r}。{v}，光很難看。',say:'昨晚沒有網路，我反而睡得很好。你看，氣色不一樣吧。',own:'那顆燈一直閃，鏡子裡的我就一直變綠。我摸它一下，好燙，所以才幫它冰敷。',odd:'昨天下午，紫柔對著鍋蓋笑了好幾次。',why:'紫柔把化妝鏡借人了，只好拿鍋蓋補妝。'}},
 seen:{
  afu:{out:'昨晚十點整，訊號從滿格變成零。那一刻，有人在玄關拔掉它。我的手機剩百分之九十八，我記得很清楚。',say:'我已經原諒那個人了。路由器還在退冰。'},
  ange:{out:'我不是來偷吃的，我是來找宵夜的。對了，{x}你說怪不怪？',say:'我打開冰箱看到它，還以為是新口味的便當。',why:'那件事，我問到了。'}},
 away:{
  kucha:'昨晚十點我在院子裡拍雪。很冷，什麼都沒拍到。',
  huajiang:'沒有網路，就沒有人訂我的花生醬。我是受害者。',
  guagua:'斷線的時候，我以為又是我害的。結果不是，有點不習慣。',
  jincheng:'不是我搬的！這次大家真的都相信我！'}
};
