/* 農村：小貨車、田、農會、任務、料理、留言和稻草人 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };

/* ── 小貨車 ── */
async function truck() {
  for (const [role, who] of [['mama'], ['lulu', '@阿明']]) { const { r, g } = (() => { const g = load(); return { g, r: c => g.run(c) }; })(), m = s => (who || role) + '：' + s;
    r(`join('${role}'${who ? `,'${who}'` : ''});globalThis.go=(x,y)=>{S.x=x*T;S.y=y*T;S.dir=3;cam.x=S.x;cam.y=S.y;hurtAt=-99;step(1,false)}`);
    for (const id of ['farm', 'camp']) t(m(id + ' 下車的地方站得住、走得到'), r(`(()=>{const q=truckSpot('${id}');for(let i=-2;i<3;i++)if(block(q.x+i*9,q.y)||!canReach((q.x+i*9)/T|0,q.y/T|0)&&'${id}'==='farm')return false;return true})()`));
    for (let i = 0; i < 9; i++) await null; r('go(34.9,34.8)'); for (let i = 0; i < 9; i++) await null; g.writes.length = 0;
    t(m('車子旁邊的按鈕'), r("$('act').textContent"), '搭車去打怪'); r('interact()'); t(m('到了荒地入口'), r('placeOf(me)'), 'camp'); t(m('入口不會被咬'), r('outdoors()||prey()'), false); r('step(3)'); t(m('回程的按鈕'), r("$('act').textContent"), '搭車回農村');
    t(m('有傳出去新的位置'), g.writes.filter(([p]) => p.startsWith('world/people/')).some(([, v]) => v.x > 1800));
    r('hp=full()/2;interact()'); t(m('回到農村'), r('placeOf(me)'), 'farm'); t(m('血量沒有變'), r('Math.abs(hp-full()/2)<1'));
    for (const [why, on, off] of [['倒下', 'S.z=true', 'S.z=false'], ['搬家具', 'C={f:FURN[0],x:1,y:1}', 'C=null'], ['蓋房子', "landStart('wall')", 'landStop()'], ['剛被打到', 'hurtAt=clock', 'hurtAt=-99'], ['在船上', 'S.b={n:0}', 'S.b=null']]) { r(`go(34.9,34.8);${on}`); t(m(why + '的時候不能搭'), r("truckGo('camp')+','+(S.x<42*T)+($('toast').textContent?'有說':'沒說')"), 'false,true有說'); r(off); }
    r("go(21,24);showMap();$('mapGo').children[0].onclick()"); t(m('大地圖也能搭'), r("placeOf(me)+$('map').open"), 'campfalse'); r("showMap();$('mapGo').children[0].onclick()"); t(m('大地圖也能回來'), r('placeOf(me)'), 'farm');
    r("showMap();hurtAt=clock;$('mapGo').children[0].onclick()"); t(m('大地圖說得出為什麼不能搭'), r("$('map').open&&$('mapGoNote').textContent").includes('喘口氣')); r("$('map').close();hurtAt=-99");
    r("go(17.5,24.6);step(2);interact();$('itemActs').children.find(b=>b.textContent==='搭車去打史萊姆').onclick()"); t(m('櫃檯也能搭'), r("placeOf(me)+$('item').open"), 'campfalse');
    r('go(115,76)'); t(m('在荒地時目標指回小貨車'), r('truckVia({x:20*T,y:20*T}).back')); t(m('在農村時往小貨車走'), r("go(20,35),truckWay().x===truckSpot('farm').x")); }
}

