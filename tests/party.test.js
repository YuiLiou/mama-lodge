/* 線上派對：代號、開始、加菜、過去參加、吃東西、結束，還有好幾支手機看到的是不是同一場。
   雲端是假的，但寫入照規則檢查、一次成功或一次失敗，每支手機的時鐘可以不一樣。用法看 tests/game.js 和 tests/net.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const { WHO, net } = require('./net'), Net = net(t), J = JSON.stringify;
const MORE = `for(const k of KEYS)IMG[k]=FACE[k]=new Image;globalThis.go=(x,y)=>{S.b=null;S.x=x*T+8;S.y=y*T+11;S.tx=S.ty=undefined;cam.x=S.x;cam.y=S.y;hurtAt=-99;step(1,false)};globalThis.hall=()=>go(18,9);
  globalThis.btns=e=>e.children.flatMap(c=>c&&c.tagName==='BUTTON'?[c]:c&&c.children?btns(c):[]);globalThis.txt=b=>(b.textContent||'')+b.children.map(c=>typeof c==='string'?c:c&&c.textContent||'').join('');
  globalThis.btn=(id,s)=>btns($(id)).find(b=>txt(b).includes(s));globalThis.menu=id=>{const f=FURN.find(f=>f.id===id);return ITEM.map(q=>q.label(f)).filter(Boolean).join()};globalThis.pick=(id,s)=>{const f=FURN.find(f=>f.id===id);ITEM.find(q=>q.label(f)===s).run(f)};
  globalThis.cards=[];{const a=placeCard;placeCard=(...q)=>{cards.push(q[0]+'|'+q[1]+'|'+q[3]);return a(...q)}}globalThis.spoke=[];{const a=say;say=(k,s,...q)=>{spoke.push([k,s,clock]);return a(k,s,...q)}}
  globalThis.dishes=()=>FURN.filter(f=>f.dish).map(f=>f.id).sort().join();globalThis.serve=()=>partyServe(partyFood().map(f=>f.id));globalThis.now=()=>{const p=partyNow();return p?JSON.stringify([p.k,p.at,p.end,p.food.map(q=>q.t+q.k)]):'沒有'};`;

/* 有頻道和家具的假雲端。fail：接下來幾次寫入失敗；lose：接下來幾次有寫進去，但手機沒收到回應 */
class Cloud extends Net {
  constructor(ks, o) { super(ks, o); this.world = { chat: {}, made: {} }; this.asked = []; this.fail = this.lose = 0; for (const k of ks) this.wire(k); }
  wire(k) { this.on(k, `${MORE}globalThis.out=[];patchAt=(p,m)=>new Promise((ok,no)=>{out.push({m:JSON.stringify(m),ok,no})});clockAt||0`); }
  /* 晚進來的人：先收到整包，再開始玩 */
  add(k) { const g = super.add(k); this.wire(k); this.whole(k); return g; }
  whole(k) { this.on(k, `patch('/chat',${J(this.world.chat)});patch('/made',${J(this.world.made)})`); }
  back(k) { super.back(k); this.whole(k); }
  food(k, ids, x = 18) { ids.split(' ').forEach((q, i) => { const id = 'mfood' + k + i + q, v = { t: q, c: 0, k: WHO[k], x: x + i, y: 25, px: x + i, py: 25, by: WHO[k], at: 1 }; this.world.made[id] = v; this.tell(['made', id], v); }); }
  tell([a, id], v) { for (const j in this.phones) if (!this.phones[j].cut && !this.phones[j].gone) this.on(j, `patch('/${a}/${id}',${J(v)})`); }
  async tick(sec, watch) { for (let i = 0, m = Math.round(sec * 30); i < m; i++) { await super.tick(1 / 30, watch);
    for (const k in this.phones) { const out = this.on(k, 'out'); while (out.length) this.asked.push({ due: this.now + this.lag, k, ...out.shift() }); }
    while (this.asked.length && this.asked[0].due <= this.now) { const q = this.asked.shift(), map = JSON.parse(q.m), who = WHO[q.k];
      const fine = Object.entries(map).every(([p, v]) => { const [a, id] = p.split('/'), old = (this.world[a] || {})[id]; return a !== 'made' || v || !old || old.k === who; });
      if (this.phones[q.k].cut || this.fail > 0 || !fine) { this.fail--; q.no(new Error('寫不進去')); } else { this.lastWrite = map;
        for (const p in map) { const a = p.split('/'), v = map[p] && a[0] === 'chat' ? { ...map[p], at: Math.round(this.base + this.now) } : map[p]; if (!this.world[a[0]]) continue; if (v) this.world[a[0]][a[1]] = v; else delete this.world[a[0]][a[1]]; this.tell(a, v); }
        if (this.lose > 0) { this.lose--; q.no(new Error('沒收到回應')); } else q.ok(); }
      for (let j = 0; j < 8; j++) await null; } } }
  /* 大家一起跳過一段時間，中間什麼都沒發生 */
  async jump(sec) { this.now += sec * 1000; for (const k in this.phones) this.on(k, `pass(${sec * 1000})`); await this.tick(.2); }
}
const party = async (ks, o) => { const c = new Cloud(ks, o); for (const k of ks) c.on(k, 'go(21,24);beat(true)'); await c.tick(1); return c; };
const parties = c => Object.keys(c.world.chat).filter(id => id.startsWith('cparty')).length;

