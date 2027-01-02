/* 把遊戲裡的數字整理成 docs/numbers.md：
     npm run numbers
   改了戰鬥的數字就跑一次；忘了跑的話 npm test 會說。不要手改 docs/numbers.md。
   這裡自己寫的只有 NOTE：招式說明裡看不出來的補充。數字都從遊戲的程式算 */
'use strict';
const fs = require('fs'), path = require('path'), load = require('../tests/game'), OUT = path.join(__dirname, '../docs/numbers.md');
/* [效果的補充, 傷害的單位, 最後一下比較痛的叫什麼]，空的就不寫 */
const NOTE = {
  kucha: [['', '每隻'], ['', '每張，共 5 張'], ['', '每隻']],
  mama: [['', '每波，共 3 波'], ['最多 8 隻', '每隻'], ['暈 1 秒', '每隻']],
  gage: [['', '每隻，最多 3 隻'], ['', ''], ['再暈 2 秒', '每隻']],
  alu: [['打飛並暈 1 秒', '每隻'], ['', ''], ['', '每隻']],
  zirou: [['只有普通攻擊變成 1.4 倍，招式不會', ''], ['自己和隊友的普通攻擊、招式都算', ''], ['打最近的 3 隻', '每下，共 12 下']],
  ange: [['24%', ''], ['', '一隻'], ['', '每秒，共 8 次']],
  huajiang: [['只有自己打的傷害會加倍', '每隻'], ['每一罐都會炸到旁邊的史萊姆，第三罐炸得更遠', '前兩罐各', '第三罐'], ['隊友大約快 30%', '每下，共 3 下']],
  lulu: [['', '每隻'], ['瞬移約 4.5 格，1 秒內不會受傷', '每隻'], ['吸 2.5 秒', '每隻']],
  guagua: [['有 12% 機率改劈到自己，扣 2 滴血', '每次，共約 5 次'], ['約 1 秒不會受傷', '每隻'], ['只打前方，吹飛並暈 2.2 秒', '每隻']],
  jincheng: [['鈴鐺再暈 0.7 秒', '大拇指和訂閱鈕各', '小鈴鐺'], ['', ''], ['再暈 2 秒', '每隻']],
  afu: [['', '每發，共約 8 發'], ['隊友大約快 35%', ''], ['優先打還沒打過的', '每道，共 6 道']]
};
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(r => `| ${r.join(' | ')} |`).join('\n');
const n1 = v => String(+v.toFixed(1)), n2 = v => String(+v.toFixed(2));
function build() {
  const g = load(), r = c => g.run(c), KEYS = r('KEYS.slice()'), name = k => r(`CAST['${k}'].n`), NAMES = r('NAMES.map(a=>a[0])');
  /* 變成某個角色，pts 是四項各加幾點。再算 code。沒加點就是 1 級，有加點就是滿級（會多出升級自動加的體力和靈巧） */
  r("join('mama','@數字')"); const as = (k, pts, code) => r(`P[me].r='${k}';W.levels={[levelKey(me,'${k}')]:{x:${pts.some(Boolean) ? 99999 : 0},a:${pts[0]},b:${pts[1]},c:${pts[2]},d:${pts[3]}}};${code}`);
  const MOST = r('GROW.most'), add = (i, n = MOST) => [0, 1, 2, 3].map(j => j === i ? n : 0), none = [0, 0, 0, 0];
  if (as('lulu', none, 'roleOf(me)') !== 'lulu' || as('mama', none, 'full()') === as('lulu', none, 'full()')) throw Error('換不成別的角色，數字會算錯');
  const jobs = r('Object.keys(JOB)'), J = (id, f) => r(`JOB['${id}'].${f}`), whoOf = id => KEYS.filter(k => r(`ROLE_JOB['${k}'][0]`) === id), jobOf = k => r(`ROLE_JOB['${k}'][0]`);
  const SORTS = r('Object.keys(SORT)'), O = (s, f) => r(`SORT['${s}'].${f}`), slimes = SORTS.map(s => O(s, 'n')).join('／');
  const PACE = r('PACE.map(a=>a[0])'), LVS = [1, 5, 10, 20, 30, 50], UNLOCK = r('UNLOCK.slice()');

  /* 招式的傷害：從 MOVE 的程式裡找「幾＋能力×幾」那一段來算 */
  const FIND = /(?:\d+|\(big\?\d+:\d+\))\+(?:INT|STR|VIT)\(\)(?:\*[\d.]+)?/, damage = (k, s) => {
    const boost = r(`BOOST['${k}'][${s}]`), unit = NOTE[k][s][1], src = r(`Object.values(MOVE['${k}'][${s}]).map(String).join('\\n')`);
    const m = src.match(FIND);
    if (!m) { if (boost !== '-') throw Error(`${name(k)} 第 ${s + 1} 招找不到傷害`); const flat = src.match(/smite\(u,o,(\d+)\)/); return ['—', flat ? `${flat[1]}（${unit}）` : '—']; }
    if (boost === '-') throw Error(`${name(k)} 第 ${s + 1} 招有傷害，但是 BOOST 沒寫`);
    const pair = big => { const e = m[0].replace('big', big); return `${Math.round(as(k, none, e))} → ${Math.round(as(k, add(+boost), e))}`; };
    return [NAMES[+boost], m[0].includes('big') ? `${unit} ${pair(false)}，${NOTE[k][s][2]} ${pair(true)}` : `${pair(false)}（${unit}）`];
  };
  const skills = KEYS.flatMap(k => [0, 1, 2].map(s => { const [n, cool, , info] = r(`SKILL['${k}'][${s}]`), more = NOTE[k][s][0], [who, hit] = damage(k, s);
    return [s ? '' : `**${name(k)}**`, n, r(`skillKind('${k}',${s}).n`), `${cool} 秒`, more ? info.replace(/。$/, `（${more}）。`) : info, who, hit, r(`trainRule('${k}',${s})`), r(`trainText('${k}',${s},trainMost('${k}',${s}))`)]; }));
  const hits = k => { const one = as(k, none, 'power()'); return [name(k), J(jobOf(k), 'n'), n1(one), SORTS.map(s => Math.ceil(O(s, 'hp') / one)).join('／'), Math.round(one / J(jobOf(k), 'wait'))]; };
  const top = (k, i, code) => as(k, add(i), code), use = k => J(jobOf(k), 'use');
  const useless = k => [0, 1].filter(i => J(jobOf(k), 'use') !== i && !r(`BOOST['${k}']`).includes(String(i))).map(i => NAMES[i]).join('、') || '—';

  return `# 戰鬥的數字

這份由 \`npm run numbers\` 從遊戲的程式產生，**不要手改**。規則和原因看 [levels.md](levels.md)。

## 史萊姆

${table(['史萊姆', '幾級以上才會主動撲', '血量', '咬一口', '經驗', '旁邊的人分到的經驗', '錢（再乘智力加成）'], SORTS.map(s => [O(s, 'n'), O(s, 'lv') || '—', O(s, 'hp'), O(s, 'bite'), O(s, 'xp'), Math.ceil(O(s, 'xp') * r('NEARBY.part')), O(s, 'pay')]))}

小惡魔（小魔王）跟著荒地裡等級最高的人變強。有人 10 級以上，每 ${r('IMP.every') / 6e4} 分鐘換一個位置、最多出現一次，同時最多一隻。出現的機率看荒地裡有幾個人：${JSON.parse(r('JSON.stringify(IMP.rate)')).map(([k, v]) => `${k} 人 ${Math.round(v * 100)}%`).join('、')}（人數是「至少」）：

${table(['荒地裡最高等級', '血量', '咬一口', '錢（再乘智力加成）', '經驗'], ['10～19 級', '20～29 級', '30～39 級', '40 級以上'].map((s, i) => [s, ...['hp', 'bite', 'pay', 'xp'].map(f => r(`IMPS[${i}].${f}`))]))}

倒下後幾秒重生，看打倒的那一刻荒地裡有幾個人、每個人升過幾級（加起來算，只要有人升級就會再快一點）：

${table(['荒地裡的人數', ...LVS.map(l => `都是 ${l} 級`)], PACE.map((n, i) => { const next = PACE[i + 1]; return [`${n}${!next ? ' 人以上' : next - 1 > n ? `～${next - 1} 人` : ' 人'}`, ...LVS.map(l => r(`restFor(${n},${n * (l - 1)})`) + ' 秒')]; }))}

## 等級

每一級累計要多少經驗：

${table(['等級', ...Array.from({ length: MOST }, (_, i) => i + 2)], [['經驗', ...Array.from({ length: MOST }, (_, i) => r(`xpFor(${i + 1})`))]])}

第一招 ${UNLOCK[0]} 級、第二招 ${UNLOCK[1]} 級、第三招 ${UNLOCK[2]} 級學會。共 ${MOST} 點，每項最多 ${r('GROW.each')} 點。每升 1 級另外自動加：${r('GROW.gift').map((n, i) => n ? `${NAMES[i]} +${n}` : '').filter(Boolean).join('、')}。

## 職業

${table(['職業', '角色', '武器', '傷害', '多久一下', '打多遠', '打中的範圍', '力量或智力每加 1 點', '受傷倍率'], jobs.map(id => { const dmg = J(id, 'dmg'), odd = whoOf(id).filter(k => r(`guardOf('${k}')`) !== J(id, 'guard')).map(k => `，${name(k)} ${r(`guardOf('${k}')`)}`).join(''); return [J(id, 'n'), whoOf(id).map(name).join('、'), J(id, 'arms') + (J(id, 'far') ? '（遠）' : '（近）'), dmg === 1 ? `5＋${NAMES[J(id, 'use')]}` : `（5＋${NAMES[J(id, 'use')]}）× ${dmg}`, `${J(id, 'wait')} 秒`, `${n2(J(id, 'reach') / 16)} 格`, J(id, 'far') ? (r(`JOB['${id}'].blast||0`) ? `炸開半徑 ${n2(J(id, 'blast') / 16)} 格` : '一隻') : `面前 ${Math.round(Math.acos(J(id, 'arc')) * 360 / Math.PI)} 度`, `+${n2(r('GROW.hit') * dmg)}`, J(id, 'guard') + odd]; }))}

1 級、沒有加點、只用普通攻擊，打倒${slimes}要幾下。「每秒」是站著一直打同一隻的傷害，走過去的時間沒有算。

${table(['角色', '職業', '一下', '幾下', '每秒'], KEYS.map(hits))}

## 寵物

只打主人打過、離主人 ${r('PET_REACH/T')} 格以內的史萊姆。每升 1 級，傷害多 1 級時的 ${r('Math.round(PET_GROW*100)')}%。主人和隊友的傷害加成也算。

${table(['寵物', '1 級打一下', '10 級打一下', '多久一下', '每秒，1 級／10 級'], r('Object.keys(PETS)').map(t => { const hit = l => r(`petHit('${t}',${l})`), wait = r(`PETS.${t}.wait`); return [r(`PETS.${t}.n`), n1(hit(1)), n1(hit(10)), wait + ' 秒', `${n1(hit(1) / wait)}／${n1(hit(10) / wait)}`]; }))}

## 每個角色

「1 級」和「滿級」是普通攻擊一下的傷害／血量上限。滿級都含升級自動加的體力和靈巧。「全加攻擊」是 ${MOST} 點都加力量（法師是智力），「全加體力」是 ${MOST} 點都加體力。「迴避率」是 1 級／滿級沒有另外加靈巧／滿級全加靈巧。

${table(['角色', '職業', ...NAMES, '1 級', '滿級，全加攻擊', '滿級，全加體力', '迴避率', '加了沒用的'], KEYS.map(k => [name(k), J(jobOf(k), 'n'), ...r(`ABILITY['${k}'].slice(0,4)`), `${n1(as(k, none, 'power()'))}／${as(k, none, 'full()')}`, `${n1(top(k, use(k), 'power()'))}／${top(k, use(k), 'full()')}`, `${n1(top(k, 2, 'power()'))}／${top(k, 2, 'full()')}`, `${as(k, none, 'dodgeRate(me)')}%／${top(k, use(k), 'dodgeRate(me)')}%／${as(k, add(3), 'dodgeRate(me)')}%`, useless(k)]))}

## 招式

照第一、二、三招的順序。傷害左邊是 1 級，右邊是滿級、那項能力加滿 ${MOST} 點；「—」是加點不會改變這一招，或這一招不會痛。傷害都還沒算技能點的強化，最後兩欄是每一級和練滿時多了什麼。

${table(['角色', '招式', '類別', '冷卻', '效果', '看哪項能力', '傷害', '技能點', `練滿（加傷害 ${r('TRAIN.most')} 級，其他 ${r('TRAIN.few')} 級）`], skills)}
`;
}
module.exports = { build, OUT };
if (require.main === module) { fs.writeFileSync(OUT, build()); console.log('docs/numbers.md 更新好了'); }
