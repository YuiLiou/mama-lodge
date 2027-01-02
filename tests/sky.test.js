/* 日夜和天氣：每支手機算出來一樣、分布對不對、顏色有沒有突然跳、跨年那段、屋裡不下雨雪、沒有多傳資料。
     node tests/sky.test.js */
'use strict';
const fs = require('fs'), path = require('path'), load = require('./game');
let ok = 0, bad = 0; const t = (n, a, b = true) => { if (a === b) ok++; else { bad++; console.log('✗', n, a, '!=', b); } };
const { net } = require('./net'), Net = net(t);
const MIN = 6e4, PARTY = [Date.UTC(2026, 11, 31, 14), Date.UTC(2026, 11, 31, 18)];
const g = load(), r = c => g.run(c); r("join('afu')"); const J = c => JSON.parse(r(`JSON.stringify(${c})`));

/* ── 大家看到的一樣 ── 時鐘不準、晚進來、先算過別的時間，結果都要一樣 */
async function together() {
  const NOW = "JSON.stringify([skyNow().phase,skyNow().weather,...['dark','snow','rain','clear','lamp','wet'].map(k=>+skyNow()[k].toFixed(1))])";
  const w = new Net(['mama', 'afu', 'lulu'], { skew: { afu: 11000, lulu: -47000 } });
  /* 時鐘差多少，遊戲由伺服器量出來放在 skew；這裡照樣填給每一支 */
  const fit = () => { for (const k in w.phones) w.on(k, `skyFix();skew=${w.base}+${Math.round(w.now)}-Date.now()`); };
  await w.tick(1); fit(); t('三支手機的時鐘真的不一樣', new Set(w.see('Math.round(Date.now()/1000)')).size, 3);
  for (let i = 0; i < 40; i++) { fit(); w.same('第 ' + i + ' 次看天空', NOW); for (const k in w.phones) w.on(k, `pass(${MIN * 7.3})`); w.now += MIN * 7.3; }
  w.add('gage'); await w.tick(1); fit(); w.same('晚進來的人也一樣', NOW);
  const far = Date.UTC(2027, 3, 1), a = load({ seed: 5 }), b = load({ seed: 9 }), ask = 'JSON.stringify(skyAt(' + far + '))';
  b.run('for(let i=0;i<3000;i++)skyKind(i*37)'); t('先算過別的時間也不影響', a.run(ask), b.run(ask)); t('算同一個時間兩次一樣', a.run(ask), a.run(ask));
}

/* ── 一天 ── 從跨年之後算起，那裡是半夜 */
function days() {
  const base = Date.UTC(2027, 0, 3), n = { day: 0, dusk: 0, night: 0, dawn: 0 }; let order = '';
  for (let s = 0; s < 1440; s++) { const p = r(`skyAt(${base + s * 1000}).phase`); n[p]++; if (!order.endsWith(p)) order += '>' + p; }
  t('白天 12 分鐘', n.day, 720); t('黃昏 2 分鐘', n.dusk, 120); t('夜晚 8 分鐘', n.night, 480); t('清晨 2 分鐘', n.dawn, 120); t('照順序來', order, '>night>dawn>day>dusk>night');
  t('下一天一樣', r(`skyAt(${base + 24 * MIN}).dark===skyAt(${base}).dark&&skyAt(${base + 24 * MIN * 9 + 5e5}).phase===skyAt(${base + 5e5}).phase`));
  t('白天全亮、半夜全暗', J("['day','night'].map(p=>[skyAt(0,[p,'clear']).dark,skyAt(0,[p,'clear']).lamp])").join(), '0,0,1,1');
  t('黃昏和清晨是半暗', J("['dusk','dawn'].map(p=>skyAt(0,[p,'clear']).dark)").every(d => d > .2 && d < .8));
}

