/* 攤子、咖啡店和紀念品店：走得到、不擋路、買得到、別人看得到、錢不會多出來。
   最後開一台暫時的伺服器，用真正的存取規則確認寫得進去 */
'use strict';
const os = require('os'), path = require('path'), fs = require('fs'), { spawn } = require('child_process'), load = require('./game');
let n = 0, bad = 0; const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const { WHO, game } = require('./net');
const MORE = `globalThis.go=(x,y)=>{S.b=null;S.x=x*T;S.y=y*T;S.tx=S.ty=undefined;cam.x=S.x;cam.y=S.y;hurtAt=-99;step(1,false)};globalThis.btns=e=>e.children.flatMap(c=>c&&c.tagName==='BUTTON'?[c]:c&&c.children?btns(c):[]);globalThis.txt=b=>(b.textContent||'')+b.children.filter(c=>typeof c==='string').join('');
globalThis.goodsBtn=s=>btns($('stallGoods')).find(b=>txt(b).includes(s));globalThis.actBtn=s=>btns($('stallActs')).find(b=>txt(b).includes(s));globalThis.shopAt=id=>{const s=STALLS.find(s=>s.id===id);if($('stall').open)$('stall').close();go(...s.at);interact();npcChoose(s.word)};globalThis.rich=n=>{money=n;W.farms[me]={p:0,q:8,x:0,b:{rice:99,greens:99,yam:99,millet:99,tea:99}}};`;
const start = (k = 'mama', at) => { const g = game(k); g.run(MORE); if (at) g.run(`me='${at}'`); return g; };
const rest = async () => { for (let i = 0; i < 12; i++) await null; };

function places() {
  const g = start(), r = g.run;
  t('每個攤子都有需要的資料', r("STALLS.every(s=>/^[a-z]+$/.test(s.id)&&s.n&&PLACES[s.place]&&s.at.length===2&&s.word&&s.say.length>1&&(s.food||s.gift))&&new Set(STALLS.map(s=>s.id)).size===STALLS.length"));
  for (const id of r('STALLS.map(s=>s.id).join()').split(',')) { const s = `STALLS.find(s=>s.id==='${id}')`;
    r(`go(...${s}.at)`); t(id + ' 站的地方能走', r('!block(S.x,S.y)&&canReach(S.x/T|0,S.y/T|0)')); t(id + ' 按鈕', r("render(),$('act').textContent"), r(s + '.word')); t(id + ' 在對的地區', r('placeAt(S.x,S.y)'), r(s + '.place'));
    r('interact()'); t(id + ' 老闆先招呼', r(`$('npcTalk').open&&npcTalk.all.every(l=>l.name===LAKE_FOLK.${id}.n)&&npcOpts()`), r(s + '.word') + (id === 'giftstreet' ? '' : ',需要幫忙嗎') + ',聊聊,先不用'); r("npcChoose('聊聊')"); t(id + ' 聊的是平常的話', r(`LAKE_LIFE.${id}.includes(npcHeard())`)); r("$('npcTalk').close();step(1);interact()"); t(id + ' 馬上再問就不寒暄', r('npcHeard()'), '要看看嗎？'); r(`npcChoose(${s}.word)`); t(id + ' 打開的是這一攤', r("$('stall').open+$('stallTitle').textContent"), 'true' + r(s + '.n')); t(id + ' 東西都列出來', r("btns($('stallGoods')).length"), r(`(${s}.food||[]).length+giftsOf(${s}).length`)); r("$('stall').close()"); }
  t('湖邊的人：都有名字、頭像和話', r("STALLS.every(s=>LAKE_FOLK[s.id]&&LAKE_LIFE[s.id])&&Object.keys(LAKE_FOLK).every(id=>LAKE_LIFE[id]&&NPC_FACE['~'+id]())"));
  t('湖邊的話：長度、天氣的字、不推測性別、不寫價錢', r("Object.entries(LAKE_LIFE).flatMap(([id,a])=>a.filter(s=>{const[w,x]=s.includes('|')?s.split('|'):['',s];return w&&!SKY_WORD.weather[w]&&!SKY_WORD.phase[w]||x.length>40||/[0-9]|枚|(?<!其)他|她/.test(x)}).map(s=>id+s)).join()"), ''); t('每個人平常的話至少兩句', r("Object.values(LAKE_LIFE).every(a=>a.filter(s=>!s.includes('|')).length>1)"));
  for (const [sky, w] of [['day,snow', 'snow'], ['night,clear', 'night'], ['day,rain', 'rain']]) t('第一句說的是現在的天氣：' + sky, r(`skyFix('${sky}');delete lakeTold.tea;delete lakeTold.boat;[lakeWord('boat')].every(s=>LAKE_LIFE.boat.some(l=>l.endsWith('|'+s)&&'${sky}'.includes(l.split('|')[0])))`)); r("skyFix('clear')");
  t('賣的吃的都有', r("STALLS.flatMap(s=>s.food||[]).every(id=>FOODS[id])&&Object.keys(FOODS).every(id=>[...STALLS,KITCHEN].some(s=>(s.food||[]).includes(id)))")); t('每種紀念品都有店賣', r("Object.keys(GOODS).filter(t=>GOODS[t].only).every(t=>[...STALLS,KITCHEN].some(s=>giftsOf(s).includes(t)||GOODS[t].dish&&(s.food||[]).includes(t)))"));
  t('攤子不會搶走碼頭的按鈕', r("DOCKS.slice(1).map((d,i)=>{[S.x,S.y]=pierSpot(me,i+1);S.b=null;S.dir=0;step(1,false);return $('act').textContent}).every(w=>w.includes('船'))"));
  t('攤子前面離得夠遠，不會搞混', r('STALLS.every((a,i)=>STALLS.every((b,j)=>i===j||Math.hypot(a.at[0]-b.at[0],a.at[1]-b.at[1])>STALL_NEAR*2))'));
  /* 咖啡店 */
  const foot = code => r(`(()=>{const s=ENTRIES.splice(1),q=solid.slice();${code};const ok=reachOf(q);ENTRIES.push(...s);return !!ok[at(49,83)]+','+DOCKS.slice(1).some(d=>ok[at(d.deck.x,d.deck.y)])})()`);
  t('走路到得了咖啡店，到不了對岸', foot(''), 'true,false'); t('只走步道也到得了', foot('q[at(41,86)]=q[at(41,87)]=1'), 'true,false'); t('只走二區東側也到得了', foot('q[at(42,78)]=q[at(43,78)]=1'), 'true,false');
  t('廣場每一格都出得去', r('(()=>{for(let y=78;y<=88;y++)for(let x=41;x<=54;x++)if(!solid[at(x,y)]&&!canReach(x,y))return x+","+y;return ""})()'), ''); t('座位只佔這幾格', r('(()=>{const a=[];for(let y=82;y<=88;y++)for(let x=44;x<=54;x++)if(solid[at(x,y)])a.push(x+"_"+y);return a.join()})()'), '45_85,46_85,47_85,51_85,52_85,53_85');
  t('沒有蓋到空地', r('(()=>{for(let y=78;y<=88;y++)for(let x=41;x<=54;x++)if(plotAt(x,y)>=0)return false;return true})()')); t('咖啡店不能蓋房子', r('go(49,87),onLand()+","+outdoors()+","+prey()'), 'false,false,false');
  t('二區東側出口旁邊蓋滿牆，咖啡店還是有路', r("(()=>{const w=new Map();for(let y=78;y<=114;y++)if(landSpot(40,y))w.set(landId(40,y),{x:40,y,t:10});return landSealed(w,new Set(),new Set())})()"), '');
  t('地名', r("PLACES.cafe.n+placeAt(49*T,84*T)+placeAt(42.5*T,80*T)+placeAt(42.5*T,77.5*T)+placeAt(35*T,90*T)"), '星巴克cafecafelot2lot2'); r("showMap()"); t('大地圖寫著星巴克', r("$('mapPins').children.some(e=>e.textContent.includes('星巴克'))")); t('還沒去過', r("$('mapLeft').textContent.includes('星巴克')")); r("$('map').close();go(49,84);step(60,false);showMap()"); t('去過就不列了', r("$('mapLeft').textContent.includes('星巴克')"), false); r("$('map').close()");
  t('小地圖看得清楚', r('mapHue(49,84)!==mapHue(56,95)&&mapHue(49,84)!==mapHue(30,90)'));
  /* 店面：腳下那一排本來就不能走，不會有人被關在裡面 */
  t('紀念品店沒有蓋在路上', r("[[58.4,76],[127.6,54]].every(([x,y])=>{for(let j=1;j<4;j++)for(let i=-1.8;i<=1.8;i+=.6)if(walk(x+i|0,y-j))return false;return true})")); t('畫面不會壞', r("STALLS.every(s=>{go(...s.at);render();return true})"));
}

