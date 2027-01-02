/* 更強的史萊姆：什麼時候出現、每支手機看到的一不一樣、會不會欺負等級低的人、過多久變回來。
   雲端規則的檢查在 rules.test.js；會不會讓新手更容易死，用 node tests/balance-duo.js 看 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const { WHO, net } = require('./net'), Net = net(t);
/* 帳號 @阿明 扮演 LuLu，站在荒地裡。lv(人,角色,級) 設等級，pal 放一個朋友進來，kinds 是現在每一隻是哪一種 */
const yard = (o = {}) => { const g = load(), r = c => g.run(c);
  r(`skyFix('clear');globalThis.lv=(k,role,n)=>{W.levels[levelKey(k,role)]={x:xpFor(n-1),a:0,b:0,c:0}};globalThis.pal=(x,y,on=true)=>{P['@朋友']={r:'afu',x,y,tx:x,ty:y,dir:0,walk:0,on,at:srv()+(on?9e9:0),v:20}};
    globalThis.nameOfSort=s=>Object.keys(SORT).find(k=>SORT[k]===s||s.boss&&SORT[k].boss);globalThis.kinds=()=>HOMES.map((_,i)=>{const o=slime(i);return o?nameOfSort(o.sort):'-'}).join();
    globalThis.fell2=(t,ago=REST+1000,num=1)=>{for(const q of[path,wounds])for(const i in q)delete q[i];W.slimes={};HOMES.forEach((_,i)=>W.slimes['s'+i]={n:num,by:'@朋友',at:stime()-ago,...(t===undefined?{}:{t})})};
    lv('@阿明','lulu',${o.lv || 1});join('lulu','@阿明');S.x=336+WX;S.y=560+WY;step(1,false)`);
  return { g, r }; };

/* ── 第幾階 ── */
{ const { r } = yard(), spot = { 荒地: '300+WX,600+WY', 屋裡: '300,300', 空地: '300,52*T', 步道: '43*T,60*T' };
  t('只有 1 級的人是第 0 階', r('yardTier()'), 0);
  for (const [lv, tier] of [[4, 0], [5, 1], [9, 1], [10, 2], [19, 2], [20, 3], [29, 3], [30, 4], [39, 4], [40, 5], [50, 5]]) {
    r(`lv('@阿明','lulu',${lv});delete P['@朋友']`); t(`自己 ${lv} 級，一個人`, r('yardTier()'), lv < 10 ? tier : tier + 5);
    r(`lv('@阿明','lulu',1);lv('@朋友','afu',${lv});pal(300+WX,600+WY)`); t(`朋友 ${lv} 級，旁邊有 1 級的人`, r('yardTier()'), tier); }
  r("lv('@阿明','lulu',9);lv('@朋友','afu',50)"); t('有人還不到 10 級，就留一半給他', r('yardTier()'), 5); r("lv('@阿明','lulu',10)"); t('大家都 10 級以上才變多', r('yardTier()'), 10); r("lv('@阿明','lulu',1);lv('@朋友','afu',10)");
  for (const [name, at] of Object.entries(spot)) { r(`pal(${at})`); t(`10 級的朋友在${name}`, r('yardTier()'), name === '荒地' ? 2 : 0); }
  r('pal(300+WX,600+WY,false)'); t('不在線上不算', r('yardTier()'), 0);
  r("pal(300+WX,600+WY);BOATS[0].crew=['@朋友']"); t('在船上的人不算', r('yardTier()'), 0); r('BOATS[0].crew=[]'); t('下船就算', r('yardTier()'), 2);
  r("lv('@朋友','afu',1);lv('@朋友','lulu',15);pal(300+WX,600+WY)"); t('看現在的角色，不看練過的別的角色', r('yardTier()'), 0); }

/* ── 打倒時寫進雲端 ── */
{ const { g, r } = yard(), kill = () => { r('{const o=herd()[0];globalThis.hitI=o.i;strike(o,9999)}'); return g.writes.filter(([p]) => p.startsWith('world/slimes/')).at(-1); };
  let [p, v] = kill(); t('第 0 階和以前一樣，不寫 t', JSON.stringify(Object.keys(v)), '["n","by","w","at"]'); t('本機那份也沒有 t', r("'t' in W.slimes['s'+hitI]"), false); t('時間請伺服器填', JSON.stringify(v.at), '{".sv":"timestamp"}');
  r("lv('@朋友','afu',5);pal(300+WX,600+WY)"); [p, v] = kill(); t('有 5 級的人寫 1', v.t, 1); t('本機那份也有', r("W.slimes['s'+hitI].t"), 1);
  r("lv('@朋友','afu',10)"); [p, v] = kill(); t('有 10 級的人寫 2', v.t, 2); t('本機那份也是 2', r("W.slimes['s'+hitI].t"), 2); t('寫的人是帳號', v.by, '@阿明');
  r("delete P['@朋友']"); [p, v] = kill(); t('人走了就不寫', 't' in v, false); }

