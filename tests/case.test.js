/* 小案件：每一題都只有一個答案、一個人從頭解到尾、NPC 站的位置、家具被收走、跨過半夜、重新整理、告訴大家。用法看 tests/game.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const MORE = `for(const k of KEYS)IMG[k]=FACE[k]=new Image;var btns=e=>e.children.flatMap(c=>c&&c.tagName==='BUTTON'?[c]:c&&c.children?btns(c):[]),txt=b=>(b.textContent||'')+b.children.map(c=>typeof c==='string'?c:c?txt(c):'').join('');
  var btn=s=>btns($('caseBody')).concat(btns($('caseActs'))).find(b=>txt(b).includes(s)),page=()=>txt($('caseTitle'))+txt($('caseBody')),acts=()=>btns($('caseActs')).map(txt).join();
  var label=id=>isRole(id)?(caseMan('~'+id)?caseManTask(id).word:''):caseItem(F[id])?.[0]||'';
  /* 真的走到旁邊再按：NPC 站在正下方，家具打開物品選單 */
  var use=id=>{$('case').close();$('item').close();if(isRole(id)){const m=caseMan('~'+id),x=S.x,y=S.y;S.x=m.x;S.y=m.y+12;S.dir=3;step(1);const q=near;S.x=x;S.y=y;if(q?.npc!==id)throw Error('按不到 '+id);q.use()}else{openItem(F[id]);btns($('itemActs')).find(b=>txt(b)===label(id)).onclick()}};
  var truth=()=>caseMake(caseNow().n),right=()=>{const q=truth();return caseAnswer(q.who,q.hour,q.mark)};`;
/* 一支手機，phone 傳同一個就是重新整理 */
const fresh = (role = 'lulu', who = '@阿明', phone = {}, o = {}) => { const g = load({ phone, ...o }), r = c => g.run(c); r(`${MORE};clockAt=1;join('${role}','${who}');S.x=24*T;S.y=9*T;step(3)`); g.writes.length = 0; return { g, r }; };
const ids = ['kucha', 'jincheng', 'huajiang', 'guagua', 'afu', 'plant1', 'shoes', 'zirou'], things = ['plant1', 'shoes'], solve = r => { r("use('lulu')"); ids.forEach(id => r(`use('${id}')`)); r("$('case').close();use('lulu')"); };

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
    r("use('lulu')"); t('LuLu 說明案情', r("$('case').open") && r('page()').includes('不見了')); t('方向鍵可以選', r("MENUS.includes('case')")); r("$('case').close();step(2)");
    t('左上角出現線索本', r("$('caseBtn').hidden+$('caseBtn').textContent"), 'false線索本 0／8'); t('接案後七個人都在', r('caseMen().map(m=>m.r).sort().join()'), ['lulu', ...ids.filter(id => !things.includes(id))].sort().join()); t('只有兩件東西要檢查', r("FURN.filter(f=>caseItem(f)?.[0]==='檢查').map(f=>f.id).sort().join()"), things.join());
    t('頭上有名字', r("caseTag.lulu.textContent"), 'LuLu的分身'); t('NPC 不算在線上的人', r('crew().length+Object.keys(P).join()'), '1@阿明');
    r("$('caseBtn').onclick()"); t('線索不到齊不能回答', r("btn('線索到齊').disabled")); t('線索本說人在哪裡', r("page().includes('茶哥（'+caseWhere('kucha')+'）')&&page().includes('還沒問，在')")); r("btn('給我提示').onclick()"); t('提示說在哪裡', r("$('caseNote').textContent==='LuLu：汝還沒去問茶哥，就在'+caseWhere('kucha')+'。'")); t('按了沒有用', r('right()'), '');
    for (const id of ids) { r(`use('${id}')`); t(id + '說出線索', r('page()').includes(r(`caseClue('${id}',truth())`))); t(id + '問過了', r(`label('${id}')`), things.includes(id) ? '' : '聊聊'); }
    t('都問完了', r('page()').includes('線索都到齊了')); r("btn('打開線索本').onclick()"); t('線索本有證人和現場的線索', r("CASE_IDS.filter(id=>!CASE_WHO.includes(id)).every(id=>page().includes(caseClue(id,truth())))")); t('嫌疑人旁邊寫著時間和同伴', r("CASE_WHO.every((_,i)=>{const c=caseTea(i,truth());return page().includes(`${c.h}和${c.y}在露台，${c.o}在屋裡。`)})"));
    r("btn('給我提示').onclick()"); const h1 = r("$('caseNote').textContent"); r("btn('給我提示').onclick()"); t('兩個提示', h1.includes('茶哥') && r("$('caseNote').textContent").includes('盆栽'));
    r("btn('劃掉').onclick()"); t('劃掉', r('caseNow().off.join()+page().includes("晉丞")'), '0true'); r("btn('放回來').onclick()"); t('放回來', r('caseNow().off.join()'), ''); r("btn('劃掉').onclick();btn('說出答案').onclick()");
    t('沒選完不能送出', r("btn('還有 3 題沒選').disabled")); r("{const q=truth();btns($('caseBody'))[q.who].onclick();btns($('caseBody'))[4+q.hour].onclick()}"); t('還少一題', r("btn('還有 1 題沒選').disabled")); r("btns($('caseBody'))[6+1-truth().mark].onclick()"); t('選完可以送出', r("btn('就是這樣').disabled"), false);
    r("btn('就是這樣').onclick()"); t('人對，腳印錯：像用猜的', r("$('caseNote').textContent").includes('用猜的') && !r('caseNow().done'));
    r('{const q=truth(),x=q.out[q.hour][0];caseAnswer(x,q.hour,q.mark)}'); t('那時候在露台', r("$('caseNote').textContent").includes('正在露台喝紅茶'));
    r("btns($('caseBody'))[6+truth().mark].onclick();btn('就是這樣').onclick()"); t('破案', r("page().includes('破案了')&&page().includes(CASE_FOLK[CASE_WHO[truth().who]].own)")); t('錯兩次的稱號', r('page()').includes('路過的熱心民眾')); t('說明紫柔的八卦', r('page().includes(CASE_FOLK[CASE_WHO[truth().odd]].why)'));
    t('從頭到尾沒有傳任何東西', g.writes.filter(([p]) => !/^world\/people/.test(p)).length, 0); t('沒有給錢', r('money'), r('purse().c'));
    r("$('case').close();step(2)"); t('破案後收起來', r("$('caseBtn').hidden+label('buffet')+FURN.filter(f=>caseItem(f)).length+caseMen().map(m=>m.r+caseManTask(m.r).word)"), 'true看今天的案件1lulu看結局');
    /* 告訴大家 */
    r("use('buffet')"); await r("btn('告訴大家').onclick()"); const chat = g.writes.filter(([p]) => /chat\//.test(p)); t('頻道一則訊息', chat.length, 1); t('LuLu 說吾，不說出犯人', chat[0][1].text, '吾破了甜甜圈失竊案，稱號是路過的熱心民眾！'); t('只能說一次', r("btn('告訴大家了').disabled")); await r('caseTell()'); t('不會重複', g.writes.filter(([p]) => /chat\//.test(p)).length, 1); }
  { const { r } = fresh('mama'); solve(r); t('第一次就對', r('right()+caseRank(caseNow())'), 'win名偵探'); r('commit=async()=>{throw 1}'); t('沒送出', await r('caseTell()'), false); t('可以再試', r("$('caseNote').textContent.includes('沒有送出')&&!btn('告訴大家').disabled&&!Object.keys(W.chat).length")); r('online=false'); await r('caseTell()'); t('斷線時先不送', r("$('caseNote').textContent").includes('連線中斷')); }
  { const { r } = fresh('mama'); solve(r); r('{const q=truth(),x=[0,1,2,3].find(i=>i!==q.who&&!q.out[q.hour].includes(i));caseAnswer(x,q.hour,q.mark)}'); t('腳印不合', /且慢。地上的是(襪子印，.*穿著拖鞋|拖鞋印，.*穿著襪子)/.test(r("$('caseNote').textContent"))); t('第二次答對', r('right()+caseRank(caseNow())'), 'win見習偵探'); }

  /* ── 帳號和角色 ── */
  { const { r } = fresh('guagua', '@小美', {}, { search: '?case=0' }); t('網址固定題目', r("use('buffet');caseNow().n"), 0); r("$('case').close();caseOpen()"); t('線索本標出自己', r('page()').includes('呱呱（這是你）')); r("$('case').close()");
    r('caseFix([...Array(CASE_ALL).keys()].find(n=>CASE_WHO[caseMake(n).who]==="guagua"))'); solve(r); r('right()'); t('犯人是自己的角色', r('page()').includes('那不就是我嗎')); }
  { const { r } = fresh('mama', '@小美', {}, { search: '?case=5', host: 'yuiliou.github.io' }); t('正式網站不能固定題目', r('caseFixed'), null); }
  { const phone = {}, a = fresh('lulu', '@阿明', phone); a.r("use('buffet');use('kucha');use('shoes');caseNow().off.push(2);caseSave()"); const b = fresh('afu', '@阿明', phone);
    t('重新整理、換角色，進度還在', b.r('caseNow().got.join()+caseNow().off.join()'), 'kucha,shoes2'); t('扮演 LuLu 時，站著的是分身', a.r("$('case').close();caseGo('open');page()").includes('LuLu的分身') && !b.r("caseGo('open');page()").includes('分身')); const c = fresh('lulu', '@小美', phone); t('別的帳號從頭開始', c.r('caseNow()'), null); t('同一天同一題', c.r("use('buffet');caseNow().n"), a.r('caseNow().n')); t('不會蓋掉別人的', fresh('lulu', '@阿明', phone).r('caseNow().got.length'), 2); }
  for (const [name, v] of [['字', '"壞掉"'], ['少欄位', '{d:1}'], ['超出範圍', '{d:1,n:999,got:["kucha"]}']]) { const { r } = fresh('lulu', '@阿明', { lodge: `{"case":{"@阿明":${JSON.stringify(eval('(' + v + ')'))}}}` }); t('壞掉的進度當成沒有：' + name, r('caseNow()'), null); }
  { const { r } = fresh('lulu', '@阿明', { lodge: '{"case":{"@阿明":{"d":1,"n":3,"got":"x","off":[9,"a"],"miss":"q"}}}' }); t('欄位壞掉就用空的', r('JSON.stringify(caseNow())'), '{"d":1,"n":3,"got":[],"off":[],"miss":0,"done":false,"told":false}'); }

  /* ── 換日 ── */
  { const { r } = fresh(), H = 36e5, d = r('caseDay()'); r(`pass(${H}*(24-(srv()/${H}+8)%24)-1000)`); t('台灣時間半夜前是同一天', r('caseDay()'), d); r("use('buffet');use('kucha')"); r('pass(2000)'); t('半夜換一天', r('caseDay()'), d + 1); t('沒解完的繼續解', r('caseNow().got.length+" "+caseNow().d'), '1 ' + d);
    ids.slice(1).forEach(id => r(`use('${id}')`)); r('right()'); t('解完就換今天的', r("caseNow()+label('buffet')"), 'null調查甜甜圈失竊案'); r("$('case').close();use('buffet')"); t('新的一題', r('caseNow().d+" "+caseNow().n'), `${d + 1} ${(d + 1) * 155 % 384}`); }
  { const { r } = fresh(); r('clockAt=0'); t('還沒對時不能接案', r("caseItem(F.buffet)"), null); }

  /* ── NPC ── */
  { const { r } = fresh('mama'); r("use('lulu');$('case').close();step(2)"); t('都站在民宿裡走得到的地方，不擠在一起', r("{const a=caseMen(),c=counterMan();a.every(m=>{const x=m.x/T|0,y=m.y/T|0;return walk(x,y)&&!solid[at(x,y)]&&reached[at(x,y)]&&counterIn(x,y)})&&a.every((m,i)=>[c,...a.slice(i+1)].every(o=>Math.hypot(o.x-m.x,o.y-m.y)>20))}"));
    t('從下面、左右走過去都按得到本人，不會變成旁邊的家具', r("caseMen().filter(m=>[[0,22,3],[-20,0,2],[20,0,1]].some(([a,b,d])=>{S.x=m.x+a;S.y=m.y+b;S.dir=d;if(solid[at(S.x/T|0,S.y/T|0)])return false;step(1,false);return near?.npc!==m.r||near.word==='坐船'})).map(m=>m.r).join()"), '');
    t('分散在至少四個房間', r("new Set(caseMen().map(m=>caseWhere(m.r))).size") >= 4);
    r("var spotOf=r=>{const m=caseMan('~'+r);return m.x+','+m.y},was=spotOf('kucha'),wx=caseMan('~kucha').x/T|0,wy=caseMan('~kucha').y/T|0;W.items.sofa={x:wx,y:wy,px:0,py:0,by:me,at:1};layout();step(1)"); t('家具擺到腳下就換位置', r("spotOf('kucha')!==was&&!solid[at(caseMan('~kucha').x/T|0,caseMan('~kucha').y/T|0)]"));
    r("use('kucha');$('case').close();use('kucha');step(1)"); t('問過以後可以聊聊', r("BUB['~kucha'].e.textContent===CASE_SEEN.kucha.say&&caseManTask('kucha').word"), '聊聊'); r("use('kucha')"); t('第二次演兩個人的對話，可以跳下一句', r("caseManTask('kucha').word==='下一句'&&cues.length>1&&cues.every(q=>q.text&&[me,'~kucha'].includes(q.k))")); }
  { const { r } = fresh('mama'); r("use('lulu');use('kucha');$('case').close();step(2);$('sight').hidden=$('landOut').hidden=true;$('toast').className='';$('caseBtn').getBoundingClientRect=()=>({left:10,top:200,right:120,bottom:244})"); t('平常左上角不用讓開', r('sideShy()'), false);
    r("use('kucha');step(1);BUB['~kucha'].e.hidden=false;BUB['~kucha'].e.getBoundingClientRect=()=>({left:90,top:210,right:270,bottom:260})"); t('NPC 的泡泡碰到左上角時，左上角先讓開', r('sideShy()')); r("BUB['~kucha'].e.hidden=true"); t('說完就回來', r('sideShy()'), false); }
  { const { r } = fresh('mama'); t('每一對都有話聊', r("use('lulu');KEYS.filter(k=>k in CASE_STAND&&k!=='lulu').every(b=>KEYS.every(k=>{S.r=k;cues.length=0;caseTold[b]=0;caseChat(b);return cues.length>1&&cues.every(q=>q.text)}))")); }
  { const { g, r } = fresh('kucha'); r("use('lulu');use('kucha');$('case').close();caseTold.kucha=0;use('kucha')"); t('和自己的分身聊', r("cues.length"), 2); t('聊天不傳到雲端', g.writes.filter(([p]) => !/^world\/people/.test(p)).length, 0); }
  { const { r } = fresh('mama'); r("use('lulu');$('case').close();S.z=true;S.x=caseMan('~kucha').x;S.y=caseMan('~kucha').y+12;step(1)"); t('倒下時不能問', r('near'), null); }

  /* ── 東西不見了 ── */
  { const { r } = fresh('mama'), gone = id => `W.items.${id}={x:F.${id}.x,y:F.${id}.y,px:0,py:0,by:me,at:1,gone:true};`; r(['buffet', ...things].map(gone).join('') + 'layout();step(2)'); t('都收起來了', r("['buffet','plant1','shoes'].some(id=>FURN.includes(F[id]))"), false);
    r("use('lulu')"); t('餐桌不在也能接案', r('!!caseNow()')); ids.filter(id => !things.includes(id)).forEach(id => r(`use('${id}')`)); r("caseGo('book');btn('給我提示').onclick()"); t('提示去問 LuLu', r("$('caseNote').textContent").includes('不在民宿裡了'));
    for (const id of things) { t('LuLu 有線索', r("label('lulu')"), '問線索'); r("use('lulu')"); t('LuLu 轉述' + id, r('page()').includes(r(`F.${id}.n`) + '被搬走之前') && r(`caseNow().got.includes('${id}')`)); } r("use('lulu')"); t('還是能破案', r('page()').includes('嫌疑人') && r('right()'), 'win'); }
  { const { r } = fresh('mama'); r("use('lulu');$('case').close();W.items.shoes={x:10,y:50,px:0,py:0,by:me,at:1};layout()"); t('搬到空地的也由 LuLu 轉述', r("label('shoes')+label('lulu')"), '問線索'); }

  /* ── 不打擾別的功能 ── */
  { const { r } = fresh(); r("use('buffet');$('case').close();S.y=33*T;S.x=21*T;step(2)"); t('在院子時收起來', r("$('caseBtn').hidden")); r('S.x=24*T;S.y=9*T;step(2)'); t('回來又出現', r("$('caseBtn').hidden"), false); r("S.z=true;deadAt=clock;step(1);$('caseBtn').onclick()"); t('倒下時打不開', r("$('case').open"), false); }
  { const { r } = fresh(); r("use('buffet');$('case').close();tryOut('chair',2);caseOpen()"); t('搬東西時打不開', r("$('case').open"), false); }
  console.log(bad ? `小案件 ${bad}/${n} 沒過` : `小案件 ${n} 項全過`); process.exitCode = bad ? 1 : 0;
})();