async function eating() {
  const g = start(), r = g.run;
  t('食物代號', r("Object.keys(FOODS).every(id=>/^[a-z]{1,12}$/.test(id)&&!Object.hasOwn(SHORE_TALK,id)&&id!=='shop')")); t('食物價錢', r('Object.values(FOODS).every(q=>q.need?q.p===0&&Object.values(q.need).every(n=>n>=2&&n<=6):Number.isInteger(q.p)&&q.p>=5&&q.p<=40)'));
  const lines = JSON.parse(r('JSON.stringify(FOOD_TALK)')), roles = r('KEYS.join()').split(','); for (const kind of new Set(r("Object.keys(FOODS).filter(id=>id!=='egg').map(id=>FOOD_TALK[id]?id:FOODS[id].kind).join()").split(','))) for (const k of roles) { const a = lines[kind]?.[k] || []; t(`${kind} ${k} 有台詞`, a.length >= (['bite', 'drink', 'sweet'].includes(kind) ? 2 : 1)); t(`${kind} ${k} 寫得對`, a.every(s => s.length <= 40 && !/(?<!其)他|她/.test(s))); }
  for (const id of r('Object.keys(FOODS).join()').split(',')) { r(`rich(100);hp=5;ateAt=-9;stallBusy=false;S.b=null`); const ok = await r(`buyFood('${id}')`); t(id + ' 買得到', ok); t(id + ' 花的錢', r('money'), 100 - r(`FOODS.${id}.p`)); t(id + ' 血滿了', r('hp===full()')); t(id + ' 傳出去的樣子', new RegExp(`^~${id}\\.[01][a-z0-9]{3}$`).test(r('talked')) && r('talked').length <= 24); t(id + ' 會說話', r('!!BUB[me]&&BUB[me].until>clock&&!!bites[me]')); r('step(3);step(100,false);render()'); }
  t('吃完就收起來', r('render(),Object.keys(bites).length'), 0); t('吃過的紀錄', r('tasteSum()'), `吃過 ${r('Object.keys(FOODS).length')}／${r('Object.keys(FOODS).length')} 種`); t('蛋另外算顆數', r('store.get().eggs'), 1); t('換人就重新算', r("(()=>{const k=me;me=WHO.afu;const s=tasteSum();me=k;return s})()").startsWith('吃過 0／')); t('紀錄沒有上傳', g.writes.some(([p, v]) => JSON.stringify([p, v]).includes('tasted')), false);
  /* 買不到的時候 */
  r('rich(3);ateAt=-9'); t('錢不夠', await r("buyFood('soup')"), false); t('錢沒有少', r('money'), 3); r("shopAt('mushroom')"); r("goodsBtn('香菇雞湯').onclick()"); t('視窗裡說差多少，三個選擇都不能按', r("$('stallMore').textContent+['自己吃','送給好友','帶回民宿'].map(s=>actBtn(s).disabled).join()"), '香菇雞湯要 25 枚，還差 22 枚true,true,true'); await r("buyFood('soup')"); t('硬買也會說', r("$('stallNote').textContent"), '香菇雞湯要 25 枚，還差 22 枚'); r("$('stall').close()");
  r('rich(100);ateAt=-9'); const two = [r("buyFood('latte')"), r("buyFood('cocoa')")]; t('連點兩下只買一份', (await Promise.all(two)).join() + r('money'), 'true,false82'); t('嘴巴還是滿的', await r("buyFood('cocoa')"), false); t('沒有多花錢', r('money'), 82);
  r("step(120,false);globalThis.was=commit;commit=async()=>{throw 0};shopAt('cafe');globalThis.tastes=JSON.stringify(tasted());hp=9;talked=''"); t('付款失敗', await r("buyFood('quiche')"), false); t('錢還回來，也沒有吃到', r("money+talked+hp+(tastes===JSON.stringify(tasted()))+$('stall').open"), '829truetrue'); t('說了原因', r("$('stallNote').textContent").includes('一枚都沒有少')); r("commit=was;$('stall').close()");
  /* 吃的不會讓人變強，也不會多傳 */
  r('step(300,false);rich(100);globalThis.sentN=0'); const before = g.writes.length; await r("buyFood('teacake')"); await rest(); const sent = g.writes.slice(before).map(([p]) => p.split('/').slice(0, 2).join('/')); t('一次吃東西，位置最多傳一次', sent.filter(p => p === 'world/people').length <= 1); t('只多寫錢包', sent.every(p => ['world/people', 'wallet/' + WHO.mama, 'world/wallet'].includes(p)));
  /* 別人吃 */
  r("go(49,84);P[WHO.afu]={r:'afu',x:S.x+20,y:S.y,tx:S.x+20,ty:S.y,dir:0,walk:0,on:true,at:srv(),v:20,e:''};W.people[WHO.afu]={r:'afu',x:S.x+20,y:S.y,d:0,on:true,s:1,at:srv(),e:'~latte.1ab'};crowd(WHO.afu)"); t('別人喝咖啡看得到', r("BUB[WHO.afu]&&BUB[WHO.afu].until>clock&&bites[WHO.afu].img===FOODS.latte.img")); r("W.people[WHO.afu].e='~nofood.1ab';crowd(WHO.afu);W.people[WHO.afu].e='~constructor.1ab';crowd(WHO.afu);step(2)"); t('不認得的食物不理', r('S.x>0'));
  { const h = start('lulu', '@阿明'); h.run(`P['@阿明']=S;S.r='lulu';rich(50)`); await h.run("buyFood('blacktea')"); t('台詞看角色，紀錄看人', h.run("FOOD_TALK.drink.lulu.some(s=>BUB['@阿明'].line===s||JSON.stringify(BUB['@阿明']).includes(s.slice(0,6)))+','+Object.keys(store.get().tasted)"), 'true,@阿明'); }
}

