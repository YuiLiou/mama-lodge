/* 新手：六個目標、加點提示、發呆，還有前三級受的傷。用法和 play.test.js 一樣，看 tests/game.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const near = 'herd().sort((a,b)=>Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0]', yard = 'S.x=336+WX;S.y=560+WY;safe=clock+99;step(1,false);';
/* 一支手機。phone 是它記住的東西，傳同一個就是重新整理 */
const fresh = (role = 'lulu', who = '@阿明', phone = {}, before = '') => { const g = load({ phone }), r = c => g.run(c); r(`newcomer=true;$('sight').hidden=true;${before};join('${role}','${who}');step(2)`);
  return { g, r, key: (code, type = 'keydown') => { r(`globalThis.keyed={code:'${code}',key:'',preventDefault(){}}`); g.events[type].forEach(f => f(r('keyed'))); }, tap: () => g.events.pointerdown.forEach(f => f({})),
    goal: () => r("(tourGoal()||{id:'none'}).id"), shown: () => !r("$('tour').hidden"), kill: sort => r(`${yard}stir();{const o=${near};o.sort=SORT.${sort};strike(o,999)}step(1,false)`), text: () => r("$('tourText').textContent+'／'+$('tourHow').textContent") }; };
const spot = r => { const v = r('JSON.stringify(guideSpot())'); return v === 'null' ? '' : JSON.parse(v); };

/* ── 發亮的框：第一次用得到才框，用過就不再出現 ── */
{ const phone = {}, { g, r } = fresh('lulu', '@阿明', phone), on = e => r(`coachMarks.get(${e})`) ?? null, lv = n => r(`W.levels[levelKey(me,'lulu')]={x:xpFor(${n}-1),a:0,b:0,c:0};mine().more=0;mine().pick=null;stir();step(2)`);
  const slot = i => on(`SLOTS[${i}].b`); t('屋裡不框招式', [0, 1, 2].map(slot).join(), ',,'); r(yard + 'stir();step(2)'); t('第一次到荒地，框第一招', slot(0).includes('按 1') && slot(0).includes(r('SKILL.lulu[0][0]'))); t('沒學會的不框', slot(1) + '' + slot(2), 'nullnull');
  r('safe=clock+99;stir();{const o=herd()[0];S.x=o.x+10;S.y=o.y}cast(0);step(2)'); t('放過就不框', slot(0), null); r('step(30*20)'); t('冷卻好了也不再框', slot(0), null); lv(3); t('學會第二招才框第二招', !!slot(1) + '' + slot(2), 'truenull'); lv(6); t('第三招也會框', slot(2) !== null); t('旁邊的字一次只有一句', [0, 1, 2].filter(i => slot(i)).length, 1);
  t('有點數就框加點的按鈕', on("$('pointBtn')") !== null); r('teamList()'); r('step(2)'); t('先框能力', r("$('folk').dataset.coach"), 'point'); r('addPoint(0);step(2)'); t('再框強化技能', r("$('folk').dataset.coach"), 'train'); r('trainSkill(0);step(2)'); t('兩樣都做過就不框', on("$('pointBtn')") + r("$('folk').dataset.coach"), 'null');
  const again = fresh('lulu', '@阿明', phone); again.r(yard + "W.levels[levelKey(me,'lulu')]={x:xpFor(5),a:1,b:0,c:0,e:1,f:0,g:0};stir();step(2)"); t('重新整理還記得', again.r('coachMarks.get(SLOTS[0].b)') ?? null, null); t('別的帳號從頭開始', (() => { const o = fresh('lulu', '@小美', phone); o.r(yard + 'stir();step(2)'); return !!o.r('coachMarks.get(SLOTS[0].b)'); })());
  const old = fresh('mama', '@老手', {}, "W.levels['@老手_mama']={x:xpFor(19),a:3,b:0,c:0,e:2,f:0,g:0}"); old.r(yard + 'stir();step(2)'); t('老玩家不會被框', old.r("[...SLOTS.map(s=>s.b),$('pointBtn')].every(e=>(coachMarks.get(e)??null)===null)")); }
