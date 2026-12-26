/* 小案件：每一題都只有一個答案、一個人從頭解到尾、家具被收走、跨過半夜、重新整理、告訴大家。用法看 tests/game.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const MORE = `for(const k of KEYS)IMG[k]=FACE[k]=new Image;var btns=e=>e.children.flatMap(c=>c&&c.tagName==='BUTTON'?[c]:c&&c.children?btns(c):[]),txt=b=>(b.textContent||'')+b.children.map(c=>typeof c==='string'?c:c?txt(c):'').join('');
  var btn=s=>btns($('caseBody')).concat(btns($('caseActs'))).find(b=>txt(b).includes(s)),page=()=>txt($('caseTitle'))+txt($('caseBody')),acts=()=>btns($('caseActs')).map(txt).join();
  var label=id=>caseTask(F[id])?.t||'',use=id=>{$('case').close();openItem(F[id]);btns($('itemActs')).find(b=>txt(b)===label(id)).onclick()};
  var truth=()=>caseMake(caseNow().n),right=()=>{const q=truth();return caseAnswer(q.who,q.hour,q.mark)};`;
/* 一支手機，phone 傳同一個就是重新整理 */
const fresh = (role = 'lulu', who = '@阿明', phone = {}, o = {}) => { const g = load({ phone, ...o }), r = c => g.run(c); r(`${MORE};clockAt=1;join('${role}','${who}');S.x=24*T;S.y=9*T;step(3)`); g.writes.length = 0; return { g, r }; };
const ids = ['fridge', 'deck', 'plant1', 'shoes', 'sofa'], solve = r => { r("use('buffet')"); ids.forEach(id => r(`use('${id}')`)); r("$('case').close();use('buffet')"); };