async function gifts() {
  const g = start(), r = g.run, all = JSON.parse(r("JSON.stringify(Object.entries(GOODS).filter(([,q])=>q.only&&!q.dish).map(([t,q])=>({t,...q})))"));
  t('紀念品的數量', r("STALLS.filter(s=>s.gift).map(s=>giftsOf(s).length).join()"), '5,5,3'); for (const q of all) t(q.t + ' 代號和價錢', /^[a-z]{1,12}$/.test(q.t) && q.p >= 80 && q.p <= 400 && Number.isInteger(q.p));
  t('民宿的商店沒有賣', r("(()=>{rich(9999);tab='goods';const names=e=>e.children.flatMap(c=>typeof c==='string'?[c]:c&&c.children?[c.textContent,...names(c)]:[]);stock();const s=names($('shelf')).join();return s.length>50&&!Object.values(GOODS).some(q=>q.only&&s.includes(q.n))})()")); t('新手目標的最低價不受影響', r("cheapest()<Math.min(...Object.values(GOODS).filter(q=>q.only&&!q.dish).map(q=>q.p))&&cheapest()===20"));
  r("go(58.6,76.7);pass(Math.ceil(Date.now())-Date.now())"); /* 假的時鐘有小數，代號會多一個點 */
  for (const q of all) { r('W.made={};layout();rich(500);stallBusy=false'); const ok = await r(`buyGift('${q.t}',3)`), id = r("Object.keys(W.made)[0]||''"), v = JSON.parse(r(`JSON.stringify(W.made['${id}']||{})`)); t(q.t + ' 買得到', ok); t(q.t + ' 花的錢', r('money'), 500 - q.p); t(q.t + ' 寄回民宿', v.t === q.t && v.c === 3 && v.k === WHO.mama && v.x < 42 && v.y < 29 && /^m[a-z0-9]{1,15}$/.test(id)); t(q.t + ' 沒有擋到路', r(`(()=>{const f=F['${id}'];return !!f&&!problem(f,f.x,f.y)})()`)); t(q.t + ' 退掉不會賺', r(`back(F['${id}'])`) < q.p); }
  /* 沒地方放、買太多、錢不夠、失敗 */
  r("W.made={};layout();rich(9999)"); let k = 0; while (k < 80 && await r("buyGift('owl',0)")) k++; const why = r("words()"); t('放到滿就停', k > 3 && k <= 40); t('說了原因', /沒有空位|最多放/.test(why)); t('滿了不扣錢', r('money'), 9999 - k * 140); r("shopAt('giftlake');goodsBtn('湖景雪花球').onclick()"); t('滿了先說，按鈕不能按', r("$('stallMore').textContent===mailPlan('snowglobe',1).why&&actBtn('買下來').disabled")); r("$('stall').close()");
  r("globalThis.hold=mineCount;W.made={};for(let i=0;i<LIMIT;i++)W.made['mfull'+i]={t:'chair',c:0,k:me,x:2,y:2,px:2,py:2,by:me,at:1};layout();rich(500)"); t('到上限', r("mineCount()>=LIMIT")); t('到上限不能買', await r("buyGift('owl',0)"), false); t('錢沒有少', r('money'), 500);
  r("W.made={};layout();rich(100)"); t('錢不夠', await r("buyGift('snowglobe',0)"), false); r("globalThis.was=commit;commit=async()=>{throw 0}"); t('付款失敗', await r("buyGift('postcard',0)"), false); t('錢和家具都還原', r("money+','+Object.keys(W.made).length+','+FURN.some(f=>f.made)"), '100,0,false'); r('commit=was'); t('不能買民宿賣的東西', await r("buyGift('chair',0)"), false);
  /* 視窗：選一件、換顏色、買、回清單 */
  r("rich(300);shopAt('giftstreet')"); r("goodsBtn('紅茶禮盒').onclick()"); t('先看大圖', r("stallNow.pick+','+btns($('stallGoods')).length+','+$('stallMore').textContent"), 'teabox,8,買了會寄到民宿的玄關附近。退掉可以拿回 40 枚。在空地蓋了自己的房子，就能直接寄到自己的家。'); r("btns($('stallGoods'))[5].onclick()"); t('換顏色', r("stallNow.c+$('stallText').textContent"), '5紅茶禮盒，' + r('COLORS[5][0]')); r("actBtn('買下來').onclick()"); await rest(); t('買完回清單，說寄到哪裡', r("stallNow.pick+btns($('stallGoods')).length+$('stallNote').textContent"), '5紅茶禮盒寄到民宿的玄關了，回去可以搬到喜歡的地方'); t('顏色對', r("Object.values(W.made)[0].c"), 5); r("goodsBtn('香菇椅凳').onclick();actBtn('看別的').onclick()"); t('看別的', r("stallNow.pick+btns($('stallGoods')).length"), '5'); r("$('stall').close()");
  /* 鍵盤：方向鍵管得到這個視窗 */
  t('方向鍵可以選', r("MENUS.includes('stall')")); r("lift(FURN.find(f=>f.made))"); t('搬家具時不開店', r("openStall(STALLS[0]),$('stall').open"), false); r('put_down(false)');
  t('代號都有台詞', r("Object.keys(GOODS).filter(t=>GOODS[t].only).every(t=>GOODS_TALK[t].length>=2)"));
}

