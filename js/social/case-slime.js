'use strict';
/* 小案件三「冰箱裡有史萊姆」：沒有人說謊，排出四個人的先後順序，最後一個就是犯人。
   out 是自己做了什麼，說完接一句和順序有關的話（SLIME_WORD，x 是另一個人）；t 是用的東西，也是留下的印子 */
const SLIME_WHO=['ange','zirou','afu','kucha'],SLIME_NTH=['第一個','第二個','第三個','第四個'];
const SLIME_WORD={h:'輪到我的時候，{x}已經碰過了。',n:'我放下它的時候，{x}還沒碰過。',t:'我玩完，就直接拿給{x}了。',f:'是{x}直接拿給我的。',c:'在我之前，只有{x}碰過。'};
/* 49 種線索的配法，都只有一種排法。前面八個字是第 0 到 3 個碰的人各說哪一種話（字母）、說到第幾個人（數字；c 是前面有幾個人），
   後面四個字是兩件東西上的印子：第幾個人的蓋在第幾個人的上面。順序和內容上線後不能改 */
const SLIME_SET=`n1n2h0h03132 n1n2h0h13032 n1t2h0h03132 n1n3h0h02132 n1n3h1h02032 n1c1h0h02132 n1c1h0h03132 n1c1h0h12132 n1c1h0h13032 n1c1h1h02032
n1c1h1h03132 n1c1h1h12032 n1c1h1h13032 t1n2h0h03132 t1n2h0h13032 t1n3h0h02132 t1n3h1h02032 t1c1h0h02132 t1c1h0h03132 t1c1h0h12132
t1c1h0h13032 t1c1h1h02032 t1c1h1h03132 t1c1h1h12032 t1c1h1h13032 n2h0h1h03132 n2h0h1h13032 n2h0f1h03132 n2h0n3h02131 n2h0t3h02131
n2h0c2h02131 n2f0h1h03132 n2f0h1h13032 n2n3h1h01032 n2c1h1h01032 n2c1h1h03132 n2c1h1h11032 n2c1h1h13032 n3h0h0h12132 n3h0h0h22131
n3h0h0f22131 n3h0h1h12032 n3f0h0h12132 n3f0h1h12032 n3n2h0h11032 n3c1h0h11032 n3c1h0h12132 n3c1h1h11032 n3c1h1h12032`.split(/\s+/);
const SLIME_TURN=(()=>{const f=a=>a.length<2?[a]:a.flatMap((x,i)=>f([...a.slice(0,i),...a.slice(i+1)]).map(q=>[x,...q]));return f([0,1,2,3])})();
/* order 先後順序、say[i] 第 i 個人說的 [哪一種話, 說到誰或幾個人]、over 餐桌和電視上的印子 [在上面的人, 在下面的人] */
function slimeMake(n){const cut=k=>{const v=n%k;n=n/k|0;return v},odd=cut(4),order=SLIME_TURN[cut(24)],s=SLIME_SET[n],say=[];
 for(let i=0;i<4;i++)say[order[i]]=[s[i*2],s[i*2]==='c'?+s[i*2+1]:order[s[i*2+1]]];
 return{order,say,over:[[order[s[8]],order[s[9]]],[order[s[10]],order[s[11]]]],odd,who:order[3]}}
