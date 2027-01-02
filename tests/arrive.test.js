/* 新玩家認識日月潭：登入畫面的湖、第一次進門的鏡頭和對話、等米長大時去坐船。用法看 tests/game.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const MORE = "globalThis.go=(x,y)=>{S.b=null;S.x=x*T;S.y=y*T;S.tx=S.ty=undefined;cam.x=S.x;cam.y=S.y;hurtAt=-99;step(1,false)};globalThis.goalBox=()=>$('tourText').textContent+'／'+$('tourHow').textContent;globalThis.sail=(d,i=0)=>{[BOATS[0].x,BOATS[0].y]=DOCKS[d].berth[i];step(2)}";
const start = (role = 'lulu', who = '@阿明', more = '') => { const g = load(), r = c => g.run(c); r(`farmer=true;${more};join('${role}','${who}')`); r(MORE); r('step(2)'); return { g, r, press: (k, e = {}) => { const q = { code: 'KeyD', key: '', stop: 0, preventDefault() {}, stopPropagation() { this.stop++; }, ...e }; for (const f of g.events[k]) { f(q); if (q.stop) break; } return q.stop; } }; };
const rest = async () => { for (let i = 0; i < 20; i++) await null; };

(async () => {
  /* ── 登入畫面 ── */
  { const g = load(), r = c => g.run(c); r("$('join').hidden=false;$('doorLake').clientWidth=375;$('doorLake').clientHeight=300;globalThis.was=[VW,VH,VX,VY].join();for(let i=0;i<300;i++)doorLake(1/30)");
    t('登入畫面畫得出湖', r("$('doorLake').width"), r('Math.ceil(375/scale)')); t('畫完把畫面大小還回去', r('[VW,VH,VX,VY].join()===was')); t('船真的在湖上', r('boatFits(BOATS[0].x,BOATS[0].y)')); t('有浪', r('BOATS[0].trail.length>3'));
    r("join('lulu','@阿明');step(3)"); t('進遊戲之後船回到碼頭', r('BOATS.every(boatDocked)')); t('整趟都不會開上岸', r('(()=>{const b={h:0,trail:[],drop:0};for(let i=0;i<DOOR_TURN*5;i++){doorBoat(b,i/5,.2);if(!boatFits(b.x,b.y))return i}return true})()')); }

  /* ── 鏡頭 ── */
  for (const [role, who] of [['mama', '@馬馬'], ['lulu', '@阿明']]) { const { g, r, press } = start(role, who), m = s => who + '：' + s, at = r('[S.x,S.y].join()');
    r('globalThis.ended=0;lakeArrive(()=>ended++);step(3)'); t(m('先看到湖'), r('lakeWet(cam.x/T|0,cam.y/T+3|0)||placeAt(cam.x,cam.y)==="lalu"')); t(m('寫著日月潭'), r("$('sightName').textContent+$('sight').hidden"), '日月潭false'); t(m('按鈕和小地圖先收起來'), r("['hud','leftSide','mini','act','stick','xpBar'].every(id=>$(id).hidden)"));
    r("keys.add('r');step(20)"); t(m('看的時候不會走路'), r('[S.x,S.y].join()'), at); r('keys.clear()');
    r('globalThis.most=0;for(let i=0;i<200&&arrive;i++){const x=cam.x,y=cam.y;step(1);if(arrive)most=Math.max(most,Math.hypot(cam.x-x,cam.y-y))}'); t(m('自己會結束'), r('String(arrive)+ended'), 'null1'); t(m('鏡頭滑順，沒有跳'), r('most<22')); t(m('回到自己身上'), r('Math.hypot(cam.x-S.x,cam.y-S.y)<2')); t(m('按鈕回來了'), r("$('hud').hidden||$('mini').hidden"), false);
    r('ended=0;lakeArrive(()=>ended++);step(5)'); t(m('按住不放不算'), press('keydown', { repeat: true }) + r('String(!!arrive)+keys.size'), '1true0'); t(m('按一下跳過，那一下不會走路'), press('keydown') + r('String(arrive)+ended+keys.size'), '1null10'); r('step(40)'); t(m('跳過後湖的名字收起來'), r("$('sight').hidden")); t(m('之後照常操作'), press('keydown') + r('String(keys.size)'), '01'); press('keyup');
    t(m('沒有多傳東西'), g.writes.every(([p]) => /^world\/people\//.test(p)));
    /* 對話 */
    r('arriveTalk()'); t(m('先叫名字'), r("npcTalk.all[0].text.startsWith(nick(me)+'，')&&npcHeard().includes('日月潭')")); t(m('自己選為什麼來'), r('npcOpts().split(",").length'), 3);
    for (const i of [0, 1, 2]) { r(`$('npcTalk').close();npcTalk=null;arriveTalk();npcChoose(ARRIVE_TALK.why[${i}][0])`); t(m('選了有回應，再帶去農會 ' + i), r(`npcHeard()===ARRIVE_TALK.why[${i}][1]+ARRIVE_TALK.go`)); } r('npcOpts()'); t(m('說完就關掉'), r("$('npcTalk').open"), false); t(m('目標是農會'), r('tourGoal().id'), 'farm0');
    r("arriveTalk();$('npcTalk').close();step(2)"); t(m('可以直接關掉'), r('String(npcTalk)'), 'null'); }
  { const { r } = start('lulu', '@阿明', "for(let i=0;i<20;i++){W.plots['f'+i]='@甲'+i;W.farms['@甲'+i]={p:i,q:1};W.people['@甲'+i]={r:'afu',x:9,y:9,on:false,at:srv()-864e5}}"); r('arriveTalk();npcChoose(ARRIVE_TALK.why[0][0])'); t('田滿了就不說有田', r('npcHeard().endsWith(ARRIVE_TALK.full)')); }
  { const g = load(), r = c => g.run(c); t('每句最多 40 字，不推測性別', r("(a=>a.every(s=>npcCut(s).every(x=>x.length<=40)&&!/(?<!其)他|她/.test(s)))([ARRIVE_TALK.hello('@一二三四五六七八九十'),ARRIVE_TALK.who,ARRIVE_TALK.ask,ARRIVE_TALK.go,ARRIVE_TALK.full,TRIP_SAY,ITA_SAY,...ARRIVE_TALK.why.flat()])")); }

  /* ── 等米長大時去坐船 ── */
  for (const [role, who] of [['mama', '@馬馬'], ['lulu', '@阿明']]) { const { g, r } = start(role, who), m = s => who + '：' + s, id = () => r('tourGoal().id');
    const rice = (left = 150) => r(`W.plots.f0=me;W.farms[me]={p:0,q:4,r0:{c:'firstrice',at:srv()-(180-${left})*1e3}};step(1)`);
    r("W.plots.f0=me;W.farms[me]={p:0,q:3,r0:{c:'firstrice',at:srv()}};go(DEMO.x+1,DEMO.y+2.5)"); t(m('還沒澆水'), id(), 'farm3'); r('interact()'); await rest(); t(m('澆完水，農會的人叫我去坐船'), r('farmOf(me).q+String($("npcTalk").open&&npcHeard()===TRIP_SAY)'), '4true'); r("$('npcTalk').close();tourCheer=null;step(2)");
    t(m('目標換成坐船'), id() + r('goalBox()'), 'trip去對岸吃茶葉蛋／米還要 3 分鐘，先到水社碼頭'); t(m('帶去水社碼頭'), r('floor[at(guideSpot().x/T|0,guideSpot().y/T|0)]+placeAt(guideSpot().x,guideSpot().y)'), '10pier'); t(m('有箭頭'), r("$('tourArrow').hidden"), false); t(m('進度點還是農會的'), r("$('tourPips').children.length"), 9);
    r('go(53,38);step(3)'); t(m('碼頭上叫我上船'), r('goalBox()').includes('走到船邊') && r("$('tourArrow').hidden")); r('boatBoard(0);step(3)'); t(m('在船上也看得到目標'), r("$('tour').hidden"), false); t(m('說往哪裡開'), r('goalBox()').includes('往南開，找玄光寺碼頭')); t(m('箭頭先往東南'), r('tripTurn(TEMPLE)>0&&tripTurn(TEMPLE)<90'));
    for (const [to, secs] of [[1, 15], [0, 15]]) t(m('照箭頭開，十幾秒就到 ' + to), r(`(()=>{let n=0;for(;n<900;n++){const d=tripTurn(${to});if(d===null)break;joy.x=Math.cos(d*Math.PI/180);joy.y=Math.sin(d*Math.PI/180);step(1,false)}joy.x=joy.y=0;return n/30<${secs}||n/30})()`));
    r("BOATS[0].crew.unshift('@別人')"); t(m('當乘客時的說法'), r('tourGoal().how()').includes('請船長')); r('step(1);sail(1)'); t(m('到了就叫我下船'), r('goalBox()').includes('上岸')); r("boatUse();$('sight').hidden=true;step(3)"); t(m('上岸後找攤子'), r('placeOf(me)+goalBox()').includes('找冒著煙的攤子') && !r("$('tourArrow').hidden")); r('{const s=STALLS.find(s=>s.id==="eggs");go(s.at[0],s.at[1]+.3);S.dir=3;step(2)}'); t(m('攤子前叫我買'), r('goalBox()').endsWith('按空白鍵'));
    const coins = r('money'); t(m('買一顆'), await r("buyFood('egg')")); t(m('付五枚'), coins - r('money'), r('EGG_P')); t(m('有慶祝'), r("!!tourCheer&&tourCheer.t===TRIP_EAT")); r('step(20)'); t(m('慶祝時阿嬤先不說話'), r("$('npcTalk').open"), false); r('tourCheer=null;stopTalk(me);step(1)'); t(m('阿嬤叫我去伊達邵'), r("$('npcTalk').open&&npcHeard()===ITA_SAY&&npcTalk.all[0].name"), '茶葉蛋阿嬤'); r("$('npcTalk').close();step(2)"); t(m('只說一次'), r("$('npcTalk').open"), false); t(m('目標換成伊達邵'), id() + r('goalBox()'), 'ita逛逛伊達邵碼頭／走回碼頭坐船');
    r('go(63,64.5);interact();step(2)'); t(m('船上說往東開'), r("!!S.b&&tourGoal().how()").includes('開，找伊達邵碼頭')); t(m('照箭頭開，二十秒內到伊達邵'), r('(()=>{let n=0;for(;n<900;n++){const d=tripTurn(ITA);if(d===null)break;joy.x=Math.cos(d*Math.PI/180);joy.y=Math.sin(d*Math.PI/180);step(1,false)}joy.x=joy.y=0;return n/30<20||n/30})()'));
    r('sail(2);boatUse();step(2)'); t(m('上岸後往街上走'), r('placeOf(me)') + id() + r('goalBox()').includes('掛燈籠的街上') + r("$('tourArrow').hidden"), 'itaitatruefalse'); r("{const[x,y]=STALLS.find(s=>s.id==='mushroom').at;go(x,y);step(2)}"); t(m('走到街上有慶祝'), r('tourCheer&&tourCheer.t+tourCheer.end'), '逛逛伊達邵碼頭');
    r('tourCheer=null;step(1)'); t(m('接著回去'), id() + r('tourGoal().t'), 'trip坐船回水社碼頭'); r('pass(200e3);step(1)'); t(m('米熟了會說'), r('tourGoal().t'), '米熟了，坐船回去收');
    r('go(99,56);interact();step(2)'); t(m('搭船回去'), r("!!S.b&&tourGoal().how()").includes('開，找水社碼頭')); r('sail(0);boatUse();step(2)'); t(m('回到民宿就換成收成'), id(), 'farm4'); t(m('坐船也算做過了'), r('tourMine().did.boat'), 1); t(m('沒有新的雲端欄位'), g.writes.every(([p]) => /^(world\/)?(people|wallet|farms|plots|water)/.test(p)));
    r("store.set({tasted:{}})"); rice(150); t(m('又餓了'), id(), 'trip'); rice(20); t(m('米快熟了就不叫人出門'), id(), 'farm4'); rice(150); r('globalThis.cash=money;money=4'); t(m('買不起就不叫人去'), id(), 'farm4'); r('money=cash;W.farms[me].b={rice:4}'); t(m('收成了就去交'), id(), 'farm4'); rice(150); r("store.set({tasted:{[me]:{egg:1}}})"); t(m('兩個地方都去過就不再叫人去'), id(), 'farm4'); r('delete tourMine().did.ita;go(20,31)'); t(m('只吃過蛋就回來的，米還要很久時再提伊達邵'), id() + r('goalBox(step(1))').includes('先到水社碼頭'), 'itatrue'); rice(20); t(m('米快熟了先收成'), id(), 'farm4'); r('tourMine().did.ita=1');
    r("store.set({tasted:{}})"); rice(0); r('go(70.5,37.5)'); t(m('熟了但人在拉魯島，還是可以去吃'), id() + r('tourGoal().how()'), 'trip走回碼頭坐船'); r("$('tourOff').onclick();step(1)"); t(m('按得掉'), r("$('tour').hidden&&guideSpot()===null")); }

  /* ── 地名 ── */
  { const { r } = start(); r("skyFix('clear');go(20,31);step(30);go(53,38);step(20)"); t('第一次到碼頭寫日月潭', r("$('sightName').textContent"), '日月潭・水社碼頭'); r('go(20,31);step(30*25);go(53,38);step(20)'); t('之後只寫碼頭', r("$('sightName').textContent"), '水社碼頭'); r('go(43,40);step(20)'); t('湖畔步道也是', r("$('sightName').textContent"), '日月潭・湖畔步道'); }
  console.log(`認識日月潭 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
})();