/* 食物的三個選擇、送禮、收禮 */
async function snacks() {
  const g = start(), r = g.run, IDS = r('Object.keys(FOODS).join()').split(','), B = WHO.afu;
  t('全部的代號，上線後不能改', IDS.join(), 'egg,tofu,douhua,shroom,kingshroom,soup,blacktea,milktea,teacake,latte,cocoa,cinnamon,cheesecake,quiche,mochi,fishsoup,eelstick,teaice,guabao,riceball,stirgreens,bakedyam,milletsoup,teajelly');
  t('五樣的名字一字不差', r("STALLS.find(s=>s.id==='snacks').food.map(id=>FOODS[id].n).sort().join()"), ['小米烤麻糬', '劉家總統魚羹', '杜啦！白鰻棍', '紅茶冰淇淋', '東東刈包'].sort().join()); t('家具和食物是同一份', IDS.every(id => r(`GOODS.${id}.dish&&!!COLORS[GOODS.${id}.hue]&&FOODS.${id}.n===GOODS.${id}.n&&FOODS.${id}.p===GOODS.${id}.p&&GOODS.${id}.w*GOODS.${id}.d===1&&GOODS_TALK.${id}.length>1`)));
  t('下船走得到，前後都不會擋住', r("[at(100,60),at(104,60),at(102,62),at(101,59)].every(i=>!solid[i])&&canReach(102,61)&&[101,102,103].every(x=>solid[at(x,60)])")); t('從碼頭走過去不到十格', r("Math.hypot(DOCKS[2].deck.x+3-102.5,DOCKS[2].deck.y-61.6)<10"));
  /* 三個選擇 */
  r(`W.names={'${WHO.mama}':'馬馬'};W.gifts={};rich(200);shopAt('snacks');goodsBtn('東東刈包').onclick()`); t('三個選擇', r("btns($('stallActs')).map(b=>b.textContent).join()"), '自己吃,送給好友,帶回民宿,看別的'); t('每一樣食物都有同樣的選擇', IDS.every(id => r(`(()=>{const s=[...STALLS,KITCHEN].find(s=>(s.food||[]).includes('${id}'));$('stall').close();openStall(s);goodsBtn(FOODS.${id}.n).onclick();return btns($('stallActs')).map(b=>b.textContent+b.disabled).join()})()`) === '自己吃false,送給好友false,帶回民宿false,看別的false')); r("$('stall').close();shopAt('snacks');goodsBtn('東東刈包').onclick();actBtn('送給好友').onclick()"); t('沒有別的帳號就說清楚', r("btns($('stallGoods')).length+$('stallMore').textContent").startsWith('0還沒有別的帳號'));
  r(`W.names={...W.names,'${B}':'阿甫','@小明':'小明'};W.people['@小明']={r:'alu',x:9,y:9,on:false,at:srv()-5e8};W.people['${B}']={r:'afu',x:9,y:9,on:false,at:srv()-9e4};foodWay('to')`); t('不在線上的也列出來，沒有自己，最近來過的在前', r("friends().join()"), [B, '@小明'].join()); t('每個人一顆按鈕', r("btns($('stallGoods')).length"), 2);
  r("btns($('stallGoods'))[0].onclick()"); t('送之前先確認', r("money+$('stallText').textContent"), '200送一份東東刈包給阿甫'); const at0 = g.writes.length; r("actBtn('送出').onclick()"); await rest(); const w = g.writes.slice(at0), gift = w.find(([p]) => p.includes('gifts/')); t('花錢送出', r('money'), 170); t('寫到對方那裡', new RegExp(`^world/gifts/${B}/g1?\\d$`).test(gift[0])); t('只有三樣內容', Object.keys(gift[1]).sort().join() + gift[1].t + gift[1].k, 'at,k,tguabao' + WHO.mama); t('錢包同一次寫入', w.some(([p]) => p === 'world/wallet/' + WHO.mama)); t('說送出去了', r("$('stallNote').textContent"), '送出去了，阿甫會收到一份東東刈包'); t('自己家裡沒有多東西', r('Object.keys(W.made).length'), 0);
  /* 不能送的時候 */
  r(`W.gifts['${B}']=Object.fromEntries(Array.from({length:20},(_,i)=>['g'+i,{t:'mochi',k:'@小明',at:i+1}]))`); t('滿 20 份不能送', await r(`sendGift('mochi','${B}')`), false); t('告訴送的人', r("$('stallNote').textContent"), '阿甫的禮物已經放滿 20 份，等對方打開才能再送'); t('沒有扣錢', r('money'), 170); r(`delete W.gifts['${B}'].g7`); t('空出來就能送', await r(`sendGift('mochi','${B}')`)); t('放進空的那一格', g.writes.filter(([p]) => p.includes('gifts/')).at(-1)[0].endsWith('/g7'));
  t('不能送給自己', await r('sendGift("mochi",me)'), false); t('不能送給沒有註冊的', await r('sendGift("mochi","@沒有")'), false); t('不是食物不能送', await r('sendGift("chair","@小明")'), false); t('原本只能當場吃的也能送', await r('sendGift("latte","@小明")')); r('rich(3)'); t('錢不夠不能送', [await r('sendGift("mochi","@小明")'), r('money')].join(''), 'false3'); r("rich(50);globalThis.was=commit;commit=async()=>{throw 0}"); t('送失敗會還錢', [await r('sendGift("mochi","@小明")'), r('money')].join(''), 'false50'); r("commit=was;$('stall').close()");
  /* 帶回民宿：退掉沒有錢 */
  for (const id of IDS) { r(`pass(Math.ceil(Date.now())-Date.now());W.made={};layout();rich(100);go(102.5,61.6)`); t(id + ' 帶回民宿', await r(`foodHome('${id}')`)); t(id + ' 退掉沒有錢', r(`money+back(Object.values(F).find(f=>f.made))`), 100 - r(`FOODS.${id}.p`)); } t('退掉的說法', r("ITEM.find(q=>q.order===40).label(Object.values(F).find(f=>f.made))"), '銷毀，不會退錢'); t('一般家具還是退一半', r("back({p:41})+backWord({p:41})"), '20拿回 20 枚'); t('不能當紀念品買', await r("buyGift('mochi',0)"), false);
  /* 在空地有自己的家（鋪了地板），紀念品、食物、禮物都能直接放過去 */
  { const g = start(), r = g.run, acts = "btns($('stallActs')).map(b=>b.textContent+(b.disabled?'✕':'')).join()", at = "(()=>{const o=Object.values(W.made)[0];return o?o.t+plotAt(o.x,o.y)+landFloor(o.x,o.y)+(o.k===me):''})()";
    r(`globalThis.plot=(x0,y0,w=3,h=3,t=0,k=me)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)W.land[landId(x,y)]={x,y,t,by:k,at:1};landSync()};globalThis.look1=(id,n)=>{if($('stall').open)$('stall').close();openStall(STALLS.find(s=>s.id===id));goodsBtn(n).onclick()};rich(999);step(1)`);
    r("plot(20,90,3,3,0,WHO.afu);plot(25,90,3,3,39);look1('giftlake','湖景雪花球')"); t('別人的房子、只有小路都不算', r(acts), '買下來，240 枚,看別的'); t('沒有家會說怎麼才有', r("$('stallMore').textContent").includes('在空地蓋了自己的房子'));
    r("plot(10,90);look1('giftlake','湖景雪花球')"); t('有家就多一個選擇', r(acts), '寄到民宿,寄到我的家,看別的'); t('價錢還看得到', r("$('stallMore').textContent").includes('一件 240 枚'));
    r("actBtn('寄到我的家').onclick()"); await rest(); t('紀念品在自己家的地板上', r(at), 'snowglobe0truetrue'); t('扣一次錢', r('money'), 999 - 240); t('說寄到哪裡', r("$('stallNote').textContent"), '湖景雪花球寄到你在二區的家了，回去可以搬到喜歡的地方'); t('家裡走得通', r("(()=>{const f=FURN.find(f=>f.made);return problem(f,f.x,f.y)})()"), '');
    r("W.made={};layout();look1('snacks','東東刈包')"); t('食物也多一個選擇', r(acts), '自己吃,送給好友,帶回民宿,帶回我的家,看別的'); const was = r('money'); r("actBtn('帶回我的家').onclick()"); await rest(); t('食物在自己家', r(at), 'guabao0truetrue'); t('食物扣一份的錢', r('money'), was - r('FOODS.guabao.p')); t('帶回民宿還是民宿', await r("foodHome('mochi')") && r("Object.values(W.made).some(o=>o.t==='mochi'&&o.y<29)"));
    r("go(11.5,90.6);step(2)"); t('走到家裡就能吃掉', await r("eatDish(FURN.find(f=>f.t==='guabao'))"), true);
    r("plot(120,30);look1('snacks','東東刈包')"); t('兩塊空地都有家就寫哪一塊', r(acts), '自己吃,送給好友,帶回民宿,帶回我的家（二區）,帶回我的家（伊達邵）,看別的'); r("W.made={};layout();actBtn('伊達邵').onclick()"); await rest(); t('寄到伊達邵的家', r(at), 'guabao1truetrue');
    r(`W.gifts={[me]:{g0:{t:'mochi',k:'${B}',at:srv()}}};giftsIn();$('stall').close();W.made={};layout();openGifts()`); t('收到的禮物也可以', r("btns($('giftList')).map(b=>b.textContent).join()"), '吃掉,帶回民宿,帶回我的家（二區）,帶回我的家（伊達邵）'); r("btns($('giftList'))[2].onclick()"); await rest(); t('禮物放到家裡，也拿走了', r(at + "+giftsTo(me).length"), 'mochi0truetrue0'); r("$('giftBox').close()");
    /* 沒鋪地板：只圍了圍籬、只有牆也算家，放在裡面或旁邊的草地上 */
    r("for(const id in W.land)delete W.land[id];landSync();W.made={};layout();plot(10,88,5,1,38);rich(500);look1('giftlake','貓頭鷹擺飾')"); t('沒鋪地板也能寄', r(acts), '寄到民宿,寄到我的家,看別的'); r("actBtn('寄到我的家').onclick()"); await rest(); t('放在圍籬旁邊的草地', r("(()=>{const f=FURN.find(f=>f.t==='owl');return landAt(f.x,f.y)+','+(Math.abs(f.y-88)<=2)})()"), '-1,true');
    /* 家裡滿了、人站在自己家裡、按下去之前房子拆了、付錢失敗 */
    r("for(const id in W.land)if(W.land[id].by===me)delete W.land[id];landSync();plot(10,90,1,1);plot(8,88,5,5,10,WHO.afu);plot(9,90,1,1,39,WHO.afu);plot(8,90,1,1,39,WHO.afu);plot(10,90,1,1);W.made={mx:{t:'chair',c:0,k:me,x:10,y:90,px:0,py:0,by:me,at:1}};layout();rich(500);look1('giftlake','貓頭鷹擺飾')"); t('家裡滿了只有家不能選', r(acts), '寄到民宿,寄到我的家✕,看別的'); t('說原因', r("$('stallMore').textContent"), '不能寄到我的家：你的家沒有空位了，先回家把東西搬開一點。'); t('硬寄也不行', await r("buyGift('owl',0,0)") + ',' + r('money'), 'false,500');
    r("W.made={my:{t:'table',c:0,k:me,x:10,y:90,px:0,py:0,by:me,at:1}};layout();look1('giftlake','貓頭鷹擺飾')"); t('家裡只剩桌子，小擺飾放桌上', r(acts), '寄到民宿,寄到我的家,看別的'); r("actBtn('寄到我的家').onclick()"); await rest(); t('在桌上', r("FURN.find(f=>f.t==='owl')?.on===F.my"));
    r("W.made={};layout();plot(10,90);go(11.5,91.6);step(1)"); t('人在自己家裡，帶回民宿還是去民宿', await r("foodHome('mochi')") && r("Object.values(W.made)[0].y<29"));
    r("look1('giftlake','貓頭鷹擺飾');W.land={};landSync();W.made={};layout()"); t('房子剛剛拆了就不扣錢', await r("buyGift('owl',0,0)") + ',' + r("money+','+Object.keys(W.made).length"), 'false,' + r('money') + ',0'); t('說原因', r("$('stallNote').textContent"), '那裡沒有你蓋的房子');
    r("plot(10,90);commit=async()=>{throw 0};globalThis.m0=money"); t('付錢失敗就還錢，也沒有多一件', await r("buyGift('owl',0,0)") + r("(money===m0)+','+Object.keys(W.made).length"), 'falsetrue,0'); r("if($('stall').open)$('stall').close()"); }

  /* 收禮：按鈕、提示、吃掉、帶回民宿 */
  r(`W.made={};layout();W.gifts={};giftsIn();rich(100);go(21,24);$('toast').textContent=''`); t('沒有禮物就沒有按鈕', r("$('giftBtn').hidden")); r(`patch('/gifts/'+me,{g3:{t:'guabao',k:'${B}',at:srv()},g4:{t:'teaice',k:'@小明',at:srv()-9e4},g5:{t:'chair',k:'${B}',at:1},g99:{t:'mochi',k:'${B}',at:1},bad:5})`); t('線上馬上看到', r("$('toast').textContent"), '阿甫送你一份東東刈包'); t('按鈕', r("$('giftBtn').hidden+$('giftBtn').textContent+$('giftBtn').className"), 'false收到 2 份禮物go');
  r("$('giftBtn').onclick()"); t('看得到誰送的', r("$('giftList').children.map(l=>l.children[1].children.map(e=>e.textContent).join()).join('/')"), '東東刈包,阿甫送的，剛剛，飽足度 +40/紅茶冰淇淋,小明送的，1 分鐘前，飽足度 +40'); t('看過就不再閃', r("$('giftBtn').className+$('giftBtn').textContent"), 'alt禮物 2 份');
  r("pass(Math.ceil(Date.now())-Date.now())"); const at1 = g.writes.length; r("btns($('giftList').children[0])[1].onclick()"); await rest(); const p = g.writes.slice(at1); t('擺好和拿走是同一次', p.some(([q, v]) => q === `world/gifts/${WHO.mama}/g3` && v === null) && p.some(([q, v]) => q.startsWith('world/made/m') && v.t === 'guabao' && v.k === WHO.mama)); t('沒有花錢，剩一份', r("money+','+giftsTo(me).length"), '100,1'); t('沒有變兩份', [await r("placeGift({id:'g3',t:'guabao',k:me,at:1})"), r('Object.keys(W.made).length')].join(''), 'false1');
  r("ateAt=-9;hp=5"); r("btns($('giftList').children[0])[0].onclick()"); await rest(); t('吃掉', r("hp===full()&&talked.startsWith('~teaice.')&&!$('giftBox').open&&giftsTo(me).length===0&&$('giftBtn').hidden"));
  r(`patch('/gifts/'+me+'/g0',{t:'mochi',k:'${B}',at:srv()});go(115,80);ateAt=-9;hp=5`); t('有史萊姆的地方不能吃', await r('eatGift(giftsTo(me)[0])') + r("hp+','+giftsTo(me).length"), 'false5,1'); r("go(21,24);commit=async()=>{throw 0}"); t('吃失敗，禮物還在', [await r('eatGift(giftsTo(me)[0])'), r('giftsTo(me).length')].join(''), 'false1'); t('放失敗，禮物還在也沒有多家具', await r('placeGift(giftsTo(me)[0])') + r("giftsTo(me).length+','+Object.keys(W.made).length"), 'false1,1'); r('commit=was'); t('收到禮物的按鈕字', r("(()=>{openGifts();const w=btns($('giftList')).map(b=>b.textContent).join();$('giftBox').close();return w})()"), '吃掉,帶回民宿');
  t('最近動態', r("giftDeeds().map(d=>d.t).join()"), '阿甫送了一份小米烤麻糬給馬馬'); r("playing=false;patch('/',{...W});playing=true"); t('方向鍵可以選', r("MENUS.includes('giftBox')")); t('壞掉的禮物資料不會壞', r("patch('/gifts',{'@x':5,[me]:'abc',constructor:{g0:null}});giftDeeds().length+giftsTo(me).length"), 0);
}