const os = require('os'), path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const MORE = `skyFix('clear');globalThis.go=(x,y)=>{S.b=null;S.x=x*T;S.y=y*T;S.tx=S.ty=undefined;cam.x=S.x;cam.y=S.y;hurtAt=-99;step(1,false)};
globalThis.toField=(k,i)=>{const q=k==='demo'?DEMO:FIELDS[fieldOf(k)];go(q.x+3,q.y+1.6+i)};globalThis.sign=()=>$('act').textContent;globalThis.btns=e=>e.children.flatMap(c=>c&&c.tagName==='BUTTON'?[c]:c&&c.children?btns(c):[]);globalThis.txt=e=>typeof e==='string'?e:(e.textContent||'')+(e.children||[]).map(txt).join('');
globalThis.tap=s=>{const b=[...btns($('itemMore')),...btns($('itemActs'))].find(b=>txt(b).includes(s)&&!b.disabled);if(!b)throw Error('沒有按鈕：'+s);return b.onclick()};globalThis.toCoop=()=>go(COOP.x+3,COOP.y+3.6);globalThis.has=(b,k=me)=>{(W.farms[k]??={p:0,q:8}).b=b};`;
const start = (role = 'mama', who, { fresh = true, before = '' } = {}) => { const g = load(), r = c => g.run(c); if (fresh) r('farmer=true'); r(before); r(`join('${role}'${who ? `,'${who}'` : ''})`); r(MORE); r('step(2)'); return { g, r }; };
const rest = async () => { for (let i = 0; i < 20; i++) await null; };

/* ── 地圖 ── */
function ground() {
  const { r } = start();
  t('20 塊田，不重疊，都走得到', r("FIELDS.length===20&&new Set(FIELDS.flatMap(q=>Array.from({length:30},(_,i)=>at(q.x+i%6,q.y+(i/6|0))))).size===600&&FIELDS.every(q=>[0,1,2].every(i=>canReach(q.x+3,q.y+1+i)))"));
  t('田的位置上線後不能動', r('FIELDS.map(q=>q.x+"_"+q.y).join()'), '2_48,9_48,16_48,23_48,33_48,2_55,9_55,16_55,23_55,33_55,2_62,9_62,16_62,23_62,33_62,2_69,9_69,16_69,23_69,33_69');
  t('農會、示範田、三處待開墾都走得到', r('canReach(13,33)&&canReach(DEMO.x+3,DEMO.y+2)&&CLEARS.every(c=>canReach(c.x+3,c.y+1))')); t('田不在可以蓋房子的地方', r('FIELDS.every(q=>[[q.x,q.y],[q.x+5,q.y+4]].every(p=>!(plotAt(...p)>=0)))'));
  t('田裡沒有史萊姆', r('FIELDS.every(q=>!wildAt((q.x+3)*T,(q.y+2)*T))'));
  t('作物的代號上線後不能改', r('Object.entries(CROPS).map(([k,c])=>[k,c.gives,c.min,c.get].join(":")).join()'), 'firstrice:rice:3:4,greens:greens:30:4,rice:rice:240:6,yam:yam:480:8,millet:millet:1200:10'); t('代號合規則', r('Object.keys(CROPS).every(c=>/^[a-z]{1,12}$/.test(c))'));
  t('每個角色收成都有話說', r("KEYS.every(k=>HARVEST_TALK[k]&&HARVEST_TALK[k].length<=40&&!/(?<!其)他|她/.test(HARVEST_TALK[k]))")); t('任務和農會的話一樣多', r('QUESTS.length===8&&COOP_SAY.length===8')); t('印章上線後不能改', r('STAMPS.join()'), '很棒,加油,好香,路過');
  for (const k of ['mama', '@阿明']) { const q = start('lulu', k === 'mama' ? undefined : k); t('畫得出來 ' + k, q.r("for(let i=0;i<20;i++){const k='@甲'+i;W.plots['f'+i]=k;W.farms[k]={p:i,q:8,s:'你好',h:i%4,r0:{c:Object.keys(CROPS)[i%5],at:srv()-i*6e6},r1:{c:'rice',at:srv()}};W.water[k]={r1:{'@乙':W.farms[k].r1.at}}}for(const[x,y]of[[13,34],[27,42],[5,40],[37,41],[5,50],[36,72],[20,60]]){go(x,y);render(3)}farmPlates().length"), 42); }
}