/* ── 幾秒重生 ── 表格照 docs/levels.md 再寫一次 */
{ const { g, r } = yard(), WANT = { 1: [14, 12, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7], 2: [12.6, 10.8, 9.1, 9.1, 8.2, 8.2, 8.2, 7.4, 7.4, 7.4, 6.5, 6.5], 5: [9.3, 8.2, 7, 7, 6.4, 6.4, 6.4, 5.9, 5.9, 5.9, 5.3, 5.3], 10: [6.1, 5.6, 5, 5, 4.7, 4.7, 4.7, 4.4, 4.4, 4.4, 4.1, 4.1], 15: [4.6, 4.3, 4, 4, 3.9, 3.9, 3.9, 3.7, 3.7, 3.7, 3.6, 3.6], 20: [3.8, 3.6, 3.5, 3.5, 3.4, 3.4, 3.4, 3.4, 3.4, 3.4, 3.3, 3.3], 30: [3.2, 3.2, 3.1, 3.1, 3.1, 3.1, 3.1, 3.1, 3.1, 3.1, 3.1, 3.1], 50: Array(12).fill(3) };
  r("globalThis.folk=(n,at='300+WX,600+WY',more='')=>{for(const k in P)if(k!==me)delete P[k];const[x,y]=at.split(',').map(q=>eval(q));for(let i=1;i<n;i++)P['@第'+i]={r:'afu',x,y,tx:x,ty:y,dir:0,walk:0,on:true,at:9e15,v:20,...more}}");
  for (const lv in WANT) for (let n = 1; n <= 12; n++) { r(`lv('@阿明','lulu',${lv});folk(${n})`); t(`荒地 ${n} 個人、一個 ${lv} 級其他 1 級`, r('yardRest()'), WANT[lv][n - 1]); }
  t('升的級數越多、人越多，只會更快，而且規則都收', r("(()=>{for(let n=1;n<=12;n++)for(let u=0;u<=n*49;u++){const v=restFor(n,u);if(v!==Math.round(v*10)/10||v<3||v>39||u&&v>restFor(n,u-1)||n>1&&v>restFor(n-1,u))return n+' '+u}return ''})()"), '');
  t('一個人玩，前 12 級每升一級都看得出變快', r("Array.from({length:12},(_,u)=>restFor(1,u)-restFor(1,u+1)).every(d=>d>.2)"));
  t('綠色快一倍，最快 2 秒', r("lv('@阿明','lulu',1);folk(1);yardRest(SORT.green)+' '+yardRest(SORT.blue)") + ' ' + r("lv('@阿明','lulu',50);yardRest(SORT.green)+' '+yardRest(SORT.dark)"), '7 14 2 3');
  { r("lv('@阿明','lulu',10);folk(3);lv('@第1','afu',2);lv('@第2','afu',1)"); const was = r('yardRest()'); r("lv('@第2','afu',2)"); t('等級低的朋友升級也會變快', r('yardRest()') < was); r("lv('@第1','afu',1);lv('@第2','afu',1)"); }
  r("folk(2);lv('@阿明','lulu',1);lv('@第1','afu',10)"); t('朋友升的級也算', r('yardRest()'), 5.6);
  r("lv('@阿明','lulu',1)"); for (const at of ['300,300', '300,52*T', '43*T,60*T']) { r(`folk(8,'${at}')`); t(`在 ${at} 的人不算人數`, r('yardRest()'), 14); }
  r("folk(8,'300+WX,600+WY',{on:false})"); t('離線的人不算人數', r('yardRest()'), 14); r("folk(8);BOATS[0].crew=['@第1','@第2'];BOATS[1].crew=['@第3','@第4','@第5']"); t('船上的 5 個人不算人數', r('yardRest()'), 10); r('BOATS[0].crew=[];BOATS[1].crew=[]');
  const kill = () => { r('stir();{const o=herd().find(o=>!slimeKind(o.i,o.n+1,yardTier()).quick);globalThis.hitI=o.i;strike(o,9999)}'); return g.writes.filter(([p]) => p.startsWith('world/slimes/')).at(-1)[1]; };
  r('folk(1);lv("@阿明","lulu",15)'); let v = kill(); t('一個人、15 級寫 4.6', v.w, 4.6); r('lv("@阿明","lulu",1)'); v = kill(); t('一個人、1 級寫 14', v.w, 14); r('folk(4);lv("@第1","afu",1);lv("@阿明","lulu",10)'); v = kill(); t('四個人、有 10 級的寫 5', v.w, 5); t('本機那份也有', r("W.slimes['s'+hitI].w"), 5);
  r('folk(1);lv("@阿明","lulu",1);stir();{const o=herd().find(o=>slimeKind(o.i,o.n+1,0)===SORT.green);strike(o,9999)}'); t('下一隻是綠色就寫一半', g.writes.filter(([p]) => p.startsWith('world/slimes/')).at(-1)[1].w, 7);
  const back = w => { r(`fell2(undefined,0);for(const i in W.slimes)Object.assign(W.slimes[i],${w});globalThis.took=0;while(!slime(3)&&took<1300){step(1,false);took++}`); return Math.round(r('took') / 30); };
  for (const [w, sec] of [['{}', 40], ['{w:2}', 2], ['{w:6}', 6], ['{w:12}', 12], ['{w:39}', 39], ['{w:1.9}', 40], ['{w:40}', 40], ['{w:12.6}', 13], ['{w:NaN}', 40], ["{w:'12'}", 40], ['{w:null}', 40], ['{w:-5}', 40]]) t(`${w} 是 ${sec} 秒重生`, back(w), sec);
  r("fell2(2,12000+LINGER-2000);for(const i in W.slimes)W.slimes[i].w=12"); t('w 是 12 時，5 分鐘從重生開始算：還沒到', /horn|lava/.test(r('kinds()'))); r('step(90,false)'); t('到了就變回來', /horn|lava/.test(r('kinds()')), false); }