/* 像真的在玩一樣：小吃寄回民宿，走過去按圓鈕，搬到別的地方，再走過去吃掉。
   買來的東西有 k（主人是誰），以前會被當成人，按下去變成跟主人聊天，選單打不開 */
async function walkUp() {
  for (const as of ['', '@阿明']) {
    const g = start('lulu'), r = g.run, tag = as ? as + ' ' : '', acts = () => r("$('item').open+btns($('itemActs')).map(b=>b.textContent).join()"), tap = w => r(`btns($('itemActs')).find(b=>b.textContent==='${w}').onclick()`);
    r(`${as ? `delete P[me];me='${as}';P[me]=S;` : ''}`+"W.made={};layout();rich(50);globalThis.by=f=>{go(f.x+f.w/2,f.y+f.d+.7);S.dir=3;step(1)};globalThis.say=()=>$('act').textContent;shopAt('snacks');stallTurn('mochi')");
    r("actBtn('帶回民宿').onclick()"); await rest(); r("$('stall').close();globalThis.dish=()=>FURN.find(f=>f.t==='mochi')"); t(tag + '寄到民宿', r('!!dish()&&dish().k===me&&dish().y<29'));
    r("W.made[dish().id]={...W.made[dish().id],x:20,y:22};layout();by(dish())"); t(tag + '按鈕寫小吃的名字，不是聊聊', r('say()'), '小米烤麻糬'); r('interact()'); t(tag + '按下去有吃掉和搬動', acts(), 'true聊聊,辦派對,吃掉,搬動,換顏色,銷毀，不會退錢');
    tap('搬動'); t(tag + '開始搬', r('!!C&&C.f===dish()')); r('aim(22,21);put_down(true)'); await rest(); t(tag + '搬好了', r("[dish().x,dish().y,money,!!C].join()"), '22,21,35,false');
    r('by(dish());interact()'); r('hp=5;ateAt=-9'); tap('吃掉'); await rest(); t(tag + '走過去吃掉', r("!dish()&&hp===full()&&money===35&&talked.startsWith('~mochi.')"));
    /* 一般家具也一樣：自己的、別人的（不在畫面上）、改版前的人的 */
    for (const [who, by] of [['自己', 'me'], ['不在的人', "'@沒來的人'"], ['改版前的人', "'mama'"]]) { r(`talked='';W.made={mz1:{t:'chair',c:1,k:${by},x:20,y:22,px:20,py:22,by:${by},at:1}};layout();by(F.mz1)`); t(`${tag}${who}的椅子按鈕`, r('say()'), '椅子'); r('interact()'); t(`${tag}${who}的椅子打得開，不會變成聊天`, r("$('item').open&&itemNow.f===F.mz1&&talked===''")); t(`${tag}${who}的椅子能搬`, acts().includes('搬動')); r("$('item').close()"); }
    r("W.made={};layout();P[WHO.afu]={r:'afu',x:20*T,y:22*T,tx:20*T,ty:22*T,dir:0,walk:0,on:true,at:srv(),v:20,e:''};go(20,23);S.dir=3;step(1)"); t(tag + '旁邊是人還是聊聊', r('say()+(nearWho()===WHO.afu)'), '聊聊true');
  }
}

