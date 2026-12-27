'use strict';
/* 小案件一「最後一塊小米甜甜圈」：對不在場證明。大家說的都是真的，犯人只是沒說自己在屋裡做了什麼，所以每個人的證詞都要配得上自己的自白。
   四個人用兩種方式各分成兩組（那時候在不在露台、穿什麼），兩種分法不一樣，所以剛好剩一個人。
   out 是自己的證詞：h 在露台的時間、o 另一個時間、y 一起喝茶的人 */
const DONUT_WHO=['jincheng','huajiang','guagua','afu'],DONUT_HOUR=['九點','十點'],DONUT_MARK=['襪子','拖鞋'];
const DONUT_PAIR=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]];
/* out[0] 九點在露台的、out[1] 十點的；wear[0] 只穿襪子的、wear[1] 穿拖鞋的；hour、mark 是案發時間和腳印。上線後不能改 */
function donutMake(n){const cut=k=>{const v=n%k;n=n/k|0;return v},odd=cut(4),mark=cut(2),hour=cut(2),fb=cut(2),fa=cut(2),b=cut(2),a=n%3;
 const flip=(p,f)=>f?[p[1],p[0]]:p,out=flip(DONUT_PAIR[a],fa),wear=flip(DONUT_PAIR[[0,1,2].filter(i=>i!==a)[b]],fb);
 return{out,wear,hour,mark,odd,who:DONUT_WHO.findIndex((_,i)=>!out[hour].includes(i)&&wear[mark].includes(i))}}
const donutPair=a=>a.map(i=>CAST[DONUT_WHO[i]].n).join('和');
/* 第 i 個人幾點在露台、和誰、另一個時間是幾點 */
function donutTea(i,q){const n=q.out[0].includes(i)?0:1;return{h:DONUT_HOUR[n],o:DONUT_HOUR[1-n],y:CAST[DONUT_WHO[q.out[n].find(j=>j!==i)]].n}}
CASE_PLOT.donut={
 name:'最後一塊小米甜甜圈',short:'甜甜圈失竊案',who:DONUT_WHO,all:384,step:155,make:donutMake,gossip:'zirou', /* 155 和 384 沒有公因數，384 題內不會重複 */
 ids:()=>['kucha',...DONUT_WHO,'plant1','shoes','zirou'],
 stand:{kucha:CASE_SPOT.studio,jincheng:CASE_SPOT.living,huajiang:CASE_SPOT.kitchen,guagua:CASE_SPOT.door,afu:CASE_SPOT.deck,zirou:CASE_SPOT.bedroom},
 clue(id,q){const i=DONUT_WHO.indexOf(id);return i>=0?caseFill(this.folk[id].out,donutTea(i,q)):id==='kucha'?caseFill(this.seen.kucha.out,{h:DONUT_HOUR[q.hour]}):caseFill(this.trace[id],{m:DONUT_MARK[q.mark],a:donutPair(q.wear[0]),b:donutPair(q.wear[1])})},
 note(i,q){const c=donutTea(i,q);return`${c.h}和${c.y}在露台，${c.o}在屋裡。`},
 lim:[4,2,2],key:q=>[q.who,q.hour,q.mark],
 asks:()=>[{text:'是誰？',who:true},{text:'幾點動手的？',list:DONUT_HOUR},{text:'留下什麼腳印？',list:DONUT_MARK}],
 solved:q=>`${DONUT_HOUR[q.hour]}動手，留下${DONUT_MARK[q.mark]}的印子。`,
 mine:a=>`你說的是${CAST[DONUT_WHO[a[0]]].n}、${DONUT_HOUR[a[1]]}、${DONUT_MARK[a[2]]}。`,
 open:['吾以闇影之眼看見……派對餐桌上的最後一塊小米甜甜圈，不見了。','昨晚九點和十點，各有兩個人在露台喝茶，另外兩個人在屋裡。偷吃的，就是當時在屋裡的其中一個。','晉丞、花醬、呱呱、阿甫，都還在民宿裡。茶哥和紫柔好像也知道些什麼。去問問大家吧。','大家說的都是真的……只是有人沒把話說完。'],
 again:['甜甜圈，又不見了一塊。線索全都換了，犯人也不一定是同一個。','吾買了新的甜甜圈，還貼了字條。……字條還在，甜甜圈不在了。'],
 late:'三分鐘到了。最後一粒糖粉，剛剛被掃掉了。',
 end:'此案了結。下次貼字條，記得寫上名字。',
 folk:{
  jincheng:{out:'{h}？我跟{y}在露台喝紅茶，真的！{o}我在屋裡啊。……不要這樣看我！',say:'不是我！我連它是什麼口味都……不是，我是說，不是我！',own:'不是我！……好啦，是我。我只是想把盒子擺正，它就掉到地上了。我想說吃掉，就沒有人知道它掉過。',odd:'晉丞把手伸進沙發縫，摸了很久，還說「不是我」。可是根本沒有人問。',why:'晉丞是在找掉進沙發縫裡的遙控器。'},
  huajiang:{out:'{h}的時候，我跟{y}在露台喝紅茶。要不要加花生醬？沒有人要。{o}我在屋裡，忙著貼花生醬的標籤。',say:'我只吃有抹花生醬的東西。',own:'我只是想試試看，抹上花生醬會不會更好吃。……會。所以就沒有了。',odd:'花醬拿著一支湯匙走來走去，看到人就藏到背後。',why:'花醬偷吃了一口自己要賣的花生醬，那罐不能賣了。'},
  guagua:{out:'{h}我跟{y}在露台喝紅茶，一坐下，雪就掉進我的杯子。{o}我在屋裡，自己一個人。……我常常自己一個人。',say:'如果是我，我一定會滑倒，你們早就聽到了。',own:'我抽到的籤說，吃圓的東西會轉運。結果第一口就咬到舌頭。',odd:'呱呱蹲在沙發後面，小聲說了三次對不起。',why:'呱呱打翻了水，在跟沙發道歉。'},
  afu:{out:'{h}，我跟{y}在露台喝紅茶。茶是六十八度，我有量。{o}我在屋裡幫手機充電。',say:'我吃過的東西都有紀錄，晚點傳給你。',own:'我在測它的中心溫度，要先切一半。測了兩次，就切完了。',odd:'阿甫舉著手機在客廳繞了七圈，還叫大家不要動。',why:'阿甫是在找訊號最好的位置。'}},
 seen:{
  kucha:{out:'昨晚{h}整，客廳傳來「喀」一聲。我以為是我的快門，結果是甜甜圈盒子打開的聲音。',say:'那個盒子的光線很好，我本來想拍一張的。'},
  zirou:{out:'看著我的眼睛，我只說一次。{x}你自己想想看，這樣正不正常。',say:'大家今天的眼神都有點飄。你也是。',why:'那件事，我後來弄清楚了。'}},
 away:{
  mama:'甜甜圈？我昨晚很早就睡了，什麼都不知道～這次是真的。',
  gage:'本席昨晚不在現場。但本席有意見。',
  alu:'我昨晚都在看牆壁。甜甜圈的事，我沒有靈感。',
  ange:'我知道你在想什麼。不是我，我昨晚吃的是泡麵。'},
 trace:{
  plant1:'盆栽旁邊的地上都是糖粉。有人從上面踩過去，留下{m}的印子。',
  shoes:'鞋櫃上晾著兩雙被雪弄濕的拖鞋，寫著{a}的名字，還有一張字條：「乾之前只能穿襪子。」{b}的拖鞋不在這裡，整晚都穿著。'}
};