/* ── 是哪一種 ── */
{ const { r } = yard(), SORTS = JSON.parse(r('JSON.stringify(SORT)'));
  /* 改版前的算法抄在這裡：沒有 t 的時候一隻都不能變 */
  const old = "((i,n)=>{const v=chance(i*31+5,n);return v<.03?'gold':v<.38?'blue':'green'})";
  t('第 0 階和以前完全一樣', r(`(()=>{for(let i=0;i<12;i++)for(let n=0;n<500;n++)if(nameOfSort(slimeKind(i,n,0))!==${old}(i,n))return i+'_'+n;return'ok'})()`), 'ok');
  r('fell2()'); t('沒有 t 的舊資料', r('kinds()'), r(`HOMES.map((_,i)=>${old}(i,1)).join()`)); const plain = r('kinds()');
  for (const bad of ['0', '11', '16', '21', '-1', "'1'", 'null', '{}', '1.5']) { r(`fell2(${bad})`); t(`t 是 ${bad} 就當成第 0 階`, r('kinds()'), plain); }
  const count = tier => JSON.parse(r(`(()=>{const c={};let most=0;for(let n=1;n<=2000;n++){let s=0;for(let i=0;i<12;i++){const q=slimeKind(i,n,${tier}),k=nameOfSort(q);c[k]=(c[k]||0)+1/24000;if(q.lv){s++;if(i%2)c.odd=1}else if(k!==${old}(i,n))c.other=1}most=Math.max(most,s)}return JSON.stringify({...c,most})})()`));
  const one = count(1), two = count(2);
  t('第 1 階：長角四分之一', Math.abs(one.horn - 1 / 4) < .01); t('第 1 階沒有岩漿', one.lava || 0, 0);
  t('第 2 階：長角、魔物兔、岩漿各約一成半', [two.horn - .15, two.hare - .15, two.lava - .125].every(d => Math.abs(d) < .01)); t('第 1 階沒有魔物兔和小惡魔', (one.hare || 0) + (one.imp || 0), 0);
  t('沒有寫上去就不會有小惡魔', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].some(q => count(q).imp), false);
  for (const [name, c] of [['第 1 階', one], ['第 2 階', two]]) { t(name + '同時最多 6 隻強的，至少一半是原本的', c.most, 6); t(name + '單數號不會變強', c.odd || 0, 0); t(name + '沒變強的和原本同一種', c.other || 0, 0); }
  /* 第 3–5 階：留一半給新手；第 6–10 階：每個人都 10 級以上，留 3 隻 */
  for (const [tier, top] of [[3, 'ice'], [4, 'bolt'], [5, 'dark']]) { const a = count(tier), b = count(tier + 5); t(`第 ${tier} 階同時最多 6 隻強的，單數號不變`, a.most + '_' + (a.odd || 0) + '_' + (a.other || 0), '6_0_0'); t(`第 ${tier} 階最強的是 ${top}`, Object.keys(SORTS).filter(k => a[k]).at(-1), top); t(`第 ${tier + 5} 階最多 9 隻，沒變強的和原本同一種`, b.most + '_' + (b.other || 0), '9_0'); t(`第 ${tier + 5} 階 ${top} 比較多`, b[top] > a[top] * 1.3); }
  t('大家都 10 級以上，1、5、9 號還是原本的', r('[6,7,8,9,10].every(q=>{for(let n=1;n<=500;n++)for(const i of[1,5,9])if(slimeKind(i,n,q).lv)return false;return true})'));
  t('t 超過 10 就是小惡魔，哪一號都可以', r('[12,13,14,15,17,18,19,20].every(q=>HOMES.every((_,i)=>slimeKind(i,3,q)===IMPS[(q-10)%5===0?3:(q-10)%5-2]))'));
  t('小惡魔跟著階數變強，血量傳得出去', r("IMPS.length===4&&IMPS.every((q,i)=>q.boss&&q.n==='小惡魔'&&q.img===SORT.imp.img&&q.hp<=1295&&(!i||['hp','bite','pay','xp'].every(f=>q[f]>IMPS[i-1][f])))")); t('第 17 階和第 12 階是同一種小惡魔', r('slimeKind(6,1,17)===slimeKind(6,1,12)'));
  t('小惡魔的血、獎勵都比同時出現的史萊姆多', r("['lava','ice','bolt','dark'].every((k,i)=>IMPS[i].hp>SORT[k].hp&&IMPS[i].pay>SORT[k].pay*3&&IMPS[i].xp>SORT[k].xp*3)")); t('魔物兔撲得比較遠', r('SORT.hare.far>40&&SORT.hare.lv===10&&SORT.imp.lv===10'));
  t('一種比一種強', r("['horn','lava','ice','bolt','dark'].every((k,i,a)=>!i||['lv','hp','bite','pay','xp'].every(q=>SORT[k][q]>SORT[a[i-1]][q])&&SORT[k].img.width>=SORT[a[i-1]].img.width&&SORT[k].img.height>SORT[a[i-1]].img.height)")); t('綠色最弱，重生最快', r("Object.keys(SORT).every(k=>k==='green'||SORT[k].hp>SORT.green.hp*2&&SORT[k].bite>SORT.green.bite*2&&!SORT[k].quick)"));
  t('越強的血越多、咬越痛、經驗越多', r('SORT.blue.hp<SORT.horn.hp&&SORT.horn.hp<SORT.lava.hp&&SORT.blue.bite<SORT.horn.bite&&SORT.horn.bite<SORT.lava.bite&&SORT.blue.xp<SORT.horn.xp&&SORT.horn.xp<SORT.lava.xp'));
  t('圖也比較大', r('SORT.gold.img.width<SORT.horn.img.width&&SORT.horn.img.width<SORT.lava.img.width&&SORT.gold.img.height<SORT.horn.img.height&&SORT.horn.img.height<SORT.lava.img.height'));
  /* 高等級的人剛走進荒地：現有的不變 */
  r("fell2()"); const was = r('kinds()'); r("lv('@朋友','afu',15);pal(300+WX,600+WY);step(60,false)"); t('走進荒地時現有的史萊姆不變', r('kinds()'), was); }

/* ── 等級不夠的人 ── n 要挑一個第 2 階時真的有這一種的 */
const TIER = { horn: 2, lava: 2, hare: 2, imp: 12, ice: 3, bolt: 4, dark: 5 }, FIND = kind => `(()=>{for(let n=1;;n++)for(let i=0;i<12;i+=2)if(nameOfSort(slimeKind(i,n,${TIER[kind]}))==='${kind}')return[i,n]})()`;
/* 只留一隻，人站在牠旁邊 30 點，看 sec 秒內牠有沒有咬到人。hit 是先打牠一下 */
const meet = (kind, lv, hit, sec = 9) => { const { r } = yard({ lv }); r(`{const[i,n]=${FIND(kind)};globalThis.I=i;fell2(${TIER[kind]},REST+1000,n)}for(let i=0;i<12;i++)if(i!==I)W.slimes['s'+i].at=stime();
    globalThis.nips=[];hurt=o=>{safe=clock+.8;nips.push(o.sort.bite)};{const o=slime(I);S.x=o.x+30;S.y=o.y;safe=0;${hit ? 'strike(o,1)' : ''}}
    for(let i=0;i<${sec}*30;i++){stir();step(1,false)}`);
  return { r, bites: JSON.parse(r('JSON.stringify(nips)')), kind: r('nameOfSort(slime(I).sort)') }; };