/* ── 天氣 ── */
function weathers() {
  const k0 = Math.ceil(Date.UTC(2027, 0, 3) / (8 * MIN)), N = 1000, kinds = J(`Array.from({length:${N}},(_,i)=>skyKind(${k0}+i))`), at = J(`Array.from({length:${N + 1}},(_,i)=>skySlot(${k0}+i))`);
  const long = at.slice(1).map((v, i) => (v - at[i]) / MIN); t('每段 6 到 10 分鐘', long.every(v => v >= 6 && v <= 10)); t('長短不一', Math.max(...long) - Math.min(...long) > 2);
  t('不會連續兩段一樣', kinds.filter((k, i) => i && k === kinds[i - 1]).length, 0);
  const all = J(`Array.from({length:20000},(_,i)=>skyKind(${k0}+i))`); t('兩萬段也不連續', all.some((k, i) => i && k === all[i - 1]), false);
  for (const [k, p] of [['snow', .3], ['rain', .2], ['clear', .3], ['cloudy', .2]]) { const a = kinds.filter(q => q === k).length / N, b = all.filter(q => q === k).length / all.length;
    t(`${k} 一千段大約 ${p * 100}%（${(a * 100).toFixed(1)}）`, Math.abs(a - p) < .05); t(`${k} 兩萬段 ${p * 100}%（${(b * 100).toFixed(1)}）`, Math.abs(b - p) < .015); }
  t('最久多久沒下雪不會太誇張', Math.max(...kinds.join().split('snow').map(s => s.split(',').length)) < 25);
  /* 換天氣：前 10 秒慢慢換，量加起來一直是 1 */
  const i = kinds.findIndex((k, n) => n && k === 'rain' && kinds[n - 1] === 'clear'), s = at[i], mid = J(`skyAt(${s}+5000)`), end = J(`skyAt(${s}+10500)`), be = J(`skyAt(${s}-10)`);
  t('換之前是晴天', be.clear === 1 && be.rain === 0); t('換到一半各半', Math.abs(mid.clear - .5) < .02 && Math.abs(mid.rain - .5) < .02); t('10 秒後換好', end.clear === 0 && end.rain === 1); t('地上慢慢變濕', be.wet === 0 && mid.wet > 0 && mid.wet < .3 && r(`skyAt(${s}+45000).wet`) === 1);
}

