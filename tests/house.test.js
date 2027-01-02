/* 拆整棟、背包、門牌。前半不連線，檢查選房子、錢、門牌的規則；
   後半好幾支手機連到自己開的暫時伺服器（真的存取規則、真的即時更新），檢查失敗還原、途中斷線、不會變成兩棟。不會動到試玩的存檔 */
'use strict';
const os = require('os'), path = require('path'), fs = require('fs'), { spawn } = require('child_process'), load = require('./game');
const PORT = 20000 + (process.pid + 15555) % 40000, DB = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mama-lodge-')), 'world.json'), URL_ = 'http://127.0.0.1:' + PORT;
let bad = 0, n = 0; const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const rest = ms => new Promise(ok => setTimeout(ok, ms));
/* 兩邊都用得到：蓋一間、選整棟、按視窗裡的按鈕 */
const HELP = `globalThis.words=()=>$('landText').children.map(e=>e.textContent).join('｜');globalThis.said=()=>$('toast').textContent;
  globalThis.pick=(x,y)=>{if(!landPlan||landPlan.tool!=='pack')landStart('pack');packTap(x,y);landRefresh()};
  globalThis.press=(w,text)=>{if(text!==undefined)$('nameWord').value=text;const b=$('nameActs').children.find(b=>b.textContent.startsWith(w));if(!b)throw Error('沒有按鈕 '+w+'：'+$('nameActs').children.map(b=>b.textContent));b.onclick()};
  globalThis.mineAt=(x0,y0,x1,y1)=>{let s='';for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const o=W.land[landId(x,y)];s+=o&&o.by===me?o.t.toString(36):'_'}return s};
  globalThis.hold=(id,x,y)=>{landStart('bag',id);landGo(plotAt(x,y));landHold(x,y);landRefresh()};
  globalThis.bags=()=>bagIds().map(id=>id+bagOpen(W.bags[me][id]).n).join();
  globalThis.worth=()=>money+Object.values(W.land).reduce((n,o)=>n+(o.by===me?landRefund(o):0),0)+bagIds().reduce((n,id)=>n+bagOpen(W.bags[me][id]).cells.reduce((n,c)=>n+landBack(c[2])+landBack(c[4]??-1),0),0);`;