/* ── 代號和文字 ── */
function codes() {
  const g = load(), r = c => g.run(c); r(MORE);
  t('對照表上線後不能改', r('JSON.stringify(PARTY_CODE)'), J({ egg: 'a', tofu: 'b', douhua: 'c', shroom: 'd', kingshroom: 'e', soup: 'f', blacktea: 'g', milktea: 'h', teacake: 'i', latte: 'j', cocoa: 'k', cinnamon: 'l', cheesecake: 'm', quiche: 'n', mochi: 'o', fishsoup: 'p', eelstick: 'q', teaice: 'r', guabao: 's', riceball: 't', stirgreens: 'u', bakedyam: 'v', milletsoup: 'w', teajelly: 'x' }));
  t('每種食物都有代號', r('Object.keys(FOODS).filter(t=>!Object.hasOwn(PARTY_CODE,t)).join()'), ''); t('代號不重複，都是一個字', r("new Set(Object.values(PARTY_CODE)).size===Object.keys(PARTY_CODE).length&&Object.values(PARTY_CODE).every(c=>/^[0-9a-z]$/.test(c))"));
  t('最多 8 份剛好 24 個字', r("(()=>{for(let i=0;i<500;i++){const id=partyId(Object.keys(FOODS).slice(i%12,i%12+8));if(id.length!==24||!/^c[a-z0-9]+$/.test(id)||partyOf(id).join()!==Object.keys(FOODS).slice(i%12,i%12+8).join())return id}return ''})()"), '');
  t('普通的話不是派對', r("['cabc','cparty','cmy3t4er4ikja','cpartymy3t4er4ik','cpartymy3t4er4ikaaaaaaaaa','mpartymy3t4er4ika','cpartyMY3t4er4ika'].filter(partyOf).join()"), '');
  t('不認得的食物跳過', r("partyOf('cpartymy3t4er4ikaz9s').join()"), 'egg,guabao'); t('全部不認得也不出錯', r("JSON.stringify(partyOf('cpartymy3t4er4ikzz'))"), '[]');
  t('名字再長也不超過 80 字', r("(()=>{const a=Object.keys(FOODS).sort((p,q)=>FOODS[q].n.length-FOODS[p].n.length),f=a=>Math.max(`在客廳辦派對！有${partyNames(a)}，快回民宿～`.length,`派對加菜！端來${partyNames(a)}，快來客廳～`.length);return Math.max(f(a.slice(0,3)),f(a.slice(0,8)))<=80})()"));
  t('太多樣就寫等幾樣', r("partyNames(['egg','egg','tofu','latte','mochi'])"), r("[FOODS.egg.n,FOODS.tofu.n,FOODS.latte.n].join('、')+'等 4 樣'")); t('同樣的只寫一次', r("partyNames(['egg','egg'])"), r('FOODS.egg.n'));
  /* 台詞 */
  t('11 個角色都有', r("['start','eat'].every(q=>KEYS.every(k=>PARTY_TALK[q][k].length>=3&&PARTY_TALK[q][k].length<=8)&&Object.keys(PARTY_TALK[q]).length===KEYS.length)"));
  const all = JSON.parse(r("JSON.stringify(['start','eat'].flatMap(q=>KEYS.flatMap(k=>PARTY_TALK[q][k].map(s=>[k,s]))))"));
  t('每句最多 40 字，不推測性別', all.filter(([, s]) => [...s].length > 40 || /[他她]/.test(s.replace(/其他/g, ''))).join('|'), ''); t('沒有重複', new Set(all.map(q => q[1])).size, all.length); t('LuLu 說吾、嘎哥說本席', all.filter(([k, s]) => ['lulu', 'gage'].includes(k) && s.includes('我')).join('|'), '');
}

