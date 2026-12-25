/* 每個角色實際玩一輪：聊天、打怪、放技能、被打死、買家具、退貨、開每個商店分頁 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const g = load(), KEYS = g.run('KEYS.join()').split(','), clear = 'for(const o of[wounds,path,aura])for(const i in o)delete o[i];W.slimes={};ready=0;';
const near = 'herd().sort((a,b)=>Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0]';
for (const k of KEYS) try {
  g.run(`${clear}join('${k}');step(5)`);
  g.run('openItem(F.sofa)'); t(k + ' 打得開物品選單', g.run("$('item').open&&$('itemActs').children.length>0")); g.run("$('item').close()");
  for (const j of KEYS) if (j !== k) { g.run(`P.${j}??={x:300,y:300,tx:300,ty:300,dir:0,walk:0,on:true,at:srv(),v:20};cues=[];for(const q of ['${k}','${j}'])hush(q);skit('${k}','${j}',0)`); t(`${k} 找 ${j} 有對白`, g.run('cues.length') > 1); }
  g.run('step(30)');
  g.run(`S.x=336;S.y=560;{const o=${near};S.x=clamp(o.x-20,2*T,40*T);S.y=o.y}cast()`); t(k + ' 放得出技能', g.run('ready>clock')); g.run('step(60)');
  g.run(`S.z=false;hp=full();{const o=${near},m=money;strike(o,999);globalThis.gain=money-m}`); t(k + ' 打倒有錢', g.run('gain>0'));
  g.run(`${clear}step();money=100;S.z=false;safe=0;hp=1;hurt(${near})`); t(k + ' 會被打死', g.run('S.z')); t(k + ' 掉一成', g.run('money'), 90);
  g.run('step(160)'); t(k + ' 會醒來', g.run('S.z'), false); t(k + ' 醒在屋裡', g.run('outdoors()'), false);
  g.run("money=5000;for(const q in TABS){tab=q;stock()}W.made={};layout();S.x=344;S.y=400;tryOut('chair',2)"); t(k + ' 可以擺', g.run('C&&C.why'), '');
  g.run('put_down(true);step(3)'); t(k + ' 買到', g.run("Object.keys(W.made).length+' '+money"), '1 ' + g.run('5000-GOODS.chair.p'));
} catch (e) { bad++; console.log('✗', k, e.stack.split('\n').slice(0, 4).join('\n')); }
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
items().catch(e => { bad++; console.log('✗ 物品', e.stack || e); }).finally(() => { console.log(`玩一輪 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0; });