/* ───────── 不連線 ───────── */
async function solo() {
  const start = (role = 'lulu', who = '@阿明') => { const g = load(), r = c => g.run(c); r(`for(const k of KEYS)IMG[k]=FACE[k]=new Image;${HELP}
      globalThis.house=(x0,y0,i=0,k=me)=>{for(const[a,b,q]of landHouse(i,0,0)){const x=x0+a,y=y0+b;W.land[landId(x,y)]={x,y,t:q,by:k,at:1}}landSync()};
      globalThis.put1=(x,y,t,k=me,s)=>{W.land[landId(x,y)]={x,y,t,by:k,at:1,...(s?{s}:{})};landSync(landId(x,y))};globalThis.realCommit=commit;globalThis.realPut=put;
      join('${role}','${who}');money=5000;step(2)`); return { g, r, go: code => r(`(async()=>{${code}})()`), done: async () => { for (let i = 0; i < 4; i++) { await r('line'); await new Promise(ok => setImmediate(ok)); } } }; };

  /* 地板在最底下一層：上面有什麼都能鋪 */
  for (const [who, role] of [[undefined, 'lulu'], ['@阿明', 'mama']]) { const { r, go, done } = who ? start(role, who) : start(role), m = s => (who || role) + '：' + s;
    r("globalThis.draw=(tool,x,y,i)=>{if(!landPlan)landStart('pan');if(i!==undefined)landPick[tool]=i;landUse(tool);landPlan.stroke={x,y};landMark(x,y,landScene());landPlan.stroke=null;landRefresh();return landPlan.why||(clock<landPlan.till&&landPlan.hint)||''};globalThis.cell=(x,y)=>{const o=W.land[landId(x,y)];return o?o.t+(o.f===undefined?'':'/'+o.f):'空'}");
    r("[38,10,20,30,39].forEach((t,i)=>put1(10+i*2,82,t,me,t===20?'阿明的家':''));put1(20,82,38,WHO.afu);money=100");
    t(m('圍籬、牆、門、窗、小路上都能鋪地板'), r("[10,12,14,16,18].map(x=>draw('floor',x,82,3)).join('')+landPlan.n+' '+landPlan.cost"), '5 ' + 5 * r('LAND_KINDS.floor.p'));
    t(m('別人的圍籬不行'), r("draw('floor',20,82,3)"), '這是阿甫蓋的'); r('landPlan.till=0'); await go('await landBuild()'); await done();
    t(m('上面的東西都還在'), r("[10,12,14,16,18].map(x=>cell(x,82)).join()"), '38/3,10/3,20/3,30/3,39/3'); t(m('門牌還在'), r("plateText(W.land['14_82'])"), '阿明的家'); t(m('錢只扣地板'), r('money'), 100 - 5 * r('LAND_KINDS.floor.p')); t(m('圍籬還是擋路，小路可以走'), r('[10,18].map(x=>solid[at(x,82)]).join()'), '1,0'); t(m('畫得出來'), r("landLow(10,82)+' '+landAt(10,82)"), '3 38');
    t(m('換地板只算地板那一層'), r("draw('floor',10,82,5);landPlan.cost"), r('paintCost(0)')); t(m('鋪一樣的就是沒有要改'), r("draw('floor',10,82,3);landPlan.n"), 0);
    t(m('地板上蓋圍籬，地板留著，只收圍籬的錢'), r("put1(24,82,4);draw('fence',24,82);landPlan.cost"), r('landPrice(38)')); await go('await landBuild()'); await done(); t(m('兩層都在'), r('cell(24,82)'), '38/4');
    t(m('還沒蓋的草稿也能疊'), r("draw('fence',26,82);draw('floor',26,82,1);JSON.stringify(landPlan.cells.get('26_82'))"), '{"x":26,"y":82,"t":38,"f":1}'); r('landPlan.cells.clear();landRefresh()');
    const cash = r('money'); t(m('拆除先拆上面'), r("draw('drop',24,82);landPlan.cost+$('landOk').textContent"), -r('landBack(38)') + '拆掉'); t(m('再點一次取消'), r("draw('drop',24,82);landPlan.n"), 0); r("draw('drop',24,82)"); await go('await landBuild()'); await done(); t(m('地板留著'), r("cell(24,82)+' '+solid[at(24,82)]"), '4 0');
    r("draw('drop',24,82)"); await go('await landBuild()'); await done(); t(m('第二次拆地板'), r('cell(24,82)'), '空'); t(m('退的錢剛好一半'), r('money') - cash, r('landBack(38)+landBack(4)'));
    /* 樹：下面能鋪地板，不能蓋圍籬 */
    r("globalThis.tree=[...LAND_TREES].map(i=>[i%MW,i/MW|0]).find(([x,y])=>landIn(x,y)&&y>=LAND&&!W.land[landId(x,y)])"); t(m('樹下可以鋪'), r("draw('floor',...tree,0)+landPlan.n"), '1'); t(m('樹下不能蓋圍籬'), r("landPlan.cells.clear();draw('fence',...tree)"), '這裡有樹'); r('landPlan.till=0');
    r("draw('floor',...tree,0)"); await go('await landBuild()'); await done(); t(m('樹下鋪好了，樹還是擋路'), r('cell(...tree)+solid[at(...tree)]'), '01');
    /* 小路底下有地板就能放家具；有家具時照樣能換地板 */
    t(m('小路下有地板可以放家具'), r("problem(goods('chair',0,'','new'),18,82)"), ''); r("W.made.mz={t:'chair',c:0,k:me,x:18,y:82,px:0,py:0,by:me,at:srv()};layout()"); t(m('放著家具也能換地板'), r("draw('floor',18,82,6)+landPlan.n"), '1'); r('landPlan.cells.clear();landStop()');
    /* 整棟換顏色、收進背包再蓋，都帶著底下的地板，也不會賺錢 */
    r("for(let x=10;x<15;x++)put1(x,90,38);for(let x=10;x<15;x++)W.land[landId(x,90)].f=x-10;landSync();money=900;landStart('paint');paintTap(10,90);landPlan.paint.floor=2;landRefresh()"); t(m('整棟換地板，圍籬底下的也換'), r("landPlan.n+' '+landPlan.cost"), '4 ' + 4 * r('paintCost(0)')); await go('await landBuild()'); await done(); t(m('都換了'), r("[0,1,2,3,4].map(i=>cell(10+i,90)).join()"), Array(5).fill('38/2').join());
    r('landStop()'); const all = r('worth()'); r('pick(10,90)'); t(m('拆掉會退兩層'), r('landPlan.pack.back'), 5 * r('landBack(38)+landBack(2)')); r('packAsk(true)'); r("press('收進背包')"); await done(); t(m('背包記得地板'), r("Object.values(W.bags[me])[0].f"), '22222'); t(m('收進去總值不變'), r('worth()'), all);
    r("hold('b0',20,95)"); await go('await landBuild()'); await done(); t(m('拿出來還是兩層'), r("cell(20,95)+cell(24,95)+' '+bagIds().length"), '38/238/2 0'); t(m('總值不變'), r('worth()'), all); }

  /* 選到哪些格 */
  { const { r } = start(); r('house(10,82);house(20,82,0,WHO.afu)');
    r('put1(12,87,39);put1(12,88,39);put1(9,82,38);put1(8,82,38);put1(15,87,10);put1(7,83,38)'); /* 小路、相連的圍籬、只有斜角碰到的牆和圍籬 */
    r('pick(12,84)'); t('選到整棟', r("landPlan.pack.ids.length+' '+landPlan.pack.w+'×'+landPlan.pack.h"), '27 7×5'); t('小路和斜角的不算', r("['12_87','15_87','7_83'].some(id=>landPlan.pack.ids.includes(id))"), false); t('相連的圍籬算', r("landPlan.pack.ids.includes('8_82')"));
    t('看得到幾格和多少錢', r('words()'), `7×5，共 27 格｜拆掉拿回 ${r('landPlan.pack.back')} 枚`); t('兩個按鈕都能按', r("[$('landPack').hidden,$('landPack').disabled,$('landOk').disabled,$('landPack').textContent,$('landOk').textContent].join()"), 'false,false,false,收進背包,拆掉');
    r('pick(14,86)'); t('再點一次取消', r('landPlan.pack'), null); t('沒選就不能按', r("$('landPack').disabled&&$('landOk').disabled")); t('有說明怎麼做', r('words()').includes('自己的房子'));
    r('pick(20,82)'); t('不能選別人的', r("landPlan.pack+landPlan.hint"), 'null這是阿甫蓋的'); r('pick(12,88)'); t('小路要用逐格拆', r('landPlan.pack+landPlan.hint').includes('小路')); r('pick(30,92)'); t('空地', r('landPlan.pack+landPlan.hint'), 'null要點自己蓋的房子');
    r('landPlan.pack=null;pick(12,81)'); t('點牆的上半部也算', r('landPlan.pack.ids.length'), 27); r("landUse('wall')"); t('換工具就不選了', r("landPlan.pack+' '+$('landPack').hidden+' '+$('landOk').textContent+$('landOk').className"), 'null true 蓋好go');
    r("landUse('drop')"); t('逐格拆除還在', r("landPlan.stroke={x:10,y:82};landLine(10,82);landPlan.drops.size+$('landOk').textContent"), '1拆掉'); r('landPlan.drops.clear();landStop()'); }
  { const { r, g } = start(); r('house(10,82);landStart("pack");step(90)'); const ev = (type, id, x, y, more = '') => r(`for(const f of view.on.${type})f({pointerId:${id},pointerType:'mouse',button:0,clientX:(${x}*T-VX)*scale,clientY:(${y}*T-VY)*scale${more}})`), key = code => { r(`globalThis.sentKey={code:'${code}',key:'',target:{tagName:'BODY'},preventDefault(){}}`); g.events.keydown.forEach(f => f(r('sentKey'))); };
    ev('pointerdown', 1, 12.5, 84.5); t('放開才算', r('!!landPlan.pack'), false); ev('pointerup', 1, 12.5, 84.5); t('滑鼠點一下', r('landPlan.pack.ids.length'), 25);
    ev('pointerdown', 1, 12.5, 84.5); ev('pointermove', 1, 16.5, 84.5); ev('pointerup', 1, 16.5, 84.5); t('拖曳是移動畫面，不會改到選的', r('!!landPlan.pack')); r('step(2)'); ev('pointerdown', 1, 12.5, 84.5); ev('pointerdown', 2, 14.5, 84.5); ev('pointerup', 2, 14.5, 84.5); ev('pointerup', 1, 12.5, 84.5); t('兩指也不會', r('!!landPlan.pack'));
    r('landPlan.pack=null;landPlan.x=12;landPlan.y=84;landPlan.cursor=true'); key('Space'); t('空白鍵', r('landPlan.pack.ids.length'), 25); key('Enter'); t('Enter 是收進背包', r("$('nameBox').open&&$('nameTitle').textContent"), '收進背包'); r("$('nameBox').close()"); key('ArrowLeft'); key('Space'); t('方向鍵加空白鍵取消', r('landPlan.pack'), null); key('Escape'); t('Esc 離開', r('landPlan'), null); }

  /* 不能收的情況 */
  { const { r, go } = start(); r("house(10,82);W.made.mc={t:'chair',c:1,k:WHO.afu,x:11,y:83,px:11,py:83,by:WHO.afu,at:1};layout();pick(12,84)");
    t('有家具不能收也不能拆', r("words().includes('上面有椅子，要先搬走')&&$('landPack').disabled&&$('landOk').disabled")); t('標出是哪一格', r('[...landPlan.pack.held].join()'), '11_83'); r('packAsk(true);packAsk(false)'); t('視窗不會打開', r("$('nameBox').open"), false); await go("await packAway(true,landPlan.pack.key,'')"); t('硬收也不行', r("landMine()+bags()"), '25');
    r('delete W.made.mc;layout();landRefresh()'); t('搬走就可以', r("$('landPack').disabled"), false);
    r("for(let i=0;i<10;i++)(W.bags[me]??={})['b'+i]={o:'1_82',w:1,h:1,c:'a',at:1};landRefresh()"); t('背包滿了', r("words().includes('背包滿了')&&$('landPack').disabled&&!$('landOk').disabled")); r('landStop();W.bags={}');
    r('for(let y=92;y<104;y++)for(let x=2;x<13;x++)put1(x,y,1);pick(3,93)'); t('超過 120 格不能收，可以拆', r("landPlan.pack.ids.length>120&&words().includes('一棟最多收 120 格')&&$('landPack').disabled&&!$('landOk').disabled")); }

  /* 有人站在裡面：拆掉以後走得出去 */
  { const { r, go } = start(); r("house(10,82);S.x=12.5*T;S.y=84.6*T;P[WHO.afu]={x:11.5*T,y:83.8*T,tx:11.5*T,ty:83.8*T,on:true,at:srv(),r:'afu',dir:0,walk:0};step(2);pick(12,84)"); t('有人在裡面沒關係', r("$('landPack').disabled"), false); await go("await packAway(true,landPlan.pack.key,'')"); t('大家都沒有卡住', r('[me,WHO.afu].every(k=>!block(P[k].x,P[k].y)&&canReach(P[k].x/T|0,P[k].y/T|0))'));
    r("hold('b0',10,82)"); t('蓋回去時人在地板上沒關係', r('landPlan.why'), ''); r('landHold(12,80);landRefresh()'); t('牆不能壓到人', /在這裡/.test(r('landPlan.why'))); }

  /* 收、換地方蓋、再拆：格子一模一樣，錢不會變多 */
  { const { g, r, go } = start(); r("house(3,80,1);put1(6,85,21,me,'阿明的家')"); const was = r('mineAt(3,80,9,85)'), w0 = r('worth()'); g.writes.length = 0;
    r("pick(5,82);packAsk(true)"); t('沒寫名字就用門牌當提示', r("$('nameWord').placeholder+$('nameWord').value"), '阿明的家'); r("press('收進背包','')"); await go('await line;await null;await null');
    t('地上沒有了，背包有一棟', r("landMine()+bags()+said().slice(0,5)"), '0b0阿明的家收進背包了'); t('不退錢', r('money'), 5000); t('一次寫入', g.writes.map(w => w[0]).filter(p => p.startsWith('world/land/')).length + ' ' + g.writes.filter(w => w[0] === 'world/bags/@阿明/b0').length + ' ' + g.writes.filter(w => w[0].startsWith('world/wallet')).length, '42 1 1');
    t('存的欄位', JSON.stringify(g.writes.find(w => w[0].includes('/bags/'))[1]), `{"o":"5_82","w":7,"h":6,"c":"${[...was].map(c => c).join('').replace(/_/g, '_')}","s":{"d38":"阿明的家"},"at":{".sv":"timestamp"}}`);
    r("landStop();tab='land';stock();step(3)"); const shelf = r("$('shelf').children.map(function f(e){return typeof e==='string'?e:(e.textContent||'')+(e.children||[]).map(f).join('')}).join()"); t('選單有拆房子、門牌、背包', ['拆房子', '門牌', '背包，1／10 棟', '阿明的家', '42 格', '一格一格拆'].filter(w => !shelf.includes(w)).join(), '');
    r("landStart('bag','b0')"); t('拿在手上，找得到地方', r("landPlan.why+landPlan.house.bag+' '+landPlan.n+' '+landPlan.cost"), 'b0 42 0'); t('寫免費', r('words()').startsWith('共 42 格，免費')); r('landGo(1);landRefresh()'); t('換到伊達邵', r('landPlan.why+plotAt(landPlan.house.x,landPlan.house.y)'), '1'); r('landGo(0);landRefresh()'); t('換到二區', r('landPlan.why+plotAt(landPlan.house.x,landPlan.house.y)'), '0'); r('landGo(1);landRefresh()');
    r('landStop()'); t('取消還在背包', r('bags()+landMine()'), 'b0阿明的家0'); r("landStart('bag','b0');landUse('wall')"); t('換工具就放回背包，不會變成草稿', r("landPlan.cells.size+String(landPlan.house)+bags()"), '0nullb0阿明的家');
    r("put1(116,33,0,WHO.afu);hold('b0',115,30)"); t('放不下說明原因', r('landPlan.why'), '這是阿甫蓋的'); await go('await landBuild()'); t('放不下就留在背包', r('bags()+landMine()'), 'b0阿明的家0'); r("delete W.land['116_33'];landSync('116_33')");
    g.writes.length = 0; r('landRefresh()'); await go('await landBuild()'); t('蓋出來一模一樣', r('mineAt(115,30,121,35)'), was); t('門牌還在', r("W.land['118_35'].s+plateList().map(p=>p.id+p.s)"), '阿明的家118_35阿明的家'); t('背包空了，不用錢', r("bags()+money"), '5000'); t('背包那一筆也在同一次刪掉', g.writes.filter(w => w[0] === 'world/bags/@阿明/b0' && w[1] === null).length, 1); t('蓋好後不是還拿著', r('landPlan.house'), null);
    t('總值沒變', r('worth()'), w0); r("pick(118,33);packAsk(false)"); t('拆掉要再確認', r("$('nameLabel').hidden&&$('nameTitle').textContent"), '拆掉整棟？'); r("press('拆掉')"); await go('await line;await null;await null'); t('退一半', r('money'), w0); t('都拆了', r('landMine()+bags()'), '0'); }

  /* 換顏色：整棟一起換，每格收原價的一半 */
  { const { r, go } = start(), dye = "globalThis.dye=(x,y,q)=>{if(!landPlan||landPlan.tool!=='paint')landStart('paint');paintTap(x,y);Object.assign(landPlan.paint,q);$('landPick').close();landRefresh()}"; r(dye); r("house(10,82);put1(12,86,20,me,'小窩')"); const old = r('mineAt(10,82,14,86)'); const was = r('money');
    r("landStart('paint')"); t('還沒選房子有說明', r("words().includes('收一半的錢')&&$('landOk').disabled&&$('landPack').hidden")); r('paintTap(12,84)'); t('點了就挑顏色', r("$('landPick').open&&$('landPickTitle').textContent"), '換顏色'); r("$('landPick').close();landRefresh()"); t('還沒挑不能按', r("$('landOk').disabled&&landPlan.n===0"));
    const walls = 15, cost = 13 * 4 + 2 * 5 + 15; r('dye(12,84,{look:6})'); t('看得到幾格和多少錢', r('words()').startsWith(`16 格，${cost} 枚`)); t('先畫給你看，還沒寫', r("landLook(10,82)+','+landAt(10,82)"), '16,10'); t('按鈕', r("$('landOk').textContent+$('landPack').textContent"), '換顏色選顏色'); await go('await landBuild()');
    t('扣一半的錢', was - r('money'), cost); t('牆門窗都換成磚牆', r("[landAt(10,82),landAt(12,86),landAt(11,86)].join()"), '16,26,36'); t('地板沒動', r('landAt(12,84)'), 0); t('門牌還在', r("plateText(W.land['12_86'])"), '小窩'); t('說花了多少', r('said()').includes(`花了 ${cost} 枚`));
    r('dye(12,84,{look:6})'); t('同一種顏色不用錢也不能按', r("landPlan.cost+' '+$('landOk').disabled"), '0 true'); const w = r('money'); r('dye(12,84,{floor:3})'); await go('await landBuild()'); t('地板 9 格，一格 3 枚', w - r('money'), 27); t('地板換了', r('landAt(12,84)'), 3);
    r("landStop();money=10;dye(12,84,{look:0})"); t('錢不夠不能換', r("landPlan.why.includes('還差')&&$('landOk').disabled")); r("money=5000;landStop();put1(20,92,10,WHO.afu);landStart('paint');paintTap(20,92)"); t('不能換別人的', r('!landPlan.paint&&landPlan.hint'), '這是阿甫蓋的'); r('landStop()');
    r("patchAt=async()=>{throw 1};dye(12,84,{look:2})"); const m0 = r('money'); await go('await landBuild()'); t('沒存到就還原', r("money+' '+landAt(10,82)"), m0 + ' 16'); t('選的顏色還在，可以再按', r('landPlan.paint.look+landPlan.cells.size'), 2); r('landStop()');
    r("for(const id in W.land)delete W.land[id];for(let y=92;y<103;y++)for(let x=2;x<12;x++)put1(x,y,x%9&&y%5?0:10);S.x=300;S.y=300"); r('dye(3,93,{floor:5,look:1})'); t('超過 60 格也能整棟換', r('landPlan.n>60&&landPlan.why'), ''); }

  /* 蓋什麼都一樣：先挑樣式，確認後才能蓋 */
  for (const [k, title, most, pick, ok, tile] of [['floor', '選地板的樣式', 10, 5, '確認，鋪榻榻米', 5], ['wall', '選牆的樣式', 8, 6, '確認，蓋磚牆', 16], ['door', '選門的樣式', 8, 2, '確認，蓋藍門', 22], ['window', '選窗戶的樣式', 8, 5, '確認，蓋夜色窗', 35], ['fence', '蓋圍籬', 1, 0, '確認，蓋圍籬', 38], ['path', '蓋小路', 1, 0, '確認，蓋小路', 39]]) {
    const { r } = start(), m = s => title + '：' + s, list = "$('landPickList').children[1].children"; r(`landBegin('${k}')`); t(m('先跳出樣式'), r("$('landPick').open&&$('landPickTitle').textContent"), title); t(m('確認前不能畫'), r("landPlan.tool+' '+$('landPickOk').hidden"), 'pan false'); t(m('樣式都在'), r(list + '.length'), most); t(m('寫了價錢'), r("$('landPickList').children[0].textContent").includes(`每格 ${r(`LAND_KINDS.${k}.p`)} 枚`));
    const was = r('JSON.stringify(landPick)'); r(`${list}[${pick}].onclick()`); t(m('選了還沒確認也不算'), r("landPlan.tool+JSON.stringify(landPick)"), 'pan' + was); t(m('按鈕寫選了哪一種'), r("$('landPickOk').textContent"), ok); r("$('landPickOk').onclick()"); t(m('確認後可以畫'), r("landPlan.tool+$('landPick').open"), k + 'false'); r("landPlan.stroke={x:12,y:90};landLine(13,90)"); t(m('畫的是選的那一種'), r("landPlan.cells.get('13_90').t"), tile);
    r(`landUse('erase');landKeys.${k}.onclick()`); t(m('下面那一排按了也先挑'), r("$('landPick').open+landPlan.tool"), 'trueerase'); r("$('landPick').close()"); t(m('沒確認就關掉，維持原本的工具和草稿'), r('landPlan.tool+landPlan.cells.size'), 'erase2'); t(m('記在這支手機'), r('JSON.stringify(store.get().land||landPick)===JSON.stringify(landPick)')); }
  { const { r } = start(); const choose = (k, i) => r(`landAsk('${k}',${i});$('landPickOk').onclick()`), now = () => r("['wall','door','window','floor'].map(k=>landPick[k]).join()"); r("landStart('pan')"); choose('wall', 6); t('選牆，門窗先跟著同一種', now(), '6,6,6,0'); choose('door', 1); t('門另外選，牆不變', now(), '6,1,6,0'); choose('window', 2); t('窗戶也是', now(), '6,1,2,0');
    r('landBusy=true'); r("$('landPick').close();landAsk('wall')"); t('正在存檔時不能挑', r("$('landPick').open"), false); r('landBusy=false'); t('背包空的就沒有背包按鈕', r('landRefresh();landKeys.bag.hidden')); r("landStop();bagHouse(0);landStart('wall');landRefresh()"); t('背包有房子就有', r('landKeys.bag.hidden'), false); r('landKeys.bag.onclick()'); t('打開背包，沒有確認', r("$('landPick').open+$('landPickTitle').textContent+$('landPickOk').hidden"), 'true背包true');
    r("$('landPick').close();landStop()"); t('選單裡沒有一鍵小屋', r("shopLand=true;tab='land';stock();!JSON.stringify($('shelf').children.map(e=>e.textContent)).includes('一鍵')")); }

  /* 空地上的圓按鈕 */
  { const { r } = start(); const on = (code = '') => r(`${code};step(1);!$('landBtn').hidden`); t('民宿裡沒有', on('S.x=300;S.y=400'), false); t('空地上有', on('S.x=12.5*T;S.y=90.5*T')); t('蓋房子時收起來', on("landStart('wall')"), false); r('landStop()'); t('倒下時沒有', on('S.z=true;deadAt=clock'), false); r('S.z=false'); t('伊達邵空地也有', on('S.x=130.5*T;S.y=20.5*T')); r("$('landBtn').onclick()"); t('打開選單', r("$('shop').open&&tab==='land'")); }

  /* 躺在床上 */
  for (const [role, who] of [['lulu', '@阿明'], ['mama']]) { const { r } = start(role, who), m = s => (who || role) + '：' + s; r("step(2);house(10,82);W.made={m1:{t:'bed',c:0,x:11,y:83,px:11,py:83,by:me,k:me,at:1}};layout();globalThis.bed=FURN.find(f=>f.made&&f.t==='bed');S.x=13.5*T;S.y=85.5*T;step(2)");
    t(m('床的選單有躺一下'), r("ITEM.some(q=>(typeof q.label==='function'?q.label(bed):q.label)==='躺一下')")); t(m('沙發沒有'), r("isBed({made:true,t:'sofa'})"), false); t(m('躺下'), r('lieDown(bed)')); r('step(30)'); t(m('躺在床上'), r('!!bedMine()&&bedMine().f===bed')); t(m('傳出去的位置還是在床上'), r("{const o=self();globalThis.laid={x:o.x,y:o.y};!!bedOf(laid)}")); t(m('按鈕是起來'), r("$('act').textContent"), '起來');
    r("keys.add('d');step(3);keys.clear()"); t(m('一走就起來'), r('!bedMine()&&!block(S.x,S.y)')); r('lieDown(bed);step(1);interact();step(1)'); t(m('按起來'), r('!bedMine()&&!block(S.x,S.y)'));
    r("P['@朋友']={r:'afu',x:bedSpots(bed)[0].x,y:bedSpots(bed)[0].y,tx:bedSpots(bed)[0].x,ty:bedSpots(bed)[0].y,dir:0,walk:0,on:true,at:9e15,v:20};step(1)"); t(m('有人躺著就不能躺'), r('lieDown(bed)'), false); t(m('說是誰'), r('said()').includes('朋友正躺在'));
    /* 下線的人：自己有房子和床就睡床上，不管在哪裡離開 */
    r("delete P['@朋友'];W.made.m1.k='@朋友';for(const id in W.land)W.land[id].by='@朋友';layout();landSync();globalThis.bed=FURN.find(f=>f.made&&f.t==='bed');P['@朋友']={r:'afu',x:400,y:400,tx:400,ty:400,dir:0,walk:0,on:false,at:srv(),v:20};step(30)"); t(m('下線的人睡在自己床上'), r("(q=>!!q&&q.f===bed)(bedOf(P['@朋友']))"));
    t(m('主人睡著時別人不能躺'), r('S.x=13.5*T;S.y=85.5*T;lieDown(bed)'), false); r("W.made.m1.k=me;for(const id in W.land)W.land[id].by=me;layout();landSync();globalThis.bed=FURN.find(f=>f.made&&f.t==='bed')"); t(m('下線的客人不會佔走我的床'), r('lieDown(bed)')); r('step(30)'); t(m('客人讓到床腳'), r("!!bedMine()&&!bedOf(P['@朋友'])")); r('getUp()');
    r("P['@朋友'].on=true;P['@朋友'].at=9e15;P['@朋友'].x=P['@朋友'].tx=400;P['@朋友'].y=P['@朋友'].ty=400;step(3)"); t(m('在線上的人不會被搬走'), r("!bedOf(P['@朋友'])")); r("P['@朋友'].on=false;P['@朋友'].at=srv();for(const id in W.land)W.land[id].by=WHO.zirou;landSync();step(30)"); t(m('房子不是自己的就照舊'), r("!bedOf(P['@朋友'])&&P['@朋友'].x===400")); r('for(let i=0;i<5;i++)step(1)'); }

  /* 錢：蓋在自己原有的格子上 */
  { const { r, go } = start(); r("house(10,82);pick(12,84)"); await go("await packAway(true,landPlan.pack.key,'小窩')"); t('自己取的名字', r('bags()'), 'b0小窩'); r('house(10,82)'); const w = r('worth()'), all = r('landHouse(0,0,0).reduce((n,c)=>n+landBack(c[2]),0)');
    r("hold('b0',10,82)"); t('完全蓋掉一樣的房子，等於拆掉舊的', r("landPlan.n+' '+landPlan.cost+landPlan.why"), `25 ${-all}`); await go('await landBuild()'); t('總值沒變多', r('worth()'), w); t('地上只有一棟', r('landMine()+bags()'), '25'); r('put1(12,84,3)');
    /* 亂做一百次：總值（錢＋全部拆掉可以拿回的）只會變少，不會變多 */
    const out = await r(`(async()=>{let seed=7,log=[];const d=n=>(seed=seed*16807%2147483647)%n;for(let i=0;i<100;i++){const was=worth(),k=d(4),ids=bagIds();landStop();
      if(k===0){draftHouse(d(3),2+d(25),80+d(18));await landBuild()}
      else if(k===1&&ids.length){hold(ids[d(ids.length)],2+d(25),80+d(18));await landBuild()}
      else{const a=Object.keys(W.land);if(a.length){const o=W.land[a[d(a.length)]];pick(o.x,o.y);if(landPlan.pack&&!landPlan.pack.why&&!landPlan.pack.no)await packAway(k===2,landPlan.pack.key,'')}}
      if(worth()>was)log.push(i+':'+k+' '+was+'→'+worth())}return log.join()+' '+(landMine()<=300)})()`); t('怎麼收怎麼蓋都不會賺', out, ' true'); }

  /* 300 格上限、把人圍住 */
  { const { r } = start(); r("house(10,82);pick(12,84)"); await r("packAway(true,landPlan.pack.key,'')"); r("{let n=0;for(let y=88;y<114;y++)for(let x=2;x<39&&n<280;x++)if(landSpot(x,y)){W.land[landId(x,y)]={x,y,t:1,by:me,at:1};n++}landSync()}hold('b0',10,82)"); t('超過 300 格蓋不下', r('landPlan.why'), '每個人最多蓋 300 格'); t('房子留在背包', r('bags()'), 'b05×5 的房子');
    r("for(const id in W.land)delete W.land[id];landSync();W.bags[me].b1={o:'1_1',...bagWrap([[0,0,10],[1,0,10],[2,0,10],[0,1,10],[1,1,0],[2,1,10],[0,2,10],[1,2,10],[2,2,10]]),at:1};hold('b1',20,92)"); t('沒有門的蓋不出來', r('landPlan.why'), '圍起來會進不去，要留一個門'); r("delete W.bags[me].b1;landRefresh()"); t('在別的地方蓋掉了，手上的就不見', r("landPlan.house+landPlan.tool+landPlan.hint"), 'nullwall這棟房子已經不在背包裡了'); }

  /* 壞掉的背包資料：不能當掉 */
  { const { r } = start(); t('壞掉的跳過', r("W.bags={[me]:{b0:null,b1:5,b2:{w:2,h:2,c:'aaa'},b3:{w:1,h:1,c:'_'},b4:{w:1.5,h:2,c:'aaa'},b5:{w:1,h:1,c:'!'},b6:{w:2,h:1,c:'aZ',s:'x',n:7},b7:{w:2,h:1,c:'ak',s:{d0:'牆不能有',d1:'門\\u0000牌'}},zz:{w:1,h:1,c:'a'}}};tab='land';stock();bags()"), 'b62×1 的房子,b7門牌'); t('代號來回一樣', r("{let ok=true;for(let i=0;i<40;i++)if(LAND_OF[i]){const c=bagOpen({at:1,...bagWrap([[5,6,i],[7,7,0]])}).cells;ok&&=c[0][2]===i&&c.length===2&&c[1][0]===2&&c[1][1]===1}ok&&BAG_CODE.length===40}")); r("patch('/bags',null);patch('/',{people:{}})"); t('沒有背包的舊存檔', r('bags()'), ''); }

  /* 門牌 */
  { const { g, r, go } = start('lulu', '@一二三四五六七八九十'); r("house(10,82);house(20,82,0,WHO.afu);landStart('sign')"); const at = '12_86';
    r('plateTap(5,92)'); t('要點門', r("landPlan.hint+$('nameBox').open"), '要點自己蓋好的門false'); r('plateTap(22,86)'); t('別人的門', r('landPlan.hint'), '這是阿甫的門'); r("landPlan.cells.set('30_92',{x:30,y:92,t:20});landRefresh();plateTap(30,92)"); t('草稿的門', r('landPlan.hint').includes('先按「蓋好」')); r('landPlan.cells.clear()');
    r('plateTap(12,85)'); t('點門的上半部也算，有建議', r("$('nameBox').open&&$('nameWord').value"), '一二三四五六七八的家'); g.writes.length = 0;
    const enter = more => { r(`globalThis.sentKey={key:'Enter',code:'Enter',keyCode:13,preventDefault(){},target:$('nameWord'),...${JSON.stringify(more)}};for(const f of $('nameWord').on.keydown)f(sentKey)`); };
    enter({ isComposing: true }); enter({ keyCode: 229 }); enter({ repeat: true }); t('選字的 Enter 不送出', r("$('nameBox').open") && g.writes.length === 0); t('打字時快捷鍵沒作用', r("typing({target:$('nameWord')})") || r("$('nameWord').tagName"), 'DIV'); /* 假網頁沒有標籤名稱，真的是 INPUT */
    r("$('nameWord').value='  小 新 ＜b＞的家家家家  '"); enter({}); await go('await line'); t('最多 10 個字', r(`W.land['${at}'].s`), '小 新 ＜b＞的家家'); t('寫入整格，只多 s', JSON.stringify(g.writes[0]), `["world/land/${at}",{"x":12,"y":86,"t":20,"by":"@一二三四五六七八九十","at":{".sv":"timestamp"},"s":"小 新 ＜b＞的家家"}]`);
    r('plateTap(12,86)'); t('可以改', r("$('nameWord').value"), '小 新 ＜b＞的家家'); r("press('換上','新家')"); await go('await line'); t('改好了', r(`W.land['${at}'].s`), '新家');
    r("landUse('door');landPlan.cells.set('12_86',{x:12,y:86,t:23});landRefresh()"); await go('await landBuild()'); t('換門的樣式，門牌留著', r(`W.land['${at}'].t+W.land['${at}'].s`), '23新家'); r("landPlan.cells.set('12_86',{x:12,y:86,t:0});landRefresh()"); await go('await landBuild()'); t('改成地板就沒有門牌', r(`'s' in W.land['${at}']`), false); r("put1(12,86,20,me,'新家')");
    r("put=async()=>{throw 0};plateTap(12,86);press('換上','失敗')"); await go('await line;await null;await null'); t('沒存到就還原', r(`W.land['${at}'].s+said()`), '新家門牌沒有存到，請再試一次'); r("put=realPut;plateTap(12,86);press('拿掉門牌')"); await go('await line'); t('拿掉', r(`'s' in W.land['${at}']`), false);
    t('表情符號不會切一半', r("plateCut('123456789😀')+plateCut('12345678😀9')"), '12345678912345678😀'); t('看不見的字去掉', r("plateCut('\\u202e\\u200b家\\n')"), '家'); r('landStop()'); }
  /* 門牌的顯示：附近的、不蓋住名字、不是門的不顯示 */
  { const { r } = start(); r("put1(10,82,20,WHO.afu,'阿甫的家');put1(10,84,10,WHO.afu,'牆不行');put1(11,85,20,WHO.afu);W.land['12_85']={x:12,y:85,t:20,by:WHO.afu,at:1,s:7};W.land['60_85']={x:60,y:85,t:20,by:WHO.afu,at:1,s:'外面'};landSync()"); t('只有門才有', r('plateList().map(p=>p.id+p.s).join()'), '10_82阿甫的家');
    r('S.x=10.5*T;S.y=83.9*T;cam.x=S.x;cam.y=S.y;step(3)'); t('看得到字', r("plateEls['10_82'].textContent+plateEls['10_82'].hidden+plateEls['10_82'].className"), '阿甫的家falseplate'); const y = () => +r("plateEls['10_82'].style.transform.match(/,(-?\\d+)px/)[1]"), name = () => +r("TAG[me].style.transform.match(/,(-?\\d+)px/)[1]"); t('不蓋住名字', Math.abs(y() - name()) >= 19);
    r('S.x=20*T;S.y=35*T;cam.x=S.x;cam.y=S.y;step(3)'); t('走遠就不顯示', r('Object.keys(plateEls).length'), 0);
    r("for(let y=80;y<104;y+=2)for(let x=2;x<38;x+=3)if(landSpot(x,y))put1(x,y,20,WHO.afu,'門牌'+x+y);S.x=20*T;S.y=92*T;cam.x=S.x;cam.y=S.y;step(3)"); t('很多房子時最多顯示 4 塊', r('Object.keys(plateEls).length<=4&&Object.keys(plateEls).length>1')); t('留的是最近的', r("Object.keys(plateEls).every(id=>{const o=W.land[id];return Math.hypot(o.x*T-S.x,o.y*T-S.y)<5*T})"));
    const at = r('performance.now()'); void at; const t0 = process.hrtime.bigint(); r('for(let i=0;i<60;i++)render()'); t('畫得夠快', Number(process.hrtime.bigint() - t0) / 6e7 < 16); }
}

