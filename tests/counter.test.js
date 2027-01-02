/* 民宿櫃檯：找櫃檯人員買東西、櫃檯被搬走或圍住時的後備位置、擺在自己的房子、選房間、對白。
   用法和 play.test.js 一樣，看 tests/game.js */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const MORE = `for(const k of KEYS)IMG[k]=FACE[k]=new Image;
  globalThis.go=(x,y,d=3)=>{S.b=null;S.x=x*T;S.y=y*T;S.dir=d;step(1)};globalThis.act=()=>$('act').textContent;globalThis.say0=()=>$('toast').textContent;
  globalThis.buttons=()=>$('itemActs').children.map(b=>b.textContent).join();globalThis.tap=w=>{if(npcTalk)return npcChoose(w);const b=$('itemActs').children.find(b=>b.textContent.startsWith(w));if(!b)throw Error('沒有按鈕 '+w+'：'+buttons());b.onclick()};
  globalThis.man=()=>{const m=counterMan();return[Math.floor(m.x/T),Math.floor(m.y/T)].join()};
  globalThis.good=()=>{const m=counterMan(),x=m.x/T|0,y=m.y/T|0;return walk(x,y)&&!solid[at(x,y)]};
  globalThis.put1=(id,o)=>{W.items[id]={px:0,py:0,by:WHO.afu,at:srv(),...o};layout()};
  globalThis.wallIn=a=>{a.forEach(([x,y],i)=>{W.made['mw'+i]={t:'wall',c:0,k:WHO.afu,x,y,px:x,py:y,by:WHO.afu,at:1}});layout()};
  globalThis.house=(x0,y0,i=0,k=me)=>{for(const[a,b,q]of landHouse(i,0,0)){const x=x0+a,y=y0+b;W.land[landId(x,y)]={x,y,t:q,by:k,at:1}}landSync()};
  globalThis.press=code=>({code,key:'',target:{tagName:'BODY'},preventDefault(){}});`;
const start = (role = 'lulu', who = '@阿明') => { const g = load(), r = c => g.run(c); r(`${MORE}join('${role}','${who}');money=5000;step(2)`); return { g, r, key: code => { r(`globalThis.keyNow=press('${code}')`); for (const f of g.events.keydown) f(r('keyNow')); }, wait: async code => { await r(`(async()=>{${code}})()`); await r('line'); } }; };
const ringed = '[[15,23],[19,23],...[16,17,18].flatMap(x=>[[x,22],[x,24]])]'; /* 櫃檯旁邊的八格 */

