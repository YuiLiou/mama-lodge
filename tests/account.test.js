/* 帳號：建立、登入、換人、好幾支手機一起玩。每支手機跑真正的網頁程式，連到自己開的暫時伺服器，不會動到試玩的存檔 */
'use strict';
const os = require('os'), path = require('path'), fs = require('fs'), { spawn } = require('child_process'), load = require('./game');
const PORT = 20000 + (process.pid + 7777) % 40000, DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mama-lodge-')), DB = path.join(DIR, 'world.json'), URL_ = 'http://127.0.0.1:' + PORT;
let bad = 0, n = 0; const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const rest = ms => new Promise(ok => setTimeout(ok, ms)), DAY = 864e5, now = Date.now();

/* ── 名字和密碼的規則：不用連線 ── */
{ const g = load(), r = c => g.run(c), of = s => { const v = JSON.parse(r(`JSON.stringify(accountOf(${JSON.stringify(s)}))`)); return v.why ? '✗' : v.k + ' ' + v.name; };
  for (const [s, want] of [['阿明', '@阿明 阿明'], ['LuLu', '@lulu LuLu'], ['  ＬｕＬｕ　', '@lulu LuLu'], ['lulu', '@lulu lulu'], ['馬馬', '@馬馬 馬馬'], ['A1', '@a1 A1'], ['７', '@7 7'], ['constructor', '✗'], ['字'.repeat(10), `@${'字'.repeat(10)} ${'字'.repeat(10)}`], ['hasOwn', '@hasown hasOwn'], ['系統小馬', '✗'], ['系統', '✗'], ['System', '✗'], ['大家', '✗'], ['你', '✗'], ['admin', '✗']]) t('帳號 ' + s, of(s), want);
  for (const s of ['', '   ', '　', '字'.repeat(11), 'a.b', 'a$b', 'a#b', 'a[b', 'a]b', 'a/b', 'a_b', 'a b', '阿 明', 'a\u0000b', 'a\nb', '__proto__', '😀', 'é', 'a@b', '@阿明', '<b>', '阿\u200b明', '%41']) t('不能用的帳號 ' + JSON.stringify(s), of(s), '✗');
  for (const [k, n, want] of [['@阿明', '阿明', '阿明（LuLu）'], ['@一二三四五六七', '一二三四五六七', '一二三四五六七（LuLu）'], ['@一二三四五六七八', '一二三四五六七八', '一二三四五六…（LuLu）'], ['@abcdefghij', 'abcdefghij', 'abcdefghij（LuLu）'], ['@lulu', 'lulu', 'lulu']]) t('頭上的名字 ' + k, r(`W.names['${k}']='${n}';P['${k}']={r:'lulu'};tagName('${k}')`), want);
  t('舊代號不是帳號', r("isAccount('mama')+' '+isWho('mama')+' '+isWho('constructor')+' '+isWho('__proto__')+' '+isAccount('@__proto__')+' '+isWho(5)+' '+isWho(undefined)"), 'false true false false false false false');
  for (const [s, ok] of [['', 0], ['   ', 0], ['abc', 0], ['abcd', 1], ['1234', 1], ['密碼密碼', 1], ['a'.repeat(30), 1], ['a'.repeat(31), 0], ['ａｂｃｄ', 1], [' ab ', 0]]) t('密碼 ' + s, r(`pinWhy(${JSON.stringify(s)})===''`), !!ok); }

/* ── 真的走一遍 ── 一開始就放一些改版前的資料，和幾個離開不同時間的帳號 */
const nap = (r, ago) => ({ x: 300, y: 420, d: 0, on: false, r, s: 1, at: now - ago });
const seed = { users: {}, db: { secret: { code: '2027' }, pins: { mama: '1234' }, members: {}, world: {
  people: { mama: { x: 336, y: 400, d: 0, on: false, s: 1, at: now - 1000 }, lulu: { x: 336, y: 400, d: 0, on: true, r: 'afu', s: 1, at: now }, '@昨天': nap('ange', 36e5 * 20), '@上週': nap('alu', DAY * 7), '@怪角色': nap('bob', 1000), '@BAD': nap('alu', 1000), '😀': nap('alu', 1000) },
  names: { '@昨天': '昨天', '@上週': '上週', '@怪角色': '怪角色' }, wallet: { mama: { c: 999, d: '2026-12-01' } }, levels: { mama: { x: 2100, a: 0, b: 0, c: 0 } },
  made: { mold1: { t: 'chair', c: 1, k: 'mama', x: 12, y: 24, px: 12, py: 24, by: 'lulu', at: now - DAY } }, land: { '3_50': { x: 3, y: 50, t: 10, by: 'mama', at: 1 } }, notes: { nold1: { k: 'lulu', text: '舊字條', x: 21, y: 26, at: now - 5000 } }, chat: { cold1: { k: 'afu', text: '舊的話', at: now - 5000 } }, msgs: { mama: '以前的留言' } } } };
