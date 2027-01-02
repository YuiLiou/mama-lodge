'use strict';
/* ───────── 扭蛋機 ─────────
   專案主人：「做一個扭蛋機的功能 花錢可以抽食物 家具 或者銘謝惠顧」。玄關原本就有的那台扭蛋機（core/map.js 的 gacha），走過去選「轉扭蛋」。
   ・食物放進背包；家具寄到自己的家，沒有家就放民宿玄關附近。扣錢和獎品是同一次寫入，所以重新整理也不能重抽
   ・食物和家具的代號就是 FOODS、GOODS 的，沒有新的雲端欄位
   ・不能變成賺錢的方法：獎品平均的價錢要比轉一次便宜，退掉拿回的更少（tests/gacha.test.js 會算）。改價錢、機率、獎品都要看這一條 */
const GACHA_P=40;
/* 每一種獎：百分之幾、裡面有哪些（機會一樣大）。合起來要剛好 100 */
const GACHA=[
 {id:'food',n:'食物',rate:50,list:'egg tofu douhua shroom kingshroom soup blacktea milktea teacake latte cocoa cinnamon cheesecake quiche mochi fishsoup eelstick teaice guabao'.split(' ')},
 {id:'small',n:'小家具',rate:17,list:'chair bean table lamp bedside vase photo teddy globe candle cactus luckycat radio hourglass flower tree snowman lantern rug round'.split(' ')},
 {id:'big',n:'大獎家具',rate:3,list:'telly hearth kotatsu switch tank psfive bed piano camera swing disco tent'.split(' ')},
 {id:'none',n:'銘謝惠顧',rate:30,list:[]}];
/* a、b 是 0 到 1 的亂數：a 決定哪一種，b 決定哪一樣 */
function gachaRoll(a,b){let n=a*100;const q=GACHA.find(q=>(n-=q.rate)<0)||GACHA[GACHA.length-1];return{kind:q.id,t:q.list.length?q.list[Math.floor(b*q.list.length)]:''}}
/* 現在不能轉的原因：抽中才說放不下就太掃興，所以先檢查 */
const gachaWhy=()=>money<GACHA_P?`還差 ${GACHA_P-money} 枚，搭小貨車去打史萊姆賺錢吧`:mealWhy()?`${mealWhy()}，先吃掉幾份再來轉`:mineCount()>=LIMIT?`你的家具已經有 ${LIMIT} 件了，先退掉幾件再來轉`:'';

let gachaBusy=false,gachaAt=0;
/* 扭蛋殼：half 是打開、裡面空的 */
function gachaBall(half){const[c,g]=mk(24,24),r=rect(g),top=half?0:5,low=half?3:0,cap=(y,a,b,up)=>{for(let i=0;i<7;i++){const w=[8,12,14,16,18,18,18][i],yy=up?y+i:y+6-i;r(12-w/2-1,yy,w+2,1,INK);r(12-w/2,yy,w,1,i<2&&up?b:a)}};
 cap(top,'#e2503f','#ffb09a',true);cap(12+low,'#eef4fa','#fff',false);r(4,11+(half?-4:0),16,1,INK);if(half)r(4,15,16,1,INK);else r(7,7,3,2,'#ffe3da');return c}
function gachaPic(q){if(!q.t)return gachaBall(true);const img=q.kind==='food'?FOODS[q.t].img:goodsPic(q.t,q.c,''),c=el('canvas',{width:img.width,height:img.height});c.getContext('2d').drawImage(img,0,0);return c}
function gachaCard(pic,cls=''){const z=Math.max(2,Math.min(6,Math.floor(112/Math.max(pic.width,pic.height))));pic.className='px';pic.style.width=pic.width*z+'px';pic.setAttribute('aria-hidden','true');return el('div',{className:'petCard gachaCard '+cls},pic)}
/* 打開機器，或轉完再看一次。got 是剛剛的結果 {text, pic} */
function gachaPage(f,got){if(!playing||S.z||!housed(f))return;const why=gachaWhy(),b=itemBtn(`${got?'再轉一次':'轉一次'}，${GACHA_P} 枚`,()=>{if(Date.now()-gachaAt>=400)gachaTurn(f)},'go');b.disabled=!!why;gachaAt=Date.now();
 const say=el('p',{className:'gachaSay',textContent:got?got.text:'轉轉看，今天會掉出什麼？'});say.setAttribute('role','status');
 itemPage(f,`你有 ${money} 枚。${why}`,[gachaCard(got?got.pic:gachaBall(false)),say,el('p',{className:'hint',textContent:GACHA.map(q=>`${q.n} ${q.rate}%`).join('、')+`。食物放進背包，家具寄到${mailHomes().length?'你的家':'民宿'}。`})],[b]);$('itemClose').className=why?'go':'alt';(why?$('itemClose'):b).focus()}
/* 轉一次。回傳抽到的東西；沒付成功就回傳 false */
async function gachaTurn(f){if(!playing||S.z||C||landPlan||gachaBusy||stallBusy||!housed(f))return false;if(gachaWhy()){gachaPage(f);return false}
 const q=gachaRoll(Math.random(),Math.random());let text='銘謝惠顧！殼是空的，下次一定中',ok=false;gachaBusy=true;
 /* 家具要先找好放的地方：自己的家排前面，都放不下就不收錢 */
 let z=-1;if(q.t&&q.kind!=='food'){q.c=Math.random()*COLORS.length|0;const way=[...mailHomes().map(a=>a[0]),-1].find(z=>!mailPlan(q.t,q.c,z).why);
  if(way===undefined){gachaBusy=false;gachaEnd(f,{text:`卡住了：${mailPlan(q.t,q.c).why}。這次沒有收錢`,pic:gachaBall(false)});return false}z=way}
 if($('item').open)itemPage(f,'',[gachaCard(gachaBall(false),'turning'),el('p',{className:'gachaSay',textContent:'喀啦、喀啦……'})],[]);
 const wait=new Promise(go=>setTimeout(go,REDUCED?0:900));
 try{if(!q.t)ok=await pay(GACHA_P,{});
  else if(q.kind==='food'){ok=await mealIn(q.t,map=>pay(GACHA_P,map));text=`抽到${FOODS[q.t].n}！放進背包了`}
  else{const room=await mailHome(q.t,q.c,GACHA_P,{},pay,z);ok=!!room;if(ok&&q.kind==='big')featMark('jackpot');text=`${q.kind==='big'?'大獎！':''}抽到${GOODS[q.t].n}！寄到${room}了`}
  await wait}catch{ok=false}finally{gachaBusy=false}
 gachaEnd(f,ok?{text,pic:gachaPic(q)}:{text:'沒有成功，錢已經還給你，請再試一次',pic:gachaBall(false)});return ok&&q}
/* 視窗還開著就寫在上面；轉到一半關掉的人，用提示告訴他 */
function gachaEnd(f,got){if($('item').open&&itemNow&&itemNow.f===f)gachaPage(f,got);else toast(got.text)}
ITEM.push({order:4,label:f=>f.id==='gacha'?'轉扭蛋':'',run:f=>gachaPage(f)});
