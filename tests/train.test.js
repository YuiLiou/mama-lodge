/* 技能點：幾點、強化哪一招、存檔、收回，還有每一招強化之後真的變強。
   雲端規則的檢查在 rules.test.js；強化之後會不會打不死在 tough.test.js；賺多少錢看 npm run balance -- 49 skills */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } }, near = (a, b) => Math.abs(a - b) < 1e-6;
/* who 扮演 role，在荒地裡，lv 是雲端的等級資料 */
const play = (role, lv = '{x:2100,a:0,b:0,c:0}', who = '@阿明') => { const g = load(), r = c => g.run(c);
  r(`for(const k of KEYS)IMG[k]=FACE[k]=new Image;globalThis.text=e=>typeof e==='string'?e:(e.textContent||'')+(e.children||[]).map(text).join('');W.levels[levelKey('${who}','${role}')]=${lv};join('${role}','${who}');W.farms[me].b={farmlv:5,decotea:1};S.x=336+WX;S.y=560+WY;safe=clock+99;step(1,false)`); return { g, r }; };
const lv = r => r('[0,1,2].map(i=>trained(me,i)).join()');

(async () => {
/* ── 拿點數、加點 ── */
{ const { g, r } = play('lulu', '{x:0,a:0,b:0,c:0}'), up = q => r(`gainXp({sort:{xp:xpFor(${q}-1)-xpOf(me)},x:S.x,y:S.y})`);
  t('1 級沒有技能點', r('trainSpare(me)+" "+trainSkill(0)'), '0 false'); up(2); t('升級拿 1 點', r('trainSpare(me)+" "+spare(me)'), '1 1');
  t('還沒學會的不能強化', r('trainSkill(1)+" "+trainSkill(2)'), 'false false'); t('強化第一招', r('trainSkill(0)')); t('技能點用掉了，能力點還在', r('trainSpare(me)+" "+spare(me)'), '0 1'); t('沒有點數就不能加', r('trainSkill(0)'), false);
  t('加能力不影響技能', r('addPoint(0)') && lv(r) === '1,0,0'); up(3); t('3 級可以強化第二招', r('trainSkill(1)') && lv(r) === '1,1,0'); up(6); t('6 級可以強化第三招', r('trainSkill(2)') && lv(r) === '1,1,1');
  t('收回技能點', r('trainBack()') && lv(r) === '0,0,0'); t('點數都回來', r('trainSpare(me)'), 5); t('能力點不受影響', r('gained(me,0)'), 1); t('沒有可以收的', r('trainBack()'), false);
  r('trainSkill(0);trainSkill(0);takeBack()'); t('收回能力點不影響技能', lv(r) + ' ' + r('gained(me,0)'), '2,0,0 0'); up(50); r('for(let i=0;i<25;i++)trainSkill(0)'); t('加傷害的一招最多 20 級', lv(r), '20,0,0'); r('for(let i=0;i<25;i++)trainSkill(2)'); t('滿級練滿兩招還多 9 點', lv(r) + ' ' + r('trainSpare(me)'), '20,0,20 9');
  t('不是加傷害的只能練到 9 級', r("KEYS.every(k=>[0,1,2].every(i=>trainMost(k,i)===(trainOf(k,i)[0]==='hit'?20:9)))"));
  t('練技能不會補血', r('hp=5;trainBack();trainSkill(0);hp'), 5);
  g.writes.length = 0; r('trainSkill(1);step(90,false)'); await r('0'); const w = g.writes.filter(q => q[0].startsWith('world/levels/')); t('合併成一筆存', JSON.stringify(w), '[["world/levels/@阿明_lulu",{"x":24500,"a":0,"b":0,"c":0,"e":1,"f":1,"g":0}]]'); await r('0'); t('存完還在', lv(r) + r('unsaved()'), '1,1,0false');
  r('trainBack();step(90,false)'); await r('0'); t('全部收回就不寫', JSON.stringify(g.writes.at(-1)[1]), '{"x":24500,"a":0,"b":0,"c":0}'); }

/* ── 讀雲端 ── 每個角色分開、舊存檔、亂寫的 */
{ const { r } = play('lulu', '{x:2100,a:1,b:0,c:2}'); t('舊存檔沒有強化，補發技能點', lv(r) + ' ' + r('trainSpare(me)'), '0,0,0 14'); r("trainSkill(0);S.x=19*T;S.y=24*T;changeRole('mama')"); t('換角色分開算', lv(r) + ' ' + r('trainSpare(me)'), '0,0,0 0'); r("changeRole('lulu')"); t('換回來還在', lv(r), '1,0,0');
  r("W.levels['@小華_afu']={x:2100,a:0,b:0,c:0,e:3,f:99,g:'x'};P['@小華']={r:'afu',x:1,y:1}"); t('看得到別人的，超過的不算', r("[0,1,2].map(i=>trained('@小華',i)).join()"), '3,9,0'); }

/* ── 真的變強 ── 每一招都放一次，和沒有強化的比打最痛的那一下（打中幾隻看史萊姆站哪裡，不能比總共） */
{ const { r } = play('lulu'), KEYS = JSON.parse(r('JSON.stringify(KEYS)'));
  r(`for(const q in SORT)SORT[q].hp=1e6;globalThis.most=0;globalThis.hit1=strike;strike=(o,n,b)=>{most=Math.max(most,n);hit1(o,n,b)};globalThis.hurts=(role,slot,n)=>{for(const o of[aura,path,wounds])for(const i in o)delete o[i];soon.length=bolts.length=0;ready=[0,0,0];for(const q in perk)perk[q]=0;W.slimes={};HOMES.forEach((h,i)=>{[h[0],h[1]]=i<3?[WILD.x+21+i,WILD.y+37]:[-50,-50]});S.r=role;most=0;
    W.levels[levelKey(me,role)]={x:2100,a:0,b:0,c:0,e:0,f:0,g:0,['efg'[slot]]:n};let s=7;Math.random=()=>(s=s*16807%2147483647)/2147483647;S.x=21.5*T+WX;S.y=38*T+WY;S.dir=2;hp=full();step(1,false);safe=clock+99;cast(slot);for(let i=0;i<300;i++){stir();S.x=21.5*T+WX;S.y=38*T+WY;safe=clock+99;step(1,false)}return most}`);
  for (const k of KEYS) for (const s of [0, 1, 2]) { const name = r(`SKILL.${k}[${s}][0]`), [kind, per] = JSON.parse(r(`JSON.stringify(trainOf('${k}',${s}))`)), hits = r(`BOOST.${k}[${s}]`) !== '-';
    t(`${name} 強化的種類`, kind, hits ? 'hit' : kind === 'hit' ? '不該是傷害' : kind); if (!hits) continue;
    const a = r(`hurts('${k}',${s},0)`), b = r(`hurts('${k}',${s},9)`); t(`${name} 打得到`, a > 0); t(`${name} 練滿傷害 1.9 倍（${(b / a).toFixed(2)}）`, Math.abs(b / a - 1.9) < .02); }
  /* 不打人的：冷卻、範圍、倍率、補血 */
  for (const [k, s, want] of [['gage', 1, 18 * .61], ['alu', 1, 14 * .61], ['huajiang', 2, 22 * .8], ['afu', 1, 14 * .65], ['lulu', 0, 4 * .8], ['mama', 2, 18 * .8], ['jincheng', 1, 18 * .84], ['ange', 0, 8 * .92]]) { r(`hurts('${k}',${s},9);ready=[0,0,0];S.x=21.5*T+WX;S.y=38*T+WY;cast(${s})`); t(`${k} 第 ${s + 1} 招練滿的冷卻`, near(r(`ready[${s}]-clock`), want)); r('step(1,false)'); t(`${k} 圓鈕寫新的秒數`, r(`SLOTS[${s}].t.textContent`), String(Math.ceil(want - 1 / 30))); }
  const far = (k, s, at) => [0, 7].map(q => r(`hurts('${k}',${s},${q});for(const i in aura)delete aura[i];HOMES[0][0]=WILD.x+21.5+${at}/T;for(const i in path)delete path[i];ready=[0,0,0];step(1,false);S.x=slime(0).x-${at};S.y=slime(0).y;HOMES[1][0]=HOMES[2][0]=-50;cast(${s});step(5,false);const p=path[0];!!(p&&p.stuck||p&&p.weak>clock)`.replace('const p=', 'globalThis.p='))).join();
  t('花生醬地板不用強化就黏得到 90 點遠', far('huajiang', 0, 90), 'true,true'); t('花生醬地板黏不到太遠的', far('huajiang', 0, 135), 'false,false'); t('替身頂罪引得更遠', far('jincheng', 1, 145), 'false,true');
  r("hurts('zirou',0,0);ready=[0,0,0]"); const plain = r('power()'); r('cast(0)'); t('換一張臉 1.4 倍', near(r('power()'), plain * 1.4)); r("W.levels[levelKey(me,'zirou')]={x:2100,a:0,b:0,c:0,e:9,f:9,g:0}"); t('練滿 2.03 倍', near(r('power()'), plain * 2.03)); r('ready=[0,0,0];cast(1)'); t('戰鬥妝練滿 1.66 倍', near(r('might()'), 1.66)); r('perk.brew=clock+9'); t('和攻擊藥一起還是 1.8 倍', near(r('might()'), 1.8));
  const eat = q => r(`hurts('ange',0,${q});ready=[0,0,0];hp=1;cast(0);Math.round((hp-1)/full()*100)`); t('宵夜補兩成多', eat(0), 24); t('練滿自己還是一樣', eat(9), 24); }

/* ── 每兩級短一截 ── 專案主人要的：3、5、7、9 級冷卻變短，其他級不變（本來就每級變短的那幾招除外） */
{ const { r } = play('lulu'), KEYS = JSON.parse(r('JSON.stringify(KEYS)'));
  for (const k of KEYS) for (const s of [0, 1, 2]) { const cool = JSON.parse(r(`JSON.stringify([0,1,2,3,4,5,6,7,8,9].map(n=>{W.levels['@小華_${k}']={x:3800,a:0,b:0,c:0,['efg'[${s}]]:n};return skillCool('@小華',${s},'${k}')}))`)), always = r(`trainOf('${k}',${s})[0]`) === 'cool';
    t(`${k} 第 ${s + 1} 招 3、5、7、9 級冷卻都變短`, [3, 5, 7, 9].every(i => cool[i] < cool[i - 1] - .1)); t(`${k} 第 ${s + 1} 招其他級`, [1, 2, 4, 6, 8].every(i => always ? cool[i] < cool[i - 1] : near(cool[i], cool[i - 1])));
    t(`${k} 第 ${s + 1} 招以前練到 7 級的不會變差太多`, cool[7] < cool[0] * (always ? .74 : 1)); } }

/* ── 隊友 ── 效果看放招的人練到幾級，不是看自己 */
{ const { r } = play('kucha'), pal = (role, slot, f) => r(`for(const q in perk)perk[q]=0;P['@小華']={r:'${role}',x:S.x+20,y:S.y,tx:S.x+20,ty:S.y,dir:0,walk:0,on:true,at:srv(),v:20};W.levels['@小華_${role}']={x:2100,a:0,b:0,c:0,e:${slot ? 0 : 9},f:${slot ? 9 : 0},g:0};hp=1;shine('@小華',${slot});${f}`);
  t('隊友的戰鬥妝', near(pal('zirou', 1, 'might()'), 1.66)); t('隊友的宵夜', pal('ange', 0, 'Math.round((hp-1)/full()*100)'), 51); }

/* ── 畫面 ── */
{ const { r } = play('gage', '{x:60,a:2,b:0,c:0}'), row = i => r(`teamList();text($('folk').children[0].children[1].children.filter(e=>e.className==='trainRow')[${i}])`), head = () => r("text(training(roleOf(me))[0])");
  t('寫出還有幾點', head(), '技能點還有 2 點，選一招強化'); t('只剩技能點的提醒', r("step(1,false);$('pointBtn').textContent"), '技能點還有 2 點');
  t('第一招寫每級多少', /強化 0／20　每級傷害 \+10%，第 3、5、7、9 級冷卻 -5%$/.test(row(0))); r('trainSkill(0)'); t('練過寫現在和下一級', /強化 1／20　現在傷害 \+10%；下一級傷害 \+20%$/.test(row(0))); t('冷卻寫減號', /每級冷卻 -3%，第 3、5、7、9 級冷卻再 -3%$/.test(row(1))); t('沒學會的寫幾級', /6 級學會後才能強化$/.test(row(2)));
  const btn = i => `$('folk').children[0].children[1].children.filter(e=>e.className==='trainRow')[${i}].children[1]`; r('teamList()'); t('沒學會的按不下去', r(`${btn(0)}.disabled+' '+${btn(2)}.disabled`), 'false true'); r(`${btn(1)}.onclick()`); t('按按鈕就強化', lv(r), '1,1,0'); r('teamList()'); t('沒點了就不能按', r(`${btn(0)}.disabled`)); t('用完了', head(), '技能點：升級就會得到 1 點'); r('step(1,false)'); t('提醒消失', r("$('pointBtn').hidden"));
  r("W.levels[levelKey(me,'gage')]={x:24500,a:49,b:0,c:0,e:2,f:9,g:8};mine().pick=null"); t('下一級冷卻會變短', /強化 2／20　現在傷害 \+20%；下一級傷害 \+30%、冷卻 -5%$/.test(row(0))); r("W.levels[levelKey(me,'gage')]={x:24500,a:49,b:0,c:0,e:20,f:9,g:20}"); t('練滿', /強化 20／20　已經練滿：傷害 \+200%、冷卻 -20%$/.test(row(0)) && /強化 9／9　已經練滿/.test(row(1))); t('都用完', head(), '技能點都用完了');
  r("P['@小華']={r:'afu',x:1,y:1,on:true,at:srv()};teamList()"); t('別人那一列沒有按鈕', r("$('folk').children[1].children[1].children.some(e=>e.className==='trainRow')"), false); t('每一招都有說明', r("KEYS.every(k=>[0,1,2].every(i=>/^(傷害|冷卻|範圍|傷害加成|朋友多補) [+-]\\d+%$/.test(trainText(k,i,1))))")); }

/* ── 回首頁也會存 ── */
{ const { r } = play('mama', '{x:60,a:0,b:0,c:0}'); r('trainSkill(1)'); t('存檔格式只有一份', r('JSON.stringify(levelNote(me,roleOf(me)))'), '{"x":60,"a":0,"b":0,"c":0,"e":0,"f":1,"g":0}'); }

console.log(`技能點 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('✗', e.stack.split('\n').slice(0, 6).join('\n')); process.exitCode = 1; });
