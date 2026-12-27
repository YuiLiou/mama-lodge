/* 故事模式「最後一小時」：資料有沒有接好、從頭玩到每一種結局、線索夠不夠推出答案、時間夠不夠問完、單人模式不影響別人、重新整理、離開後換回角色。用法看 tests/game.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const MORE = `for(const k of KEYS)IMG[k]=FACE[k]=new Image;var btns=e=>e.children.flatMap(c=>c&&c.tagName==='BUTTON'?[c]:c&&c.children?btns(c):[]),txt=b=>(b.textContent||'')+b.children.map(c=>typeof c==='string'?c:c?txt(c):'').join('');
  var page=()=>txt($('eveTitle'))+txt($('eveBody')),all=()=>btns($('eveBody')).concat(btns($('eveActs'))),said=[];
  /* 按視窗裡的按鈕：等 0.3 秒讓它可以按 */
  var press=s=>{step(9,false);const b=all().find(b=>txt(b).includes(s)&&!b.disabled);if(!$('eve').open||!b)throw Error('沒有按鈕「'+s+'」：'+eveView+' '+all().map(txt).join('|'));b.onclick()};
  /* 把正在說的話聽完，記下每一句 */
  var hear=()=>{while(npcTalk){said.push($('npcName').textContent+'：'+$('npcText').textContent+$('npcRest').textContent);npcNext();npcNext()}};
  /* 故事自己往下演，直到自由調查、需要選擇的頁面，或結束 */
  var flow=()=>{for(let i=0;i<400;i++){hear();step(3,false);if(npcTalk)continue;if(!eveOn()||eveFree()&&!$('eve').open)return eveNow().step;if($('eve').open){if(['card','env','clue','lens'].includes(eveView))$('eve').close();else return eveView}}throw Error('卡住了 '+eveNow().step)};
  /* 走到旁邊，確定按得到才按 */
  var walkTo=(x,y,ok)=>{for(const[a,b,d]of[[0,14,3],[-16,0,2],[16,0,1],[0,-14,0]]){S.x=x+a;S.y=y+b;S.dir=d;if(block(S.x,S.y))continue;step(1,false);if(near&&ok(near))return true}return false};
  var settleAll=()=>{for(let i=0;i<900&&eveMen().some(m=>m.path.length);i++)step(1,false)};
  var meet=r=>{settleAll();const m=caseMan('~'+r);if(!walkTo(m.x,m.y,q=>q.npc===r))throw Error('按不到 '+r+' '+eveNow().min);near.use()};
  var look1=id=>{const q=eveThings().find(q=>q.id===id);if(!q||!walkTo(q.x,q.y,k=>k.eve===id))throw Error('按不到 '+id);near.use();$('eve').close();step(1,false)};
  /* 問某個人的某一題，真的從選單按 */
  var ask=(r,id)=>{const q=EVE_ASK[r].find(q=>q.id===id);if(!$('eve').open||eveWith!==r){$('eve').close();meet(r)}press(q.q);hear();step(1,false)};
  var topics=()=>EVE_WHO.filter(r=>!eveAsleep(r)).flatMap(r=>eveTopics(r).map(q=>[r,q.id]));
  /* 認真的玩家：看得到的都看，問得到的都問，直到時間到或沒東西問 */
  var sweep=(skip=()=>false)=>{while(eveFree()){const q=eveThings().find(q=>q.mark),a=topics().find(a=>!skip(a[1]));if(q){$('eve').close();look1(q.id)}else if(a)ask(...a);else break}$('eve').close()};
  var begin=()=>{const m=caseMan('~lulu');S.x=m.x;S.y=m.y+12;S.dir=3;step(1);near.use();press(EVE_NAME);press('開始')};`;
const fresh = (role = 'lulu', who = '@阿明', phone = {}, o = {}) => { const g = load({ phone, ...o }), r = c => g.run(c); r(`${MORE};join('${role}','${who}');S.x=24*T;S.y=9*T;step(3)`); g.writes.length = 0; return { g, r }; };
const cloud = g => g.writes.filter(([p]) => !/^world\/people/.test(p)).length;
/* 走完前兩輪，停在第三輪可以調查的時候 */
const third = (r, full) => { r('begin();flow()'); for (let i = 1; i < 3; i++) { if (full) r('sweep()'); r("if(eveFree()){meet('lulu');press('結束這一輪');press('喊大家合照')}flow()"); if (i === 2) r("press('別的辦法');press('合照時全員牽手');flow()"); r(i === 1 ? "press('因為沒有被拍進合照');press('就是這樣')" : "press('安哥');press('我覺得是這個人')"); r('flow()'); } };
const votes = (r, who, aid) => r(`flow();press('${who}');press('請紫柔問');flow();{const a=btns($('eveBody'));step(9);a[EVE_WHO.indexOf('${who === '馬馬' ? 'mama' : 'alu'}')].onclick();btns($('eveBody'))[9+EVE_WHO.indexOf('${aid}')].onclick()}press('就是這兩個人');flow()`);

(() => {
  /* ── 資料 ── */
  { const { r } = fresh(); const words = r('JSON.stringify([EVE_CARD,EVE_RULES,EVE_ENVELOPE,EVE_SCENE,EVE_TABLE,EVE_HINT,EVE_FAQ,EVE_CLUE,EVE_DREAM,EVE_ASK,EVE_HI,EVE_FEAR,EVE_FOLLOW,EVE_PHONE,EVE_OTHER,EVE_WHY,EVE_END,EVE_TRUTH,EVE_WISH,EVE_ALIAS])');
    t('不推測性別', (words.replace(/其他/g, '').match(/[他她]/g) || []).length, 0); t('LuLu 說吾', r("JSON.stringify([Object.values(EVE_SCENE).flat(2).join('/').split('/').length>9,EVE_FAQ.map(q=>q[1]),EVE_HINT,EVE_TABLE.map(q=>[q.hint,q.right,q.told]),EVE_OTHER.map(q=>q[1])]).includes('我')"), false);
    t('代號不重複', r('EVE_IDS.length===new Set(EVE_IDS).size')); t('九個人都有問題、招呼、站的位置和回答', r("EVE_WHO.length===9&&EVE_WHO.every(k=>EVE_ASK[k].length>4&&EVE_HI[k].length===3&&EVE_FEAR[k].length===2&&EVE_FOLLOW[k]&&EVE_PHONE[k]&&EVE_ALIAS[k]&&EVE_STAND.every(([,s])=>s[k])&&EVE_POSE[k]&&EVE_FINAL[k])"));
    t('需要的線索都存在，而且那一輪拿得到', r("EVE_WHO.flatMap(k=>EVE_ASK[k]).filter(q=>(q.need||[]).some(id=>{const c=EVE_CLUE[id],a=EVE_WHO.flatMap(k=>EVE_ASK[k]).find(j=>j.id===id);return!(c||a)||(c||a).r>(q.late?4:q.r)})).map(q=>q.id).join()"), '');
    t('每一題都有問、有答、有筆記', r("EVE_WHO.flatMap(k=>EVE_ASK[k]).every(q=>q.q&&q.a.length&&q.a.every(s=>s)&&q.n&&q.r>=1&&q.r<=3)")); t('東西都有圖', r("Object.values(EVE_CLUE).every(q=>!q.at||EVE_ART[q.art])&&!!EVE_ART.camera")); t('一句不會太長', r("EVE_WHO.flatMap(k=>EVE_ASK[k]).flatMap(q=>q.a).flatMap(npcCut).filter(s=>s.length>75).join()"), '');
    t('全部問完的時間夠', r("EVE_WHO.flatMap(k=>EVE_ASK[k]).filter(q=>!q.free).length*EVE_ASK_MIN+Object.values(EVE_CLUE).filter(q=>q.at).length*EVE_LOOK_MIN") <= 54 * 3); }

  /* ── 線索推得出答案，而且只有一個 ── 只看線索的文字 */
  { const { r } = fresh(), c = JSON.parse(r('JSON.stringify(EVE_CLUE)')), name = JSON.parse(r('JSON.stringify(Object.fromEntries(EVE_WHO.concat("kucha").map(k=>[CAST[k].n,k])))')), note = id => r(`EVE_WHO.flatMap(k=>EVE_ASK[k]).find(q=>q.id==='${id}').n`), people = s => Object.keys(name).filter(k => s.includes(k));
    const gold = people(c.glitter.t).filter(k => k !== '紫柔'), dot = c.ledger.t.split('\n').filter(s => s.includes('●')).map(s => s.slice(0, 2)).filter(k => k !== '花醬'), staff = people(c.unlock.t.split('只有')[1]).filter(k => !['茶哥', '嘎哥'].includes(k));
    t('紫柔有不在場證明', /視訊/.test(note('z1'))); t('花醬有不在場證明', /23:38 到 23:44/.test(note('h5'))); t('嘎哥有不在場證明', /23:20 嘎哥一直在露台講電話/.test(note('f4'))); t('裝卡的人剩兩個', gold.join(), '馬馬,阿嚕'); t('寫字條的人剩兩個', dot.join(), '馬馬,阿嚕'); t('阿嚕第 1 次沒入鏡', c.video.t.includes('沒進去拍照：阿嚕')); t('解鎖平板的只剩馬馬', staff.join(), '馬馬');
    t('答案', r('CAST[EVE_ANCHOR].n+CAST[EVE_AID].n+EVE_WHY.map(q=>q.pick[q.yes]).join()'), '馬馬安哥真的拍到一張全員到齊的合照,怕以後再也湊不齊'); }

  /* ── 認真玩一次，第一次就全部猜對 ── */
  { const { g, r } = fresh('lulu', '@阿明'); t('找 LuLu 先選要調查哪一件', r("{const m=caseMan('~lulu');S.x=m.x;S.y=m.y+12;S.dir=3;step(1);near.use();eveView+near.word}"), 'pick接案'); r("$('eve').close()"); r("begin()"); t('變成茶哥', r('roleOf(me)+eveNow().was+eveOn()'), 'kuchalulutrue'); t('不能換角色', r("roleBlock()"), '故事結束或離開後再換角色');
    t('演到可以自由調查', r('flow()'), 'free'); t('LuLu 開場', r("said.some(s=>s.includes('已經是第 8 次了'))&&said.some(s=>s.includes('又來了'))")); t('從 23:05 開始', r("eveNow().min+$('eveBtn').textContent"), '5第一輪　23:05　線索本'); t('流程牌自動拿到', r('eveNow().got.join()'), 'flow');
    t('十個人都在（含 LuLu）', r('caseMen().map(m=>m.r).sort().join()'), ['lulu', 'mama', 'gage', 'alu', 'zirou', 'ange', 'huajiang', 'guagua', 'jincheng', 'afu'].sort().join()); t('家具和櫃檯不能用', r("S.x=344;S.y=400;var notMine=[];for(const f of FURN){S.x=(f.x+f.w/2)*T;S.y=(f.y+f.d)*T+8;S.dir=3;step(1);if(near&&!near.npc&&!near.eve)notMine.push(f.id)}notMine.join()"), '');
    r("$('noteBtn').disabled=false;ui()"); t('蓋房子、字條、動態先關起來', r("$('shopBtn').disabled&&$('noteBtn').disabled&&$('feedBtn').disabled")); t('不能閒晃', r('wanderStart()'), false);
    t('走不出大門', r("S.x=21*T;S.y=26*T;keys.add('d');for(let i=0;i<90;i++)step(1);keys.clear();S.y<YARD*T&&!outdoors()"));
    t('有事要晚一點才問得到', r("eveTopics('jincheng').some(q=>q.id==='j3')"), false); r("ask('mama','m1')"); t('問一題過兩分鐘，記下來', r("eveNow().min+(eveHas('m1')?'有':'')"), '7有'); t('還有問題就回到選單', r("$('eve').open&&eveView+eveWith"), 'npcmama'); r("$('eve').close();look1('health')"); t('檢查一次過一分鐘', r('eveNow().min'), 8); r("look1('health')"); t('再看不花時間', r('eveNow().min'), 8);
    r("meet('ange');press('你給呱呱吃什麼藥');$('npcTalk').close();step(2)"); t('沒聽完不算問過，也不花時間', r("eveHas('n2')+eveNow().min"), 8); r("$('eve').close();ask('guagua','u0')"); t('說相信呱呱不花時間', r("eveHas('u0')+eveNow().min"), 9);
    r('sweep()'); t('第一輪時間到就討論', r('flow()'), 'table'); t('23:50 之後呱呱睡著', r("{const o=eveNow(),s=o.step;o.step='free';const v=eveAsleep('guagua')+eveTask('guagua').word;o.step=s;v}"), 'true叫醒'); r("press('因為發燒');press('就是這樣')"); t('答錯先給提示', r("$('eve').open&&$('eveNote').textContent.includes('健康 App')")); r("press('因為沒有被拍進合照');press('就是這樣')"); t('下一輪', r('flow()+eveNow().round+eveNow().lap+eveNow().min'), 'free295');
    t('茶哥喊合照', r("said.some(s=>s.startsWith('茶哥：大家過來'))")); t('第一輪的東西都收進來了', r("['health','remote','paint','tablet','memo'].every(eveHas)")); t('字條換成第二輪的', r("eveThings().filter(q=>q.art==='memo').map(q=>q.id).join()"), 'memo2');
    t('LuLu 提醒可以一起行動', r("eveTask('lulu').mark")); r("meet('lulu');press('一起行動');press('跟蹤某個人');press('安哥')"); t('跟蹤的結果', r("npcTalk.all.map(q=>q.text).join('')").includes('筷子')); t('不會只有一個人可疑', r("npcTalk.all.map(q=>q.text).join('')").includes('各跟丟了一次')); r('hear();step(1)'); t('只能做一件', r("eveActs('x','y');eveNow().act[0]"), '跟蹤安哥'); r('sweep()'); t('沒東西問了，LuLu 頭上有放大鏡', r("!eveFree()||eveTask('lulu').mark")); r("if(eveFree()){meet('lulu');press('結束這一輪');press('喊大家合照')}"); t('第二輪討論', r('flow()'), 'table'); r("press('安哥');press('我覺得是這個人')"); t('不會說對不對', r("npcTalk.all.map(q=>q.text).join('')").includes('不回答對不對'));
    t('第三輪', r('flow()+eveNow().round'), 'free3'); t('大家還不肯說秘密', r("EVE_WHO.flatMap(k=>eveTopics(k)).some(q=>q.late)"), false); t('相機可以再看', r("{const q=eveThings().find(q=>q.id==='camera');walkTo(q.x,q.y,k=>k.eve==='camera')&&near.use();eveView+page().includes('金色亮粉')}"), 'lenstrue'); r("$('eve').close();sweep();if(eveFree()){meet('lulu');press('開始排除輪')}"); t('排除輪開始', r('flow()+eveNow().late+(eveNow().min>=35)'), 'freetruetrue'); t('後段線索公開', r("['video','unlock','album','invite'].every(eveHas)")); r('sweep()');
    t('認真的玩家問得完重要的事', r("['z1','z5','h5','f4','g7','g5','a6','u2','legend','n4','n5','h4'].filter(id=>!eveHas(id)).join()"), ''); t('有證據時安哥會自首，但不說是誰', r("eveHas('n8')&&!said.some(s=>s.startsWith('安哥')&&s.includes('馬馬'))"));
    r("$('eveBtn').onclick()"); for (const [tab, s] of [['證物', '雲端相簿'], ['人物', '福委會主席'], ['信封', '呱呱的夢話'], ['規則', '投票']]) { r(`press('${tab}')`); t('線索本：' + tab, r(`page().includes('${s}')`)); } r("press('人物');press('劃掉')"); t('可以劃掉人', r('eveNow().off.join()'), 'mama'); r("press('放回來');$('eve').close()");
    if (r('eveFree()')) r("meet('lulu');press('開始投票')"); t('紫柔問問題', r('flow()'), 'fear'); r("press('馬馬');press('請紫柔問')"); t('馬馬露出破綻', r("flow()+said.some(s=>s.includes('大家還會一起跨年嗎'))"), 'votetrue'); t('投票前可以翻線索本再回來', r("press('翻線索本');press('回上一頁');eveView"), 'vote');
    r("var pickTwo=(a,b)=>{step(9);btns($('eveBody'))[EVE_WHO.indexOf(a)].onclick();btns($('eveBody'))[9+EVE_WHO.indexOf(b)].onclick()};pickTwo('ange','ange')"); t('不能選同一個人', r("all().find(b=>txt(b)==='就是這兩個人').disabled")); r("pickTwo('mama','ange');press('就是這兩個人')"); t('說對錨點，再問動機', r('flow()'), 'why');
    r("press('真的拍到');press('怕以後再也湊不齊');press('這就是原因')"); t('完美結局', r("flow()+eveNow().end"), 'finstar'); t('自白、真相和願望都說完', r("['我怕明年又少了誰','藥是我沒換的','共犯是安哥','碼頭見','還會有下一次'].every(s=>said.some(l=>l.includes(s)))")); t('有合照', r("page().includes('2027')&&eveNow().best"), 'star'); r("$('eve').close();step(3)");
    t('結束後換回原本的角色', r('roleOf(me)+eveOn()+eveNow().step'), 'lulufalsedone'); t('其他人離開，按鈕也收起來', r("caseMen().map(m=>m.r).join()+$('eveBtn').hidden"), 'lulutrue'); t('從頭到尾沒有傳解謎的資料', cloud(g), 0); t('沒有給錢', r('money'), r('purse().c')); r("begin()"); t('可以再玩一次，記得最好的結局', r('eveNow().step+eveNow().best+eveNow().got.length'), 'openstar0'); }

  /* ── 其他結局 ── */
  { const { r } = fresh('mama'); third(r); t('都不問也能走到第三輪', r('eveNow().round+eveNow().step'), '3free'); r("meet('lulu');press('開始排除輪');flow();meet('lulu');press('開始投票')"); votes(r, '阿嚕', 'ange'); t('指認錯人，時間重來', r('eveView+eveNow().tries'), 'lost1'); t('不會說出真相', r("page().includes('馬馬')"), false); r("press('回到第三輪')"); t('回到第三輪，線索還在', r("flow()+eveNow().round+eveNow().lap+eveNow().late+eveHas('album')"), 'free311truetrue');
    r("meet('lulu');press('開始投票')"); votes(r, '馬馬', 'gage'); r("press('讓宵夜');press('怕自己過氣');press('這就是原因');flow()"); t('動機錯，時間重來', r("eveView+page().includes('原因不對')+said.some(s=>s.includes('你們不懂'))"), 'losttruetrue'); r("press('回到第三輪');flow();meet('lulu');press('開始投票')"); votes(r, '馬馬', 'gage'); r("press('真的拍到');press('怕以後');press('這就是原因');flow()"); t('共犯錯也要重來，不會說出是誰', r("eveView+eveNow().end+page().includes('共犯不是嘎哥')+page().includes('安哥')"), 'losttruefalse'); t('那一段也不會說溜嘴', r("said.slice(-3).some(s=>s.includes('還有一個人在幫忙隱瞞'))&&!said.slice(-3).join().includes('安哥')"));
    t('只能重來，不能直接看答案', r("btns($('eveActs')).map(txt).join()"), '回到第三輪,翻線索本'); r("$('eve').close()"); t('關掉視窗也跳不過去', r('flow()'), 'lost'); r("press('回到第三輪');flow();meet('lulu');press('開始投票')"); votes(r, '馬馬', 'ange'); r("press('真的拍到');press('怕以後');press('這就是原因');flow()"); t('猜到對為止，才有結局', r('eveNow().end+eveNow().tries+eveView'), 'again3fin');
    r("$('eve').close();step(3)"); t('原本的角色回來', r('roleOf(me)'), 'mama'); }
  { const { r } = fresh('kucha', '@茶哥'); third(r); r("meet('lulu');press('開始排除輪');flow();meet('lulu');press('開始投票')"); votes(r, '阿嚕', 'ange'); r("eveLeave();evePage('intro')"); t('還沒猜出來，外面也沒有看真相', r("all().some(b=>txt(b).includes('看真相'))"), false); r("$('eve').close();step(3)"); t('本來就是茶哥', r('roleOf(me)'), 'kucha'); }
  { const { r } = fresh('mama'); third(r); r("meet('lulu');press('開始排除輪');flow();meet('lulu');press('開始投票')"); votes(r, '阿嚕', 'ange'); r("press('回到第三輪');flow();meet('lulu');press('開始投票')"); votes(r, '馬馬', 'ange'); r("press('真的拍到');press('怕以後');press('這就是原因');flow()"); t('重來之後全對', r('eveNow().end+EVE_END[eveNow().end].name'), 'again完美結局'); }
  /* 第二輪沒有一起行動，最後會問一次，也可以什麼都不做；傳說沒問到，呱呱會自己說 */
  { const { r } = fresh('mama'); r("begin();flow();meet('lulu');press('結束這一輪');press('喊大家合照');flow();press('因為發燒');press('就是這樣');press('因為吃了');press('就是這樣');flow()"); t('錯兩次 LuLu 直接說', r("said.some(s=>s.includes('吾說了吧'))+eveNow().step"), 'truefree'); r("meet('lulu');press('結束這一輪');press('喊大家合照')"); t('最後問一次', r('flow()'), 'act'); r("press('什麼都不改變')"); t('呱呱說出傳說', r("flow()+eveHas('legend')"), 'tabletrue'); }
  /* 每一種提案都有結果，也不會說出是誰 */
  { const { r } = fresh('mama'); t('提案的結果不點名', r("EVE_OTHER.length>=18&&EVE_OTHER.every(([a,b])=>a&&b&&!b.includes('馬馬'))")); r("begin();flow();Object.assign(eveNow(),{round:2})"); for (const kind of ['跟蹤某個人', '看某個人的手機']) { r(`eveNow().act=null;$('eve').close();evePage('act');press('${kind}');press('晉丞');hear();step(1)`); t(kind, r('!!eveNow().act&&eveNow().act[0].includes("晉丞")')); } }

  /* ── 單人模式 ── */
  { const { r } = fresh('mama'); r("P['@路人']={x:S.x+8,y:S.y,tx:S.x+8,ty:S.y,v:0,walk:0,r:'afu',on:true,at:srv(),dir:0};step(1);var before=TAG['@路人'].hidden;begin();flow();P['@路人'].at=srv();S.x=P['@路人'].x;S.y=P['@路人'].y;step(2)"); t('看不到其他玩家', r("before+','+TAG['@路人'].hidden+','+(near?.k||'')"), 'false,true,'); r("eveLeave();P['@路人'].at=srv();step(2)"); t('離開後又看得到', r("TAG['@路人'].hidden"), false); t('只有自己的畫面變成晚上', r('skyStage'), null); }
  { const { r } = fresh('mama'); r("evePage('pick');press('三分鐘小案件');step(1)"); t('小案件進行中不能開始故事', r("npcTalk=null;$('npcTalk').close();eveBegin(true);eveOn()"), false); }

  /* ── 重新整理、離開、帳號 ── */
  { const phone = {}, a = fresh('mama', '@阿明', phone); a.r("begin();flow();look1('memo');ask('gage','g1');$('eve').close();step(1)"); const at = a.r('eveNow().min'); const b = fresh('kucha', '@阿明', phone); t('重新整理後接著玩', b.r('flow()+eveOn()+eveNow().min+eveNow().got.join()'), 'freetrue' + at + 'flow,memo,g1'); b.r("$('eveBtn').onclick();press('先離開故事');press('離開');step(2)"); t('先離開，換回原本的角色', b.r('eveOn()+roleOf(me)'), 'falsemama');
    b.r("{const m=caseMan('~lulu');S.x=m.x;S.y=m.y+12;S.dir=3;step(1);near.use()}"); t('可以繼續', b.r('page()').includes('第一輪，繼續')); b.r("press('第一輪，繼續');press('繼續調查');flow()"); t('線索還在', b.r("eveHas('g1')&&eveOn()")); b.r("eveLeave();evePage('intro');press('從頭開始');press('清掉')"); t('從頭開始', b.r('eveNow().step+eveNow().got.length'), 'open0'); const c = fresh('mama', '@小美', phone); t('別的帳號沒有進度', c.r('eveNow()'), null); }
  for (const [name, step, vote, end, say] of [['公布真相', 'truth', ['alu', 'ange'], 'told', '你指認了阿嚕'], ['共犯錯的結局', 'end', ['mama', 'gage'], 'near', '共犯不是嘎哥']]) { const { r } = fresh('kucha', '@阿明', { lodge: JSON.stringify({ eve: { '@阿明': { step, on: true, round: 3, vote, end, was: 'mama' } } }) }); t('舊版看到一半的' + name + '，改成重來', r('flow()+page()').includes(say)); }
  { const { r } = fresh('mama', '@阿明', { lodge: '{"eve":{"@阿明":{"step":"done","round":3,"end":"told","best":"told"}}}' }); r("evePage('intro')"); t('舊版直接公布過的，不算猜出來', r("eveNow().best+all().some(b=>txt(b).includes('看真相'))"), 'false'); }
  { const phone = {}, a = fresh('mama', '@阿明', phone); a.r('begin();flow();eveClose()'); const b = fresh('kucha', '@阿明', phone); t('討論到一半重新整理', b.r('flow()'), 'table'); }
  for (const [name, v] of [['字', '"壞掉"'], ['不認得的段落', '{"step":"constructor","on":true}']]) { const { r } = fresh('lulu', '@阿明', { lodge: `{"eve":{"@阿明":${v}}}` }); t('壞掉的進度當成沒有：' + name, r('eveNow()'), null); }
  { const { r } = fresh('kucha', '@阿明', { lodge: '{"eve":{"@阿明":{"step":"free","on":true,"round":99,"min":-4,"got":["memo","x",3],"off":"a","vote":["kucha"],"was":"誰"}}}' }); t('欄位壞掉就用預設的', r("const q=eveNow();[q.round,q.min,q.got.join(),q.off.length,q.vote.join(),q.was].join('|')"), '3|0|memo|0|,|kucha'); r('step(5)'); t('還是能玩', r('eveFree()')); }

  /* ── 位置 ── 每個時段、三輪，人和東西都站得下、按得到 */
  { const { r } = fresh('mama'); r("begin();flow()"); for (const min of [5, 20, 30, 40, 50]) { r(`eveNow().min=${min};step(1,false);settleAll()`); t(`23:${min} 都走到了`, r("eveMen().every(m=>{const x=m.x/T|0,y=m.y/T|0;return counterIn(x,y)&&walk(x,y)&&!solid[at(x,y)]&&reached[at(x,y)]})")); t(`23:${min} 每個人都按得到`, r("eveMen().filter(m=>!walkTo(m.x,m.y,q=>q.npc===m.r)).map(m=>m.r).join()"), ''); for (const round of [1, 2, 3]) t(`23:${min} 第 ${round} 輪的東西按得到`, r(`eveNow().round=${round};eveThings().filter(k=>!walkTo(k.x,k.y,q=>q.eve===k.id)).map(k=>k.id).join()`), ''); }
    r("eveNow().round=1;eveNow().min=5;step(1,false);settleAll();var tile=caseMan('~mama');W.items.sofa={x:tile.x/T|0,y:tile.y/T|0,px:0,py:0,by:me,at:1};layout();step(1);settleAll()"); t('家具擺到腳下就讓開', r("{const m=caseMan('~mama');!solid[at(m.x/T|0,m.y/T|0)]}")); r("step(30)"); t('畫得出來', r('eveItems(cv,rect(cv),0,0).length'), 6); }
  { const { r } = fresh('mama'); r("begin();flow();eveNow().min=30;step(5)"); t('換時段時用走的', r("eveMen().some(m=>m.path.length)")); }
  console.log(bad ? `最後一小時 ${bad}/${n} 沒過` : `最後一小時 ${n} 項全過`); process.exitCode = bad ? 1 : 0;
})();