/* ── 從頭到尾一場 ── 三支手機，時鐘差很多 */
async function whole() {
  const c = await party(['mama', 'lulu', 'afu'], { lag: 120, skew: { lulu: 9e5, afu: -7e5 } }), on = (k, s) => c.on(k, s);
  /* 沒有食物 */
  on('mama', "go(24,9);toast('')"); t('餐桌一直有辦派對', on('mama', "menu('buffet').includes('辦派對')")); on('mama', "pick('buffet','辦派對')"); t('沒有食物時說明', on('mama', 'words()'), '先去對岸買點吃的帶回來'); t('視窗不會打開', on('mama', "$('party').open"), false);
  c.food('mama', 'guabao latte egg'); c.food('lulu', 'mochi', 23); const mine = 'mfoodmama0guabao', his = 'mfoodlulu0mochi';
  t('自己的食物可以辦派對', on('mama', `menu('${mine}').includes('辦派對')`)); t('別人的食物沒有這一項', on('mama', `menu('${his}').includes('派對')`), false); t('普通家具沒有這一項', on('mama', "menu('tv').includes('派對')"), false);
  on('mama', 'go(20,34)'); t('在院子要先回民宿', on('mama', 'partyNo()'), '先回民宿再辦派對'); on('mama', 'go(24,9)'); on('mama', 'online=false'); t('斷線不能辦', on('mama', "partyNo().includes('連線')")); on('mama', 'online=true');
  on('mama', `pick('${mine}','辦派對')`); t('打開選食物', on('mama', "$('party').open&&$('partyTitle').textContent"), '辦派對'); t('寫清楚會吃光', on('mama', "$('partyText').textContent.includes('吃光')")); t('預設全勾', on('mama', "btns($('partyFood')).map(b=>b.getAttribute('aria-pressed')).join()"), 'true,true,true');
  t('只列自己的', on('mama', "btns($('partyFood')).length"), 3); on('mama', "btn('partyFood',FOODS.egg.n).onclick()"); t('可以取消', on('mama', "btn('partyActs','端出').textContent"), '端出 2 份，開始派對');
  on('lulu', 'go(113,58);cards.length=0'); on('afu', 'go(100,30);cards.length=0'); on('mama', "btn('partyActs','端出').onclick();btn('partyActs','端菜中')?.onclick?.()"); await c.tick(1);
  t('只發一則', parties(c), 1); t('發訊息和拿走食物在同一次寫入', Object.keys(c.lastWrite).map(p => p.split('/')[0] + (c.lastWrite[p] === null)).sort().join(), 'chatfalse,madetrue,madetrue'); t('訊息', Object.values(c.world.chat)[0].text, `在客廳辦派對！有${on('mama', "partyNames(['guabao','latte'])")}，快回民宿～`);
  c.same('大家看到同一場', 'now()'); t('三個人都在派對', on('afu', 'JSON.parse(now())[0]'), WHO.mama); c.same('倒數一樣', "$('partyBtn').textContent"); t('按鈕有出現', on('lulu', "$('partyBtn').hidden"), false); t('倒數的樣子', /^.+的派對 [45]:\d\d$/.test(on('lulu', "$('partyBtn').textContent")));
  c.same('食物都不見了，沒勾的還在', 'dishes()'); t('沒勾的還在', on('afu', 'dishes()'), 'mfoodlulu0mochi,mfoodmama2egg'); t('視窗關了', on('mama', "$('party').open"), false);
  await c.tick(4); for (const k of ['mama', 'lulu', 'afu']) t(k + ' 橫幅剛好一次', on(k, "cards.filter(s=>s.endsWith('|party')).length"), 1); t('橫幅寫了誰和什麼', on('lulu', "cards.find(s=>s.endsWith('|party'))"), on('lulu', "`${nick(who('mama'),0)&&nick(WHO.mama)}在辦派對！|客廳有${partyNames(['guabao','latte'])}|party`"));
  t('頻道也看得到', on('lulu', "talks().length"), 1); on('mama', "$('chat').open=false;showChat()"); t('派對訊息不能收回', on('mama', "btns($('log')).length"), 0); on('mama', "$('chat').close();W.chat.cplain={k:me,text:'嗨',at:srv()};showChat()"); t('普通的話還是可以收回', on('mama', "btns($('log')).length"), 1); on('mama', "$('chat').close();delete W.chat.cplain;log()");
  /* 過去參加 */
  on('lulu', "$('partyBtn').onclick()"); t('打開派對', on('lulu', "$('party').open&&$('partyTitle').textContent"), on('lulu', "nick(WHO.mama)+'的派對'")); t('不在客廳不能拿', on('lulu', "btns($('partyFood')).every(b=>b.disabled)")); t('不在客廳吃不到', on('lulu', "partyEat('latte')"), false);
  for (const [name, code, undo, why] of [['倒下', 'S.z=true', 'S.z=false', '倒下'], ['搬東西', 'C={f:F.tv}', 'C=null', '放下'], ['蓋房子', 'landPlan={}', 'landPlan=null', '蓋房子'], ['剛被打', 'hurtAt=clock-1', 'hurtAt=-99', '史萊姆']]) { on('lulu', code); const x = on('lulu', 'S.x'); t(name + '不能過去', on('lulu', 'partyGo()'), false); t(name + '有說明', on('lulu', `partyStay().includes('${why}')`)); t(name + '沒有動', on('lulu', 'S.x'), x); on('lulu', undo); }
  on('lulu', "S.b={n:0}"); t('船上說先靠岸', on('lulu', "partyGo()+partyStay().slice(0,3)"), 'false先靠岸'); on('lulu', 'S.b=null');
  on('lulu', "partyPaint();btn('partyActs','過去參加').onclick()"); t('到客廳了', on('lulu', 'partyHere()')); t('站得下也走得出去', on('lulu', '!block(S.x,S.y)&&canReach(S.x/T|0,S.y/T|0)')); await c.tick(1); t('別人看到人在客廳', on('mama', "partyFolk().includes(WHO.lulu)"));
  /* 吃 */
  on('lulu', 'hp=1'); t('自選一道', on('lulu', "partyEat('latte')")); t('補滿血', on('lulu', 'hp===full()')); t('說的是派對台詞', on('lulu', "PARTY_TALK.eat.lulu.includes(spoke.at(-1)[1])")); await c.tick(1); t('別人看到同一句', on('mama', "spoke.filter(q=>q[0]===WHO.lulu).at(-1)[1]"), on('lulu', "spoke.filter(q=>q[0]===me).at(-1)[1]"));
  t('嘴巴還是滿的', on('lulu', "partyEat('latte')"), false); await c.tick(3); t('沒有的菜會換一道', on('lulu', "partyEat('soup')")); await c.tick(4); t('第三次', on('lulu', 'partyEat()')); await c.tick(4); t('第四次不行', on('lulu', 'partyEat()'), false); t('有說明', on('lulu', "words().includes('已經吃了 3 份')")); t('記在這支手機', on('lulu', 'partyAte(partyNow())'), 3); t('不給錢', on('lulu', 'money'), 100); t('吃東西不寫雲端', c.asked.length, 0); t('別人的次數不受影響', on('mama', 'partyAte(partyNow())'), 0);
  /* 客廳裡的人輪流說話，每支手機同一句 */
  for (const k of ['mama', 'lulu']) { const f = s => `(spoke.find(q=>q[0]===WHO.${k}&&PARTY_TALK.start.${k}.includes(q[1]))||[])[1]`; t(k + ' 有說開場', on('mama', f()), on('lulu', f())); t(k + ' 真的有說', typeof on('mama', f()), 'string'); }
  /* 加菜 */
  t('已經端過不能再端', on('mama', 'partyNo()'), '這場派對你已經端過菜了'); t('餐桌變成加菜', on('lulu', "menu('buffet').includes('派對加菜')&&menu('buffet').includes('吃派對的食物')"));
  const end = on('afu', 'partyNow().end'); on('lulu', "pick('buffet','派對加菜');btn('partyActs','加菜').onclick()"); await c.tick(1); t('加菜的訊息', Object.values(c.world.chat).at(-1).text.startsWith('派對加菜！端來')); c.same('加菜後還是同一場', 'now()'); t('時間沒有變長', on('afu', 'partyNow().end'), end); t('主人沒有變', on('afu', 'partyNow().k'), WHO.mama); t('多一道', on('afu', "partyNow().food.map(q=>q.t).join()"), 'guabao,latte,mochi');
  await c.tick(8); t('加菜不會再跳橫幅', on('afu', "cards.filter(s=>s.endsWith('|party')).length"), 1); t('加菜不能多吃', on('lulu', 'partyEat()'), false);
  /* 晚進來、重新連線 */
  await c.tick(10); c.add('kucha'); c.on('kucha', 'go(21,24);beat(true)'); await c.tick(8); c.same('晚進來也看得到', 'now()'); t('晚進來有橫幅', on('kucha', "cards.filter(s=>s.endsWith('|party')).length"), 1); t('晚進來不補說別人的開場', on('kucha', "spoke.some(q=>q[0]!==me&&Object.values(PARTY_TALK.start).flat().includes(q[1]))"), false);
  c.cut('afu'); await c.tick(3); c.back('afu'); await c.tick(3); c.same('重新連線還是同一場', 'now()'); t('重新連線不再跳橫幅', on('afu', "cards.filter(s=>s.endsWith('|party')).length"), 1);
  /* 結束 */
  on('mama', 'hall()'); on('lulu', "hall();openParty()"); t('結束前視窗開著', on('lulu', "$('party').open")); await c.jump(on('afu', 'partyLeft(partyNow())') / 1000 - 6); for (const k of ['mama', 'lulu', 'afu', 'kucha']) on(k, 'beat(true)'); await c.tick(1); c.same('最後幾秒倒數一樣', "$('partyBtn').textContent");
  const ends = {}; await c.tick(8, () => { for (const k in c.phones) if (!(k in ends) && c.on(k, 'now()') === '沒有') ends[k] = c.now; }); t('大家都結束了', Object.keys(ends).length, 4); t('差不到半秒', Math.max(...Object.values(ends)) - Math.min(...Object.values(ends)) < 500);
  t('按鈕收起來', on('mama', "$('partyBtn').hidden")); t('視窗自己關掉', on('lulu', "$('party').open"), false); t('有謝謝主人', on('lulu', "words().includes('請客')")); t('不在客廳的沒有提示', on('afu', "words().includes('請客')"), false);
  /* 10 分鐘內不能再辦；別人可以 */
  c.food('mama', 'soup', 26); c.food('afu', 'tofu', 27); await c.tick(.2); t('剛辦完要等', on('mama', 'partyNo()'), '你剛辦完派對，再等 10 分鐘才能再辦'); t('按了也沒用', await on('mama', 'serve()'), false); on('afu', 'go(21,24)'); t('加菜的人可以辦', on('lulu', "go(21,24);partyNo()"), '先去對岸買點吃的帶回來'); t('別人可以辦', on('afu', 'partyNo()'), '');
  await c.jump(595); for (const k of ['mama', 'afu']) on(k, 'beat(true)'); await c.tick(8); t('10 分鐘後可以了', on('mama', 'partyNo()'), ''); on('mama', 'serve()'); await c.tick(8); t('第二場', on('lulu', 'JSON.parse(now())[0]'), WHO.mama); t('第二場重新算次數', on('lulu', 'partyAte(partyNow())'), 0); t('第二場有新的橫幅', on('lulu', "cards.filter(s=>s.endsWith('|party')).length"), 2);
}