for (const [kind, need] of [['horn', 5], ['lava', 10], ['hare', 10], ['imp', 10], ['ice', 20], ['bolt', 30], ['dark', 40]]) { const full = +yard().r(`SORT.${kind}.bite`);
  let q = meet(kind, need - 1, false); t(`${kind} 真的是牠`, q.kind, kind); t(`${need - 1} 級、沒打過：${kind} 不會咬`, q.bites.length, 0);
  q.r('{const o=slime(I);S.x=o.x;S.y=o.y;safe=0}for(let i=0;i<300;i++){stir();const o=slime(I);S.x=o.x;S.y=o.y;step(1,false)}'); t(`${need - 1} 級整個人貼在 ${kind} 身上也不會被咬`, q.r('nips.length'), 0);
  q = meet(kind, need - 1, true); t(`${need - 1} 級、打過：${kind} 會撲過來`, q.bites.length > 0); t(`${need - 1} 級被 ${kind} 咬只有一半痛`, q.bites.every(b => b === full / 2)); t('血量表沒有被改到', q.r(`SORT.${kind}.bite`), full);
  q = meet(kind, need, false); t(`${need} 級、沒打過：${kind} 會撲過來`, q.bites.length > 0); t(`${need} 級照原本的痛`, q.bites.every(b => b === full)); }
/* 強的撲一次、喘一次：單數跳在原地不咬人，頭上也不會有驚嘆號；綠、藍、金每一跳都會撲 */
{ const { r } = yard({ lv: 15 }), run = (i, n) => r(`fell2(2,REST+1000,${n});for(let j=0;j<12;j++)if(j!==${i})W.slimes['s'+j].at=stime();globalThis.hopA=0;globalThis.hopB=0;globalThis.still=0;globalThis.moved=0;hurt=()=>{const h=slime(${i}).p.h;h%2?hopA++:hopB++};
    {const o=slime(${i});S.x=o.x+30;S.y=o.y}for(let j=0;j<900;j++){stir();step(1,false);const o=slime(${i}),h=o.p.h;safe=0;if(j<90)continue;const same=o.p.a[0]===o.p.b[0]&&o.p.a[1]===o.p.b[1];if(h%2)same?still++:moved++;S.x=clamp(o.x+(h%2?0:j%200<100?20:-20),4*T+WX,38*T+WX);S.y=clamp(o.y,32*T+WY,42*T+WY)}JSON.stringify([hopA,hopB>0,still>0,moved])`);
  for (const kind of ['horn', 'lava']) { const [i, m] = JSON.parse(r(`JSON.stringify(${FIND(kind)})`)); t(`${kind} 只在雙數跳咬人，單數跳留在原地`, run(i, m), '[0,true,true,0]'); }
  t('越強的喘得越少：長角、岩漿、冰晶每 2 跳喘一次，魔物兔、小惡魔、雷電 3 跳，暗影 4 跳，其他的不喘', r("Object.keys(SORT).map(k=>[1,2,3,4,5,6,7,8,9,10,11,12].filter(h=>puff(SORT[k],h)).length).join()"), '0,0,0,6,6,4,4,6,4,3');
  const [bites] = JSON.parse(run(1, 1)); t('原本的每一跳都會撲', bites > 0); }
for (const kind of ['green', 'blue']) t(`1 級：${kind} 和以前一樣會撲過來`, (() => { const { r } = yard(); r(`{let n=1;while(nameOfSort(slimeKind(1,n,0))!=='${kind}')n++;fell2(undefined,REST+1000,n)}for(let i=0;i<12;i++)if(i!==1)W.slimes['s'+i].at=stime();globalThis.nips=0;hurt=o=>{safe=clock+.8;nips+=o.sort.bite===SORT.${kind}.bite};{const o=slime(1);S.x=o.x+30;S.y=o.y;safe=0}for(let i=0;i<270;i++){stir();step(1,false)}`); return r('nips>0'); })());
/* 傳進去的史萊姆資料被改過（咬一半的那一份），還是原本那一種 */
{ const { r } = yard(); r(`{const[i,n]=${FIND('horn')};globalThis.I=i;fell2(2,REST+1000,n)}{const o=slime(I);strike(o,1);const q=slime(I);strike({...q,sort:{...q.sort,bite:1}},1)}`); t('打中之後種類沒有換掉', r('slime(I).sort===SORT.horn&&wounds[I].sort===SORT.horn')); }

