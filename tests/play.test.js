/* 每個角色實際玩一輪：聊天、跟物品聊天、打怪、放技能、被打死、買家具、退貨、開每個商店分頁 */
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
/* 跟物品聊天：每件原有家具、每種商品、每個角色都聊得起來，台詞不是空的、不超過 40 字、物品和人都有說到話 */
try {
  const h = load(); h.run("join('kucha');step(2)");
  h.run(`globalThis.wrong=[];globalThis.total=0;
    for(const k of KEYS)P[k]??={x:300,y:300,tx:300,ty:300,dir:0,walk:0,on:k!=='ange',at:srv(),v:20};
    Object.keys(GOODS).forEach((t,i)=>{W.made['mt'+i]={t,c:i%8,k:KEYS[i%11],x:15+i%12,y:20,px:0,py:0,by:KEYS[i%11],at:srv(),...(t==='art'?{art:'1'.repeat(256)}:{})}});
    W.items.sofa={x:19,y:8,px:19,py:7,by:'mama',at:srv(),c:1};layout();
    globalThis.furn=FURN.filter(f=>!f.made);globalThis.ware=FURN.filter(f=>f.made);
    for(const f of FURN)for(const k of KEYS)for(let v=0;v<10;v++){const l=thingTalk(k,f,v),at=k+' '+f.n+' '+v;total++;
      if(!['i','p'].every(w=>l.some(q=>q[0]===w)))wrong.push(at+' 有一邊沒說話');
      for(const[,s]of l)if(!s.trim()||s.length>40||/[{}]|undefined|(?<!其)他|她/.test(s))wrong.push(at+'：'+s)}`);
  t('物品台詞', h.run('wrong.slice(0,5).join()'), ''); t('原有家具 28 件', h.run('furn.length'), 28); t('每種商品', h.run('ware.length===Object.keys(GOODS).length'));
  t('家具至少 2 段', h.run('furn.every(f=>THING_TALK[f.id].length>=2&&THING_TALK[f.id].length<=4)')); t('商品有台詞', h.run('ware.every(f=>GOODS_TALK[f.t].length>=1&&GOODS_TALK[f.t].length<=4)'));
  t('專屬家具遇到主人', h.run('Object.keys(GOODS).filter(t=>GOODS[t].own).every(t=>OWNER_TALK[t]&&thingFan(GOODS[t].own,ware.find(f=>f.t===t)))'));
  t('合得來的組合都存在', h.run("Object.keys(FAN_TALK).every(q=>CAST[q.split(' ')[0]]&&furn.some(f=>f.id===q.split(' ')[1]))"));
  t('每個角色有四種反應', h.run("KEYS.every(k=>['sad','brag','ask','odd'].every(m=>THING_REPLY[k][m].length))"));
  /* 走一輪：第一次是第一段，之後換段，輪完從頭；中途再按就跳下一句 */
  h.run("S.x=16*16;S.y=20*16;W.items={};W.made={};layout();for(const k in P)if(k!=='kucha')P[k].on=true;globalThis.seen=[];for(let i=0;i<4;i++){talkTo(F.fridge);seen.push(talked.split('.')[1][0]);cues=[]}");
  t('段落輪流', h.run('seen.join()'), '0,1,2,0'); t('傳出去的字夠短', h.run("talked.length<=24&&/^fridge\\.[0-9][a-z0-9]*$/.test(talked)"));
  h.run("talkTo(F.fridge);step(1)"); t('按鈕變成下一句', h.run("ITEM.find(q=>q.order===10).label(F.fridge)"), '下一句');
  const said = h.run("BUB['#fridge'].e.textContent"), sent = h.run('talked'); h.run('talkTo(F.fridge);step(1)');
  t('再按跳到下一句', h.run("BUB.kucha.until>clock&&BUB['#fridge'].until<=clock") && said !== ''); t('跳句不會重新傳', h.run('talked'), sent);
  h.run("$('item').open=true;globalThis.left=cues.length;step(300)"); t('開著選單會暫停', h.run('cues.length===left&&left>0')); h.run("$('item').open=false;step(600)"); t('會聊完', h.run('cues.length'), 0);
  /* 物品中途消失、被收起來、被自己拿起來 */
  for (const [name, code] of [['被退掉', 'delete W.made.mx;layout()'], ['被收起來', 'FURN.splice(FURN.indexOf(F.mx),1)'], ['被拿起來', 'lift(F.mx)']]) {
    h.run("W.made.mx={t:'chair',c:0,k:'mama',x:20,y:21,px:20,py:21,by:'mama',at:srv()};layout();talkTo(F.mx);step(3)"); const on = h.run('cues.length>0');
    h.run(code + ';step(3)'); t(name + '就停止對話', on && h.run("cues.length===0&&!BUB['#mx']")); h.run("put_down(false);chatter('mama',{id:'mx',n:'椅子',made:true,t:'chair'},0);step(3)"); }
  /* 別人在聊：收到就演同一段，只演一次；亂寫的代號不會壞掉 */
  h.run("cues=[];W.people.mama={x:80,y:90,d:0,on:true,s:1,at:srv(),e:'sofa.0aa'};crowd('mama')"); t('進門時不重播', h.run('cues.length'), 0);
  h.run("W.people.mama={...W.people.mama,e:'fridge.1bb'};crowd('mama')"); t('看得到別人和物品聊天', h.run("cues.map(q=>q.k+q.text).join()===thingTalk('mama',F.fridge,1).map(([w,s])=>(w==='i'?'#fridge':'mama')+s).join()"));
  h.run("globalThis.left=cues.length;crowd('mama')"); t('同一段不重播', h.run('cues.length===left'));
  for (const e of ['nothing.0aa', 'constructor.1aa', 'fridge.xx', 'fridge', '']) h.run(`W.people.mama={...W.people.mama,e:'${e}'};crowd('mama');step(2)`);
  /* 一個人同時只在一段對話裡；頻道發言會打斷；聊完物品還能跟人聊 */
  h.run("cues=[];talkTo(F.tv);step(2);chatter('mama',F.fridge,0)"); t('兩組可以同時聊', h.run("cues.some(q=>q.k==='#tv'||q.o==='#tv')&&cues.some(q=>q.k==='#fridge'||q.o==='#fridge')"));
  h.run("greet('mama');step(2)"); t('改跟人聊', h.run("cues.length>0&&cues.every(q=>q.k[0]!=='#'&&q.o[0]!=='#')"));
  h.run("talkTo(F.tv);step(2)"); t('再改跟物品聊', h.run("cues.length>0&&cues.every(q=>[q.k,q.o].includes('#tv'))"));
  h.run("W.chat.c1={k:'kucha',text:'大家好',at:srv()};heard('c1')"); t('頻道發言打斷', h.run("cues.length===0&&BUB['#tv'].until<=clock&&BUB.kucha.e.textContent==='大家好'"));
  h.run("W.made.mx={t:'chair',c:1,k:'mama',x:20,y:21,px:0,py:0,by:'mama',at:srv()};layout()"); t('換過顏色會說，不會當成被搬過', h.run("thingHas('kucha',F.mx,7)&&!thingHas('kucha',F.mx,5)&&JSON.stringify(thingTalk('kucha',F.mx,7)).includes('紅色')"));
  /* 兩支手機看到的內容一樣 */
  const state = "W.items.tv={x:20,y:3,px:19,py:3,by:'alu',at:srv(),c:2};W.made.mz={t:'bean',c:3,k:'afu',x:22,y:21,px:22,py:21,by:'afu',at:srv()};layout();", script = "[4,5,6,7,8].map(v=>['tv','mz'].map(id=>JSON.stringify(thingTalk('mama',F[id],v))).join()).join()";
  const put = (g, k, o) => g.run(`P.${k}={x:330,y:80,tx:330,ty:80,dir:0,walk:0,on:${o},at:srv(),v:20}`), two = load(); two.run("join('mama');step(2)");
  h.run('for(const k in P)if(P[k]!==S)delete P[k];' + state); two.run(state); for (const q of [h, two]) put(q, 'lulu', false); h.run("S.x=330;S.y=500"); put(two, 'kucha', true); put(h, 'mama', true);
  t('兩邊的段落一樣', h.run(script) === two.run(script)); t('知道誰在睡覺', two.run("thingTalk('mama',F.tv,8)[0][1].includes('LuLu')")); t('知道誰搬的', two.run("thingHas('mama',F.tv,5)&&JSON.stringify(thingTalk('mama',F.tv,5)).includes('阿嚕')"));
} catch (e) { bad++; console.log('✗ 物品聊天', e.stack.split('\n').slice(0, 4).join('\n')); }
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
/* 頻道的話直接留在遊戲畫面上，自己說的也看得到 */
{
  const g = load(), shows = () => g.run("$('ticker').hidden?'':$('ticker').children.map(s=>s.children[0].textContent+s.children[1]).join('／')"), hear = (id, k, text) => g.run(`W.chat.${id}={k:'${k}',text:'${text}',at:srv()};heard('${id}')`);
  g.run("join('mama');step()"); hear('c1', 'afu', '有人在嗎'); hear('c2', 'mama', '在'); t('別人和自己的話都在畫面上', shows(), '阿甫：有人在嗎／馬馬：在');
  for (let i = 3; i < 8; i++) hear('c' + i, 'alu', '第' + i); t('只留最近四句', shows(), '阿嚕：第4／阿嚕：第5／阿嚕：第6／阿嚕：第7');
  g.run('showChat()'); t('開著頻道時收起來', shows(), ''); g.run("$('chat').close();ui()"); t('關掉頻道後還在', shows().endsWith('第7'));
  g.run('delete W.chat.c7;log()'); t('收回的不見了', shows().includes('第7'), false); g.run('pass(16000);chatLines()'); t('過一陣子消失', shows(), '');
  hear('c8', 'afu', '<b>x</b>'); t('當成純文字', shows(), '阿甫：<b>x</b>');
  const late = load(); late.run("join('mama');W.chat={a:{k:'afu',text:'剛剛說的',at:srv()-6e4},b:{k:'afu',text:'昨天說的',at:srv()-9e7}};heard()"); t('進來時補看最近的', late.run("$('ticker').children.length"), 1);
}
/* 填好雲端網址後，自己電腦上試玩也不能連到大家的民宿 */
for (const [host, search, local] of [['localhost', '', true], ['127.0.0.1', '', true], ['192.168.1.5', '', true], ['172.20.10.2', '', true], ['localhost', '?cloud', false], ['yuiliou.github.io', '', false], ['172.200.1.1', '', false]])
  t(`${host}${search} ${local ? '用本機存檔' : '連到雲端'}`, load({ host, search, cloud: 'https://x.firebaseio.com' }).run("DB==='https://x.firebaseio.com'"), !local);
