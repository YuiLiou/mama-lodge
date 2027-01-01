/* 寵物：買、餵、升級、換、取名字、跟著走、別人看到的樣子。規則在 rules.test.js */
'use strict';
const load = require('./game');
let bad = 0, n = 0; const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const start = (role = 'lulu', who = '@阿明') => { const g = load(), r = c => g.run(c); r(`skyFix('clear');join('${role}','${who}');money=5000;step(2)`); return { g, r, wait: async code => { const v = await r(`(async()=>{return ${code}})()`); await r('line'); return v; } }; };
const words = "$('shelf').children.map(function f(e){return typeof e==='string'?e:(e.textContent||'')+(e.children||[]).map(f).join('|')}).join()";
(async () => {
  { const { r } = start(); t('每一種姿勢和等級都畫得出來', r("Object.keys(PETS).every(k=>PET_DRAW[k]&&[0,1,2,3,4].every(p=>[1,3,7,10].every(l=>[0,1,2].every(m=>petPic(k,p,true,l,m).width===PET_W))))"));
    t('代號寫得進規則', r("Object.keys(PETS).every(k=>/^[a-z]{1,12}$/.test(k)&&k!=='none')&&Object.keys(TREATS).every(k=>/^[a-z]$/.test(k))&&PET_FULL<=9999&&TREAT_MOST<=99")); t('最喜歡的零食都有賣', r('Object.values(PETS).every(p=>TREATS[p.like]&&p.say.length>1)'));
    t('等級', r('[0,29,30,89,90,1349,1350,99999].map(petLevel).join()'), '1,1,2,2,3,9,10,10'); t('比家具貴', r('Math.min(...Object.values(PETS).map(p=>p.p))>=150')); }

  for (const [role, who] of [['kucha', '@晴老師'], ['lulu', '@阿明']]) { const { g, r, wait } = start(role, who), m = s => who + ' ' + s;
    r("go=(x,y)=>{S.x=x*T;S.y=y*T;step(1)};go(17.5,24.6);counterShop();$('tabs').children[TAB_IDS.indexOf('pet')].onclick()".replace('go=', 'globalThis.go=')); t(m('櫃檯有寵物'), r("tab+$('shop').open"), 'pettrue'); t(m('每一種都在賣'), r(`{const s=${words};Object.values(PETS).every(p=>s.includes(p.n))}`)); t(m('沒有寵物時不賣零食'), await wait("buyTreat('a')"), false); t(m('錢沒有少'), r('money'), 5000);
    r('money=10'); t(m('錢不夠'), await wait("buyPet('cat')"), false); t(m('說差多少'), r('petWord').includes('還差 270 枚')); r('money=5000'); g.writes.length = 0;
    t(m('買橘貓'), await wait("buyPet('cat')"), true); t(m('錢和寵物一起寫'), r('money'), 4720); t(m('寫了什麼'), JSON.stringify(r('JSON.stringify(W.pets[me])')), JSON.stringify('{"o":"cat","p":{"cat":0},"n":{},"s":{"a":0,"b":0,"c":0}}')); t(m('同一種不能買兩隻'), await wait("buyPet('cat')"), false); t(m('一次買 5 份'), await wait("buyTreat('b',5)"), true); t(m('零食的錢'), r('money'), 4470); r("$('shop').close()");
    /* 跟著走 */
    r('step(5)'); t(m('一開始就在旁邊'), r('Math.hypot(petAt[me].x-S.x,petAt[me].y-S.y)<20')); r("joy.x=-1;globalThis.wall=false;for(let i=0;i<60;i++){step(1,false);const q=petAt[me];if(!walk(q.x/T|0,q.y/T|0))wall=true}joy.x=0;step(30)"); t(m('走遠了會跟上'), r('{const d=Math.hypot(petAt[me].x-S.x,petAt[me].y-S.y);d>5&&d<40}')); t(m('不會走進牆裡'), r('wall'), false); r('step(90)'); t(m('停下來會坐著'), r('petPose(me,petAt[me])'), 3); t(m('坐在旁邊，不會被主人擋住'), r('Math.abs(petAt[me].x-S.x)>=12||petAt[me].y>S.y+8')); t(m('坐的地方沒有家具'), r('solid[at(petAt[me].x/T|0,petAt[me].y/T|0)]'), 0);
    r('S.x=20*T+WX;S.y=30*T+WY;step(2)'); t(m('瞬間移動也跟上'), r('Math.hypot(petAt[me].x-S.x,petAt[me].y-S.y)<40'));
    r("house=(X,Y)=>{for(const[a,b,q]of landHouse(0,0,0))W.land[landId(X+a,Y+b)]={x:X+a,y:Y+b,t:q,by:me,at:1};landSync()}".replace('house=','globalThis.house=')+";house(10,84)"); for (const [x, y] of [[11.3, 85.5], [14.7 - 1, 85.5], [12.5, 86.5]]) { r(`S.x=${x}*T;S.y=${y}*T;step(90)`); t(m('蓋的房子裡坐在旁邊，不會跑到牆外 ' + x), r("landInside()&&landFloor(petAt[me].x/T|0,petAt[me].y/T|0)&&Math.abs(petAt[me].x-S.x)>=12")); }
    /* 按鈕和選單 */
    r('S.x=21.5*T;S.y=13.5*T;S.dir=0;step(60)'); r('near=petNear()'); t(m('屋裡按得到'), r("near&&near.pet&&near.word"), '寵物'); r('interact()'); t(m('打開選單'), r("$('item').open&&petPageOpen()&&$('itemName').textContent"), '橘貓'); const acts = "$('itemActs').children.map(b=>b.textContent).join()"; t(m('選單的按鈕'), r(acts), '摸摸,餵小魚乾，剩 5 份（最喜歡）,取名字,讓寵物休息');
    t(m('餵一份'), await wait("petFeed('b')"), true); t(m('最喜歡的多一半'), r('petsOf(me).p.cat+petsOf(me).s.b/10'), 42.4); t(m('升到 2 級'), r('petLv(me,"cat")'), 2); t(m('選單跟著更新'), r(acts).includes('剩 4 份')); t(m('沒有的零食不能餵'), await wait("petFeed('a')"), false);
    r("$('item').close()"); await wait("petRename('cat','  小橘\\u0000 ')"); t(m('取名字'), r("petName(me,'cat')"), '小橘'); await wait("petRename('cat','字'.repeat(20))"); t(m('名字最多 10 個字'), r("petName(me,'cat').length"), 10); await wait("petRename('cat','')"); t(m('不取就是原本的'), r("petName(me,'cat')"), '橘貓');
    await wait("buyPet('duck')"); t(m('第二隻會換牠跟著'), r('petOut(me)+petsOf(me).p.cat'), 'duck42'); await wait("petSwap('cat')"); t(m('換回來'), r('petOut(me)'), 'cat'); await wait("petSwap('none')"); r('step(2)'); t(m('休息就不見了'), r("petOut(me)+(petAt[me]===undefined)+petItems(cv,rect(cv),0,0,0).length"), 'true0'); t(m('休息時沒有按鈕'), r('petNear()'), null); await wait("petSwap('cat')");
    /* 吃到滿 */
    await wait("buyTreat('c',5)"); await wait("buyTreat('c',5)"); await wait("buyTreat('c',5)"); await wait("buyTreat('c',5)"); r('pass(5*36e5)'); t(m('餓的時候'), r("petTummy('cat')"), 0); t(m('連續餵兩罐'), [await wait("petFeed('c')"), await wait("petFeed('c')")].join(), 'true,true'); { const was = r('petsOf(me).s.c+","+petsOf(me).p.cat'); t(m('飽了就不能再餵'), await wait("petFeed('c')"), false); t(m('零食沒有少'), r('petsOf(me).s.c+","+petsOf(me).p.cat'), was); } t(m('選單寫多久後才吃得下'), r("petMenu(''),$('itemActs').children.some(b=>b.disabled&&b.textContent==='豪華罐頭，2 小時後才吃得下')")); r('pass(36e5)'); t(m('等不夠久還是不行'), await wait("petFeed('c')"), false); r('pass(36e5+1000)'); t(m('等夠久就能餵'), await wait("petFeed('c')")); t(m('有記在這支裝置'), r("obj(store.get().petFed[me]).cat.v>=99")); for (let i = 0; i < 20; i++) { r('pass(5*36e5)'); await wait("petFeed('c')"); } t(m('最高 10 級'), r("petLv(me,'cat')+','+petsOf(me).p.cat"), '10,1350'); t(m('吃飽了不浪費零食'), r('petsOf(me).s.c'), 2); r('step(3)'); t(m('畫得出來'), r('(render(),true)'));
    t(m('能力沒有變'), r('[0,1,2,3].map(i=>stat(me,i)).join()'), r('ABILITY[roleOf(me)].slice(0,4).join()')); }

  /* 幫忙打怪。史萊姆固定在荒地的 (20*T+WX, 36*T+WY)，血很多，不會先被打倒 */
  for (const [role, who] of [['kucha', '@晴老師'], ['lulu', '@阿明']]) { const { g, r, wait } = start(role, who), m = s => who + ' ' + s;
    await wait("buyPet('leopard')"); r("globalThis.foe=(x=20*T+WX,y=36*T+WY)=>{const o=slime(2);path[2]={...path[2],stuck:[x,y],till:clock+99};return slime(2)};globalThis.tough={...SORT.green,hp:500};globalThis.hurtOne=(n=1)=>{const o=foe();strike(o,n);wounds[2].sort=tough;wounds[2].hp=500};globalThis.stay=n=>{for(let i=0;i<n;i++){stir();safe=clock+9;step(1,false)}}");
    r('S.x=18*T+WX;S.y=36*T+WY;foe();stay(120)'); t(m('沒打過的不會去打'), r('wounds[2]===undefined&&Object.keys(wounds).length'), 0);
    r('hurtOne();stay(100)'); t(m('打過的會去幫忙'), r('wounds[2].hp<500')); t(m('傷害照寵物的等級'), r("(()=>{const n=(500-wounds[2].hp)/petHit('leopard',1);return n>=1&&n<=4&&Math.abs(n-Math.round(n))<.01})()")); t(m('站在史萊姆旁邊'), r('Math.abs(petAt[me].x-20*T-WX)<=20&&Math.abs(petAt[me].y-36*T-WY)<=20'));
    r("W.pets[me]={...W.pets[me],p:{leopard:PET_FULL}};globalThis.h0=wounds[2].hp;stay(50)"); t(m('升級打得更痛'), r("h0-wounds[2].hp>=petHit('leopard',10)-.01&&petHit('leopard',10)>petHit('leopard',1)*2"));
    for (const [name, on, off] of [['倒下時', 'S.z=true;deadAt=clock', 'S.z=false;hp=full()'], ['開著視窗時', "show('team')", "$('team').close()"], ['沒把寵物帶出來時', "globalThis.p0=W.pets[me];W.pets[me]={...p0,o:'none'}", 'W.pets[me]=p0']]) { r(`hurtOne();${on};globalThis.h0=wounds[2].hp;stay(60)`); t(m(name + '不打'), r('wounds[2].hp-h0'), 0); r(off); }
    r('S.x=18*T+WX;S.y=36*T+WY;hurtOne();globalThis.h0=wounds[2].hp;for(let i=0;i<15*30;i++){foe();wounds[2].t=clock;step(1,false)}globalThis.h1=wounds[2].hp;for(let i=0;i<90;i++){foe();wounds[2].t=clock;step(1,false)}'); t(m('主人發呆就不打，不能掛著賺錢'), r('dozing()&&wounds[2].hp===h1'));
    r('stir();hurtOne();S.x=8*T+WX;stay(5);globalThis.h0=wounds[2].hp;stay(60)'); t(m('主人走遠就回來'), r('wounds[2].hp===h0&&Math.hypot(petAt[me].x-S.x,petAt[me].y-S.y)<40'));
    r('S.x=18*T+WX;S.y=36*T+WY;stay(5);hurtOne();wounds[2].hp=1;wounds[2].sort=SORT.green;money=0;globalThis.x0=xpOf(me)'); g.writes.length = 0; r('stay(90)'); t(m('寵物打倒的也有錢和經驗'), r('money>0&&xpOf(me)>x0')); t(m('只寫一次打倒'), g.writes.filter(w => w[0] === 'world/slimes/s2').length, 1); r('step(2)'); }

  /* 沒存到：錢還回來，什麼都沒變 */
  { const { r, wait } = start(); r('globalThis.commit0=commit;commit=async()=>{throw 0}'); t('買寵物沒存到', await wait("buyPet('cat')"), false); t('錢還在、沒有寵物', r("money+petOut(me)+Object.keys(petsOf(me).p).length"), '50000'); r('commit=commit0'); await wait("buyPet('cat')"); await wait("buyTreat('b')");
    r('globalThis.put0=put;put=async()=>{throw 0}'); t('餵的時候沒存到', await wait("petFeed('b')"), false); t('零食還在', r('petsOf(me).s.b+petsOf(me).p.cat'), 1); r('put=put0'); r('petBusy=true'); t('上一件還沒存好就等一下', await wait("petFeed('b')"), false); r('petBusy=false'); }

  /* 別人的寵物：位置自己算、升級看得到、亂寫的資料不會壞掉 */
  { const { r } = start(); r("globalThis.K='@小華';globalThis.other=(x,y,on=true)=>{W.people[K]={x,y,d:0,on,s:1,at:srv(),r:'mama'};crowd(K)};S.x=21.5*T;S.y=13*T;other(23*T,13*T);patch('/pets/'+K,{o:'shiba',p:{shiba:29},n:{shiba:'<b>旺財'}});step(3)"); t('看得到別人的寵物', r('petItems(cv,rect(cv),VX,VY,0).length'), 1); t('別人的寵物按不到', r('petNear()'), null);
    r('other(23*T+60,13*T);step(40)'); t('跟著別人走', r('{const d=Math.hypot(petAt[K].x-P[K].x,petAt[K].y-P[K].y);petAt[K].x>23*T+20&&d<40}')); r("fx.length=0;patch('/pets/'+K,{o:'shiba',p:{shiba:30}})"); t('升級時看得到', r("fx.some(f=>f.text&&f.text.includes('Lv.2'))")); r("fx.length=0;patch('/pets/'+K,{o:'shiba',p:{shiba:30},s:{a:3}})"); t('買零食不會放煙火', r('fx.length'), 0);
    r("other(20*T+WX,36*T+WY);step(3);path[2]={...path[2],stuck:[21*T+WX,36*T+WY],till:clock+99};P[K].sw=clock;fx.length=0;step(40)"); t('別人的寵物跟著主人打', r('petAt[K].bitAt>0&&Math.abs(petAt[K].x-21*T-WX)<30')); t('但是不會在我這邊扣血', r('Object.keys(wounds).length+fx.length'), 0);
    r('other(23*T,13*T,false);step(3)'); t('主人睡著，寵物也睡', r('petPose(K,petAt[K])'), 4); r('S.x=22.5*T;S.y=13*T;step(120)'); t('站在主人旁邊看得到名字', r("nearWho()===K&&(render(),!petTagEl.hidden&&petTagEl.textContent)"), '柴犬 Lv.2');
    for (const v of ['5', '"x"', 'null', '{o:"dragon",p:{dragon:5}}', '{o:"cat",p:{cat:"9"}}', '{o:"constructor",p:{constructor:1}}', '{o:"cat"}', '{o:"cat",p:{cat:1},n:{cat:5},s:{a:-4,b:1e9}}', '{o:"cat",p:5,n:7,s:"q"}']) t('亂寫的寵物 ' + v, r(`(patch('/pets/'+K,${v}),step(2),render(),petOut(K)===''||petOut(K)==='cat'&&petsOf(K).s.a===0&&petsOf(K).s.b===99&&petName(K,'cat')==='橘貓')`));
    r("goneFrom(K);step(2)"); t('人不在了，寵物也不在', r('petAt[K]===undefined')); }

  /* 看不到或按不到的時候 */
  { const { r, wait } = start(); await wait("buyPet('cat')"); r('S.x=20*T+WX;S.y=38*T+WY;step(3)'); t('院子裡按鈕是攻擊，不是寵物', r('petNear()'), null); r("S.x=21.5*T;S.y=13.5*T;step(3);S.b={n:0};BOATS[0].crew.push(me)"); t('船上看不到', r('petItems(cv,rect(cv),0,0,0).length'), 0); r('S.b=null;BOATS[0].crew.length=0;step(2)');
    r("for(const p of ['cat','duck'])W.pets[me]={o:p,p:{cat:0,duck:0}};patch('/',{people:W.people,pets:{[me]:{o:'duck',p:{duck:400}}}})"); t('重新連上不會放煙火', r("petOut(me)+fx.some(f=>f.text&&f.text.includes('Lv.'))"), 'duckfalse'); }
  console.log(`寵物 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