/* ── 同時開始、寫入失敗 ── */
async function clash() {
  const c = await party(['mama', 'lulu', 'afu'], { lag: 300, skew: { lulu: -4e5 } }), on = (k, s) => c.on(k, s); c.food('mama', 'egg latte'); c.food('lulu', 'mochi', 23); for (const k of ['mama', 'lulu']) on(k, 'serve()'); await c.tick(2);
  t('兩則訊息', parties(c), 2); c.same('併成一場', 'now()'); t('三份都在桌上', on('afu', "partyNow().food.length"), 3); t('兩個人都算端過', on('afu', 'partyNow().by.size'), 2); await c.tick(8); for (const k of ['mama', 'lulu', 'afu']) t(k + ' 只有一次橫幅', on(k, "cards.filter(s=>s.endsWith('|party')).length"), 1); c.same('食物都收走', 'dishes()'); t('一件都不剩', on('afu', 'dishes()'), '');
}
async function broken() {
  const c = await party(['mama', 'lulu']), on = (k, s) => c.on(k, s); c.food('mama', 'egg latte'); const was = on('mama', 'dishes()');
  c.fail = 1; on('mama', "openServe();globalThis.made=JSON.stringify(W.made);btn('partyActs','端出').onclick()"); t('送出途中食物先拿走，不能又吃掉', on('mama', 'dishes()'), ''); t('送出途中不能再按一次', await on('mama', 'serve()'), false); await c.tick(1);
  t('失敗：食物完整放回', on('mama', 'JSON.stringify(W.made)===made&&dishes()'), was); c.same('失敗：大家都沒有派對', 'now()'); t('失敗：沒有派對', on('mama', 'now()'), '沒有'); t('失敗：頻道沒有訊息', on('mama', 'talks().length'), 0); t('失敗：有說明', on('mama', "$('partyNote').textContent.includes('食物都還在')")); t('失敗後可以再按', on('mama', "btn('partyActs','端出').disabled"), false);
  c.cut('mama'); on('mama', 'serve()'); await c.tick(1); t('斷線送不出去也還原', on('mama', 'dishes()'), was); c.back('mama'); await c.tick(.5);
  /* 有寫進去、沒收到回應：派對已經從雲端回來，不能把食物變回來 */
  c.lose = 1; on('mama', 'serve()'); await c.tick(1); t('沒收到回應：派對算數', on('mama', 'JSON.parse(now())[0]'), WHO.mama); t('沒收到回應：食物不會變回來', on('mama', 'dishes()'), ''); c.same('沒收到回應：兩邊一樣', 'now()+dishes()'); t('只有一則', parties(c), 1);
  /* 想把別人的食物端上桌：畫面上不行，硬寫也整筆失敗 */
  const d = await party(['mama', 'lulu']); d.food('mama', 'egg'); d.food('lulu', 'mochi', 23); t('別人的食物端不了', await d.on('mama', "partyServe(['mfoodlulu0mochi'])"), false); d.on('mama', "globalThis.bad='';commit({'made/mfoodlulu0mochi':null,'chat/cpartymy3t4er4iko':{k:me,text:'x',at:NOW}}).catch(()=>bad='no')"); await d.tick(1); t('硬寫也整筆失敗', d.on('mama', 'bad') + parties(d) + d.on('lulu', 'dishes()'), 'no0mfoodlulu0mochi,mfoodmama0egg');
}

