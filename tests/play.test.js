/* 每個角色實際玩一輪：聊天、打怪、放技能、被打死、買家具、退貨、開每個商店分頁 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const g = load(), KEYS = g.run('KEYS.join()').split(','), clear = 'for(const o of[wounds,path,aura])for(const i in o)delete o[i];W.slimes={};ready=[0,0,0];';
const near = 'herd().sort((a,b)=>Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0]';
for (const k of KEYS) try {
  g.run(`${clear}join('${k}');step(5)`);
  g.run('openItem(F.sofa)'); t(k + ' 打得開物品選單', g.run("$('item').open&&$('itemActs').children.length>0")); g.run("$('item').close()");
  for (const j of KEYS) if (j !== k) { g.run(`P.${j}??={x:300,y:300,tx:300,ty:300,dir:0,walk:0,on:true,at:srv(),v:20};cues=[];for(const q of ['${k}','${j}'])hush(q);skit('${k}','${j}',0)`); t(`${k} 找 ${j} 有對白`, g.run('cues.length') > 1); }
  g.run('step(30)');
  g.run(`S.x=336;S.y=560;{const o=${near};S.x=clamp(o.x-20,2*T,40*T);S.y=o.y}cast()`); t(k + ' 放得出技能', g.run('ready[0]>clock')); g.run('step(60)');
  g.run(`S.z=false;hp=full();{const o=${near},m=money;strike(o,999);globalThis.gain=money-m}`); t(k + ' 打倒有錢', g.run('gain>0'));
  g.run(`${clear}step();money=100;S.z=false;safe=0;hp=1;hurt(${near})`); t(k + ' 會被打死', g.run('S.z')); t(k + ' 掉一成', g.run('money'), 90);
  g.run('step(160)'); t(k + ' 會醒來', g.run('S.z'), false); t(k + ' 醒在屋裡', g.run('outdoors()'), false);
  g.run("money=5000;for(const q in TABS){tab=q;stock()}W.made={};layout();S.x=344;S.y=400;tryOut('chair',2)"); t(k + ' 可以擺', g.run('C&&C.why'), '');
  g.run('put_down(true);step(3)'); t(k + ' 買到', g.run("Object.keys(W.made).length+' '+money"), '1 ' + g.run('5000-GOODS.chair.p'));
} catch (e) { bad++; console.log('✗', k, e.stack.split('\n').slice(0, 4).join('\n')); }
/* 每人三招：解鎖、冷卻、效果、別人放的時候演得出來 */
const wide = load({ width: 1100, height: 800 }), shot = (g, slot) => g.run(`S.x=336;S.y=560;{const o=${near};S.x=clamp(o.x-20,2*T,40*T);S.y=o.y}cast(${slot})`);
for (const [size, g] of [['手機', load()], ['電腦', wide]]) { g.run('for(const k of KEYS)IMG[k]=FACE[k]=new Image'); for (const k of KEYS) try {
  const name = `${size} ${k}`; g.run(`${clear}W.levels={};join('${k}');step(5)`);
  t(name + ' 有三招', g.run(`SKILL.${k}.length===3&&SKILL.${k}.every(q=>q.length===5&&q[4])&&MOVE.${k}.length===3&&!!SPELL.${k}1&&!!SPELL.${k}2`));
  for (const slot of [1, 2]) { shot(g, slot); t(`${name} 1 級放不出第 ${slot + 1} 招`, g.run(`ready[${slot}]`), 0); }
  g.run(`W.levels.${k}={x:60,a:0,b:0,c:0}`); shot(g, 1); shot(g, 2); t(name + ' 3 級只多一招', g.run('(ready[1]>clock)+","+ready[2]'), 'true,0');
  g.run(`${clear}W.levels.${k}={x:9999,a:0,b:0,c:0};step(60)`);
  for (const slot of [0, 1, 2]) {
    g.run(`${clear}S.z=false;hp=full();safe=clock+99;fx.length=0`); shot(g, slot);
    t(`${name} 放得出第 ${slot + 1} 招`, g.run('ready.map(r=>r>clock).join()'), [0, 1, 2].map(i => i === slot).join()); t(`${name} 傳出第 ${slot + 1} 招`, g.run('casts%10'), slot);
    const was = g.run(`ready[${slot}]`); shot(g, slot); t(`${name} 第 ${slot + 1} 招冷卻中`, g.run(`ready[${slot}]`), was);
    shot(g, (slot + 1) % 3); t(name + ' 冷卻各自獨立', g.run('ready.filter(r=>r>clock).length'), 2);
    g.run('step(320)'); t(`${name} 血量正常`, g.run('Number.isFinite(hp)&&hp>0&&hp<=full()&&Number.isFinite(S.x+S.y)&&!block(S.x,S.y)'));
  }
  /* 別人放的：從雲端收到 q，演出來，而且不會幫別人扣史萊姆的血 */
  const j = k === 'kucha' ? 'mama' : 'kucha'; g.run(`${clear}W.levels={};perk.might=perk.haste=perk.fast=0;join('${j}');S.x=336;S.y=560;step(3);safe=clock+99;W.people.${k}={x:340,y:565,d:2,on:true,s:1,w:0,q:10,at:srv()};crowd('${k}')`);
  for (const slot of [1, 2]) { g.run(`W.people.${k}={...W.people.${k},q:${slot * 10 + 20 + slot},at:srv()};crowd('${k}')`); t(`${name} 別人放第 ${slot + 1} 招`, g.run(`!!aura.${k}${slot}&&aura.${k}${slot}.slot`), slot);
    g.run(`for(let i=0;i<300;i++){W.people.${k}.at=P.${k}.at=srv();step(1)}`); t(`${name} 別人的招式不算在我身上`, g.run('Object.keys(wounds).length'), 0); }
  g.run(`W.people.${k}={...W.people.${k},q:77};crowd('${k}');step(2)`); t(name + ' 亂傳的招式不會出錯', g.run(`!aura.${k}7`));
} catch (e) { bad++; console.log('✗ 招式', size, k, e.stack.split('\n').slice(0, 4).join('\n')); } }
/* 隊友的效果只給附近的人 */
for (const [k, slot, want] of [['ange', 0, 'hp>1'], ['ange', 2, 'hp>1'], ['zirou', 1, 'might()>1'], ['huajiang', 2, 'perk.haste>clock'], ['afu', 1, 'perk.fast>clock']]) for (const [far, ok] of [[20, true], [260, false]]) {
  g.run(`${clear}W.people={};W.levels={};for(const q in perk)perk[q]=0;join('kucha');S.x=336;S.y=600;safe=hurtAt=clock+99;hp=1;P.${k}={x:336+${far},y:600,tx:336+${far},ty:600,dir:0,walk:0,on:true,at:srv(),v:20};shine('${k}',${slot});step(45)`);
  t(`${k} 第 ${slot + 1} 招${ok ? '幫到' : '幫不到'}${far} 遠的隊友`, g.run(want), ok);
}
/* 快捷鍵 */
{
  const g = load(), press = (code, more = {}) => { let stop = false; for (const f of g.events.keydown) f({ code, key: '', target: { tagName: 'BODY' }, preventDefault() { stop = true; }, ...more }); for (const f of g.events.keyup) f({ code }); return stop; };
  g.run(`for(const k of KEYS)IMG[k]=FACE[k]=new Image;join('afu');W.levels.afu={x:9999};step(5);globalThis.songs=0;toggleMusic=()=>{songs++}`);
  const go = () => { g.run(`${clear}hp=full();safe=clock+99`); g.run(`S.x=336;S.y=560;{const o=${near};S.x=clamp(o.x-20,2*T,40*T);S.y=o.y}`); }, used = () => g.run('ready.map(r=>+(r>clock)).join("")');
  for (const [code, want] of [['KeyQ', '100'], ['Digit1', '100'], ['Digit2', '010'], ['Digit3', '001'], ['Numpad1', '100'], ['Numpad2', '010'], ['Numpad3', '001']]) {
    go(); press(code); t(code + ' 放招', used(), want);
    for (const [why, more] of [['在輸入框', { target: { tagName: 'INPUT' } }], ['在文字框', { target: { tagName: 'TEXTAREA' } }], ['選字中', { isComposing: true }], ['按著 Ctrl', { ctrlKey: true }], ['按著 Cmd', { metaKey: true }], ['按著 Alt', { altKey: true }], ['一直按著', { repeat: true }]]) { go(); press(code, more); t(`${code} ${why}不放招`, used(), '000'); }
  }
  for (const [code, id] of [['KeyB', 'shop'], ['KeyN', 'write'], ['KeyV', 'news'], ['KeyC', 'team'], ['KeyT', 'chat'], ['KeyH', 'help']]) {
    const isOpen = () => g.run(`$('${id}').open`), box = { target: { tagName: 'INPUT' } };
    press(code, box); press(code, { metaKey: true }); t(code + ' 打字時不開視窗', isOpen(), false);
    t(code + ' 開視窗', press(code) && isOpen()); press(code, box); t(code + ' 打字時不關視窗', isOpen()); press(code === 'KeyB' ? 'KeyV' : 'KeyB'); t(code + ' 開著時不會疊別的視窗', g.run("[...'shop write news team chat help'.split(' ')].filter(i=>$(i).open).length"), 1);
    go(); press('Digit1'); t(code + ' 開著時不放招', used(), '000'); press(code); t(code + ' 再按一次關掉', isOpen(), false);
  }
  press('Slash', { key: '?' }); t('? 打開說明', g.run("$('help').open")); press('Slash', { key: '?' }); t('? 關掉說明', g.run("$('help').open"), false);
  press('KeyM', { target: { tagName: 'INPUT' } }); press('KeyM'); t('M 開關音樂', g.run('songs'), 1);
  g.run("$('shopBtn').disabled=true"); press('KeyB'); t('按鈕不能按時快捷鍵也不行', g.run("$('shop').open"), false);
  go(); g.run('SLOTS[1].b.on.pointerdown[0]({preventDefault(){}})'); t('按圓鈕放第二招', used(), '010');
}
/* 填好雲端網址後，自己電腦上試玩也不能連到大家的民宿 */
for (const [host, search, local] of [['localhost', '', true], ['127.0.0.1', '', true], ['192.168.1.5', '', true], ['172.20.10.2', '', true], ['localhost', '?cloud', false], ['yuiliou.github.io', '', false], ['172.200.1.1', '', false]])
  t(`${host}${search} ${local ? '用本機存檔' : '連到雲端'}`, load({ host, search, cloud: 'https://x.firebaseio.com' }).run("DB==='https://x.firebaseio.com'"), !local);
console.log(`玩一輪 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