/* ── 5 分鐘後變回來 ── */
{ const { r } = yard(); const set = `{const[i,n]=${FIND('lava')};globalThis.I=i;fell2(2,REST+LINGER-3000,n)}`, plain = r(`${set}nameOfSort(slimeKind(I,W.slimes['s'+I].n,0))`);
  t('重生後 5 分鐘', r('LINGER'), 300000);
  t('還沒 5 分鐘是岩漿', r('nameOfSort(slime(I).sort)'), 'lava'); r('step(60,false)'); t('差 1 秒還是', r('nameOfSort(slime(I).sort)'), 'lava'); r('step(60,false)'); t('過了就變回原本的', r('nameOfSort(slime(I).sort)'), plain);
  /* 剛好在打的時候 */
  r(`${set}{stir();const o=slime(I);strike(o,100)}`); r('step(150,false)'); t('正在打的不會中途換', r('nameOfSort(slime(I).sort)'), 'lava'); t('血量接著算', r('slime(I).w.hp'), r('SORT.lava.hp') - 100);
  r('for(let i=0;i<5;i++){stir();strike(slime(I),1);step(150,false)}'); t('一直打就一直是牠', r('nameOfSort(slime(I).sort)'), 'lava');
  r('globalThis.m0=money;globalThis.x0=xpOf(me);stir();strike(slime(I),999)'); t('打倒拿到岩漿的經驗', r('xpOf(me)-x0'), r('SORT.lava.xp')); t('錢也是', r('money-m0'), r('Math.round(SORT.lava.pay*smart())'));
  r(`${set}stir();strike(slime(I),100);step(30*14,false)`); t('打一打跑掉，過一陣子也會變回來', r('nameOfSort(slime(I).sort)'), plain); t('變回來是滿血，不會一出現就倒', r('slime(I).w'), null);
  r('stir();strike(slime(I),1)'); t('變回來之後可以正常打', r('slime(I).w.hp===slime(I).sort.hp-1')); r('step(30,false);stir();strike(slime(I),999)'); t('也打得倒', r('slime(I)'), null); }

/* ── 旁邊的人分到經驗 ── 別人打倒第 I 隻（kind 那一種），自己離牠 far 格。before 是收到消息前做的事 */
{ const near = (kind, far, before = '', lv = 1) => { const { g, r } = yard({ lv }); r(`globalThis.fall=()=>patch('slimes/s'+I,{n:W.slimes['s'+I].n+1,by:'@朋友',at:stime(),t:1});{let i=1,n=1;if('${kind}'==='horn'||'${kind}'==='lava')[i,n]=${FIND(kind)};else while(nameOfSort(slimeKind(1,n,0))!=='${kind}')n++;globalThis.I=i;fell2(${kind === 'horn' || kind === 'lava' ? 2 : undefined},REST+1000,n)}
      step(1,false);stir();globalThis.go=f=>{const[x,y]=spotOf(I),a=x>336+WX?-1:1;S.x=x+a*f*T;S.y=y};slime(I);fx.length=0;globalThis.kills=0;tourKill=()=>{kills++};globalThis.m0=money;globalThis.x0=xpOf(me);safe=clock+99;go(${far});${before};fall()`); return { g, r, xp: r('xpOf(me)-x0'), text: r("fx.filter(f=>f.text).map(f=>f.text).join()"), money: r('money-m0'), kills: r('kills') }; };
  for (const [kind, xp] of [['green', 1], ['blue', 2], ['gold', 8], ['horn', 4], ['lava', 7]]) t(`${kind} 分到一半（進位）`, near(kind, 3).xp, xp);
  let q = near('blue', 5.99); t('6 格以內有', q.xp, 2); t('飄字分得出來', q.text, '一起打 EXP +2'); t('字在自己腳下', q.r("fx.some(f=>f.text==='一起打 EXP +2'&&f.x===S.x&&f.y>S.y+10&&f.y<S.y+40)")); t('不分錢', q.money, 0); t('不算新手目標', q.kills, 0);
  q.r(`patch('slimes/s'+I,{...W.slimes['s'+I]})`); t('同一筆再收到一次不會多算', q.r('xpOf(me)-x0'), 2); q.r('step(30,false);fall()'); t('已經倒下、還沒重生的不算', q.r('xpOf(me)-x0'), 2);
  t('剛好超過 6 格沒有', near('blue', 6.01).xp, 0);
  q = near('blue', 3, 'strike(slime(I),1)'); t('打過的拿全部，不是一半也不是一倍半', q.xp, 4); t('打過的有錢', q.money > 0); t('打過的飄字和以前一樣', /一起打/.test(q.text), false); q.r(`patch('slimes/s'+I,{...W.slimes['s'+I]})`); t('打過的再收到一次也不會多算', q.r('xpOf(me)-x0'), 4);
  q = near('blue', 3, 'strike(slime(I),999);globalThis.fall=()=>patch("slimes/s"+I,{...W.slimes["s"+I],at:stime()})'); t('自己打倒的，雲端傳回來不會再分一次', q.xp, 4);
  t('發呆沒有', near('blue', 3, 'stirredAt=clock-DOZE').xp, 0); t('倒下沒有', near('blue', 3, 'S.z=true').xp, 0); t('在船上沒有', near('blue', 3, 'S.b={n:0,t:1}').xp, 0);
  t('在荒地入口沒有', near('blue', 3, 'S.y=YARD*T+WY-8;path[I].stuck=[S.x,S.y+20];path[I].till=clock+9').xp, 0); t('同樣的距離，在荒地裡就有', near('blue', 3, 'S.y=YARD*T+WY+8;path[I].stuck=[S.x,S.y+20];path[I].till=clock+9').xp, 2);
  t('滿級不再累積', near('blue', 3, '', 50).xp, 0); t('差 1 就滿級，只加 1', near('blue', 3, "W.farms[me].b={farmlv:5};W.levels['@阿明_lulu'].x=24499;globalThis.x0=24499").xp, 1);
  t('一次收到整包資料（登入、重新連線）不算', near('blue', 3, "patch('/',JSON.parse(JSON.stringify({...W,slimes:{...W.slimes,['s'+I]:{n:W.slimes['s'+I].n+1,by:'@朋友',at:stime()}}})));fall=()=>{}").xp, 0);
  t('看的是被打倒的那一種，不是重生後的', (() => { const { r } = near('lava', 3); return r('path[I].sort===SORT.lava'); })()); }