/* 物品換顏色、銷毀、收進倉庫 */
async function items() {
  const g = load(), go = code => g.run(`(async()=>{${code}})()`), say = () => g.run("$('toast').textContent"), last = () => g.writes.at(-1)[1];
  const labels = f => g.run(`openItem(${f});$('itemActs').children.map(b=>b.textContent).join()`);
  g.run("join('mama');step();money=100;var realCommit=commit,realPut=put;W.made.m1={t:'chair',c:1,k:'mama',x:19,y:9,px:19,py:9,by:'mama',at:srv()};W.made.m2={t:'chair',c:1,k:'afu',x:17,y:9,px:17,py:9,by:'afu',at:srv()};layout()");
  const feed = () => { g.run("$('feed').children=[];$('feedBtn').onclick();$('news').close()"); return g.run("$('feed').children.map(l=>l.children[1].textContent+(l.children[2]?'／'+l.children[2].textContent:'')).join('\\n')"); };

  /* 換顏色 */
  await go('await dye(F.fridge,4)'); t('換色扣 20 枚', g.run('money'), 80); t('冰箱變色', g.run('F.fridge.c===4&&F.fridge.img===basicPic(F.fridge,4)&&F.fridge.img!==basicPic(F.fridge)')); t('動態寫換了顏色', feed().includes('馬馬把冰箱換了顏色'));
  await go('const f=F.fridge;await place(f,2,5)'); t('搬動後顏色還在', g.run('F.fridge.y===5&&F.fridge.c===4') && last().c, 4); t('動態寫搬了', feed().includes('馬馬搬了冰箱／搬回去'));
  await go('await place(F.fridge,2,3)'); t('搬回去顏色還在', last().c, 4);
  await go('commit=async()=>{throw 0};await dye(F.fridge,1);await dye(F.m1,2);await scrap(F.m1)'); t('付款失敗錢還在', g.run('money'), 80); t('付款失敗顏色還原', g.run("F.fridge.c+' '+F.m1.c"), '4 1'); t('銷毀失敗東西還在', g.run('!!F.m1&&FURN.includes(F.m1)'));
  await go('commit=realCommit;money=19;await dye(F.fridge,1)'); t('錢不夠不能換', g.run("F.fridge.c+' '+money"), '4 19'); t('錢不夠會說', say().includes('還差 1 枚'));
  await go('dyePage(F.fridge,1)'); t('錢不夠按鈕不能按', g.run("$('itemActs').children[0].disabled")); g.run("$('item').close()");
  await go('await dye(F.fridge,null)'); t('恢復原色免費', g.run("F.fridge.c+' '+money"), 'null 19'); t('動態寫恢復原色', feed().includes('馬馬把冰箱恢復原色'));
  await go('money=100;globalThis.was=F.m1;await dye(F.m1,2)'); t('自己買的能換色', g.run('F.m1===was&&F.m1.c===2&&F.m1.img===goodsPic("chair",2)&&money===80')); t('買來的換色不寫成新的', feed().includes('馬馬把椅子換了顏色'));
  g.run("W.made.m2={...W.made.m2,c:6};layout()"); t('別人換色馬上換圖', g.run('F.m2.img===goodsPic("chair",6)'));

  /* 銷毀 */
  t('別人的東西沒有換色和銷毀', /換顏色|銷毀|倉庫/.test(labels('F.m2')), false); t('說明是誰的', g.run("$('itemText').textContent").includes('阿甫買的')); g.run("$('item').close()");
  await go('await dye(F.m2,3);await scrap(F.m2)'); t('別人不能換色和銷毀', g.run('F.m2.c===6&&!!W.made.m2&&money===80'));
  t('自己的能銷毀', labels('F.m1').includes('銷毀，拿回 30 枚')); g.run("$('itemActs').children.find(b=>b.textContent.startsWith('銷毀')).onclick()");
  t('要再確認一次', g.run("$('item').open&&!!F.m1&&$('itemActs').children[0].textContent"), '確定銷毀，拿回 30 枚'); g.run("$('itemActs').children[0].onclick()"); t('連點兩下不會銷毀', g.run('!!F.m1'));
  await go("pass(600);$('itemActs').children[0].onclick();await line"); t('銷毀拿回一半', g.run('money'), 110); t('真的不見了', g.run('!F.m1&&!FURN.some(f=>f.id==="m1")'));

  /* 別人正在搬、看到一半不見 */
  g.run("P.afu={x:300,y:300,tx:300,ty:300,dir:0,walk:0,on:true,at:srv(),v:20,c:'sofa'}");
  await go('await dye(F.sofa,1);await stash(F.sofa)'); t('別人正在搬不能動', g.run('F.sofa.c===null&&!F.sofa.gone&&money===110')); t('說明誰在搬', say(), '阿甫正在搬沙發'); g.run("P.afu.c='m2'"); g.run('W.made.m2.k="mama";layout()'); await go('await dye(F.m2,3);await scrap(F.m2)'); t('自己的被搬走時也不能動', g.run('!!F.m2&&F.m2.c===6')); g.run("P.afu.c=''");
  g.run('dyePage(F.m2,3);delete W.made.m2;layout()'); t('選到一半不見會關掉', g.run("$('item').open"), false); t('不見會說', say(), '椅子剛剛被銷毀了');
  g.run("lift(F.tv);W.items.tv={x:19,y:3,px:19,py:3,by:'afu',at:srv(),gone:true};layout()"); t('搬到一半被收起來', g.run('C'), null); t('收起來會說', say(), '電視剛剛被收進倉庫了');

  /* 倉庫 */
  await go('await dye(F.sofa,2);S.x=20.5*T;S.y=8.6*T;S.dir=3;step()'); t('沙發擋路', g.run('solid[at(20,7)]'), 1); t('面前是沙發', g.run('near&&near.id'), 'sofa');
  await go('await stash(F.sofa)'); t('收起來', g.run('F.sofa.gone&&!FURN.includes(F.sofa)')); t('記得顏色', last().gone === true && last().c, 2); t('動態寫收進倉庫', feed().includes('馬馬把沙發收進倉庫／拿出來'));
  g.run('step()'); t('不能互動', g.run('near&&near.id==="sofa"') || false, false); g.run("openItem(F.sofa)"); t('打不開選單', g.run("$('item').open"), false); g.run('joy.y=-1;step(40);joy.y=0'); t('走得過那格', g.run('S.y<7*T'));
  g.run("tab='depot';$('shelf').children=[];stock()"); t('倉庫列出兩件', g.run("$('shelf').children[1].children.length"), 2);
  g.run('takeOut(F.sofa)'); t('拿在手上', g.run('C&&C.f===F.sofa&&!C.why&&self(true).c'), 'sofa'); g.run('put_down(false)'); t('放回倉庫', g.run('!C&&F.sofa.gone'));
  g.run('takeOut(F.sofa);put_down(true)'); await go('await line'); t('擺出來了', g.run('!F.sofa.gone&&FURN.includes(F.sofa)&&F.sofa.c===2')); t('拿出來免費', g.run('money'), 90); t('存檔記得拿出來', last().gone, false); t('動態寫拿出', feed().includes('馬馬從倉庫拿出沙發'));
  await go('put=async()=>{throw 0};await stash(F.sofa);put=realPut'); t('沒存到就還原', g.run('F.sofa.gone'), false);
  await go('for(const f of BASICS)if(!f.gone)await stash(f)'); t('全部收光', g.run('FURN.length'), 0);
  g.run("step(30);for(const q in TABS){tab=q;stock()}S.y=24*T;step(30);tryOut('chair',1)"); t('收光後還能買東西', g.run('C&&C.why'), ''); g.run('put_down(false);takeOut(F.router)'); t('收光後還能拿出來', g.run('C&&C.why'), ''); g.run('put_down(true)'); await go('await line'); t('只剩一件', g.run('FURN.map(f=>f.id).join()'), 'router');
}
/* 28 件原有家具換 8 種顏色，畫出來都要不一樣 */
{
  const g = load();
  t('每件每色都不同', g.run(`(()=>{const bad=[];for(const f of BASICS){const seen=new Set();for(let c=-1;c<8;c++){let s='';const to={};if(c>=0)for(const k in DYES[f.id])to[k]=dyeShade(COLORS[c],DYES[f.id][k]);DRAW[f.id]((x,y,w,h,k)=>{s+=[x,y,w,h,to[k]||k]},f.w*T,f.h);seen.add(s)}if(seen.size!==9)bad.push(f.id)}return bad.join()})()`), '');
  t('換色表都對得到圖上的顏色', g.run(`BASICS.flatMap(f=>{const used=new Set();DRAW[f.id]((x,y,w,h,k)=>used.add(k),f.w*T,f.h);return Object.keys(DYES[f.id]).filter(k=>!used.has(k)).map(k=>f.id+k)}).join()`), '');
}
/* 升級：得經驗、升級、加點、重新分配、血量，還有存到雲端 */
async function levels() {
  const g = load(), r = c => g.run(c), saved = () => g.writes.filter(w => w[0] === 'world/levels/kucha').map(w => w[1]), kill = sort => r(`{const o=${near};o.sort=SORT.${sort};strike(o,999)}`);
  r("join('kucha');S.x=336;S.y=560;step(5)");
  t('新玩家 1 級', r('levelOf(me)+" "+xpOf(me)+" "+spare(me)'), '1 0 0'); t('沒有點數不能加', r('addPoint(0)'), false);
  kill('green'); t('綠色 2 經驗', r('xpOf(me)'), 2); t('飄出經驗數字', r("fx.some(f=>f.text==='EXP +2')")); t('經驗和金錢不疊', r("Math.abs(fx.find(f=>f.text==='EXP +2').y-fx.find(f=>/^\\+\\d+$/.test(f.text)).y)>=12"));
  kill('blue'); t('藍色 4 經驗', r('xpOf(me)'), 6);
  r(`{const o=${near};W.slimes['s'+o.i]={n:o.n+1,by:'mama',at:stime()};down(o.i)}`); t('沒打過的不算', r('xpOf(me)'), 6);
  t('還沒升級', r('levelOf(me)'), 1); kill('gold'); t('金色 15 經驗並升級', r('xpOf(me)+" "+levelOf(me)+" "+spare(me)'), '21 2 1'); t('有升級特效', r("fx.some(f=>f.text==='升級！Lv.2')"));
  r('step()'); t('左上角提醒加點', r("$('here').dataset.point"), '可加 1 點'); t('名字有等級', r('TAG.kucha.textContent'), '茶哥 Lv.2');
  r('S.z=true;deadAt=clock;render()'); t('被打死的後綴', r('TAG.kucha.textContent'), '茶哥 Lv.2 被打死了'); r('S.z=false');
  const top = r('full()'); r('hp=full()-7'); t('加體力', r('addPoint(2)')); t('血量上限變多', r('full()') > top); t('目前血量補上差額', r('full()-hp'), 7); t('點數用完不能再加', r('addPoint(1)'), false); r('step()'); t('提醒消失', r("$('here').dataset.point"), '');
  t('賺錢加成不變', r("{const n=smart();W.levels.kucha={x:2100,a:10,b:0,c:4};mine().pick=null;smart()===n}"));
  t('加智力技能更痛', r('stat(me,0)>ABILITY[me][0]')); t('滿級', r('levelOf(me)+" "+spare(me)'), '15 0'); r('mine().more=0'); kill('gold'); t('滿級不再累積', r('xpOf(me)'), 2100);
  for (const [lv, slot] of [[3, 1], [6, 2]]) { r(`mine().more=0;W.levels.kucha={x:xpFor(${lv - 1})-1,a:0,b:0,c:0}`); kill('green'); t(lv + ' 級提示學會新招', r("$('toast').textContent"), `升到 ${lv} 級！學會第 ${slot + 1} 招「${r(`SKILL.kucha[${slot}][0]`)}」`); }
  r('mine().more=0;W.levels.kucha={x:2100,a:10,b:0,c:4}');
  t('名單畫得出來', r("teamList();$('folk').children.length"), 11);
  r('hp=5'); t('重新分配', r('takeBack()')); t('點數全部回來', r('spare(me)+" "+used(me)'), '14 0'); t('最少留 1 滴血', r('hp'), 1);
  r('for(let i=0;i<4;i++)addPoint(2)'); t('重新分配不能補血', r('hp'), 5);
  r('for(let i=0;i<6;i++)addPoint(2)'); t('每項最多 10 點', r('gained(me,2)+" "+addPoint(2)'), '10 false'); r('for(let i=0;i<9;i++)addPoint(1)'); t('總共最多 14 點', r('used(me)+" "+gained(me,1)'), '14 4');
  /* 存檔 */
  r("mine().fly=null;mine().more=0;mine().pick=null;W.levels={};join('kucha');S.x=336;S.y=560"); g.writes.length = 0;
  kill('gold'); kill('gold'); r('addPoint(0)'); t('先合併再存', saved().length, 0); r('step(150)'); await r('0'); t('幾秒後存一筆', JSON.stringify(saved()), '[{"x":30,"a":1,"b":0,"c":0}]'); t('存好後不重複算', r('xpOf(me)+" "+unsaved()'), '30 false');
  r('for(const i in path)delete path[i];for(const i in wounds)delete wounds[i];W.slimes={}'); kill('green'); r("W.levels.kucha={x:500,a:1,b:0,c:0}"); t('雲端較大時加在上面', r('xpOf(me)'), 502);
  r("globalThis.good=put;put=async()=>{throw fail('put',500)}"); await r('saveLevels()'); t('失敗不會掉經驗', r('xpOf(me)+" "+unsaved()'), '502 true');
  r('put=good'); g.writes.length = 0; r('step(200)'); await r('0'); t('失敗會重試', saved()[0]?.x, 502);
  kill('green'); g.writes.length = 0; r("auth.token='x';away()"); t('離開頁面前送出', saved()[0]?.x, 504);
  /* 送出途中先收到雲端的回音，經驗不能算兩次 */
  r("W.levels.kucha={x:504,a:1,b:0,c:0}"); t('回音不重複算', r('xpOf(me)'), 504);
  t('能力條不超出', r("{const wide=[],real=document.createElement;document.createElement=t=>{const e=real(t);e.style={setProperty(k,v){if(k==='--v')wide.push(parseFloat(v))}};return e};W.levels.afu={x:2100,a:10,b:4,c:0};bars('afu');bars('afu',20);document.createElement=real;wide.length===6&&wide.every(v=>v<=100)}"));
  const door = load(); t('選角色畫面正常', door.run("KEYS.every(k=>{choose(k);return levelOf(k)===1&&shown(k,0)===ABILITY[k][0]})"));
}
/* 藥水：買、喝、冷卻、存檔，不能把藥或錢弄丟 */
async function potions() {
  const g = load(), r = c => g.run(c), go = code => r(`(async()=>{${code}})()`), wallet = () => { const w = g.writes.filter(w => w[0] === 'world/wallet/kucha').at(-1); return w ? JSON.stringify(w[1]) : ''; };
  const press = code => { for (const f of g.events.keydown) f({ code, key: '', target: { tagName: 'BODY' }, preventDefault() {} }); }, state = () => r("[money,flask.h,flask.p,flaskDue.h,flaskDue.p].join(' ')"), say = () => r("$('toast').textContent"), note = () => r('potionNote.textContent');
  r("for(const k of KEYS)IMG[k]=FACE[k]=new Image;W.wallet={kucha:{c:100,d:'2026-12-31'}};join('kucha');step(3)"); t('舊存檔沒有藥當 0', state(), '100 0 0 0 0');
  const day = r('today'), H = r('POTION.h.p'), A = r('POTION.p.p');
  /* 買 */
  r("showShop();tab='potion';stock()"); t('藥水分頁有兩張卡', r('potionCards.length'), 2); t('寫出價錢', r("potionCards.map(c=>c.b.textContent).join()"), `買 1 瓶，${H} 枚,買 1 瓶，${A} 枚`);
  const first = go("potionCards[0].b.onclick();globalThis.mid=[money,flask.h].join(' ');await line"); await first; await r('0'); t('存好才算買到', r('mid'), `${100 - H} 0`); t('買到補藥', state(), `${100 - H} 1 0 0 0`); t('買完停在商店', r("$('shop').open&&tab"), 'potion'); t('錢和藥一起存', wallet(), JSON.stringify({ c: 100 - H, d: day, h: 1, p: 0 })); t('頁面上說買到了', note().includes('現在有 1 瓶'));
  await go("await buyPotion('p')"); t('買到攻擊藥', state(), `${100 - H - A} 1 1 0 0`);
  g.writes.length = 0; r(`money=${H - 1}`); t('買不起', await go("return buyPotion('h')"), false); t('買不起不扣錢', state(), `${H - 1} 1 1 0 0`); t('說還差多少', note().includes('還差 1 枚')); t('買不起不寫雲端', g.writes.length, 0);
  r('money=1000;flask.h=0'); await go("await Promise.all(Array.from({length:30},()=>buyPotion('h')))"); t('連點最多 9 瓶', state(), `${1000 - H * 9} 9 1 0 0`); t('滿了按鈕不能按', r('potionCards[0].b.disabled&&potionCards[0].b.textContent'), '帶滿了');
  r(`money=${H * 2 + 1};flask.h=0`); await go("await Promise.all(Array.from({length:30},()=>buyPotion('h')))"); t('連點錢不會變負的', state(), '1 2 1 0 0');
  /* 付款失敗：後面排隊的那筆不能把失敗的藥也寫進去 */
  r(`money=100;flask.h=8;globalThis.realCommit=commit;commit=async()=>{throw 0}`); t('付款失敗', await go("return buyPotion('h')"), false); t('錢和瓶數還原', state(), '100 8 1 0 0'); t('頁面上說失敗', note().includes('錢已經還給你')); t('失敗後還能再買', r('potionCards[0].b.disabled'), false);
  r('flask.h=0;let miss=true;commit=async m=>{if(miss){miss=false;throw 0}return realCommit(m)}'); await go("await Promise.all([buyPotion('h'),buyPotion('p')])"); t('一筆失敗一筆成功', state(), `${100 - A} 0 2 0 0`); t('雲端也一樣', wallet(), JSON.stringify({ c: 100 - A, d: day, h: 0, p: 2 })); r('commit=realCommit');
  /* 付錢途中喝掉一瓶，離開時還要再存一次 */
  r("$('shop').close();globalThis.timer=0;globalThis.realTimeout=setTimeout;setTimeout=()=>++timer;flask.h=2;money=100;hp=5"); await go("const q=buyPotion('h');await 0;await 0;drink('h');await q"); t('付錢途中喝掉的有記到', state() + r("' '+owed"), `${100 - H} 2 2 0 0 true`); r('setTimeout=realTimeout;clearTimeout(saveT);owed=false;sipAt=0;fx.length=0');
  /* 喝補藥 */
  g.writes.length = 0; r('hp=5;flask.h=3;flask.p=3'); press('Digit4'); t('按 4 喝補藥', r("hp+' '+flask.h"), `${5 + r('full()') / 2} 2`); t('飄綠色數字', r("fx.some(f=>f.text&&f.text[0]==='+'&&f.color==='#8ee88a')")); t('有小碎片', r('fx.filter(f=>f.c).length>5')); t('不會每瓶寫一次', g.writes.length, 0); t('等著合併存檔', r('owed'));
  r("auth.token='x';away()"); t('離開前送出', wallet(), JSON.stringify({ c: r('money'), d: day, h: 2, p: 3 }));
  r('hp=5'); press('Digit4'); t('冷卻中不能喝', r("hp+' '+flask.h"), '5 2'); r('step(60)'); t('圓鈕倒數', r('SIPS[0].t.textContent'), 13);
  r('step(30*13+2);hp=5'); press('Numpad4'); t('15 秒後可以再喝', r('flask.h'), 1);
  r('sipAt=0;hp=full()'); press('Digit4'); t('滿血不浪費', r('flask.h+" "+(sipAt>clock)'), '1 false'); t('說血是滿的', say(), '血量是滿的'); r('hp=full()-1'); press('Digit4'); t('最多補到滿', r('hp===full()&&flask.h===0'));
  r('hp=5;sipAt=0'); press('Digit4'); t('沒有藥', r('hp'), 5); t('提示去商店', say().includes('商店')); r('step()'); t('沒有藥不顯示按鈕', r('SIPS.map(e=>e.b.hidden).join()'), 'true,false');
  /* 喝攻擊藥 */
  const hit = () => r(`${clear}{const o=${near};o.sort={...o.sort,hp:1e6};strike(o,100);Math.round(1e6-wounds[o.i].hp)}`); r('hp=full();safe=clock+999;S.x=336;S.y=560;step()'); t('平常的傷害', hit(), 100);
  press('Digit5'); t('按 5 喝攻擊藥', r('flask.p'), 2); t('傷害 1.5 倍', hit(), 150); press('Digit5'); t('連點兩下只算一瓶', r('flask.p'), 2);
  r('perk.might=clock+5'); t('和戰鬥妝合計最多 1.8 倍', hit(), 180); r('perk.might=0'); r('step(600)'); press('Digit5'); t('再喝是重新算滿', r('Math.round(perk.brew-clock)+" "+might()+" "+flask.p'), '30 1.5 1'); r('step(30*29)'); t('30 秒內都有效', hit(), 150); r('step(40)'); t('時間到就恢復', hit(), 100);
  for (const c of ['kucha', 'lulu']) { r(`me='${c}';S=P.${c}={...S}`); r('perk.brew=clock+30'); t(c + ' 的招式也變強', r('might()'), 1.5); } r("me='kucha';S=P.kucha;perk.brew=0");
  /* 不能喝的時候 */
  r('flask.h=flask.p=5;sipAt=0;gulpAt=-9;hp=5'); const both = () => { press('Digit4'); press('Digit5'); r('SIPS.forEach(e=>e.b.on.pointerdown[0]({preventDefault(){}}))'); return r("flask.h+' '+flask.p"); };
  r('S.z=true;deadAt=clock'); t('倒下不能喝', both(), '5 5'); t('倒下不能買', await go("return buyPotion('h')"), false); r('step()'); t('倒下時沒有按鈕', r("$('potions').hidden")); r('S.z=false');
  r("$('news').open=true"); t('開著視窗不能喝', both(), '5 5'); r("$('news').open=false;C={f:F.tv,x:19,y:3,why:''}"); t('搬東西不能喝', both(), '5 5'); r('C=null;playing=false'); t('還沒進門不能喝', both(), '5 5'); r('playing=true'); t('按圓鈕能喝', both(), '4 4');
  /* 存檔 */
  r("W.wallet.kucha={c:50,d:'2026-12-31',h:4,p:9};openPurse()"); t('讀回瓶數', state(), '50 4 9 0 0');
  r("W.wallet.kucha={c:50,d:'2026-12-31',h:-3,p:'x'};openPurse()"); t('亂寫的瓶數當 0', state(), '50 0 0 0 0');
  r("W.wallet.kucha={c:500,d:'2026-12-31',h:4,p:2};openPurse();W.made={};layout();S.x=344;S.y=400;tryOut('chair',2);put_down(true)"); await go('await line'); t('買家具時藥還在', JSON.stringify(JSON.parse(wallet() || '{}')), JSON.stringify({ c: 500 - r('GOODS.chair.p'), d: day, h: 4, p: 2 }));
  await go('await dye(F.fridge,3)'); t('換色時藥還在', /"h":4,"p":2/.test(wallet())); r('money=100;hurtAt=0;safe=0;hp=1;S.x=336;S.y=560;step()'); r(`hurt(${near});save(true)`); t('被打死時藥還在', r('S.z') && /"h":4,"p":2/.test(wallet())); r('S.z=false');
  t('說明有 4 和 5', r("GUIDE.filter(([k])=>k[0]===4||k[0]===5).map(([,f])=>f()).join()"), '喝野菜補汁（補藥），剩 4 瓶,喝爆氣辣湯（攻擊藥），剩 2 瓶'); t('別人看不到藥水', /flask|brew|"h"/.test(r('JSON.stringify(self(true))')), false);
  /* 頭旁邊的小瓶子：最後 5 秒會閃，開了減少動態效果就一直亮著 */
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const calm of [false, true]) {
    const h = load({ sources: load.scripts(html).map(f => ({ f, code: fs.readFileSync(path.join(root, f), 'utf8').replace(/^const REDUCED=.*$/m, `const REDUCED=${calm};`) })) }), name = calm ? '減少動態' : '一般';
    h.run("for(const k of KEYS)IMG[k]=FACE[k]=new Image;join('mama');flask.p=flask.h=1;hp=5;drink('h');drink('p');globalThis.seen=(from,to)=>{let on=0,off=0;const end=perk.brew,was=clock;for(clock=end-from;clock<end-to;clock+=1/30){let k=0;brewMark(cv,()=>{k++},0,0);k?on++:off++}clock=was;return[on>0,off>0].join()}");
    t(name + ' 碎片', h.run('fx.some(f=>f.c)'), !calm); t(name + ' 前 25 秒一直亮', h.run('seen(30,5.1)'), 'true,false'); t(name + ' 最後 5 秒', h.run('seen(4.9,0)'), calm ? 'true,false' : 'true,true'); t(name + ' 結束就不見', h.run('seen(-.1,-2)'), 'false,true');
  }
}
(async () => { for (const [n, f] of [['物品', items], ['升級', levels], ['藥水', potions]]) try { await f(); } catch (e) { bad++; console.log('✗ ' + n, e.stack.split('\n').slice(0, 4).join('\n')); } })().then(() => {
  console.log(`玩一輪 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
});