/* 吃掉帶回民宿的食物、船上買蛋 */
async function dishes() {
  const g = start(), r = g.run, B = WHO.afu, menu = id => r(`(()=>{openItem(F.${id});const w=btns($('itemActs')).map(b=>b.textContent).join();$('item').close();return w})()`);
  r(`P['${B}']={r:'afu',x:300,y:300,tx:300,ty:300,dir:0,walk:0,on:true,at:srv(),v:20,e:''};const d=(t,k,x)=>({t,c:0,k,x,y:20,px:x,py:20,by:k,at:1});W.made={mmine:d('latte',me,18),mhers:d('egg','${B}',20),mchair:d('chair',me,22)};layout();go(19,22);rich(50);hp=5;ateAt=-9`);
  t('自己的食物可以吃', menu('mmine').split(',').includes('吃掉')); t('別人的食物沒有這一項', menu('mhers').includes('吃掉'), false); t('一般家具沒有這一項', menu('mchair').includes('吃掉'), false); t('硬吃別人的也不行', await r('eatDish(F.mhers)'), false);
  r("ateAt=clock"); t('嘴巴還是滿的', await r('eatDish(F.mmine)') + r("$('toast').textContent"), 'false嘴巴還是滿的，先吞下去'); r("ateAt=-9;go(115,80);hp=5"); t('有史萊姆的地方不能吃', await r('eatDish(F.mmine)') + r("''+hp"), 'false5'); r('go(19,22);hp=5');
  r("globalThis.realPut=put;put=async p=>{if(p.includes('made'))throw 0}"); t('刪不掉就沒有吃到', await r('eatDish(F.mmine)') + r("hp+','+!!F.mmine+','+!!W.made.mmine"), 'false5,true,true'); r('put=realPut;ateAt=-9');
  const at = g.writes.length, two = [r('eatDish(F.mmine)'), r('eatDish(FURN.find(f=>f.id==="mmine")||{dish:true,k:me,id:"mmine"})')]; t('連點兩下只吃一次', (await Promise.all(two)).join(), 'true,false'); t('吃掉就沒有了，血補滿', r("!F.mmine&&!W.made.mmine&&hp===full()&&talked.startsWith('~latte.')&&money===50")); t('雲端也刪掉', g.writes.slice(at).some(([p, v]) => p === 'world/made/mmine' && v === null));
  /* 船上 */
  r("$('toast').textContent='';S.b={n:0,t:1,seen:true};W.made={};layout();BOATS[0].x=62.3*T;BOATS[0].y=58.4*T;rich(50);boatUse()"); t('船上買蛋也是三選一', r("$('stall').open+btns($('stallActs')).map(b=>b.textContent).join()"), 'true自己吃,送給好友,帶回民宿,不買了'); r("pass(Math.ceil(Date.now())-Date.now());actBtn('帶回民宿').onclick()"); await rest(); t('船上買的寄回民宿', r("(()=>{const v=Object.values(W.made)[0];return v.t+(v.x<42&&v.y<29)+money+$('stall').open})()"), 'eggtrue45true'); t('還在船上', r('!!S.b')); r("actBtn('不買了').onclick()"); t('關得掉', r("$('stall').open"), false);
}