/* ── 八個任務從頭做到尾。q 每次都和東西同一次寫入 ── */
async function quests() {
  for (const [role, who] of [['mama'], ['lulu', '@阿明']]) { const { g, r } = start(role, who), m = s => (who || role) + '：' + s, goal = () => r("tourGoal().id"), last = () => JSON.stringify(g.writes.slice(-8).map(w => w[0])), work = async () => { r('interact()'); t(m('先站著做'), r("!!farmJob&&(step(1,false),sign().endsWith('中'))")); r('step(30*4,false)'); await rest(); };
    t(m('新玩家先去農會'), goal(), 'farm0'); t(m('箭頭指到農會'), r('JSON.stringify(guideSpot())===JSON.stringify(coopDoor())')); t(m('沒有田也看得到示範田'), r("toField('demo',0),sign()"), '幫忙澆水');
    r('toCoop()'); t(m('農會的按鈕'), r('sign()'), '農會'); r('interact()'); t(m('農會有說話'), r("$('item').open&&$('itemText').textContent===COOP_SAY[0]")); r("tap('領一塊田')"); await rest(); t(m('領到第 0 塊'), r("fieldOf(me)+','+farmOf(me).q+$('item').open"), '0,1false'); t(m('三個地方都寫了'), ['plots/f0', `farms/${r('me')}/p`, `farms/${r('me')}/q`].every(p => last().includes(p))); t(m('有慶祝'), r('!!tourCheer'));
    r('toField(me,0)'); t(m('雜草'), r('sign()'), '拔草'); r('interact();step(10,false);S.x+=12;step(1,false)'); t(m('走開就停'), r('farmJob') + ',' + r('farmOf(me).q'), 'null,1'); r('toField(me,0)'); await work(); t(m('拔完草'), r('farmOf(me).q'), 2); t(m('第二壟還不能用'), r("toField(me,1),sign()"), '還沒開墾');
    r('toField(me,0)'); t(m('播種'), r('sign()'), '播種'); r('interact()'); await rest(); t(m('只有一種就直接種'), r("rowOf(me,0).c+farmOf(me).q"), 'firstrice3'); t(m('三分鐘'), r('Math.round(rowLeft(me,0)/1000)'), 180); t(m('自己可以澆水'), r('step(1),sign()'), '澆水'); r('interact()'); await rest(); t(m('澆水快一成'), r('Math.round(rowLeft(me,0)/1000)'), 162); t(m('澆過就顯示還要多久'), r('step(1),sign()'), '還要3分'); t(m('澆自己的不算任務，也沒有點數'), r("farmOf(me).q+','+farmOf(me).x"), '3,0');
    r("toField('demo',0)"); t(m('示範田'), r('sign()'), '幫忙澆水'); r('interact()'); await rest(); t(m('任務四完成'), r("farmOf(me).q+','+farmOf(me).x"), '4,0'); t(m('不能再澆一次'), r("step(1),sign()").startsWith('還要'));
    t(m('還沒熟不能收'), await r('reap(0)'), false); r('pass(163e3)'); r('toField(me,0)'); t(m('熟了'), r('sign()+rowStage(me,0)'), '收成3'); r('interact()'); await rest(); t(m('四份米'), r('farmOf(me).b.rice+String(rowOf(me,0))'), '4null'); t(m('會說一句'), r('!!BUB[me]')); t(m('第一批只有一次'), r('sowList().length'), 0);
    r("toCoop();interact();tap('交稻米 2 份')"); await rest(); t(m('交米'), r("farmOf(me).q+','+farmOf(me).b.rice"), '5,2'); t(m('接著是原本的目標'), goal(), 'slime'); t(m('可以種青菜和稻米'), r('sowList().join()'), 'greens,rice');
    r("tourDid('slime');tourDid('buy');tourDid('point');tourDid('boat')"); t(m('最後是農會剩下的'), goal(), 'farm5');
    for (const [i, w] of ['除草', '搬石頭', '挖水路'].entries()) { r(`go(CLEARS[${i}].x+3,CLEARS[${i}].y+1.5)`); t(m(w), r('sign()'), w); await work(); t(m(w + '完'), r('farmOf(me).q'), i === 2 ? 6 : 5); }
    t(m('兩壟、地瓜'), r("rowsOpen(me)+sowList().join()"), '2greens,rice,yam'); r("toField(me,1);interact();tap('地瓜')"); await rest(); t(m('種在第二壟'), r('rowOf(me,1).c+String(rowOf(me,0))'), 'yamnull'); t(m('先種的收成'), r("has({rice:2,greens:4,yam:3}),toCoop(),interact(),btns($('itemActs')).find(b=>txt(b).startsWith('交')).disabled")); r("$('item').close();has({rice:2,greens:5,yam:4});toCoop();interact();tap('交青菜')"); await rest(); t(m('交菜'), r("farmOf(me).q+JSON.stringify(farmOf(me).b)"), '7{"rice":2,"greens":1,"yam":0,"millet":0}'); t(m('小米'), r('sowList().includes("millet")'));
    const money = r('money'); r("toCoop();interact();tap('借用廚房')"); t(m('廚房'), r("$('stallTitle').textContent+btns($('stallGoods')).length"), '農會廚房4'); t(m('煮飯糰'), await r("ateAt=-9,buyFood('riceball')")); t(m('扣材料不扣錢，任務全部完成'), r("farmOf(me).b.rice+','+farmOf(me).q+','+money"), '0,8,' + money); t(m('材料不夠'), await r("ateAt=-9,buyFood('riceball')") + r("$('toast').textContent"), 'false飯糰要稻米 2 份，你有 0 份'); r("$('stall').close()"); t(m('沒有目標了'), r('String(tourGoal())'), 'undefined');
    t(m('收成不給錢'), r('money'), money); t(m('沒有把錢包以外的錢寫上去'), g.writes.every(([p]) => /^(world\/)?(people|wallet|levels|slimes|made|farms|plots|water|guest)/.test(p))); }
  /* 老玩家按掉也記得；田滿了就跳過 */
  { const { r, g } = start('lulu', '@阿明', { before: "W.levels['@阿明_mama']={x:9999,a:0,b:0,c:0}" }); t('老玩家也知道有田', r("step(1),$('tour').hidden+tourGoal().id"), 'falsefarm0'); r("$('tourOff').onclick();step(1)"); t('按得掉', r("$('tour').hidden&&guideSpot()===null&&tourAgain().length===1")); t('有記住', JSON.parse(g.phone.lodge).tour['@阿明'].farmOff, 1); r('tourAgain()[0].onclick();step(1)'); t('打得開', r("$('tour').hidden"), false); }
  { const { r } = start('mama', undefined, { before: "for(let i=0;i<20;i++){W.plots['f'+i]='@甲'+i;W.farms['@甲'+i]={p:i,q:1};W.people['@甲'+i]={r:'afu',x:9,y:9,on:false,at:srv()-864e5}}" }); t('田滿了先做別的', r('tourGoal().id'), 'slime'); r('toCoop();interact()'); t('說清楚田滿了', r("$('itemText').textContent").includes('田都有人了') && r("btns($('itemActs'))[0].disabled")); t('硬按也領不到', r('fieldClaim()') && await r('fieldClaim()'), -1); r("$('item').close();W.people['@甲7'].at=srv()-31*864e5;W.people['@甲3'].at=srv()-40*864e5"); t('最久沒來的先讓', await r('fieldClaim()'), 3); t('原田主就沒有田了', r("fieldOf('@甲3')"), -1); }
}