/* ───────── 好幾支手機，真的連線 ───────── */
const phones = [];
function open(phone = {}) { const g = load({ live: URL_, phone }), r = c => g.run(c); phones.push(g);
  /* 只有改很多地方的那種寫入會出錯：drop 沒送到、lost 送到了但回應不見、hold 先卡住（let go 才送出） */
  r(`globalThis.mode='';globalThis.sentN=0;{const real=fetch;globalThis.free=null;fetch=async(u,o)=>{if(!String(u).includes('override=PATCH'))return real(u,o);sentN++;const m=mode;if(m==='drop'){mode='';throw new TypeError('x')}if(m==='hold'){mode='';await new Promise(ok=>{free=ok})}const a=await real(u,o);if(m==='lost'){mode='';throw new TypeError('x')}return a}}${HELP}`);
  const until = async (code, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await rest(15)) if (r(code)) return true; return false; };
  const send = async () => { r("globalThis.did=false;Promise.resolve($('form').onsubmit({preventDefault(){}})).then(()=>did=true)"); await until("did||doorStep==='role'&&!doorBusy||playing"); };
  const go = async code => { r(`globalThis.did=false;(async()=>{${code}})().then(()=>did=true,e=>{did=true;console.log('✗ 出錯',e)})`); return until('did', 12000); };
  const own = { g, r, until, go, reload: () => { g.close(); return open(phone); },
    birth: async (account, role) => { await until("$('wait').hidden"); r(`$('account').value='${account}';$('pin').value='secret1'`); await send(); r("$('pinAgain').value='secret1'"); await send(); r(`choose('${role}');$('form').onsubmit({preventDefault(){}})`); return until('playing'); },
    login: async account => { await until("$('wait').hidden"); r(`$('account').value='${account}';$('pin').value='secret1'`); await send(); return until('playing'); },
    build: (x, y, i = 0) => go(`landPlan&&landStop();draftHouse(${i},${x},${y});if(landPlan.why)throw Error(landPlan.why);await landBuild();landStop()`),
    pack: (x, y, name = '') => go(`landPlan&&landStop();pick(${x},${y});if(landPlan.pack.why||landPlan.pack.no)throw Error(landPlan.pack.why+landPlan.pack.no);await packAway(true,landPlan.pack.key,'${name}')`) };
  return own; }