(async () => {
  /* ── 走過去買 ── */
  { const { g, r, key } = start();
    t('櫃檯人員站在櫃檯後面', r('man()'), '17,22'); t('位置給地圖用', r('JSON.stringify(counterSpot())'), JSON.stringify({ x: 17.5 * 16, y: 23.5 * 16 }));
    r('go(21.5,24.6,0)'); t('太遠按不到', r('near'), null);
    for (const [name, x, y, d] of [['櫃檯前面', 17.5, 24.6, 3], ['櫃檯左邊', 15.5, 23.8, 2], ['櫃檯人員旁邊', 16.2, 22.6, 2], ['櫃檯後面', 18.4, 22.9, 0]]) { r(`go(${x},${y},${d})`); t(name + '的按鈕', r('act()'), '買東西'); r('interact()'); t(name + '打開選單', r("$('npcTalk').open&&npcOpts()"), '買東西,聊聊,搭車去打史萊姆,整理櫃檯,先不用'); r("npcChoose('整理櫃檯')"); t(name + '整理櫃檯能搬能換色', r("$('item').open&&buttons()"), '搬動,換顏色'); r("$('item').close()"); }
    /* 用鍵盤：空白鍵打開，再選第一個 */
    r('go(17.5,24.6)'); g.writes.length = 0; key('Space'); t('空白鍵就開口問', r("$('npcTalk').open&&npcTalk.all.every(l=>l.r===STAFF)&&npcHeard().endsWith('要買東西，還是聊聊天？')")); t('選單能用方向鍵', r("MENUS.includes('npcTalk')")); t('第一個是買東西，一開始就停在這裡', r("npcOpts().split(',')[0]+document.activeElement.textContent"), '買東西買東西');
    r("tap('買東西')"); t('打開櫃檯', r("!$('npcTalk').open&&$('shop').open&&$('shopTitle').textContent+tab"), '櫃檯goods'); t('賣七種', r('Object.values(TABS).join()'), '家具,專屬,房間,畫畫,寵物,倉庫,藥水'); t('分頁看得到', r("$('tabs').hidden"), false);
    t('走過去、打開都不寫雲端', g.writes.filter(([p]) => !p.startsWith('world/people/')).length, 0);
    r("$('shop').close()"); t('別的地方的商品不賣', r("GOODS.zzz={...GOODS.chair,n:'測試商品',only:'ita'};tab='goods';$('shelf').children=[];stock();JSON.stringify($('shelf').children.map(function f(e){return e.children?e.children.map(f):e})).includes('測試商品')"), false); t('原本的都還在', r("$('shelf').children.filter(e=>e.className==='goods').reduce((n,e)=>n+e.children.length,0)"), r("Object.values(GOODS).filter(q=>!q.own&&!q.only).length-1")); r('delete GOODS.zzz'); }

  /* ── 蓋房子不用找櫃檯 ── */
  { const { r, key } = start(); r('go(30,34)'); t('按鈕寫蓋房子', r("$('shopBtn').textContent"), '蓋房子'); t('H 說明', r("GUIDE.find(([k])=>k[0]==='B')[1]"), '蓋房子');
    key('KeyB'); t('在院子按 B 就能蓋', r("$('shop').open&&tab+$('shopTitle').textContent"), 'land蓋房子'); t('蓋房子也能買家具，看不到要找櫃檯的', r("$('tabs').children.filter(b=>!b.hidden).map(b=>b.textContent).join()"), '蓋房子,家具,專屬,畫畫'); key('KeyB'); t('再按一次關掉', r("$('shop').open"), false);
    r("$('shopBtn').onclick()"); t('換過分頁，再打開還是先看蓋房子', r("$('tabs').children[1].onclick();$('shop').close();$('shopBtn').onclick();tab"), 'land'); r("$('shop').close();shopLand=false;tab='potion';$('shopBtn').onclick()"); t('右上角按鈕', r("$('shop').open&&tab"), 'land'); r("$('shop').close();go(17.5,24.6);interact();tap('買東西')"); t('回櫃檯時停在上次那頁', r('tab'), 'potion'); t('櫃檯看不到蓋房子的分頁', r("$('shopTitle').textContent+$('tabs').children.filter(b=>!b.hidden).map(b=>b.textContent).join()"), '櫃檯家具,專屬,房間,畫畫,寵物,倉庫,藥水'); }
  /* ── 從「蓋房子」買家具 ── 人在哪裡都可以，有自己的房子就先選那裡 */
  for (const [where, x, y] of [['農村', 21, 38], ['二區', 5, 84], ['伊達邵', 104, 62]]) for (const home of [false, true]) { const { g, r } = start(), n = m => `${where}${home ? '、有房子' : ''} ${m}`;
    r(`go(${x},${y});${home ? 'house(12,84,1);' : ''}$('shopBtn').onclick();$('shelf').children=[];$('tabs').children[TAB_IDS.indexOf('goods')].onclick()`); t(n('切到家具'), r("$('shop').open&&$('shelf').children.length>8&&tab+$('shopTitle').textContent"), 'goods蓋房子');
    r("tryOut('chair',1)"); if (home) { t(n('先選自己的房子'), r("$('itemActs').children.map(b=>b.textContent+b.className).join()"), '擺在民宿alt,擺在我的房子（二區）go'); r("tap('擺在我的房子')"); } t(n('拿在手上'), r("!!C&&C.fresh&&!C.why&&!$('shop').open")); g.writes.length = 0;
    r('put_down(true)'); for (let i = 0; i < 12; i++) await null; t(n('買好了，錢有扣'), r("Object.values(W.made).map(o=>o.t+(landFloor(o.x,o.y)?'房子':counterIn(o.x,o.y)?'民宿':'外面')).join()+(5000-money-GOODS.chair.p)"), `chair${home ? '房子' : '民宿'}0`);
    r("$('shopBtn').onclick();$('tabs').children[1].onclick();tryOut('chair',1);if($('item').open)tap('擺在民宿');put_down(false)"); t(n('不買了就回到同一頁'), r("$('shop').open&&tab+$('shopTitle').textContent+Object.keys(W.made).length"), 'goods蓋房子1'); }

  /* ── 櫃檯被搬動、收起來、圍住 ── */
  { const { r, wait } = start();
    await wait('await stash(F.reception)'); t('不能收進倉庫', r('F.reception.gone'), false); t('選單沒有收起來', r("ITEM.map(q=>q.label(F.reception)).includes('收進倉庫')"), false); t('別的還是可以收', r("ITEM.map(q=>q.label(F.tv)).includes('收進倉庫')"));
    for (const [name, x, y, want] of [['客廳中間', 18, 9, '19,8'], ['靠著牆', 22, 3, ''], ['走廊', 26, 15, '27,14']]) { r(`put1('reception',{x:${x},y:${y}})`); t(name + '：跟著走', r('counterMan().desk&&good()&&Math.hypot(counterMan().x-counterSpot().x,counterMan().y-counterSpot().y)<40')); if (want) t(name + '：站後面', r('man()'), want); t(name + '：同一個房間', r('look[at(counterMan().x/T|0,counterMan().y/T|0)]===look[at(F.reception.x,F.reception.y)]')); }
    /* 民宿裡每一個放得下的位置，櫃檯人員都不能站在牆上或家具上，而且走得到、按得到 */
    t('放在哪裡都買得到', r("(()=>{const bad=[],f=F.reception;for(let y=0;y<30;y++)for(let x=0;x<42;x++){put1('reception',{x:18,y:9});if(problem(f,x,y))continue;put1('reception',{x,y});const m=counterMan();if(!m.desk||!good())bad.push(x+'_'+y)}return bad.join()})()"), '');
    t('搬不出民宿', r("house(10,82);problem(F.reception,11,83)"), '櫃檯要留在民宿裡'); t('一般家具還是可以', r('problem(F.umb,12,84)'), ''); r("put1('reception',{x:16,y:23})"); }
  for (const [name, code] of [['收在倉庫', "put1('reception',{x:16,y:23,gone:true})"], ['放在空地上', "house(10,82,0,WHO.afu);put1('reception',{x:11,y:83})"], ['被家具圍住', `wallIn(${ringed})`]]) {
    const { r, wait } = start(), tag = name + '：'; r(code); t(tag + '櫃檯不能用', r('counterMan().desk'), false); t(tag + '站在玄關走得到的地方', r('good()&&canReach(counterMan().x/T|0,counterMan().y/T|0)&&look[at(counterMan().x/T|0,counterMan().y/T|0)]'), 5);
    t(tag + '地圖指向櫃檯人員', r('Math.abs(counterSpot().x-counterMan().x)<1&&Math.abs(counterSpot().y-counterMan().y)<16'));
    r('go(counterMan().x/T+.9,counterMan().y/T,1)'); t(tag + '按鈕', r('act()'), '買東西'); r('interact()'); t(tag + '選單', r('npcOpts()'), '買東西,聊聊,搭車去打史萊姆,先不用'); r("layout()"); t(tag + '別人搬東西時選單不會關掉', r("$('npcTalk').open"));
    r("tap('買東西');tryOut('chair',1)"); t(tag + '拿在手上', r('!!C&&C.why'), ''); r('put_down(true)'); await wait(''); t(tag + '買到了', r("Object.values(W.made).filter(o=>o.k===me&&o.t==='chair').length+' '+money"), `1 ${5000 - r('GOODS.chair.p')}`);
    if (name === '收在倉庫') { r('go(21.5,24.6);takeOut(F.reception)'); t(tag + '拿得出來', r('C&&C.f===F.reception&&C.why'), ''); r('put_down(true)'); await wait(''); t(tag + '又回到櫃檯', r('counterMan().desk')); }
    if (name === '放在空地上') { r('go(12.5,84.9)'); t(tag + '那張只是家具', r('act()+buttons()').includes('買東西') && r("near.id==='reception'&&!!near.word"), false); } }
  { const { r } = start(); r("{let i=0;for(let y=19;y<=26;y++)for(let x=14;x<=27;x++)if(!(x===21&&y>=24||x===20&&y>=24)){W.made['mf'+i++]={t:'wall',c:0,k:WHO.afu,x,y,px:x,py:y,by:WHO.afu,at:1}}layout()}"); t('玄關幾乎塞滿也站得下', r("good()&&canReach(counterMan().x/T|0,counterMan().y/T|0)")); }
  { const { r } = start(); t('不擋路也不佔格子', r("solid[at(17,22)]+problem(F.umb,17,22)"), '0'); r("put1('umb',{x:17,y:22})"); t('原地擺了家具就換位置', r("man()!=='17,22'&&good()&&F.umb.x===17&&counterMan().desk")); }

  /* ── 擺在自己的房子 ── */
  { const { g, r, wait } = start(); r('go(17.5,24.6);counterShop()');
    r("tryOut('chair',1)"); t('沒有房子就直接擺', r("!!C&&C.y<YARD&&!$('item').open")); r('put_down(false)'); t('不買了就回到櫃檯', r("!C&&$('shop').open&&tab"), 'goods');
    r("house(10,82,0,WHO.afu)"); r("tryOut('chair',1)"); t('別人的房子不算', r('!!C&&C.y<YARD')); r('put_down(false)');
    r('house(20,82);house(115,30,1)'); r("tryOut('chair',1)"); t('有房子先問', r("!C&&$('item').open&&buttons()"), '擺在民宿,擺在我的房子（二區）,擺在我的房子（伊達邵）');
    r('layout()'); t('問到一半不會被關掉', r("$('item').open")); r("$('item').close()"); t('先不要：還在櫃檯', r("!C&&$('shop').open"));
    r("tryOut('chair',1);tap('擺在民宿')"); t('擺在民宿', r("C.why===''&&C.y<YARD&&C.x<LODGE&&!$('shop').open")); r('put_down(false)');
    for (const [z, name] of [[0, '二區'], [1, '伊達邵']]) {
      const at = r('[S.x,S.y].join()'); r(`$('shop').open||showShop();tryOut('table',2);tap('擺在我的房子（${name}）')`); t(name + '從房子裡開始擺', r(`!!C&&C.why===''&&plotAt(C.x,C.y)===${z}&&obj(W.land[landId(C.x,C.y)]).by===me`)); g.writes.length = 0; r('put_down(true)'); await wait(''); t(name + '擺好了', r(`FURN.some(f=>f.t==='table'&&f.k===me&&plotAt(f.x,f.y)===${z})`)); t(name + '人沒有動', r('[S.x,S.y].join()'), at);
      t(name + '存檔欄位沒變', Object.keys(g.writes.find(([p]) => p.startsWith('world/made/'))[1]).join(), 't,c,k,x,y,px,py,by,at'); }
    r("tryOut('art',3,drawing);tap('擺在我的房子（伊達邵）')"); t('畫畫也可以', r("C.f.t+plotAt(C.x,C.y)+C.why"), 'art1'); r('put_down(false)'); r("$('shop').close()");
    await wait('await stash(F.umb)'); r("takeOut(F.umb);tap('擺在我的房子（二區）')"); t('倉庫的也可以', r('C.out&&C.why+plotAt(C.x,C.y)'), '0'); r('put_down(true)'); await wait(''); t('倉庫的擺好了', r('!F.umb.gone&&plotAt(F.umb.x,F.umb.y)'), 0);
    await wait('await stash(F.umb)'); r("takeOut(F.umb);delete W.items.umb;layout();tap('擺在民宿')"); t('問的時候被別人拿走', r('!C&&say0()'), '雨傘桶已經被拿出來了');
    r("S.x=22.5*T;S.y=84.6*T;step();tryOut('chair',1)"); t('人就在房子裡，不用問', r("!!C&&C.why===''&&plotAt(C.x,C.y)")  , 0); r('put_down(false)');
    r("for(let y=83;y<=85;y++)for(let x=21;x<=23;x++)W.made['mz'+x+y]={t:'fence',c:0,k:me,x,y,px:x,py:y,by:me,at:1};layout();go(17.5,24.6);$('shop').open||showShop();tryOut('chair',1);tap('擺在我的房子（二區）')"); t('房子塞滿時停在那裡，讓人自己移', r("!!C&&plotAt(C.x,C.y)===0&&C.why!==''")); r('put_down(false)'); }
  /* ── 家具分類、小擺飾放在桌上 ── */
  for (const [who, name] of [['kucha', undefined], ['lulu', '@阿明']]) { const { g, r, wait } = start(who, name), n = m => (name || who) + ' ' + m;
    t(n('每一種都剛好在一個分類裡'), r("{const a=WARES.flatMap(q=>q[1]),b=Object.keys(GOODS).filter(t=>!GOODS[t].own&&!GOODS[t].only&&t!=='art');a.length===new Set(a).size&&a.length===b.length&&b.every(t=>a.includes(t))}"), true);
    r("go(17.5,24.6);counterShop();$('shelf').children=[];stock()"); const names = "$('shelf').children.map(function f(e){return typeof e==='string'?e:(e.textContent||'')+(e.children||[]).map(f).join('|')}).join()"; t(n('全部都看得到'), r(`{const s=${names};WARES.every(([k,a])=>s.includes(k)&&a.every(t=>s.includes(GOODS[t].n)))}`), true);
    r("{const b=$('shelf').children[0].children.find(b=>b.textContent==='擺飾');$('shelf').children=[];b.onclick()}"); t(n('只看擺飾'), r(`{const s=${names};s.includes('花瓶')&&!s.includes('瓦斯爐')&&!s.includes('懶骨頭')}`), true); r("wareNow='';$('shop').close();$('shelf').children=[]");
    t(n('桌子最多兩格深、小東西只有一格'), r("Object.values(GOODS).every(q=>(!q.top||q.d<=2&&!q.tiny)&&(!q.tiny||q.w===1&&q.d===1&&!q.flat))"), true);
    const add = (id, type, x, y) => r(`W.made.${id}={t:'${type}',c:0,k:me,x:${x},y:${y},px:${x},py:${y},by:me,at:srv()};layout()`), why = (type, x, y) => r(`problem(goods('${type}',0,'','new'),${x},${y})`);
    add('mt', 'long', 20, 21); t(n('花瓶可以放桌上'), why('vase', 21, 21), ''); t(n('民宿原有的桌子和買來的書桌、暖桌都能放，兩格深的每一格都行'), r("['dining','buffet','deck','counter','desk','shoes'].map(id=>tiles(F[id]).map(([x,y])=>problem(goods('vase',0,'','new'),x,y)).filter(Boolean).join()).join('')+Object.keys(GOODS).filter(k=>/桌/.test(GOODS[k].n)&&!GOODS[k].top).join()"), '');
    t(n('櫃檯、沙發、有鏡子的化妝台不行'), r("['reception','sofa','vanity','bed1'].every(id=>problem(goods('vase',0,'','new'),F[id].x,F[id].y)==='和其他家具重疊了')"), true);
    add('mk', 'vase', 5, 8); r('S.x=5.5*T;S.y=10.6*T;S.dir=3;step(2)'); t(n('餐桌後面那一排的花瓶，從前面也拿得到'), r('near&&near.id'), 'mk'); add('mj', 'teddy', 5, 9); r('step(2)'); t(n('前面那一排的優先'), r('near&&near.id'), 'mj');
    t(n('上面有東西，別的家具照樣能搬'), why('chair', 9, 12), ''); t(n('餐桌不能直接壓在花瓶上'), r("problem(F.dining,5,8)"), '先把上面的東西拿下來'); t(n('餐桌可以搬走'), r("problem(F.dining,8,6)"), ''); r("delete W.made.mk;delete W.made.mj;layout()"); t(n('小吃可以放桌上'), why('egg', 21, 21), ''); t(n('椅子不能放桌上'), why('chair', 21, 21), '和其他家具重疊了');
    r("tryOut('vase',1);aim(21,21)"); t(n('拿在手上時畫在桌面'), r('C.why+deskUp(C.f,C.x,C.y)'), '13'); r('put_down(true)'); await wait(''); t(n('買好了，在桌上'), r("FURN.find(f=>f.t==='vase').on===F.mt"), true); t(n('同一格不能再放'), why('teddy', 21, 21), '桌上這一格已經有東西了'); t(n('旁邊那一格可以'), why('teddy', 22, 21), '');
    r('S.x=21.5*T;S.y=22.6*T;S.dir=3;step(2)'); t(n('走過去選到花瓶'), r('near&&near.t'), 'vase'); r("interact();tap('看下面的長桌')"); t(n('也選得到桌子'), r("$('item').open&&$('itemName').textContent"), '長桌'); r("$('item').close()");
    t(n('搬桌子只差一格時說原因'), r('problem(F.mt,21,21)'), '先把上面的東西拿下來'); r('F.mt.x'); await wait('await place(F.mt,20,20)'); t(n('桌子搬走，花瓶留在地上'), r("{const v=FURN.find(f=>f.t==='vase');v.on===null&&v.x===21&&v.y===21&&!!solid[at(21,21)]}"), true); }
  /* 付錢失敗還是還錢 */
  { const { r, wait } = start(); r("house(115,30,1);go(17.5,24.6);commit=async()=>{throw 0};tryOut('chair',1);tap('擺在我的房子（伊達邵）');put_down(true)"); await wait(''); await new Promise(ok => setImmediate(ok)); t('沒成功就還錢', r("money+' '+Object.values(W.made).length"), '5000 0'); }

  /* ── 選房間 ── */
  { const { g, r, wait } = start(); r("go(17.5,24.6);tab='room';counterShop()"); const pick = "$('shelf').children[1].children", again = "$('shelf').children=[];";
    t('先選玄關', r(`${pick}.map(b=>b.attrs['aria-pressed']?b.textContent:'').join('')`), '玄關'); t('每一間都能選', r(`${pick}.map(b=>b.textContent).join()`), r('ROOMS.map(q=>q[0]).join()'));
    r(`{const b=${pick}[1];${again}b.onclick()}`); t('換成客廳', r("$('shelf').children[2].textContent"), '客廳的地板'); g.writes.length = 0; await wait('await restyle(roomNow(),3,0,FLOOR_P)'); t('改的是客廳', g.writes.some(([p, v]) => p === 'world/styles/r1' && v.f === 3) && r('W.styles.r1.f===3&&!W.styles.r5')); r("counterShop()"); t('下次又從玄關開始', r('roomNow()'), 5); }

  /* ── 聊聊 ── */
  { const { g, r, key } = start('mama'), l = JSON.parse(r('JSON.stringify([COUNTER_HI.map(s=>"i:"+s),...Object.values(COUNTER_TALK),...COUNTER_SMALL])')).flat();
    t('每個角色都有專屬的話', r("KEYS.filter(k=>!(COUNTER_TALK[k]&&COUNTER_TALK[k].length>=2)).join()+Object.keys(COUNTER_TALK).filter(k=>!isRole(k)).join()"), ''); t('對白的格式', l.filter(s => !/^[ip]:./.test(s) || s.length > 42 || /(?<!其)他|她|undefined|商店/.test(s)).join(), '');
    t('LuLu 和嘎哥不說我', r("['lulu','gage'].flatMap(k=>COUNTER_TALK[k]).filter(s=>s[0]==='p'&&s.includes('我')).join()"), '');
    r("go(17.5,24.6);interact()"); g.writes.length = 0; const was = r('talked'); r("tap('聊聊')"); t('先打招呼', r("$('npcTalk').open&&npcTalk.all[0].r===STAFF&&COUNTER_HI.some(h=>h.startsWith(npcTalk.all[0].text))")); t('再說專屬的', r("npcTalk.all.map(l=>l.text).join('').includes(COUNTER_TALK.mama[0].slice(2))")); t('有名字和大頭照', r("$('npcName').textContent+!$('npcFace').hidden"), '櫃檯人員true');
    r('step(300)'); t('不按就不會跑下一句', r('npcTalk.i'), 0); r("$('npcTalk').onclick()"); t('按了才換下一句', r('npcTalk.i'), 1); r("while(npcTalk)$('npcTalk').onclick();step(2)"); t('說完就可以再買', r("$('npcTalk').open+act()"), 'false買東西'); t('不用傳到雲端', r('talked') === was && g.writes.filter(([p, v]) => p !== 'world/people/' + r('me') || v.e).length === 0);
    r('counterTold.mama=-1;counterChat(true);step(2)'); t('閒晃時用頭上的泡泡，不開視窗', r("!$('npcTalk').open&&!!BUB[STAFF]&&act()"), '下一句'); t('泡泡是醒著的', r('BUB[STAFF].e.textContent').includes('夢話'), false); const left = r('cues.length'); key('Space'); r('step(2)'); t('再按就跳到下一句', r('cues.length'), left - 1); r('for(let i=0;i<30;i++)step(30)');
    for (const k of r('KEYS.join()').split(',')) { r(`S.r='${k}'`); const n = r(`counterDeck('${k}').length`); t(k + ' 每一段都說得出來', r(`counterDeck('${k}').every(f=>{const l=f();return l.length>=2&&l.every(([w,s])=>(w==='i'||w==='p')&&typeof s==='string'&&s&&!/[{}]/.test(s))})`)); r(`for(let i=0;i<${n + 1};i++){counterChat(true);step(1);stopTalk(me)}`); }
    t('只看得到自己的對話', r('Object.keys(BUB).filter(k=>k!==me&&k!==STAFF).join()'), ''); }
  /* 帳號和角色分開：說的是現在的角色，換角色就換一段 */
  { const { r } = start('gage', '@constructor'); r('go(17.5,24.6);counterChat()'); const all = () => r("npcTalk?.all.map(l=>l.text).join('')||''"); t('照角色說話', all().includes(r('COUNTER_TALK.gage[0].slice(2)')) && r("npcTalk.all.some(l=>l.r==='gage'&&l.name===nick(me))")); r("$('npcTalk').close();npcTalk=null;S.r='afu';counterChat()"); t('換了角色', all().includes(r('COUNTER_TALK.afu[0].slice(2)'))); r("$('npcTalk').close();npcTalk=null;S.z=true;counterChat()"); t('倒下時不聊天', all(), ''); }
  /* 對話框（social/npc-talk.js）：字慢慢出來、沒說完先顯示完、按了才換、按鍵 */
  { const { g, r } = start('mama'), key = (code, more = '') => { r(`globalThis.sentKey={code:'${code}',key:'',stopped:false,preventDefault(){this.stopped=true},target:$('npcNext')${more}}`); g.events.keydown.forEach(f => f(r('sentKey'))); return r('sentKey.stopped'); };
    r('go(17.5,24.6);counterChat()'); t('剛開始還沒有字', r("$('npcText').textContent"), ''); r('step(2)'); const n = r("$('npcText').textContent.length"); t('字慢慢出來', n > 0 && n < r('npcTalk.all[0].text.length')); t('還沒說到的先佔位置', r("$('npcText').textContent+$('npcRest').textContent===npcTalk.all[0].text"));
    r("$('npcTalk').onclick()"); t('還沒說完就按，先顯示完這一句', r("$('npcRest').textContent+npcTalk.i"), '0'); t('說完出現 ▼', r("$('npcNext').className"), 'ready'); r("$('npcTalk').onclick()"); t('再按才換下一句，▼ 先收起來', r("npcTalk.i+$('npcNext').className"), '1'); t('每次只有一句', r("npcTalk.all.every(l=>(l.text.match(/[。！？]+/g)||[]).length<=1)"));
    t('空白鍵交給按鈕，不會被擋掉', key('Space'), false); t('按著不放不會連跳', key('Space', ',repeat:true')); t('說話時不能走路', r('var x0=S.x;keys.add("d");step(5);keys.clear();S.x===x0')); r("$('npcTalk').close();step(1)"); t('中途離開就收掉', r('npcTalk===null')); }
  /* 推理小案件拿掉了（2027-01-01）：手機裡留著解到一半的舊進度也不會怎樣 */
  { const g = load({ phone: { lodge: '{"case":{"@阿明":{"s":"router","n":17,"left":90,"got":["ange"],"done":false}},"eve":{"@阿明":{"round":1}}}' } }), r = c => g.run(c); r(`${MORE}join('lulu','@阿明');step(5)`);
    t('沒有接案的按鈕', r("FURN.flatMap(f=>ITEM.map(q=>q.label(f)||'')).some(s=>/案|線索|檢查/.test(s))"), false); t('客廳沒有 LuLu 的分身', r('go(22.5,7.2);step(2);!near||!/接案|線索本|詢問/.test(near.word||"")')); }

  console.log(`櫃檯 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('✗', e.stack.split('\n').slice(0, 6).join('\n')); process.exitCode = 1; });
