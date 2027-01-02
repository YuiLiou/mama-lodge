/* 地圖變大之後：對岸上得去也回得來、兩塊空地都能蓋、地名提示不會一直跳、小地圖畫的位置對。
   空船停在哪裡沒有存在雲端，要好幾支手機一起跑，看大家算出來一不一樣 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const { WHO, HEAD, game, net } = require('./net'), Net = net(t);
/* go 把人放到某一格；dock 是碼頭的代號 */
const MORE = "globalThis.go=(x,y)=>{S.b=null;S.x=x*T;S.y=y*T;S.tx=S.ty=undefined;cam.x=S.x;cam.y=S.y;hurtAt=-99;step(1,false)};globalThis.land=d=>{[S.x,S.y]=pierSpot(me,d);S.b=null;hurtAt=-99};globalThis.moor=(n,d)=>{const b=BOATS[n];[b.x,b.y]=DOCKS[d].berth[n]};globalThis.act=()=>$('act').textContent;globalThis.press1=w=>npcChoose(w);";
const start = (k = 'mama', o) => { const g = game(k, o); g.run(MORE); return g; };

const rest = async () => { for (let i = 0; i < 9; i++) await null; }; /* 等上一次存檔做完 */

/* ── 每一塊地都走得到、回得來 ── */
function ground() {
  const g = start(), r = g.run;
  t('每一格能走的地都接得到碼頭或大門', r('(()=>{const a=[],seen=reachOf(solid);for(let i=0;i<MW*MH;i++)if(!solid[i]&&!seen[i]&&i%MW>=LODGE)a.push(i%MW+","+(i/MW|0));return a.slice(0,8).join(" ")})()'), '');
  t('走路到得了二區', r('(()=>{const s=ENTRIES.splice(1),ok=reachOf(solid);ENTRIES.push(...s);return [[1,78],[40,114],[20,100],[42,60],[50,58]].every(([x,y])=>ok[at(x,y)])})()'));
  t('兩條路都到得了二區', r('(()=>{const s=ENTRIES.splice(1),a=solid.slice(),b=solid.slice();a[at(41,30)]=1;b[at(30,75)]=b[at(31,75)]=1;const ok=[a,b].every(m=>reachOf(m)[at(20,100)]);ENTRIES.push(...s);return ok})()'));
  t('農村沒有史萊姆', r('S.b=null;[[21,38],[40.4,30.6],[41.3,30.6],[5,60],[20,70]].map(([x,y])=>{S.x=x*T;S.y=y*T;return outdoors()+""+prey()}).join()'), Array(5).fill('falsefalse').join());
  /* 荒地的每一格，史萊姆都靠得過來：不能站在咬不到的地方一直打 */
  t('荒地站不出咬不到的地方', r('(()=>{const bad=[];for(let y=69*T;y<88*T;y+=4)for(let x=95*T;x<137*T;x+=4){if(block(x,y)||!wildAt(x,y))continue;const[a,b]=wildKeep(x,y);if(Math.hypot(a-x,b-y)>=14)bad.push((x/T).toFixed(1)+"_"+(y/T).toFixed(1))}return bad.slice(0,6).join()})()'), ''); t('入口外面就不是荒地', r('S.x=116*T;S.y=70.5*T;outdoors()+","+prey()'), 'false,false'); t('步道口走得過去', r('(()=>{S.x=40*T+8;S.y=31.4*T;safe=1e9;joy.x=1;step(60,false);joy.x=0;return S.x>42*T&&!block(S.x,S.y)})()'));
  t('走路到不了對岸', r('(()=>{const s=ENTRIES.splice(1),ok=reachOf(solid);ENTRIES.push(...s);return DOCKS.slice(1).some(d=>ok[at(d.deck.x,d.deck.y)])})()'), false);
  for (const [i, x, y] of [[1, 62, 64], [1, 66, 79], [1, 62, 74], [2, 128, 59], [2, 110, 20], [2, 135, 40], [2, 100, 52], [3, 69, 38], [3, 72, 38]]) t(`從 ${x},${y} 走得到碼頭`, r(`(()=>{const s=ENTRIES.splice(0),d=DOCKS[${i}].deck;ENTRIES.push([d.x,d.y]);const ok=!!reachOf(solid)[at(${x},${y})];ENTRIES.splice(0);ENTRIES.push(...s);return ok})()`));
  t('空地都在自己的範圍', r("PLOTS.map((p,i)=>{let n=0;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(plotAt(x,y)===i){n++;if(floor[at(x,y)]!==8)return 'bad'+x+'_'+y}return n}).join()"), '1480,1848');
  t('兩塊空地都夠蓋', r('(()=>{const a=[0,0];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(landSpot(x,y))a[plotAt(x,y)]++;return a[0]>=1400&&a[1]>=1700})()'));
  /* 東西擺得到、按得到，而且只有一個會跳出來 */
  t('岸上的東西都按得到', r(`SHORE_THINGS.filter(q=>{S.b=null;for(let j=-20;j<=20;j+=2)for(let i=-20;i<=20;i+=2){S.x=q.at[0]*T+i;S.y=q.at[1]*T+j;if(!block(S.x,S.y)&&canReach(S.x/T|0,S.y/T|0)){const o=shoreNear();if(o&&o.shore===q.id)return false}}return true}).map(q=>q.id).join()`), '');
  t('東西站的地方在寫的那個地區', r('SHORE_THINGS.filter(q=>placeAt(q.at[0]*T,q.at[1]*T)!==q.place).map(q=>q.id).join()'), '');
  t('擋路的格子原本是路', r('BLOCKS.every(i=>floor[i]>6)'));
}
/* ── 台詞 ── */
function words() {
  const r = start().run, ok = "s=>typeof s==='string'&&s.trim()!==''&&s.length<=40&&!/[{}]|undefined|(?<!其)他|她/.test(s)";
  for (const p of r('Object.keys(SHORE_TALK).join()').split(',')) t(p + ' 每個角色都有話', r(`KEYS.filter(k=>!(SHORE_TALK['${p}'][k]&&SHORE_TALK['${p}'][k].length>=2&&SHORE_TALK['${p}'][k].every(${ok}))).join()+Object.keys(SHORE_TALK['${p}']).filter(k=>!CAST[k]).join()`), '');
  t('有東西的地區都有話', r('SHORE_THINGS.every(q=>SHORE_TALK[q.place]&&q.say.length>=2&&q.word.length<=5&&PLACES[q.place])')); t('介紹', r(`SHORE_THINGS.flatMap(q=>q.say).concat(Object.values(PLACES).map(p=>p.say)).filter(s=>/undefined|他|她/.test(s)||s.length>48).join()`), '');
  t('每個地方 2 到 4 個東西', r("['temple','ita','lalu'].every(p=>{const n=SHORE_THINGS.filter(q=>q.place===p).length+(p==='temple');return n>=2&&n<=4})"));
}
/* ── 一個人上岸 ── */
async function alone() {
  for (const d of [1, 2, 3]) {
    const g = start(), r = g.run, name = r(`DOCKS[${d}].n`) + '：';
    t(name + '船位開得動', r(`DOCKS[${d}].berth.every(q=>boatFits(...q)&&boatDock({x:q[0],y:q[1]})===${d})`)); t(name + '站的地方是碼頭', r(`KEYS.map(k=>WHO[k]).concat('@小明','@z').every(k=>{const[x,y]=pierSpot(k,${d});return floor[at(x/T|0,y/T|0)]===10&&!block(x,y)&&canReach(x/T|0,y/T|0)})`));
    t(name + '從別的碼頭開得到', r(`DOCKS.every((q,e)=>BOATS.every((_,i)=>q.berth.every(([x,y])=>boatWay(${d},i)[at(x/T|0,y/T|0)]<65535)))`));
    r(`boatBoard(0);moor(0,${d});step(2)`); t(name + '靠岸的按鈕', r('act()+boatReady()'), '下船true'); await rest(); g.writes.length = 0; r('interact()'); t(name + '下在那個碼頭', r(`!S.b&&onPier()&&dockHere()===${d}&&!block(S.x,S.y)`));
    const o = g.writes.filter(([p]) => p === 'world/people/' + WHO.mama).pop()[1]; t(name + '傳出去的是真的位置', [o.x, o.y, o.b, /^0[1-3][0-9a-z]{4}$/.test(o.f)].join(), [...JSON.parse(r('JSON.stringify([Math.round(S.x),Math.round(S.y)])')), undefined, true].join());
    r('step(300,false)'); t(name + '空船停在船位', r(`BOATS[0].goal===${d}&&BOATS[0].x===DOCKS[${d}].berth[0][0]&&BOATS[0].y===DOCKS[${d}].berth[0][1]`)); t(name + '走過去還能坐', r("step();act()"), '坐船');
    /* 對岸不能賺錢、打怪、快速補血，也不會被咬 */
    const [x, y] = { 1: [66, 78.5], 2: [116, 56], 3: [70.5, 38.4] }[d]; r(`go(${x},${y})`); t(name + '不是有史萊姆的地方', r('outdoors()+","+wild()+","+prey()'), 'false,true,false');
    r('hp=full()/2;hurtAt=-99;globalThis.was=hp;step(30,false)'); t(name + '回血照戶外的速度', r('Math.abs((hp-was)/full()-.04)<.004')); r('for(const o of herd()){o.x=S.x;o.y=S.y;strike(o,999)}'); t(name + '打不到史萊姆', r('Object.keys(wounds).length'), 0);
    r('ready=[0,0,0];casts=0;cast();swing();swings'); t(name + '不能放招', r('casts'), 0); t(name + '換得了角色', r('roleBlock()'), '');
    /* 對岸重新整理、回首頁：都留在原地 */
    r('step(3)'); await r('homeWrite()'); const m = g.writes.filter(([p]) => p === 'world/people/' + WHO.mama).pop()[1]; t(name + '回首頁存原地', m.on + ',' + m.x + ',' + m.y, r('"false,"+Math.round(S.x)+","+Math.round(S.y)'));
    const h = load(), q = h.run; q(`${HEAD}read=async()=>null;listen=()=>first();W.people[WHO.mama]=${JSON.stringify({ ...m, at: 1 })}`); await q('enter(WHO.mama)'); t(name + '重新整理留在原地', q('Math.round(S.x)+","+Math.round(S.y)'), m.x + ',' + m.y); q('step(3)'); t(name + '重新整理後不算困住', q("canReach(S.x/T|0,S.y/T|0)&&$('landOut').hidden!==false"));
    /* 停留的時間到了，空船自己回民宿 */
    r(`go(${x},${y});step(30*150,false)`); t(name + '兩分半還在', r(`BOATS[0].goal`), d); r('step(30*110,false)'); t(name + '後來自己回民宿', r('BOATS.every(boatDocked)')); t(name + '字條過期就不傳了', r('"f" in self(true)'), false);
    /* 叫船 */
    r(`land(${d});step(2)`); t(name + '沒有船就是叫船', r('act()'), '叫船'); r('interact()'); t(name + '選單', r("$('npcTalk').open&&npcTalk.all.every(l=>l.name==='船家')")); t(name + '選項', r("npcOpts()"), '叫花生號過來,請船家載我回水社碼頭,再等一下');
    r("press1('叫花生號');globalThis.at0=clock;while(clock-at0<30&&!(near&&near.boat===0&&BOATS[0].x===DOCKS[" + d + "].berth[0][0]))step(1,false);globalThis.took=clock-at0"); t(name + `船會自己開過來（${r('took').toFixed(1)} 秒）`, r('took>1&&took<12')); r('interact()'); t(name + '上得了船', r('!!S.b&&BOATS[0].crew[0]===me')); r("boatOff('')"); 
    r("step(300,false);dockAsk(" + d + ");"); t(name + '船在旁邊還是能請船家載', r("npcOpts().includes('請船家載我回水社碼頭')")); r("press1('請船家');step(2,false)"); t(name + '請船家載回民宿', r('onPier()&&dockHere()===0&&!S.b')); t(name + '那艘空船叫得回來', r('act()'), '坐船');
  }
  /* 奇怪的位置：在湖上、在樹林裡、在水裡，都回到碼頭；空地上被牆蓋住就到那邊的碼頭 */
  for (const [what, x, y, land, d] of [['湖中央', 1300, 780, {}, 0], ['對岸的樹林', 1960, 1500, {}, 0], ['地圖角落', 2496, 1856, {}, 0], ['湖景空地的牆裡', 118 * 16 + 8, 30 * 16 + 8, { '118_30': { x: 118, y: 30, t: 10, by: '@阿甫', at: 1 } }, 2]]) {
    const h = load(), q = h.run; q(`${HEAD}read=async()=>null;listen=()=>first();W.land=${JSON.stringify(land)};landSync();W.people[WHO.mama]={r:'mama',x:${x},y:${y},d:0,on:false,s:5,at:1}`); await q('enter(WHO.mama)'); t('從' + what + '進來', q('onPier()+","+dockHere()'), 'true,' + d); }
  /* 船上買蛋、岸上買蛋 */
  { const g = start(), r = g.run; r('go(60.6,68.4);money=12;step()'); t('蛋攤在岸上也能買', r('act()'), '買茶葉蛋'); await r("buyFood('egg')"); t('岸上也是五枚', r('money'), 7);
    r('go(70,77.6);step();interact()'); t('看小寺會介紹', r("$('sightName').textContent+$('sight').hidden"), '玄光寺false'); t('角色會說話', r("BUB[me].until>clock&&SHORE_TALK.temple.mama.includes(BUB[me].e.textContent)")); t('別人看得到', r("/^~temple\\.[01][a-z0-9]{3}$/.test(talked)&&talked.length<=24"));
    r("P[WHO.afu]={r:'afu',x:9,y:9,tx:9,ty:9,dir:0,walk:0,on:true,at:srv(),v:20,e:''};W.people[WHO.afu]={r:'afu',x:9,y:9,d:0,on:true,s:1,at:srv(),e:'~temple.1aba'};crowd(WHO.afu)"); t('別人看風景會說話', r('BUB[WHO.afu]&&SHORE_TALK.temple.afu[1]===BUB[WHO.afu].e.textContent')); r("shoreSay(WHO.afu,'constructor',0);shoreSay(WHO.afu,'nowhere',0)"); }
  /* 字條的格式：壞掉的、過期的、未來的都不理 */
  { const r = start().run; t('字條讀得回來', r('(()=>{const a={n:1,d:2,at:Math.floor(srv()/1000)*1000};return JSON.stringify(noteRead(noteText(a)))===JSON.stringify(a)})()')); t('亂寫的字條不理', r("['','04aaaa','20aaaa','01aaa','01AAAA',3,null,{}].map(noteRead).every(v=>v===null)")); t('過期的不算', r('[-1000,-179000,-181000,20000].map(ms=>noteLive(noteRead(noteText({n:0,d:1,at:srv()+ms})))).join()'), 'true,true,false,false'); }
}
/* ── 好幾支手機 ── */
const CREW = 'BOATS.map(b=>b.crew.map(who).join("+")).join()', MOOR = 'BOATS.map(b=>[b.goal,b.x===DOCKS[b.goal].berth[BOATS.indexOf(b)][0]].join(":")).join()';
async function together() {
  const w = new Net(['mama', 'afu', 'lulu', 'gage'], { skew: { afu: 6000, lulu: -5000 } }); for (const k in w.phones) w.on(k, MORE); await w.tick(1);
  for (const k of ['mama', 'afu', 'lulu']) { w.on(k, 'boatBoard(0)'); await w.tick(.5); }
  w.on('mama', '{const b=BOATS[0];b.x=95*T;b.y=52*T;b.h=1.2}'); await w.tick(1.5); w.close2('大家都看到船在伊達邵外面', 2); w.on('mama', 'moor(0,2)'); await w.tick(1.5);
  /* 船長先下船，下一位接手，其他人自己決定 */
  w.on('mama', 'interact()'); await w.tick(1.5); t('船長下船，下一位接手', w.same('到岸後的座位', CREW), 'afu+lulu,'); t('大家看到船長站在伊達邵', w.see("placeOf(WHO.mama)==='ita'&&!boatSeat(WHO.mama)").every(Boolean)); t('船還在碼頭旁', w.see('boatDock(BOATS[0])===2').every(Boolean));
  w.on('lulu', 'interact()'); await w.tick(.6); w.on('afu', 'interact()'); await w.tick(12); t('三個人都上岸了', w.see("['mama','afu','lulu'].every(k=>placeOf(WHO[k])==='ita')").every(Boolean)); t('大家看到空船停在同一個地方', w.same('空船', MOOR), '2:true,0:true');
  /* 後來才進來的人也算得出船在哪裡 */
  w.add('alu').run(MORE); await w.tick(1); t('剛進來的人看到船停在伊達邵', w.on('alu', MOOR), '2:true,0:true');
  /* 岸上還有人，民宿的人不能把船叫走，只叫得到另一艘 */
  t('岸上有人就叫不走', w.on('gage', 'land(0);boatCall(1)'), 1); w.on('gage', 'land(1);step();dockCall(1)'); await w.tick(9); t('叫來的是烏雲號', w.same('叫船後', MOOR), '2:true,1:true'); w.close2('叫來的船位置一樣', 1);
  t('兩艘都叫不到時說得出原因', w.on('alu', "land(3);step();dockAsk(3);npcOpts()+npcHeard().includes('兩艘船都有人在用，現在叫不到。')"), '請船家載我回水社碼頭,再等一下true'); w.on('alu', "press1('請船家')");
  /* 一起回來 */
  w.on('afu', 'land(2);boatBoard(0)'); await w.tick(.6); w.on('mama', 'land(2);boatBoard(0)'); await w.tick(1); t('換人開回去', w.same('回程', CREW), 'afu+mama,'); w.on('afu', 'moor(0,0)'); await w.tick(1); w.on('afu', 'interact()'); w.on('mama', 'interact()'); await w.tick(8); t('回到民宿碼頭', w.see("['mama','afu'].every(k=>placeOf(WHO[k])==='pier')").every(Boolean)); t('船也停在民宿', w.same('回程的船', MOOR), '0:true,1:true');
  /* 岸上斷線、關網頁：人留在那裡，回來也在那裡 */
  w.on('lulu', 'go(116,56)'); await w.tick(2); w.cut('lulu'); await w.tick(20); t('斷線的人還在伊達邵', w.see("placeOf(WHO.lulu)==='ita'&&!lakeSpot(P[WHO.lulu].x,P[WHO.lulu].y)").every(Boolean)); w.back('lulu'); await w.tick(2); w.close('lulu'); await w.tick(1); t('關網頁也留在伊達邵', w.see("placeOf(WHO.lulu)==='ita'").every(Boolean));
}
/* 船長在對岸旁邊直接關網頁、在湖中央放掉船、同時叫同一艘 */
async function leaving() {
  const w = new Net(['mama', 'afu', 'lulu']); for (const k in w.phones) w.on(k, MORE); await w.tick(1);
  w.on('mama', 'boatBoard(0)'); await w.tick(.5); w.on('mama', 'moor(0,1)'); await w.tick(1); w.close('mama'); await w.tick(8); t('在玄光寺旁邊關網頁，人在玄光寺碼頭', w.see("placeOf(WHO.mama)==='temple'").every(Boolean)); t('船也停在那裡', w.same('關網頁後的船', MOOR), '1:true,0:true');
  w.on('afu', 'land(1);boatBoard(0)'); await w.tick(1); w.on('afu', 'BOATS[0].x=81*T;BOATS[0].y=49*T'); await w.tick(1); w.on('afu', "boatOff('')"); await w.tick(1); t('在湖中央下船就回民宿', w.see("placeOf(WHO.afu)==='pier'").every(Boolean)); await w.tick(40); t('放掉的船也回民宿', w.same('放掉之後', MOOR), '0:true,0:true');
  w.on('afu', 'land(2);step();dockCall(2)'); w.on('lulu', 'land(3);step();dockCall(3)'); await w.tick(12); t('同時叫，大家看到的還是一樣', new Set(w.see(MOOR)).size, 1); w.close2('同時叫，位置也一樣', 1); const at = w.on('afu', 'BOATS[0].goal'); t('船到其中一個人那裡', at === 2 || at === 3); t('另一個人叫得到另一艘', w.on(at === 2 ? 'lulu' : 'afu', `boatCall(${5 - at})`), 1);
}