/* ── 積雪 ── 下雨和晴天地上沒有雪，下雪有，陰天跟前一段一樣 */
function snowy() {
  const k0 = J(`skySlotAt(${Date.UTC(2027, 0, 5)})`), a = J(`Array.from({length:300},(_,i)=>{const k=${k0}+i,s=skySlot(k);return{w:skyKind(k),was:skyKind(k-1),start:skyAt(s).cover,soon:skyAt(s+20500).cover,end:skyAt(skySlot(k+1)-1).cover}})`);
  for (const w of ['rain', 'clear']) t(w + ' 20 秒後地上就沒有雪', a.filter(q => q.w === w).every(q => q.soon === 0 && q.end === 0) && a.some(q => q.w === w && q.start === 1));
  t('下雪會慢慢積滿', a.filter(q => q.w === 'snow').every(q => q.end === 1) && a.some(q => q.w === 'snow' && q.start === 0 && q.soon > 0 && q.soon < 1));
  t('陰天跟前一段一樣', a.filter(q => q.w === 'cloudy').every(q => q.end === +(q.was === 'snow') && q.start === q.end)); t('跨年有積雪', J(`skyAt(${PARTY[0] + 6e5}).cover`), 1);
  const pics = w => r(`(()=>{skyFix('day,${w}');const a=[],G=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='drawImage'?c=>a.push(c):()=>{},set:(o,k,v)=>{o[k]=v;return true}});for(const c of[bgC,treeC,landSignC,plotSign(0),...LAKE_ART.map(q=>q.img),...SHORE_ART.map(q=>q.img)])drawSnowy(G,c,0,0);let n=0;snowed(G,()=>n++);const all=a.length,snow=a.filter(c=>a.some(q=>q.snow===c)).length;skyFix();return[all>20,snow>0,n].join()})()`);
  t('晴天不畫積雪', pics('clear'), 'true,false,0'); t('雨天不畫積雪', pics('rain'), 'true,false,0'); t('下雪天畫積雪', pics('snow'), 'true,true,1');
  /* 雪的顏色只畫到積雪那一層，之後在上面畫別的會擦掉 */
  t('雪和地面分開畫', r(`(()=>{const a=[],h={fillRect:()=>a.push('雪'),clearRect:()=>a.push('擦')},p=snowPen(()=>a.push('地'),h);p(0,0,1,1,'#487a50');p(0,0,1,1,'#eef4fa');return a.join('')})()`), '地擦雪');
  const bare = ['js/house/land.js', 'js/lake/lake.js', 'js/lake/shore.js'].flatMap(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').split('\n').filter(l => /list\.push|globalAlpha|cx,cy/.test(l) && /'#(f2f7fc|e8f0fb|d5e2ee)'/.test(l) && !/snowed\(/.test(l) && !/lakeArt\(/.test(l))); t('每一格重畫的雪都有看積雪量', bare.length, 0);
}

/* ── 不會突然跳 ── 每 0.1 秒看一次，走過三天和跨年前後；整個過程的變化夠慢 */
function smooth() {
  const worst = (from, hours) => J(`(()=>{const most={},keep={};for(let i=0;i<=${hours * 36000};i++){const s=skyAt(${from}+i*100),rgb=parseInt(s.air.slice(1),16),now={light0:s.light[0],light1:s.light[1],light2:s.light[2],air0:(rgb>>16)/255,air1:(rgb>>8&255)/255,air2:(rgb&255)/255,dark:s.dark,lamp:s.lamp,snow:s.snow,rain:s.rain,clear:s.clear,grey:s.grey,wet:s.wet,cover:s.cover,sun:s.sun,star:s.star,moon:s.moon};for(const k in now){if(i)most[k]=Math.max(most[k]||0,Math.abs(now[k]-keep[k]));keep[k]=now[k]}}return most})()`);
  for (const [name, from, hours] of [['平常', Date.UTC(2027, 0, 5), 5], ['跨年前', PARTY[0] - 18e5, 1], ['跨年後', PARTY[1] - 18e5, 1]]) { const m = worst(from, hours);
    for (const k in m) t(`${name} ${k} 沒有突然跳（最多 ${m[k].toFixed(4)}）`, m[k] < (/^light|^air/.test(k) ? .012 : .035)); }
  t('真的有在變', worst(Date.UTC(2027, 0, 5), 1).light0 > 0);
}

/* ── 跨年 ── 台灣時間晚上 10 點到凌晨 2 點 */
function party() {
  for (let m = 0; m < 240; m++) { const s = J(`skyAt(${PARTY[0] + m * MIN + 7})`); if (s.phase !== 'night' || s.dark !== 1 || s.weather !== 'snow' || s.lamp !== 1 || s.rain || m && !(s.snow > .3 && s.snow < .8)) { t('跨年第 ' + m + ' 分鐘', JSON.stringify([s.phase, s.dark, s.weather, s.snow]), '夜晚小雪'); return; } }
  t('四小時都是夜晚小雪', true); t('開始前一分鐘已經是晚上', r(`skyAt(${PARTY[0] - MIN}).dark`), 1); t('結束後一分鐘還是晚上', r(`skyAt(${PARTY[1] + MIN}).dark`), 1);
  t('前一小時有白天', J(`Array.from({length:60},(_,i)=>skyAt(${PARTY[0]}-i*6e4).phase)`).includes('day')); t('後一小時有白天', J(`Array.from({length:60},(_,i)=>skyAt(${PARTY[1]}+i*6e4).phase)`).includes('day'));
  t('平常的雪比較大', r("skyAt(0,['night','snow']).snow"), 1);
}

/* ── 屋裡不下雨雪 ── 用畫的位置檢查：每一筆都要落在戶外 */
function roofs() {
  const count = (x, y, w) => J(`(()=>{skyFix('${w}');let inn=0,out=0;const cx=${x}*T,cy=${y}*T,G=new Proxy({},{get:(o,k)=>k==='fillRect'?(a,b,c,d)=>{for(const[p,q]of[[a,b],[a+c-1,b+d-1]]){const X=Math.floor((p+cx)/T),Y=Math.floor((q+cy)/T);if(p<0||q<0||p>=VW||q>=VH)continue;skyOpen(X,Y)?out++:inn++}}:o[k],set:()=>true});for(let i=0;i<150;i++)skyFall(G,rect(G),cx,cy,i*.7);return[inn,out]})()`);
  for (const w of ['night,rain', 'day,snow', 'day,rain']) { const [a, b] = count(2, 2, w); t('民宿裡沒有 ' + w, a, 0); t('民宿裡一點都沒有 ' + w, b, 0); const [c, d] = count(20, 20, w); t('門口的屋裡沒有 ' + w, c, 0); t('門口外面有 ' + w, d > 200); const [e, f] = count(60, 20, w); t('湖上有 ' + w, f > 500 && e === 0); }
  t('晴天什麼都不下', count(60, 20, 'day,clear').join(), '0,0'); t('陰天什麼都不下', count(60, 20, 'night,cloudy').join(), '0,0');
  /* 民宿的每個房間 */
  t('房間都算室內', J("[[5,6],[20,6],[34,6],[5,20],[20,20]].map(([x,y])=>skyOpen(x,y))").includes(true), false); t('院子、露台、湖、步道都算戶外', J("[[21,35],[36,24],[36,28],[53,38],[70,24],[46,40]].map(([x,y])=>skyOpen(x,y))").includes(false), false);
  /* 玩家蓋的房子 */
  const made = r("(()=>{const keep=built.slice();const k=LAND_ROOF.findIndex((v,i)=>i&&v);for(let b=0;b<5;b++)for(let a=0;a<6;a++)built[at(10+a,84+b)]=k;return LAND_ROOF[k]})()"); t('有屋頂的地板種類找得到', !!made); t('蓋好的屋裡不算戶外', r('skyOpen(12,86)'), false); t('旁邊的草地還是戶外', r('skyOpen(9,86)'));
  for (const w of ['night,rain', 'day,snow']) { const [a, b] = count(6, 78, w); t('玩家的屋裡沒有 ' + w, a, 0); t('玩家的屋外有 ' + w, b > 200); }
  r('skyFix()');
}

/* 玩家的房子：牆、窗戶、門上面也沒有雨雪，圍起來沒鋪地板的也算屋裡；圍籬不算，牆拆了一格就變回戶外 */
{ const { run: r } = load(); r("join('lulu','@阿明');step(2);globalThis.build=(X,Y,i,bare)=>{for(const[a,b,q]of landHouse(i,0,0)){if(bare&&LAND_OF[q]==='floor')continue;W.land[landId(X+a,Y+b)]={x:X+a,y:Y+b,t:q,by:me,at:1}}landSync()}");
  for (const [X, Y, place] of [[10, 90, '二區'], [115, 28, '伊達邵']]) for (const bare of [false, true]) { const n = m => `${place}${bare ? '沒鋪地板的' : ''}房子 ${m}`;
    r(`W.land={};landSync();build(${X},${Y},0,${bare})`); t(n('整棟都不下'), r(`{let n=0;for(let y=${Y}-1;y<${Y}+5;y++)for(let x=${X};x<${X}+5;x++)n+=skyWet(x,y);n}`), 0); t(n('屋裡不算戶外'), r(`skyOpen(${X}+2,${Y}+2)`), false); t(n('旁邊照樣下'), r(`[[${X}-1,${Y}],[${X}+5,${Y}+2],[${X}+2,${Y}+5],[${X}+2,${Y}-2]].every(q=>skyWet(...q))`)); 
    for (const w of ['day,snow', 'night,rain']) t(n('真的沒有畫 ' + w), r(`(()=>{skyFix('${w}');let bad=0,all=0;const cx=${X}*T-VW/2,cy=${Y}*T-VH/2,G=new Proxy({},{get:(o,k)=>k==='fillRect'?(a,b)=>{const x=Math.floor((a+cx)/T),y=Math.floor((b+cy)/T);all++;if(x>=${X}&&x<${X}+5&&y>=${Y}&&y<${Y}+4)bad++}:o[k],set:()=>true});for(let i=0;i<120;i++)skyFall(G,rect(G),cx,cy,i*.7);skyFix();return bad+','+(all>500)})()`), '0,true');
    if (bare) { r(`delete W.land[landId(${X},${Y}+2)];landSync(landId(${X},${Y}+2))`); t(n('拆掉一格牆就變戶外'), r(`skyOpen(${X}+2,${Y}+2)&&skyWet(${X}+2,${Y}+2)`)); r(`W.land[landId(${X},${Y}+2)]={x:${X},y:${Y}+2,t:10,by:me,at:1};landSync(landId(${X},${Y}+2))`); t(n('補回去又是屋裡'), r(`skyOpen(${X}+2,${Y}+2)`), false); } }
  r("W.land={};landSync();{const f=LAND_OF.indexOf('fence');for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(!a||!b||a>3||b>3)W.land[landId(10+a,84+b)]={x:10+a,y:84+b,t:f,by:me,at:1}}landSync()"); t('圍籬圍起來的還是戶外', r('skyOpen(12,86)&&skyWet(12,86)')); r('W.land={};landSync()'); t('全部拆掉就沒有屋裡了', r('landShell.some(v=>v)'), false); }

/* ── 亮度 ── 夜晚不能太暗、白天比晚上亮、屋裡不跟著外面變 */
function bright() {
  for (const w of ['snow', 'rain', 'clear', 'cloudy']) { const [day, dusk, night, dawn] = J(`['day','dusk','night','dawn'].map(p=>skyAt(0,[p,'${w}']).light)`), sum = a => a[0] + a[1] + a[2];
    t(w + ' 白天最亮', sum(day) > sum(dusk) && sum(day) > sum(dawn) && sum(dusk) > sum(night)); t(w + ' 夜晚看得清楚', Math.min(...night) > .38); t(w + ' 白天不會過亮', Math.max(...day) < .8); }
  const paint = p => J(`(()=>{skyFix('${p}');skyKey='';skyPaint(skyNow(),2,2,20,20);return[...skyInk.data.slice(0,3)]})()`), a = paint('day,clear'), b = paint('night,rain'); t('屋裡白天晚上差不多亮', a.every((v, i) => Math.abs(v - b[i]) < 18)); t('屋裡是暖色', a[0] > a[2] && b[0] > b[2]); r('skyFix()');
}

/* ── 告訴玩家 ── */
function tell() {
  const words = "['day','dusk','night','dawn'].flatMap(p=>['snow','rain','clear','cloudy'].map(w=>skySay(skyAt(0,[p,w]))))", all = J(words); t('十六種說法都不同', new Set(all).size, 16); t('傍晚下雨', all.includes('現在是傍晚，下雨')); t('沒有 undefined', all.some(s => s.includes('undefined')), false);
  const lines = J('SKY_TALK'), keys = J('KEYS'); for (const w of ['snow', 'rain', 'clear', 'cloudy']) for (const k of keys) t(`${k} 遇到 ${w} 有話說`, typeof lines[w][k] === 'string' && lines[w][k].length > 3 && lines[w][k].length <= 40);
  const every = Object.values(lines).flatMap(o => Object.values(o)); t('每一句都不同', new Set(every).size, every.length); t('不推測性別', every.some(s => /他|她/.test(s.replace(/其他/g, ''))), false);
  /* 第一次遇到說一句，之後不再說；換天氣提示一次 */
  const q = load(), z = c => q.run(c); z("join('afu');skyFix('day,rain');S.x=46*T;S.y=38*T;globalThis.skySays=[];globalThis.skyTells=[];{const a=say,b=toast;say=(k,m,...o)=>{if(Object.values(SKY_TALK).some(x=>Object.values(x).includes(m)))skySays.push([k===me,m]);return a(k,m,...o)};toast=m=>{if(Object.values(SKY_NEWS).includes(m))skyTells.push(m);return b(m)}}");
  const wait = s => z(`for(let i=0;i<${s * 30};i++){S.x=46*T;S.y=38*T;hp=full();step(1,false)}`), said = () => JSON.parse(z('JSON.stringify(skySays)')), told = () => JSON.parse(z('JSON.stringify(skyTells)'));
  wait(10); t('剛進來先不說', said().length, 0); wait(60); t('第一次遇到雨說一句', JSON.stringify(said()), JSON.stringify([[true, lines.rain.afu]])); wait(60); t('只說一次', said().length, 1); t('一直下雨不會跳提示', told().length, 0);
  z("$('toast').className='';skyFix('day,snow')"); wait(1); t('換天氣提示一次', told().join(), J('SKY_NEWS').snow); wait(80); t('換了以後說雪的那句', said().map(s => s[1]).join(), lines.rain.afu + ',' + lines.snow.afu); t('提示沒有一直跳', told().length, 1);
  z("$('toast').className='on';skyFix('day,clear')"); wait(1); t('有別的提示時不蓋掉', told().length, 1); t('大地圖寫現在的天氣', z("$('mapSky').textContent"), '現在是白天，晴天');
}

/* ── 不多傳資料、不影響玩法 ── 同樣的操作，各種天氣送出的東西一模一樣，結果也一樣 */
function quiet() {
  const play = sky => { const q = load(); q.run(`join('mama');skyFix('${sky}');S.x=21*T+WX;S.y=36*T+WY`); q.run("for(let i=0;i<40;i++){joy.x=i%4===1?1:i%4===3?-1:0;joy.y=i%4===0?.6:i%4===2?-.6:0;slashAt?.();step(12,false)}".replace('slashAt?.();', '')); return JSON.stringify([q.writes, q.run('[S.x,S.y,hp,money,expOf?.(me)]'.replace(',expOf?.(me)', '')), q.run('JSON.stringify(herd().map(o=>[o.x,o.y]))')]); };
  const base = play('day,clear'); for (const s of ['night,rain', 'dusk,snow', 'dawn,cloudy']) t(s + ' 送出的資料和結果都一樣', play(s), base);
  t('真的有送資料可以比', JSON.parse(base)[0].length > 0); t('送出的資料沒有天氣', /sky|rain|weather/.test(base), false);
  const src = ['js/core/sky.js', 'js/core/sky-lines.js'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join(''); t('天氣的程式沒有寫雲端', /\bput\(|patchAt|patch\(|fetch\(|Math\.random|Date\.now/.test(src), false);
  t('網址只在本機有效', load({ host: 'example.com', search: '?sky=night,rain' }).run('JSON.stringify([skyFixed,skyFix("day,rain")])'), '[null,null]'); t('本機可以用網址固定', load({ search: '?sky=dusk,rain' }).run("join('mama');skyNow().phase+skyNow().weather"), 'duskrain');
}

/* ── 掛接 ── 減少動態效果時雨雪不動、天空各處都畫得出來 */
function wired() {
  const s = J('skyNow()'); for (const [k, v] of [['phase', 'string'], ['dark', 'number'], ['weather', 'string'], ['wet', 'number'], ['snow', 'number'], ['cover', 'number']]) t('skyNow 有 ' + k, typeof s[k], v);
  for (const p of ['day', 'dusk', 'night', 'dawn']) for (const w of ['snow', 'rain', 'clear', 'cloudy']) { r(`skyFix('${p},${w}')`); for (const [x, y] of [[21, 34], [6, 8], [36, 24], [70, 24], [100, 55], [62, 74], [12, 54], [115, 80]]) r(`S.x=${x}*T;S.y=${y}*T;S.b=null;cam.x=S.x;cam.y=S.y;clock+=1;render()`); } t('十六種天空在八個地方都畫得出來', true); r('skyFix()');
  /* 減少動態效果：雨雪停在原地，數量也少很多 */
  const root = path.join(__dirname, '..'), sources = load.scripts(fs.readFileSync(path.join(root, 'index.html'), 'utf8')).map(f => ({ f, code: fs.readFileSync(path.join(root, f), 'utf8').replace(/REDUCED=[^,;]*matches/, 'REDUCED=true') }));
  const calm = load({ sources }), drops = (q, w, t1) => q.run(`(()=>{skyFix('${w}');const a=[],G=new Proxy({},{get:(o,k)=>k==='fillRect'?(...v)=>a.push(v.join()):o[k],set:()=>true});clock=${t1};skyFall(G,rect(G),60*T,20*T,REDUCED?0:clock);return JSON.stringify(a)})()`);
  calm.run("join('afu')"); t('有開到減少動態效果', calm.run('REDUCED'));
  for (const w of ['night,rain', 'day,snow']) { t(w + ' 減少動態時不會動', drops(calm, w, 3), drops(calm, w, 9)); t(w + ' 平常會動', drops(g, w, 3) !== drops(g, w, 9)); t(w + ' 減少動態時少很多', JSON.parse(drops(calm, w, 3)).length < JSON.parse(drops(g, w, 3)).length * .5); }
  const order = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); t('有載入台詞和天空', order.indexOf('js/core/sky-lines.js') > 0 && order.indexOf('js/core/sky-lines.js') < order.indexOf('js/core/sky.js'));
}
(async () => { for (const f of [together, days, weathers, snowy, smooth, party, roofs, bright, tell, quiet, wired]) try { await f(); } catch (e) { bad++; console.log('✗', f.name, e.stack.split('\n').slice(0, 4).join('\n')); }
  console.log(`天空 ${ok}/${ok + bad} 通過`); process.exitCode = bad ? 1 : 0; })();
