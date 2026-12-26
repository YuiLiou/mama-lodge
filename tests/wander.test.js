/* 閒晃：怎麼開始、馬上停、走路不出錯、不打擾人、流量，還有好幾支手機看到的是不是同一段。
   用法和 play.test.js 一樣，看 tests/game.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const { WHO, net } = require('./net'), Net = net(t);
/* go(格子)：站到某一格；folk：放一個站著的人；wall：在這些格子放隔間牆；note 記下每一次聊天 */
const MORE = `for(const k of KEYS)IMG[k]=FACE[k]=new Image;performance.now=Date.now;
  globalThis.go=(x,y)=>{S.x=x*T+8;S.y=y*T+11};globalThis.said=()=>$('toast').textContent;globalThis.tile=()=>[S.x/T|0,S.y/T|0].join();
  globalThis.folk=(k,x,y,o={})=>{P[k]={r:'afu',x:x*T+8,y:y*T+11,tx:x*T+8,ty:y*T+11,dir:0,walk:0,on:true,at:9e15,v:20,...o}};
  globalThis.wall=(a,t='wall')=>{a.forEach(([x,y])=>{W.made['mw'+x+'x'+y]={t,c:0,k:WHO.afu,x,y,px:x,py:y,by:WHO.afu,at:1}});layout()};
  globalThis.chats=[];{const a=greet,b=talkTo,c=counterChat;greet=k=>{chats.push(['人',k,clock]);a(k)};talkTo=f=>{chats.push(['物',f.id,clock]);b(f)};counterChat=(...a)=>{chats.push(['櫃檯','',clock]);c(...a)}}`;
const start = (o = {}, role = 'lulu', who = '@阿明') => { const g = load(o), r = c => g.run(c); r(`${MORE}join('${role}','${who}');go(22,21);step(2,false)`);
  const fire = (type, e = {}) => { const ev = { target: { tagName: 'BODY' }, preventDefault() {}, key: '', ...e }; for (const f of g.events[type] || []) f(ev); return ev; };
  /* 點某個元素：先經過整頁的，再到元素自己，和瀏覽器一樣 */
  const tap = (id, type = 'pointerdown', e = {}) => { const el = r(`$('${id}')`), ev = fire(type, { target: el, pointerType: 'touch', pointerId: 1, clientX: 100, clientY: 500, detail: 1, ...e }); for (const f of el.on[type] || []) f(ev); if (type === 'click' && el.onclick) el.onclick(ev); };
  const run = async (sec, each) => { for (let i = 0; i < sec * 3; i++) { r(`for(let i=0;i<10;i++){step(1,false);${each || ''}}`); for (let j = 0; j < 4; j++) await null; } };
  return { g, r, fire, tap, run, key: (code, e) => fire('keydown', { code, ...e }), on: () => r('!!wanderNow'), begin: () => { r("wanderNow=null;wanderEnd=-9;go(22,21);wanderStart();step(40,false)"); return r('!!wanderNow'); } }; };