fs.writeFileSync(DB, JSON.stringify(seed));
const server = spawn(process.execPath, [path.join(__dirname, '../tools/serve.js')], { env: { ...process.env, PORT, LODGE_DB: DB }, stdio: ['ignore', 'pipe', 'inherit'] });
const phones = [];
/* 一支手機：phone 是它記住的東西，重新整理就是用同一個 phone 再開一次 */
function open(phone = {}, opt = {}) { const g = load({ live: URL_, phone, ...opt }), r = c => g.run(c); phones.push(g);
  const until = async (code, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await rest(15)) if (r(code)) return true; return false; };
  const send = async () => { r("globalThis.did=false;Promise.resolve($('form').onsubmit({preventDefault(){}})).then(()=>did=true)"); await until("did||doorStep==='role'&&!doorBusy||playing"); };
  const fill = (code, account, pin) => r(`$('code').value=${JSON.stringify(code)};$('account').value=${JSON.stringify(account)};$('pin').value=${JSON.stringify(pin)}`);
  const own = { g, r, until, send, fill, err: () => r("$('err').textContent"), ready: () => until("$('wait').hidden||playing"),
    login: async (code, account, pin) => { fill(code, account, pin); await send(); },
    /* 建立帳號、選角色、進遊戲 */
    birth: async (account, pin, role) => { await own.ready(); await own.login('2027', account, pin); r(`$('pinAgain').value=${JSON.stringify(pin)}`); await send(); r(`choose('${role}');$('form').onsubmit({preventDefault(){}})`); return until('playing'); },
    reload: () => { g.close(); return open(phone, opt); }, off: () => { r('away()'); g.close(); } };
  return own; }
const file = () => JSON.parse(fs.readFileSync(DB, 'utf8')).db;