(async () => {
  /* ── 題目 ── 答案只用五條線索的文字推出來，不看 caseMake 的 who */
  { const { r } = fresh(), all = JSON.parse(r("JSON.stringify([...Array(CASE_ALL)].map((_,n)=>{const q=caseMake(n);return{who:q.who,say:CASE_IDS.map(id=>caseClue(id,q))}}))")), names = JSON.parse(r('JSON.stringify(CASE_WHO.map(k=>CAST[k].n))')), count = [0, 0, 0, 0];
    const wrong = all.filter(({ who, say: [ice, deck, plant, shoes] }) => { const [nine, ten] = deck.split('十點換成'), [sock, slip] = shoes.split('的拖鞋被雪弄濕').map((s, i) => i ? s.split('整晚只穿襪子。')[1] : s);
      const out = ice.includes('九點') ? nine : ten, wear = plant.includes('襪子') ? sock : slip, left = names.filter(k => !out.includes(k) && wear.includes(k)), one = names.filter(k => !out.includes(k)), two = names.filter(k => wear.includes(k));
      count[who]++; return left.length !== 1 || left[0] !== names[who] || one.length !== 2 || two.length !== 2; });
    t('384 題都只有一個答案，少一組線索就剩兩個人', wrong.length, 0); t('每個人當犯人的次數一樣', count.join(), '96,96,96,96'); t('線索沒有漏填的字', all.flatMap(q => q.say).filter(s => /[{}]|undefined/.test(s) || !s).length, 0);
    t('題目都不一樣', new Set(all.map(q => q.say.join())).size, 384); t('384 天不重複', r('new Set([...Array(CASE_ALL)].map((_,d)=>caseNo(d))).size'), 384);
    t('連兩天同一個犯人不超過三成', r('[...Array(CASE_ALL)].filter((_,d)=>caseMake(caseNo(d)).who===caseMake(caseNo(d+1)).who).length') < 384 * .3);
    t('任何兩週都至少有三個人當過犯人', r('[...Array(CASE_ALL)].every((_,d)=>new Set([...Array(14)].map((_,i)=>caseMake(caseNo(d+i)).who)).size>=3)'));
    const words = r('JSON.stringify([CASE_FOLK,CASE_CLUE,CASE_LULU,CASE_DESK,CASE_RANK,CASE_TELL])'); t('不推測性別', /[他她]/.test(words.replace(/其他/g, '')), false);
    t('LuLu 說吾', /我/.test(r("Object.entries(CASE_LULU).filter(([k])=>k!=='self').flatMap(q=>q[1]).join()")), false); }

  /* ── 一個人從頭解到尾 ── */
  { const { g, r } = fresh(); t('還沒接案', r('caseNow()'), null); t('只有派對餐桌能接案', r("FURN.filter(f=>caseTask(f)).map(f=>f.id).join()"), 'buffet'); t('左上角沒有線索本', r("$('caseBtn').hidden"));
    r("use('buffet')"); t('LuLu 說明案情', r("$('case').open") && r('page()').includes('不見了')); t('方向鍵可以選', r("MENUS.includes('case')")); r("$('case').close();step(2)");
    t('左上角出現線索本', r("$('caseBtn').hidden+$('caseBtn').textContent"), 'false線索本 0／5'); t('五件家具都能問', r("FURN.filter(f=>caseTask(f)?.id).map(f=>f.id).sort().join()"), [...ids].sort().join());
    r("$('caseBtn').onclick()"); t('線索不到齊不能回答', r("btn('線索到齊').disabled")); r("btn('給我提示').onclick()"); t('提示說在哪裡', r("$('caseNote').textContent"), 'LuLu：汝還沒去問「冰箱」，就在廚房。'); t('按了沒有用', r('right()'), '');
    for (const id of ids) { r(`use('${id}')`); t(id + '說出線索', r('page()').includes(r(`caseClue('${id}',truth())`))); t(id + '問過就沒了', r(`label('${id}')`), ''); }
    t('都問完了', r('page()').includes('線索都到齊了')); r("btn('打開線索本').onclick()"); t('線索本有五條', r('CASE_IDS.every(id=>page().includes(caseClue(id,truth())))'));
    r("btn('給我提示').onclick()"); const h1 = r("$('caseNote').textContent"); r("btn('給我提示').onclick()"); t('兩個提示', h1.includes('冰箱') && r("$('caseNote').textContent").includes('盆栽'));
    r("btn('劃掉').onclick()"); t('劃掉', r('caseNow().off.join()+page().includes("晉丞")'), '0true'); r("btn('放回來').onclick()"); t('放回來', r('caseNow().off.join()'), ''); r("btn('劃掉').onclick();btn('說出答案').onclick()");
    t('沒選完不能送出', r("btn('還有 3 題沒選').disabled")); r("{const q=truth();btns($('caseBody'))[q.who].onclick();btns($('caseBody'))[4+q.hour].onclick()}"); t('還少一題', r("btn('還有 1 題沒選').disabled")); r("btns($('caseBody'))[6+1-truth().mark].onclick()"); t('選完可以送出', r("btn('就是這樣').disabled"), false);
    r("btn('就是這樣').onclick()"); t('人對，腳印錯：像用猜的', r("$('caseNote').textContent").includes('用猜的') && !r('caseNow().done'));
    r('{const q=truth(),x=q.out[q.hour][0];caseAnswer(x,q.hour,q.mark)}'); t('那時候在露台', r("$('caseNote').textContent").includes('正在露台喝紅茶'));
    r("btns($('caseBody'))[6+truth().mark].onclick();btn('就是這樣').onclick()"); t('破案', r("page().includes('破案了')&&page().includes(CASE_FOLK[CASE_WHO[truth().who]].own)")); t('錯兩次的稱號', r('page()').includes('路過的熱心民眾')); t('說明沙發的八卦', r('page().includes(CASE_FOLK[CASE_WHO[truth().odd]].why)'));
    t('從頭到尾沒有傳任何東西', g.writes.filter(([p]) => !/^world\/people/.test(p)).length, 0); t('沒有給錢', r('money'), r('purse().c'));
    r("$('case').close();step(2)"); t('破案後收起來', r("$('caseBtn').hidden+label('buffet')+FURN.filter(f=>caseTask(f)).length"), 'true看今天的案件1');
    /* 告訴大家 */
    r("use('buffet')"); await r("btn('告訴大家').onclick()"); const chat = g.writes.filter(([p]) => /chat\//.test(p)); t('頻道一則訊息', chat.length, 1); t('LuLu 說吾，不說出犯人', chat[0][1].text, '吾破了甜甜圈失竊案，稱號是路過的熱心民眾！'); t('只能說一次', r("btn('告訴大家了').disabled")); await r('caseTell()'); t('不會重複', g.writes.filter(([p]) => /chat\//.test(p)).length, 1); }
  { const { r } = fresh('mama'); solve(r); t('第一次就對', r('right()+caseRank(caseNow())'), 'win名偵探'); r('commit=async()=>{throw 1}'); t('沒送出', await r('caseTell()'), false); t('可以再試', r("$('caseNote').textContent.includes('沒有送出')&&!btn('告訴大家').disabled&&!Object.keys(W.chat).length")); r('online=false'); await r('caseTell()'); t('斷線時先不送', r("$('caseNote').textContent").includes('連線中斷')); }
  { const { r } = fresh('mama'); solve(r); r('{const q=truth(),x=[0,1,2,3].find(i=>i!==q.who&&!q.out[q.hour].includes(i));caseAnswer(x,q.hour,q.mark)}'); t('腳印不合', /且慢。地上的是(襪子印，.*穿著拖鞋|拖鞋印，.*穿著襪子)/.test(r("$('caseNote').textContent"))); t('第二次答對', r('right()+caseRank(caseNow())'), 'win見習偵探'); }

  /* ── 帳號和角色 ── */
  { const { r } = fresh('guagua', '@小美', {}, { search: '?case=0' }); t('網址固定題目', r("use('buffet');caseNow().n"), 0); r("$('case').close();caseOpen()"); t('線索本標出自己', r('page()').includes('呱呱（這是你）')); r("$('case').close()");
    r('caseFix([...Array(CASE_ALL).keys()].find(n=>CASE_WHO[caseMake(n).who]==="guagua"))'); solve(r); r('right()'); t('犯人是自己的角色', r('page()').includes('那不就是我嗎')); }
  { const { r } = fresh('mama', '@小美', {}, { search: '?case=5', host: 'yuiliou.github.io' }); t('正式網站不能固定題目', r('caseFixed'), null); }
  { const phone = {}, a = fresh('lulu', '@阿明', phone); a.r("use('buffet');use('fridge');use('sofa');caseNow().off.push(2);caseSave()"); const b = fresh('afu', '@阿明', phone);
    t('重新整理、換角色，進度還在', b.r('caseNow().got.join()+caseNow().off.join()'), 'fridge,sofa2'); t('LuLu 是內心的聲音', a.r("$('case').close();caseGo('open');page()").includes('內心的聲音') && !b.r("caseGo('open');page()").includes('內心')); const c = fresh('lulu', '@小美', phone); t('別的帳號從頭開始', c.r('caseNow()'), null); t('同一天同一題', c.r("use('buffet');caseNow().n"), a.r('caseNow().n')); t('不會蓋掉別人的', fresh('lulu', '@阿明', phone).r('caseNow().got.length'), 2); }
  for (const [name, v] of [['字', '"壞掉"'], ['少欄位', '{d:1}'], ['超出範圍', '{d:1,n:999,got:["fridge"]}']]) { const { r } = fresh('lulu', '@阿明', { lodge: `{"case":{"@阿明":${JSON.stringify(eval('(' + v + ')'))}}}` }); t('壞掉的進度當成沒有：' + name, r('caseNow()'), null); }
  { const { r } = fresh('lulu', '@阿明', { lodge: '{"case":{"@阿明":{"d":1,"n":3,"got":"x","off":[9,"a"],"miss":"q"}}}' }); t('欄位壞掉就用空的', r('JSON.stringify(caseNow())'), '{"d":1,"n":3,"got":[],"off":[],"miss":0,"done":false,"told":false}'); }

  /* ── 換日 ── */
  { const { r } = fresh(), H = 36e5, d = r('caseDay()'); r(`pass(${H}*(24-(srv()/${H}+8)%24)-1000)`); t('台灣時間半夜前是同一天', r('caseDay()'), d); r("use('buffet');use('fridge')"); r('pass(2000)'); t('半夜換一天', r('caseDay()'), d + 1); t('沒解完的繼續解', r('caseNow().got.length+" "+caseNow().d'), '1 ' + d);
    ids.slice(1).forEach(id => r(`use('${id}')`)); r('right()'); t('解完就換今天的', r("caseNow()+label('buffet')"), 'null調查甜甜圈失竊案'); r("$('case').close();use('buffet')"); t('新的一題', r('caseNow().d+" "+caseNow().n'), `${d + 1} ${(d + 1) * 155 % 384}`); }
  { const { r } = fresh(); r('clockAt=0'); t('還沒對時不能接案', r("caseTask(F.buffet)"), null); }

  /* ── 家具不見了 ── */
  { const { r } = fresh(), gone = id => `W.items.${id}={x:F.${id}.x,y:F.${id}.y,px:0,py:0,by:me,at:1,gone:true};`; r(['buffet', ...ids].map(gone).join('') + 'layout();step(2)'); t('都收起來了', r("['buffet',...CASE_IDS].some(id=>FURN.includes(F[id]))"), false);
    t('櫃檯能接案', r("label('reception')"), '調查甜甜圈失竊案'); r("$('item').close();counterMenu();btns($('itemActs')).find(b=>txt(b)==='調查甜甜圈失竊案').onclick()"); t('從櫃檯的選單接案', r("$('case').open&&!!caseNow()")); r("caseGo('book');btn('給我提示').onclick()"); t('提示去櫃檯', r("$('caseNote').textContent").includes('「冰箱」不在民宿裡了'));
    for (const id of ids) { r("use('reception')"); t('櫃檯轉述' + id, r('page()').includes(r(`F.${id}.n`) + '搬走之前') && r(`caseNow().got.includes('${id}')`)); } r("$('case').close();use('reception')"); t('還是能破案', r('page()').includes('嫌疑人') && r('right()'), 'win'); }
  { const { r } = fresh(); r("use('buffet');$('case').close();W.items.shoes={x:10,y:50,px:0,py:0,by:me,at:1};layout()"); t('搬到空地的也由櫃檯轉述', r("caseSpot('shoes').id+label('shoes')+label('reception')"), 'reception調查'); }
  { const { r } = fresh(); r("W.items.reception={x:10,y:50,px:0,py:0,by:me,at:1};W.items.buffet={x:1,y:1,px:0,py:0,by:me,at:1,gone:true};layout();counterMenu()"); t('櫃檯也不在時，問櫃檯人員', r("btns($('itemActs')).map(txt).join()"), '買東西,聊聊,調查甜甜圈失竊案'); }

  /* ── 不打擾別的功能 ── */
  { const { r } = fresh(); r("use('buffet');$('case').close();S.y=33*T;S.x=21*T;step(2)"); t('在院子時收起來', r("$('caseBtn').hidden")); r('S.x=24*T;S.y=9*T;step(2)'); t('回來又出現', r("$('caseBtn').hidden"), false); r("S.z=true;deadAt=clock;step(1);$('caseBtn').onclick()"); t('倒下時打不開', r("$('case').open"), false); }
  { const { r } = fresh(); r("use('buffet');$('case').close();tryOut('chair',2);caseOpen()"); t('搬東西時打不開', r("$('case').open"), false); }
  console.log(bad ? `小案件 ${bad}/${n} 沒過` : `小案件 ${n} 項全過`); process.exitCode = bad ? 1 : 0;
})();