const slimeName=i=>CAST[SLIME_WHO[i]].n,slimeWord=([k,x])=>caseFill(SLIME_WORD[k],{x:k==='c'?`${['','一','兩'][x]}個人`:slimeName(x)});
CASE_PLOT.slime={
 name:'冰箱裡有史萊姆',short:'冰箱史萊姆案',who:SLIME_WHO,all:4704,make:slimeMake,gossip:'jincheng',order:true,
 ids:()=>['guagua',...SLIME_WHO,'dining','tv','jincheng'],
 stand:{guagua:CASE_SPOT.door,ange:CASE_SPOT.kitchen,zirou:CASE_SPOT.bedroom,afu:CASE_SPOT.deck,kucha:CASE_SPOT.studio,jincheng:CASE_SPOT.living},
 clue(id,q){const i=SLIME_WHO.indexOf(id);if(i>=0)return this.folk[id].out+slimeWord(q.say[i]);if(id==='guagua')return this.seen.guagua.out;
  const[a,b]=q.over[id==='tv'?1:0];return caseFill(this.trace[id],{a:this.folk[SLIME_WHO[a]].t,b:this.folk[SLIME_WHO[b]].t})},
 note(i,q){return`${this.folk[SLIME_WHO[i]].t}：${slimeWord(q.say[i])}`},
 lim:[4,4,4,4],key:q=>q.order,asks:()=>[],
 solved:q=>`順序是${q.order.map(slimeName).join('、')}。最後一個把它放進冰箱。`,
 mine:a=>`你排的是${a.map(slimeName).join('、')}。`,
 open:['冰箱裡，有一隻史萊姆。……活的。','昨晚有人把它從院子帶進來。安哥、紫柔、阿甫、茶哥，每個人都碰過它一次，一個接一個。最後碰它的人，把它放進冰箱，然後忘了。','呱呱和晉丞好像也知道些什麼。這次沒有人說謊。','把四個人的先後順序排出來，全部排對，才算破案。'],
 again:['冰箱裡，又有一隻史萊姆。大家碰它的順序，不一樣了。'],
 late:'三分鐘到了。黏黏的印子，剛剛被擦掉了。',
 end:'它已經回院子了。帶走了一個布丁。',
 folk:{
  ange:{t:'湯匙',out:'我以為是果凍，用湯匙壓了一下。它瞪我。',say:'它會動，所以不能吃。我有問過。',own:'我想說冰一下會比較Q。我沒有要吃！……沒有要馬上吃。',odd:'安哥開了七次抽屜，什麼都沒拿！',why:'安哥是忘記餅乾藏在哪一格。'},
  zirou:{t:'粉撲',out:'我想試試看能不能敷臉，用粉撲按了兩下。',say:'敷完真的有比較亮。你看，左邊跟右邊不一樣。',own:'冰的才能消腫啊。敷臉的東西，不是都要放冰箱嗎？',odd:'紫柔從望遠鏡的另一頭照鏡子！',why:'紫柔說，那樣臉看起來比較小。'},
  afu:{t:'溫度計',out:'我用溫度計量過，二十一點五度，很健康。',say:'它剛剛量是四度。它說還好。',own:'它的溫度一直上升，我怕它過熱。冰箱是這裡最好的散熱器。',odd:'阿甫對路由器說晚安！',why:'阿甫每天都說，說這樣網路比較穩。'},
  kucha:{t:'腳架',out:'我用腳架把它圍起來拍照。它很上相。',say:'它很會擺姿勢，比你們都會。',own:'冰箱一打開，燈光剛好打在它臉上。我請它等我三分鐘。……結果等了三小時。',odd:'茶哥一直叫一張椅子不要動！',why:'茶哥是在測光，找不到人當模特兒。'}},
 seen:{
  guagua:{out:'我昨晚踩到黏黏的東西，從玄關一路滑到廚房。地上只有一條痕跡，所以它進來以後，就沒有出去過。',say:'滑到一半的時候，我有跟它說不好意思。'},
  jincheng:{out:'不是我說的喔！{x}……真的不是我說的。',say:'我什麼都沒看到！看到的都已經說了！',why:'那件事，我去問了！'}},
 away:{
  mama:'史萊姆？我只負責打，不負責帶進來喔～',
  gage:'本席建議，成立史萊姆專案小組。',
  alu:'它是圓的，冰箱是方的。我覺得可以。',
  huajiang:'我剛剛問它要不要買花生醬。它不理我。'},
 trace:{
  dining:'餐桌上有黏黏的印子。{a}的印子，蓋在{b}的印子上面。',
  tv:'電視螢幕上有黏黏的印子。{a}的印子，蓋在{b}的印子上面。'}
};