/* ── 寫不成功、時鐘、亂寫的資料 ── */
async function odd() {
  const { g, r } = start('lulu', '@阿明', { fresh: false }); r("has({rice:2,greens:0,yam:0,millet:0});globalThis.was=commit;globalThis.calls=0");
  r("commit=async()=>{calls++;throw 0};toField(me,0)"); t('播種失敗什麼都沒有', await r("sow(0,'greens')") + r('String(rowOf(me,0))'), 'falsenull'); r('commit=was'); await r("sow(0,'greens')"); r('pass(31*6e4);commit=async()=>{throw 0}'); t('收成斷線，菜還在田裡', await r('reap(0)') + r('rowOf(me,0).c+farmOf(me).b.greens'), 'falsegreens0'); r('commit=was');
  const two = await r('Promise.all([reap(0),reap(0)]).then(a=>a.join())'); t('連按兩次只收一次', two + r('farmOf(me).b.greens'), 'true,false4'); r('has({rice:98});'); await r("sow(0,'rice')"); r('pass(5*36e5)'); await r('reap(0)'); t('最多 99 份', r('farmOf(me).b.rice'), 99); await r("sow(0,'rice')"); r('pass(5*36e5)'); t('滿了先不收', await r('reap(0)') + r("rowOf(me,0).c+$('toast').textContent"), 'falserice稻米已經有 99 份了，先用掉一些再收');
  t('煮菜失敗材料還在', await r("(async()=>{has({rice:2});commit=async()=>{throw 0};ateAt=-9;const ok=await buyFood('riceball');commit=was;return ok+','+farmOf(me).b.rice})()"), 'false,2'); t('連點兩下只煮一份', await r("(async()=>{has({rice:5});ateAt=-9;const a=await Promise.all([buyFood('riceball'),buyFood('riceball')]);return a+','+farmOf(me).b.rice})()"), 'true,false,3');
  t('帶回民宿也是扣材料', await r("(async()=>{has({yam:3});const m=money,ok=await foodHome('bakedyam');return ok+','+farmOf(me).b.yam+','+(money===m)+','+Object.values(W.made).some(o=>o.t==='bakedyam')})()"), 'true,0,true,true'); t('送人也是扣材料', await r("(async()=>{has({greens:3});W.names['@小明']='小明';const ok=await sendGift('stirgreens','@小明');return ok+','+farmOf(me).b.greens})()"), 'true,0');
  /* 澆水最多三次，換了作物就重算 */
  r("has({});patch('/farms/'+me+'/r0',{c:'rice',at:1000*Math.floor(srv()/1000)});patch('/water/'+me,{r0:{'@a':rowOf(me,0).at,'@b':rowOf(me,0).at,'@c':rowOf(me,0).at,'@d':rowOf(me,0).at,'@e':5,mama:rowOf(me,0).at}})"); t('最多快三成', r('Math.round(rowTime(me,0)/6e4)'), 168); t('滿三次不用再澆', r('canWet(me,0)'), false); r("patch('/farms/'+me+'/r0',{c:'rice',at:srv()+1})"); t('換了作物就重算', r('rowWet(me,0).length'), 0); t('只差一點點的時鐘也不會變成已經熟', r('rowStage(me,0)'), 0);
  for (const junk of ['5', '"x"', '{"p":99,"q":-4}', '{"p":0,"q":8,"b":"x","r0":{"c":"constructor","at":1},"s":{"a":1},"h":77,"x":"5"}', '{"p":"0","q":"8","b":{"rice":-5,"greens":1e9},"r0":{"c":"rice"}}']) t('壞掉的資料 ' + junk, r(`patch('/farms/'+me,${junk});patch('/water',{[me]:7});patch('/guest',{[me]:{x:1,'@a':5,'@b':{s:99,at:1},'@c':{s:0,t:{},at:1}}});for(const i of [0,1]){go(5,50);render(1)}fieldPage(0);$('item').close();coopPage();$('item').close();Number.isFinite(farmOf(me).q)&&Object.values(farmOf(me).b).every(v=>v>=0&&v<=99)`));
  r("patch('/plots',{f0:'constructor',f1:'__proto__',f2:5,zz:'@a'})"); t('田主亂寫', r('fieldWho(0)+fieldWho(1)+fieldWho(2)'), '');
  /* 換角色還是同一塊田 */
  { const { r } = start('mama', '@阿明', { fresh: false }); const a = r('fieldOf(me)'); r("S.r='gage';step(1)"); t('換角色田不變', r('fieldOf(me)'), a); t('稻草人跟著角色', r('roleOf(me)'), 'gage'); }
  /* 做事的時候不搶別的操作 */
  for (const [why, on] of [['打開視窗', "show('news')"], ['倒下', 'S.z=true'], ['搬家具', 'C={f:F.tv,x:19,y:3,why:""}']]) { const { r } = start(); r(`toCoop();globalThis.did=0;farmWork('x',2,()=>did=1);${on};step(90,false)`); t('做到一半' + why + '就停', r('farmJob+","+did'), 'null,0'); }
}