/* ── 怎麼開始 ── */
function begin() {
  { const { r, key, tap, on } = start(), btn = () => !r("$('wanderBtn').hidden"); r('step(1,false)'); t('一進民宿就有按鈕，不用等', btn()); r('joy.x=1;step(5,false)'); t('走路時按鈕也在', btn()); r('joy.x=0'); r('step(30*60,false)'); t('不會自己開始', on(), false);
    tap('wanderBtn'); r('step(2,false)'); t('按下去的那一瞬間按鈕不會跑掉', btn()); tap('wanderBtn', 'click'); t('按了就開始', on()); r('step(2,false)'); t('換成橫條', r("$('wanderBtn').hidden&&!$('wanderBar').hidden")); t('不會被同一下停掉', on());
    key('KeyL'); t('再按 L 就停', on(), false); r('step(2,false)'); t('橫條收起來，按鈕不會馬上回來，連點才不會又開始', r("$('wanderBar').hidden&&$('wanderBtn').hidden")); r('step(30,false)'); t('一秒後按鈕回來', btn()); key('KeyL'); t('按 L 開始', on()); r('step(2,false)'); key('KeyL', { repeat: true }); t('L 按著不放不會停', on());
    t('H 說明有 L', r("GUIDE.some(([k,t])=>k[0]==='L'&&t.includes('閒晃'))")); }
  { const { r, on } = start(); r("showHome();$('homeActs').children[2].onclick()"); t('回首頁選單也能開始', on() && !r("$('goHome').open")); }
  /* 不在民宿裡：說一聲，不會瞬間移動 */
  for (const [name, x, y] of [['院子', 20, 34], ['大門口外面', 20, 28], ['空地', 10, 55], ['碼頭', 35, 24], ['對岸', 100, 30]]) { const { r, key, on } = start(); r(`go(${x},${y})`); const was = r('tile()'); key('KeyL'); t(name + '不能開始', on(), false); t(name + '有說明', r('said()'), '先回民宿再閒晃'); t(name + '沒有移動', r('tile()'), was); r('step(30*12,false)'); t(name + '沒有按鈕', r("$('wanderBtn').hidden")); }
  { const { r, key, on } = start(); r('S.x=576;S.y=384;hurtAt=-99;boatBoard(0);step(2)'); key('KeyL'); t('船上不能開始', r('!!S.b&&said()') === '先回民宿再閒晃' && !on()); r("$('toast').textContent='';showHome();$('homeActs').children[2].onclick()"); t('船上從選單也不行，一樣有說明', r('!!S.b&&said()') === '先回民宿再閒晃' && !on()); }
  for (const [name, code] of [['倒下', 'S.z=true;deadAt=clock'], ['搬家具', 'lift(F.tv)'], ['蓋房子', "landStart('wall')"], ['開著視窗', "show('news')"], ['斷線', 'online=false']]) { const { r, on } = start(); r(code + ';wanderStart()'); t(name + '時不能開始', on(), false); r(`step(${name === '倒下' ? 120 : 360},false)`); t(name + '時沒有按鈕', r("$('wanderBtn').hidden")); }
}

/* ── 一有操作就停，而且那一下有作用 ── */
async function halt() {
  const h = start(), { r, key, tap, on, begin, fire } = h;
  for (const [name, code, dx, dy] of [['方向鍵', 'ArrowLeft', -1, 0], ['WASD', 'KeyS', 0, 1]]) { t(name + '：先開始', begin()); const [x, y] = JSON.parse(r('JSON.stringify([S.x,S.y])')); key(code); t(name + '就停', on(), false); r('step(4,false)'); const [a, b] = JSON.parse(r('JSON.stringify([S.x,S.y])')); t(name + '馬上照著走', dx ? (a - x) * dx > 6 : (b - y) * dy > 6); for (const f of h.g.events.keyup) f({ code }); }
  begin(); r('touch=true'); tap('view'); t('點畫面就停', on(), false); { const v = r("$('view')"); for (const f of v.on.pointermove) f({ pointerId: 1, clientX: 160, clientY: 500 }); } const x = r('S.x'); r('step(4,false)'); t('搖桿馬上能走', r('S.x') - x > 6); r('stickOff()');
  begin(); r('go(20,4);step(1,false);S.dir=3;step(1,false)'); tap('act'); tap('act', 'click'); t('互動按鈕就停', on(), false); t('互動有作用', r("$('item').open")); r("$('item').close()");
  begin(); key('KeyB'); t('快捷鍵就停', on(), false); t('視窗有打開', r("$('shop').open")); r("$('shop').close()");
  begin(); key('KeyP'); t('音樂鍵也算', on(), false); begin(); tap('homeBtn'); tap('homeBtn', 'click'); t('點首頁就停', on(), false); t('首頁選單有打開', r("$('goHome').open")); r("$('goHome').close()");
  begin(); r('joy.x=1;step(1,false)'); t('推著搖桿就停', on(), false); r('joy.x=0');
  begin(); fire('click'); t('輔助工具的點擊也算', on(), false);
  /* 不是自己操作的 */
  for (const [name, code, undo] of [['跳出視窗', "show('news')", "$('news').close()"], ['受到攻擊', 'hurtAt=clock', ''], ['換角色', "S.r='mama'", "S.r='lulu'"], ['倒下', 'S.z=true;deadAt=clock', 'S.z=false'], ['搬家具', 'lift(F.tv)', 'C=null;ui()'], ['被帶出民宿', 'go(20,33)', '']]) { t(name + '：先開始', begin()); r(code + ';step(1,false)'); t(name + '就停', on(), false); r(undo + ';step(1,false)'); t(name + '之後不會自己又開始', on(), false); }
  begin(); r('online=false;step(1,false)'); t('斷線就停，而且有說', !on() && r('said()').includes('停止閒晃')); r('online=true');
  begin(); r('wanderNow.born=clock-WANDER.long+5;step(2,false)'); t('快一個小時還在閒晃', on()); r('step(160,false)'); t('滿一個小時自己停，而且有說', !on() && r('said()').includes('一個小時')); t('停了之後可以再開始', begin()); r('wanderStop()');
  begin(); r('leave()'); t('在別的地方登入就停', r('wandering(me)'), false);
}

