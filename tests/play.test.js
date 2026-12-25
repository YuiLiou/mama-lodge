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
levels().catch(e => { bad++; console.log('✗ 升級', e.stack.split('\n').slice(0, 4).join('\n')); }).then(() => {
  console.log(`玩一輪 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
});