/* ── 澆水、留言、稻草人、訂單、回來的摘要 ── */
async function visits() {
  const { g, r } = start('lulu', '@阿明', { fresh: false }); r("W.names={'@阿明':'阿明','@小美':'小美'};W.plots.f5='@小美';W.farms['@小美']={p:5,q:8,x:12,h:1,s:'<b>歡迎</b>',b:{},r0:{c:'rice',at:srv()-6e4}};W.people['@小美']={r:'ange',x:9,y:9,on:false,at:srv()-9e4};P['@小美']={r:'ange',x:9,y:9,dir:0,walk:0,on:false,at:0};crowd('@小美')");
  r("toField('@小美',0)"); t('別人的田', r('sign()'), '幫忙澆水'); r('interact()'); await rest(); t('拿到一點', r("farmOf(me).x+','+rowWet('@小美',0).join()"), '1,@阿明'); const w = g.writes.filter(([p]) => p.includes('water/')).pop(); t('寫的是種下的時間', w[1], r("W.farms['@小美'].r0.at")); t('同一壟只能澆一次', r("step(1),sign()").startsWith('還要')); t('空的壟看得到田主', r("toField('@小美',1),sign()"), '看看田');
  r("toField('@小美',0);P['@小美'].x=S.x;P['@小美'].y=S.y;delete W.water['@小美'];step(1)"); t('旁邊站著人也澆得到水', r('sign()'), '幫忙澆水'); r("W.water['@小美']={r0:{'@阿明':W.farms['@小美'].r0.at}};toField('@小美',0)"); t('沒事可做就讓給人', r('sign()'), '聊聊'); r("P['@小美'].x=9;toField('@小美',1)");
  r('interact()'); t('稻草人的話只當成字', r("txt($('itemMore')).includes('<b>歡迎</b>')&&$('itemMore').innerHTML!=='x'")); r("tap('留言')"); t('字數放寬到 20', r("$('nameWord').maxLength"), 20); r("$('nameWord').value='一二三四五六七八九十一二三四五六七八九十多的'"); r("btns($('nameActs')).find(b=>txt(b)==='蓋「好香」').onclick()"); await rest(); t('留言', r("JSON.stringify(guestsOf('@小美').map(o=>[o.k,o.t,o.s]))"), '[["@阿明","一二三四五六七八九十一二三四五六七八九十",2]]'); await r("guestWrite('@小美','',0)"); t('再留一則是換掉，只蓋章也行', r("guestsOf('@小美').length+','+guestsOf('@小美')[0].t+guestsOf('@小美')[0].s"), '1,0'); t('只蓋章不寫空的字', !('t' in g.writes.filter(([p]) => p.includes('guest/')).pop()[1])); t('不能留給自己', await r("guestWrite(me,'x',0)"), false); t('別人的留言沒有刪掉', r("fieldPage(5),btns($('itemMore')).length"), 0); r("$('item').close();nameAsk({title:'x',text:'x',label:'x',value:'',acts:[['好',()=>{},'go']]})"); t('門牌還是 10 個字', r("$('nameWord').maxLength"), 10); r("$('nameBox').close()");
  /* 稻草人 */
  await r("scareSay('來我的田玩')"); t('稻草人說話', r("farmPlates().find(q=>q.id==='scare'+fieldOf(me)).s"), '來我的田玩'); t('點數不夠不能戴', await r('scareHat(1)'), false); r('W.farms[me].x=30'); t('三十點可以戴紅頭巾', await r('scareHat(2)') && r('farmOf(me).h'), 2); t('選單裡有花環和斗笠，沒有皇冠', r("btns($('itemActs')).map(txt).join()"), '稻草人說的話,稻草人戴斗笠,稻草人戴花環'); r("$('item').close()"); await r("scareSay('')"); t('可以不說話', r("farmOf(me).s"), '');
  /* 訂單 */
  const need = JSON.parse(r('JSON.stringify(orderOf(me))')); t('每天的訂單固定', r('JSON.stringify(orderOf(me))===JSON.stringify(orderOf(me))')); t('不同天會換', r('new Set(Array.from({length:30},(_,d)=>JSON.stringify(orderOf(me,d)))).size>2')); t('帳號是程式的名字也算得出來', r("Object.keys(orderOf('@constructor')).length"), 1); r(`has(${JSON.stringify(need)});toCoop();interact();tap('訂單')`); await rest(); t('交訂單拿五點', r('farmOf(me).x+JSON.stringify(Object.values(farmOf(me).b))'), '35[0,0,0,0]'); t('一天一次', await r(`(has(${JSON.stringify(need)}),orderGive())`), false); t('按鈕說交過了', r("coopPage(),btns($('itemActs'))[0].disabled&&txt(btns($('itemActs'))[0])"), '今天的訂單交過了'); r("$('item').close()"); r('pass(864e5)'); t('隔天又有', await r(`(has(Object.fromEntries(Object.entries(orderOf(me)))),orderGive())`)); r("$('item').close()");
  /* 回來的摘要：一次說完，說過就不再說 */
  r("W.farms[me].r0={c:'rice',at:7e12>srv()?srv():0};patch('/water/'+me,{r0:{'@小美':rowOf(me,0).at}});patch('/guest/'+me,{'@小美':{t:'嗨',s:0,at:srv()}});$('toast').className='';$('toast').textContent='';farmSince=clock-9;farmLook=0;go(20,35)"); t('誰來過', r("$('toast').textContent"), '小美幫你的田澆了水，小美在你的田邊留言'); r("$('toast').className='';$('toast').textContent='';step(90,false)"); t('說過就不再說', r("$('toast').textContent"), '');
  r("fieldPage(fieldOf(me))"); t('田主可以刪', r("btns($('itemMore')).length"), 1); r("btns($('itemMore'))[0].onclick()"); await rest(); t('刪掉了', r('guestsOf(me).length'), 0); t('視窗也更新', r("$('item').open&&btns($('itemMore')).length"), 0); r("$('item').close()");
  /* 太久沒來 */
  r("has({rice:7});patch('/plots/f'+fieldOf(me),'@小明');patch('/farms/@小明',{p:farmOf(me).p,q:1});farmSince=clock-9;farmLook=0;step(1,false)"); await rest(); t('換一塊新的，米還在', r("fieldOf(me)>=0&&fieldWho(fieldOf(me))===me&&farmOf(me).b.rice===7&&farmOf(me).q===8"));
}

