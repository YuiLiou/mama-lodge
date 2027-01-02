/* 每個角色實際玩一輪：聊天、跟物品聊天、打怪、放技能、被打死、買家具、退貨、開櫃檯的每一頁 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const g = load(), WHO = JSON.parse(g.run('JSON.stringify(WHO)')), LVL = JSON.parse(g.run('JSON.stringify(LVL)')), KEYS = g.run('KEYS.join()').split(','), clear = 'for(const o of[wounds,path,aura])for(const i in o)delete o[i];W.slimes={};ready=[0,0,0];';
const near = 'herd().sort((a,b)=>Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0]';
/* 這一份最久，npm test 會分成三段同時跑：PART=1 是下面這一大段，2、3 是檔案最後那些函式。不寫就全部跑 */
const PART = +process.env.PART || 0;
if (PART < 2) {
for (const k of KEYS) try {
  g.run(`${clear}join('${k}');step(5)`);
  g.run('openItem(F.sofa)'); t(k + ' 打得開物品選單', g.run("$('item').open&&$('itemActs').children.length>0")); g.run("$('item').close()");
  for (const j of KEYS) if (j !== k) { g.run(`P[WHO.${j}]??={r:'${j}',x:300,y:300,tx:300,ty:300,dir:0,walk:0,on:true,at:srv(),v:20};cues=[];for(const q of ['${k}','${j}'])hush(q);skit(WHO.${k},WHO.${j},0)`); t(`${k} 找 ${j} 有對白`, g.run('cues.length') > 1); }
  g.run('step(30)');
  g.run(`S.x=336+WX;S.y=560+WY;{const o=${near};S.x=clamp(o.x-20,WX+2*T,WX+40*T);S.y=o.y}cast()`); t(k + ' 放得出技能', g.run('ready[0]>clock')); g.run('step(60)');
  g.run(`S.z=false;hp=full();{const o=${near},m=money;strike(o,999);globalThis.gain=money-m}`); t(k + ' 打倒有錢', g.run('gain>0'));
  g.run(`${clear}step();money=100;S.z=false;safe=0;hp=1;{const r=Math.random;Math.random=()=>.999;hurt(${near});Math.random=r}`); t(k + ' 會被打死', g.run('S.z')); t(k + ' 掉一成', g.run('money'), 90);
  g.run('step(160)'); t(k + ' 會醒來', g.run('S.z'), false); t(k + ' 醒在屋裡', g.run('outdoors()'), false);
  g.run("money=5000;for(const q in TABS){tab=q;stock()}W.made={};layout();S.x=344;S.y=400;tryOut('chair',2)"); t(k + ' 可以擺', g.run('C&&C.why'), '');
  g.run('put_down(true);step(3)'); t(k + ' 買到', g.run("Object.keys(W.made).length+' '+money"), '1 ' + g.run('5000-GOODS.chair.p'));
} catch (e) { bad++; console.log('✗', k, e.stack.split('\n').slice(0, 7).join('\n')); }
/* 跟物品聊天：每件原有家具、每種商品、每個角色都聊得起來，台詞不是空的、不超過 40 字、物品和人都有說到話 */
try {
  const h = load(); h.run("join('kucha');step(2)");
  h.run(`globalThis.wrong=[];globalThis.total=0;
    for(const k of KEYS)P[WHO[k]]??={r:k,x:300,y:300,tx:300,ty:300,dir:0,walk:0,on:k!=='ange',at:srv(),v:20};
    Object.keys(GOODS).forEach((t,i)=>{W.made['mt'+i]={t,c:i%8,k:WHO[KEYS[i%11]],x:15+i%12,y:20,px:0,py:0,by:WHO[KEYS[i%11]],at:srv(),...(t==='art'?{art:'1'.repeat(256)}:{})}});
    W.items.sofa={x:19,y:8,px:19,py:7,by:WHO.mama,at:srv(),c:1};layout();
    globalThis.furn=FURN.filter(f=>!f.made);globalThis.ware=FURN.filter(f=>f.made);
    for(const f of FURN)for(const k of KEYS)for(let v=0;v<10;v++){const l=thingTalk(WHO[k],f,v,k),at=k+' '+f.n+' '+v;total++;
      if(!['i','p'].every(w=>l.some(q=>q[0]===w)))wrong.push(at+' 有一邊沒說話');
      for(const[,s]of l)if(!s.trim()||s.length>40||/[{}]|undefined|(?<!其)他|她/.test(s))wrong.push(at+'：'+s)}`);
  t('物品台詞', h.run('wrong.slice(0,5).join()'), ''); t('原有家具 28 件', h.run('furn.length'), 28); t('每種商品', h.run('ware.length===Object.keys(GOODS).length'));
  t('家具至少 2 段', h.run('furn.every(f=>THING_TALK[f.id].length>=2&&THING_TALK[f.id].length<=4)')); t('商品有台詞', h.run('ware.every(f=>GOODS_TALK[f.t].length>=1&&GOODS_TALK[f.t].length<=4)'));
  t('專屬家具遇到主人', h.run('Object.keys(GOODS).filter(t=>GOODS[t].own).every(t=>OWNER_TALK[t]&&thingFan(WHO[GOODS[t].own],ware.find(f=>f.t===t),GOODS[t].own))'));
  t('合得來的組合都存在', h.run("Object.keys(FAN_TALK).every(q=>CAST[q.split(' ')[0]]&&furn.some(f=>f.id===q.split(' ')[1]))"));
  t('遇到商品的專屬段落都存在', h.run("Object.keys(GOODS_FAN).every(q=>{const[r,t]=q.split(' ');return CAST[r]&&GOODS[t]&&!GOODS[t].own&&thingFan(WHO[r],ware.find(f=>f.t===t),r)===GOODS_FAN[q]})"));
  t('電玩和相機', h.run("['switch','psfive','camera'].map(t=>[GOODS[t].n,GOODS[t].p>=320&&GOODS[t].p<=480,GOODS[t].w<=2&&GOODS[t].d===1,/^[a-z]{1,12}$/.test(t),GOODS_TALK[t].length>=2,KEYS.some(r=>GOODS_FAN[r+' '+t])].join('/')).join()"), ['Switch', 'PS5', 'Sony 相機'].map(n => n + '/true'.repeat(5)).join());
  t('同名的原有家具不會說到商品的話', h.run("KEYS.every(r=>furn.every(f=>!thingFan(WHO[r],f,r)||FAN_TALK[r+' '+f.id]))"));
  t('每個角色有四種反應', h.run("KEYS.every(k=>['sad','brag','ask','odd'].every(m=>THING_REPLY[k][m].length))"));
  /* 走一輪：第一次是第一段，之後換段，輪完從頭；中途再按就跳下一句 */
  h.run("S.x=16*16;S.y=20*16;W.items={};W.made={};layout();for(const k in P)if(k!==WHO.kucha)P[k].on=true;globalThis.seen=[];for(let i=0;i<4;i++){talkTo(F.fridge);seen.push(talked.split('.')[1][0]);cues=[]}");
  t('段落輪流', h.run('seen.join()'), '0,1,2,0'); t('傳出去的字夠短', h.run("talked.length<=24&&/^fridge\\.[0-9][a-z0-9]*$/.test(talked)"));
  h.run("talkTo(F.fridge);step(1)"); t('按鈕變成下一句', h.run("ITEM.find(q=>q.order===10).label(F.fridge)"), '下一句');
  const said = h.run("BUB['#fridge'].e.textContent"), sent = h.run('talked'); h.run('talkTo(F.fridge);step(1)');
  t('再按跳到下一句', h.run("BUB[WHO.kucha].until>clock&&BUB['#fridge'].until<=clock") && said !== ''); t('跳句不會重新傳', h.run('talked'), sent);
  h.run("$('item').open=true;globalThis.left=cues.length;step(300)"); t('開著選單會暫停', h.run('cues.length===left&&left>0')); h.run("$('item').open=false;step(600)"); t('會聊完', h.run('cues.length'), 0);
  /* 物品中途消失、被收起來、被自己拿起來 */
  for (const [name, code] of [['被退掉', 'delete W.made.mx;layout()'], ['被收起來', 'FURN.splice(FURN.indexOf(F.mx),1)'], ['被拿起來', 'lift(F.mx)']]) {
    h.run("W.made.mx={t:'chair',c:0,k:WHO.mama,x:20,y:21,px:20,py:21,by:WHO.mama,at:srv()};layout();talkTo(F.mx);step(3)"); const on = h.run('cues.length>0');
    h.run(code + ';step(3)'); t(name + '就停止對話', on && h.run("cues.length===0&&!BUB['#mx']")); h.run("put_down(false);chatter(WHO.mama,{id:'mx',n:'椅子',made:true,t:'chair'},0);step(3)"); }
  /* 別人在聊：收到就演同一段，只演一次；亂寫的代號不會壞掉 */
  h.run("cues=[];W.people[WHO.mama]={x:80,y:90,d:0,on:true,s:1,at:srv(),e:'sofa.0aa'};crowd(WHO.mama)"); t('進門時不重播', h.run('cues.length'), 0);
  h.run("W.people[WHO.mama]={...W.people[WHO.mama],e:'fridge.1bb'};crowd(WHO.mama)"); t('看得到別人和物品聊天', h.run("cues.map(q=>q.k+q.text).join()===thingTalk(WHO.mama,F.fridge,1).map(([w,s])=>(w==='i'?'#fridge':WHO.mama)+s).join()"));
  h.run("globalThis.left=cues.length;crowd(WHO.mama)"); t('同一段不重播', h.run('cues.length===left'));
  for (const e of ['nothing.0aa', 'constructor.1aa', 'fridge.xx', 'fridge', '']) h.run(`W.people[WHO.mama]={...W.people[WHO.mama],e:'${e}'};crowd(WHO.mama);step(2)`);
  /* 一個人同時只在一段對話裡；頻道發言會打斷；聊完物品還能跟人聊 */
  h.run("cues=[];talkTo(F.tv);step(2);chatter(WHO.mama,F.fridge,0)"); t('兩組可以同時聊', h.run("cues.some(q=>q.k==='#tv'||q.o==='#tv')&&cues.some(q=>q.k==='#fridge'||q.o==='#fridge')"));
  h.run("greet(WHO.mama);step(2)"); t('改跟人聊', h.run("cues.length>0&&cues.every(q=>q.k[0]!=='#'&&q.o[0]!=='#')"));
  h.run("talkTo(F.tv);step(2)"); t('再改跟物品聊', h.run("cues.length>0&&cues.every(q=>[q.k,q.o].includes('#tv'))"));
  h.run("W.chat.c1={k:WHO.kucha,text:'大家好',at:srv()};heard('c1')"); t('頻道發言打斷', h.run("cues.length===0&&BUB['#tv'].until<=clock&&BUB[WHO.kucha].e.textContent==='大家好'"));
  h.run("W.made.mx={t:'chair',c:1,k:WHO.mama,x:20,y:21,px:0,py:0,by:WHO.mama,at:srv()};layout()"); t('換過顏色會說，不會當成被搬過', h.run("thingHas(WHO.kucha,F.mx,7)&&!thingHas(WHO.kucha,F.mx,5)&&JSON.stringify(thingTalk(WHO.kucha,F.mx,7)).includes('紅色')"));
  /* 兩支手機看到的內容一樣 */
  const state = "W.items.tv={x:20,y:3,px:19,py:3,by:WHO.alu,at:srv(),c:2};W.made.mz={t:'bean',c:3,k:WHO.afu,x:22,y:21,px:22,py:21,by:WHO.afu,at:srv()};layout();", script = "[4,5,6,7,8].map(v=>['tv','mz'].map(id=>JSON.stringify(thingTalk(WHO.mama,F[id],v))).join()).join()";
  const put = (g, k, o) => g.run(`P[WHO.${k}]={r:'${k}',x:330,y:80,tx:330,ty:80,dir:0,walk:0,on:${o},at:srv(),v:20}`), two = load(); two.run("join('mama');step(2)");
  h.run('for(const k in P)if(P[k]!==S)delete P[k];' + state); two.run(state); for (const q of [h, two]) put(q, 'lulu', false); h.run("S.x=330+WX;S.y=500+WY"); put(two, 'kucha', true); put(h, 'mama', true);
  t('兩邊的段落一樣', h.run(script) === two.run(script)); t('知道誰在睡覺', two.run("thingTalk(WHO.mama,F.tv,8)[0][1].includes('LuLu')")); t('知道誰搬的', two.run("thingHas(WHO.mama,F.tv,5)&&JSON.stringify(thingTalk(WHO.mama,F.tv,5)).includes('阿嚕')"));
} catch (e) { bad++; console.log('✗ 物品聊天', e.stack.split('\n').slice(0, 7).join('\n')); }
/* 每人三招：解鎖、冷卻、效果、別人放的時候演得出來 */
const wide = load({ width: 1100, height: 800 }), shot = (g, slot) => g.run(`S.x=336+WX;S.y=560+WY;{const o=${near};S.x=clamp(o.x-20,WX+2*T,WX+40*T);S.y=o.y}cast(${slot})`);
for (const [size, g] of [['手機', load()], ['電腦', wide]]) { g.run('for(const k of KEYS)IMG[k]=FACE[k]=new Image'); for (const k of KEYS) try {
  const name = `${size} ${k}`; g.run(`${clear}W.levels={};join('${k}');step(5)`);
  t(name + ' 有三招', g.run(`SKILL.${k}.length===3&&SKILL.${k}.every(q=>q.length===5&&q[4])&&MOVE.${k}.length===3&&!!SPELL.${k}1&&!!SPELL.${k}2`));
  for (const slot of [1, 2]) { shot(g, slot); t(`${name} 1 級放不出第 ${slot + 1} 招`, g.run(`ready[${slot}]`), 0); }
  g.run(`W.levels[LVL.${k}]={x:60,a:0,b:0,c:0}`); shot(g, 1); shot(g, 2); t(name + ' 3 級只多一招', g.run('(ready[1]>clock)+","+ready[2]'), 'true,0');
  g.run(`${clear}W.levels[LVL.${k}]={x:9999,a:0,b:0,c:0};step(60)`);
  for (const slot of [0, 1, 2]) {
    g.run(`${clear}S.z=false;hp=full();safe=clock+99;fx.length=0`); shot(g, slot);
    t(`${name} 放得出第 ${slot + 1} 招`, g.run('ready.map(r=>r>clock).join()'), [0, 1, 2].map(i => i === slot).join()); t(`${name} 傳出第 ${slot + 1} 招`, g.run('casts%10'), slot);
    const was = g.run(`ready[${slot}]`); shot(g, slot); t(`${name} 第 ${slot + 1} 招冷卻中`, g.run(`ready[${slot}]`), was);
    shot(g, (slot + 1) % 3); t(name + ' 冷卻各自獨立', g.run('ready.filter(r=>r>clock).length'), 2);
    g.run('step(320)'); t(`${name} 血量正常`, g.run('Number.isFinite(hp)&&hp>0&&hp<=full()&&Number.isFinite(S.x+S.y)&&!block(S.x,S.y)'));
  }
  /* 別人放的：從雲端收到 q，演出來，而且不會幫別人扣史萊姆的血 */
  const j = k === 'kucha' ? 'mama' : 'kucha'; g.run(`${clear}W.levels={};perk.might=perk.haste=perk.fast=0;join('${j}');S.x=336+WX;S.y=560+WY;step(3);safe=clock+99;W.people[WHO.${k}]={x:340+WX,y:565+WY,d:2,on:true,s:1,w:0,q:10,at:srv()};crowd(WHO.${k})`);
  for (const slot of [1, 2]) { g.run(`W.people[WHO.${k}]={...W.people[WHO.${k}],q:${slot * 10 + 20 + slot},at:srv()};crowd(WHO.${k})`); t(`${name} 別人放第 ${slot + 1} 招`, g.run(`!!aura[auraId(WHO.${k},${slot})]&&aura[auraId(WHO.${k},${slot})].slot`), slot);
    g.run(`for(let i=0;i<300;i++){W.people[WHO.${k}].at=P[WHO.${k}].at=srv();step(1)}`); t(`${name} 別人的招式不算在我身上`, g.run('Object.keys(wounds).length'), 0); }
  g.run(`W.people[WHO.${k}]={...W.people[WHO.${k}],q:77};crowd(WHO.${k});step(2)`); t(name + ' 亂傳的招式不會出錯', g.run(`!aura[auraId(WHO.${k},7)]`));
} catch (e) { bad++; console.log('✗ 招式', size, k, e.stack.split('\n').slice(0, 7).join('\n')); } }
/* 冷卻：比 2026-12-26 以前短，也不能短到一直不會受傷、一直定住整群或打不死 */
{
  const g = load(), WAS = { kucha: [14, 22, 40], mama: [60, 28, 45], gage: [12, 26, 40], alu: [10, 20, 34], zirou: [16, 20, 35], ange: [16, 15, 38], huajiang: [15, 24, 45], lulu: [12, 14, 36], guagua: [18, 12, 34], jincheng: [16, 22, 32], afu: [18, 20, 36] };
  const all = JSON.parse(g.run('JSON.stringify(SKILL)')); g.run('for(const k of KEYS)IMG[k]=FACE[k]=new Image');
  t('每個角色都有核對冷卻', Object.keys(all).sort().join(), Object.keys(WAS).sort().join());
  for (const k in all) all[k].forEach(([name, cool, last, info], i) => {
    t(`${name} 比原本短`, cool < WAS[k][i]);
    const sec = Math.max(last, ...[...info.matchAll(/(\d+) 秒/g)].map(m => +m[1])); t(`${name} 冷卻至少是效果的 1.5 倍`, cool >= sec * 1.5); /* 說明寫的秒數也算，例如閃光燈愣住 2 秒 */
    /* 放出來之後，圓鈕從新的冷卻開始倒數，數完就能再放。帳號和角色不同 */
    g.run(`${clear}W.levels={[levelKey('@阿明','${k}')]:{x:9999}};join('${k}','@阿明');hp=full();safe=clock+99`); shot(g, i); t(`${name} 冷卻的秒數`, g.run(`Math.round((ready[${i}]-clock)*100)/100`), cool);
    g.run('step(1)'); t(`${name} 圓鈕倒數`, g.run(`SLOTS[${i}].t.textContent`), String(cool)); g.run(`ready[${i}]=clock+.01;step(1)`); t(`${name} 數完就能再放`, g.run(`SLOTS[${i}].t.textContent`), name);
  });
  /* 站著被圍會不會打不死在 tough.test.js */
  const left = "const left=(k,i)=>SKILL[k][i][1]*(1-trainUp(k,i,'cool',trainMost(k,i)))/Math.max(SKILL[k][i][2],...[...SKILL[k][i][3].matchAll(/(\\d+) 秒/g)].map(m=>+m[1]));", FREE = "const FREE=['戰鬥妝','烏雲打雷','無人機出動'];";
  t('練滿之後，能保護自己或定住史萊姆的招，冷卻至少是效果的 1.5 倍', g.run(`(()=>{${left}${FREE}return KEYS.flatMap(k=>SKILL[k].filter((q,i)=>!FREE.includes(q[0])&&left(k,i)<1.5)).map(q=>q[0]).join()})()`), '');
  t('只有攻擊的三招，練滿之後也不會一直開著', g.run(`(()=>{${left}${FREE}return KEYS.flatMap(k=>SKILL[k].filter((q,i)=>FREE.includes(q[0])&&left(k,i)>=1.2)).length})()`), 3);
}
/* 網路延遲：架好之後到結束前，身邊的史萊姆一刻都不能放開；結束後要放開 */
{ const g = load(), r = c => g.run(c);
  r(`for(let i=0;i<12;i++)HOMES[i]=i<4?[WILD.x+20+i%2,WILD.y+38+(i>>1)]:[-50,-50];join('afu','@阿明');W.levels[levelKey(me,'afu')]={x:xpFor(6),a:0,b:0,c:0};S.x=21*T+WX;S.y=39.5*T+WY;step(5,false);cast(1);step(5,false);globalThis.free=0;for(let i=0;i<165;i++){safe=clock+9;stir();step(1,false);if(around(80).some(o=>!(o.p.stuck&&clock<o.p.till)))free++}`);
  t('網路延遲中間不放開', r('around(80).length>0&&free'), 0); r('step(30,false)'); t('網路延遲結束就放開', r('herd().some(o=>o.p.stuck&&clock<o.p.till)'), false); }
/* 第三招的橫幅在角色腳下，不會疊到上面的欄位和小地圖（最低到 246）、右下的第三招圓鈕（從下面算 214） */
{ const g = load(); for (const [w, h] of [[375, 812], [375, 667], [390, 844]]) { g.run(`innerWidth=${w};innerHeight=${h};resize()`); t(`${w}×${h} 橫幅的位置`, g.run('cutTop()*scale>246&&(cutTop()+38)*scale<=innerHeight-214')); }
  for (const [w, h] of [[812, 375], [1100, 800]]) { g.run(`innerWidth=${w};innerHeight=${h};resize()`); t(`${w}×${h} 橫幅沒有超出畫面`, g.run('cutTop()>VH/2&&cutTop()+38<VH')); } }
/* 安哥只有「宵夜時間」會補血（專案主人要求的），火鍋是純攻擊 */
{ const g = load(); g.run(`join('ange')`); t('會補血的招式只有一招', g.run("MOVE.ange.map(m=>Object.values(m).join().includes('heal(')?1:0).join('')"), '100'); t('火鍋和老闆買單的範圍', g.run('MOVE.ange[2].r>100&&MOVE.mama[0].r>=115')); t('花醬三招的範圍都比以前大', g.run('MOVE.huajiang[0].r>75&&MOVE.huajiang[1].r>110&&MOVE.huajiang[2].r>85')); }
/* 遊覽車進站：三台並排，看得到的和撞得到的一樣寬 */
{ const g = load(), r = g.run; r("join('mama');W.levels[LVL.mama]={x:9999};S.dir=2;globalThis.bump=(dx,dy)=>{for(const i in wounds)delete wounds[i];S.x=20*T+WX;S.y=36*T+WY;slime(2);path[2]={...path[2],stuck:[S.x+dx,S.y+dy],till:clock+99};slime(2);strike(slime(2),1);wounds[2].sort={...SORT.green,hp:900};wounds[2].hp=900;ready=[0,0,0];safe=clock+99;const u0=clock;cast(2);for(let i=0;i<50;i++){stir();step(1,false)}return wounds[2].hp<900}");
  t('馬路和車子蓋住打得到的地方', r('BUS.lanes.length===3&&BUS.lanes.at(-1)+32>=BUS.half&&BUS.half>=60&&BUS.reach>=230')); t('前面近的', r('bump(60,0)')); for (const y of [-55, 55]) t('旁邊那一台也撞得到 ' + y, r(`bump(60,${y})`)); t('太遠的撞不到', r('bump(60,95)'), false); }
/* 隊友的效果只給附近的人 */
for (const [k, slot, want] of [['ange', 0, 'hp>1'], ['zirou', 1, 'might()>1'], ['huajiang', 2, 'perk.haste>clock'], ['afu', 1, 'perk.fast>clock']]) for (const [far, ok] of [[20, true], [260, false]]) {
  g.run(`${clear}W.people={};W.levels={};for(const q in perk)perk[q]=0;join('kucha');S.x=336+WX;S.y=600+WY;safe=hurtAt=clock+99;hp=1;P[WHO.${k}]={r:'${k}',x:336+${far}+WX,y:600+WY,tx:336+${far}+WX,ty:600+WY,dir:0,walk:0,on:true,at:srv(),v:20};shine(WHO.${k},${slot});step(45)`);
  t(`${k} 第 ${slot + 1} 招${ok ? '幫到' : '幫不到'}${far} 遠的隊友`, g.run(want), ok);
}
/* 快捷鍵 */
{
  const g = load(), press = (code, more = {}) => { let stop = false; for (const f of g.events.keydown) f({ code, key: '', target: { tagName: 'BODY' }, preventDefault() { stop = true; }, ...more }); for (const f of g.events.keyup) f({ code }); return stop; };
  g.run(`for(const k of KEYS)IMG[k]=FACE[k]=new Image;join('afu');W.levels[LVL.afu]={x:9999};step(5);globalThis.songs=0;toggleMusic=()=>{songs++}`);
  const go = () => { g.run(`${clear}hp=full();safe=clock+99`); g.run(`S.x=336+WX;S.y=560+WY;{const o=${near};S.x=clamp(o.x-20,WX+2*T,WX+40*T);S.y=o.y}`); }, used = () => g.run('ready.map(r=>+(r>clock)).join("")');
  for (const [code, want] of [['KeyQ', '100'], ['Digit1', '100'], ['Digit2', '010'], ['Digit3', '001'], ['Numpad1', '100'], ['Numpad2', '010'], ['Numpad3', '001']]) {
    go(); press(code); t(code + ' 放招', used(), want);
    for (const [why, more] of [['在輸入框', { target: { tagName: 'INPUT' } }], ['在文字框', { target: { tagName: 'TEXTAREA' } }], ['選字中', { isComposing: true }], ['按著 Ctrl', { ctrlKey: true }], ['按著 Cmd', { metaKey: true }], ['按著 Alt', { altKey: true }], ['一直按著', { repeat: true }]]) { go(); press(code, more); t(`${code} ${why}不放招`, used(), '000'); }
  }
  for (const [code, id] of [['KeyB', 'shop'], ['KeyI', 'bagBox'], ['KeyK', 'shop'], ['KeyJ', 'feats'], ['KeyN', 'write'], ['KeyV', 'news'], ['KeyC', 'team'], ['KeyT', 'chat'], ['KeyH', 'help']]) {
    const isOpen = () => g.run(`$('${id}').open`), box = { target: { tagName: 'INPUT' } };
    g.run('S.x=21.5*T;S.y=13.5*T');
    press(code, box); press(code, { metaKey: true }); t(code + ' 打字時不開視窗', isOpen(), false);
    t(code + ' 開視窗', press(code) && isOpen()); press(code, box); t(code + ' 打字時不關視窗', isOpen()); press(id === 'shop' ? 'KeyV' : 'KeyB'); t(code + ' 開著時不會疊別的視窗', g.run("[...'shop bagBox feats write news team chat help'.split(' ')].filter(i=>$(i).open).length"), 1);
    go(); press('Digit1'); t(code + ' 開著時不放招', used(), '000'); press(code); t(code + ' 再按一次關掉', isOpen(), false);
  }
  press('Slash', { key: '?' }); t('? 打開說明', g.run("$('help').open")); press('Slash', { key: '?' }); t('? 關掉說明', g.run("$('help').open"), false);
  press('KeyP', { target: { tagName: 'INPUT' } }); press('KeyP'); t('P 開關音樂', g.run('songs'), 1);
  g.run("$('shopBtn').disabled=true"); press('KeyB'); t('按鈕不能按時快捷鍵也不行', g.run("$('shop').open"), false);
  go(); g.run('SLOTS[1].b.on.pointerdown[0]({preventDefault(){}})'); t('按圓鈕放第二招', used(), '010');
}
/* 某一格出錯，下一格要繼續跑 */
{
  const g = load(); t('出錯後畫面繼續跑', g.run("join('mama');globalThis.asked=0;requestAnimationFrame=()=>{asked++};{const real=render;render=()=>{throw 0};try{loop(1)}catch{}render=real}asked"), 1);
}
/* 頻道的話直接留在遊戲畫面上，自己說的也看得到 */
{
  const g = load(), shows = () => g.run("$('ticker').hidden?'':$('ticker').children.map(s=>s.children[0].textContent+s.children[1]).join('／')"), hear = (id, k, text) => g.run(`W.chat.${id}={k:WHO.${k},text:'${text}',at:srv()};heard('${id}')`);
  g.run("join('mama');step()"); hear('c1', 'afu', '有人在嗎'); hear('c2', 'mama', '在'); t('別人和自己的話都在畫面上', shows(), '阿甫：有人在嗎／馬馬：在');
  for (let i = 3; i < 8; i++) hear('c' + i, 'alu', '第' + i); t('只留最近四句', shows(), '阿嚕：第4／阿嚕：第5／阿嚕：第6／阿嚕：第7');
  g.run('showChat()'); t('開著頻道時收起來', shows(), ''); g.run("$('chat').close();ui()"); t('關掉頻道後還在', shows().endsWith('第7'));
  g.run('delete W.chat.c7;log()'); t('收回的不見了', shows().includes('第7'), false); g.run('pass(16000);chatLines()'); t('過一陣子消失', shows(), '');
  hear('c8', 'afu', '<b>x</b>'); t('當成純文字', shows(), '阿甫：<b>x</b>');
  const late = load(); late.run("join('mama');W.chat={a:{k:WHO.afu,text:'剛剛說的',at:srv()-6e4},b:{k:WHO.afu,text:'昨天說的',at:srv()-9e7}};heard()"); t('進來時補看最近的', late.run("$('ticker').children.length"), 1);
}
/* 填好雲端網址後，自己電腦上試玩也不能連到大家的民宿 */
for (const [host, search, local] of [['localhost', '', true], ['127.0.0.1', '', true], ['192.168.1.5', '', true], ['172.20.10.2', '', true], ['localhost', '?cloud', false], ['yuiliou.github.io', '', false], ['172.200.1.1', '', false]])
  t(`${host}${search} ${local ? '用本機存檔' : '連到雲端'}`, load({ host, search, cloud: 'https://x.firebaseio.com' }).run("DB==='https://x.firebaseio.com'"), !local);
}
/* 靈巧：迴避率、閃開、加點、存檔。亂數固定成 0（一定閃開）或 .999（一定閃不開） */
async function dodges() {
  const g = load(), r = c => g.run(c), luck = v => r(`Math.random=()=>${v}`), saved = () => g.writes.filter(w => w[0] === 'world/levels/'+LVL.lulu).map(w => w[1]);
  t('每人都有靈巧', r('KEYS.every(k=>ABILITY[k].length===5&&Number.isInteger(ABILITY[k][3])&&ABILITY[k][3]>=0&&ABILITY[k][3]<=10&&typeof ABILITY[k][4]==="string")'));
  t('1 級迴避率', r("['lulu','gage','kucha','jincheng'].map(q=>{P[WHO[q]]={r:q};return dodgeRate(WHO[q])}).join()"), '12,10.5,7.5,1.5');
  r("W.levels[LVL.lulu]={x:2100,a:0,b:0,c:4,d:10}"); t('加點後的迴避率', r("dodgeRate(WHO.lulu)"), 36);
  r("join('lulu');S.x=336+WX;S.y=560+WY;step(3);globalThis.keep=ABILITY.lulu;ABILITY.lulu=[9,4,2,10,''];GROW.dodge.own=3.95"); t('迴避率有上限', r("dodgeRate(WHO.lulu)"), 40); t('到上限說沒有效果', r('pointGain(3)'), '');
  t('到上限的說明', r("JSON.stringify(growth().map(function f(e){return e.children?[e.textContent,e.children.map(f)]:e})).includes('迴避率最高 40%，再加沒有效果')"));
  r("GROW.dodge.own=1.5;ABILITY.lulu=keep;W.levels={}"); t('加點說明 3', r('pointGain(3)'), '迴避率 +1%');
  t('目前能力有迴避率', r("JSON.stringify(growth().map(function f(e){return e.children?[e.textContent,e.children.map(f)]:e})).includes('迴避率 12%')"));

  /* 閃開：不扣血、有 0.8 秒無敵、不重新計算離開戰鬥的時間。剛好在迴避率的邊界上算閃不開 */
  const bite = "{const o=herd()[0];hurt(o)}", ready = 'S.z=false;safe=0;hurtAt=-9;dodgedAt=-9;hp=full();fx.length=0;';
  g.writes.length = 0; luck(0); r(ready + bite); t('閃開不扣血', r('hp===full()&&hurtAt===-9')); t('飄出閃開', r("fx.map(f=>f.text).join()"), '閃開！'); t('閃開後有無敵時間', r('Math.round((safe-clock)*10)'), 8); t('閃開不傳東西', g.writes.length, 0);
  luck(.999); r(bite); t('無敵時間內不再判定', r('hp===full()&&fx.length===1')); r('clock=safe+.01;' + bite); t('無敵過了照樣會受傷', r('hp<full()&&hurtAt===clock'));
  luck(.1199); r(ready + bite); t('剛好在機率內', r('hp===full()')); luck(.12); r(ready + bite); t('剛好在機率外', r('hp<full()'));
  luck(0); r(ready + 'S.z=true;' + bite); t('死亡中不判定', r('dodgedAt===-9&&fx.length===0')); r(ready + 'safe=clock+1;' + bite); t('招式無敵時不算迴避', r('dodgedAt===-9&&fx.length===0'));
  /* 真的讓史萊姆撲過來：同一撲從頭到尾只判定一次 */
  for (const [name, v, hit] of [['閃開', 0, false], ['受傷', .999, true]]) {
    luck(v); r(`${clear}${ready}S.x=336+WX;S.y=560+WY;globalThis.tries=0;globalThis.realHurt=hurt;hurt=o=>{tries++;realHurt(o)};{const[o,...rest]=herd();for(const q of rest)freeze(q,99);const p=path[o.i];p.a=p.b=[S.x,S.y];p.on=false;p.hit=true;globalThis.one=o.i;globalThis.hop=p.h}`);
    r('for(let i=0;i<120&&path[one].h<hop+2;i++)step(1,false);hurt=realHurt'); t(name + '時同一撲只判定一次', r('tries'), 1); t(name + '時扣血', r('hurtAt>0'), hit);
  }
  /* 晉丞沒有反擊了（專案主人要的）：放招的時候照樣會受傷，撲過來的史萊姆不會自己受傷 */
  luck(.999); r(`${clear}join('jincheng');S.x=336+WX;S.y=560+WY;step(2);${ready}W.levels[LVL.jincheng]={x:9999,a:0,b:0,c:0}`); for (const i of [0, 2]) { r(`${ready}for(const q in wounds)delete wounds[q];shine(me,${i});globalThis.foe=herd()[0];foe.sort=SORT.gold;hurt(foe)`); t(`晉丞第 ${i + 1} 招不會反擊`, r('!wounds[foe.i]&&hp<full()')); } r('for(const q in aura)delete aura[q];soon.length=0;W.levels={}');
  /* 畫面：有殘影，過一下就沒有 */
  r("IMG.jincheng=new Image;globalThis.drawn=0;globalThis.realPerson=person;person=(...a)=>{drawn++;realPerson(...a)};dodgedAt=clock;ghosts(cv,0,0)"); t('有殘影', r('drawn'), 2); r('dodgedAt=clock-1;ghosts(cv,0,0)'); t('殘影會消失', r('drawn'), 2); r('person=realPerson');

  /* 四項加點 */
  r("join('lulu');mine().fly=null;mine().more=0;mine().pick=null;W.levels={[LVL.lulu]:{x:2100,a:3,b:0,c:2}}"); t('舊存檔沒有靈巧', r("gained(me,3)+' '+used(me)+' '+spare(me)+' '+dodgeRate(me)"), '0 5 9 26');
  r('hp=full()'); t('加靈巧', r('addPoint(3)')); t('只多靈巧', r('[0,1,2,3].map(i=>gained(me,i)).join()'), '3,0,2,1'); t('加靈巧不影響血量', r('hp===full()')); t('賺錢加成不變', r("smart()"), 1.45);
  r('for(let i=0;i<12;i++)addPoint(3)'); t('總共 14 點', r("gained(me,3)+' '+used(me)+' '+spare(me)"), '9 14 0');
  g.writes.length = 0; r('step(60)'); await r('0'); t('存出靈巧', JSON.stringify(saved()), '[{"x":2100,"a":3,"b":0,"c":2,"d":9}]'); t('存檔讀回', r("[0,1,2,3].map(i=>gained(me,i)).join()+' '+dodgeRate(WHO.lulu)"), '3,0,2,9 35');
  const other = load(); other.run(`join('mama');W.levels=${r('JSON.stringify(W.levels)')}`); t('別人看得到加過的靈巧', other.run("shown(WHO.lulu,3,'lulu')"), 31);
  t('重新分配四項', r('takeBack()')); t('全部收回', r("[0,1,2,3].map(i=>gained(me,i)).join()+' '+spare(me)"), '0,0,0,0 14'); r('addPoint(0)'); g.writes.length = 0; r('step(60)'); await r('0'); t('沒加靈巧就不寫出', JSON.stringify(saved()), '[{"x":2100,"a":1,"b":0,"c":0}]'); t('雲端的舊靈巧不會留著', r('gained(me,3)'), 0);
}
/* 物品換顏色、銷毀、收進倉庫 */
async function items() {
  const g = load(), go = code => g.run(`(async()=>{${code}})()`), say = () => g.run("$('toast').textContent"), last = () => g.writes.at(-1)[1];
  const labels = f => g.run(`openItem(${f});$('itemActs').children.map(b=>b.textContent).join()`);
  g.run("join('mama');step();money=100;var realCommit=commit,realPut=put;W.made.m1={t:'chair',c:1,k:WHO.mama,x:19,y:9,px:19,py:9,by:WHO.mama,at:srv()};W.made.m2={t:'chair',c:1,k:WHO.afu,x:17,y:9,px:17,py:9,by:WHO.afu,at:srv()};layout()");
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
  g.run("P[WHO.afu]={r:'afu',x:300,y:300,tx:300,ty:300,dir:0,walk:0,on:true,at:srv(),v:20,c:'sofa'}");
  await go('await dye(F.sofa,1);await stash(F.sofa)'); t('別人正在搬不能動', g.run('F.sofa.c===null&&!F.sofa.gone&&money===110')); t('說明誰在搬', say(), '阿甫正在搬沙發'); g.run("P[WHO.afu].c='m2'"); g.run('W.made.m2.k=WHO.mama;layout()'); await go('await dye(F.m2,3);await scrap(F.m2)'); t('自己的被搬走時也不能動', g.run('!!F.m2&&F.m2.c===6')); g.run("P[WHO.afu].c=''");
  g.run('dyePage(F.m2,3);delete W.made.m2;layout()'); t('選到一半不見會關掉', g.run("$('item').open"), false); t('不見會說', say(), '椅子剛剛被銷毀了');
  g.run("lift(F.tv);W.items.tv={x:19,y:3,px:19,py:3,by:WHO.afu,at:srv(),gone:true};layout()"); t('搬到一半被收起來', g.run('C'), null); t('收起來會說', say(), '電視剛剛被收進倉庫了');

  /* 倉庫 */
  await go('await dye(F.sofa,2);S.x=20.5*T;S.y=8.6*T;S.dir=3;step()'); t('沙發擋路', g.run('solid[at(20,7)]'), 1); t('面前是沙發', g.run('near&&near.id'), 'sofa');
  await go('await stash(F.sofa)'); t('收起來', g.run('F.sofa.gone&&!FURN.includes(F.sofa)')); t('記得顏色', last().gone === true && last().c, 2); t('動態寫收進倉庫', feed().includes('馬馬把沙發收進倉庫／拿出來'));
  g.run('step()'); t('不能互動', g.run('near&&near.id==="sofa"') || false, false); g.run("openItem(F.sofa)"); t('打不開選單', g.run("$('item').open"), false); g.run('joy.y=-1;step(40);joy.y=0'); t('走得過那格', g.run('S.y<7*T'));
  g.run("tab='depot';$('shelf').children=[];stock()"); t('倉庫列出兩件', g.run("$('shelf').children[1].children.length"), 2);
  g.run('takeOut(F.sofa)'); t('拿在手上', g.run('C&&C.f===F.sofa&&!C.why&&self(true).c'), 'sofa'); g.run('put_down(false)'); t('放回倉庫', g.run('!C&&F.sofa.gone'));
  g.run('takeOut(F.sofa);put_down(true)'); await go('await line'); t('擺出來了', g.run('!F.sofa.gone&&FURN.includes(F.sofa)&&F.sofa.c===2')); t('拿出來免費', g.run('money'), 90); t('存檔記得拿出來', last().gone, false); t('動態寫拿出', feed().includes('馬馬從倉庫拿出沙發'));
  await go('put=async()=>{throw 0};await stash(F.sofa);put=realPut'); t('沒存到就還原', g.run('F.sofa.gone'), false);
  await go('for(const f of BASICS)if(!f.gone)await stash(f)'); t('除了櫃檯，全部收光', g.run('FURN.map(f=>f.id).join()'), 'reception');
  g.run("step(30);for(const q in TABS){tab=q;stock()}S.y=24*T;step(30);tryOut('chair',1)"); t('收光後還能買東西', g.run('C&&C.why'), ''); g.run('put_down(false);takeOut(F.router)'); t('收光後還能拿出來', g.run('C&&C.why'), ''); g.run('put_down(true)'); await go('await line'); t('只剩兩件', g.run('FURN.map(f=>f.id).join()'), 'router,reception');
}
/* 28 件原有家具換 8 種顏色，畫出來都要不一樣 */
{
  const g = load();
  t('每件每色都不同', g.run(`(()=>{const bad=[];for(const f of BASICS){const seen=new Set();for(let c=-1;c<8;c++){let s='';const to={};if(c>=0)for(const k in DYES[f.id])to[k]=dyeShade(COLORS[c],DYES[f.id][k]);DRAW[f.id]((x,y,w,h,k)=>{s+=[x,y,w,h,to[k]||k]},f.w*T,f.h);seen.add(s)}if(seen.size!==9)bad.push(f.id)}return bad.join()})()`), '');
  t('換色表都對得到圖上的顏色', g.run(`BASICS.flatMap(f=>{const used=new Set();DRAW[f.id]((x,y,w,h,k)=>used.add(k),f.w*T,f.h);return Object.keys(DYES[f.id]).filter(k=>!used.has(k)).map(k=>f.id+k)}).join()`), '');
}
/* 升級：得經驗、升級、加點、重新分配、血量，還有存到雲端 */
async function levels() {
  const g = load(), r = c => g.run(c), saved = () => g.writes.filter(w => w[0] === 'world/levels/'+LVL.kucha).map(w => w[1]), kill = sort => r(`stir();{const o=${near};o.sort=SORT.${sort};strike(o,999)}`);
  r("join('kucha');S.x=336+WX;S.y=560+WY;step(5)");
  t('新玩家 1 級', r('levelOf(me)+" "+xpOf(me)+" "+spare(me)'), '1 0 0'); t('沒有點數不能加', r('addPoint(0)'), false);
  kill('green'); t('綠色 2 經驗', r('xpOf(me)'), 2); t('飄出經驗數字', r("fx.some(f=>f.text==='EXP +2')")); t('經驗和金錢不疊', r("Math.abs(fx.find(f=>f.text==='EXP +2').y-fx.find(f=>/^\\+\\d+$/.test(f.text)).y)>=12"));
  kill('blue'); t('藍色 4 經驗', r('xpOf(me)'), 6);
  r(`{const o=${near};W.slimes['s'+o.i]={n:o.n+1,by:WHO.mama,at:stime()};down(o.i)}`); t('沒打過的不算', r('xpOf(me)'), 6);
  t('還沒升級', r('levelOf(me)'), 1); kill('gold'); t('金色 15 經驗並升級', r('xpOf(me)+" "+levelOf(me)+" "+spare(me)'), '21 2 1'); t('有升級特效', r("fx.some(f=>f.text==='升級！Lv.2')"));
  r('step()'); t('左上角提醒加點', r("$('pointBtn').hidden+$('pointBtn').textContent"), 'false升級了！能力 1 點、技能 1 點'); t('名字有等級', r('TAG[WHO.kucha].textContent'), '茶哥 Lv.2');
  r('S.z=true;deadAt=clock;render()'); t('被打死的後綴', r('TAG[WHO.kucha].textContent'), '茶哥 Lv.2 被打死了'); r('S.z=false');
  const top = r('full()'); r('hp=full()-7'); t('加體力', r('addPoint(2)')); t('血量上限變多', r('full()') > top); t('目前血量補上差額', r('full()-hp'), 7); t('點數用完不能再加', r('addPoint(1)'), false); r('step()'); t('剩技能點', r("$('pointBtn').hidden+$('pointBtn').textContent"), 'false技能點還有 1 點'); t('用技能點', r('trainSkill(0)')); r('step()'); t('提醒消失', r("$('pointBtn').hidden"));
  t('賺錢加成不變', r("{const n=smart();W.levels[LVL.kucha]={x:24500,a:25,b:0,c:24};mine().pick=null;smart()===n}"));
  t('加的智力有算進去', r('stat(me,0)>ABILITY[roleOf(me)][0]')); t('滿級', r('levelOf(me)+" "+spare(me)'), '50 0'); r('mine().more=0'); kill('gold'); t('滿級不再累積', r('xpOf(me)'), 24500);
  for (const [lv, slot] of [[3, 1], [6, 2]]) { r(`mine().more=0;W.levels[LVL.kucha]={x:xpFor(${lv - 1})-1,a:0,b:0,c:0}`); kill('green'); t(lv + ' 級提示學會新招', r("$('toast').textContent"), `升到 ${lv} 級！體力、靈巧、技能點 +1，學會第 ${slot + 1} 招「${r(`SKILL.kucha[${slot}][0]`)}」`); }
  r('mine().more=0;W.levels[LVL.kucha]={x:24500,a:40,b:0,c:9}');
  /* 加點說明要和 moves.js 真正用到的能力一致 */
  t('招式看哪項能力', r("KEYS.filter(k=>MOVE[k].some((m,s)=>{const code=Object.values(m).join();return['INT()','STR()','VIT()'].some((f,i)=>code.includes(f)!==(BOOST[k][s]===String(i)))})).join()"), '');
  t('晉丞只要點力量', r("BOOST.jincheng+jobOf('jincheng').use"), '1-11');
  for (const [k, i, want] of [['alu', 0, ''], ['lulu', 1, ''], ['alu', 1, '揮劍傷害 +0.45，「請你出畫面」「對齊，刪掉」（6 級學會）更痛'], ['lulu', 0, '魔法彈傷害 +0.3，「闇影新星」「影遁」（3 級學會）「永夜黑洞」（6 級學會）更痛'], ['ange', 2, '血量上限 +3'], ['gage', 0, '魔法彈傷害 +0.3，「公文轟炸」「無異議通過」（6 級學會）更痛'], ['gage', 1, ''], ['kucha', 1, '射箭傷害 +0.25，「閃光燈」「最後一張」「曝光三小時」更痛'], ['kucha', 0, ''], ['afu', 1, '射箭傷害 +0.25，「無人機出動」「呼叫衛星」（6 級學會）更痛'], ['afu', 0, ''], ['zirou', 1, '匕首傷害 +0.28，「哪個才是我」（6 級學會）更痛'], ['zirou', 0, ''], ['ange', 1, '大針筒傷害 +0.72，「打一針」（3 級學會）「深夜火鍋」（6 級學會）更痛'], ['mama', 1, '彎刀傷害 +0.5，「老闆買單」「跟著旗子走」（3 級學會）「遊覽車進站」（6 級學會）更痛'], ['mama', 0, '']]) t(`${k} 加點說明 ${i}`, r(`join('${k}');pointGain(${i})`), want);
  oneStat(); grows(); broadHits();
  r("me=WHO.kucha");
  t('名單是畫面上的每個人', r("teamList();$('folk').children.length===crew().length"));
  r('hp=5'); t('重新分配', r('takeBack()')); t('點數全部回來', r('spare(me)+" "+used(me)'), '49 0'); t('最少留 1 滴血', r('hp'), 1);
  r('for(let i=0;i<9;i++)addPoint(2)'); t('重新分配不能補血', r('hp'), 5);
  r('addPoint(2)'); t('加到 10 點還可以再加', r('gained(me,2)+" "+addPoint(2)'), '10 true'); r('for(let i=0;i<39;i++)addPoint(1)'); t('總共最多 49 點', r('used(me)+" "+gained(me,1)'), '49 38'); r('takeBack();for(let i=0;i<50;i++)addPoint(1)'); t('可以全部加在同一項', r('gained(me,1)+" "+spare(me)+" "+addPoint(1)'), '49 0 false');
  /* 存檔 */
  r("mine().fly=null;mine().more=0;mine().pick=null;W.levels={};join('kucha');S.x=336+WX;S.y=560+WY"); g.writes.length = 0;
  kill('gold'); kill('gold'); r('addPoint(0)'); t('先合併再存', saved().length, 0); r('step(150)'); await r('0'); t('幾秒後存一筆', JSON.stringify(saved()), '[{"x":30,"a":1,"b":0,"c":0}]'); t('存好後不重複算', r('xpOf(me)+" "+unsaved()'), '30 false');
  r('for(const i in path)delete path[i];for(const i in wounds)delete wounds[i];W.slimes={}'); kill('green'); r("W.levels[LVL.kucha]={x:500,a:1,b:0,c:0}"); t('雲端較大時加在上面', r('xpOf(me)'), 502);
  r("globalThis.good=put;put=async()=>{throw fail('put',500)}"); await r('saveLevels()'); t('失敗不會掉經驗', r('xpOf(me)+" "+unsaved()'), '502 true');
  r('put=good'); g.writes.length = 0; r('step(200)'); await r('0'); t('失敗會重試', saved()[0]?.x, 502);
  kill('green'); g.writes.length = 0; r("auth.token='x';away()"); t('離開頁面前送出', saved()[0]?.x, 504);
  /* 送出途中先收到雲端的回音，經驗不能算兩次 */
  r("W.levels[LVL.kucha]={x:504,a:1,b:0,c:0}"); t('回音不重複算', r('xpOf(me)'), 504);
  t('能力條不超出', r("{const wide=[],real=document.createElement;document.createElement=t=>{const e=real(t);e.style={setProperty(k,v){if(k==='--v')wide.push(parseFloat(v))}};return e};W.levels[LVL.jincheng]={x:24500,a:0,b:0,c:49};bars('jincheng');bars('jincheng',BAR_TOP);document.createElement=real;wide.length===8&&wide.every(v=>v<=100)}"));
  const door = load(); t('選角色畫面正常', door.run("KEYS.every(k=>{choose(k);return levelOf(me,k)===1&&shown(me,0,k)===ABILITY[k][0]&&$('mine').children[1].textContent===ABILITY[k][4]&&$('mine').children[2].children.length===12})"));
}
/* 升級自動加體力和靈巧：不用存、不占點數、別人也看得到，換角色分開算 */
function grows() {
  for (const who of ['', '@阿明']) { const { run: r, writes } = load(), n = m => `${who || 'kucha'} ${m}`; r(`join('kucha'${who ? `,'${who}'` : ''});S.x=336+WX;S.y=560+WY`);
    const base = r('JSON.stringify([full(),dodgeRate(me),power(),stat(me,0)])'), [life, dodge, hit, wit] = JSON.parse(base); r('hp=full()-20');
    r('gainXp({sort:{xp:xpFor(1)},x:S.x,y:S.y})'); t(n('升一級'), r('levelOf(me)+" "+spare(me)+" "+used(me)'), '2 1 0'); t(n('血量上限變多'), r('full()'), life + 3); t(n('目前的血也補上差額'), r('full()-hp'), 20); t(n('迴避率變高'), r('dodgeRate(me)'), dodge + 1); t(n('攻擊不會自動變強'), r('power()===' + hit + '&&stat(me,0)===' + wit)); t(n('有提示'), r("$('toast').textContent"), '升到 2 級！體力、靈巧、技能點 +1');
    r('S.z=true;hp=0;mine().more=0;gainXp({sort:{xp:xpFor(4)},x:S.x,y:S.y})'); t(n('倒下時升級不會補血'), r('hp'), 0);
    r('S.z=false;mine().more=0;W.levels[levelKey(me,"kucha")]={x:24500,a:0,b:49,c:0}'); t(n('滿級'), r("shown(me,2,'kucha')-ABILITY.kucha[2]+' '+(shown(me,3,'kucha')-ABILITY.kucha[3])+' '+(full()-LIFE.base-LIFE.each*ABILITY.kucha[2])+' '+gained(me,2)"), '49 49 147 0');
    t(n('重新分配收不走'), r("takeBack()+' '+shown(me,2,'kucha')+' '+spare(me)"), r("true+' '+(ABILITY.kucha[2]+49)+' 49'")); t(n('沒練過的角色沒有'), r("shown(me,2,'lulu')===ABILITY.lulu[2]")); writes.length = 0; r('step(60)'); t(n('不用多存欄位'), Object.keys((writes.find(w => w[0].startsWith('world/levels/')) || [, {}])[1]).join(), 'x,a,b,c');
    t(n('畫面有寫'), r("growth().some(e=>e.textContent==='每升 1 級，體力和靈巧會自動 +1（已經 +49）')")); }
}
/* 一個角色只要點一種攻擊能力：力量和智力只有一種有用，另一種會提醒可以重新分配 */
function oneStat() {
  const fresh = (role, who) => { const { run } = load(); run(`for(const k of KEYS)IMG[k]=FACE[k]=new Image;join('${role}'${who ? `,'${who}'` : ''});globalThis.text=e=>typeof e==='string'?e:(e.textContent||'')+(e.children||[]).map(text).join('');globalThis.give=(v,q=roleOf(me))=>{W.levels[levelKey(me,q)]={x:2100,a:0,b:0,c:0,...v}}`); return run; };
  const r = fresh('kucha');
  t('沒有人同時用到力量和智力', r("KEYS.filter(k=>{const code=MOVE[k].flatMap(m=>Object.values(m)).join();return[0,1].filter(i=>jobOf(k).use===i||code.includes(['INT()','STR()'][i])).length!==1}).join()"), '');
  t('加點說明也只有一種有用', r("KEYS.filter(k=>{me=WHO[k];S=P[me]={x:0,y:0,dir:0,walk:0,c:'',r:k};return!pointGain(0)===!pointGain(1)}).join()"), '');
  /* 真的放一次招，量史萊姆每一下扣多少血：沒加點和以前一樣，力量加滿變強，智力加滿不變 */
  const hits = (k, s, who, v) => { const q = fresh(k, who); q(`for(const q in SORT)SORT[q].hp=1e6;give(${v});S.x=336+WX;S.y=560+WY;S.dir=2;safe=clock+99;globalThis.alone=()=>{for(const q of herd())if(q.i!==foe)W.slimes['s'+q.i]={n:q.n+1,by:'x',at:stime()}};{const o=herd()[0];globalThis.foe=o.i;freeze(o,99,366+WX,560+WY);path[foe].till=clock+99}alone();globalThis.all=[];globalThis.sum=0;cast(${s})`);
    q('for(let i=0;i<330;i++){safe=clock+9;stir();alone();step(1,false);const h=wounds[foe]?1e6-wounds[foe].hp:0;if(h!==sum){all.push(Math.round((h-sum)*1e3)/1e3);sum=h}}'); return q('[...new Set(all)].join()+"×"+all.length'); };
  for (const [k, s, low, high, times] of [['kucha', 0, 25, 31, 1], ['kucha', 1, 8, 11, 5], ['kucha', 2, 28, 37, 1], ['mama', 0, 8.4, 10.2, 3], ['mama', 1, 38, 50, 1], ['mama', 2, 36, 45, 1], ['ange', 2, 18, 24, 8], ['huajiang', 0, 18, 22.5, 1], ['huajiang', 2, 16, 22, 3], ['zirou', 2, 11, 14, 12], ['afu', 0, 14, 17, 8], ['afu', 2, 30, 36, 6]]) for (const who of ['', '@阿明']) { const name = `${who}${k} 第 ${s + 1} 招`;
    t(name + '沒加點的傷害不變', hits(k, s, who, '{}'), `${low}×${times}`); t(name + '加力量更痛', hits(k, s, who, '{b:10}'), `${high}×${times}`); t(name + '加智力沒有用', hits(k, s, who, '{a:10}'), `${low}×${times}`); }
  /* 加點畫面：力量寫出普通攻擊和招式，智力寫不用加；有浪費的點數才提醒 */
  for (const [k, who, hit, move] of [['kucha', '@阿明', '射箭', '閃光燈'], ['mama', '', '彎刀', '遊覽車進站'], ['zirou', '@阿明', '匕首', '哪個才是我'], ['afu', '', '射箭', '無人機出動']]) { const q = fresh(k, who), tip = i => q(`(()=>{give({});const e=growth().find(e=>e.className==='abil plus').children.filter(e=>String(e.className).startsWith('gain'))[${i}];return e.className+'｜'+e.textContent})()`);
    t(k + ' 智力不用加', tip(0), 'gain none｜對你沒有效果，不用加'); const s = tip(1); t(k + ' 力量兩種都變強', s.startsWith(`gain｜${hit}傷害 +`) && s.includes(`「${move}」`) && s.endsWith('更痛')); }
  { const q = fresh('kucha', '@阿明'), hint = v => q(`${v ? `give(${v});` : ''}growth().filter(e=>e.className==='wasted').map(e=>e.textContent).join()`), says = n => `有 ${n} 點加在沒有效果的能力上，可以免費重新分配`;
    t('沒加點不提醒', hint('{}'), ''); t('加對了不提醒', hint('{b:10,c:4}'), ''); t('體力和靈巧不算浪費', hint('{c:7,d:7}'), ''); t('智力白加了會提醒', hint('{a:9,b:5}'), says(9)); t('提醒不會幫人改點數', q("[0,1,2,3].map(i=>gained(me,i)).join()"), '9,5,0,0');
    q('takeBack()'); t('重新分配後就不見', hint(), ''); q('addPoint(0)'); t('又加錯會再出現', hint(), says(1));
    q("give({a:9,b:5});mine().pick=null;S.x=336;S.y=400;give({a:9,b:5},'lulu');changeRole('lulu')"); t('換成法師，浪費的是力量', hint(), says(5)); q("changeRole('mama')"); t('換成沒加點的角色就沒有', hint(), ''); q("changeRole('kucha')"); t('換回來又看得到', hint(), says(9));
    q('teamList()'); t('只寫在自己那一列', q("text($('folk'))").split('沒有效果的能力').length, 2); }
  { const q = fresh('lulu'); q("give({d:10});W.levels[levelKey(me,'lulu')].d=10;ABILITY.lulu[3]=30"); t('靈巧到上限也不算浪費', q("dodgeRate(me)+' '+growth().some(e=>e.className==='wasted')"), '40 false'); }
}
/* 空地：蓋房子、拆房子、換掉、付錢、封路、家具、連線 */
async function land() {
  const fresh = () => { const g = load(); g.run("for(const k of KEYS)IMG[k]=FACE[k]=new Image;join('mama');step(3);money=2000;var realCommit=commit;var press=(code,more={})=>({code,key:'',target:{tagName:'BODY'},preventDefault(){},...more})"); return g; };
  const g = fresh(), r = c => g.run(c), go = code => g.run(`(async()=>{${code}})()`), text = () => r("$('landText').children.map(e=>e.textContent).join('｜')"), say = () => r("$('toast').textContent");
  const draw = (cells, tool = 'wall') => r(`landStart('${tool}');for(const[x,y,t]of ${JSON.stringify(cells)})landPlan.cells.set(landId(x,y),{x,y,t});landRefresh()`);
  const put = (x, y, t2, by = WHO.afu) => r(`W.land['${x}_${y}']={x:${x},y:${y},t:${t2},by:'${by}',at:srv()};landSync('${x}_${y}')`);

  /* 地圖 */
  t('舊地圖不變、往南加長', r('MH===116&&LAND===46&&YARD===29&&DOOR.join()==="21,24"')); t('從大門走得到空地', r('canReach(30,78)&&canReach(1,78)&&canReach(40,114)'));
  t('代號對照沒有變', r("LAND_OF.map(k=>k[0]||'-').join('')"), 'ffffffffffwwwwwwww--dddddddd--wwwwwwwwfp'); t('樣式名稱沒有變', r('[...LAND_FLOORS,...LAND_LOOKS.map(c=>c[0])].join()'), '木地板,磁磚,紅地毯,藍地毯,木棧板,榻榻米,黑白格,草地,粉紅地毯,石板,木牆,白牆,藍牆,粉牆,綠牆,夜色,磚牆,石牆');
  t('可以蓋的格子夠多', r('{let n=0;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)n+=landSpot(x,y);n}'), 3304); t('可以蓋的都在規則範圍內', r('{let ok=true;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(landSpot(x,y)&&!(x>=1&&x<=40&&y>=78&&y<=114||x>=110&&x<=151&&y>=2&&y<=45))ok=false;ok}'));
  t('價錢', r("['floor','wall','window','door'].map(k=>LAND_KINDS[k].p).join()"), '5,8,10,30');

  /* 畫一間小屋：人在屋裡就能開始蓋 */
  r("draftHouse(0);step(60)"); t('鏡頭移到空地，人沒動', r('cam.y>LAND*T&&S.y<YARD*T&&!block(S.x,S.y)')); t('看得到總價', text().startsWith('共 25 格，199 枚')); t('有地方放', r('landPlan.why'), '');
  r("landPlan.cells.clear();draftHouse(0,10,82)"); g.writes.length = 0; await go('await landBuild()');
  t('扣錢', r('money'), 1801); t('一次寫入', g.writes.length + ' ' + g.writes.filter(w => /^world\/land\/\d+_\d+$/.test(w[0])).length, '26 25'); t('寫入的欄位', JSON.stringify(g.writes.find(w => w[0] === 'world/land/10_82')[1]), '{"x":10,"y":82,"t":10,"by":"@馬馬","at":{".sv":"timestamp"}}');
  t('牆擋路，門和地板可以走', r('solid[at(10,82)]+","+solid[at(12,86)]+","+solid[at(12,84)]+","+solid[at(11,86)]'), '1,0,0,1'); t('屋裡走得到', r('canReach(12,84)')); r('landStop()');
  r('for(let i=0;i<9;i++)step(30)'); t('畫得出來', r('landItems(cv,rect(cv),8*T,80*T).length>10'));

  /* 屋裡：沒有史萊姆、不能打、按鈕是互動 */
  r('S.x=12.5*T;S.y=84.8*T;near=null;step(2)'); t('屋裡不算戶外', r('outdoors()'), false); t('屋裡不攻擊', r('armed()'), false); t('屋裡沒人時大按鈕不是蓋房子，右下角有自己的圓按鈕', r("$('act').textContent+$('landBtn').hidden"), '靠近家具false'); t('按下去開蓋房子分頁', r("interact();const was=$('shop').open;$('landBtn').onclick();!was&&$('shop').open&&tab==='land'".replace('const was','globalThis.was').replace('!was','!was'))); t('開著選單就收起來', r("step();$('landBtn').hidden")); r("$('shop').close();$('shelf').children=[];tab='room';stock()");
  t('換地板分頁有說明', r("$('shelf').children.some(e=>e.textContent.includes('自己蓋的房子'))")); r("tab='goods'");
  r('S.y=55.9*T;step()'); t('空地的草地上也沒有史萊姆', r('outdoors()+","+prey()'), 'false,false'); r('S.x=21*T+WX;S.y=29.2*T+WY;safe=0;step()'); t('入口裡面就是荒地', r('outdoors()'));
  t('史萊姆不到入口前的空地', r('{let near=1e9;S.y=28*T+WY;S.x=21*T+WX;hp=full();for(let i=0;i<900;i++){step(1,false);for(const o of herd())near=Math.min(near,o.y)}near>=29.7*T+WY&&hp===full()&&!outdoors()}'));
  t('入口站不出咬不到的地方', r('(29.7-YARD)*T<14')); t('荒地只有北邊一個口', r('{const m=fill(new Uint8Array(MW*MH));m[at(115,70)]=m[at(116,70)]=1;const seen=reachOf(m);let n=0;for(let y=71;y<=86;y++)for(let x=96;x<=135;x++)n+=seen[at(x,y)];n}'), 0); t('走得到荒地', r('HOMES.every(([x,y])=>canReach(x,y))'));
  t('每隻的位置都是院子整塊搬過去', r('HOMES.map(h=>h.join("_")).join()'), '100_75,107_73,111_82,100_82,107_80,115_84,122_76,121_84,129_75,133_76,129_82,133_84');
  t('雪不會畫在屋裡', r(`{let bad=0;const G=new Proxy({},{get:(o,k)=>k==='fillRect'?(x,y)=>{const[a,b]=[Math.floor(x/T),Math.floor((y+78*T)/T)];if(LAND_ROOF[landAt(a,b)+1])bad++}:o[k],set:()=>true});for(const w of['snow','rain']){skyFix('night,'+w);for(let i=0;i<400;i++)skyFall(G,rect(G),0,78*T,i*.7)}skyFix();bad}`), 0);

  /* 不能蓋的地方 */
  const why = (x, y, k) => r(`landWhy(${x},${y},${k})`);
  t('院子不能蓋', why(12, 40, 0), '只能蓋在空地的草地上'); t('路不能蓋', why(30, 77, 0), '只能蓋在空地的草地上'); t('以前的一區是田，不能蓋', why(30, 60, 0) + why(5, 50, 10), '只能蓋在空地的草地上只能蓋在空地的草地上'); t('荒地不能蓋', why(110, 80, 0), '只能蓋在空地的草地上'); t('樹上不能蓋', why(15, 87, 10) + why(15, 87, 38), '這裡有樹這裡有樹'); t('樹下可以鋪地板', why(15, 87, 0), ''); t('地圖外不能蓋', why(41, 92, 0) !== '' && why(5, 75, 0) !== '');
  put(20, 92, 25); t('別人的不能蓋', why(20, 92, 10), '這是阿甫蓋的'); t('別人的門口不能擋', why(20, 93, 10), '會擋住阿甫的門口'); t('別人的門口可以鋪地板', why(20, 93, 0), '');
  r('S.x=25.5*T;S.y=92.8*T'); t('自己站著不能蓋牆', why(25, 92, 10), '你站在這裡'); t('身體碰到的格子也不行', r('S.x=25.05*T;landWhy(24,92,10)'), '你站在這裡'); t('腳下可以鋪地板', why(25, 92, 0), '');
  r('P[WHO.afu]={r:"afu",x:28.5*T,y:92.5*T,tx:0,ty:0,dir:0,walk:0,on:false,at:0,v:0};W.notes.n1={k:WHO.afu,text:"嗨",x:29,y:94,at:srv()}'); t('睡著的人也不能壓', why(28, 92, 10), '阿甫在這裡'); t('字條上不能蓋牆', why(29, 94, 10), '這裡貼了字條'); t('字條上可以鋪地板', why(29, 94, 0), ''); r('delete P[WHO.afu];W.notes={}');

  /* 封路 */
  const ring = (x, y, k = 10) => { const a = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (i !== 1 || j !== 1) a.push([x + i, y + j, k]); return a; };
  draw(ring(33, 92)); t('沒留門不能蓋', r('landPlan.why'), '圍起來會進不去，要留一個門'); t('標出進不去的格子', r('[...landPlan.bad].join()'), '34_93'); t('按鈕不能按', r("$('landOk').disabled")); await go('await landBuild()'); t('真的蓋不下去', r('landAt(33,92)'), -1);
  r("landPlan.cells.set('34_94',{x:34,y:94,t:20});landRefresh()"); t('加了門就可以', r('landPlan.why'), ''); r('landStop()');
  draw([[1, 112, 38], [2, 112, 38], [3, 112, 38], [3, 113, 38], [3, 114, 38]]); t('不能把空地的角落封起來', r('landPlan.why'), '圍起來會進不去，要留一個門'); r('landStop()');

  /* 錢不夠、付款失敗 */
  r('money=20'); draw([[5, 92, 10], [6, 92, 10], [7, 92, 10]]); t('錢不夠', r('landPlan.why').startsWith('還差 4 枚') && r("$('landOk').disabled")); await go('await landBuild()'); t('錢不夠沒有蓋', r('money+" "+landAt(5,92)'), '20 -1');
  await go('money=100;landRefresh();commit=async()=>{throw 0};await landBuild()'); t('付款失敗錢還在', r('money'), 100); t('付款失敗地上沒東西', r("landAt(5,92)+' '+solid[at(5,92)]+' '+('5_92' in W.land)"), '-1 0 false'); t('草稿還在，可以再試', r('landPlan.n'), 3); t('失敗後可以再按', r('landBusy'), false);
  await go('commit=realCommit;await landBuild()'); t('再按一次成功', r('money+" "+landAt(5,92)'), '76 10');
  /* 存檔中不能連按，也不能趁機拆掉換錢 */
  await go("let ok;commit=()=>new Promise((_,no)=>{ok=no});landPlan.cells.set('8_92',{x:8,y:92,t:20});landRefresh();const p=landBuild();landPlan.drops.add('8_92');landRefresh();await landBuild();globalThis.mid=money+' '+landPlan.drops.size;await null;await null;await null;ok();await p;commit=realCommit"); t('存檔中不能再送', r('mid'), '46 1'); t('失敗後錢剛好', r('money+" "+landAt(8,92)'), '76 -1'); r('landStop()');

  /* 換掉自己的、拆除、不能賺錢 */
  draw([[5, 92, 35]]); t('換掉等於拆舊蓋新', r('landPlan.cost'), 10 - 4); await go('await landBuild()'); t('換好了', r('money+" "+landAt(5,92)'), '70 35');
  draw([[5, 92, 35]]); t('一樣的不用錢', r('landPlan.n+" "+landPlan.cost'), '0 0'); r('landStop()');
  r("landStart('drop');landPlan.stroke={x:5,y:92};landLine(7,92)"); t('拆三格的錢', text().startsWith('共 3 格，拿回 13 枚')); t('按鈕寫拆掉', r("$('landOk').textContent"), '拆掉'); g.writes.length = 0; await go('await landBuild()'); t('拆掉退一半', r('money+" "+landAt(5,92)+" "+solid[at(6,92)]'), '83 -1 0'); t('拆掉寫成空的', g.writes.filter(w => w[0].startsWith('world/land/') && w[1] === null).length, 3);
  r("landPlan.stroke={x:20,y:92};landLine(20,92)"); t('不能拆別人的', r('landPlan.drops.size+" "+landPlan.hint'), '0 這是阿甫蓋的'); r("landPlan.drops.add('20_92')"); await go('await landBuild()'); t('硬塞也拆不了', r('landAt(20,92)+" "+money'), '25 83');
  t('任何買賣順序都不會賺', r(`{let ok=true;for(let a=0;a<40;a++)for(let b=0;b<40;b++){if(!LAND_OF[a]||!LAND_OF[b])continue;const spend=landPrice(a)+(landPrice(b)-landBack(a))-landBack(b);if(spend<=0||landBack(a)*2>landPrice(a))ok=false}ok}`));
  r('landStop()');

  /* 上限 */
  r('money=9000'); draw(Array.from({ length: 61 }, (_, i) => [1 + i % 31, 103 + (i / 31 | 0), 0])); t('一次最多 60 格', r('landPlan.why'), '一次最多 60 格'); r("landPlan.cells=new Map([...landPlan.cells].slice(0,60));landRefresh()"); t('60 格可以', r('landPlan.why'), '');
  r("landPlan.stroke={x:1,y:101};landUse('wall');landPlan.stroke={x:2,y:101};landLine(4,101)"); t('畫到 60 格就停', r('landPlan.cells.size+" "+landPlan.hint'), '60 一次最多 60 格，先蓋好再繼續'); r('landStop()');
  r(`{let n=landMine();for(let y=96;y<=105&&n<299;y++)for(let x=2;x<39&&n<299;x++)if(landSpot(x,y)&&n<299){W.land[landId(x,y)]={x,y,t:0,by:WHO.mama,at:srv()};n++}landSync()}`); draw([[5, 90, 0]]); t('第 300 格可以', r('landPlan.why'), ''); draw([[5, 90, 0], [6, 90, 0]]); t('第 301 格不行', r('landPlan.why'), '每個人最多蓋 300 格');
  r("landPlan.cells.clear();landPlan.cells.set('2_96',{x:2,y:96,t:1});landRefresh()"); t('滿了還是能換樣式', r('landPlan.why'), ''); r("landStop();for(const id in W.land)if(W.land[id].y>=96)delete W.land[id];landSync()");

  /* 家具和字條 */
  r("S.x=12.5*T;S.y=84.6*T;step();tryOut('chair',1)"); t('在自己蓋的房子裡，家具放腳邊', r('C.why===""&&C.y>82&&C.y<86')); r('aim(11,83);put_down(true)'); await go('await line'); t('家具放在蓋好的地板上', r("FURN.some(f=>f.t==='chair'&&f.x===11&&f.y===83)"));
  const at = (x, y, f = 'F.sofa') => r(`problem(${f},${x},${y})`); t('不能放草地', at(20, 97), '要放在蓋好的地板上'); {
    const yard = (k, x, y) => r(`problem(goods('${k}',GOODS.${k}.hue||0,'','new'),${x},${y})`); t('紀念品、雕像、植物、小擺飾可以直接放草地', ['boss', 'owl', 'frogtower', 'lakescreen', 'vase', 'snowman', 'tree', 'flower', 'guabao', 'drone'].map(k => yard(k, 20, 97)).join(''), ''); t('沙發、床、電器還是要地板', ['couch', 'bed', 'icebox', 'chair', 'table'].every(k => yard(k, 20, 97) === '要放在蓋好的地板上'));
    t('外面的店買的都可以', r("Object.keys(GOODS).filter(k=>GOODS[k].only&&!goods(k,0,'','new').yard).join()"), ''); t('清單沒有打錯字', r('YARD_GOODS.filter(k=>!Object.hasOwn(GOODS,k)).join()'), ''); t('院子和路上還是不行', yard('boss', 10, 40) + yard('boss', 30, 77), '要放在屋裡或空地上要放在屋裡或空地上'); t('門上不行', yard('boss', 12, 86), '門口要留空'); t('樹上不行', yard('owl', 15, 87) !== '');
    r("W.made.ya={t:'boss',c:5,k:me,x:20,y:97,px:0,py:0,by:me,at:1};layout()"); t('放了會擋路', r('solid[at(20,97)]'), 1); t('底下可以再鋪地板，不能蓋牆', r("landWhy(20,97,0)+landWhy(20,97,10)"), '這裡放著老闆的金像'); r("W.land['20_97']={x:20,y:97,t:0,by:me,at:1};landSync('20_97')"); t('底下的地板也能拆掉', r('landHeld(20,97)'), ''); r("delete W.land['20_97'];landSync('20_97')");
    r("for(const[x,y]of[[19,96],[20,96],[21,96],[19,97],[21,97],[19,98],[21,98]])W.land[landId(x,y)]={x,y,t:38,by:me,at:1};delete W.made.ya;layout();landSync()"); t('不能堵住草地上的出口', yard('boss', 20, 98), '這樣會把路堵住'); t('裡面可以放', yard('boss', 20, 97), ''); r("for(const[x,y]of[[19,96],[20,96],[21,96],[19,97],[21,97],[19,98],[21,98]])delete W.land[landId(x,y)];landSync()"); } t('不能放院子', at(10, 40), '家具要放在屋裡'); t('不能放門上', at(12, 86, 'F.umb'), '門口要留空'); t('不能擋門口', at(12, 85, 'F.umb'), '會擋住門口'); t('牆上不能放', at(10, 84, 'F.umb') !== ''); t('地墊也不能放草地', r("problem(goods('seat',0,'','x'),20,97)"), '要放在蓋好的地板上'); t('地墊可以放屋裡', r("problem(goods('seat',0,'','x'),12,85)"), '');
  t('有家具的地板不能拆', r("landStart('drop');landPlan.stroke={x:11,y:83};landLine(11,83);landPlan.drops.size+' '+landPlan.hint"), '0 上面有椅子，要先搬走'); r("landPlan.drops.add('11_83');landRefresh()"); t('硬塞也不能拆', r('landPlan.why'), '上面有椅子，要先搬走'); r('landStop()');
  t('有家具可以換地板', why(11, 83, 6), ''); t('有家具不能改成牆', why(11, 83, 10), '這裡放著椅子');
  r("$('noteText').value='我家'"); g.writes.length = 0; await go("await $('stickNote').onclick()"); t('字條貼得到空地', g.writes[0][1].y > 78 && g.writes[0][1].y < 108);

  /* 被圍住可以脫困，也不會害別人搬不了家具 */
  r("landStop();S.x=34.5*T;S.y=93.6*T;step()"); for (const [x, y, k] of ring(33, 92)) put(x, y, k); r('step(90)'); t('被圍住會出現按鈕', r("canReach(34,93)+' '+$('landOut').hidden"), 'false false'); t('別的家具還是能搬', at(19, 8), '');
  r("$('landOut').onclick();step(2)"); t('回到大門口', r('Math.floor(S.x/T)+","+Math.floor(S.y/T)+" "+canReach(21,24)+" "+$("landOut").hidden'), '21,24 true true'); r('step(120)'); t('平常沒有按鈕', r("$('landOut').hidden"));

  /* 雲端資料：壞掉的跳過、別人改了馬上看到、斷線重連 */
  r(`patch('/',{people:{},land:{'5_82':{x:5,y:82,t:11,by:WHO.afu,at:1},'6_82':{x:7,y:82,t:11,by:WHO.afu,at:1},'7_83':{x:7,y:83,t:18,by:WHO.afu,at:1},'8_83':{x:8,y:83,t:'1',by:WHO.afu,at:1},'9_83':{x:9,y:83,t:1,by:'nobody',at:1},'30_77':{x:30,y:77,t:10,by:WHO.afu,at:1},'20_60':{x:20,y:60,t:10,by:WHO.afu,at:1},'15_87':{x:15,y:87,t:10,by:WHO.afu,at:1},'5_40':{x:5,y:40,t:10,by:WHO.afu,at:1},x:3,'10_83':null,constructor:7}})`);
  t('壞掉的格子跳過', r("[...built].filter(Boolean).length+' '+landAt(5,82)"), '1 11'); t('重連後舊的不見', r('landAt(12,86)+" "+solid[at(10,82)]'), '-1 0'); r('step(3);landDeeds()');
  r("patch('/land/5_82',{x:5,y:82,t:0,by:WHO.afu,at:2})"); t('別人換掉馬上更新', r('landAt(5,82)+" "+solid[at(5,82)]'), '0 0'); r("patch('//land/5_82',null)"); t('別人拆掉馬上更新', r('landAt(5,82)'), -1);
  r("patch('/',{people:{}})"); t('沒有 land 的舊存檔照常', r('[...built].every(v=>!v)&&FURN.length===28')); r('step(3)');
  r("landStart('wall');landPlan.cells.set('5_84',{x:5,y:84,t:10});landRefresh();patch('/land/5_84',{x:5,y:84,t:10,by:WHO.afu,at:srv()});step(2)"); t('草稿的位置被別人先蓋了', r('landPlan.why'), '這是阿甫蓋的'); r('landStop()');

  /* 最近動態合併 */
  r("W.land={};for(let i=0;i<40;i++)W.land[landId(2+i%30,92+(i/30|0))]={x:2+i%30,y:92+(i/30|0),t:0,by:WHO.mama,at:srv()-i*6e4};W.land['3_102']={x:3,y:102,t:0,by:WHO.mama,at:srv()-9e7};W.land['4_102']={x:4,y:102,t:0,by:WHO.afu,at:srv()};landSync()"); t('同一陣子的合成一則', r('landDeeds().map(d=>d.t).join()'), '馬馬在空地蓋了東西（40 格）,阿甫在空地蓋了東西（1 格）,馬馬在空地蓋了東西（1 格）');
  r("$('feed').children=[];$('feedBtn').onclick();$('news').close()"); t('動態看得到', r("$('feed').children.some(l=>l.children[1].textContent==='馬馬在空地蓋了東西（40 格）')"));

  /* 操作：滑鼠拖曳、不走斜的、鍵盤、Esc、蓋房子選單 */
  const k = fresh(), q = c => k.run(c), ev = (type, id, x, y, more = '') => q(`for(const f of view.on.${type})f({pointerId:${id},pointerType:'mouse',button:0,clientX:(${x}*T-VX)*scale,clientY:(${y}*T-VY)*scale${more}})`), key = (code, d = 'keydown') => q(`globalThis.sentKey=press('${code}')`) && k.events[d].forEach(f => f(q('sentKey')));
  q("landStart('wall');step(90)"); ev('pointerdown', 1, 28.5, 82.5); ev('pointermove', 1, 31.5, 85.5); ev('pointerup', 1, 31.5, 85.5); t('拖曳畫出連著的牆', q('landPlan.n'), 7); ev('pointermove', 1, 25.5, 82.5); t('放開就不畫', q('landPlan.n'), 7);
  q("landUse('erase')"); ev('pointerdown', 1, 28.5, 82.5); ev('pointerup', 1, 28.5, 82.5); t('擦掉一格', q('landPlan.n'), 6);
  q("landUse('floor')"); ev('pointerdown', 1, 27.5, 87.5); ev('pointermove', 1, 28.5, 87.5); const was = q('cam.x'); ev('pointerdown', 2, 30.5, 87.5); t('第二根手指取消這一筆', q('landPlan.n'), 6); ev('pointermove', 2, 32.5, 87.5); t('兩指移動畫面', q('cam.x') < was); ev('pointerup', 1, 0, 0); ev('pointerup', 2, 0, 0);
  q("landStop();landStart('path');landPlan.x=20;landPlan.y=87"); key('Space'); key('ArrowRight'); key('KeyD'); key('Space', 'keyup'); key('ArrowRight'); t('鍵盤邊走邊畫', q('[...landPlan.cells.keys()].join()'), '20_87,21_87,22_87'); t('人沒有跟著走', q('keys.size'), 0); key('Digit1'); key('KeyB'); t('蓋房子時不開別的', q("$('shop').open"), false);
  key('Enter'); await k.run('Promise.resolve().then(()=>line)'); t('Enter 蓋好', q('landAt(21,87)'), 39); key('Escape'); t('Esc 離開', q('landPlan'), null);
  q("bagHouse(1);landStart('bag','b0')"); const hx = q('landPlan.house.x'); key('ArrowLeft'); t('方向鍵移動小屋', q('landPlan.house.x'), hx - 1); q("landUse('window')"); t('換工具就放回背包', q("(landPlan.house===null)+' '+landPlan.cells.size+bagIds()"), 'true 0b0'); q('landStop()');
  q("shopLand=true;tab='land';stock()"); t('蓋房子的內容', q("!TABS.land&&!$('tabs').hidden&&$('shopTitle').textContent==='蓋房子'&&$('shelf').children.length>5&&$('shelf').children.some(e=>e.children.length===Object.keys(LAND_KINDS).length)&&!$('shelf').children.some(e=>e.textContent==='一鍵小屋')")); q("landStart('wall');landKeys.wall.onclick();$('landPickList').children[1].children[6].onclick();$('landPickOk').onclick()"); t('蓋到一半可以換樣式', q("landPlan.tool+landTile('wall')+$('landPick').open"), 'wall16false'); q('landStop()');
  q("S.z=true;landStart('wall')"); t('倒下時不能蓋', q('landPlan'), null); q("S.z=false;landStart('wall');leave()"); t('被踢下線會收掉', q('landPlan'), null);
  /* 一次最多畫很多格也不能卡：600 格的空地，算一次草稿要在一格畫面的時間內 */
  const big = fresh(); big.run("{let c=0;for(let hy=0;hy<4;hy++)for(let hx=0;hx<7;hx++)for(const[a,b,k]of landHouse(0,hx,hy)){const x=2+hx*5+a,y=80+hy*6+b;if(c<600&&landSpot(x,y)){W.land[landId(x,y)]={x,y,t:k,by:WHO[KEYS[2+hx]],at:1};c++}}landSync();bagHouse(2);landStart('bag','b0')}");
  const t0 = process.hrtime.bigint(); big.run('for(let i=0;i<50;i++){landPlan.house.x=1+i%30;landRefresh()}'); t('600 格時不卡', Number(process.hrtime.bigint() - t0) / 5e7 < 8);
}
/* 藥水：買、喝、冷卻、存檔，不能把藥或錢弄丟 */
async function potions() {
  const g = load(), r = c => g.run(c), go = code => r(`(async()=>{${code}})()`), wallet = () => { const w = g.writes.filter(w => w[0] === 'world/wallet/'+WHO.kucha).at(-1); return w ? JSON.stringify(w[1]) : ''; };
  const press = code => { for (const f of g.events.keydown) f({ code, key: '', target: { tagName: 'BODY' }, preventDefault() {} }); }, state = () => r("[money,flask.h,flask.p,flaskDue.h,flaskDue.p].join(' ')"), say = () => r("$('toast').textContent"), note = () => r('potionNote.textContent');
  r("for(const k of KEYS)IMG[k]=FACE[k]=new Image;W.wallet={[WHO.kucha]:{c:100,d:'2026-12-31'}};join('kucha');step(3)"); t('舊存檔沒有藥當 0', state(), '100 0 0 0 0');
  const day = r('today'), H = r('POTION.h.p'), A = r('POTION.p.p');
  /* 買 */
  r("showShop();tab='potion';stock()"); t('藥水分頁有兩張卡', r('potionCards.length'), 2); t('寫出價錢', r("potionCards.map(c=>c.b.textContent).join()"), `買 1 瓶，${H} 枚,買 1 瓶，${A} 枚`);
  const first = go("potionCards[0].b.onclick();globalThis.mid=[money,flask.h].join(' ');await line"); await first; await r('0'); t('存好才算買到', r('mid'), `${100 - H} 0`); t('買到補藥', state(), `${100 - H} 1 0 0 0`); t('買完停在櫃檯', r("$('shop').open&&tab"), 'potion'); t('錢和藥一起存', wallet(), JSON.stringify({ c: 100 - H, d: day, h: 1, p: 0 })); t('頁面上說買到了', note().includes('現在有 1 瓶'));
  await go("await buyPotion('p')"); t('買到攻擊藥', state(), `${100 - H - A} 1 1 0 0`);
  g.writes.length = 0; r(`money=${H - 1}`); t('買不起', await go("return buyPotion('h')"), false); t('買不起不扣錢', state(), `${H - 1} 1 1 0 0`); t('說還差多少', note().includes('還差 1 枚')); t('買不起不寫雲端', g.writes.length, 0);
  r('money=1000;flask.h=0'); await go("await Promise.all(Array.from({length:30},()=>buyPotion('h')))"); t('連點最多 9 瓶', state(), `${1000 - H * 9} 9 1 0 0`); t('滿了按鈕不能按', r('potionCards[0].b.disabled&&potionCards[0].b.textContent'), '帶滿了');
  r(`money=${H * 2 + 1};flask.h=0`); await go("await Promise.all(Array.from({length:30},()=>buyPotion('h')))"); t('連點錢不會變負的', state(), '1 2 1 0 0');
  /* 付款失敗：後面排隊的那筆不能把失敗的藥也寫進去 */
  r(`money=100;flask.h=8;globalThis.realCommit=commit;commit=async()=>{throw 0}`); t('付款失敗', await go("return buyPotion('h')"), false); t('錢和瓶數還原', state(), '100 8 1 0 0'); t('頁面上說失敗', note().includes('錢已經還給你')); t('失敗後還能再買', r('potionCards[0].b.disabled'), false);
  r('flask.h=0;let miss=true;commit=async m=>{if(miss){miss=false;throw 0}return realCommit(m)}'); await go("await Promise.all([buyPotion('h'),buyPotion('p')])"); t('一筆失敗一筆成功', state(), `${100 - A} 0 2 0 0`); t('雲端也一樣', wallet(), JSON.stringify({ c: 100 - A, d: day, h: 0, p: 2 })); r('commit=realCommit');
  /* 付錢途中喝掉一瓶，離開時還要再存一次 */
  r("$('shop').close();globalThis.timer=0;globalThis.realTimeout=setTimeout;setTimeout=()=>++timer;flask.h=2;money=100;hp=5"); await go("const q=buyPotion('h');await 0;await 0;drink('h');await q"); t('付錢途中喝掉的有記到', state() + r("' '+owed"), `${100 - H} 2 2 0 0 true`); r('setTimeout=realTimeout;clearTimeout(saveT);owed=false;sipAt=0;fx.length=0');
  /* 喝補藥 */
  g.writes.length = 0; r('hp=5;flask.h=3;flask.p=3'); press('Digit4'); t('按 4 喝補藥', r("hp+' '+flask.h"), `${5 + r('full()') / 2} 2`); t('飄綠色數字', r("fx.some(f=>f.text&&f.text[0]==='+'&&f.color==='#8ee88a')")); t('有小碎片', r('fx.filter(f=>f.c).length>5')); t('不會每瓶寫一次', g.writes.length, 0); t('等著合併存檔', r('owed'));
  r("auth.token='x';away()"); t('離開前送出', wallet(), JSON.stringify({ c: r('money'), d: day, h: 2, p: 3 }));
  r('hp=5'); press('Digit4'); t('冷卻中不能喝', r("hp+' '+flask.h"), '5 2'); r('step(60)'); t('圓鈕倒數', r('SIPS[0].t.textContent'), 13);
  r('step(30*13+2);hp=5'); press('Numpad4'); t('15 秒後可以再喝', r('flask.h'), 1);
  r('sipAt=0;hp=full()'); press('Digit4'); t('滿血不浪費', r('flask.h+" "+(sipAt>clock)'), '1 false'); t('說血是滿的', say(), '血量是滿的'); r('hp=full()-1'); press('Digit4'); t('最多補到滿', r('hp===full()&&flask.h===0'));
  r('hp=5;sipAt=0'); press('Digit4'); t('沒有藥', r('hp'), 5); t('提示去商城買', say().includes('商城')); r('step()'); t('沒有藥不顯示按鈕', r('SIPS.map(e=>e.b.hidden).join()'), 'true,false');
  /* 喝攻擊藥 */
  const hit = () => r(`${clear}stir();{const o=${near};o.sort={...o.sort,hp:1e6};strike(o,100);Math.round(1e6-wounds[o.i].hp)}`); r('hp=full();safe=clock+999;S.x=336+WX;S.y=560+WY;step()'); t('平常的傷害', hit(), 100);
  press('Digit5'); t('按 5 喝攻擊藥', r('flask.p'), 2); t('傷害 1.5 倍', hit(), 150); press('Digit5'); t('連點兩下只算一瓶', r('flask.p'), 2);
  r('perk.might=clock+5'); t('和戰鬥妝合計最多 1.8 倍', hit(), 180); r('perk.might=0'); r('step(600)'); press('Digit5'); t('再喝是重新算滿', r('Math.round(perk.brew-clock)+" "+might()+" "+flask.p'), '30 1.5 1'); r('step(30*29)'); t('30 秒內都有效', hit(), 150); r('step(40)'); t('時間到就恢復', hit(), 100);
  for (const c of ['kucha', 'lulu']) { r(`me=WHO.${c};S=P[WHO.${c}]={...S}`); r('perk.brew=clock+30'); t(c + ' 的招式也變強', r('might()'), 1.5); } r("me=WHO.kucha;S=P[WHO.kucha];perk.brew=0");
  /* 不能喝的時候 */
  r('flask.h=flask.p=5;sipAt=0;gulpAt=-9;hp=5'); const both = () => { press('Digit4'); press('Digit5'); r('SIPS.forEach(e=>e.b.on.pointerdown[0]({preventDefault(){}}))'); return r("flask.h+' '+flask.p"); };
  r('S.z=true;deadAt=clock'); t('倒下不能喝', both(), '5 5'); t('倒下不能買', await go("return buyPotion('h')"), false); r('step()'); t('倒下時沒有按鈕', r("$('potions').hidden")); r('S.z=false');
  r("$('news').open=true"); t('開著視窗不能喝', both(), '5 5'); r("$('news').open=false;C={f:F.tv,x:19,y:3,why:''}"); t('搬東西不能喝', both(), '5 5'); r('C=null;playing=false'); t('還沒進門不能喝', both(), '5 5'); r('playing=true'); t('按圓鈕能喝', both(), '4 4');
  /* 存檔 */
  r("W.wallet[WHO.kucha]={c:50,d:'2026-12-31',h:4,p:9};openPurse()"); t('讀回瓶數', state(), '50 4 9 0 0');
  r("W.wallet[WHO.kucha]={c:50,d:'2026-12-31',h:-3,p:'x'};openPurse()"); t('亂寫的瓶數當 0', state(), '50 0 0 0 0');
  r("W.wallet[WHO.kucha]={c:500,d:'2026-12-31',h:4,p:2};openPurse();W.made={};layout();S.x=344;S.y=400;tryOut('chair',2);put_down(true)"); await go('await line'); t('買家具時藥還在', JSON.stringify(JSON.parse(wallet() || '{}')), JSON.stringify({ c: 500 - r('GOODS.chair.p'), d: day, h: 4, p: 2 }));
  await go('await dye(F.fridge,3)'); t('換色時藥還在', /"h":4,"p":2/.test(wallet())); r('money=100;hurtAt=0;safe=0;hp=1;S.x=336+WX;S.y=560+WY;step()'); r(`hurt(${near});save(true)`); t('被打死時藥還在', r('S.z') && /"h":4,"p":2/.test(wallet())); r('S.z=false');
  t('說明有 4 和 5', r("GUIDE.filter(([k])=>k[0]===4||k[0]===5).map(([,f])=>f()).join()"), '喝野菜補汁（補藥），剩 4 瓶,喝爆氣辣湯（攻擊藥），剩 2 瓶'); t('別人看不到藥水', /flask|brew|"h"/.test(r('JSON.stringify(self(true))')), false);
  /* 頭旁邊的小瓶子：最後 5 秒會閃，開了減少動態效果就一直亮著 */
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const calm of [false, true]) {
    const h = load({ sources: load.scripts(html).map(f => ({ f, code: fs.readFileSync(path.join(root, f), 'utf8').replace(/^const REDUCED=.*$/m, `const REDUCED=${calm};`) })) }), name = calm ? '減少動態' : '一般';
    h.run("for(const k of KEYS)IMG[k]=FACE[k]=new Image;join('mama');flask.p=flask.h=1;hp=5;drink('h');drink('p');globalThis.seen=(from,to)=>{let on=0,off=0;const end=perk.brew,was=clock;for(clock=end-from;clock<end-to;clock+=1/30){let k=0;brewMark(cv,()=>{k++},0,0);k?on++:off++}clock=was;return[on>0,off>0].join()}");
    t(name + ' 碎片', h.run('fx.some(f=>f.c)'), !calm); t(name + ' 前 25 秒一直亮', h.run('seen(30,5.1)'), 'true,false'); t(name + ' 最後 5 秒', h.run('seen(4.9,0)'), calm ? 'true,false' : 'true,true'); t(name + ' 結束就不見', h.run('seen(-.1,-2)'), 'false,true');
  }
}
/* 職業：每人都有、招式有類別、六種武器的傷害和範圍、箭不亂飛、別人攻擊只有畫面 */
function jobs() {
  const g = load(), r = c => g.run(c), want = { lulu: '法師', gage: '法師', zirou: '俠盜', alu: '劍士', jincheng: '劍士', kucha: '弓箭手', afu: '弓箭手', ange: '護士', mama: '海盜', huajiang: '海盜', guagua: '海盜' };
  r("for(const k of KEYS)IMG[k]=FACE[k]=new Image;globalThis.text=e=>typeof e==='string'?e:(e.textContent||'')+(e.children||[]).map(text).join('')");
  for (const k of KEYS) { t(k + ' 的職業', r(`jobOf('${k}').n`), want[k]); t(k + ' 三招都有類別', r(`[0,1,2].every(i=>{const q=skillKind('${k}',i);return q.n&&/^#[0-9a-f]{6}$/.test(q.c)&&KIND_ICON[q.id]})`)); }
  t('六種職業都有人', r('new Set(KEYS.map(jobOf)).size===6&&Object.keys(JOB).length===6')); t('每個職業 2～3 類，都用得到', r("Object.keys(JOB).every(j=>{const a=Object.keys(JOB[j].kinds);return a.length>=2&&a.length<=3&&a.every(q=>KEYS.some(k=>ROLE_JOB[k][0]===j&&ROLE_JOB[k].slice(1,4).includes(q)))})"));
  t('圖都是整齊的長方形', r("[...Object.values(JOB_ICON).map(a=>[a,16,16]),...Object.values(KIND_ICON).map(a=>[a,9,9])].every(([a,w,h])=>a.length===h&&a.every(s=>s.length===w))"));
  /* 站在空曠的地方，把一隻史萊姆定在 (dx,dy)，其他的趕走 */
  const setup = (k, dx, dy, dir = 2, who = k) => r(`${clear}for(const q in SORT)SORT[q].hp=Math.max(SORT[q].hp,30);bolts.length=0;held=false;for(const q in perk)perk[q]=0;W.levels={};for(const q in P)delete P[q];join('${k}',WHO['${who}']);S.x=336+WX;S.y=560+WY;S.dir=${dir};safe=clock+99;swungAt=-9;{const[o,...rest]=herd();for(const q of rest)W.slimes['s'+q.i]={n:q.n+1,by:'x',at:stime()};freeze(o,99,336+${dx}+WX,560+${dy}+WY);path[o.i].till=clock+99;globalThis.foe=o.i;globalThis.foeX=slime(o.i).x}`), lost = () => r('wounds[foe]?slime(foe).sort.hp-wounds[foe].hp:0'), near2 = (a, b) => Math.abs(a - b) < .01;
  const one = { lulu: 14, gage: 12, zirou: 8 * .95, alu: 10 * 1.5, jincheng: 7 * 1.5, kucha: 9 * .84, afu: 8 * .84, ange: 9 * 2.4, mama: 9 * 1.68, huajiang: 9 * 1.68, guagua: 13 * 1.68 };
  /* 每個角色都測兩次：本人，和別人扮成這個角色 */
  for (const k of KEYS) for (const who of [k, k === 'lulu' ? 'mama' : 'lulu']) { const name = who === k ? k : `${who} 扮 ${k}`, at = (dx, dy) => setup(k, dx, dy, 2, who);
    at(18, 0); r('swing();step(12,false)'); t(name + ' 一下的傷害', near2(lost(), one[k]), true);
    const use = r(`jobOf('${k}').use`), dmg = r(`jobOf('${k}').dmg`), base = r('power()');
    for (const i of [0, 1, 2, 3]) { r(`W.levels[levelKey(me,'${k}')]={x:2100,a:0,b:0,c:0,['abcd'[${i}]]:10}`); t(`${name} 加能力 ${i} 對攻擊`, near2(r('power()') - base, i === use ? 3 * dmg : 0), true); }
    const wait = r(`jobOf('${k}').wait`), before = r('swings'); r('swungAt=-9;swing();swing()'); t(name + ' 不能連點加快', r('swings'), (before + 1) % 1000); r(`clock=swungAt+${wait}-.02;swing()`); t(name + ' 間隔沒到', r('swings'), (before + 1) % 1000); r(`clock=swungAt+${wait}+.001;swing()`); t(name + ' 間隔到了', r('swings'), (before + 2) % 1000);
    const reach = r(`jobOf('${k}').reach`), far = r(`!!jobOf('${k}').far`);
    at(reach - 2, 0); r('swing();step(20,false)'); t(name + ' 打得到範圍內', lost() > 0); at(far ? r(`jobOf('${k}').fly+jobOf('${k}').near`) + 17 : reach + 3, 0); r('swing();step(30,false)'); t(name + ' 打不到範圍外', lost(), 0); t(name + ' 射出去的會消失', r('bolts.length'), 0);
    for (const [why, on, off] of [['倒下', 'S.z=true', 'S.z=false'], ['蓋房子', "landStart('wall')", 'landStop()'], ['搬家具', "C={f:F.tv,x:19,y:3,why:''}", 'C=null'], ['在屋裡', 'S.x=336;S.y=400', 'S.x=336+WX;S.y=560+WY'], ['在荒地入口', 'S.y=69*T', 'S.y=560+WY'], ['在農村', 'S.x=336;S.y=560', 'S.x=336+WX;S.y=560+WY']]) { at(18, 0); r(`${on};swings=5;swing();step(3,false)`); t(`${name} ${why}時不能攻擊`, r('swings+" "+bolts.length') + ' ' + lost(), '5 0 0'); r(off); }
    /* 別人攻擊：武器和飛出去的東西看得到，史萊姆不扣血，也不多傳東西 */
    const me = who === 'alu' ? 'ange' : 'alu', role = `,r:'${k}'`; setup(me, 40, 0); r(`W.people[WHO.${who}]={x:346+WX,y:560+WY,d:2,on:true,s:1,w:3,q:0,at:srv()${role}};crowd(WHO.${who})`); t(name + ' 進門時不重播攻擊', r(`P[WHO.${who}].sw===undefined&&bolts.length===0`));
    r(`W.people[WHO.${who}]={...W.people[WHO.${who}],w:4,at:srv()};crowd(WHO.${who})`); t(name + ' 看得到別人攻擊', r(`P[WHO.${who}].sw===clock&&bolts.length`), far ? 1 : 0); if (far) t(name + ' 飛出去的樣子', r('bolts[0].look'), { lulu: 'orb', gage: 'paper', kucha: 'arrow', afu: 'arrow' }[k]);
    r(`globalThis.drew=0;{const real=ARMS[ROLE_JOB.${k}[0]]||(jobOf('${k}').n==='法師'?staffC:swordC),G=new Proxy({},{get:(o,q)=>q==='drawImage'?i=>{if(i===real)drew++}:()=>{},set:()=>true});clock+=.05;slash(G,P[WHO.${who}],50,50,'${k}');clock+=.5;slash(G,P[WHO.${who}],50,50,'${k}')}`); t(name + ' 拿對武器，揮完收起來', r('drew'), 1);
    r('step(20)'); t(name + ' 別人的攻擊不扣血', lost() + r('" "+Object.keys(wounds).length'), '0 0'); r(`delete W.people[WHO.${who}];delete P[WHO.${who}]`);
    /* 按鈕、能力視窗、進門畫面 */
    at(300, 0); r('near=null;step(2)'); const hit = r(`jobOf('${k}').hit`); t(name + ' 按鈕文字', r("$('act').textContent"), hit); t(name + ' 能力視窗', r("growth().map(text).join('')").includes(`${hit}傷害 ${+one[k].toFixed(1)}，`)); t(name + ' 按鍵說明', r('GUIDE[1][1]()').includes(hit));
    t(name + ' 圓鈕念得出類別', r(`SLOTS.every((e,i)=>e.b.attrs['aria-label'].startsWith(SKILL.${k}[i][0]+'，'+skillKind('${k}',i).n)&&e.b.badge.children.length===1)`));
    t(name + ' 進門按鈕有職業', r(`text($('pick').children.find(b=>b.dataset.k==='${k}'))`), r(`CAST.${k}.n`) + want[k]); r(`choose('${k}')`); const card = r("text($('mine').children[0])"); t(name + ' 職業卡', [want[k], r(`jobOf('${k}').info`), '武器：' + r(`jobOf('${k}').arms`), ...r(`Object.values(jobOf('${k}').kinds).map(q=>q[0]).join()`).split(',')].every(s => card.includes(s)));
    t(name + ' 招式寫出類別', r(`moveList('${k}').every((e,i)=>text(e).includes(skillKind('${k}',i).n))`));
  }
  t('大家的能力都有職業', r("join('mama');teamList();$('folk').children.every(e=>Object.values(JOB).some(j=>text(e).includes(j.n)))"));
  /* 近戰的寬窄：海盜打得到正旁邊，劍士打不到，背後大家都打不到 */
  for (const [k, dx, dy, ok] of [['mama', 0, 28, true], ['alu', 0, 28, true], ['alu', -28, 0, false], ['ange', 0, 28, false], ['mama', -30, 0, false], ['zirou', -24, 0, false]]) { setup(k, dx, dy); r('S.walk=1;swing()'); t(`${k} 面向右打 ${dx},${dy}`, lost() > 0, ok); }
  punches(setup, r, lost);
  /* 箭：不進屋、不過湖、不進空地、不出地圖；玩家蓋的牆在空地上，所以也不會穿 */
  for (const k of ['kucha', 'lulu', 'gage']) for (const [x, y, dir, name] of [[344, 480, 3, '屋裡'], [560, 500, 3, '湖上'], [496, 710, 0, '空地'], [30, 560, 1, '左邊外面'], [640, 560, 2, '右邊外面']]) {
    r(`${clear}join('${k}');for(const q of herd())W.slimes['s'+q.i]={n:q.n+1,by:'x',at:stime()};bolts.length=0;S.x=${x};S.y=${y};S.dir=${dir};swungAt=-9;swing();globalThis.out=0;for(let i=0;i<30;i++){step(1,false);S.x=${x};S.y=${y};for(const b of bolts)if(boltGone(b.x,b.y))out++}`); t(`${k} 射不到${name}`, r('swings>0&&out+" "+bolts.length'), '0 0');
  }
  r(`${clear}join('kucha');S.x=336+WX;S.y=560+WY`); t('攻擊不多傳欄位', r("Object.keys(self(true)).sort().join()"), 'at,d,on,q,r,s,w,x,y');
}
/* 換角色：人和角色分開。me、錢、家具跟著人；長相、能力、招式、等級、口氣看 roleOf */
async function roles() {
  const pics = 'for(const k of KEYS)IMG[k]=FACE[k]=new Image;', indoors = 'S.x=DOOR[0]*T+8;S.y=DOOR[1]*T+10;', yard = `S.x=336+WX;S.y=560+WY;{const o=${near};S.x=clamp(o.x-20,WX+2*T,WX+40*T);S.y=o.y}`;
  const paths = g => g.writes.filter(w => w[0].startsWith('world/levels/')), say = g => g.run("$('toast').textContent");
  /* 11 個人各換 11 種角色：換得過去、打得到、三招都放得出來，畫面不出錯 */
  for (const k of KEYS) { const g = load(); g.run(pics + `join('${k}');step(3)`); for (const r of KEYS) try {
    const long = (KEYS.indexOf(k) + 1) % 11 === KEYS.indexOf(r); /* 每個角色挑一個人演完整招，其他只看前面幾格 */
    g.run(`${clear}${indoors}S.z=false;W.levels={};for(const i in growing)delete growing[i];hp=full();changeRole('${r}')`); const name = `${k} 扮 ${r}`;
    t(name + ' 換得過去', g.run('roleOf(me)+" "+me+" "+levelOf(me)'), `${r} ${WHO[k]} 1`); t(name + ' 傳出去的角色', g.run('self(true).r'), r); t(name + ' 能力', g.run(`stat(me,1)===ABILITY.${r}[1]&&full()===50+ABILITY.${r}[2]*6&&smart()===1+ABILITY.${r}[0]*.05`));
    g.run(`W.levels[levelKey(me,'${r}')]={x:2100,a:0,b:0,c:0};step(2);${yard}safe=clock+99;step(1);globalThis.was=swings;swing()`); t(name + ' 攻擊', g.run('swings!==was&&bolts.length'), ['lulu', 'gage', 'kucha', 'afu'].includes(r) ? 1 : 0); t(name + ' 名字', g.run('render();TAG[me].textContent'), g.run(`CAST.${k}.n+${k === r ? "''" : `'（'+CAST.${r}.n+'）'`}+'${k === r ? ' ' : ''}Lv.15'`));
    for (const slot of [0, 1, 2]) { g.run(`${clear}${yard}cast(${slot})`); t(`${name} 第 ${slot + 1} 招`, g.run(`ready[${slot}]>clock&&aura[auraId(me,${slot})].role`), r); g.run(`for(let i=0;i<${long ? 32 : 3};i++){safe=clock+99;step(8,false);render()}`); }
    t(name + ' 狀態正常', g.run('Number.isFinite(hp+S.x+S.y)&&hp>0&&hp<=full()&&!block(S.x,S.y)'));
  } catch (e) { bad++; console.log('✗ 換角色', k, r, e.stack.split('\n').slice(0, 7).join('\n')); } }

  /* 等級分開、舊存檔照常、換回來還在、存檔的位置 */
  {
    const g = load(), r = c => g.run(c), kill = sort => r(`${yard}{const o=${near};o.sort=SORT.${sort};strike(o,999)}step(1,false)`);
    r(`${pics}W.levels={[LVL.mama]:{x:300,a:2,b:1,c:0},[LVL.lulu]:{x:2100,a:10,b:0,c:4},mama:{x:2100,a:0,b:0,c:0},mama_lulu:{x:2100,a:0,b:0,c:0}};join('mama');step(2)`); t('讀得到自己的等級，改版前的不算', r('levelOf(me)+" "+gained(me,0)'), '6 2');
    t('換成 LuLu', r("changeRole('lulu')")); t('從 1 級開始，不受本尊影響', r("[levelOf(WHO.mama),spare(WHO.mama),levelOf(WHO.lulu,'lulu'),shown(WHO.mama,0),shown(WHO.lulu,0,'lulu')].join()"), '1,0,15,9,19'); t('有提示', say(g), '你現在是LuLu，1 級'); t('有小特效', r('fx.length>10'));
    kill('gold'); kill('gold'); r(`${indoors}addPoint(0)`); t('LuLu 練到 2 級', r('levelOf(me)+" "+xpOf(me)'), '2 30');
    /* 還沒存就換來換去：每一份都要送出，不能算到別的角色頭上 */
    g.writes.length = 0; r("changeRole('mama')"); t('換回來等級還在', r('levelOf(me)+" "+xpOf(me)+" "+gained(me,0)'), '6 300 2'); kill('green'); r(`${indoors}changeRole('afu')`); kill('blue'); r(indoors);
    t('三份各自累積', r("['mama','lulu','afu'].map(q=>xpOf(me,q)).join()"), '302,30,4'); r('step(400,false)'); await r('0');
    t('每一份都存了一筆', JSON.stringify(Object.fromEntries(paths(g).map(w => [w[0].slice(13), w[1]]))), JSON.stringify({ [LVL.mama_lulu]: { x: 30, a: 1, b: 0, c: 0 }, [LVL.mama]: { x: 302, a: 2, b: 1, c: 0 }, [LVL.mama_afu]: { x: 4, a: 0, b: 0, c: 0 } })); t('沒有多寫', paths(g).length, 3); t('LuLu 本人的等級沒有動', r('W.levels[LVL.lulu].x'), 2100);
    /* 存檔失敗會各自重試；離開頁面時全部送出 */
    r(`changeRole('mama')`); kill('green'); r(`${indoors}changeRole('lulu')`); kill('green'); r(`${indoors}changeRole('mama');globalThis.good=put;put=async()=>{throw fail('put',500)};step(200,false)`); await r('0'); await r('0');
    t('失敗不會掉經驗', r("xpOf(me)+' '+xpOf(me,'lulu')+' '+unsaved()+' '+unsaved('lulu')"), '304 32 true true'); r('put=good'); g.writes.length = 0; r('step(300,false)'); await r('0'); t('失敗後都有重試', paths(g).map(w => w[0].slice(13) + w[1].x).sort().join(), `${LVL.mama_lulu}32,${LVL.mama}304`);
    kill('green'); r(`${indoors}changeRole('lulu')`); kill('green'); r(`${indoors}changeRole('gage')`); g.writes.length = 0; r("auth.token='x';away()"); t('離開頁面時每一份都送出', paths(g).map(w => w[0].slice(13) + w[1].x).sort().join(), `${LVL.mama_lulu}34,${LVL.mama}306`);
    /* 重新整理：角色和等級都從雲端讀回來 */
    await r('0'); await r('0'); const world = r("JSON.stringify({...W,people:{[WHO.mama]:{...self(false),at:srv(),x:336,y:384},[WHO.afu]:{x:300,y:380,d:0,on:true,s:1,at:srv(),r:'mama'}}})");
    const again = async (w, k) => { const h = load(); h.run(`${pics}read=async()=>null;listen=()=>{patch('/',${w});first&&first()}`); await h.run(`enter(WHO.${k})`); h.run('step(2)'); return h; };
    const h = await again(world, 'mama'); t('重新整理後角色還在', h.run('me+" "+roleOf(me)+" "+self(true).r'), '@馬馬 gage gage'); t('重新整理後等級還在', h.run("['gage','mama','lulu','afu'].map(q=>xpOf(me,q)).join()"), '0,306,34,4'); t('別人扮我，等級是別人自己的', h.run("nameOf(WHO.afu)+levelOf(WHO.afu)"), '阿甫（馬馬）1');
    for (const bad of ["'nobody'", "'constructor'", '7', "'__proto__'", 'null']) { const h = load(); h.run(`${pics}read=async()=>null;listen=()=>{patch('/',{people:{[WHO.mama]:{x:336,y:384,d:0,on:true,s:1,at:1,r:${bad}}}});first&&first()};enter(WHO.mama)`); for (let i = 0; i < 9; i++) await h.run('0'); t(`自己的 r 是 ${bad} 時重新選角色`, h.run("doorStep+' '+playing"), 'role false'); h.run("choose('ange');$('form').onsubmit({preventDefault(){}})"); for (let i = 0; i < 9; i++) await h.run('0'); t(`${bad} 選好就進去`, h.run('playing+" "+self(true).r+" "+S.x'), 'true ange 336'); }
  }

  /* 別人的畫面：r 馬上換外觀，不認得的當作本人 */
  {
    const g = load(), r = c => g.run(c), see = more => r(`W.people[WHO.afu]={x:350,y:390,d:0,on:true,s:1,w:1,q:10,at:srv(),...${more}};crowd(WHO.afu);render();TAG[WHO.afu].textContent`); r(`${pics}join('mama');step(2)`);
    t('帳號和角色同名只寫一次', see("{r:'afu'}"), '阿甫 Lv.1'); t('有 r 就換', see("{r:'lulu'}"), '阿甫（LuLu）Lv.1'); r("W.levels[LVL.afu_lulu]={x:60,a:0,b:0,c:0};W.levels[LVL.afu]={x:2100,a:0,b:0,c:0}"); t('顯示那個角色的等級', see("{r:'lulu'}"), '阿甫（LuLu）Lv.3');
    t('後綴照舊', see("{r:'lulu',c:'sofa'}") + see("{r:'lulu',z:true}"), '阿甫（LuLu）Lv.3 正在搬沙發阿甫（LuLu）Lv.3 被打死了');
    r('bolts.length=0'); see("{r:'lulu',w:2}"); t('扮成 LuLu 會射魔法彈', r('bolts.length'), 1); for (const q of ["'nobody'", "'constructor'", "''", '5', 'null', '{}']) t(`不認得的 r：${q}`, see(`{r:${q}}`), '阿甫（茶哥）Lv.1'); t('換回來等級還在', see("{r:'afu'}"), '阿甫 Lv.15');
    see("{r:'guagua',q:20}"); t('用新角色的招式', r('aura[auraId(WHO.afu,0)].role'), 'guagua'); see("{r:'mama',q:20}"); t('換角色時招式收掉', r('Object.keys(aura).length'), 0);
    r('S.x=340;S.y=392;teamList()'); t('名單寫出角色', r("JSON.stringify($('folk').children.map(function f(e){return e.children?[e.textContent,e.children.map(f)]:e}))").includes('阿甫（馬馬）'));
  }

  /* 兩個人同時是 LuLu、花醬、呱呱：招式和加成各算各的 */
  {
    const g = load(), r = c => g.run(c); r(`${pics}join('mama');changeRole('lulu');W.levels={[LVL.mama_lulu]:{x:2100,a:0,b:0,c:0},[LVL.alu_guagua]:{x:2100,a:0,b:0,c:0}};step(2)`);
    const alu = (role, more = '') => r(`W.people[WHO.alu]={x:S.x+10,y:S.y,d:0,on:true,s:1,w:0,q:10,at:srv(),r:'${role}'${more}};crowd(WHO.alu)`);
    r(yard + 'safe=clock+999'); alu('lulu'); r('cast(2)'); alu('lulu', ',q:22'); t('兩個黑洞同時在', r("[aura[auraId(WHO.mama,2)],aura[auraId(WHO.alu,2)]].every(u=>u&&u.role==='lulu')&&aura[auraId(WHO.mama,2)]!==aura[auraId(WHO.alu,2)]")); r('step(20)'); alu('lulu', ',q:22'); t('兩個都還在演', r('[aura[auraId(WHO.mama,2)],aura[auraId(WHO.alu,2)]].filter(u=>u.n>1).length'), 2);
    r(clear + "step(1,false);globalThis.pay0=money"); alu('lulu', ',q:32'); r('step(120)'); t('別人的黑洞不扣血、不給我錢', r("Object.keys(wounds).length+' '+(money-pay0)+' '+xpOf(me)"), '0 0 2100');
    r(clear + indoors + "changeRole('jincheng');step(1,false)"); r(yard + 'safe=0'); alu('zirou', ',q:40'); t('別人的「換一張臉」不算我的', r("glow('zirou')+' '+casting(WHO.alu,'zirou')"), 'false true'); r(`hp=full();Math.random=()=>.999;hurt(${near})`); t('照樣會受傷', r('hp<full()'));
    r(clear + indoors + "changeRole('mama')"); alu('mama', ',q:50'); t('別人的老闆買單不算我的', r("glow('mama')"), false); r(yard + 'cast(0)'); t('我自己的算', r("glow('mama')")); t('老闆買單不會讓錢加倍', r("W.slimes={};wounds[3]={n:0,hp:5,t:0,dx:0,dy:0,sort:SORT.gold,x:0,y:0};globalThis.m0=money;W.slimes.s3={n:1,by:WHO.lulu,at:stime()};down(3);money-m0===Math.round(SORT.gold.pay*smart())")); r(clear);
    const h = load(), q = c => h.run(c); q(`${pics}join('afu');step(2);W.slimes={}`); q("wounds[3]={n:0,hp:5,t:0,dx:0,dy:0,sort:SORT.gold,x:0,y:0};globalThis.m0=money;W.slimes.s3={n:1,by:WHO.mama,at:stime()};down(3)"); t('有打到的人拿得到自己的錢', q('money-m0>0')); q('globalThis.m0=money;W.slimes.s4={n:1,by:WHO.mama,at:stime()};down(4)'); t('沒打的人沒有錢', q('money-m0'), 0);
  }

  /* 對白：看角色、泡泡跟著人；兩支手機一樣，就算對方剛好在換角色 */
  {
    const a = load(), b = load(), world = "W.people={[WHO.mama]:{r:'mama',x:336,y:392,d:0,on:true,s:1,at:srv()},[WHO.afu]:{r:'afu',x:350,y:392,d:0,on:true,s:1,at:srv()},[WHO.alu]:{r:'alu',x:360,y:392,d:0,on:true,s:1,at:srv()}};crowd();"; a.run(`${pics}join('mama');${world}`); b.run(`${pics}join('alu');${world}`);
    const lines = g => g.run("cues.map(q=>q.k+':'+q.text).join('／')"), tell = () => b.run(`W.people[WHO.mama]=${a.run('JSON.stringify({...self(true),at:srv()})')};crowd(WHO.mama)`), role = (r1, r2) => { a.run(`${indoors}stopTalk(WHO.mama);met[WHO.afu]=-1;S.r='${r1}';P[WHO.afu].r='${r2}'`); tell(); b.run(`stopTalk(WHO.mama);P[WHO.afu].r='${r2}'`); };
    const wrong = [], twins = new Set(); for (const r1 of KEYS) for (const r2 of KEYS) { role(r1, r2); for (let v = 0; v < 6; v++) { a.run("stopTalk(WHO.mama);greet(WHO.afu)"); b.run("stopTalk(WHO.mama)"); tell(); const l = lines(a); if (!l || l !== lines(b)) wrong.push(`${r1} ${r2} ${v} 不一樣`); if (/undefined|她/.test(l) || a.run("cues.some(q=>q.k!==WHO.mama&&q.k!==WHO.afu)")) wrong.push(`${r1} ${r2} ${v} ${l}`); if (r1 === r2 && r1 !== 'gage' && r1 !== 'lulu' && v % 3 === 0) twins.add(l); if (r1 === r2 && ['gage', 'lulu'].includes(r1) && v % 3 === 0 && l.includes('我')) wrong.push(r1 + ' 說了我'); if (!/^.{1,24}$/.test(a.run('talked'))) wrong.push('太長 ' + a.run('talked')); } }
    t('121 種組合兩邊看到的都一樣', wrong.slice(0, 4).join('\n'), ''); t('同角色有專用的對白', twins.size, 2); t('一共四組', a.run('TWINS.length>=3&&TWINS.every(l=>l.length>2&&l.every(s=>/^[ab]:.{1,40}$/.test(s)))'));
    role('lulu', 'mama'); a.run("met[WHO.afu]=-1;greet(WHO.afu)"); t('用角色的口氣', lines(a), [...a.run("DUET['mama lulu']")].map(s => s.replace(/^b/, WHO.mama).replace(/^a/, WHO.afu)).join('／'));
    b.run("stopTalk(WHO.mama);P[WHO.afu].r='kucha'"); tell(); t('對方剛換角色也看到同一段', lines(b), lines(a)); b.run("P[WHO.afu].r='afu'"); t('最長的帳號也放得下', a.run("S.r='mama';P[WHO.afu].r='afu';stopTalk(WHO.mama);{const k='@'+'字'.repeat(10);P[k]={...P[WHO.afu]};greet(k);delete P[k]}talked.length"), 17);
    b.run("stopTalk(WHO.mama);W.people[WHO.mama]={...W.people[WHO.mama],r:'mama',e:WHO.afu+'.0zz'};crowd(WHO.mama)"); t('舊格式的對話照常', lines(b).startsWith(WHO.afu + ':') && lines(b).includes('網路密碼'));
    for (const e of ['0abzz', '0ab!!', '9abaa', ''].map(q => WHO.afu + '.' + q).concat('constructor.0ab00', '__proto__.0ab00', '@沒這個人.0ab00', 'mama.0ab00', '@.0ab00')) b.run(`W.people[WHO.mama]={...W.people[WHO.mama],e:'${e}'};crowd(WHO.mama);step(2)`);
    /* 物品 */
    a.run("stopTalk(WHO.mama);S.r='lulu';W.made.mt={t:'throne',c:1,k:WHO.lulu,x:20,y:21,px:20,py:21,by:WHO.lulu,at:srv()};W.made.mb={t:'boss',c:1,k:WHO.mama,x:23,y:21,px:23,py:21,by:WHO.mama,at:srv()};layout()"); t('扮成 LuLu 遇到王座', a.run("thingHas(me,F.mt,4)&&!thingHas(me,F.mb,4)")); b.run(`W.made=${a.run('JSON.stringify(W.made)')};layout()`);
    for (const id of ['mt', 'fridge', 'tv']) { a.run(`stopTalk(WHO.mama);talkTo(F.${id})`); b.run("stopTalk(WHO.mama)"); tell(); t('跟物品聊天兩邊一樣 ' + id, lines(b), lines(a)); } t('自己買的還是認得人', a.run("JSON.stringify(thingTalk(WHO.mama,F.mb,6))===JSON.stringify(thingTalk(WHO.mama,F.mb,6))&&STATE_TALK.buyer.some(l=>thingTalk(WHO.mama,F.mb,6)[0][1]===l[1].slice(2).replace('{p}',F.mb.p))"));
    a.run("stopTalk(WHO.mama);met[WHO.afu]=-1;P[WHO.afu].r='afu';S.r='mama';W.msgs[WHO.afu]='記得關燈';met[WHO.afu]=0;greet(WHO.afu)"); t('留言是本人的', lines(a).includes('留言：記得關燈')); a.run(`${indoors}changeRole('gage')`); t('換角色時對話停掉', a.run('cues.length'), 0);
  }

  /* 不能拿來補血、重置冷卻；荒地裡和忙的時候不能換 */
  {
    const g = load(), r = c => g.run(c), can = q => r(`changeRole('${q}')`); r(`${pics}join('jincheng');step(2)`);
    r('hp=full()/4;ready=[clock+14,clock+20,clock+30];perk.might=perk.haste=perk.fast=perk.brew=clock+20;globalThis.cd=ready.join()'); t('換得過去', can('guagua')); t('血量維持百分比', r('hp/full()'), .25); t('冷卻沿用', r('ready.join()===cd')); t('隊友的加成收掉，藥效留著', r('[perk.might,perk.haste,perk.fast].join()+" "+(perk.brew>clock)'), '0,0,0 true');
    for (const q of KEYS) can(q); can('jincheng'); t('換一圈血量不會變多', r('Math.abs(hp/full()-.25)<1e-9&&ready.join()===cd')); r('hp=full()'); can('lulu'); t('滿血還是滿血', r('hp===full()')); r('hp=.3'); can('guagua'); t('至少 1 滴', r('hp'), 1);
    /* 重新分配欠的血不能靠換角色賴掉 */
    r("W.levels={[LVL.jincheng]:{x:2100,a:0,b:0,c:10}};"); can('jincheng'); r('bloodOwed=0;hp=5;takeBack()'); t('收回體力剩 1 滴', r('hp'), 1); can('guagua'); can('jincheng'); r('for(let i=0;i<10;i++)addPoint(2)'); t('換一趟再加點也不能補血', r('Math.round(hp)'), 5);
    r(`${yard}step(1,false)`); t('荒地裡不能換', can('mama') + r('roleOf(me)'), 'falsejincheng'); t('荒地裡會說', say(g), '先離開荒地再換'); r('showRoles()'); t('荒地裡打不開選單', r("$('roles').open"), false);
    r('S.x=12*T;S.y=55*T;step(1,false)'); t('空地可以換', can('mama')); r(`${indoors}S.z=true`); t('倒下不能換', can('afu'), false); r("S.z=false;C={f:F.tv,x:19,y:3,why:''}"); t('搬東西不能換', can('afu'), false); r("C=null;landStart('wall')"); t('蓋房子不能換', can('afu'), false); r('landStop()'); t('亂寫的角色不能換', can('nobody') || can('constructor') || can('mama'), false);
    /* 正在放的招式：換了就沒有，最後那一下也不會打出來 */
    r(`${clear}changeRole('mama');W.levels={[LVL.jincheng_kucha]:{x:2100,a:0,b:0,c:0}};changeRole('kucha');${yard}step(1,false);cast(2)`); t('正在曝光', r("glow('kucha',2)")); r(indoors); can('lulu'); r('step(200)'); t('換了就沒有結尾', r('Object.keys(aura).length+" "+Object.keys(wounds).length'), '0 0');
    /* 按鈕：沒學會的招式不會因為換角色就跳出「學會」 */
    r(`fx.length=0;ready=[0,0,0];W.levels={[LVL.jincheng]:{x:2100,a:0,b:0,c:0}};${yard}step(2);${indoors}`); can('jincheng'); r(`fx.length=0;${yard}step(2)`); t('不會亂跳學會', r("fx.some(f=>/學會/.test(f.text||''))"), false); t('按鈕換成新的招式', r('SLOTS.map(e=>e.t.textContent).join()'), '按讚訂閱,替身頂罪,百萬訂閱');
  }

  /* 錢、藥水、家具、專屬家具、字條、頻道都跟著人 */
  {
    const g = load(), r = c => g.run(c), go = code => r(`(async()=>{${code}})()`); r(`${pics}W.wallet={[WHO.mama]:{c:900,d:'2026-12-31',h:2,p:1},[WHO.lulu]:{c:5,d:'2026-12-31'}};join('mama');step(2);W.made.m1={t:'chair',c:1,k:WHO.mama,x:19,y:9,px:19,py:9,by:WHO.mama,at:srv()};W.made.m2={t:'chair',c:1,k:WHO.lulu,x:17,y:9,px:17,py:9,by:WHO.lulu,at:srv()};layout();changeRole('lulu')`);
    t('錢和藥沒變', r('[money,flask.h,flask.p].join()'), '900,2,1'); t('家具還是我的', r("mayDye(F.m1)+' '+mayDye(F.m2)+' '+mineCount()"), 'true false 1');
    r("tab='own';$('shelf').children=[];stock()"); const shelf = r("JSON.stringify($('shelf').children.map(function f(e){return e.children?[e.textContent,e.children.map(f)]:e}))"); t('專屬家具跟著角色', shelf.includes('扮成LuLu才買得到') && shelf.includes('馬馬的老闆的金像') && !shelf.includes('LuLu的'));
    g.writes.length = 0; r("S.x=344;S.y=400;tryOut('throne',2);put_down(true)"); await go('await line'); t('買到的主人是我', JSON.stringify(g.writes.filter(w => w[0].startsWith('world/made/')).map(w => [w[1].t, w[1].k, w[1].by])), '[["throne","@馬馬","@馬馬"]]'); t('錢包也是我的', g.writes.some(w => w[0] === 'world/wallet/'+WHO.mama) && !g.writes.some(w => /lulu/.test(w[0])));
    g.writes.length = 0; r("$('noteText').value='哈囉'"); await go("await $('stickNote').onclick();$('chatText').value='大家好';await $('chatForm').onsubmit({preventDefault(){}})"); t('字條和頻道是本人', g.writes.map(w => w[1].k).join(), '@馬馬,@馬馬'); t('頻道寫帳號', r("$('ticker').children.map(s=>s.children[0].textContent).join()"), '馬馬');
    r(`W.levels={};${yard}step(1,false);{const o=${near};o.sort=SORT.gold;strike(o,999)}`); t('打倒史萊姆記本人', g.writes.at(-1)[0].startsWith('world/slimes/') && g.writes.at(-1)[1].by, WHO.mama); r(`${indoors}step(2);hp=full();save(true)`); t('賺的錢進本人的錢包', g.writes.at(-1)[0], 'world/wallet/'+WHO.mama);
    r(`${yard}safe=0;hp=1;Math.random=()=>.999;hurt(${near})`); t('遺言是現在的角色', r("$('lastWord').textContent"), `「${r('LAST.lulu')}」`);
  }

  /* 選單、快捷鍵、名字錯開、減少動態 */
  {
    const g = load(), r = c => g.run(c), press = code => { for (const f of g.events.keydown) f({ code, key: '', target: { tagName: 'BODY' }, preventDefault() {} }); }, acts = () => r("$('roleActs').children.map(b=>b.textContent+(b.disabled?'×':'')).join()");
    r(`${pics}W.levels={[LVL.mama_lulu]:{x:60,a:0,b:0,c:0}};join('mama');step(2)`); press('KeyR'); t('R 打開選單', r("$('roles').open")); const cards = () => r("$('roleMore').children[0].children.map(b=>b.children.slice(1).filter(c=>c.className!=='jobTag').map(c=>c.textContent??c).join('/')).join()"); t('11 個都有等級和標示', cards(), '茶哥/1 級/,馬馬/1 級/使用中,嘎哥/1 級/,阿嚕/1 級/,紫柔/1 級/,安哥/1 級/,花醬/1 級/,LuLu/3 級/,呱呱/1 級/,晉丞/1 級/,阿甫/1 級/');
    r("$('roleMore').children[0].children[7].onclick()"); t('先看能力，不會直接換', r("roleOf(me)+' '+$('roles').open+' '+$('rolesTitle').textContent+' '+$('rolesHint').textContent"), 'mama true LuLu 你練到 3 級'); t('有確認按鈕', acts(), '換成LuLu,看別的角色'); t('看得到能力和三招', r("$('roleMore').children.length"), 5);
    r("$('roleActs').children[1].onclick()"); t('可以回去選', acts(), '關閉'); r("$('roleMore').children[0].children[7].onclick();$('roleActs').children[0].onclick()"); t('按了才換', r("roleOf(me)+' '+$('roles').open"), 'lulu false'); press('KeyR'); t('標示跟著換', cards().includes('馬馬/1 級/,') && cards().includes('LuLu/3 級/使用中')); press('KeyR'); t('再按 R 關掉', r("$('roles').open"), false);
    t('說明有 R', r("GUIDE.some(([k,t])=>k[0]==='R'&&t==='換角色')")); r("$('here').onclick()"); r("(function f(e){if(e.textContent==='換角色'&&e.onclick)e.onclick();else(e.children||[]).forEach(f)})({children:[...$('folk').children]})"); t('能力視窗的按鈕', r("$('roles').open+' '+$('team').open"), 'true false'); r("$('roles').close()");
    r("for(const[i,q]of KEYS.entries())if(WHO[q]!==me){P[WHO[q]]={x:S.x+i%4*4,y:S.y+i%3*3,tx:S.x,ty:S.y,dir:0,walk:0,on:true,at:srv(),v:0,r:KEYS[(i+3)%11]}}S.y=300;crew().forEach((k,i)=>{P[k].y=300+i%3});cam.x=S.x;cam.y=S.y;render()"); const tags = r("crew().map(k=>TAG[k].style.transform.match(/-?\\d+/g).slice(0,2).join()).join(' ')").split(' ').map(s => s.split(',').map(Number)); t('擠在一起時名字有錯開', new Set(tags.map(q => q[1])).size >= 5); t('自己的名字不會被推走', r("+TAG[WHO.mama].style.transform.match(/, ?(-?\\d+)px|,(-?\\d+)px/)[1]===Math.round((S.y-VY-31)*scale)"));
    const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), calm = load({ sources: load.scripts(fs.readFileSync(path.join(root, 'index.html'), 'utf8')).map(f => ({ f, code: fs.readFileSync(path.join(root, f), 'utf8').replace(/^const REDUCED=.*$/m, 'const REDUCED=true;') })) }); calm.run("join('mama');fx.length=0;changeRole('lulu')"); t('減少動態只有文字', calm.run("fx.length+' '+$('toast').textContent"), '0 你現在是LuLu，1 級');
  }
}
/* 回首頁：先確認、存好才離開、存不進去要問、繼續和換人都要對 */
async function homes() {
  const pics = 'for(const k of KEYS)IMG[k]=FACE[k]=new Image;', inside = 'S.x=19*T;S.y=24*T;', want = "S.x=300;S.y=420;S.dir=2;money=345;flask.h=3;flask.p=2;mine().more=65;setPoints([0,1,1,0]);";
  /* 每一局都換上假的計時器和重新載入；same 是同一支手機，資料跟著過去 */
  const start = async (who, same) => { const g = load(), r = c => g.run(c), go = c => r(`(async()=>{${c}})()`);
    r(`${pics}globalThis.reloads=0;location.reload=()=>{reloads++};globalThis.waits=[];setTimeout=(f,ms)=>{if(typeof f==='function')waits.push([f,ms]);return waits.length};globalThis.wait=ms=>{const a=waits.filter(q=>q[1]===ms);waits=waits.filter(q=>q[1]!==ms);for(const[f]of a)f()};globalThis.rest=async()=>{for(let i=0;i<60;i++)await 0};globalThis.press=n=>$('homeActs').children[n].onclick();globalThis.leaves=0;{const old=leave;leave=()=>{leaves++;old()}}`);
    if (same) r(`localStorage.setItem('lodge',${JSON.stringify(same.phone)});Object.assign(W,${same.world})`); if (who) r(`store.set({k:WHO.${who},n:CAST.${who}.n});join('${who}');${inside}step(2)`); await go('await rest()'); g.writes.length = 0; return { g, r, go, page: () => r("[$('homeTitle').textContent,...$('homeActs').children.map(b=>b.textContent)].join()"), next: w => start(w, { phone: r("localStorage.getItem('lodge')"), world: JSON.stringify(cloud(g, r)) }) }; };
  const cloud = (g, r) => { const w = JSON.parse(r('JSON.stringify(W)')); for (const [p, v] of g.writes) { const [, a, b] = p.split('/'); (w[a] ??= {})[b] = v && v.at ? { ...v, at: r('srv()') } : v; } return w; };
  const key = (g, code) => { for (const f of g.events.keydown) f({ code, key: '', target: { tagName: 'BODY' }, preventDefault() {} }); };
  /* 真的走 enter()：連線用假的，一接上就有資料 */
  const walkIn = "read=async()=>null;listen=()=>{online=true;first&&first()};";

  { const { g, r, go, page } = await start('guagua');
    t('平常看得到按鈕', r("$('homeBtn').hidden"), false); r("$('homeBtn').onclick()"); t('先跳出確認', r("$('goHome').open") && page(), '回到首頁？,回首頁,繼續玩,讓角色自己閒晃'); t('說進度會保留', r("$('homeText').textContent"), '你的進度都會保留。'); t('預設停在繼續玩', r("$('homeActs').children[1].autofocus")); t('開視窗時按鈕收起來', r("$('homeBtn').hidden"));
    r('press(1);ui()'); t('繼續玩就關掉，什麼都沒寫', r("!$('goHome').open&&playing&&reloads===0") && g.writes.length, 0);
    key(g, 'Digit0'); t('按 0 也是先確認', r("$('goHome').open&&playing")); key(g, 'Digit0'); t('再按 0 關掉', r("$('goHome').open"), false); t('說明有 0', r("GUIDE.some(([k,t])=>k[0]==='0'&&t==='回首頁')"));
    r("S.y=400;S.x=344;tryOut('chair',2)"); t('搬家具時隱藏', r("!!C&&$('homeBtn').hidden")); r('showHome()'); t('搬家具時打不開', r("$('goHome').open"), false); key(g, 'Digit0'); t('快捷鍵也打不開', r("$('goHome').open"), false); r("put_down(false);$('shop').close();ui()"); t('放下就回來', r("$('homeBtn').hidden"), false);
    r("landStart('wall')"); t('蓋房子時隱藏', r("!!landPlan&&$('homeBtn').hidden")); key(g, 'Digit0'); t('蓋房子時打不開', r("$('goHome').open"), false); r('landStop()');
    r('S.z=true;deadAt=clock;showHome()'); t('倒下時不能回首頁', r("$('goHome').open+$('toast').textContent"), 'false醒來之後再回首頁'); r('S.z=false;showHome();S.z=true'); await go('press(0);await rest()'); t('視窗開著才倒下也一樣', r("reloads+' '+playing"), '0 true'); }

  /* 存好才離開，再用同一個人繼續 */
  { const a = await start('guagua'), { g, r, go } = a; r(`${want}hp=7;hurtAt=clock+99;bloodOwed=1;ready=[clock+40,clock+3,0];sipAt=clock+12;changeRole('mama');mine('mama').more=12;hp=7;swings=8;casts=31;`); await go('await rest()'); g.writes.length = 0;
    r("globalThis.open0=null;{const real=commit;commit=m=>new Promise(ok=>{open0=()=>{real(m);ok()}})}showHome();press(0)"); await go('await rest()'); t('還沒存好不會離開', r("reloads+' '+playing+' '+$('homeTitle').textContent"), '0 false 正在存檔'); t('存檔時沒有按鈕', r("$('homeActs').children.length"), 0); t('音樂也停', r('MUSIC.state.timer'), false);
    r("$('goHome').close();for(const f of $('goHome').on.close)f()"); t('存檔時關不掉視窗', r("$('goHome').open"));
    r('globalThis.shut=0;es={close(){shut++}};open0()'); await go('await rest()'); t('存好就回首頁', r("reloads+' '+shut+' '+(es===null)"), '1 1 true');
    const w = Object.fromEntries(g.writes); t('只寫一次，全部一起', g.writes.map(q => q[0]).sort().join(), ['world/levels/' + LVL.guagua, 'world/levels/' + LVL.guagua_mama, 'world/people/' + WHO.guagua, 'world/wallet/' + WHO.guagua].join()); t('錢和藥', JSON.stringify([w['world/wallet/'+WHO.guagua].c, w['world/wallet/'+WHO.guagua].h, w['world/wallet/'+WHO.guagua].p]), '[345,3,2]'); t('經驗和加點', JSON.stringify([w['world/levels/'+LVL.guagua], w['world/levels/' + LVL.guagua_mama]]), '[{"x":65,"a":0,"b":1,"c":1},{"x":12,"a":0,"b":0,"c":0}]'); t('位置和離線', JSON.stringify((({ x, y, d, on, r }) => [x, y, d, on, r])(w['world/people/'+WHO.guagua])), '[300,420,2,false,"mama"]');
    const peer = await start('kucha', { phone: '{}', world: JSON.stringify(cloud(g, r)) }); peer.r("W.people[WHO.guagua].on=true;crowd(WHO.guagua)"); const was = peer.r("here(WHO.guagua)"); peer.r("W.people[WHO.guagua].on=false;crowd(WHO.guagua)"); t('別人看到離線', was && !peer.r("here(WHO.guagua)"));

    const b = await a.next(), q = b.r; t('首頁顯示繼續', q("homeStay()+' '+homeBox.hidden+' '+homeOn.children[1].textContent"), 'true false 用呱呱繼續');
    q(`${walkIn}globalThis.entered=0;{const real=enter;enter=k=>{entered++;return real(k)}}fetch=async()=>({status:401});Image=class{set src(v){this.onload&&this.onload()}}`); await b.go('await start();await rest()'); t('停在首頁重新整理，不會自動進去', q("entered+' '+playing+' '+$('form').hidden"), '0 false false');
    q('pass(10000)'); await b.go("homeContinue(WHO.guagua);await rest()"); t('繼續就進遊戲', q("me+' '+playing+' '+$('join').hidden"), '@呱呱 true true'); t('位置錢藥都在', q('[S.x,S.y,S.dir,money,flask.h,flask.p].join()'), '300,420,2,345,3,2'); t('角色和等級都在', q("[roleOf(me),xpOf(me),xpOf(me,'guagua'),levelOf(me,'guagua'),gained(me,1,'guagua'),gained(me,2,'guagua')].join()"), 'mama,12,65,3,1,1');
    t('在屋裡離開 10 秒，和站著等一樣會回血', q('hp===full()')); t('冷卻接著算', q('[...ready.map(v=>Math.round(v-clock)),Math.round(sipAt-clock)].join()'), '30,0,0,2'); t('招式次數接著數，別人不會看到重放', q('swings+" "+casts'), '8 31'); t('記號拿掉了', q('store.get().home===undefined'));
    const c = await b.next(); t('之後重新整理照舊直接進去', c.r('homeStay()'), false); c.r(`${walkIn}fetch=async()=>({status:401});Image=class{set src(v){this.onload&&this.onload()}}`); await c.go('await start();await rest()'); t('真的進去了', c.r('playing+me'), 'true@呱呱');

    /* 換別的帳號登入：前一個人的東西都不在 */
    const d = await a.next(), e = d.r; e(`${walkIn}homeStay();door();token=async()=>'t';auth.uid='u1';pinOf=async()=>'算好的';$('account').value=' ＬｕLu ';$('pin').value='secret'`); await d.go("globalThis.done=$('form').onsubmit({preventDefault(){}});await rest()");
    t('新帳號先選角色', e("[doorStep,playing,$('roleTitle').textContent,$('enter').disabled].join()"), 'role,false,LuLu，選一個角色開始玩,true'); await d.go("choose('lulu');$('form').onsubmit({preventDefault(){}});await done");
    t('換成LuLu', e("[me,playing,store.get().k,store.get().n,store.get().as,store.get().home===undefined].join()"), '@lulu,true,@lulu,LuLu,lulu,true'); t('錢、藥、經驗、角色、招式都是新的', e("[money,flask.h,flask.p,xpOf(me),roleOf(me),hp===full(),ready.join(''),sipAt,bloodOwed,swings,casts,cues.length,Object.values(growing).some(m=>m.more||m.fly||m.pick)].join()"), '100,0,0,0,lulu,true,000,0,0,0,0,0,false'); t('不會寫到前一個人', d.g.writes.every(([p]) => !p.includes('呱呱')));
    t('進去以後不留著密碼', e("$('pin').value+$('pinAgain').value+(pending===null)"), 'true'); t('這支裝置記的東西沒有密碼', /secret|2027|算好的/.test(e("localStorage.getItem('lodge')")), false);
    const f = await a.next(); f.r(`${walkIn}homeStay();put=async()=>{throw fail('x',401)}`); await f.go("homeContinue(WHO.guagua);await rest()"); t('這裡已經換人登入就不能繼續', f.r("playing+' '+/重新登入才能用「呱呱」/.test(homeSay.textContent)+$('account').value+' '+homeOn.disabled"), 'false true呱呱 false');
    f.r("put=async()=>{throw fail('x')}"); await f.go("homeContinue(WHO.guagua);await rest()"); t('連不上會說', f.r("playing+' '+homeSay.textContent"), 'false 連不上民宿，請檢查網路後再試一次。'); t('還是留在首頁', f.r('!!store.get().home')); }

  /* 重新整理：不能補血、重置冷卻、跳過倒下 */
  { const yard = 'S.x=22*T+WX;S.y=33*T+WY;', enters = `${walkIn}fetch=async()=>({status:401});Image=class{set src(v){this.onload&&this.onload()}}`, near = (a, b) => Math.abs(a - b) < .08; /* 兩局的時鐘差兩格，約 0.07 秒 */
    const again = async (set, sec) => { const a = await start('guagua'); a.r(`${yard}hp=full();${set};auth.token='t';fetch=async(u,o)=>{record('world/people/'+WHO.guagua,JSON.parse(o.body));return{ok:true}}`); for (const f of a.g.events.pagehide) f({}); const b = await a.next(); b.r(`${enters};pass(${sec * 1000})`); await b.go('await start();await rest()'); return b.r; };
    let r = await again('hp=7;hurtAt=clock;ready=[clock+10,clock+3,0];sipAt=clock+12;perk.brew=clock+20;bloodOwed=2', 2);
    t('重新整理：真的進去了', r("playing+me+' '+outdoors()"), 'true@呱呱 true'); t('重新整理：血沒有補滿', r('hp'), 7); t('重新整理：欠的血還記著', r('bloodOwed'), 2); t('重新整理：冷卻接著算', [r('ready[0]-clock'), r('ready[1]-clock'), r('ready[2]-clock'), r('sipAt-clock'), r('perk.brew-clock')].every((v, i) => near(v, [8, 1, 0, 10, 18][i])));
    r('safe=clock+99;step(60)'); t('離開戰鬥滿 5 秒前不回血', r('hp'), 7); r('step(60)'); t('滿 5 秒之後才開始回', r('hp>7&&hp<7+full()*.1'));
    r = await again('hp=7;hurtAt=clock', 10); t('戶外離開 10 秒，只回 5 秒的血', near(r('(hp-7)/(full()*.04)'), 5));
    r = await again('hp=7;hurtAt=clock', 3600); t('隔很久再來是滿血', r('hp===full()'));
    /* 冷卻不能因為換角色再重新整理就變短：剩下的秒數比新角色的冷卻長，也要等完 */
    r = await again('ready=[clock+58,clock+3,0]', 2); t('比這個角色的冷卻長也照舊接著算', near(r('ready[0]-clock'), 56) && r('ready[0]-clock>SKILL.guagua[0][1]'));
    const die = "hp=1;safe=0;money=200;Math.random=()=>.999;hurt({x:S.x+5,y:S.y,sort:SORT.green})", kind = "SORT.green.n";
    r = await again(die, 2); t('倒下時重新整理：還是倒著', r("S.z+' '+hp+' '+$('dead').hidden"), 'true 0 false'); t('倒下時重新整理：畫面一樣', r(`$('dead').firstElementChild.textContent===\`你被\${${kind}}史萊姆打死了\`&&$('dead').dataset.lost`), '掉了 20 枚，'); t('錢只扣一次', r('money'), 180);
    r('step(80)'); t('時間還沒到不會醒', r('S.z')); r('step(15)'); t('等滿 5 秒才在玄關醒來', r("S.z+' '+(hp===full())+' '+outdoors()"), 'false true false');
    r = await again(die, 30); t('倒下後很久才回來：已經在玄關醒了', r("!!S.z+' '+(hp===full())+' '+outdoors()+' '+[S.x,S.y].join()+' '+money"), `false true false ${r('[DOOR[0]*T+8,DOOR[1]*T+10].join()')} 180`);
    { const a = await start('guagua'); a.r(`${yard}hp=5;hurtAt=clock;bodySave()`); const b = await a.next('lulu'); b.r('bodySave()'); t('每個人分開記', b.r("[store.get().body[WHO.guagua].hp,store.get().body[WHO.lulu].hp===full()].join()"), '5,true'); }
    { const a = await start('guagua'); a.r("store.set({body:{[WHO.guagua]:{at:'x',hp:'y',cool:3}}});homeResume(WHO.guagua)"); t('紀錄壞掉就當作沒有', a.r('hp===full()&&!ready.some(v=>v>clock)')); a.r("store.set({body:{[WHO.guagua]:{at:Date.now()+9e9,hp:3}}});homeResume(WHO.guagua)"); t('手機時間往回調也不會多回血', a.r('hp'), 3); } }

  /* 沒登入過：和以前一樣 */
  { const { r } = await start(); t('沒登入過沒有繼續', r('homeStay()+" "+homeBox.hidden'), 'false true'); r("store.set({k:'mama',home:true})"); t('改版前記的角色代號不算登入過', r('homeStay()'), false); }

  /* 存不進去：馬上失敗、一直沒回應 */
  for (const [name, bad, after] of [['失敗', "commit=async()=>{throw fail('x')}", ''], ['沒回應', 'commit=()=>new Promise((ok,no)=>{globalThis.land=ok;globalThis.drop=no})', 'wait(6000);']]) {
    const s = await start('guagua'), { g, r, go, page } = s; r(`globalThis.real=commit;${want}`); g.writes.length = 0; r(`${bad};showHome();press(0)`); await go(`await rest();${after}await rest()`);
    t(name + '：不會默默離開', r("reloads+' '+$('goHome').open") + ' ' + page(), '0 true 進度還沒存好,再試一次,回到遊戲,仍然離開'); t(name + '：進度都還在', r('money+" "+xpOf(me)+" "+gained(me,1)'), '345 65 1');
    if (after) { r("drop(fail('x'))"); await go('await rest()'); }
    r('commit=real;press(1)'); t(name + '：可以回到遊戲', r("playing+' '+$('goHome').open+' '+owed+' '+homeStep"), 'true false true '); t(name + '：經驗沒有變多', r('xpOf(me)'), 65);
    r(`${bad};showHome();press(0)`); await go(`await rest();${after}await rest()`); if (after) { r("drop(fail('x'))"); await go('await rest()'); } g.writes.length = 0; r('commit=real;press(0)'); await go('await rest()'); t(name + '：再試一次就成功', r('reloads') + ' ' + g.writes.find(w => w[0] === 'world/levels/'+LVL.guagua)[1].x + ' ' + g.writes.find(w => w[0] === 'world/wallet/'+WHO.guagua)[1].c, '1 65 345'); }
  { const { g, r, go } = await start('guagua'); r(`${want}globalThis.gone=[];auth.token='t';fetch=async(u,o)=>{gone.push(u.split('.json')[0].split('/db/')[1]+' '+JSON.parse(o.body).on);return{ok:true}};commit=async()=>{throw fail('x')};showHome();press(0)`); await go('await rest()'); g.writes.length = 0; r('press(2)'); await go('await rest()'); t('仍然離開：盡量送出去', r('gone.join()') + ' ' + g.writes.map(w => w[0]).sort().join(), `world/people/${encodeURI(WHO.guagua)} false world/levels/${LVL.guagua},world/wallet/${WHO.guagua}`); r('wait(400)'); await go('await rest()'); t('仍然離開：回到首頁', r('reloads+" "+!!store.get().home'), '1 true'); }
  /* 逾時之後其實有寫進去：經驗不能算兩次 */
  { const { r, go } = await start('guagua'); r(`${want}commit=()=>new Promise(ok=>{globalThis.land=ok});showHome();press(0)`); await go("await rest();wait(6000);await rest();press(1);W.levels[LVL.guagua]={x:65,a:0,b:1,c:1};land();await rest()"); t('晚到的存檔不會重複加經驗', r('xpOf(me)+" "+unsaved()+" "+reloads'), '65 false 0'); }
  /* 存到一半，同一個人在別的地方打開了：不能蓋掉那邊的進度 */
  { const { g, r, go } = await start('guagua'); r(`${want}showHome();W.people[WHO.guagua]={x:1,y:1,d:0,on:true,s:session+5,at:srv()};press(0)`); await go('await rest()'); t('別的地方打開了就不存', r('leaves+" "+reloads') + ' ' + g.writes.length, '1 0 0'); }
  /* 同一個瀏覽器的另一頁換了人 */
  { const { g, r } = await start('guagua'); r("store.set({k:WHO.guagua})"); for (const f of g.events.storage) f({}); t('改別的設定沒事', r('playing')); r("store.set({k:WHO.lulu})"); for (const f of g.events.storage) f({}); t('另一頁換了人就停下來', r('leaves+" "+playing'), '1 false'); }
}
/* 魔法彈打中會炸開：圈裡的都受傷，圈外的沒事；箭只打一隻。別人的只有畫面。揮刀的光和真正的範圍一樣大 */
function broadHits() {
  for (const [k, who, many] of [['lulu', '', true], ['gage', '@阿明', true], ['kucha', '@阿明', false], ['afu', '', false]]) { const { run: r } = load();
    r(`for(const q in SORT)SORT[q].hp=1e6;join('${k}'${who ? `,'${who}'` : ''});S.x=300+WX;S.y=560+WY;S.dir=2;safe=clock+99;step(1);const all=herd();globalThis.ids=all.map(o=>o.i);all.forEach((o,i)=>{const[x,y]=[[350,560],[376,560],[350,588],[350,620]][i]||[60,700];freeze(o,99,x+WX,y+WY);path[o.i].till=clock+99});swungAt=-9;swing()`);
    r('globalThis.most=0;for(let i=0;i<30;i++){safe=clock+9;step(1,false);most=Math.max(most,pops.length)}'); t(`${k} 打中有光`, r('most'), 1);
    const near = r('ids.slice(0,4).map(i=>wounds[i]?1:0).join()'); t(`${k} 打到幾隻`, near, many ? '1,1,1,0' : '1,0,0,0'); t(`${k} 每一隻一樣痛`, r('new Set(Object.values(wounds).map(w=>w.hp)).size'), 1); t(`${k} 光會消失`, r('pops.length'), 0);
    r("for(const i in wounds)delete wounds[i];showHit(roleOf(me),S);for(let i=0;i<30;i++){safe=clock+9;step(1,false)}"); t(`${k} 別人的只有畫面`, r('Object.keys(wounds).length'), 0); }
  const { run: r } = load(); for (const k of KEYS) t(k + ' 看得出打多遠', r(`(()=>{const j=jobOf('${k}');if(j.far)return !j.shine;let R=0;const G=new Proxy({},{get:(o,q)=>q==='arc'?(x,y,r)=>{R=Math.max(R,r)}:()=>{},set:()=>true});clock=10;trail(G,j,{sw:10-j.pose.t,dir:1},0,0);return R<=j.reach&&R>j.reach-6})()`));
}
/* 近戰手短，所以要打得比較痛，而且感覺得到：1 級幾下打倒、每秒傷害、數字大小、後退。後退之後下一刀還是打得到 */
function punches(setup, r, lost) {
  const near = KEYS.filter(k => !r(`!!jobOf('${k}').far`)), rate = k => { setup(k, 18, 0); return r('power()/myJob().wait'); }, far = Math.max(...KEYS.filter(k => !near.includes(k)).map(rate)), writes = () => r("globalThis.sent??=(()=>{const was=put;globalThis.sentN=0;put=(p,v)=>{if(p.startsWith('world/slimes'))sentN++;return was(p,v)};return true})();sentN");
  /* 沒有被定住、站在原地的靶，血很多，打幾下都不會倒 */
  const dummy = (k, dx) => { setup(k, dx, 0); r(`{const o=slime(foe);path[foe]={n:o.n,h:o.p.h,a:[o.x,o.y],b:[o.x,o.y],on:false};wounds[foe]={n:o.n,hp:1e4,t:-9,dx:0,dy:0,sort:o.sort,x:o.x,y:o.y};fx.length=0;S.walk=1}`); }, took = () => 1e4 - r('wounds[foe].hp'), back = () => r('slime(foe).x-foeX');
  t('七個近戰角色', near.length, 7);
  for (const k of near) {
    const most = k === 'zirou' ? 5 : 4, before = writes(); let hits = 0; setup(k, 18, 0); r("{const o=slime(foe);wounds[foe]={n:o.n,hp:30,t:-9,dx:0,dy:0,sort:SORT.green,x:o.x,y:o.y};globalThis.foeN=o.n}");
    while (hits < 20 && r('slime(foe)&&slime(foe).n===foeN')) { r('clock=swungAt+myJob().wait+.001;swing()'); hits++; }
    t(`${k} 1 級打倒綠色最多 ${most} 下`, hits <= most ? most : hits, most); t(k + ' 只有打倒時傳一筆', writes() - before, 1); t(`${k} 每秒的傷害比遠距高`, rate(k) > far);
    /* 站在武器的邊緣打，史萊姆晃出去再回來，算好的下一刀要打得到；攻擊變快時也一樣 */
    for (const quick of [1, 1.3]) { dummy(k, r('myJob().reach') - 4); r('swing()'); const one = took(); t(`${k} 站在邊緣打中會後退`, back() >= r('TAP.push') - .01); r(`clock+=myJob().wait/${quick}+.001;swungAt=-9;swing()`); t(`${k} 後退之後下一刀打得到（快 ${quick} 倍）`, one > 0 && Math.abs(took() - one * 2) < .01); }
    dummy(k, 18); r('swing()'); t(k + ' 的數字比較大', r('fx.find(f=>f.text).size>TAP.size')); t(k + ' 退得比較遠', back() > r('TAP.push') + .01); t(k + ' 的碎片比較多', r('fx.filter(f=>f.c).length>TAP.bits')); r('clock+=.26'); t(k + ' 打的史萊姆會回到原地', Math.abs(back()) < .01);
    r('fx.length=0;strike(slime(foe),1)'); t(k + ' 的招式維持原本的手感', r('fx.find(f=>f.text).size===TAP.size&&wounds[foe].push===TAP.push'));
  }
  for (const k of KEYS.filter(k => !near.includes(k))) t(k + ' 遠距維持原本的手感', r(`blowOf(jobOf('${k}'),18)===TAP`));
  /* 減少動態效果：數字還是比較大，但是不多退、不噴碎片 */
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), h = load({ sources: load.scripts(fs.readFileSync(path.join(root, 'index.html'), 'utf8')).map(f => ({ f, code: fs.readFileSync(path.join(root, f), 'utf8').replace(/^const REDUCED=.*$/m, 'const REDUCED=true;') })) });
  for (const k of near) t(k + ' 減少動態時不多退', h.run(`join('${k}');S.x=336+WX;S.y=560+WY;step(1,false);{const o=herd()[0];freeze(o,9,354+WX,560+WY);fx.length=0;strike(slime(o.i),1,blowOf(myJob(),18));[wounds[o.i].push===TAP.push,fx.find(f=>f.text).size>TAP.size,fx.some(f=>f.c)].join()}`), 'true,true,false');
}
/* 上方的經驗條，還有最脆弱的人也挨得住幾下 */
async function bars() {
  const g = load(), r = c => g.run(c), bar = () => r("$('xpBar').lastElementChild.textContent+' '+$('xpBar').firstElementChild.style.width"); r("join('guagua');step()");
  t('經驗條看得到', r("$('xpBar').hidden"), false); t('一開始是空的', bar(), 'Lv.1　經驗 0／20 0%'); r('mine().more=5;step()'); t('打到經驗就變長', bar(), 'Lv.1　經驗 5／20 25%'); r('mine().more=40;step()'); t('升級後重新算', bar(), 'Lv.2　經驗 25／40 62.5%');
  r("changeRole('lulu');step()"); t('換角色就換成那個角色的', bar(), 'Lv.1　經驗 0／20 0%'); r('mine().more=xpFor(GROW.most);step()'); t('滿級', bar(), 'Lv.50　已經滿級 100%'); r("openItem(F.sofa);ui()"); t('開視窗時收起來', r("$('xpBar').hidden"));
  t('每個人都挨得住藍色史萊姆 6 下', r("KEYS.filter(k=>{me=WHO[k];S=P[me]={x:0,y:0,dir:0,walk:0,c:'',r:k};return full()<=SORT.blue.bite*6}).join()"), '');
}
/* 選單用方向鍵：第一排四顆，第二排一顆「關閉」在中間 */
async function menus() {
  const g = load(), r = c => g.run(c), box = (left, top) => ({ left, top, width: 80, height: 44 }), rows = JSON.stringify([box(0, 0), box(90, 0), box(180, 0), box(270, 0), box(135, 58)]), go = (i, d, b = rows) => r(`menuNext(${b},${i},'${d}')`);
  t('右一個', go(0, 'r'), 1); t('左一個', go(2, 'l'), 1); t('最右邊再往右到下一顆', go(3, 'r'), 4); t('最後一顆往右繞回第一顆', go(4, 'r'), 0); t('第一顆往左到最後一顆', go(0, 'l'), 4);
  t('往下到關閉', go(0, 'd') + go(3, 'd'), 8); t('往上回到最近的', [1, 2].includes(go(4, 'u'))); t('最下面再往下繞回第一顆', go(4, 'd'), 0); t('最上面再往上到最後一顆', go(1, 'u'), 4); t('還沒選時從頭開始', go(-1, 'r') + ' ' + go(-1, 'u'), '0 4');
  const grid = JSON.stringify([...Array(12)].map((_, i) => box(i % 4 * 90, (i / 4 | 0) * 58))); t('色票往下一排，同一欄', go(1, 'd', grid), 5); t('色票往上一排，同一欄', go(10, 'u', grid), 6);
  /* 真的按鍵：假的按鈕記得誰被選到 */
  r(`join('mama');step();globalThis.hits=[];globalThis.btns=['聊聊','搬動','換顏色','收進倉庫','關閉'].map((n,i)=>({n,focus(){document.activeElement=this},click(){hits.push(n)},getBoundingClientRect:()=>${rows}[i]}));openItem(F.sofa);$('item').querySelectorAll=()=>btns;btns[0].focus()`);
  const key = (code, more = {}) => { let stop = false; for (const f of g.events.keydown) f({ code, key: '', target: { tagName: 'BUTTON' }, preventDefault() { stop = true; }, ...more }); return stop; }, now = () => r('document.activeElement.n');
  t('打開選單後方向鍵有用', key('ArrowRight') && now(), '搬動'); key('ArrowRight'); t('再按一次', now(), '換顏色'); key('KeyA'); t('A 和 D 也可以', now(), '搬動'); t('人沒有跟著走', r('keys.size'), 0);
  key('KeyE'); t('E 可以選', r('hits.join()'), '搬動'); t('空白鍵和 Enter 交給按鈕自己處理', key('Space') || key('Enter'), false); t('按著不放不會選到', key('Space', { repeat: true }) && key('KeyE', { repeat: true }) && r('hits.length'), 1);
  r("$('item').close();$('shop').open=true"); t('別的視窗方向鍵維持原樣', key('ArrowDown'), false); r("$('shop').open=false;document.activeElement=null"); t('關掉選單就能走路', key('ArrowRight') && r("keys.has('r')"));
}
/* 對話框避開旁邊的名字，箭頭還是指著說話的人 */
function spots() {
  const r = require('./game')().run, spot = (tags, x = 180, y = 300) => JSON.parse(r(`JSON.stringify(bubbleSpot(${x},${y},160,50,${JSON.stringify(tags)},6,209))`)), tag = (x, y, w = 90) => ({ x, y, w });
  const hit = ([l, b], a) => l < a.x + a.w / 2 && l + 160 > a.x - a.w / 2 && b - 50 < a.y && b > a.y - 18;
  t('沒有名字就在正上方', spot([]).join(), '100,300'); t('遠的名字不影響', spot([tag(180, 500)]).join(), '100,300');
  for (const [n, tags] of Object.entries({ 右邊: [tag(270, 290)], 左邊: [tag(90, 290)], 正上方: [tag(180, 290)], 兩邊: [tag(90, 290), tag(270, 285)], 疊起來: [tag(180, 295), tag(180, 276), tag(180, 257)] })) { const p = spot(tags); t(n + '的名字沒被蓋住', tags.some(a => hit(p, a)), false); t(n + '箭頭還指得到人', 180 - p[0] >= 17 && 180 - p[0] <= 160 - 20); }
  t('旁邊讓得開就不往上', spot([tag(270, 290)])[1], 300); t('太上面就留在原位', spot([tag(180, 110)], 180, 116).join(), '100,116');
}
/* 「按 H 看快捷鍵」一輩子只說一次：不能蓋掉別的提示，也不能在按 H 沒有用的時候說 */
async function hints() {
  /* 照時間執行的假計時器：runMs(幾毫秒) */
  const start = () => { const { run: r } = load(); r(`globalThis.nowMs=0;globalThis.dueMs=[];globalThis.lastId=0;setTimeout=(f,ms)=>{dueMs.push({f,at:nowMs+ms,id:++lastId});return lastId};clearTimeout=id=>{dueMs=dueMs.filter(q=>q.id!==id)};globalThis.runMs=ms=>{const end=nowMs+ms;for(let q;q=dueMs.filter(q=>q.at<=end).sort((a,b)=>a.at-b.at)[0];){dueMs=dueMs.filter(o=>o!==q);nowMs=q.at;q.f()}nowMs=end};globalThis.said=()=>$('toast').textContent;globalThis.tipDone=()=>!!store.get().keys;touch=false;join('lulu')`); return r; }, tip = '按 H 看快捷鍵';
  { const r = start(); r('runMs(3100)'); t('剛進來還不說', r('said()'), ''); r('runMs(200)'); t('沒有別的提示就說', r('said()'), tip); t('記得說過了', r('tipDone()')); }
  { const r = start(); r("runMs(3100);toast('沒有成功，房子還在背包裡，請再試一次');runMs(2500)"); t('不蓋掉剛出現的提示', r('said()+tipDone()'), '沒有成功，房子還在背包裡，請再試一次false'); r('runMs(3000)'); t('提示消失後再說', r('said()+tipDone()'), tip + 'true'); }
  { const r = start(); r("landStart('wall');runMs(9500)"); t('蓋房子時不說', r('said()+tipDone()'), 'false'); r('landStop();runMs(3000)'); t('蓋完再說', r('said()'), tip); }
}
(async () => { for (const [n, f] of [['對話框', spots], ['經驗條', bars], ['選單', menus], ['職業', jobs], ['物品', items], ['升級', levels], ['靈巧', dodges], ['藥水', potions], ['空地', land], ['換角色', roles], ['回首頁', homes], ['快捷鍵提示', hints]].filter((_, i) => PART ? PART === 2 + i % 2 : true)) try { await f(); } catch (e) { bad++; console.log('✗ ' + n, e.stack.split('\n').slice(0, 7).join('\n')); } })().then(() => {
  console.log(`玩一輪${PART ? `（第 ${PART} 段）` : ''} ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
});
