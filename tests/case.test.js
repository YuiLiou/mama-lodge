/* 小案件：每一題都只有一個答案、一個人從頭解到尾、每個人不同題、倒數三分鐘、分享、NPC 站的位置、一次說一句、家具被收走、重新整理、在頻道說。用法看 tests/game.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const MORE = `for(const k of KEYS)IMG[k]=FACE[k]=new Image;var btns=e=>e.children.flatMap(c=>c&&c.tagName==='BUTTON'?[c]:c&&c.children?btns(c):[]),txt=b=>(b.textContent||'')+b.children.map(c=>typeof c==='string'?c:c?txt(c):'').join('');
  var btn=s=>btns($('caseBody')).concat(btns($('caseActs'))).find(b=>txt(b).includes(s)),page=()=>txt($('caseTitle'))+txt($('caseBody')),acts=()=>btns($('caseActs')).map(txt).join();
  var label=id=>isRole(id)?(caseMan('~'+id)?caseManTask(id).word:''):caseItem(F[id])?.[0]||'';
  /* 對話框：said 記下這一段每一句；hear 一直按到說完，中間每一句都要跑完才換 */
  var said=[],talkNow=()=>npcTalk?$('npcName').textContent+'：'+$('npcText').textContent+$('npcRest').textContent:'',hear=()=>{said=[];while(npcTalk){said.push(talkNow());npcNext();npcNext()}return said.join('')},heard1=s=>said.map(l=>l.slice(l.indexOf('：')+1)).join('').includes(s);
  /* 真的走到旁邊再按：NPC 站在正下方，家具打開物品選單。LuLu 接案時會先問要調查哪一件（last-hour.js），選甜甜圈 */
  var use=id=>{hear();$('case').close();$('item').close();if(isRole(id)){const m=caseMan('~'+id),x=S.x,y=S.y;S.x=m.x;S.y=m.y+12;S.dir=3;step(1);const q=near;S.x=x;S.y=y;if(q?.npc!==id)throw Error('按不到 '+id);q.use();if($('eve').open){step(10);btns($('eveBody')).find(b=>txt(b).includes(CASE_NAME)).onclick()}}else{openItem(F[id]);btns($('itemActs')).find(b=>txt(b)===label(id)).onclick()}};
  var ask=id=>{use(id);return hear()};
  var truth=()=>caseMake(caseNow().n),right=()=>{const q=truth();return caseAnswer(q.who,q.hour,q.mark)};`;
/* 一支手機，phone 傳同一個就是重新整理 */
const fresh = (role = 'lulu', who = '@阿明', phone = {}, o = {}) => { const g = load({ phone, ...o }), r = c => g.run(c); r(`${MORE};join('${role}','${who}');S.x=24*T;S.y=9*T;step(3)`); g.writes.length = 0; return { g, r }; };
const ids = ['kucha', 'jincheng', 'huajiang', 'guagua', 'afu', 'plant1', 'shoes', 'zirou'], things = ['plant1', 'shoes'], solve = r => { r("ask('lulu')"); ids.forEach(id => r(`ask('${id}')`)); r("$('case').close();use('lulu')"); };

(async () => {
  /* ── 題目 ── 答案只用線索的文字推出來，不看 caseMake 的 who */
  { const { r } = fresh(), all = JSON.parse(r("JSON.stringify([...Array(CASE_ALL)].map((_,n)=>{const q=caseMake(n);return{who:q.who,say:Object.fromEntries(CASE_IDS.map(id=>[id,caseClue(id,q)]))}}))")), names = JSON.parse(r('JSON.stringify(CASE_WHO.map(k=>CAST[k].n))')), count = [0, 0, 0, 0], who4 = ['jincheng', 'huajiang', 'guagua', 'afu'];
    const teas = who4.map(id => all.map(q => /([九十]點)[^。]*?跟(..)在露台/.exec(q.say[id]))); t('每個人的證詞都說了幾點、和誰', teas.flat().every(Boolean)); t('證詞對得起來', all.every((_, n) => who4.every((_, i) => { const j = names.indexOf(teas[i][n][2]); return j >= 0 && j !== i && teas[j][n][2] === names[i] && teas[j][n][1] === teas[i][n][1]; })));
    const wrong = all.filter(({ who, say }, n) => { const hour = say.kucha.includes('九點') ? '九點' : '十點', [sock, slip] = say.shoes.split('只能穿襪子');
      const wear = say.plant1.includes('襪子') ? sock : slip, one = names.filter((_, i) => teas[i][n][1] !== hour), two = names.filter(k => wear.includes(k)), left = one.filter(k => two.includes(k));
      count[who]++; return left.length !== 1 || left[0] !== names[who] || one.length !== 2 || two.length !== 2; });
    t('384 題都只有一個答案，少一組線索就剩兩個人', wrong.length, 0); t('每個人當犯人的次數一樣', count.join(), '96,96,96,96'); t('線索沒有漏填的字', all.flatMap(q => Object.values(q.say)).filter(s => /[{}]|undefined/.test(s) || !s).length, 0);
    t('題目都不一樣', new Set(all.map(q => Object.values(q.say).join())).size, 384); r('var next=n=>(n+CASE_STEP)%CASE_ALL'); t('再接 384 次才會重複', r('{const a=new Set;for(let n=7,i=0;i<CASE_ALL;i++){a.add(n);n=next(n)}a.size}'), 384);
    t('連兩案同一個犯人不超過三成', r('[...Array(CASE_ALL)].filter((_,n)=>caseMake(n).who===caseMake(next(n)).who).length') < 384 * .3);
    const words = r('JSON.stringify([CASE_FOLK,CASE_SEEN,CASE_TRACE,CASE_LULU,CASE_TWIN,CASE_RANK,CASE_WRONG,CASE_LATE,CASE_TELL])'); t('不推測性別', /[他她]/.test(words.replace(/其他/g, '')), false);
    t('LuLu 說吾', /我/.test(r("Object.entries(CASE_LULU).filter(([k])=>k!=='self').flatMap(q=>q[1]).join()")), false); }

  /* ── 一個人從頭解到尾 ── */
  { const { g, r } = fresh(); t('還沒接案', r('caseNow()'), null); t('只有派對餐桌能接案', r("FURN.filter(f=>caseItem(f)).map(f=>f.id).join()"), 'buffet'); t('左上角沒有線索本', r("$('caseBtn').hidden"));
    t('接案前只有 LuLu 在', r("caseMen().map(m=>m.r).join()+label('lulu')"), 'lulu接案');
    r("use('lulu')"); t('LuLu 說明案情，一次一句', r("$('npcTalk').open&&!$('case').open&&talkNow()"), 'LuLu的分身：吾以闇影之眼看見……派對餐桌上的最後一塊小米甜甜圈，不見了。'); r('hear()'); t('全部說完', r("CASE_LULU.open.every(heard1)&&said.length>=9&&!$('npcTalk').open")); t('方向鍵可以選', r("MENUS.includes('case')")); r("$('case').close();step(2)");
    t('左上角出現線索本', r("$('caseBtn').hidden+$('caseBtn').textContent"), 'false3:00　線索 0／8'); t('接案後七個人都在', r('caseMen().map(m=>m.r).sort().join()'), ['lulu', ...ids.filter(id => !things.includes(id))].sort().join()); t('只有兩件東西要檢查', r("FURN.filter(f=>caseItem(f)?.[0]==='檢查').map(f=>f.id).sort().join()"), things.join());
    t('頭上有名字', r("caseTag.lulu.textContent"), 'LuLu的分身'); t('NPC 不算在線上的人', r('crew().length+Object.keys(P).join()'), '1@阿明');
    r("$('caseBtn').onclick()"); t('線索不到齊不能回答', r("btn('線索到齊').disabled")); t('線索本說人在哪裡', r("page().includes('茶哥（'+caseWhere('kucha')+'）')&&page().includes('還沒問，在')")); t('沒有破案提示', r("!btn('提示')&&btns($('caseActs')).length"), 2); t('按了沒有用', r('right()'), '');
    for (const id of ids) { r(`ask('${id}')`); t(id + '說出線索', r(`heard1(caseClue('${id}',truth()))`)); t(id + '問過了', r(`label('${id}')`), things.includes(id) ? '' : '聊聊'); }
    t('都問完了', r("$('toast').textContent").includes('線索到齊了')); r("$('caseBtn').onclick()"); t('線索本有證人和現場的線索', r("CASE_IDS.filter(id=>!CASE_WHO.includes(id)).every(id=>page().includes(caseClue(id,truth())))")); t('嫌疑人旁邊寫著時間和同伴', r("CASE_WHO.every((_,i)=>{const c=caseTea(i,truth());return page().includes(`${c.h}和${c.y}在露台，${c.o}在屋裡。`)})"));
    r("btn('劃掉').onclick()"); t('劃掉', r('caseNow().off.join()+page().includes("晉丞")'), '0true'); r("btn('放回來').onclick()"); t('放回來', r('caseNow().off.join()'), ''); r("btn('劃掉').onclick();btn('說出答案').onclick()");
    t('沒選完不能送出', r("btn('還有 3 題沒選').disabled")); r("{const q=truth();btns($('caseBody'))[q.who].onclick();btns($('caseBody'))[4+q.hour].onclick()}"); t('還少一題', r("btn('還有 1 題沒選').disabled")); r("btns($('caseBody'))[6+1-truth().mark].onclick()"); t('選完可以送出', r("btn('就是這樣').disabled"), false); t('先說只有一次機會', r('page()').includes('只能回答一次'));
    r("btns($('caseBody'))[6+truth().mark].onclick();btn('就是這樣').onclick()"); t('破案', r("!$('case').open&&hear()&&heard1(CASE_FOLK[CASE_WHO[truth().who]].own)&&$('case').open&&page().includes('破案了')&&btns($('caseActs')).length"), 4); r('step(1)'); t('說明紫柔的八卦', r('heard1(CASE_FOLK[CASE_WHO[truth().odd]].why)'));
    t('從頭到尾沒有傳任何東西', g.writes.filter(([p]) => !/^world\/people/.test(p)).length, 0); t('沒有給錢', r('money'), r('purse().c'));
    r("$('case').close();step(2)"); t('破案後收起來', r("$('caseBtn').hidden+label('buffet')+FURN.filter(f=>caseItem(f)).length+caseMen().map(m=>m.r+caseManTask(m.r).word)"), 'true看上次的結果1lulu接案');
    /* 告訴大家 */
    r("ask('buffet')"); await r("btn('在頻道說').onclick()"); const chat = g.writes.filter(([p]) => /chat\//.test(p)); t('頻道一則訊息', chat.length, 1); t('LuLu 說吾，不說出犯人', chat[0][1].text, `吾花了 ${r('caseSpan(caseUsed(caseNow()))')}，破了甜甜圈失竊案，稱號是神速名偵探！`); t('只能說一次', r("btn('說過了').disabled")); await r('caseTell()'); t('不會重複', g.writes.filter(([p]) => /chat\//.test(p)).length, 1); }
  { const { r } = fresh('mama'); solve(r); t('第一次就對', r('right()+caseRank(caseNow())'), 'win神速名偵探'); r('hear()'); r('commit=async()=>{throw 1}'); t('沒送出', await r('caseTell()'), false); t('可以再試', r("$('caseNote').textContent.includes('沒有送出')&&!btn('在頻道說').disabled&&!Object.keys(W.chat).length")); r('online=false'); await r('caseTell()'); t('斷線時先不送', r("$('caseNote').textContent").includes('連線中斷')); }
  /* 只有一次機會：錯任何一題都是失敗 */
  for (const [name, a] of [['人錯', '(q.who+1)%4,q.hour,q.mark'], ['時間錯', 'q.who,1-q.hour,q.mark'], ['腳印錯', 'q.who,q.hour,1-q.mark']]) { const phone = {}, { g, r } = fresh('mama', '@阿明', phone); solve(r); r("caseGo('ask')"); t(name + '：直接失敗', r(`{const q=truth();caseAnswer(${a})}`) + r("caseNow().done&&caseNow().lost&&!$('case').open&&talkNow()"), 'missLuLu：可惜。');
    t(name + '：不能再回答', r('right()+caseNow().lost'), 'true'); r('hear()'); t(name + '：公布犯人和自己說的', r("$('caseTitle').textContent+page().includes('犯人是'+caseName(truth().who))+page().includes('你說的是'+caseName(caseNow().wrong[0]))+page().includes('冤案製造者')"), '答錯了truetruetrue'); t(name + '：不能分享，也沒有紀錄', r("btns($('caseActs')).map(txt).join()") + r('caseNow().best'), '再接一案,關閉0'); t(name + '：重新整理也不能重答', fresh('mama', '@阿明', phone).r("right()+caseRank(caseNow())+label('lulu')"), '冤案製造者接案'); t(name + '：時鐘停了', r("$('caseTime').hidden")); }

  /* ── 帳號和角色 ── */
  { const { r } = fresh('guagua', '@小美', {}, { search: '?case=0' }); t('網址固定題目', r("ask('buffet');caseNow().n"), 0); r("$('case').close();caseOpen()"); t('線索本標出自己', r('page()').includes('呱呱（這是你）')); r("$('case').close()");
    r('caseFix([...Array(CASE_ALL).keys()].find(n=>CASE_WHO[caseMake(n).who]==="guagua"))'); solve(r); r('right();hear()'); t('犯人是自己的角色', r("heard1('那不就是我嗎？')")); }
  { const { r } = fresh('mama', '@小美', {}, { search: '?case=5', host: 'yuiliou.github.io' }); t('正式網站不能固定題目', r('caseFixed'), null); }
  { const phone = {}, a = fresh('lulu', '@阿明', phone); a.r("ask('buffet');ask('kucha');ask('shoes');caseNow().off.push(2);caseSave()"); const b = fresh('afu', '@阿明', phone);
    t('重新整理、換角色，進度還在', b.r('caseNow().got.join()+caseNow().off.join()'), 'kucha,shoes2'); t('扮演 LuLu 時，站著的是分身', a.r("caseManName('lulu')") + b.r("caseManName('lulu')"), 'LuLu的分身LuLu'); const c = fresh('lulu', '@小美', phone); t('別的帳號從頭開始', c.r('caseNow()'), null); c.r("ask('buffet')"); t('不會蓋掉別人的', fresh('lulu', '@阿明', phone).r('caseNow().got.length'), 2); }
  for (const [name, v] of [['字', '"壞掉"'], ['少欄位', '{left:9}'], ['超出範圍', '{left:9,n:999,got:["kucha"]}'], ['改成計時之前的', '{d:1,n:3,got:["kucha"],off:[],miss:0,done:false}']]) { const { r } = fresh('lulu', '@阿明', { lodge: `{"case":{"@阿明":${JSON.stringify(eval('(' + v + ')'))}}}` }); t('壞掉的進度當成沒有：' + name, r('caseNow()'), null); }
  { const { r } = fresh('lulu', '@阿明', { lodge: '{"case":{"@阿明":{"n":3,"left":999,"got":"x","off":[9,"a"],"wrong":[9,0,0]}}}' }); t('欄位壞掉就用空的', r('caseNow().left=Math.ceil(caseNow().left);JSON.stringify(caseNow())'), '{"n":3,"left":180,"got":[],"off":[],"done":false,"lost":false,"wrong":null,"seen":false,"told":false,"best":0}'); }

  /* ── 每個人不同題，解完可以馬上再接 ── */
  { const seen = [...Array(40)].map((_, i) => fresh('mama', '@人' + i, {}, { seed: i * 7654321 }).r("ask('lulu');caseNow().n")); t('四十個人幾乎都抽到不同題', new Set(seen).size >= 34); }
  { const { r } = fresh('mama'); r("ask('lulu')"); const a = r('caseNow().n'); t('調查中不能換一題', r('caseTake();caseNow().n'), a); solve(r); r("right();hear();btn('再接一案').onclick()"); t('馬上再接一案，題目不同', r('caseNow().n'), (a + 155) % 384); t('重新算三分鐘', r('caseNow().left+caseNow().got.length'), 180); t('第二次的說明比較短', r("hear()&&said.length<CASE_LULU.open.join('').length/12&&CASE_LULU.again.every(heard1)")); t('最快紀錄留著', r('caseNow().best') > 0); }

  /* ── 倒數三分鐘 ── */
  { const { g, r } = fresh('mama'); r("use('lulu')"); r('step(300)'); t('LuLu 說明時還沒開始倒數', r('caseNow().left'), 180); r('hear();step(30)'); const near1 = (a, b) => Math.abs(a - b) < .2; t('說完就開始', near1(r('caseNow().left'), 179)); t('左上角跟著倒數', /^(2:59|3:00)　線索 0／8$/.test(r("$('caseBtn').textContent")));
    r("use('kucha')"); t('問一次花 3 秒', near1(r('caseNow().left'), 176)); const a = r('caseNow().left'); r('step(300)'); t('看對話時時鐘停著', r('caseNow().left'), a); r("$('npcTalk').close();step(1)"); r("ask('kucha')"); t('中途離開再問一次，要再花 3 秒', near1(r('caseNow().left'), 173)); r("ask('kucha')"); t('閒聊也花 3 秒', near1(r('caseNow().left'), 170));
    r("caseOpen()"); const b = r('caseNow().left'); r('step(60)'); t('開著線索本時照走', near1(b - r('caseNow().left'), 2)); t('線索本上看得到時間', r("!$('caseTime').hidden&&$('caseTime').textContent===caseClock(caseNow().left)")); r("$('case').close();S.y=33*T;S.x=21*T;step(2)"); t('在院子也看得到時間', r("$('caseBtn').hidden"), false);
    const c = fresh('mama', '@阿明', g.phone); t('重新整理後接著算，不會重來', Math.abs(c.r('caseNow().left') - r('caseNow().left')) <= 1.1); r("$('toast').textContent='';caseNow().left=30.5;step(30)"); t('剩 30 秒會提醒', r("$('toast').textContent+$('caseBtn').className"), '剩下 30 秒hurry'); t('倒數不傳到雲端', g.writes.filter(([p]) => !/^world\/people/.test(p)).length, 0); }
  { const { g, r } = fresh('mama'); solve(r); r("caseGo('ask');caseNow().left=.5;step(30)"); t('時間到：關掉視窗，LuLu 說話', r("!$('case').open&&caseNow().lost&&caseNow().done&&$('npcTalk').open&&npcTalk.all[0].text"), '三分鐘到了。'); t('不能再回答', r('right()'), ''); r('hear()'); t('公布犯人，沒有八卦', r("page().includes('時間到了')&&page().includes('犯人是'+caseName(truth().who))&&page().includes('晚了一步的偵探')&&!said.some(l=>l.startsWith('紫柔'))"));
    t('沒破案不能分享', r("btns($('caseActs')).map(txt).join()") + await r('caseShare()') + await r('caseTell()'), '再接一案,關閉false'); t('沒破案沒有紀錄', r('caseNow().best'), 0); r("btn('再接一案').onclick();hear()"); t('可以馬上再來', r('caseNow().left+caseMen().length'), 187); }
  { const { r } = fresh('mama'); r("ask('lulu');show('chat');caseNow().left=.5;step(60)"); t('正在打字就不打斷', r("$('chat').open&&!npcTalk&&$('toast').textContent"), '三分鐘到了'); r("$('chat').close();step(2)"); t('關掉之後才說', r("$('npcTalk').open")); r("$('npcTalk').close();step(3)"); t('沒聽完不會一直跳出來', r("$('npcTalk').open+label('lulu')"), 'false看結局'); }
  { const phone = {}, { r } = fresh('mama', '@阿明', phone); r("ask('lulu');caseNow().left=2;use('jincheng')"); t('秒數不會變成負的', r('caseNow().left'), 0); r('hear();step(2)'); t('最後一次問完才時間到', r("caseNow().lost&&caseNow().got.join()"), 'jincheng'); t('重新整理後還看得到結局', fresh('mama', '@阿明', phone).r("caseManTask('lulu').word"), '看結局'); }
  { const { r } = fresh('mama'), rank = left => r(`caseRank({left:${left}})`); t('稱號', [rank(105), rank(104), rank(60), rank(59), rank(1)].join(), '神速名偵探,名偵探,名偵探,見習偵探,見習偵探'); t('時間的寫法', r('[caseSpan(45),caseSpan(60),caseSpan(112),caseClock(180),caseClock(9.2)].join()'), '45 秒,1 分鐘,1 分 52 秒,3:00,0:10');
    t('頻道那一句不超過規則的 80 字', r("KEYS.every(k=>CASE_RANK.every(x=>selfWord(k,caseFill(CASE_TELL,{s:'2 分 59 秒',x})).length<=80))")); }

  /* ── 分享 ── */
  { const { r } = fresh('mama', '@秘密帳號'); solve(r); r('right();hear()'); r("var got=[];window.navigator={share:async d=>{got.push(d)}}"); t('手機的分享', await r('caseShare()'), 'share'); t('文字有時間和稱號', r('got[0].text'), `我在《一起改造民宿》花了 ${r('caseSpan(caseUsed(caseNow()))')}，破了甜甜圈失竊案，稱號是「神速名偵探」！`); t('分享的字不會有帳號', r("JSON.stringify(got)+caseCard.toString()").includes('秘密帳號') || /nick\(/.test(r('caseCard.toString()+caseShareText.toString()')), false);
    r("window.navigator={share:async()=>{throw{name:'AbortError'}},clipboard:{writeText:async s=>got.push(s)}}"); t('自己取消就不做別的', await r('caseShare()') + r('got.length'), '1'); r("window.navigator={clipboard:{writeText:async s=>got.push(s)}}"); t('不能分享就複製', await r('caseShare()') + r("$('caseNote').textContent"), 'copy已複製，可以貼給朋友了'); r('window.navigator={}'); t('都不行就顯示文字', await r('caseShare()') + r("caseCopy&&$('caseNote').textContent"), 'text請複製上面的文字');
    r("location={protocol:'https:',href:'https://a.b/c/?case=3#x'}"); t('網址不帶多餘的東西', r('caseLink()'), ' https://a.b/c/?openExternalBrowser=1'); }

  /* ── NPC ── */
  { const { r } = fresh('mama'); r("ask('lulu');$('case').close();step(2)"); t('都站在民宿裡走得到的地方，不擠在一起', r("{const a=caseMen(),c=counterMan();a.every(m=>{const x=m.x/T|0,y=m.y/T|0;return walk(x,y)&&!solid[at(x,y)]&&reached[at(x,y)]&&counterIn(x,y)})&&a.every((m,i)=>[c,...a.slice(i+1)].every(o=>Math.hypot(o.x-m.x,o.y-m.y)>20))}"));
    t('從下面、左右走過去都按得到本人，不會變成旁邊的家具', r("caseMen().filter(m=>[[0,22,3],[-20,0,2],[20,0,1]].some(([a,b,d])=>{S.x=m.x+a;S.y=m.y+b;S.dir=d;if(solid[at(S.x/T|0,S.y/T|0)])return false;step(1,false);return near?.npc!==m.r||near.word==='坐船'})).map(m=>m.r).join()"), '');
    t('分散在至少四個房間', r("new Set(caseMen().map(m=>caseWhere(m.r))).size") >= 4);
    r("var spotOf=r=>{const m=caseMan('~'+r);return m.x+','+m.y},was=spotOf('kucha'),wx=caseMan('~kucha').x/T|0,wy=caseMan('~kucha').y/T|0;W.items.sofa={x:wx,y:wy,px:0,py:0,by:me,at:1};layout();step(1)"); t('家具擺到腳下就換位置', r("spotOf('kucha')!==was&&!solid[at(caseMan('~kucha').x/T|0,caseMan('~kucha').y/T|0)]"));
    r("ask('kucha');ask('kucha')"); t('問過以後可以聊聊', r("said.length&&heard1(CASE_SEEN.kucha.say)&&caseManTask('kucha').word"), '聊聊'); r("ask('kucha')"); t('第二次演兩個人的對話', r("said.length>1&&said.some(l=>l.startsWith('阿明：'))&&said.some(l=>l.startsWith('茶哥：'))")); }
  /* ── 一次說一句 ── */
  { const { g, r } = fresh('mama'), key = (code, more = '') => { r(`globalThis.sentKey={code:'${code}',key:'',stopped:false,preventDefault(){this.stopped=true},target:$('npcNext')${more}}`); g.events.keydown.forEach(f => f(r('sentKey'))); return r('sentKey.stopped'); };
    r("ask('lulu');use('jincheng')"); t('剛開始還沒有字', r("$('npcText').textContent"), ''); r('step(2)'); const n = r("$('npcText').textContent.length"); t('字慢慢出來', n > 0 && n < r('npcTalk.all[0].text.length')); t('還沒說到的先佔位置', r("$('npcText').textContent+$('npcRest').textContent===npcTalk.all[0].text"));
    r("$('npcTalk').onclick()"); t('還沒說完就按，先顯示完這一句', r("$('npcRest').textContent+npcTalk.i"), '0'); r('step(300)'); t('不按就不會跑下一句', r('npcTalk.i'), 0); r("$('npcTalk').onclick()"); t('再按才換下一句', r('npcTalk.i'), 1); t('沒有說明文字，說完才出現 ▼', r("$('npcNext').className+'/'+(npcTurn.toString()+npcPaint).includes('空白鍵')"), '/false'); r("$('npcTalk').onclick()"); t('▼', r("$('npcNext').className"), 'ready'); t('每次只有一句', r("npcTalk.all.every(l=>(l.text.match(/[。！？]+/g)||[]).length<=1)"));
    t('空白鍵交給按鈕，不會被擋掉', key('Space'), false); t('按著不放不會連跳', key('Space', ',repeat:true')); t('說話時不能走路', r('var x0=S.x;keys.add("d");step(5);keys.clear();S.x===x0'));
    t('還沒聽完不算問過', r("caseNow().got.includes('jincheng')"), false); r("$('npcTalk').close();step(1)"); t('中途離開要再問一次', r("npcTalk===null&&!caseNow().got.includes('jincheng')&&caseManTask('jincheng').word"), '詢問'); r("ask('jincheng')"); t('聽完才記下來', r("caseNow().got.includes('jincheng')"));
    t('旁白沒有頭像', r("caseFind('plant1');$('npcFace').hidden&&$('npcName').textContent"), '盆栽'); r('hear()'); t('一句一句切', r(`npcCut('不是我！……好啦，是我。還有「甲。」乙').join('|')`), '不是我！|……好啦，是我。|還有「甲。」|乙'); }
  { const { r } = fresh('mama'); solve(r); r('right();step(1)'); t('破案先聽犯人說', r("$('npcTalk').open&&!$('case').open&&caseNow().done")); r("$('npcTalk').close();step(1)"); t('結局沒聽完可以再找 LuLu', r("caseManTask('lulu').word"), '看結局'); r("ask('lulu')"); t('重聽一次', r("$('case').open&&page().includes('破案了')&&caseManTask('lulu').word"), '接案'); }
  { const { r } = fresh('mama'); r("$('sight').hidden=$('landOut').hidden=true;$('caseBtn').hidden=false;$('caseBtn').getBoundingClientRect=()=>({left:10,top:200,right:120,bottom:244})"); t('平常左上角不用讓開', r('sideShy()'), false);
    r("counterChat(true);step(1);BUB[STAFF]??={e:mk(1,1)[0],o:me};BUB[STAFF].e.hidden=false;BUB[STAFF].e.getBoundingClientRect=()=>({left:90,top:210,right:270,bottom:260})"); t('櫃檯人員的泡泡碰到左上角時，左上角先讓開', r('sideShy()')); }
  /* 橫拿手機：頭上的泡泡避開經驗條和按鈕，避不開就讓它們先收起來 */
  { const { r } = fresh('mama', '@阿明', {}, { width: 725, height: 331 }); r(`var hudBox=(id,left,top,w,h)=>{const e=$(id);e.hidden=false;e.getBoundingClientRect=()=>({left,top,right:left+w,bottom:top+h,width:w,height:h})};for(const id of[...SIDE_OWN,...BUB_CLEAR])$(id).hidden=true;
      var bubAt=()=>{bubHudAt=-9;BUB[me]=undefined;delete BUB[me];say(me,'測試',9);BUB[me].w=240;BUB[me].h=56;bubbles(cam.x-VW/2,cam.y-VH/2);const[,x,y]=/translate\\((-?\\d+)px, ?(-?\\d+)px\\)/.exec(BUB[me].e.style.transform);return{l:+x,t:+y}};S.x=24*T;S.y=24*T;cam.x=S.x;cam.y=S.y;tagsAt=[]`);
    const a = JSON.parse(r('JSON.stringify(bubAt())')); t('沒有東西時放在頭上正中間', Math.abs(a.l + 120 - 362) < 6); r(`hudBox('tour',${a.l - 200},${a.t},240,48)`); const b = JSON.parse(r('JSON.stringify(bubAt())')); t('往旁邊讓開', b.l >= a.l + 40 && b.l <= a.l + 110);
    r("$('tour').hidden=true;hudBox('xpBar',0,60,725,80);hudBox('mini',600,60,120,20)"); r('bubAt()'); t('讓不開時，蓋到的收起來，沒蓋到的留著', r("$('xpBar').aside+','+!!$('mini').aside"), 'true,false'); r('BUB[me].until=0;bubbles(0,0)'); t('說完就回來', r("$('xpBar').aside"), false);
    r("P['@路人']={x:S.x,y:S.y,walk:0,r:'afu'};hudBox('tour',300,60,120,60)"); r("say('@路人','嗨',9);BUB['@路人'].e.hidden=false;BUB['@路人'].e.getBoundingClientRect=()=>({left:310,top:70,right:400,bottom:110})"); t('別人的泡泡碰到左上角也讓開', r('sideShy()')); }
  { const { r } = fresh('mama'); t('每一對都有話聊', r("ask('lulu');KEYS.filter(k=>k in CASE_STAND&&k!=='lulu').every(b=>KEYS.every(k=>{S.r=k;npcTalk=null;caseTold[b]=0;caseChat(b);return npcTalk?.all.length>1&&npcTalk.all.every(q=>q.text&&q.name)}))")); }
  { const { g, r } = fresh('kucha'); r("ask('lulu');ask('kucha');$('case').close();caseTold.kucha=0;ask('kucha')"); t('和自己的分身聊', r("said.join()"), '阿明：你……長得好像我。,茶哥的分身：這句話應該是我說的。'); t('聊天不傳到雲端', g.writes.filter(([p]) => !/^world\/people/.test(p)).length, 0); }
  { const { r } = fresh('mama'); r("ask('lulu');$('case').close();S.z=true;S.x=caseMan('~kucha').x;S.y=caseMan('~kucha').y+12;step(1)"); t('倒下時不能問', r('near'), null); }

  /* ── 東西不見了 ── */
  { const { r } = fresh('mama'), gone = id => `W.items.${id}={x:F.${id}.x,y:F.${id}.y,px:0,py:0,by:me,at:1,gone:true};`; r(['buffet', ...things].map(gone).join('') + 'layout();step(2)'); t('都收起來了', r("['buffet','plant1','shoes'].some(id=>FURN.includes(F[id]))"), false);
    r("ask('lulu')"); t('餐桌不在也能接案', r('!!caseNow()')); ids.filter(id => !things.includes(id)).forEach(id => r(`ask('${id}')`)); r("caseGo('book')"); t('線索本說去問 LuLu', r("page().includes(F.shoes.n+'（問 LuLu）')")); r("$('case').close()");
    for (const id of things) { t('LuLu 有線索', r("label('lulu')"), '問線索'); r("ask('lulu')"); t('LuLu 轉述' + id, r(`heard1(F.${id}.n+'被搬走之前，吾先看過了。')`) && r(`caseNow().got.includes('${id}')`)); } r("ask('lulu')"); t('還是能破案', r('page()').includes('嫌疑人') && r('right()'), 'win'); }
  { const { r } = fresh('mama'); r("ask('lulu');$('case').close();W.items.shoes={x:10,y:50,px:0,py:0,by:me,at:1};layout()"); t('搬到空地的也由 LuLu 轉述', r("label('shoes')+label('lulu')"), '問線索'); }

  /* ── 不打擾別的功能 ── */
  { const { r } = fresh(); r("ask('buffet');$('case').close();S.y=33*T;S.x=21*T;step(2)"); r("S.z=true;deadAt=clock;step(1);$('caseBtn').onclick()"); t('倒下時打不開', r("$('case').open"), false); }
  { const { r } = fresh(); r("ask('buffet');$('case').close();tryOut('chair',2);caseOpen()"); t('搬東西時打不開', r("$('case').open"), false); }
  console.log(bad ? `小案件 ${bad}/${n} 沒過` : `小案件 ${n} 項全過`); process.exitCode = bad ? 1 : 0;
})();