/* ── 真的伺服器：兩支手機、現在的規則 ── */
async function live() {
  const PORT = 20000 + (process.pid + 23333) % 40000, DB = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mama-lodge-')), 'world.json'), URL_ = 'http://127.0.0.1:' + PORT, wait = ms => new Promise(ok => setTimeout(ok, ms));
  const server = spawn(process.execPath, [path.join(__dirname, '../tools/serve.js')], { env: { ...process.env, PORT, LODGE_DB: DB }, stdio: ['ignore', 'pipe', 'inherit'] }), phones = [];
  const open = async (name, role) => { const g = load({ live: URL_ }), r = c => g.run(c); phones.push(g); r(MORE.replace('step(1,false)', 'update(1/30)')); const until = async (c, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(15)) if (r(c)) return true; return false; };
    const send = async () => { r("globalThis.did=false;Promise.resolve($('form').onsubmit({preventDefault(){}})).then(()=>did=true)"); await until("did||doorStep==='role'&&!doorBusy||playing"); }, run = async c => { r(`globalThis.did=undefined;Promise.resolve(${c}).then(v=>did=v,e=>did=String(e))`); await until('did!==undefined'); return r('did'); };
    await until("$('wait').hidden||playing"); r(`$('code').value='2027';$('account').value='${name}';$('pin').value='secret1'`); await send(); r("$('pinAgain').value='secret1'"); await send(); r(`choose('${role}');$('form').onsubmit({preventDefault(){}})`); t(name + '進來', await until('playing')); return { r, run, until }; };
  try { await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', () => no(new Error('伺服器沒有開起來'))); });
    const a = await open('甲甲', 'lulu'), b = await open('乙乙', 'afu'); await a.until("W.names['@乙乙']");
    const got = (await Promise.all([a.run('fieldClaim()'), b.run('fieldClaim()')])).sort().join(); t('同時搶田，一人一塊', got, '0,1'); t('兩邊看到的一樣', await a.until("fieldOf('@乙乙')>=0&&fieldOf('@甲甲')>=0") && await b.until("fieldOf('@乙乙')>=0&&fieldOf('@甲甲')>=0"));
    t('拔草', await a.run("farmSave({[mine4('q')]:2})")); t('播種', await a.run("sow(0,'firstrice')")); t('別人看得到', await b.until("!!rowOf('@甲甲',0)")); t('時間一樣', a.r('rowOf(me,0).at'), b.r("rowOf('@甲甲',0).at")); t('幫忙澆水', await b.run("wet('@甲甲',0)")); t('兩邊都變快', await a.until('rowWet(me,0).length===1') && a.r('rowTime(me,0)'), b.r("rowTime('@甲甲',0)")); t('拿到點數', b.r('farmOf(me).x'), 1); t('留言', await b.run("guestWrite('@甲甲','你好',1)")); t('田主看得到', await a.until("guestsOf(me).length===1")); t('田主刪掉', await a.run("farmSave({'guest/@甲甲/@乙乙':null})")); t('對方也看到刪掉', await b.until("!guestsOf('@甲甲').length"));
    t('收成', await a.run("(skew+=3*6e4,reap(0))")); t('兩邊都清空', await b.until("!rowOf('@甲甲',0)&&farmOf('@甲甲').b.rice===4")); t('澆水紀錄也清掉', await b.until("!obj(W.water['@甲甲']).r0")); t('交米', await a.run("farmSave({...spend({rice:2}),[mine4('q')]:7})")); t('煮飯糰', await a.run("(go(21,24),ateAt=-9,buyFood('riceball'))")); t('米用完', a.r("farmOf(me).b.rice+','+farmOf(me).q"), '0,8'); t('稻草人說話', await a.run("scareSay('你好')")); t('別人看得到稻草人的話', await b.until("farmOf('@甲甲').s==='你好'")); t('交訂單', await a.run("(async()=>{const n=orderOf(me),c=Object.keys(n)[0];await farmSave({[mine4('b',c)]:n[c]});return orderGive()})()"));
  } finally { phones.forEach(g => g.close()); server.kill(); }
}

(async () => { for (const [name, f] of [['小貨車', truck], ['田', ground], ['任務', quests], ['出錯的時候', odd], ['互相拜訪', visits], ['真的伺服器', live]]) try { await f(); } catch (e) { bad++; console.log('✗ ' + name, e.stack.split('\n').slice(0, 6).join('\n')); } console.log(`農村 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0; })();
