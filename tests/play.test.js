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
console.log(`玩一輪 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