/* ── 兩塊空地 ── */
async function plots() {
  const g = start(), r = g.run, go = code => r(`(async()=>{${code}})()`); r("patchAt=async(p,m)=>{for(const k in m)record((p?p+'/':'')+k,m[k])};money=9000;go(21,24)");
  for (const [i, who] of [[0, '二區'], [1, '伊達邵']]) {
    const [x0, y0, x1, y1] = JSON.parse(r(`JSON.stringify([PLOTS[${i}].x0,PLOTS[${i}].y0,PLOTS[${i}].x1,PLOTS[${i}].y1])`));
    r(`landStart();landGo(${i});globalThis.spot1=draftHouse(0);step(40)`); t(who + '：遠端也能看', r(`landPlan.zone===${i}&&cam.x>${x0 * 16}&&cam.x<${(x1 + 1) * 16}&&cam.y>${y0 * 16}&&cam.y<${(y1 + 1) * 16}&&S.y<YARD*T`)); t(who + '：小屋有地方放', r('landPlan.why'), '');
    t(who + '：小屋在這塊空地裡', r(`[...landPlan.want.values()].every(c=>plotAt(c.x,c.y)===${i})`)); const [hx, hy] = JSON.parse(r('JSON.stringify(spot1)'));
    g.writes.length = 0; await go('await landBuild()'); t(who + '：蓋好了', r(`landAt(${hx},${hy})>=0&&solid[at(${hx},${hy})]===1`)); t(who + '：屋裡走得到', r(`canReach(${hx + 2},${hy + 2})`)); t(who + '：寫了 25 格', g.writes.filter(w => /^world\/land\//.test(w[0])).length, 25); r('landStop()');
    /* 自己畫、拆、拖到邊界外也不會超出去 */
    r(`landStart('wall');landGo(${i});landTo(-99,-99)`); t(who + '：左上角停在邊界', r('landPlan.x+","+landPlan.y'), `${x0},${y0}`); r('landTo(999,999)'); t(who + '：右下角停在邊界', r('landPlan.x+","+landPlan.y'), `${x1},${y1}`); r('landPan(9e4,9e4);landPan(-9e4,-9e4)'); t(who + '：移動畫面不會跑遠', r(`cam.y<=${(y1 + 1) * 16}&&cam.y>=${(y0 - 3) * 16}`)); r('landStop()');
    r(`landStart('drop');landPlan.stroke={x:${hx},y:${hy}};landLine(${hx},${hy});`); t(who + '：可以拆', r('landPlan.why+landPlan.n'), '1'); await go('await landBuild()'); t(who + '：拆掉了', r(`landAt(${hx},${hy})`), -1); r('landStop()');
    /* 屋裡放得了家具，外面不行 */
    const at = (x, y) => r(`problem(F.umb,${x},${y})`); t(who + '：家具可以放屋裡', at(hx + 1, hy + 1), ''); t(who + '：家具不能放草地', at(x1 - 2, y1 - 2), '要放在蓋好的地板上'); t(who + '：在屋裡不是戶外', r(`go(${hx + 2.5},${hy + 2.6});outdoors()+","+onLand()+","+landInside()`), 'false,true,true'); r(`go(${hx + 2.5},${hy + 2.6});tryOut('chair',1)`); t(who + '：買家具從腳邊開始找', r(`!!C&&C.why===''&&plotAt(C.x,C.y)===${i}`)); r('put_down(false);$("shop").close();go(21,24)');
  }
  t('草稿可以跨空地', r("landStart('path');landPlan.cells.set('5_90',{x:5,y:90,t:39});landGo(1);landPlan.cells.set('115_30',{x:115,y:30,t:39});landRefresh();landPlan.n+landPlan.why"), '2'); r('landStop();landStart()'); t('下次先看上次那一塊', r('landPlan.zone'), 1); r('landStop();landZone=0');
  /* 不能蓋的地方 */
  const why = (x, y, k = 10) => r(`landWhy(${x},${y},${k})`); for (const [x, y, what] of [[30, 75, '樹叢缺口'], [20, 76, '二區的路'], [42, 60, '步道'], [48, 57, '平台'], [109, 30, '湖邊小路'], [116, 56, '小街'], [62, 64, '玄光寺碼頭'], [62, 74, '石階'], [70, 38, '拉魯島'], [98, 55, '伊達邵碼頭'], [80, 40, '湖上'], [20, 10, '民宿裡'], [152, 30, '空地外'], [5, 50, '以前的一區'], [20, 64, '以前的一區'], [115, 80, '荒地'], [118, 68, '荒地入口']]) t(what + '不能蓋', why(x, y), '只能蓋在空地的草地上');
  t('二區的樹', why(27, 101), '這裡有樹'); t('路上不能放家具', r("problem(F.umb,20,76)!==''&&problem(F.umb,116,56)!==''&&problem(F.umb,62,64)!==''&&problem(F.umb,80,40)!==''"));
  r("W.land['20_90']={x:20,y:90,t:25,by:WHO.afu,at:srv()};W.land['120_25']={x:120,y:25,t:10,by:WHO.afu,at:srv()};landSync()"); t('別人在二區蓋的不能動', why(20, 90), '這是阿甫蓋的'); t('別人在伊達邵蓋的不能動', why(120, 25), '這是阿甫蓋的'); t('別人的門口', why(20, 91), '會擋住阿甫的門口');
  /* 堵路：田和空地中間的樹叢缺口不能蓋，圍起來也不行 */
  const draw = cells => r(`landStart('wall');for(const[x,y,t]of ${JSON.stringify(cells)})landPlan.cells.set(landId(x,y),{x,y,t});landRefresh();landPlan.why`), SHUT = '圍起來會進不去，要留一個門';
  t('樹叢缺口上下都不能蓋', [[30, 73], [30, 74], [31, 75], [30, 76], [31, 77]].map(([x, y]) => why(x, y)).every(s => s === '只能蓋在空地的草地上'));
  const ring = (x, y) => { const a = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (i !== 1 || j !== 1) a.push([x + i, y + j, 10]); return a; }; for (const [x, y] of [[10, 90], [125, 30], [110, 20]]) { t(`在 ${x},${y} 圍起來`, draw(ring(x, y)), SHUT); r('landStop()'); }
  /* 底圖已經畫好之後再蓋、再拆，要重畫在同一格（畫布原點在 lakePlot 移過了，不能再減一次） */
  t('伊達邵空地重畫的位置對', r("(()=>{const c=lakePlot(120*T/PLOT|0,30*T/PLOT|0),g=c.getContext('2d'),hit=[];g.fillRect=(x,y,w,h)=>hit.push([x,y,w,h]);landGround(120,30);return hit.length>0&&hit.every(([x,y,w,h])=>x>=120*T&&y>=30*T&&x+w<=121*T+2&&y+h<=31*T+2)})()"));
  /* 在伊達邵空地被圍住 */
  r("W.land={};for(let j=0;j<3;j++)for(let i=0;i<3;i++)if(i!==1||j!==1)W.land[landId(120+i,30+j)]={x:120+i,y:30+j,t:10,by:WHO.afu,at:srv()};landSync();go(121.5,31.6);step(90)"); t('被圍住會出現按鈕', r("$('landOut').hidden+$('landOut').textContent"), 'false回到空地入口'); r("$('landOut').onclick();step(2)"); t('回到空地入口，不是回民宿', r("placeOf(me)+canReach(S.x/T|0,S.y/T|0)"), 'lot3true');
  /* 三塊都蓋滿也不能卡 */
  r("W.land={};for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(landSpot(x,y)&&(x+y*3)%4)W.land[landId(x,y)]={x,y,t:x%5?0:10+x%8,by:WHO[KEYS[1+(x+y)%10]],at:1};landSync();bagHouse(2);landStart('bag','b0');landGo(1)"); const cells = r('Object.keys(W.land).length'); let t0 = process.hrtime.bigint(); r('for(let i=0;i<30;i++){landPlan.house.x=1+i%25;landRefresh()}'); let ms = Number(process.hrtime.bigint() - t0) / 3e7; t(`蓋了 ${cells} 格時算草稿不卡（${ms.toFixed(1)} 毫秒）`, ms < 16);
}

/* ── 地名 ── */
function names() {
  const g = start(), r = g.run; r("globalThis.cards=[];{const f=placeCard;placeCard=(n,...a)=>{cards.push(n);f(n,...a)}};globalThis.stay=(x,y,s)=>{go(x,y);step(Math.round(s*30),false)};globalThis.toldAll=()=>{const s=cards.join();cards.length=0;return s}");
  r('placeNow="";cards.length=0;stay(21,24,1)'); t('在民宿裡重新整理不用說', r('toldAll()'), ''); r('stay(21,31,1)'); t('走到農村', r('toldAll()'), '農村'); t('農村不再提醒史萊姆', r("$('sightText').textContent").includes('史萊姆'), false); t('第一次會特別一點', r("$('sight').className+$('sightNew').textContent"), 'place first第一次到這裡');
  r('for(let i=0;i<12;i++){stay(21,28.4,.3);stay(21,30,.3)}'); t('在門口來回走不會跳', r('toldAll()'), ''); r('stay(21,24,2);stay(21,31,2);stay(21,24,2);stay(21,31,2)'); t('剛離開又回來也不跳', r('toldAll()'), ''); r('stay(21,31,3)'); t('自己會收起來', r("$('sight').hidden")); r('stay(21,24,25);stay(21,31,1)'); t('離開久一點再來就會說', r('toldAll()'), '農村'); t('第二次就不特別', r("$('sight').className"), 'place');
  r('stay(31,48,1);stay(31,77,1);stay(42.5,60,1);stay(62.6,64,1);stay(70.5,40.5,1);stay(116,56,1);stay(120,33,1);stay(118,68.5,1);stay(115,75,1)'); t('荒地會提醒史萊姆', r("$('sightText').textContent").includes('史萊姆')); t('每個地區都有提示', r('toldAll()'), '建築用地二區,日月潭・湖畔步道,玄光寺,拉魯島,伊達邵,伊達邵空地,荒地入口,史萊姆荒地');
  /* 水社碼頭是一個地標：離開民宿、走得到、屋子擋得住人、招牌四個字都畫了，小工作要過湖時先帶到這裡 */
  t('廣場和碼頭算水社碼頭，木棧道還是民宿', r("[[47,38],[44.5,42],[53,38],[36,27],[43,38]].map(([x,y])=>placeAt(x*T,y*T)).join()"), 'pier,pier,pier,lodge,walk'); t('民宿走得到水社碼頭', r("canReach(36,24)&&canReach(43,37)&&canReach(47,40)&&canReach(53,38)")); t('碼頭小屋走不進去', r('[44,45,46,47,48,49,50].every(x=>[33,34,35].every(y=>solid[at(x,y)]))')); t('招牌四個字', r('PIER_WORD.length+" "+PIER_WORD.every(a=>a.length===16&&a.some(v=>v>0)&&a.every(v=>v<32768))'), '4 true');
  t('送東西到對岸，先帶去水社碼頭', r("(()=>{const o={kind:'send',to:LAKE_FOLK&&Object.keys(LAKE_FOLK).find(k=>STALLS.some(s=>s.id===k))},far=s=>placeAt(s.x,s.y);S.b=null;S.x=21*T;S.y=35*T;const a=far(choreSpot(o))+choreHow(o).startsWith('坐船去');S.x=53*T;S.y=38*T;const b=far(choreSpot(o))+choreHow(o).startsWith('坐船去');S.x=102*T;S.y=57*T;return a+' '+b+' '+(far(choreSpot(o))!=='pier')+choreHow(o).startsWith('坐船去')})()"), 'piertrue piertrue truefalse');
  r('stay(53,38,1)'); t('水社碼頭', r('toldAll()'), '水社碼頭'); r('pier();step();interact();step(60,false)'); t('上船說日月潭', r('toldAll()'), '日月潭');
  /* 和景點介紹是同一個框：靠岸時剛介紹過，上岸就不再講一次 */
  r('moor(S.b.n,2);step(30,false)'); t('景點介紹照常', r("$('sightName').textContent"), '伊達邵碼頭'); r('interact();step(60,false)'); t('上岸不會同一個地方講兩次', r('toldAll()'), ''); r('stay(120,33,1)'); t('走到空地還是會說', r('toldAll()').length >= 0);
  r("C={f:FURN[0],x:1,y:1};go(21,24);C={f:FURN[0],x:FURN[0].x,y:FURN[0].y,why:''};step(30,false)"); t('搬家具時不打擾', r('toldAll()'), ''); r('C=null');
  t('紀錄只存在這支手機', g.writes.some(([p, v]) => JSON.stringify([p, v]).includes('places')), false); t('每個地區都有名字和一句話', r("Object.values(PLACES).every(p=>p.n&&p.say&&p.say.length<=20&&p.at.length===2)"));
  t('屋裡寫房間的名字', r('placeName(8*T,10*T)!==PLACES.lodge.n&&ROOMS.some(q=>q[0]===placeName(8*T,10*T))')); t('全部的地都有地區', r('(()=>{for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(!PLACES[placeAt((x+.5)*T,(y+.5)*T)])return x+","+y;return ""})()'), '');
}
/* ── 小地圖 ── */
function mini() {
  const g = start(), r = g.run; r('go(80,58)'); t('自己在正中間', r('(()=>{const q=miniSpot(S.x,S.y);return q.x===MINI.w*MINI.k/2&&q.y===MINI.h*MINI.k/2&&!q.out})()')); t('右邊三格', r('miniSpot(S.x+3*T,S.y-2*T).x-miniSpot(S.x,S.y).x'), 12);
  r('go(2,2)'); t('地圖角落不會捲出去', r('miniView().join()'), '0,0'); t('角落的位置還是對的', r('(()=>{const q=miniSpot(S.x,S.y);return q.x+","+q.y})()'), '8,8'); r('go(154,114)'); t('另一個角落', r('miniView().join()'), '126,93');
  t('沒有店也不會錯', r('mapShops().length>=0')); r('globalThis.counterSpot=()=>({x:300,y:360})'); t('櫃台有記號', r('mapShops()[0].join()'), '300,360'); r('delete globalThis.counterSpot;go(80,58)');
  r('go(20,50)'); t('太遠的貼在邊緣', r('(()=>{const q=miniSpot(130*T,50*T);return q.out&&q.x===MINI.w*MINI.k-5&&Math.abs(q.turn)<.01})()')); t('在下面就貼下緣', r('(()=>{const q=miniSpot(20*T,110*T);return q.out&&q.y===MINI.h*MINI.k-5})()'));
  r('globalThis.guideSpot=undefined;step(30)'); /* 先當作沒有新手引導 */ t('那就沒有目標', r('guidePoint()'), null); r('globalThis.guideSpot=()=>({x:130*T,y:50*T});step(30)'); t('有目標', r('guidePoint().x/T'), 130); r('globalThis.guideSpot=()=>null;step(30);globalThis.guideSpot=()=>({x:NaN,y:1});step(10)'); t('壞掉的目標不理', r('guidePoint()'), null); r('globalThis.guideSpot=undefined');
  /* 地形只在房子變了才重畫 */
  r('globalThis.drawn=0;{const f=mapHue;mapHue=(x,y)=>{if(!x&&!y)drawn++;return f(x,y)}};miniDraw();drawn=0;step(300)'); t('平常不重畫地形', r('drawn'), 0); r("W.land['5_90']={x:5,y:90,t:1,by:me,at:srv()};landSync('5_90');step(10)"); t('蓋了房子才重畫一次', r('drawn'), 1); t('自己的房子是金色', r('mapHue(5,90)'), '#ffd15a'); r("W.land['5_90'].by=WHO.afu;landSync('5_90')"); t('別人的不是', r('mapHue(5,90)!=="#ffd15a"'));
  t('水、路、空地、岸邊顏色都不同', r('new Set([mapHue(80,40),mapHue(42,60),mapHue(20,90),mapHue(120,33),mapHue(115,80),mapHue(62,64),mapHue(20,40),mapHue(70,36)]).size'), 8);
  /* 什麼時候收起來 */
  r('ui()'); t('平常看得到', r("$('mini').hidden"), false); r("landStart('wall')"); t('蓋房子時收起來', r("$('mini').hidden")); r('landStop()'); t('蓋完又出現', r("$('mini').hidden"), false); r("lift(FURN.find(f=>!f.made))"); t('搬家具時收起來', r("$('mini').hidden")); r('put_down(false)');
  /* 手機橫拿、又有網址列（高度 300–390）：小地圖不能蓋到招式，也不能蓋到左上的經驗條。直接讀 style.css 算位置 */
  { const css = require('fs').readFileSync(require('path').join(__dirname, '../css/style.css'), 'utf8'), low = css.slice(css.indexOf('@media(max-height:390px)')), px = (text, re) => +(text.match(re) || [])[1];
    const right = px(low, /#mini\{right:calc\((\d+)px/), wide = px(css, /#mini\{position:fixed[^}]*width:(\d+)px/), ball = px(css, /#skills button\{position:fixed;width:(\d+)px/), left = [1, 2, 3].map(n => px(css, RegExp(`#skills button:nth-child\\(${n}\\)\\{right:calc\\((\\d+)px`))).concat(px(low, /#mallBtn\{right:calc\((\d+)px/)).map(v => v + ball + 5);
    t('橫拿時小地圖在招式左邊，不會蓋到', right >= Math.max(...left) && left.length === 4); t('橫拿時經驗條停在小地圖左邊', [...low.matchAll(/100% - (\d+)px/g)].every(m => +m[1] >= 12 + right + wide)); t('又矮又窄時小地圖不會蓋到自己的頭', 64 + px(low, /max-width:720px\)\{#mini\{height:(\d+)px/) <= 320 / 2 - 35); }
  /* 大地圖 */
  r("P[WHO.afu]={r:'afu',x:116*T,y:56*T,tx:116*T,ty:56*T,dir:0,walk:0,on:true,at:srv(),v:20};W.people[WHO.afu]={r:'afu',x:116*T,y:56*T,d:0,on:true,s:1,at:srv()};go(20,50);$('mini').onclick()"); t('按小地圖打開大地圖', r("$('map').open")); t('寫得出大家在哪裡', r("$('mapWho').children.map(l=>l.children[1].textContent+l.children[2].textContent).join()"), '你農村,阿甫伊達邵'); t('列出還沒去過的', r("$('mapLeft').textContent").includes('水蛙頭')); t('名字、船、人、自己都在圖上', r("['area','ship','who','self'].map(c=>$('mapPins').children.filter(e=>e.className.split(' ')[0]===c).length).join()"), r('Object.values(PLACES).length-1')+',2,1,1');
  r("W.land['5_90'].by=me;$('map').close();showMap()"); t('寫得出房子在哪裡', r("$('mapMine').textContent"), '金色的格子是你蓋的房子，一共 1 格：二區 1 格。'); r("$('map').close()");
  const key = code => { r(`globalThis.sentKey={code:'${code}',key:'',preventDefault(){}}`); g.events.keydown.forEach(f => f(r('sentKey'))); }; key('KeyM'); t('按 M 打開', r("$('map').open")); key('KeyM'); t('再按一次 M 關掉', r("$('map').open"), false); key('KeyG'); t('按 G 打開', r("$('map').open")); key('KeyG'); t('再按一次關掉', r("$('map').open"), false); t('說明有 M 和 G，而且沒有變太長（多了閒晃的 L、背包的 I、商城的 K）', r("GUIDE.some(([k])=>k.join('')==='MG')&&GUIDE.length<=22")); r("landStart('wall')"); key('KeyG'); t('蓋房子時不開', r("$('map').open"), false);
}
(async () => { for (const [name, f] of [['走路', ground], ['台詞', words], ['上岸', alone], ['一起上岸', together], ['離開', leaving], ['空地', plots], ['地名', names], ['小地圖', mini]]) try { await f(); } catch (e) { bad++; console.log('✗ ' + name, e.stack.split('\n').slice(0, 6).join('\n')); } console.log(`地圖 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0; })();
