/* 小案件：每一題都只有一個答案、一個人從頭解到尾、NPC 站的位置、一次說一句、家具被收走、跨過半夜、重新整理、告訴大家。用法看 tests/game.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const MORE = `for(const k of KEYS)IMG[k]=FACE[k]=new Image;var btns=e=>e.children.flatMap(c=>c&&c.tagName==='BUTTON'?[c]:c&&c.children?btns(c):[]),txt=b=>(b.textContent||'')+b.children.map(c=>typeof c==='string'?c:c?txt(c):'').join('');
  var btn=s=>btns($('caseBody')).concat(btns($('caseActs'))).find(b=>txt(b).includes(s)),page=()=>txt($('caseTitle'))+txt($('caseBody')),acts=()=>btns($('caseActs')).map(txt).join();
  var label=id=>isRole(id)?(caseMan('~'+id)?caseManTask(id).word:''):caseItem(F[id])?.[0]||'';
  /* 對話框：said 記下這一段每一句；hear 一直按到說完，中間每一句都要跑完才換 */
  var said=[],talkNow=()=>npcTalk?$('npcName').textContent+'：'+$('npcText').textContent+$('npcRest').textContent:'',hear=()=>{said=[];while(npcTalk){said.push(talkNow());npcNext();npcNext()}return said.join('')},heard1=s=>said.map(l=>l.slice(l.indexOf('：')+1)).join('').includes(s);
  /* 真的走到旁邊再按：NPC 站在正下方，家具打開物品選單 */
  var use=id=>{hear();$('case').close();$('item').close();if(isRole(id)){const m=caseMan('~'+id),x=S.x,y=S.y;S.x=m.x;S.y=m.y+12;S.dir=3;step(1);const q=near;S.x=x;S.y=y;if(q?.npc!==id)throw Error('按不到 '+id);q.use()}else{openItem(F[id]);btns($('itemActs')).find(b=>txt(b)===label(id)).onclick()}};
  var ask=id=>{use(id);return hear()};
  var truth=()=>caseMake(caseNow().n),right=()=>{const q=truth();return caseAnswer(q.who,q.hour,q.mark)};`;
/* 一支手機，phone 傳同一個就是重新整理 */
const fresh = (role = 'lulu', who = '@阿明', phone = {}, o = {}) => { const g = load({ phone, ...o }), r = c => g.run(c); r(`${MORE};clockAt=1;join('${role}','${who}');S.x=24*T;S.y=9*T;step(3)`); g.writes.length = 0; return { g, r }; };
const ids = ['kucha', 'jincheng', 'huajiang', 'guagua', 'afu', 'plant1', 'shoes', 'zirou'], things = ['plant1', 'shoes'], solve = r => { r("ask('lulu')"); ids.forEach(id => r(`ask('${id}')`)); r("$('case').close();use('lulu')"); };

(async () => {
  /* ── 題目 ── 答案只用線索的文字推出來，不看 caseMake 的 who */
  { const { r } = fresh(), all = JSON.parse(r("JSON.stringify([...Array(CASE_ALL)].map((_,n)=>{const q=caseMake(n);return{who:q.who,say:Object.fromEntries(CASE_IDS.map(id=>[id,caseClue(id,q)]))}}))")), names = JSON.parse(r('JSON.stringify(CASE_WHO.map(k=>CAST[k].n))')), count = [0, 0, 0, 0], who4 = ['jincheng', 'huajiang', 'guagua', 'afu'];
    const teas = who4.map(id => all.map(q => /([九十]點)[^。]*?跟(..)在露台/.exec(q.say[id]))); t('每個人的證詞都說了幾點、和誰', teas.flat().every(Boolean)); t('證詞對得起來', all.every((_, n) => who4.every((_, i) => { const j = names.indexOf(teas[i][n][2]); return j >= 0 && j !== i && teas[j][n][2] === names[i] && teas[j][n][1] === teas[i][n][1]; })));
    const wrong = all.filter(({ who, say }, n) => { const hour = say.kucha.includes('九點') ? '九點' : '十點', [sock, slip] = say.shoes.split('只能穿襪子');
      const wear = say.plant1.includes('襪子') ? sock : slip, one = names.filter((_, i) => teas[i][n][1] !== hour), two = names.filter(k => wear.includes(k)), left = one.filter(k => two.includes(k));
      count[who]++; return left.length !== 1 || left[0] !== names[who] || one.length !== 2 || two.length !== 2; });
    t('384 題都只有一個答案，少一組線索就剩兩個人', wrong.length, 0); t('每個人當犯人的次數一樣', count.join(), '96,96,96,96'); t('線索沒有漏填的字', all.flatMap(q => Object.values(q.say)).filter(s => /[{}]|undefined/.test(s) || !s).length, 0);
    t('題目都不一樣', new Set(all.map(q => Object.values(q.say).join())).size, 384); t('384 天不重複', r('new Set([...Array(CASE_ALL)].map((_,d)=>caseNo(d))).size'), 384);
    t('連兩天同一個犯人不超過三成', r('[...Array(CASE_ALL)].filter((_,d)=>caseMake(caseNo(d)).who===caseMake(caseNo(d+1)).who).length') < 384 * .3);
    t('任何兩週都至少有三個人當過犯人', r('[...Array(CASE_ALL)].every((_,d)=>new Set([...Array(14)].map((_,i)=>caseMake(caseNo(d+i)).who)).size>=3)'));
    const words = r('JSON.stringify([CASE_FOLK,CASE_SEEN,CASE_TRACE,CASE_LULU,CASE_TWIN,CASE_RANK,CASE_TELL])'); t('不推測性別', /[他她]/.test(words.replace(/其他/g, '')), false);
    t('LuLu 說吾', /我/.test(r("Object.entries(CASE_LULU).filter(([k])=>k!=='self').flatMap(q=>q[1]).join()")), false); }

  /* ── 一個人從頭解到尾 ── */
  { const { g, r } = fresh(); t('還沒接案', r('caseNow()'), null); t('只有派對餐桌能接案', r("FURN.filter(f=>caseItem(f)).map(f=>f.id).join()"), 'buffet'); t('左上角沒有線索本', r("$('caseBtn').hidden"));
    t('接案前只有 LuLu 在', r("caseMen().map(m=>m.r).join()+label('lulu')"), 'lulu接案');
    r("use('lulu')"); t('LuLu 說明案情，一次一句', r("$('npcTalk').open&&!$('case').open&&talkNow()"), 'LuLu的分身：吾以闇影之眼看見……派對餐桌上的最後一塊小米甜甜圈，不見了。'); r('hear()'); t('全部說完', r("CASE_LULU.open.every(heard1)&&said.length>=9&&!$('npcTalk').open")); t('方向鍵可以選', r("MENUS.includes('case')")); r("$('case').close();step(2)");
    t('左上角出現線索本', r("$('caseBtn').hidden+$('caseBtn').textContent"), 'false線索本 0／8'); t('接案後七個人都在', r('caseMen().map(m=>m.r).sort().join()'), ['lulu', ...ids.filter(id => !things.includes(id))].sort().join()); t('只有兩件東西要檢查', r("FURN.filter(f=>caseItem(f)?.[0]==='檢查').map(f=>f.id).sort().join()"), things.join());
    t('頭上有名字', r("caseTag.lulu.textContent"), 'LuLu的分身'); t('NPC 不算在線上的人', r('crew().length+Object.keys(P).join()'), '1@阿明');
    r("$('caseBtn').onclick()"); t('線索不到齊不能回答', r("btn('線索到齊').disabled")); t('線索本說人在哪裡', r("page().includes('茶哥（'+caseWhere('kucha')+'）')&&page().includes('還沒問，在')")); t('沒有破案提示', r("!btn('提示')&&btns($('caseActs')).length"), 2); t('按了沒有用', r('right()'), '');
    for (const id of ids) { r(`ask('${id}')`); t(id + '說出線索', r(`heard1(caseClue('${id}',truth()))`)); t(id + '問過了', r(`label('${id}')`), things.includes(id) ? '' : '聊聊'); }
    t('都問完了', r("$('toast').textContent").includes('線索到齊了')); r("$('caseBtn').onclick()"); t('線索本有證人和現場的線索', r("CASE_IDS.filter(id=>!CASE_WHO.includes(id)).every(id=>page().includes(caseClue(id,truth())))")); t('嫌疑人旁邊寫著時間和同伴', r("CASE_WHO.every((_,i)=>{const c=caseTea(i,truth());return page().includes(`${c.h}和${c.y}在露台，${c.o}在屋裡。`)})"));
    r("btn('劃掉').onclick()"); t('劃掉', r('caseNow().off.join()+page().includes("晉丞")'), '0true'); r("btn('放回來').onclick()"); t('放回來', r('caseNow().off.join()'), ''); r("btn('劃掉').onclick();btn('說出答案').onclick()");
    t('沒選完不能送出', r("btn('還有 3 題沒選').disabled")); r("{const q=truth();btns($('caseBody'))[q.who].onclick();btns($('caseBody'))[4+q.hour].onclick()}"); t('還少一題', r("btn('還有 1 題沒選').disabled")); r("btns($('caseBody'))[6+1-truth().mark].onclick()"); t('選完可以送出', r("btn('就是這樣').disabled"), false);
    r("btn('就是這樣').onclick()"); t('答錯由 LuLu 說，一次一句', r("!$('case').open&&$('npcTalk').open&&!caseNow().done&&talkNow()"), 'LuLu的分身：且慢。'); r('hear()'); t('只說不對，不說錯在哪裡', r("said.map(l=>l.split('：')[1]).join('')===CASE_LULU.miss&&!CASE_WHO.some((_,i)=>CASE_LULU.miss.includes(caseName(i)))")); t('聽完回到同一頁，選過的還在', r("$('case').open&&casePage+btn('就是這樣').disabled"), 'askfalse');
    t('人錯也說一樣的話', r('{const q=truth(),x=q.out[q.hour][0];caseAnswer(x,q.hour,q.mark)}hear();said.map(l=>l.split("：")[1]).join("")===CASE_LULU.miss'));
    r("btns($('caseBody'))[6+truth().mark].onclick();btn('就是這樣').onclick()"); t('破案', r("!$('case').open&&hear()&&heard1(CASE_FOLK[CASE_WHO[truth().who]].own)&&$('case').open&&page().includes('破案了')&&page().includes('犯人是'+caseName(truth().who))")); t('錯兩次的稱號', r('page()').includes('路過的熱心民眾')); t('說明紫柔的八卦', r('heard1(CASE_FOLK[CASE_WHO[truth().odd]].why)'));
    t('從頭到尾沒有傳任何東西', g.writes.filter(([p]) => !/^world\/people/.test(p)).length, 0); t('沒有給錢', r('money'), r('purse().c'));
    r("$('case').close();step(2)"); t('破案後收起來', r("$('caseBtn').hidden+label('buffet')+FURN.filter(f=>caseItem(f)).length+caseMen().map(m=>m.r+caseManTask(m.r).word)"), 'true看今天的案件1lulu看結局');
    /* 告訴大家 */
    r("ask('buffet')"); await r("btn('告訴大家').onclick()"); const chat = g.writes.filter(([p]) => /chat\//.test(p)); t('頻道一則訊息', chat.length, 1); t('LuLu 說吾，不說出犯人', chat[0][1].text, '吾破了甜甜圈失竊案，稱號是路過的熱心民眾！'); t('只能說一次', r("btn('告訴大家了').disabled")); await r('caseTell()'); t('不會重複', g.writes.filter(([p]) => /chat\//.test(p)).length, 1); }
  { const { r } = fresh('mama'); solve(r); t('第一次就對', r('right()+caseRank(caseNow())'), 'win名偵探'); r('hear()'); r('commit=async()=>{throw 1}'); t('沒送出', await r('caseTell()'), false); t('可以再試', r("$('caseNote').textContent.includes('沒有送出')&&!btn('告訴大家').disabled&&!Object.keys(W.chat).length")); r('online=false'); await r('caseTell()'); t('斷線時先不送', r("$('caseNote').textContent").includes('連線中斷')); }
  { const { r } = fresh('mama'); solve(r); r('{const q=truth(),x=[0,1,2,3].find(i=>i!==q.who&&!q.out[q.hour].includes(i));caseAnswer(x,q.hour,q.mark)}'); r('hear()'); t('第二次答對', r('right()+caseRank(caseNow())'), 'win見習偵探'); }

  /* ── 帳號和角色 ── */
  { const { r } = fresh('guagua', '@小美', {}, { search: '?case=0' }); t('網址固定題目', r("ask('buffet');caseNow().n"), 0); r("$('case').close();caseOpen()"); t('線索本標出自己', r('page()').includes('呱呱（這是你）')); r("$('case').close()");
    r('caseFix([...Array(CASE_ALL).keys()].find(n=>CASE_WHO[caseMake(n).who]==="guagua"))'); solve(r); r('right();hear()'); t('犯人是自己的角色', r("heard1('那不就是我嗎？')")); }
  { const { r } = fresh('mama', '@小美', {}, { search: '?case=5', host: 'yuiliou.github.io' }); t('正式網站不能固定題目', r('caseFixed'), null); }
  { const phone = {}, a = fresh('lulu', '@阿明', phone); a.r("ask('buffet');ask('kucha');ask('shoes');caseNow().off.push(2);caseSave()"); const b = fresh('afu', '@阿明', phone);
    t('重新整理、換角色，進度還在', b.r('caseNow().got.join()+caseNow().off.join()'), 'kucha,shoes2'); t('扮演 LuLu 時，站著的是分身', a.r("caseManName('lulu')") + b.r("caseManName('lulu')"), 'LuLu的分身LuLu'); const c = fresh('lulu', '@小美', phone); t('別的帳號從頭開始', c.r('caseNow()'), null); t('同一天同一題', c.r("ask('buffet');caseNow().n"), a.r('caseNow().n')); t('不會蓋掉別人的', fresh('lulu', '@阿明', phone).r('caseNow().got.length'), 2); }
  for (const [name, v] of [['字', '"壞掉"'], ['少欄位', '{d:1}'], ['超出範圍', '{d:1,n:999,got:["kucha"]}']]) { const { r } = fresh('lulu', '@阿明', { lodge: `{"case":{"@阿明":${JSON.stringify(eval('(' + v + ')'))}}}` }); t('壞掉的進度當成沒有：' + name, r('caseNow()'), null); }
  { const { r } = fresh('lulu', '@阿明', { lodge: '{"case":{"@阿明":{"d":1,"n":3,"got":"x","off":[9,"a"],"miss":"q"}}}' }); t('欄位壞掉就用空的', r('JSON.stringify(caseNow())'), '{"d":1,"n":3,"got":[],"off":[],"miss":0,"done":false,"told":false}'); }

  /* ── 換日 ── */
  { const { r } = fresh(), H = 36e5, d = r('caseDay()'); r(`pass(${H}*(24-(srv()/${H}+8)%24)-1000)`); t('台灣時間半夜前是同一天', r('caseDay()'), d); r("ask('buffet');ask('kucha')"); r('pass(2000)'); t('半夜換一天', r('caseDay()'), d + 1); t('沒解完的繼續解', r('caseNow().got.length+" "+caseNow().d'), '1 ' + d);
    ids.slice(1).forEach(id => r(`ask('${id}')`)); r('right()'); t('解完就換今天的', r("caseNow()+label('buffet')"), 'null調查甜甜圈失竊案'); r("$('case').close();ask('buffet')"); t('新的一題', r('caseNow().d+" "+caseNow().n'), `${d + 1} ${(d + 1) * 155 % 384}`); }
  { const { r } = fresh(); r('clockAt=0'); t('還沒對時不能接案', r("caseItem(F.buffet)"), null); }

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
  { const { r } = fresh('mama'); solve(r); r('right();step(1)'); t('破案先聽犯人說', r("$('npcTalk').open&&!$('case').open&&caseNow().done")); r("$('npcTalk').close();step(1)"); t('結局沒聽完可以再找 LuLu', r("caseManTask('lulu').word"), '看結局'); r("ask('lulu')"); t('重聽一次', r("$('case').open&&page().includes('你的稱號')")); }
  { const { r } = fresh('mama'); r("$('sight').hidden=$('landOut').hidden=true;$('caseBtn').hidden=false;$('caseBtn').getBoundingClientRect=()=>({left:10,top:200,right:120,bottom:244})"); t('平常左上角不用讓開', r('sideShy()'), false);
    r("counterChat(true);step(1);BUB[STAFF]??={e:mk(1,1)[0],o:me};BUB[STAFF].e.hidden=false;BUB[STAFF].e.getBoundingClientRect=()=>({left:90,top:210,right:270,bottom:260})"); t('櫃檯人員的泡泡碰到左上角時，左上角先讓開', r('sideShy()')); }
  { const { r } = fresh('mama'); t('每一對都有話聊', r("ask('lulu');KEYS.filter(k=>k in CASE_STAND&&k!=='lulu').every(b=>KEYS.every(k=>{S.r=k;npcTalk=null;caseTold[b]=0;caseChat(b);return npcTalk?.all.length>1&&npcTalk.all.every(q=>q.text&&q.name)}))")); }
  { const { g, r } = fresh('kucha'); r("ask('lulu');ask('kucha');$('case').close();caseTold.kucha=0;ask('kucha')"); t('和自己的分身聊', r("said.join()"), '阿明：你……長得好像我。,茶哥的分身：這句話應該是我說的。'); t('聊天不傳到雲端', g.writes.filter(([p]) => !/^world\/people/.test(p)).length, 0); }
  { const { r } = fresh('mama'); r("ask('lulu');$('case').close();S.z=true;S.x=caseMan('~kucha').x;S.y=caseMan('~kucha').y+12;step(1)"); t('倒下時不能問', r('near'), null); }

  /* ── 東西不見了 ── */
  { const { r } = fresh('mama'), gone = id => `W.items.${id}={x:F.${id}.x,y:F.${id}.y,px:0,py:0,by:me,at:1,gone:true};`; r(['buffet', ...things].map(gone).join('') + 'layout();step(2)'); t('都收起來了', r("['buffet','plant1','shoes'].some(id=>FURN.includes(F[id]))"), false);
    r("ask('lulu')"); t('餐桌不在也能接案', r('!!caseNow()')); ids.filter(id => !things.includes(id)).forEach(id => r(`ask('${id}')`)); r("caseGo('book')"); t('線索本說去問 LuLu', r("page().includes(F.shoes.n+'（問 LuLu）')")); r("$('case').close()");
    for (const id of things) { t('LuLu 有線索', r("label('lulu')"), '問線索'); r("ask('lulu')"); t('LuLu 轉述' + id, r(`heard1(F.${id}.n+'被搬走之前，吾先看過了。')`) && r(`caseNow().got.includes('${id}')`)); } r("ask('lulu')"); t('還是能破案', r('page()').includes('嫌疑人') && r('right()'), 'win'); }
  { const { r } = fresh('mama'); r("ask('lulu');$('case').close();W.items.shoes={x:10,y:50,px:0,py:0,by:me,at:1};layout()"); t('搬到空地的也由 LuLu 轉述', r("label('shoes')+label('lulu')"), '問線索'); }

  /* ── 不打擾別的功能 ── */
  { const { r } = fresh(); r("ask('buffet');$('case').close();S.y=33*T;S.x=21*T;step(2)"); t('在院子時收起來', r("$('caseBtn').hidden")); r('S.x=24*T;S.y=9*T;step(2)'); t('回來又出現', r("$('caseBtn').hidden"), false); r("S.z=true;deadAt=clock;step(1);$('caseBtn').onclick()"); t('倒下時打不開', r("$('case').open"), false); }
  { const { r } = fresh(); r("ask('buffet');$('case').close();tryOut('chair',2);caseOpen()"); t('搬東西時打不開', r("$('case').open"), false); }
  console.log(bad ? `小案件 ${bad}/${n} 沒過` : `小案件 ${n} 項全過`); process.exitCode = bad ? 1 : 0;
})();