/* ── 看得到別人打了多少 ── people 的 h 跟著位置一起傳，規則只收一定的格式 */
{ const { r } = yard(); const H = /^([0-9ab][0-9a-z][0-9a-z][0-9a-z])+$/;
  r("stir();globalThis.q0=herd()[0];strike(q0,3)"); t('荒地只有自己就不傳', r('hitNote()'), ''); t('位置裡也沒有', r('hitNote()===""&&!self().h')); r('pal(300+WX,600+WY);strike(slime(q0.i),4)'); const h = r('hitNote()'); t('有別人就傳總共打了多少', h.slice(0, 1) + parseInt(h.slice(2), 36), r('q0.i.toString(36)') + '7'); t('格式規則收得下', H.test(h));
  r("for(const o of herd())strike(o,1);globalThis.longest=hitNote()"); t('最多 6 隻', r('longest.length'), 24); r('step(90)'); t('停手就不傳', r('hitNote()'), '');
  /* 收到朋友打的 */
  const hpOf = () => r('(slime(3).w||{hp:slime(3).sort.hp}).hp'), hp3 = hpOf(), got = (sum, i = 3) => r(`fx.length=0;{const o=slime(${i});hitSeen(P['@朋友'],b36(${i},1)+b36(o.n%36,1)+b36(${sum},2))}fx.filter(f=>f.text).map(f=>f.text).join()`);
  t('第一次看到的不跳出來', got(5), ''); t('之後只跳多出來的', got(12), '7'); t('同一筆再收到不會重複', got(12), ''); t('血條也照著變短', r('hitLive(3,slime(3).n).sum'), 12); t('不會真的扣血，打倒的規則沒變', hpOf() === hp3);
  for (const junk of ['5', 'null', "'zz'", "'c1zz'", '{}']) t('亂寫的 h ' + junk, r(`fx.length=0;hitSeen(P['@朋友'],${junk});fx.length`), 0); }