/* ── 連續閒晃 30 分鐘 ── 一局都是物品、一局有十個人站著。每一格都檢查 */
async function long(people, seed) {
  const { g, r, run, on } = start({ seed }), as = people ? '有人的半小時：' : '沒人的半小時：';
  for (let i = 0; i < people; i++) r(`folk('@${String.fromCharCode(97 + i)}',${5 + i * 3 > 27 ? 5 + i * 3 + 3 : 5 + i * 3},${i % 2 ? 8 : 21},${i === 4 ? '{on:false}' : '{}'})`);
  r(`globalThis.err={wall:0,out:0,shop:0,near:0,badAt:0,badMost:0,money:0};globalThis.walks=[];globalThis.doors=new Set('8,14 9,14 20,14 21,14 33,14 34,14 6,16 7,16 20,16 21,16 33,16 34,16 8,11 9,11 20,11 21,11 33,11 34,11 6,19 7,19 20,19 21,19 33,19 34,19 12,8 12,9 14,8 14,9 27,8 27,9 29,8 29,9 27,21 27,22 29,21 29,22 20,26 21,26 21,24 35,22 36,22 16,24 17,24 18,24'.split(' '));globalThis.block0=0;globalThis.doorMost=0;globalThis.rooms=new Set();globalThis.was=[S.x,S.y];money=500;globalThis.item0=JSON.stringify([W.items,W.made]);wanderStart()`); g.writes.length = 0;
  await run(1800, `const go=Math.hypot(S.x-was[0],S.y-was[1])>.05;was=[S.x,S.y];walks.push(go?1:0);if(block(S.x,S.y))err.wall++;if(!wanderIn(S.x/T|0,S.y/T|0))err.out++;if(open()||C||landPlan)err.shop++;if(money!==500)err.money++;
    if(go)err.badAt=block0=clock;else{if(wanderSpot(wanderTile()))err.badAt=clock;err.badMost=Math.max(err.badMost,clock-err.badAt);rooms.add(look[wanderTile()]);if(!doors.has(tile())&&S.y/T>>0!==15)block0=clock;doorMost=Math.max(doorMost,clock-block0);if(clock-wanderNow.born>5)for(const k in P)if(k!==me&&Math.hypot(P[k].x-S.x,P[k].y-S.y)<26)err.near++}`);
  const e = JSON.parse(r('JSON.stringify(err)')), log = JSON.parse(r('JSON.stringify(chats)')), walk = JSON.parse(r('JSON.stringify(walks)'));
  t(as + '還在閒晃', on()); t(as + '沒有卡進牆或家具', e.wall, 0); t(as + '沒有走出民宿', e.out, 0); t(as + '沒有打開任何視窗', e.shop, 0); t(as + '沒有花錢也沒有賺錢', e.money, 0); t(as + '家具都沒動', r('JSON.stringify([W.items,W.made])===item0'));
  t(as + `不會停在門口和走道中間（最久 ${e.badMost.toFixed(1)} 秒）`, e.badMost < 3); t(as + '每個門口、大門前、櫃檯前、走廊中間都沒有久站', r('doorMost') < 3); t(as + '站著時離別人夠遠', e.near, 0); t(as + '走過大部分的房間', r('rooms.size') >= 5);
  let sum = 0, most = 0; walk.forEach((w, i) => { sum += w - (i < 1800 ? 0 : walk[i - 1800]); most = Math.max(most, sum / 30); }); t(as + `每分鐘最多走 12 秒（${most.toFixed(1)}）`, most <= 12.05); t(as + '真的有在走', walk.reduce((a, b) => a + b) / 30 > 90);
  const gap = Math.max(...log.map((q, i) => q[2] - (i ? log[i - 1][2] : 0))); t(as + `不會發呆太久（${gap.toFixed(0)} 秒）`, gap < 120); t(as + '聊了很多次', log.length > 50);
  /* 同一個人、同一件物品都是 3 分鐘 */
  const again = (kind, sec) => log.filter((q, i) => q[0] === kind && log.some((p, j) => j < i && p[0] === kind && p[1] === q[1] && q[2] - p[2] < sec)).length;
  t(as + '同一個人不會太快又找', again('人', 180), 0); t(as + '同一件物品不會太快又聊', again('物', 180), 0); t(as + '會跟物品聊', log.some(q => q[0] === '物')); t(as + '會跟人聊', log.some(q => q[0] === '人'), !!people); if (people) t(as + '睡著的人也會聊到', log.some(q => q[1] === '@e'));
  /* 寫到雲端的只有自己的位置；欄位都是原本就有的 */
  const sent = g.writes.filter(([p]) => p === 'world/people/@阿明'), per = sent.length / 30; t(as + '只寫自己的位置', g.writes.length, sent.length); t(as + '沒有新欄位', [...new Set(sent.flatMap(([, v]) => Object.keys(v)))].filter(k => !'x y d on r s w q e at'.split(' ').includes(k)).join(), ''); t(as + '對話不超過 24 個字', sent.every(([, v]) => !v.e || v.e.length <= 24)); t(as + '別人看得出在閒晃', sent.every(([, v]) => v.x % 1 === .5));
  t(as + `每分鐘傳的次數（${per.toFixed(1)}）`, per <= (people ? 20 : 17) && per >= 6);
}

