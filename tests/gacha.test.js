/* 扭蛋機（js/house/gacha.js）：機率、不會賺錢、食物進背包、家具寄回家、不能轉的時候、沒付成功 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const rest = async () => { for (let i = 0; i < 40; i++) await null; };
const MORE = `setTimeout=f=>{f();return 0};globalThis.dice=[];globalThis.realRandom=Math.random;Math.random=()=>dice.length?dice.shift():realRandom();
  globalThis.M=()=>F.gacha;globalThis.go=(x,y,d=3)=>{S.b=null;S.x=x*T;S.y=y*T;S.dir=d;cam.x=S.x;cam.y=S.y;step(1)};
  globalThis.at0=id=>{let n=0;for(const q of GACHA){if(q.id===id)return(n+.5)/100;n+=q.rate}};
  globalThis.nth=(id,t)=>{const a=GACHA.find(q=>q.id===id).list;return(a.indexOf(t)+.5)/a.length};
  globalThis.spin=(id,t,...more)=>{dice=[at0(id),t?nth(id,t):0,...more];return gachaTurn(M())};
  globalThis.says=()=>$('itemMore').children[1].textContent;globalThis.turn0=()=>$('itemActs').children[0];`;

(async () => {
  /* ── 機率和價錢 ── */
  { const g = load(), r = c => g.run(c); r(`join('lulu','@阿明')`);
    t('機率加起來是 100', r('GACHA.reduce((a,q)=>a+q.rate,0)'), 100); t('獎品都是真的東西', r("GACHA.every(q=>q.list.every(t=>q.id==='food'?Object.hasOwn(FOODS,t)&&!FOODS[t].need:Object.hasOwn(GOODS,t)&&!GOODS[t].own&&!GOODS[t].only&&!GOODS[t].dish))"));
    t('獎品沒有重複', r('(a=>new Set(a).size===a.length)(GACHA.flatMap(q=>q.list))'));
    const worth = r("GACHA.reduce((a,q)=>a+(q.list.length?q.rate/100*q.list.reduce((s,t)=>s+GOODS[t].p,0)/q.list.length:0),0)"), cash = r("GACHA.reduce((a,q)=>a+(q.list.length?q.rate/100*q.list.reduce((s,t)=>s+back(GOODS[t]),0)/q.list.length:0),0)"), price = r('GACHA_P');
    console.log(`扭蛋一次 ${price} 枚，獎品平均值 ${worth.toFixed(1)} 枚，全部退掉平均拿回 ${cash.toFixed(1)} 枚`);
    t('獎品平均比花的錢便宜', worth < price); t('退掉平均拿回不到一半', cash < price / 2);
    t('照機率轉', r("(()=>{const c={};for(let i=0;i<1000;i++){const k=gachaRoll((i+.5)/1000,0).kind;c[k]=(c[k]||0)+1}return GACHA.map(q=>c[q.id]).join()})()"), '500,170,30,300'); t('最邊邊的亂數也有結果', r("[gachaRoll(0,0).t,gachaRoll(.9999999,.9999999).kind,gachaRoll(.0,.9999999).t].join()"), 'egg,none,guabao'); }

  for (const [role, who] of [['lulu', '@阿明'], ['kucha', '@晴老師']]) { const g = load(), r = c => g.run(c), m = s => who + ' ' + s; r(`join('${role}','${who}');${MORE}`); r('money=500;step(2)'); const spin = async (...a) => { const p = r(`spin(${a.map(x => JSON.stringify(x)).join()})`); await rest(); return p; };
    r("go(M().x+.5,M().y+1.7)"); t(m('走過去選得到'), r('near===M()')); r("interact();$('itemActs').children.find(b=>b.textContent==='轉扭蛋').onclick()"); t(m('打開扭蛋機'), r("$('item').open&&$('itemName').textContent+turn0().textContent+turn0().disabled"), '扭蛋機轉一次，40 枚false'); t(m('寫得出機率'), r("$('itemMore').children[2].textContent").includes('食物 50%、小家具 17%、大獎家具 3%、銘謝惠顧 30%'));
    g.writes.length = 0; r("dice=[at0('none'),0];gachaAt=Date.now();turn0().onclick()"); await rest(); t(m('剛打開連點不算'), r('money'), 500); r('pass(500);turn0().onclick()'); await rest(); t(m('銘謝惠顧也要錢'), r("money+says()+turn0().textContent"), '460銘謝惠顧！殼是空的，下次一定中再轉一次，40 枚');
    await spin('food', 'guabao'); t(m('食物進背包'), r("money+mealsOf().map(o=>o.t).join()+says()"), '420guabao抽到東東刈包！放進背包了');
    await spin('small', 'bean'); t(m('沒有家就寄到民宿'), r("money+','+Object.values(W.made).filter(o=>o.t==='bean'&&o.k===me&&o.y<29).length+says().startsWith('抽到懶骨頭！寄到民宿的')"), '380,1true');
    r("for(const[a,b,q]of landHouse(1,0,0))W.land[landId(6+a,80+b)]={x:6+a,y:80+b,t:q,by:me,at:1};landSync();layout()"); t(m('有自己的家'), r('mailHomes().length'), 1);
    await spin('big', 'bed'); t(m('有家就寄回家，說是大獎'), r("money+','+Object.values(W.made).filter(o=>o.t==='bed'&&landIn(o.x,o.y)).length+says().startsWith('大獎！抽到單人床！寄到你在')"), '340,1true');
    /* 扣錢和獎品同一次寫入 */
    r("globalThis.maps=[];globalThis.realCommit=commit;commit=m=>{maps.push(Object.keys(m).map(k=>k.split('/')[0]).sort().join());return realCommit(m)}"); await spin('food', 'egg'); await spin('small', 'vase'); await spin('none'); t(m('獎品和扣錢一起寫'), r('maps.join("|")'), 'gifts,wallet|made,wallet|wallet');
    /* 沒付成功：錢還回來，也沒有獎品 */
    const all = "money+','+mealsOf().length+','+Object.keys(W.made).length", before = r(all); r("commit=async()=>{throw 0}"); for (const a of [['food', 'egg'], ['small', 'vase'], ['none']]) { t(m('沒成功回傳 false ' + a[0]), await spin(...a), false); t(m('沒成功就什麼都沒變 ' + a[0]), r(all), before); t(m('有說明 ' + a[0]), r('says()'), '沒有成功，錢已經還給你，請再試一次'); } r('commit=realCommit');
    /* 連按只算一次 */
    r("money=500;dice=[at0('none'),0];globalThis.two=[gachaTurn(M()),gachaTurn(M())]"); await rest(); t(m('連按只轉一次'), r('money'), 460);
    /* 轉到一半關掉：用提示說結果 */
    r("globalThis.go0=spin('food','latte');$('item').close()"); await rest(); t(m('關掉也說得出抽到什麼'), r("$('item').open+$('toast').textContent"), 'false抽到熱拿鐵！放進背包了');
    /* 不能轉的時候 */
    r('money=39;gachaPage(M())'); t(m('錢不夠'), r("turn0().disabled+$('itemText').textContent"), 'true你有 39 枚。還差 1 枚，搭計程車去打史萊姆賺錢吧'); t(m('錢不夠硬轉也不行'), await spin('food', 'egg') === false && r('money'), 39);
    r("money=500;W.gifts[me]=Object.fromEntries(Array.from({length:20},(_,i)=>['p'+i,{t:'egg',k:me,at:i+1}]));gachaPage(M())"); t(m('背包滿了先說'), r("turn0().disabled&&$('itemText').textContent.includes('背包的食物滿了')")); t(m('背包滿了不收錢'), await spin('food', 'egg') === false && r('money'), 500); r('W.gifts={}');
    r("globalThis.realPlan=mailPlan;mailPlan=()=>({why:'沒有空位了'})"); t(m('家具沒地方放'), await spin('big', 'piano'), false); t(m('沒地方放不收錢'), r("money+says()"), '500卡住了：沒有空位了。這次沒有收錢'); r('mailPlan=realPlan');
    r("for(let i=mineCount();i<LIMIT;i++)W.made['mz'+i]={t:'photo',c:0,k:me,x:3,y:4,px:0,py:0,by:me,at:1};layout();gachaPage(M())"); t(m('家具滿了先說'), r("turn0().disabled&&$('itemText').textContent.includes('先退掉幾件')"));
    r("$('item').close()"); t(m('別的家具沒有這一項'), r("ITEM.filter(q=>q.label(F.fridge)==='轉扭蛋').length"), 0); }

  console.log(`扭蛋機 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('✗', e.stack.split('\n').slice(0, 6).join('\n')); process.exitCode = 1; });