(async () => {
  await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', () => no(new Error('伺服器沒有開起來'))); });
  /* 第一次來 */
  const phoneA = {}; let a = open(phoneA); await a.ready(); t('第一次來看到登入畫面', a.r("doorStep+' '+$('localHint').hidden+' '+homeBox.hidden"), 'in false true');
  for (const [c, k, p, want] of [['', '阿明', 'secret1', '還沒填房間密碼'], ['2027', '', 'secret1', '還沒填帳號'], ['2027', '阿明', '', '還沒填密碼'], ['2027', '阿明', 'abc', '密碼至少要 4 個字'], ['2027', '系統', 'secret1', '「系統」會讓人誤會，請換一個帳號']]) { await a.login(c, k, p); t('提醒 ' + want, a.err(), want); }
  await a.login('2028', ' 阿明 ', 'secret1'); t('房間密碼錯', a.err().startsWith('房間密碼不對') && a.r("doorStep+$('code').value+$('account').value+$('pin').value"), 'in2028 阿明 secret1'); t('沒有說帳號在不在', /阿明/.test(a.err()), false);
  await a.login('2027', ' 阿明 ', 'secret1'); t('問要不要建立', a.r("doorStep+$('newTitle').textContent+$('enter').textContent"), 'new沒有「阿明」這個帳號，要建立嗎？建立「阿明」'); await rest(250); t('還沒確認就不建立', '@阿明' in file().pins, false);
  a.r("$('pinAgain').value='secret2'"); await a.send(); t('兩次密碼不一樣', a.err().startsWith('兩次的密碼不一樣') && a.r('doorStep'), 'new');
  a.r("$('doorBack').onclick()"); t('回去改，填的都還在', a.r("doorStep+$('code').value+$('pin').value"), 'in2027secret1'); await a.send(); a.r("$('pinAgain').value='secret1'"); await a.send();
  t('選第一個角色', a.r("doorStep+$('roleTitle').textContent+playing+$('enter').disabled"), 'role阿明，選一個角色開始玩falsetrue');
  /* 還沒選就重新整理：帳號已經有了，繼續選 */
  a = a.reload(); await a.until("doorStep==='role'"); t('沒選就重新整理，繼續選', a.r("me+doorStep+playing"), '@阿明rolefalse'); a.r("choose('lulu');$('form').onsubmit({preventDefault(){}})"); t('進遊戲', await a.until('playing')); await a.until("W.people[me]&&W.people[me].r");
  t('頭上的名字', a.r('render(),TAG[me].firstElementChild.textContent||TAG[me].textContent'), '阿明（LuLu）Lv.1'); t('起始金', a.r('money'), 100); t('角色存到雲端', a.r('W.people[me].r'), 'lulu');
  await rest(300); { const d = file(), all = JSON.stringify(d) + JSON.stringify(phoneA); t('密碼沒有明文', all.includes('secret1'), false); t('存的是 64 個字', /^[0-9a-f]{64}$/.test(d.pins['@阿明'])); t('手機沒有記房間密碼', JSON.stringify(phoneA).includes('2027'), false); t('手機沒有記算好的密碼', JSON.stringify(phoneA).includes(d.pins['@阿明']), false); }

  /* 舊資料：看得到、顯示原來的角色名，但是人不會出現 */
  t('舊的人不在地上也不在名單', a.r("crew().sort().join()"), ['@阿明', '@怪角色', '@昨天'].sort().join()); t('怪角色也畫得出來', a.r("roleOf('@怪角色')"), 'kucha'); t('很久沒來的只算人數', a.r("teamList();$('folk').children.at(-1).textContent"), '還有 1 個人最近沒有來');
  t('舊家具的說明', a.r("openItem(F.mold1);JSON.stringify($('item').children.length)+nick(F.mold1.k)").endsWith('馬馬')); t('舊家具可以收起來', a.r("shared(F.mold1)+' '+ITEM.find(q=>q.order===40).label(F.mold1)"), 'true 收進倉庫');
  a.r("$('item').close();globalThis.did=false;stash(F.mold1).then(()=>did=true)"); await a.until('did'); await a.until('F.mold1.gone'); t('收起來了，沒有刪掉', a.r("F.mold1.gone+' '+FURN.includes(F.mold1)+' '+W.made.mold1.k"), 'true false mama'); t('收舊家具不會拿到錢', a.r('money'), 100);
  t('倉庫看得到', a.r("[...BASICS,...Object.values(F).filter(f=>f.made)].filter(f=>f.gone).some(f=>f.id==='mold1')")); t('舊房子還在，寫舊名字', a.r("landWho(W.land['3_50'].by)+built[at(3,50)]"), '馬馬11'); t('舊的話', a.r('nick(W.chat.cold1.k)'), '阿甫'); t('畫面沒壞', a.r('update(1/30);render();true'));

  /* 重新整理直接進遊戲；回首頁再繼續 */
  a = a.reload(); t('重新整理直接進遊戲', await a.until('playing')); t('還是同一個人', a.r('me+roleOf(me)+nick(me)'), '@阿明lulu阿明');
  a.r('store.set({home:true})'); a = a.reload(); await a.ready(); t('首頁有繼續', a.r("playing+homeOn.children[1].textContent+homeBox.hidden"), 'false用阿明繼續false'); a.r('homeOn.onclick()'); t('按下去就進遊戲', await a.until('playing'));

  /* 第二支手機：密碼錯、正確、寫法不同 */
  const phoneB = {}; let b = open(phoneB); await b.ready(); await b.login('2027', '阿明', 'wrong1'); t('帳號有人用但密碼錯', b.err().startsWith('「阿明」已經有人用了，但是密碼不對')); t('沒有清掉填的', b.r("$('code').value+$('account').value+$('pin').value"), '2027阿明wrong1'); t('沒進去', b.r('playing'), false);
  t('進去', await b.birth('LuLu', '密碼密碼', 'mama')); t('別人看得到帳號和角色', await a.until("P['@lulu']&&nameOf('@lulu')==='LuLu（馬馬）'")); t('互相看得到', await b.until("P['@阿明']&&here('@阿明')&&nameOf('@阿明')==='阿明（LuLu）'"));
  /* 兩個分頁都開著時，手機上存的登入失敗也不影響原本的 */
  { const uid = b.r('auth.uid'); b.r("globalThis.did='';knock('2027','@阿明','0'.repeat(64)).then(v=>did=v)"); await b.until('did'); t('登入別人失敗', b.r('did'), 'pin'); b.r("globalThis.did='';put('world/msgs/@lulu','嗨').then(()=>did='ok',e=>did='no')"); await b.until('did'); t('失敗不影響現在的帳號', b.r('did') + (uid === b.r('auth.uid')), 'oktrue'); b.r("globalThis.did='';put('world/msgs/@阿明','冒名').then(()=>did='ok',e=>did='no')"); await b.until('did'); t('不能冒名', b.r('did'), 'no'); }
  /* 沒有 crypto.subtle 的手機用同一個帳號 */
  { const c = open({}, { plain: true }); await c.ready(); await c.login('2027', 'ＬＵＬＵ', '密碼密碼'); t('區網網址也登得進去', c.r("playing+me+nick(me)+roleOf(me)"), 'true@luluLuLumama'); t('同一個帳號只能在一個地方玩', await b.until("$('kicked').open&&!playing")); c.off(); }
  b = b.reload(); t('在這裡繼續', await b.until('playing'));

  /* 中文帳號玩一輪：買家具、搬、蓋房子、聊天、換角色、升級 */
  { const go = async (name, code, wait) => { a.r(code); t(name, await a.until(wait)); };
    a.r("money=900;save(true)"); await a.until('W.wallet[me]&&W.wallet[me].c===900'); a.r('S.x=20*T+8;S.y=24*T+8;near=null');
    a.r("pay(30,{'made/mtest1':{t:'chair',c:1,k:me,x:20,y:25,px:20,py:25,by:me,at:NOW}})"); t('買家具', await a.until("F.mtest1&&F.mtest1.k==='@阿明'")); t('對方看得到是誰的', await b.until("F.mtest1&&nick(F.mtest1.k)==='阿明'")); t('對方不能銷毀也不能收', b.r("shared(F.mtest1)+(ITEM.find(q=>q.order===40).label(F.mtest1)||'沒有')"), 'false沒有');
    b.r("globalThis.did='';saveItem(F.mtest1,{...W.made.mtest1,x:21,y:25,px:20,py:25,by:me,at:srv()}).then(v=>did=String(v))"); await b.until('did'); t('別人搬得動', await a.until('F.mtest1.x===21')); t('動態寫帳號', a.r("W.made.mtest1.by"), '@lulu');
    await go('蓋房子', "commit({'land/10_52':{x:10,y:52,t:10,by:me,at:NOW}})", "built[at(10,52)]===11"); t('對方看得到蓋的人', await b.until("W.land['10_52']&&landWho(W.land['10_52'].by)==='阿明'"));
    a.r("$('chatText').value='大家好'"); a.r("commit({'chat/ctest1':{k:me,text:'大家好',at:NOW}})"); t('頻道', await b.until("W.chat.ctest1&&nick(W.chat.ctest1.k)==='阿明'&&!!BUB['@阿明']"));
    await go('換角色', "changeRole('afu')", "W.people[me].r==='afu'"); t('對方看到換角色', await b.until("nameOf('@阿明')==='阿明（阿甫）'")); t('對方看到的招式是新角色', b.r("shine('@阿明',1);!!aura[auraId('@阿明',0)]||!!aura[auraId('@阿明',1)]"));
    a.r("mine('afu').more=65;saveAllLevels()"); t('經驗存在帳號和角色', await a.until("W.levels['@阿明_afu']&&W.levels['@阿明_afu'].x===65")); t('別的角色不受影響', a.r("levelOf(me,'lulu')"), 1);
    a = a.reload(); await a.until('playing'); t('重新整理都還在', a.r("roleOf(me)+money+levelOf(me)+F.mtest1.x"), 'afu870' + a.r('levelOf(me)') + '21'); }
  /* 換帳號：錢和等級分開，再換回來都在 */
  { a.r('store.set({home:true})'); a = a.reload(); await a.ready(); t('換帳號', await a.birth('小新2', 'secret1', 'ange')); t('新帳號從頭開始', a.r("money+' '+levelOf(me)+' '+nameOf(me)"), '100 1 小新2（安哥）'.replace('安哥', a.r('CAST.ange.n')));
    a.r('away();store.set({home:true})'); await rest(60); a = a.reload(); await a.ready(); t('首頁改成新的帳號', a.r('homeOn.children[1].textContent'), '用小新2繼續'); await a.login('2027', '阿明', 'secret9'); t('密碼打錯', a.err().includes('密碼不對')); t('還可以用原本的繼續', a.r('store.get().k'), '@小新2'); await a.login('2027', '阿明', 'secret1'); t('換回來', a.r("playing+me+money+roleOf(me)"), 'true@阿明870afu'); }

  /* 兩支手機同時建立同一個帳號 */
  { const two = [open(), open()]; await Promise.all(two.map(q => q.ready())); await Promise.all(two.map((q, i) => q.login('2027', '搶手', 'secret' + i))); two.forEach((q, i) => q.r(`$('pinAgain').value='secret${i}'`)); t('都看到要建立', two.map(q => q.r('doorStep')).join(), 'new,new'); await Promise.all(two.map(q => q.send())); const step = two.map(q => q.r('doorStep')); t('只有一個人搶到', step.slice().sort().join(), 'in,role'); const lose = two[step.indexOf('in')]; t('另一個人請他換', lose.err(), '剛剛有人先用了「搶手」，請換一個帳號。'); two.forEach(q => q.g.close()); }
  /* 連不上 */
  { const c = open(); await c.ready(); c.r("fetch=async()=>{throw new TypeError('x')};auth.token='';"); await c.login('2027', '阿明', 'secret1'); t('連不上', c.err() + c.r("$('pin').value+doorBusy"), '連不上民宿，請檢查網路後再試一次。secret1false'); c.g.close(); }
  /* 改版前登入過的手機 */
  { const c = open({ lodge: JSON.stringify({ k: 'mama', r: 'nothing' }) }); await c.ready(); t('舊手機要重新登入', c.r("doorStep+playing+homeBox.hidden"), 'infalsetrue'); c.g.close(); }

  /* 20 個人同時在線 */
  { const names = 'kucha,mama,gage,alu,zirou,ange,huajiang,lulu,guagua,jincheng,afu'.split(','), more = Array.from({ length: 18 }, () => open()); const ok = await Promise.all(more.map((q, i) => q.birth('玩家' + (i + 1), 'secret1', names[i % 11]))); t('18 個人都進來', ok.every(Boolean)); t('大家都在', await a.until('crew().filter(here).length===20', 12000)); a.r("$('here').children=[];rolled='';roll();for(const k of crew())P[k].x=S.x;update(1/30);render();teamList()"); t('線上人數', a.r("$('here').children[0].textContent"), '線上 20'); t('20 個人傳得慢一點', a.r('gap()'), 1500); t('名單列出每個人', a.r("$('folk').children.length>=20")); t('自己排第一', a.r("$('folk').children[0]!==undefined&&crew().filter(here).sort((a,b)=>(b===me)-(a===me))[0]===me"));
    more[0].off(); t('離開就躺下', await a.until("P['@玩家1']&&!here('@玩家1')")); }
  /* 地上最多躺 12 個人 */
  a.r("for(let i=0;i<30;i++)W.people['@睡'+i]={x:300,y:400,d:0,on:false,r:'afu',s:1,at:srv()-i*60000};settle()"); t('躺著的最多 12 個', a.r("crew().filter(k=>!here(k)).length"), 12); t('留最近離開的', a.r("!!P['@睡0']&&!P['@睡29']")); a.r("for(let i=0;i<30;i++)delete W.people['@睡'+i];settle()"); t('走掉就清掉', a.r("crew().some(k=>k.startsWith('@睡'))"), false);
  console.log(`帳號 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { phones.forEach(g => g.close()); server.kill(); });