/* ── 家具擋路 ── */
async function blocked() {
  const walk = "globalThis.bump=0;", watch = 'if(block(S.x,S.y))bump++';
  { const { r, run, on } = start({ seed: 3 }); r(`${walk}go(22,21);wanderStart();wanderGo({kind:'view',i:at(18,10),dir:0});step(20,false)`); t('往客廳走', r('!!wanderNow.path&&wanderNow.path.includes(at(20,15))||wanderNow.path.includes(at(21,15))'));
    r('wall([[21,13],[21,12]])'); r('step(3,false)'); t('一半的門被擋住就走另一半', r('!!wanderNow.path&&!wanderNow.path.some(i=>solid[i])')); await run(6, watch); t('還是走得到', r('tile()'), '18,10'); t('沒有穿過家具', r('bump'), 0); t('繼續閒晃', on()); }
  { const { r, run, on } = start({ seed: 4 }); r(`${walk}go(22,21);wanderStart();wanderGo({kind:'view',i:at(18,10),dir:0});step(20,false);wall([[20,12],[21,12],[13,8],[13,9],[28,8],[28,9]])`); r('step(2,false)'); t('整個客廳圍住就換目標', r('!wanderNow.path||wanderNow.goal.i!==at(18,10)')); await run(240, watch + ';if(look[wanderTile()]===1)bump++'); t('不會硬闖', r('bump'), 0); t('還有別的事做', r('chats.length>5') && on()); }
  { const { r, run, on } = start({ seed: 5 }); r(`${walk}go(20,8);wanderStart();step(40,false)`); r('{const x=S.x/T|0,y=S.y/T|0;wall([[x-1,y],[x+1,y],[x,y-1],[x,y+1],[x-1,y-1],[x+1,y-1],[x-1,y+1],[x+1,y+1]].filter(([a,b])=>!solid[at(a,b)]))}wanderHalt(0)'); const was = r('tile()'); await run(60, watch); t('被整個圍住就待著', r('tile()'), was); t('圍住也不會壞掉', on() && r('bump') === 0); r('W.made={};layout()'); await run(60, watch); t('打開之後又會走', r('tile()') !== was); }
  { const { r, run, on } = start(); r(`${walk}go(22,21);W.made.mc={t:'chair',c:0,k:WHO.afu,x:18,y:9,px:18,py:9,by:WHO.afu,at:1};layout();wanderStart();wanderGo({kind:'thing',f:F.mc,i:at(18,10)});step(20,false);delete W.made.mc;layout();step(2,false)`); t('要找的東西被退掉就換目標', r('!wanderNow.path||wanderNow.goal.f?.id!=="mc"')); await run(30, watch); t('沒有跟空氣說話', r("chats.some(q=>q[1]==='mc')"), false); t('東西不見也繼續', on()); }
  { const { r, run } = start({ seed: 6 }); r(`${walk}go(22,21);wanderStart();step(5,false);wall([[S.x/T|0,S.y/T|0]]);wanderHalt(0)`); await run(20, ''); t('家具剛好放在身上，走得出來', r('block(S.x,S.y)'), false); }
  { const { r, run } = start({ seed: 7 }); r('go(21,24);wanderStart()'); await run(4, ''); t('從大門前開始會先讓開', r('wanderSpot(wanderTile())||!!wanderNow.path')); }
}