/* ── 還沒對時、奇怪的資料、畫面、閒晃 ── */
async function rest() {
  const g = load(), r = c => g.run(c), quiet = async () => { for (let i = 0; i < 6; i++) await null; }; r(`performance.now=Date.now;${MORE}skyFix('clear');join('lulu','@阿明');W.names['@甲']='甲';hall();globalThis.host=(ago=5000,food='abo',k='@甲')=>{W.chat={};W.chat['cpartymy3t4er4ik'+food]={k,text:'派對',at:srv()-ago};log()}`);
  r('host()'); t('還沒對時先不說', r('now()'), '沒有'); t('還沒對時不能辦', r("partyNo().includes('對時')")); r('clockAt=1;step(1,false)'); t('對時之後就有', r("$('partyBtn').hidden"), false); r('host(3e5+10)'); t('過期的不算', r('now()'), '沒有'); r('host(-60000)'); t('時鐘慢的手機倒數不會超過 5 分鐘', r('partyClock(partyNow())'), '5:00');
  r("W.chat={cpartymy3t4er4ika:{k:'壞',at:srv()},cpartymy3t4er4ikb:{k:'@甲',at:'x'},cpartymy3t4er4ikc:null,cpartymy3t4er4ikd:'x'};log()"); t('壞掉的資料跳過', r('now()'), '沒有'); r("host(5000,'zz');step(1,false);render();openParty()"); t('全部是新食物也不出錯', r("partyNow().food.length+','+$('party').open"), '0,true'); t('沒有菜就吃不到', r('partyEat()'), false); r("$('party').close()");
  /* 畫面：有派對、收起餐桌、減少動態效果、離客廳很遠 */
  r('host()'); for (const [name, code] of [['在客廳', 'hall()'], ['餐桌收起來', "W.items.buffet={x:25,y:7,px:25,py:7,by:me,at:1,gone:true};layout()"], ['在對岸', 'go(113,58)']]) { r(code); let ok = ''; try { r('step(330)'); } catch (e) { ok = e.message; } t('畫面不出錯：' + name, ok, ''); }
  t('餐桌收起來改放地毯', r('partyTable().mat&&look[at(partyTable().x/T|0,partyTable().y/T|0)]===PARTY_ROOM')); r('delete W.items.buffet;layout();hall()'); t('平常放餐桌', r('partyTable().mat'), false);
  t('站著會跳，位置不變', r("(()=>{const x=S.x,y=S.y,a=new Set;for(let i=0;i<60;i++){step(1,false);a.add(partyHop(me))}return Math.max(...a)===2&&Math.min(...a)===0&&S.x===x&&S.y===y})()")); r('S.walk=1'); t('走路時不跳', r('partyHop(me)'), 0); r('S.walk=0;W.chat={};log()'); t('沒派對不跳', r('[0,1,2,3,4,5].every(()=>{step(4,false);return partyHop(me)===0})'));
  t('客廳站滿了也不會卡住', r("(()=>{host();for(let i=0;i<look.length;i++)if(look[i]===1)P['@z'+i]={r:'afu',x:(i%MW+.5)*T,y:(i/MW|0)*T+11,on:true,at:9e15};return partySpot()})()"), -1); r("for(const k in P)if(k.startsWith('@z'))delete P[k]");
  /* 過去參加挑的地方：試很多次都站得下 */
  t('每次都站得下', r("(()=>{for(let i=0;i<200;i++){go(113,58);if(!partyGo()||!partyHere()||block(S.x,S.y))return S.x+','+S.y}return ''})()"), ''); t('離食物不遠', r("Math.hypot(S.x-partyTable().x-16,S.y-partyTable().y-16)<6*T"));
  /* 橫幅要等視窗關掉 */
  r("cards.length=0;partyTold.clear();sightHide=0;$('shop').open=true;step(30,false)"); t('開著視窗先不跳橫幅', r('cards.length'), 0); r("$('shop').open=false;step(30,false)"); t('關掉才跳', r("cards.filter(s=>s.endsWith('|party')).length"), 1);
  /* 閒晃：有派對就去客廳，之後留在客廳；額度不變；沒有派對和以前一樣 */
  const stroll = load(), w = c => stroll.run(c); w(`performance.now=Date.now;${MORE}skyFix('clear');join('lulu','@阿明');clockAt=1;online=true;W.names['@甲']='甲';go(22,21);W.chat['cpartymy3t4er4ikabo']={k:'@甲',text:'派對',at:srv()};log()`); t('有派對時每次都先挑客廳', w("(()=>{for(let i=0;i<40;i++){const g=wanderPick();if(!g||look[g.i]!==PARTY_ROOM)return i}return ''})()"), ''); t('沒派對時不會只挑客廳', w("(()=>{const c=W.chat;W.chat={};log();const a=[];for(let i=0;i<40;i++)a.push(look[wanderPick().i]);W.chat=c;log();return a.some(r=>r!==PARTY_ROOM)})()")); w('wanderStart()'); t('開始閒晃', w('!!wanderNow'));
  const run = async sec => { for (let i = 0; i < sec * 3; i++) { w('step(10,false)'); await quiet(); } }; await run(90); t('閒晃會走到客廳', w('partyHere()')); let out = 0; for (let i = 0; i < 30; i++) { await run(4); if (!w('partyHere()')) out++; } t('派對中留在客廳', out, 0); t('流量上限沒有變', w('wanderUsed()<=WANDER.most')); t('還在閒晃', w('!!wanderNow'));
}

process.exitCode = 1; /* 等不到回應時 node 會直接結束，那也要算失敗 */
(async () => { codes(); await Promise.all([whole(), clash(), broken(), rest()]); console.log(`派對 ${n - bad}/${n} 通過`); process.exit(bad ? 1 : 0); })();