/* ── 好幾支手機一起玩 ── 除了位置，打倒史萊姆和等級也經過假雲端，太早重複打倒會被拒絕（和 rules.json 一樣） */
class Yard extends Net {
  constructor(...a) { super(...a); this.box = { slimes: {}, levels: {} }; this.mail = []; this.lost = 0; for (const k in this.phones) this.hello(k); }
  hello(k) { this.on(k, `globalThis.nameOfSort=s=>Object.keys(SORT).find(k=>SORT[k]===s||s.boss&&SORT[k].boss);globalThis.kinds=()=>HOMES.map((_,i)=>{const o=slime(i);return o?nameOfSort(o.sort):'-'}).join();S.x=336+WX;S.y=560+WY;S.b=null`); }
  async tick(sec) { for (let i = 0; i < sec * 30; i++) { const read = Object.fromEntries(Object.entries(this.phones).map(([k, g]) => [k, g.seen ?? 0])); await super.tick(1 / 30);
    for (const k in this.phones) { const g = this.phones[k]; for (let j = read[k]; j < g.writes.length; j++) { const [p, v] = g.writes[j], [, box, id] = p.split('/'); if (!this.box[box]) continue; const at = Math.round(this.base + this.now);
      if (box === 'slimes') { const o = this.box.slimes[id]; if (v.n !== (o ? o.n : 0) + 1 || o && at <= o.at + (o.w || 40) * 1000 - 5000) { this.lost++; continue; } this.box.slimes[id] = { ...v, at }; } else this.box.levels[id] = v;
      this.mail.push({ due: this.now + this.lag, path: box + '/' + id, v: this.box[box][id] }); } g.seen = g.writes.length; }
    while (this.mail.length && this.mail[0].due <= this.now) { const { path, v } = this.mail.shift(); for (const j in this.phones) if (j !== this.cutAll) this.on(j, `patch('${path}',${JSON.stringify(v)})`); } } }
  late(k) { const g = this.add(k); this.hello(k); this.on(k, `patch('slimes',${JSON.stringify(this.box.slimes)});patch('levels',${JSON.stringify(this.box.levels)})`); return g; }
}
(async () => {
  { const y = new Yard(['lulu', 'afu']); await y.tick(2); const i = +y.on('afu', "stir();{const o=herd().find(o=>o.sort===SORT.blue)||herd()[0];o.i}"); y.on('lulu', "globalThis.saw=[];{const was=hitSeen;hitSeen=(p,h)=>{const n=fx.length;was(p,h);for(const f of fx.slice(n))saw.push(+f.text)}}");
    for (const n of [3, 4, 5]) { y.on('afu', `stir();strike(slime(${i}),${n})`); await y.tick(.7); } await y.tick(1); t('兩支手機：阿甫打的，LuLu 看得到，加起來剛好', y.on('lulu', 'saw.reduce((a,b)=>a+b,0)+saw.length*0'), 12 - 0 * 1); }
  const w = new Yard(['lulu', 'afu'], { skew: { afu: 4000 } }); /* 阿甫的手機時鐘快 4 秒 */
  /* 差一點就 5 級：下一隻就會升級 */
  for (const k of ['lulu', 'afu']) w.on(k, `W.levels['${WHO.lulu}_lulu']={x:xpFor(4)-1,a:0,b:0,c:0}`);
  await w.tick(4); t('一開始兩邊一樣', w.on('lulu', 'kinds()'), w.on('afu', 'kinds()')); t('LuLu 現在 4 級', w.on('lulu', 'levelOf(me)'), 4);
  const kill = async (k, i) => { w.on(k, `stir();{const o=slime(${i});if(o){strike(o,9999)}}`); await w.tick(.5); };
  await kill('lulu', 0); t('打倒那一下升到 5 級', w.on('lulu', 'levelOf(me)'), 5); w.same('升級那一刻的階級兩邊一樣', "String(W.slimes.s0.t)"); await w.tick(6); /* 等級最多晚幾秒才存到雲端 */
  for (let i = 1; i < 12; i++) await kill(i % 3 ? 'lulu' : 'afu', i);
  await w.tick(3); t('5 級之後打倒的都是第 1 階，不管是誰打的', w.on('afu', "HOMES.map((_,i)=>W.slimes['s'+i].t).slice(1).every(t=>t===1)"));
  /* 兩個人同時打倒同一隻：只算先到的那一筆，兩邊最後要一樣 */
  await w.tick(41); w.same('重生之後種類一樣', 'kinds()'); t('全部都重生了', w.on('lulu', "kinds().includes('-')"), false);
  w.on('lulu', "W.levels[levelKey(me,'lulu')]={x:xpFor(9),a:0,b:0,c:0}"); /* 只有 LuLu 自己知道升到 10 級，阿甫還沒收到 */
  w.on('lulu', 'stir();strike(slime(2),9999)'); w.on('afu', 'stir();strike(slime(2),9999)'); t('兩邊各自先算，結果不同', w.on('lulu', 'W.slimes.s2.t') + '_' + w.on('afu', 'W.slimes.s2.t'), '2_1');
  await w.tick(1); t('只收下一筆', w.lost, 1); w.same('同時打倒，最後以雲端的為準', 'W.slimes.s2.t');
  w.box.levels[WHO.lulu + '_lulu'] = { x: 900, a: 0, b: 0, c: 0 }; w.on('afu', `patch('levels/${WHO.lulu}_lulu',{x:900,a:0,b:0,c:0})`);
  let strong = 0; const seen = new Set();
  for (let round = 0; round < 6; round++) { for (let i = 0; i < 12; i++) await kill((i + round) % 2 ? 'lulu' : 'afu', i); await w.tick(41); const s = w.same(`第 ${round + 1} 輪兩邊看到的一樣`, 'kinds()'); for (const q of s.split(',')) { seen.add(q); if (q === 'horn' || q === 'lava') strong++; } }
  t('真的出現過長角和岩漿', seen.has('horn') && seen.has('lava')); t('強的不超過一半', strong <= 36);
  /* 重生的時間：兩支手機差不到 0.2 秒（傳送要 0.12 秒），重生後馬上打倒，雲端也收得下 */
  { const lost = w.lost; await kill('lulu', 4); const sec = w.on('lulu', 'W.slimes.s4.w'), seen = {}; t('兩個人在荒地、共升了 13 級的是 4.5 秒（綠色一半）', w.on('lulu', 'yardUps()') + ' ' + sec, '13 ' + w.on('lulu', 'slimeKind(4,W.slimes.s4.n,W.slimes.s4.t||0).quick?2.3:4.5')); w.same('重生秒數兩邊一樣', 'W.slimes.s4.w');
    for (let i = 0; i < 35 * 30; i++) { await w.tick(1 / 30); for (const k of ['lulu', 'afu']) if (!seen[k] && w.on(k, '!!slime(4)')) seen[k] = i / 30 + .5; }
    t(`兩邊同時重生（${seen.lulu.toFixed(2)}、${seen.afu.toFixed(2)} 秒）`, Math.abs(seen.lulu - seen.afu) <= .2 && Math.abs(seen.lulu - sec - .2) < .3); await kill('afu', 4); t('重生後可以再打倒，雲端收得下', w.lost + '_' + w.on('lulu', 'W.slimes.s4.by'), lost + '_' + WHO.afu); await w.tick(41); }
  /* 晚一點才進來的人（1 級） */
  w.late('mama'); await w.tick(2); t('晚來的人看到的也一樣', w.on('mama', 'kinds()'), w.on('lulu', 'kinds()'));
  /* 走掉之後放著不管 5 分鐘，三支手機同時變回來 */
  for (const k of ['lulu', 'afu', 'mama']) w.on(k, 'S.x=300;S.y=300'); await w.tick(150); w.same('過了三分鐘還一樣', 'kinds()'); await w.tick(170); const end = w.same('過了 5 分鐘還是一樣', 'kinds()'); t('強的都不見了', /horn|lava/.test(end), false);
  t('沒有多傳：每次打倒只有一筆', Object.values(w.phones).reduce((n, g) => n + g.writes.filter(([p]) => p.startsWith('world/slimes/')).length, 0), Object.values(w.box.slimes).reduce((n, o) => n + o.n, 0) + w.lost);
  /* 四個人：一個打倒，一個打過，一個在旁邊，一個在遠遠的地方。旁邊那個中途斷線再接回來 */
  { const y = new Yard(['lulu', 'afu', 'alu', 'mama']); await y.tick(2); const xp = k => y.on(k, 'xpOf(me)'), all = () => ['lulu', 'afu', 'alu', 'mama'].map(xp).join();
    const i = +y.on('lulu', "HOMES.findIndex((_,i)=>nameOfSort(slime(i).sort)==='blue')"), stand = (k, dx) => y.on(k, `stir();safe=clock+99;{const q=slime(${i});S.x=clamp(q.x+(q.x>336+WX?-1:1)*${dx},2*T+WX,40*T+WX);S.y=q.y}`), set = () => { stand('lulu', 20); stand('afu', 20); stand('alu', 50); stand('mama', 200); };
    set(); y.on('afu', `strike(slime(${i}),1)`); y.on('lulu', `strike(slime(${i}),999)`); await y.tick(1); t('打倒的、打過的拿 4，旁邊的拿 2，遠的沒有', all(), '4,4,2,0'); await y.tick(8); t('等級存檔之後還是一樣', all(), '4,4,2,0'); y.same('大家看到的等級一樣', `Object.values(WHO).map(k=>obj(W.levels[Object.keys(W.levels).find(q=>q.startsWith(k+'_'))]).x|0).join()`);
    await y.tick(40); set(); const was = xp('alu'); y.cutAll = 'alu'; y.on('lulu', `strike(slime(${i}),999)`); await y.tick(1); t('斷線時沒收到', xp('alu'), was); y.cutAll = ''; y.on('alu', `patch('/',JSON.parse(JSON.stringify({...W,slimes:${JSON.stringify(y.box.slimes)}})))`); await y.tick(1); t('接回來的整包資料不補發', xp('alu'), was);
    await y.tick(42); set(); y.on('lulu', `strike(slime(${i}),999)`); await y.tick(1); t('接回來之後照樣分得到', xp('alu') > was); }
  console.log(`更強的史萊姆 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
})();

/* 小惡魔什麼時候出現：每輪換位置、每輪最多一次、人越多越容易，每支手機看到的一樣 */
{ const { g, r } = yard({ lv: 12 }); r("globalThis.crowdOf=n=>{for(let i=0;i<20;i++)delete P['@客'+i];for(let i=1;i<n;i++)P['@客'+i]={...P[me],r:'afu',on:true,at:srv()+9e9};for(let i=1;i<n;i++)W.levels[levelKey('@客'+i,'afu')]={x:xpFor(11),a:0,b:0,c:0}};globalThis.setNow=ms=>pass(ms-stime());globalThis.K0=Math.ceil(stime()/IMP.every)+1;");
  /* 直接算很多輪：每一輪把 12 個位置都打倒幾次，記下誰變成小惡魔 */
  r("globalThis.rounds=(n,many=400)=>{crowdOf(n);W.slimes={};const all=[];let most=0;K0=Math.ceil(stime()/IMP.every)+1;for(let k=K0;k<K0+many;k++)for(const sec of[5,20,50,70,95,130,170]){const NOWS=k*IMP.every+sec*1000;setNow(NOWS);for(let i=0;i<12;i++){const b=impNext(i,2);W.slimes['s'+i]={n:1,by:me,at:NOWS,t:b?12:2,w:5};if(b)all.push({k,i,at:NOWS})}most=Math.max(most,HOMES.filter((_,i)=>impAt(i)).length)}return{all,most}}");
  const rate = n => JSON.parse(r(`(()=>{const q=rounds(${n});return JSON.stringify({rate:q.all.length/400,most:q.most,twice:q.all.some((o,i,a)=>i&&a[i-1].k===o.k),same:q.all.some((o,i,a)=>a.slice(0,i).some(p=>p.i===o.i&&o.at-p.at<30*6e4)),gap:Math.min(...q.all.map((o,i,a)=>i?o.at-a[i-1].at:9e9)),homes:new Set(q.all.map(o=>o.i)).size})})()`));
  let last = 0; for (const [people, want] of [[1, .3], [2, .5], [3, .7], [5, .9], [8, 1]]) { const q = rate(people); t(`${people} 個人：大約 ${want * 100}% 的輪會出現（${q.rate}）`, Math.abs(q.rate - want) < .07); t(`${people} 個人：比人少的時候多`, q.rate > last); last = q.rate; t(`${people} 個人：同時最多一隻，一輪不會出現兩次`, q.most + ',' + q.twice, '1,false'); t(`${people} 個人：半小時內不會在同一個地方`, q.same, false); t(`${people} 個人：至少隔 80 秒`, q.gap >= 8e4); t(`${people} 個人：12 個地方都會出現`, q.homes, 12); }
  r('crowdOf(8);W.slimes={}'); t('大家都不到 10 級就沒有', r('(()=>{K0=Math.ceil(stime()/IMP.every)+1;for(let k=K0;k<K0+50;k++){setNow(k*IMP.every+5);for(let i=0;i<12;i++)if(impNext(i,1)||impNext(i,6)||impNext(i,0))return true}return false})()'), false); r("globalThis.K=Math.ceil(stime()/IMP.every)+1;setNow(K*IMP.every+5);globalThis.J=(impHome(K)+1)%12;W.slimes['s'+J]={n:1,at:stime()-9e3,t:12,w:5}"); t('場上已經有一隻就不再出現', r('impNext(impHome(K),2)'), false); r("W.slimes['s'+J].at=0"); t('走了以後可以', r('impNext(impHome(K),2)'));
  /* 真的打倒一次，寫進雲端 */
  r("crowdOf(8);fell2(2,2*IMP.every);while(stime()%IMP.every>1000)pass(1000);step(1,false);stir();for(const i in W.slimes)W.slimes[i].at=stime()-IMP.every;{const o=slime(impHome(Math.floor(stime()/IMP.every)));globalThis.H=o.i;strike(o,9999)}"); const v = g.writes.filter(([p]) => p.startsWith('world/slimes/')).at(-1)[1]; t('打倒的人把 t 加 10 寫上去', v.t, 17); r("pass(W.slimes['s'+H].w*1000+50)"); t('重生出來就是小惡魔', r('slime(H).sort===IMPS[0]')); r('toastT=0;told=true;S.x=slime(H).x-200;S.y=slime(H).y;impCall()'); t('提示說在哪個方向', r("$('toast').textContent"), '小惡魔出現在你的右方！打倒牠有很多錢和經驗'); r("strike(slime(H),9999)"); t('打倒後，這一輪不會再出現', r("W.slimes['s'+H].t"), 7); }

/* 小惡魔：出現時說一次，等級不到的人看不到；倒下的字不寫「小惡魔史萊姆」 */
{ const call = lv => { const { r } = yard({ lv }); r("fell2(2,REST+1000,3);W.slimes.s6.t=12;$('toast').textContent='';toastT=0;told=true;step(1,false)"); return [r('slime(6).sort.boss'), r("$('toast').textContent").includes('小惡魔'), r]; };
  const [boss, said, r] = call(12); t('12 級：小惡魔出現會說', boss + ' ' + said, 'true true'); r("toastT=0;$('toast').textContent='';step(20,false)"); t('同一隻只說一次', r("$('toast').textContent").includes('小惡魔'), false);
  t('5 級：不說，牠也不會理人', call(5)[1], false); r("hp=1;safe=0;Math.random=()=>.999;hurt({x:S.x+5,y:S.y,sort:IMPS[1]})"); t('倒下的字', r("$('dead').firstElementChild.textContent"), '你被小惡魔打死了'); r("fell={by:SORT.hare.n,lost:0};showDead()"); t('魔物兔也是', r("$('dead').firstElementChild.textContent"), '你被魔物兔打死了'); r("fell={by:SORT.lava.n,lost:0};showDead()"); t('史萊姆照舊', r("$('dead').firstElementChild.textContent"), '你被岩漿史萊姆打死了'); }