/* ── 不打擾 ── */
async function manners() {
  const { r } = start(); r("globalThis.can=(o={},x=18,y=9)=>{folk('@b',x,y,o);wanderSeen['@b']={x:P['@b'].tx,y:P['@b'].ty,t:clock-9};cues=o.cues||[];return wanderTalkable('@b')}");
  t('站著的人可以找', r('can()')); t('在搬東西', r("can({c:'tv'})"), false); t('倒下的人', r('can({z:true})'), false); t('在院子裡', r('can({},20,33)'), false); t('在櫃檯前買東西', r('can({},17,24)'), false); t('在聊天', r("can({cues:[{k:'#tv',o:'@b',t:clock+5,text:'',d:1}]})"), false);
  t('剛走過來的人先不找', r("can();wanderSeen['@b'].t=clock-1;wanderTalkable('@b')"), false); t('睡著的人可以', r('can({on:false})')); t('兩分多鐘前才跟別人聊過', r("wanderMet['@b']=clock-170;can()"), false); t('三分鐘後可以', r("wanderMet['@b']=clock-181;can()"));
  t('一起閒晃的只由一邊開口', r("['@b','@龍'].map(k=>{folk(k,18,9,{roam:true});wanderSeen[k]={x:P[k].tx,y:P[k].ty,t:clock-9};return wanderTalkable(k)}).join()"), r("['@b','@龍'].map(k=>me<k).join()"));
  t('剛聊過的閒晃朋友要隔久一點', r("wanderPair['@龍']=clock-120;wanderMet['@龍']=clock-120;wanderTalkable('@龍')"), false);
  /* 別人的手機：正在開視窗、搬東西、聊天時，閒晃的人來搭話不會插進來；一般玩家搭話照舊 */
  const talk = (x, code = '') => { const h = start({}, 'afu', '@b'); h.r(`folk('@阿明',20,21);W.people['@阿明']={r:'lulu',x:328,y:347,d:0,on:true,s:1,at:srv(),e:''};crowd('@阿明');${code};W.people['@阿明']={...W.people['@阿明'],x:${x},e:'@b.0ab7a'};crowd('@阿明')`); return h.r("cues.some(q=>q.k==='@阿明'||q.o==='@阿明')"); };
  t('閒著就聽得到', talk(328.5)); for (const [name, code] of [['開著視窗', "show('news')"], ['搬東西', 'lift(F.tv)'], ['蓋房子', "landStart('wall')"], ['跟物品聊到一半', 'talkTo(F.tv)']]) { t(name + '時不被閒晃的人打斷', talk(328.5, code), false); t(name + '時一般玩家照舊', talk(328, code)); }
}