/* 真的伺服器：現在的規則接受這些寫法，重新整理留在原地 */
async function live() {
  const PORT = 20000 + (process.pid + 15555) % 40000, DB = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mama-lodge-')), 'world.json'), URL_ = 'http://127.0.0.1:' + PORT, wait = ms => new Promise(ok => setTimeout(ok, ms));
  const server = spawn(process.execPath, [path.join(__dirname, '../tools/serve.js')], { env: { ...process.env, PORT, LODGE_DB: DB }, stdio: ['ignore', 'pipe', 'inherit'] }), phones = [];
  const file = () => JSON.parse(fs.readFileSync(DB, 'utf8')).db;
  const open = (phone = {}) => { const g = load({ live: URL_, phone }), r = c => g.run(c); phones.push(g); r(MORE.replace('step(1,false)', 'update(1/30)')); const until = async (c, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(15)) if (r(c)) return true; return false; };
    const send = async () => { r("globalThis.did=false;Promise.resolve($('form').onsubmit({preventDefault(){}})).then(()=>did=true)"); await until("did||doorStep==='role'&&!doorBusy||playing"); };
    const run = async c => { r(`globalThis.did=undefined;Promise.resolve(${c}).then(v=>did=v,e=>did=String(e))`); await until('did!==undefined'); return r('did'); };
    return { g, r, until, run, birth: async (name, role) => { await until("$('wait').hidden||playing"); r(`$('account').value='${name}';$('pin').value='secret1'`); await send(); r("$('pinAgain').value='secret1'"); await send(); r(`choose('${role}');$('form').onsubmit({preventDefault(){}})`); return until('playing'); }, reload: () => { g.close(); return open(phone); } }; };
  try {
    await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', () => no(new Error('伺服器沒有開起來'))); });
    let a = open(); const b = open(); t('甲進來', await a.birth('甲甲', 'lulu')); t('乙進來', await b.birth('乙乙', 'afu'));
    a.r('go(49,84)'); t('規則接受吃東西', await a.run("buyFood('latte')")); a.r('beat(true)'); t('別人看得到吃東西', await b.until("P['@甲甲']&&(W.people['@甲甲'].e||'').startsWith('~latte.')")); t('規則接受紀念品', await a.run("buyGift('beanjar',2)")); t('別人看得到紀念品', await b.until("FURN.some(f=>f.made&&f.t==='beanjar'&&f.k==='@甲甲'&&f.c===2)")); t('錢對', a.r('money'), 2);
    a.r('beat(true)'); await b.until("Math.abs(W.people['@甲甲'].x-49*T)<2"); await wait(300); t('雲端記得在咖啡店', Math.round(file().world.people['@甲甲'].x / 16), 49); a = a.reload(); t('重新整理', await a.until('playing')); t('還在咖啡店', a.r("placeAt(S.x,S.y)+Math.round(S.x/T)"), 'cafe49');
    await more(a, b, { t, wait, file, open });
  } finally { phones.forEach(g => g.close()); server.kill(); }
}
/* 兩個帳號真的送一次 */
async function more(a, b, { t, wait, file, open }) {
  const money = a.r('money'); a.r("money=200;W.names['@乙乙']||0"); await a.until("Object.hasOwn(W.names,'@乙乙')"); t('在線上送', await a.run("sendGift('guabao','@乙乙')")); t('對方馬上看到', await b.until("giftsTo(me).length===1&&!$('giftBtn').hidden&&$('toast').textContent==='甲甲送你一份東東刈包'")); t('花三十枚', a.r('money'), 170);
  t('帶回民宿', await b.run('placeGift(giftsTo(me)[0])')); t('送的人看得到', await a.until("FURN.some(f=>f.made&&f.t==='guabao'&&f.k==='@乙乙')")); await wait(300); t('禮物拿走了', file().world.gifts === undefined); t('只有一份', Object.values(file().world.made).filter(o => o.t === 'guabao').length, 1);
  /* 紀念品搬到沒鋪地板的草地：雲端的規則接受，別人也看得到 */
  a.r('money=200'); t('買貓頭鷹', await a.run("buyGift('owl',0)")); await a.run("place(FURN.find(f=>f.t==='owl'),20,97)"); t('搬到草地上', await b.until("FURN.some(f=>f.t==='owl'&&f.x===20&&f.y===97)")); await wait(300); t('存檔裡也在草地', Object.values(file().world.made).filter(o => o.t === 'owl').map(o => o.x + '_' + o.y).join(), '20_97');
  /* 咖啡帶回民宿，再吃掉：雲端的規則都接受 */
  a.r('ateAt=-9;money=100'); t('咖啡帶回民宿', await a.run("foodHome('latte')")); t('別人看得到咖啡', await b.until("FURN.some(f=>f.t==='latte'&&f.k==='@甲甲')")); a.r('go(21,24)'); t('吃掉帶回來的咖啡', await a.run("eatDish(FURN.find(f=>f.t==='latte'))")); t('別人看到它不見了', await b.until("!FURN.some(f=>f.t==='latte')")); t('只花了買的錢', a.r('money'), 82);
  /* 不在線上 */
  b.r('beat(false)'); await wait(100); const later = {}; for (const k in b.g.phone) later[k] = b.g.phone[k]; b.g.close(); await a.until("!here('@乙乙')"); t('不在線上也能送', await a.run("sendGift('mochi','@乙乙')")); const b2 = open(later); t('下次登入', await b2.until('playing')); t('一進來就看到', b2.r("$('giftBtn').hidden+$('giftBtn').textContent"), 'false收到 1 份禮物'); b2.r('ateAt=-9'); t('吃掉', await b2.run('eatGift(giftsTo(me)[0])')); await wait(300); t('雲端也沒有了', file().world.gifts === undefined); t('送的人看到清空', await a.until("giftSlots('@乙乙').length===20"));
}
(async () => { for (const [name, f] of [['地方', places], ['吃東西', eating], ['紀念品', gifts], ['食物和送禮', snacks], ['走過去搬和吃', walkUp], ['吃掉和船上', dishes], ['真的伺服器', live]]) try { await f(); } catch (e) { bad++; console.log('✗ ' + name, e.stack.split('\n').slice(0, 6).join('\n')); } console.log(`攤子 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0; })();