const file = () => JSON.parse(fs.readFileSync(DB, 'utf8')).db.world;
/* 伺服器改完 0.2 秒才存檔，電腦忙的時候更慢：先等一下，還不對就再等，最後還是不對才算錯。存到一半讀到的不算 */
async function kept(see, want, ms = 8000) { let got = '讀不到存檔'; await rest(260); for (const end = Date.now() + ms; ; await rest(30)) { try { got = see(file()); } catch {} if (got === want || Date.now() > end) return got; } }
/* 雲端和每一支手機看到的都要一樣：地上幾格、背包幾棟 */
async function same(name, ps, who, cells, bagN) { const see = "Object.values(W.land).filter(o=>o.by==='" + who + "').length+'格'+Object.keys(obj(W.bags['" + who + "'])).length+'棟'", want = `${cells}格${bagN}棟`; for (const [i, p] of ps.entries()) t(`${name}：手機 ${i + 1}`, await p.until(`${see}==='${want}'`) || p.r(see)); t(`${name}：雲端`, await kept(w => `${Object.values(w.land || {}).filter(o => o.by === who).length}格${Object.keys((w.bags || {})[who] || {}).length}棟`, want), want); }

async function many() {
  const server = spawn(process.execPath, [path.join(__dirname, '../tools/serve.js')], { env: { ...process.env, PORT, LODGE_DB: DB }, stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', () => no(new Error('伺服器沒有開起來'))); });
    const pa = {}; let a = open(pa); const b = open(), c = open(), me = '@阿明'; await Promise.all([a.birth('阿明', 'lulu'), b.birth('小新', 'afu'), c.birth('花花', 'mama')]);
    a.r('money=3000;save(true)'); await a.until('obj(W.wallet[me]).c===3000');
    /* 蓋、掛門牌、收、換地方蓋 */
    await a.build(10, 82); await same('蓋好', [a, b, c], me, 25, 0); await a.go("await plateSet('12_86','阿明的家')"); for (const [i, p] of [b, c].entries()) t(`別人看得到門牌 ${i + 1}`, await p.until("plateList().some(p=>p.id==='12_86'&&p.s==='阿明的家')"));
    const money = a.r('money'); await a.pack(12, 84); await same('收進背包', [a, b, c], me, 0, 1); t('收了不退錢', a.r('money'), money); t('別人的地圖也空了', await b.until('built.every(v=>!v)&&!solid[at(10,82)]')); t('別人的背包不會出現在我這裡', b.r('bagIds().length'), 0);
    a = a.reload(); await a.until('playing'); t('重新整理還在背包', await a.until("bags()==='b0阿明的家'"));
    await a.go("hold('b0',115,30);await landBuild();landStop()"); await same('蓋到伊達邵', [a, b, c], me, 25, 0); t('別人看到門牌跟著過去', await b.until("plateList().map(p=>p.id+p.s).join()==='117_34阿明的家'")); t('錢沒變', a.r('money'), money);

    /* 沒送到：收 */
    a.r("mode='drop'"); await a.pack(117, 32); t('收失敗有說', a.r('said()').includes('房子還在原地')); t('選到的還在', a.r('!!landPlan.pack')); t('錢沒變', a.r('money'), money); await same('收失敗', [a, b, c], me, 25, 0); t('門牌也還原', a.r("W.land['117_34'].s"), '阿明的家');
    /* 送到了但是回應不見：不能變成兩棟 */
    a.r("mode='lost'"); await a.pack(117, 32, '老家'); await same('收成功但回應不見', [a, b, c], me, 0, 1); t('不會說失敗', a.r('said()').includes('收進背包了')); t('名字', a.r('bags()'), 'b0老家');
    /* 沒送到：蓋 */
    a.r("mode='drop'"); await a.go("hold('b0',5,85);await landBuild()"); t('蓋失敗有說', a.r('said()').includes('還在背包裡')); t('還拿在手上，位置一樣', a.r("landPlan.house&&landPlan.house.bag+landPlan.house.x+','+landPlan.house.y"), 'b05,85'); t('沒有變成要付錢的草稿', a.r('landPlan.cells.size'), 0); await same('蓋失敗', [a, b, c], me, 0, 1);
    a.r("mode='lost'"); await a.go('landRefresh();await landBuild();landStop()'); await same('蓋成功但回應不見', [a, b, c], me, 25, 0); t('錢還是沒變', a.r('money'), money);

    /* 收到一半重新連線：先拿到舊的樣子，再成功 */
    a.r("mode='hold';landPlan&&landStop();pick(7,87);globalThis.did=false;packAway(true,landPlan.pack.key,'').then(()=>did=true)"); t('先從自己的畫面拿掉', a.r('landMine()+bags()'), '0b0阿明的家'); await a.until('!!free'); t('存檔時按鈕不能按', a.r("landRefresh();$('landPack').disabled&&$('landOk').disabled")); a.r('globalThis.old=W.land;listen()'); await a.until('W.land!==old'); t('重新連上，看到的是還沒收的樣子', a.r('landMine()+bags()'), '25'); a.r('free()'); await a.until('did'); await same('連回來之後收好', [a, b, c], me, 0, 1);
    /* 收到一半重新連線，然後失敗 */
    await a.go("landPlan&&landStop();hold('b0',20,92);await landBuild();landStop()"); await same('再蓋出來', [a, b, c], me, 25, 0); a.r("mode='hold';pick(22,94);globalThis.did=false;{const real=fetch;fetch=async(u,o)=>{if(!String(u).includes('PATCH'))return real(u,o);fetch=real;await new Promise(ok=>{free=ok});throw new TypeError('x')}}free=null;mode='';packAway(true,landPlan.pack.key,'').then(()=>did=true)"); await a.until('!!free'); a.r('globalThis.old=W.land;listen()'); await a.until('W.land!==old'); a.r('free()'); await a.until('did'); await same('連回來之後失敗', [a, b, c], me, 25, 0);
    /* 蓋到一半重新連線 */
    await a.pack(22, 94); a.r("landStop();mode='hold';free=null;hold('b0',30,92);globalThis.did=false;landBuild().then(()=>did=true)"); await a.until('!!free'); a.r('globalThis.old=W.land;listen()'); await a.until('W.land!==old'); t('連上時房子在背包', a.r('landMine()+bags()'), '0b0阿明的家'); a.r('free()'); await a.until('did'); a.r('landStop()'); await same('連回來之後蓋好', [a, b, c], me, 25, 0);

    /* 畫面是舊的（以為房子還在）：再收一次不能多一棟；背包已經空了，再蓋一次也不能多一棟 */
    await a.go(`globalThis.old=JSON.stringify(W.land);pick(32,94);await packAway(true,landPlan.pack.key,'')`); await same('收好', [a, b, c], me, 0, 1);
    await a.go("landStop();W.land=JSON.parse(old);landSync();try{await commit({'bags/@阿明/b1':{o:'30_92',w:1,h:1,c:'a',at:NOW},'land/30_92':null});throw 1}catch(e){globalThis.no=e.status}"); t('同一棟不能收兩次', a.r('no'), 401); a.r('landSync()'); await a.go("await listen()"); await a.until('landMine()===0');
    await a.go("globalThis.bagOld=JSON.stringify(W.bags[me].b0);hold('b0',30,92);await landBuild();landStop();W.bags[me]={b0:JSON.parse(bagOld)};hold('b0',20,92);await landBuild();landStop()"); t('背包是舊的，蓋不出第二棟', a.r('said()').includes('沒有成功')); await same('還是只有一棟', [a, b, c], me, 25, 0);

    /* 兩個人搶同一塊地：只有一個人成功，另一棟留在背包 */
    await b.go("money=3000;save(true)"); await b.until('obj(W.wallet[me]).c===3000'); await b.build(5, 90); await b.pack(7, 92); await a.pack(32, 94); a.r("hold('b0',12,95)"); b.r("landStop();hold('b0',14,96)"); await Promise.all([a.go('await landBuild();landStop()'), b.go('await landBuild();landStop()')]); await rest(200);
    { const see = p => p.r("landMine()+'格'+bagIds().length+'棟'"), got = [see(a), see(b)].sort().join(); t('搶同一塊地', got, '0格1棟,25格0棟'); t('雲端也是', await kept(w => Object.keys(w.land).length + ' ' + Object.values(w.bags).flatMap(Object.keys).length, '25 1'), '25 1'); for (const p of [a, b, c]) t('每支手機都一樣', p.r('Object.keys(W.land).length'), 25); }

    /* 一次收 120 格、蓋 120 格、拆 300 格 */
    await a.go("landPlan&&landStop();const m={};for(const id in W.land)if(W.land[id].by===me)m['land/'+id]=null;if(Object.keys(m).length)await commit(m)"); await a.until('landMine()===0'); const bagsNow = a.r('bagIds().length');
    const fillUp = (x0, y0, w, h) => `{const all=[];for(let y=0;y<${h};y++)for(let x=0;x<${w};x++)all.push([${x0}+x,${y0}+y]);for(let i=0;i<all.length;i+=60)await commit(Object.fromEntries(all.slice(i,i+60).map(([x,y])=>['land/'+landId(x,y),{x,y,t:y===${y0}?20:9,by:me,at:NOW,...(y===${y0}?{s:'一二三四五六七八九十'}:{})}])))}`;
    await a.go(fillUp(112, 22, 12, 10)); await a.until('landMine()===120'); await a.pack(115, 25); await same('一次收 120 格', [a, b, c], me, 0, bagsNow + 1); t('每一扇門的門牌都在', a.r("Object.keys(W.bags[me][bagIds().at(-1)].s).length"), 12); await a.go("landStop();hold(bagIds().at(-1),112,33);await landBuild();landStop()"); await same('一次蓋 120 格', [a, b, c], me, 120, bagsNow); t('門牌也都回來', await c.until('plateList().length===12'));
    await a.go("{const m={};for(const id in W.land)if(W.land[id].by===me)m['land/'+id]=null;await commit(m)}" + fillUp(112, 22, 20, 15)); await a.until('landMine()===300'); const m1 = a.r('money'); await a.go("pick(115,25);await packAway(false,landPlan.pack.key)"); await same('一次拆 300 格', [a, b, c], me, 0, bagsNow); t('退一半', a.r('money') - m1, 20 * 15 + 280 * 2); await a.until('obj(W.wallet[me]).c===money'); t('雲端的錢一樣', a.r('W.wallet[me].c===money'));
    /* 換一支手機登入：背包跟著帳號 */
    await a.build(10, 92); await a.pack(12, 94, '搬家'); const d = open(); await d.login('阿明'); t('換手機背包也在', await d.until("bags().includes('搬家')"));
  } finally { phones.forEach(p => p.close()); server.kill(); }
}
(async () => { await solo(); await many(); })().catch(e => { bad++; console.log('✗ 測試中斷', e); }).finally(() => { console.log(`房子和背包 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0; });