/* ── 好幾支手機 ── */
const LINES = "cues.map(q=>[who(q.k),who(q.o),q.text].join('/')).join('|')";
async function together() {
  const at = (w, k, x, y) => w.on(k, `S.x=${x}*T+8;S.y=${y}*T+11`), names = "KEYS.map(k=>WHO[k])";
  /* 一個閒晃、一個站著、一個在旁邊看 */
  { const w = new Net(['lulu', 'afu', 'mama'], { skew: { afu: 5000 } }); at(w, 'lulu', 22, 21); at(w, 'afu', 24, 25); at(w, 'mama', 16, 9); await w.tick(6); w.on('lulu', 'globalThis.rand=Math.random;wanderStart()'); let seen = 0, same = 0; const partners = new Set();
    let last = ''; await w.tick(150, () => { const e = w.on('lulu', 'talked'); if (e !== last) { last = e; w.due = w.now + 800; } if (w.due && w.now >= w.due) { w.due = 0; if (!e.startsWith('@')) return; const a = w.see("cues.filter(q=>q.k===WHO.lulu||q.o===WHO.lulu).map(q=>[q.k,q.o,q.text].join('/')).join('|')"); seen++; if (new Set(a).size === 1 && a[0]) same++; partners.add(e.split('.')[0]); } });
    t('有去找人聊天', seen >= 2); t('三支手機看到同一段', same, seen); t('兩個人都找過', partners.size, 2); t('別人看得到閒晃的記號', w.see('wandering(WHO.lulu)').every(Boolean)); w.on('mama', 'step(1)'); t('名牌上有寫', w.on('mama', 'TAG[WHO.lulu].textContent').includes('閒晃中'));
    t('沒閒晃的人沒有記號', w.see('wandering(WHO.afu)||wandering(WHO.mama)').some(Boolean), false); w.on('lulu', 'wanderStop()'); await w.tick(2); t('停了記號就不見', w.see('wandering(WHO.lulu)').some(Boolean), false); }
  /* 三個人都在閒晃 */
  { const w = new Net(['lulu', 'afu', 'mama']); at(w, 'lulu', 22, 21); at(w, 'afu', 18, 9); at(w, 'mama', 24, 21); await w.tick(1); for (const k of ['lulu', 'afu', 'mama']) w.on(k, "globalThis.pal=[];{const a=greet;greet=k=>{pal.push([k,clock]);a(k)}}globalThis.item=0;{const a=talkTo;talkTo=f=>{item++;a(f)}}wanderStart()"); const from = { ...w.sent }; let stick = 0, most = 0;
    await w.tick(300, () => { const d = w.on('lulu', "Math.min(...['afu','mama'].map(k=>Math.hypot(P[WHO[k]].x-S.x,P[WHO[k]].y-S.y)))"); stick = d < 50 ? stick + 1 / 30 : 0; most = Math.max(most, stick); });
    t('三個都還在閒晃', w.see('!!wanderNow').every(Boolean)); const pal = ['lulu', 'afu', 'mama'].map(k => JSON.parse(w.on(k, 'JSON.stringify(pal)')).map(([o, c]) => [k, o, c])); t('互相聊過', pal.flat().length >= 2); let soon = 0; const all = pal.flat(); for (const a of all) for (const b of all) if (a !== b && a[2] >= b[2] && a[2] - b[2] < 179 && [a[0] === b[0] && a[1] === b[1]].some(Boolean)) soon++; t('同一對不會一直聊', soon, 0); t(`不會黏在一起（最久 ${most.toFixed(0)} 秒）`, most < 60); t('也會去找物品', w.see('item').every(v => v > 5));
    for (const k in from) { const per = (w.sent[k] - from[k]) / 5; t(`${k} 每分鐘傳 ${per.toFixed(1)} 次`, per <= 36); } } /* 三個人在線時走路每 0.3 秒傳一次，所以比較多 */
}
(async () => { for (const [name, f] of [['開始', begin], ['停止', halt], ['只有物品', () => long(0, 1)], ['有人', () => long(10, 2)], ['擋路', blocked], ['不打擾', manners], ['一起', together]]) try { await f(); } catch (e) { bad++; console.log('✗ ' + name, e.stack.split('\n').slice(0, 5).join('\n')); } console.log(`閒晃 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0; })();