/* 加點畫面開著的時候，史萊姆不會咬人 */
{ const { r } = fresh(); r("W.levels[levelKey(me,'lulu')]={x:xpFor(4),a:0,b:0,c:0};S.x=336+WX;S.y=560+WY;step(2);hp=full();safe=0;show('team');for(let i=0;i<300;i++){stir();const o=slime(0);if(o){S.x=o.x;S.y=o.y}step(1,false)}"); t('點技能時站在史萊姆身上也不扣血', r('hp===full()')); r("$('team').close();for(let i=0;i<300;i++){stir();const o=slime(0);if(o){S.x=o.x;S.y=o.y}step(1,false)}"); t('關掉才會被咬', r('hp<full()||S.z')); }
/* 禮物：還沒看過的才框 */
{ const { r } = fresh(), on = () => r("coachMarks.get($('giftBtn'))") ?? null; t('沒有禮物不框', on(), null); r("$('giftBtn').hidden=false;$('giftBtn').className='go';coachTick()"); t('收到新的禮物會框', on(), '按這裡打開'); r("$('giftBtn').className='alt';coachTick()"); t('看過就不框', on(), null); }

(async () => {
  /* ── 六個目標依序完成 ── */
  { const { g, r, key, goal, shown, kill, text } = fresh(), money = () => r('money');
    t('一進門就有目標', shown() && goal() === 'slime'); t('框裡寫目標', text().includes('打倒 3 隻史萊姆'));
    { const p = spot(r); t('第一個目標是院子裡的計程車', p.y > r('YARD*T') && p.y < r('LAND*T') && p.x < r('LODGE*T')); t('目的地站得到人', r('(p=>!block(p.x,p.y))(guideSpot())')); }
    t('箭頭指向大門', r('tourTurn(guideSpot())'), 90);
    const pc = text(); r('touch=true;step(1)'); t('手機和電腦的說法不同', text() !== pc); r('touch=false');
    kill('green'); kill('green'); t('進度 2／3', r('tourMine().kills'), 2); t('還是第一個', goal(), 'slime'); r('tourCheer=null;step(30)'); t('打過一隻就順便提特殊技能', text().includes('特殊') || text().includes(' 1 放「')); t('荒地裡不用箭頭', r("$('tourArrow').hidden"));
    const m = money(), x = r('xpOf(me)'); kill('green'); t('第三隻完成', goal(), 'skill'); t('有慶祝', r('!!tourCheer') && text().includes('完成')); t('只有史萊姆的錢和經驗', money() - m === r('Math.round(2*smart())') && r('xpOf(me)') - x === 2); r('step(30*8)'); t('接著教特殊技能', text().includes('放一次特殊技能') && text().includes(' 1 放「' + r("SKILL.lulu[0][0]") + '」')); r('touch=true;step(1)'); t('手機說按按鈕', text().includes('右下角的「') && !text().includes(' 1 ')); r('touch=false'); for (let i = 0; i < 5 && goal() === 'skill'; i++) { r(`${yard}stir();{const o=${near};S.x=o.x+12;S.y=o.y;S.tx=S.ty=undefined}`); key('Digit1'); r('step(2)'); } t('按 1 放出來就完成', goal(), 'buy'); t('技能也有慶祝', text().includes('完成：放一次特殊技能'));
    r('step(30*8)'); t('慶祝完換下一個', text().includes('買一件家具')); { const p = spot(r); t('人在荒地時，先帶去搭計程車回來', r(`campAt(${p.x},${p.y})`) && text().includes('搭計程車回民宿')); } t('箭頭往車子那邊指', r("$('tourArrow').hidden"), false); r('hurtAt=-99;taxiGo("lodge");step(2)'); t('買家具要去櫃檯', JSON.stringify(spot(r)), r('JSON.stringify(counterSpot())')); t('人在農村時，箭頭指回屋裡', r("$('tourArrow').hidden"), false); t('框裡說去櫃檯', text().includes('櫃檯')); r('money=0'); t('沒錢就先去打怪', spot(r).y > r('YARD*T')); r('money=100');
    r("S.x=344;S.y=400;tryOut('chair',2)"); t('拿在手上還不算', goal(), 'buy'); const was = money(); r('put_down(true)'); await r('line'); r('step(1)'); t('擺好才算', goal(), 'point'); t('買家具沒有獎金', money(), was - r('GOODS.chair.p'));
    r('step(30*8)'); t('沒有點數時先去打怪', spot(r).y > r('YARD*T') && text().includes('還差')); r('mine().more=20;step(1)'); t('有點數就不用走路', spot(r), '');
    r("$('team').close();addPoint(0);step(1)"); t('加點完成', goal(), 'boat'); r('step(100)'); { const p = spot(r); t('碼頭', r(`floor[at(${p.x}/T|0,${p.y}/T|0)]`), 10); }
    r('S.x=53*T;S.y=38*T;S.b=null;hurtAt=-99;step(2)'); r('boatBoard(0);step(2)'); t('坐船完成，接著去伊達邵', goal(), 'ita'); t('還沒說全部完成', text().includes('都完成了'), false); r('step(30*14)'); t('在船上看得到目標和方向', shown() && text().includes('逛逛伊達邵碼頭') && text().includes('開，找伊達邵碼頭') && !r("$('tourArrow').hidden"));
    r('[BOATS[0].x,BOATS[0].y]=DOCKS[2].berth[0];step(2);boatUse();step(90)'); t('上岸了還沒逛', r('placeOf(me)') + goal(), 'itaita'); t('叫我走到街上', text().includes('掛燈籠的街上')); { const p = spot(r); t('街上走得到', r(`canReach(${p.x}/T|0,${p.y}/T|0)`)); } r("{const[x,y]=STALLS.find(s=>s.id==='snacks').at;S.x=x*T;S.y=y*T;step(2)}"); t('碼頭邊的小吃攤還不算', goal(), 'ita'); r("{const[x,y]=STALLS.find(s=>s.id==='tea').at;S.x=x*T;S.y=y*T;step(2)}"); t('走到街上就算逛過', goal(), 'none'); t('說全部完成', text().includes('六個目標都完成了')); t('做完就沒有點', spot(r), '');
    r('step(30*30)'); /* 說話時左上角會讓開，等說完才繼續算 */ t('全部完成就收起來', shown(), false); t('沒有再打開的按鈕', r('tourAgain().length'), 0); t('沒有多傳東西', g.writes.every(([p]) => /^world\/(people|wallet|levels|slimes|made)|^(made|wallet)/.test(p)));
    const again = fresh('lulu', '@阿明', g.phone); t('下次進來不再出現', again.shown(), false); const other = fresh('lulu', '@小美', g.phone); t('別的帳號從頭開始', other.goal() + other.shown(), 'slimetrue');
    t('原本的紀錄沒被蓋掉', JSON.parse(g.phone.lodge).tour['@阿明'].kills, 3); }
  /* 順序不對也算：先做過的，輪到時直接跳過 */
  { const { r, goal, kill } = fresh(); r("tourDid('buy');addPoint(0)"); t('先買家具不會跳掉第一個', goal(), 'slime'); t('不是現在的目標就不慶祝', r('tourCheer'), null); for (let i = 0; i < 3; i++) kill('blue'); r("tourDid('skill')"); t('買過就跳過', goal(), 'point'); }
  /* 付錢失敗不算 */
  { const { r, goal } = fresh(); r("tourDid('slime');tourDid('skill');commit=async()=>{throw 0};S.x=344;S.y=400;tryOut('chair',2);put_down(true)"); await r('line'); await new Promise(ok => setImmediate(ok)); t('沒買成不算', goal(), 'buy'); }

  /* ── 老玩家、換裝置 ── */
  const lv = (x, more = '') => `W.levels['@阿明_mama']={x:${x},a:0,b:0,c:0${more}}`, own = "W.made.m1={t:'chair',c:1,k:'@阿明',x:16,y:21,px:16,py:21,by:'@阿明',at:1};layout()";
  t('4 級以上是老玩家', fresh('lulu', '@阿明', {}, lv(120)).shown(), false);
  t('前三件都做過也是', fresh('lulu', '@阿明', {}, lv(20, ',d:1') + ';' + own).shown(), false);
  { const q = fresh('lulu', '@阿明', {}, lv(20) + ';' + own); t('換裝置：等級和家具從雲端看得出來', q.goal() + q.shown(), 'pointtrue'); }
  { const q = fresh('lulu', '@阿明', {}, lv(20)); t('升過級就不用再打 3 隻', q.goal(), 'buy'); }
  { const q = fresh('lulu', '@阿明', {}, own.replace(/@阿明/g, '@別人')); t('別人的家具不算', q.goal(), 'slime'); }
  { const q = fresh('lulu', '@阿明', { lodge: JSON.stringify({ sights: { '@阿明': { lalu: 1 } } }) }); q.r("for(const i of['slime','skill','buy','point'])tourDid(i)"); t('以前逛過湖就不用再坐', q.goal(), 'ita'); }
  { const q = fresh('lulu', '@阿明', { lodge: JSON.stringify({ sights: { '@阿明': { lalu: 1 } }, tasted: { '@阿明': { mochi: 1 } } }) }); q.r("for(const i of['slime','skill','buy','point'])tourDid(i)"); t('吃過伊達邵的小吃就不用再去', q.goal(), 'none'); }
  { const q = fresh(), p = q.g.phone, z = fresh('lulu', '@阿明', p, lv(120)); t('這支裝置上的新手升到 4 級，還是看得到目標', z.shown() && z.goal() === 'skill'); }
  for (const junk of ['5', '{"tour":5}', '{"tour":{"@阿明":7},"points":3}', '{"tour":{"@阿明":{"kills":"x","did":3}}}', '壞掉']) t('壞掉的紀錄 ' + junk, fresh('lulu', '@阿明', { lodge: junk }).goal(), 'slime');
  for (const who of ['@constructor', '@tostring']) t('帳號 ' + who, fresh('lulu', who).goal(), 'slime');

  /* ── 按掉再打開 ── */
  { const { g, r, shown, goal } = fresh(); r("$('tourOff').onclick();step(1)"); t('按掉', shown(), false); t('按掉就沒有點', spot(r), ''); t('名單裡有按鈕', r('tourAgain().length'), 1); r('showKeys()'); t('說明裡有按鈕', r("$('helpTour').hidden"), false); r("$('help').close()");
    const next = fresh('lulu', '@阿明', g.phone); t('記得按掉了', next.shown(), false); next.r('tourAgain()[0].onclick();step(1)'); t('從名單打開', next.shown() && goal() === 'slime'); r("$('helpTour').onclick();step(1)"); t('從說明打開', shown()); r('showKeys()'); t('開著就不用按鈕', r("$('helpTour').hidden")); }
  { const { r } = fresh(); for (const [id, on, off] of [['toast', "$('toast').className='on'", "$('toast').className=''"], ['sight', "$('sight').hidden=false", "$('sight').hidden=true"], ['landOut', "$('landOut').hidden=false", "$('landOut').hidden=true"]]) { r("$('landOut').hidden=true;" + on); t(id + ' 疊到時讓開', r('sideShy()')); r(off); t(id + ' 收起來就回來', r('sideShy()'), false); } }
  { const { r } = fresh(), off = () => r("ui();$('leftSide').hidden"); t('平常看得到', off(), false); r("C={f:F.tv,x:19,y:3,why:''}"); t('搬家具時收起來', off()); r('C=null;show("news")'); t('開視窗時收起來', off()); r('$("news").close();landStart("wall")'); t('蓋房子時收起來', off()); r('landStop()'); t('做完又出現', off(), false); }

  /* ── 發呆 ── */
  { const { r, key, tap } = fresh('mama'); const calm = "for(const o in path)delete path[o];hp=full();", bite = `${calm}safe=0;hurtAt=-9;Math.random=()=>.999;hurt(${near});`;
    r(`${yard}tourShow(false);stir();step(30*9,false)`); t('9 秒還沒發呆', r('dozing()'), false); r(bite); t('9 秒會被咬', r('hp<full()'));
    r('step(30*2,false);safe=0'); t('超過 10 秒', r('dozing()')); t('史萊姆不撲過來', r('prey()'), false); r(bite); t('咬不到', r('hp===full()')); r('step(1)'); t('頭上寫發呆中', r('TAG[me].textContent').includes('發呆中'));
    r(`globalThis.cash0=money;globalThis.o1=${near};strike(o1,999);step(30,false)`); t('發呆打不到史萊姆', r('!wounds[o1.i]&&money===cash0'));
    r('hp=10;hurtAt=-99;step(30,false)'); t('回血照原本的規則', Math.round(r('(hp-10)/full()*100')), 4);
    key('KeyJ'); t('按任何鍵就恢復', r('dozing()+" "+prey()'), 'false true'); r(bite); t('恢復後馬上會被咬', r('hp<full()')); r('step(1)'); t('標示拿掉', r('TAG[me].textContent').includes('發呆中'), false);
    r('hp=full();step(30*11,false)'); t('又發呆', r('dozing()')); tap(); t('點畫面就恢復', r('dozing()'), false);
    for (const [name, on, off] of [['按著攻擊', 'held=true', 'held=false'], ['按著方向鍵', "keys.add('r')", 'keys.clear()'], ['推著搖桿', 'joy.x=1', 'joy.x=0'], ['手指放在搖桿上', 'joy.id=3', 'joy.id=null']]) { r(`${yard}stir();`); for (let i = 0; i < 13; i++) r(`S.x=336+WX;S.y=560+WY;S.z=false;hp=full();safe=clock+99;${on};step(30,false)`); t(name + '不算發呆', r('dozing()'), false); r(off + ';stir()'); }
    r('S.x=336;S.y=400;step(30*15,false)'); t('在屋裡不算', r('dozing()'), false); r(yard + 'step(5)'); t('一出門重新數', r('dozing()'), false);
    r('stir();show("news");step(30*12,false);$("news").close();step(1,false)'); t('看完視窗重新數', r('dozing()'), false);
    r('stir();dozeAway(true);pass(5000);dozeAway(false)'); t('切走 5 秒回來照常', r('dozing()'), false); r('held=true;dozeAway(true);pass(60000);dozeAway(false)'); t('鎖螢幕很久才回來，先當作發呆', r('dozing()')); key('KeyD'); t('一動就恢復', r('dozing()'), false); }
  /* 每個角色的每一招：放完就不動，發呆之後不能再替你扣史萊姆的血 */
  { const { r } = fresh('mama'); r('W.levels={}'); for (const k of r('KEYS.join()').split(',')) for (const s of [0, 1, 2]) {
      r(`for(const o of[wounds,path,aura])for(const i in o)delete o[i];W.slimes={};ready=[0,0,0];bolts.length=soon.length=0;S.r='${k}';W.levels[levelKey(me,'${k}')]={x:2100,a:0,b:0,c:0,d:1};${yard}stir();S.x=(${near}).x-20;S.y=(${near}).y;cast(${s});for(let i=0;i<10*30+2;i++){safe=clock+99;step(1,false)}`);
      t(`${k} 第 ${s + 1} 招之後會發呆`, r('dozing()')); r('globalThis.hurtSum=()=>Object.values(wounds).reduce((n,w)=>n+w.hp,0)+money*1e3;globalThis.sum0=hurtSum();step(30*6,false)'); t(`${k} 第 ${s + 1} 招不會繼續賺`, r('hurtSum()===sum0')); } }

  /* ── 加點提示 ── */
  { const point = (more = '') => { const q = fresh('mama', '@阿明', {}, more); q.r('S.x=336;S.y=400;mine().more=20'); return q; }, isOpen = r => r("$('team').open");
    { const { g, r } = point(); r('step(30)'); t('手剛停下來先不開', isOpen(r), false); r('step(30)'); t('第一次有點數自動打開', isOpen(r));
      const click = () => { r('globalThis.blocked=0'); g.ids.team.on.click[g.ids.team.on.click.length - 1](r('({preventDefault(){blocked++},stopImmediatePropagation(){blocked++}})')); return r('blocked'); };
      t('剛打開時按了不算', click(), 2); r('step(30)'); t('過一下就能按', click(), 0);
      r("$('team').close();step(30*20)"); t('同一次不會再打開', isOpen(r), false); t('按鈕還在', r("$('pointBtn').hidden+$('pointBtn').textContent"), 'false升級了！能力 1 點、技能 1 點'); r("$('pointBtn').onclick()"); t('按了就打開', isOpen(r)); r("$('team').close();mine().more+=40;step(30*20)"); t('之後升級不自動打開', isOpen(r), false); t('兩點', r("$('pointBtn').textContent"), '升級了！能力 2 點、技能 2 點');
      const next = fresh('mama', '@阿明', g.phone, "W.levels['@阿明_mama']={x:60,a:0,b:0,c:0}"); next.r('step(30*20)'); t('重新整理後也不再打開', isOpen(next.r), false);
      const other = fresh('mama', '@小美', g.phone, "W.levels['@小美_mama']={x:60,a:0,b:0,c:0}"); other.r('step(30*3)'); t('別的帳號各自一次', isOpen(other.r)); }
    { const { r } = point("W.levels['@阿明_alu']={x:60,a:0,b:1,c:0}"); r('step(30*10)'); t('別的角色加過點就不用教', isOpen(r), false); }
    for (const [name, on, off] of [['搬家具', "C={f:F.tv,x:19,y:3,why:''}", 'C=null'], ['蓋房子', 'landStart("wall")', 'landStop()'], ['倒下', 'S.z=true;deadAt=clock+99', 'S.z=false'], ['開著別的視窗', "show('news')", "$('news').close()"], ['按著攻擊', 'S.x=336+WX;S.y=560+WY;for(let i=0;i<12;i++)W.slimes["s"+i]={n:1,at:stime()+9e4}', 'held=false;S.x=336;S.y=400'], ['按著方向鍵', "keys.add('l')", 'keys.clear()'], ['推著搖桿', 'joy.id=1', 'joy.id=null'], ['坐船', 'S.x=53*T;S.y=38*T;hurtAt=-99;step(2);boatBoard(0)', "boatOff('')"]]) {
      const { r } = point(); r(on); for (let i = 0; i < 20; i++) r((name === '按著攻擊' ? 'held=true;' : '') + 'step(6)'); t(name + '時不會打開', isOpen(r), false); r(off + ';hurtAt=-99;step(30*3)'); t(name + '結束才打開', isOpen(r)); }
    { const { r } = point(); for (let i = 0; i < 12; i++) { r('step(15)'); r('touchedAt=clock'); } t('連點時不會打開', isOpen(r), false); }
    { const { r } = point(); r(`${yard}stir();S.x=(${near}).x+20;S.y=(${near}).y;touchedAt=-9;swungAt=hurtAt=-99`); t('旁邊有史萊姆時不開', r('pointCalm()'), false); r('for(let i=0;i<12;i++)W.slimes["s"+i]={n:1,at:stime()}'); t('打完了就可以', r('pointCalm()')); r('hurtAt=clock'); t('剛被咬不開', r('pointCalm()'), false);
      r("W.slimes={};hurtAt=-99;openPoints()"); t('開著時史萊姆不會撲過來', r('prey()'), false); } }

  /* ── 前三級受的傷 ── 越來越接近原本的，每升一級最多多一成，升到 4 級不會突然變難 */
  { const { r } = fresh(); for (const k of r('KEYS.join()').split(',')) { const cut = [1, 2, 3, 4, 5, 15].map(v => r(`S.r='${k}';W.levels[levelKey(me,'${k}')]={x:xpFor(${v - 1}),a:0,b:0,c:0};biteCut()/guardOf('${k}')`));
      t(k + ' 新手受傷比較少', cut[0] <= .75 && cut.every((v, i) => !i || v >= cut[i - 1])); t(k + ' 每級最多多一成', cut.slice(1, 5).every((v, i) => v - cut[i] < .101)); t(k + ' 4 級起照原本的算', cut[3] === 1 && cut[5] === 1);
      r(`W.levels={};${yard}stir();hp=full();safe=0;aura={};Math.random=()=>.999;hurt({x:0,y:0,sort:SORT.blue})`.replace('aura={};', 'for(const i in aura)delete aura[i];')); t(k + ' 扣的血', Math.round(r('(full()-hp)*1e6')), Math.round(9 * .7 * r(`guardOf('${k}')`) * 1e6)); }
    t('近戰比遠距耐打', r("Object.values(JOB).filter(j=>!j.far).every(j=>j.guard<Math.min(1,JOB.mage.guard))")); t('呱呱是海盜裡最怕痛的', r("guardOf('guagua')>guardOf('huajiang')")); }

  console.log(`新手 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('✗', e.stack.split('\n').slice(0, 6).join('\n')); process.exitCode = 1; });
