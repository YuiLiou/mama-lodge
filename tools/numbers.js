/* 把遊戲裡的數字整理成 docs/numbers.md：
     npm run numbers
   改了戰鬥的數字就跑一次；忘了跑的話 npm test 會說。不要手改 docs/numbers.md。
   這裡自己寫的只有 NOTE：招式說明裡看不出來的補充。數字都從遊戲的程式算 */
'use strict';
const fs = require('fs'), path = require('path'), load = require('../tests/game'), OUT = path.join(__dirname, '../docs/numbers.md');
/* [效果的補充, 傷害的單位]，空的就不寫 */
const NOTE = {
  kucha: [['', '每隻'], ['', '每張，共 5 張'], ['', '每隻']],
  mama: [['經驗不會加倍', ''], ['最多 8 隻', ''], ['暈 1 秒', '每隻']],
  gage: [['', '每隻，最多 3 隻'], ['', ''], ['再暈 2 秒', '每隻']],
  alu: [['打飛並暈 1.5 秒', '每隻'], ['', ''], ['', '每隻']],
  zirou: [['只有普通攻擊變成 1.5 倍，招式不會', ''], ['自己和隊友的普通攻擊、招式都算', ''], ['打最近的 3 隻', '每下，共 12 下']],
  ange: [['', ''], ['', '一隻'], ['朋友每秒回 8% 的血', '每秒，共 8 次']],
  huajiang: [['只有自己打的傷害會加倍', ''], ['第三罐會炸到旁邊的史萊姆', '前兩罐各'], ['隊友大約快 30%', '每下，共 3 下，不會變強']],
  lulu: [['', '每隻'], ['瞬移約 4.5 格，1 秒內不會受傷', '每隻'], ['吸 2.5 秒', '每隻']],
  guagua: [['有 12% 機率改劈到自己，扣 2 滴血', '每次，共約 8 次'], ['約 1 秒不會受傷', '每隻'], ['只打前方，吹飛並暈 2.2 秒', '每隻']],
  jincheng: [['', '每次反擊'], ['', ''], ['表上是滿血時的傷害，快沒血時最多再 +40', '每隻']],
  afu: [['', '每發，共約 13 發'], ['隊友大約快 35%', ''], ['優先打還沒打過的', '每道，共 6 道']]
};
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(r => `| ${r.join(' | ')} |`).join('\n');
const n1 = v => String(+v.toFixed(1)), n2 = v => String(+v.toFixed(2));
function build() {
  const g = load(), r = c => g.run(c), KEYS = r('KEYS.slice()'), name = k => r(`CAST['${k}'].n`), NAMES = r('NAMES.map(a=>a[0])');
  /* 變成某個角色，pts 是四項各加幾點。再算 code */
  r("join('mama','@數字')"); const as = (k, pts, code) => r(`P[me].r='${k}';W.levels={[levelKey(me,'${k}')]:{x:99999,a:${pts[0]},b:${pts[1]},c:${pts[2]},d:${pts[3]}}};${code}`);
  const add = (i, n = 10) => [0, 1, 2, 3].map(j => j === i ? n : 0), none = [0, 0, 0, 0];
  if (as('lulu', none, 'roleOf(me)') !== 'lulu' || as('mama', none, 'full()') === as('lulu', none, 'full()')) throw Error('換不成別的角色，數字會算錯');
  const jobs = r('Object.keys(JOB)'), J = (id, f) => r(`JOB['${id}'].${f}`), whoOf = id => KEYS.filter(k => r(`ROLE_JOB['${k}'][0]`) === id), jobOf = k => r(`ROLE_JOB['${k}'][0]`);
  const SORTS = r('Object.keys(SORT)'), O = (s, f) => r(`SORT['${s}'].${f}`), slimes = SORTS.map(s => O(s, 'n')).join('／');
  const PACE = r('PACE.map(a=>a.slice())'), UNLOCK = r('UNLOCK.slice()'), MOST = r('GROW.most');

  /* 招式的傷害：從 MOVE 的程式裡找「幾＋能力×幾」那一段來算 */
  const FIND = /(?:\d+|\(big\?\d+:\d+\))\+(?:INT|STR|VIT)\(\)(?:\*\d+)?/, damage = (k, s) => {
    const boost = r(`BOOST['${k}'][${s}]`), unit = NOTE[k][s][1], src = r(`Object.values(MOVE['${k}'][${s}]).map(String).join('\\n')`);
    if (k === 'jincheng' && s === 0) { const e = r('hurt.toString()').match(/strike\(o,(\d+\+stat\(me,2\)\*\d+)\)/); if (!e) throw Error('找不到反擊的傷害'); return [NAMES[2], `${Math.round(as(k, none, e[1]))} → ${Math.round(as(k, add(2), e[1]))}（${unit}）`]; }
    const m = src.match(FIND);
    if (!m) { if (boost !== '-') throw Error(`${name(k)} 第 ${s + 1} 招找不到傷害`); const flat = src.match(/strike\(o,(\d+)\)/); return ['—', flat ? `${flat[1]}（${unit}）` : '—']; }
    if (boost === '-') throw Error(`${name(k)} 第 ${s + 1} 招有傷害，但是 BOOST 沒寫`);
    const pair = big => { const e = m[0].replace('big', big); return `${Math.round(as(k, none, e))} → ${Math.round(as(k, add(+boost), e))}`; };
    return [NAMES[+boost], m[0].includes('big') ? `${unit} ${pair(false)}，第三罐 ${pair(true)}` : `${pair(false)}（${unit}）`];
  };
  const skills = KEYS.flatMap(k => [0, 1, 2].map(s => { const [n, cool, , info] = r(`SKILL['${k}'][${s}]`), more = NOTE[k][s][0], [who, hit] = damage(k, s);
    return [s ? '' : `**${name(k)}**`, n, r(`skillKind('${k}',${s}).n`), `${cool} 秒`, more ? info.replace(/。$/, `（${more}）。`) : info, who, hit]; }));
  const hits = k => { const one = as(k, none, 'power()'); return [name(k), J(jobOf(k), 'n'), n1(one), SORTS.map(s => Math.ceil(O(s, 'hp') / one)).join('／'), Math.round(one / J(jobOf(k), 'wait'))]; };
  const build2 = (k, first) => { const use = J(jobOf(k), 'use'), p = [0, 0, 0, 0]; p[use] = first === 'hit' ? 10 : 4; p[2] = MOST - p[use]; return as(k, p, 'power()'); };
  const life2 = (k, first) => { const use = J(jobOf(k), 'use'), p = [0, 0, 0, 0]; p[use] = first === 'hit' ? 10 : 4; p[2] = MOST - p[use]; return as(k, p, 'full()'); };
  const useless = k => [0, 1].filter(i => J(jobOf(k), 'use') !== i && !r(`BOOST['${k}']`).includes(String(i))).map(i => NAMES[i]).join('、') || '—';

  return `# 戰鬥的數字

這份由 \`npm run numbers\` 從遊戲的程式產生，**不要手改**。規則和原因看 [levels.md](levels.md)。

## 史萊姆

${table(['史萊姆', '幾級以上才會主動撲', '血量', '咬一口', '經驗', '旁邊的人分到的經驗', '錢（再乘智力加成）'], SORTS.map(s => [O(s, 'n'), O(s, 'lv') || '—', O(s, 'hp'), O(s, 'bite'), O(s, 'xp'), Math.ceil(O(s, 'xp') * r('NEARBY.part')), O(s, 'pay')]))}

倒下後幾秒重生，看打倒的那一刻院子裡有幾個人、最高幾級：

${table(['院子裡的人數', `都不到 ${O('horn', 'lv')} 級`, `有 ${O('horn', 'lv')} 級以上的人`, `有 ${O('lava', 'lv')} 級以上的人`], PACE.map((p, i) => { const next = PACE[i + 1]?.[0]; return [`${p[0]}${!next ? ' 人以上' : next - 1 > p[0] ? `～${next - 1} 人` : ' 人'}`, ...p.slice(1).map(v => v + ' 秒')]; }))}

## 等級

每一級累計要多少經驗：

${table(['等級', ...Array.from({ length: MOST }, (_, i) => i + 2)], [['經驗', ...Array.from({ length: MOST }, (_, i) => r(`xpFor(${i + 1})`))]])}

第一招 ${UNLOCK[0]} 級、第二招 ${UNLOCK[1]} 級、第三招 ${UNLOCK[2]} 級學會。共 ${MOST} 點，每項最多 ${r('GROW.each')} 點。

## 職業

${table(['職業', '角色', '武器', '傷害', '多久一下', '打多遠', '力量或智力每加 1 點', '受傷倍率'], jobs.map(id => { const dmg = J(id, 'dmg'), odd = whoOf(id).filter(k => r(`guardOf('${k}')`) !== J(id, 'guard')).map(k => `，${name(k)} ${r(`guardOf('${k}')`)}`).join(''); return [J(id, 'n'), whoOf(id).map(name).join('、'), J(id, 'arms') + (J(id, 'far') ? '（遠）' : '（近）'), dmg === 1 ? `5＋${NAMES[J(id, 'use')]}` : `（5＋${NAMES[J(id, 'use')]}）× ${dmg}`, `${J(id, 'wait')} 秒`, `${n2(J(id, 'reach') / 16)} 格`, `+${n2(r('GROW.hit') * dmg)}`, J(id, 'guard') + odd]; }))}

1 級、沒有加點、只用普通攻擊，打倒${slimes}要幾下。「每秒」是站著一直打同一隻的傷害，走過去的時間沒有算。

${table(['角色', '職業', '一下', '幾下', '每秒'], KEYS.map(hits))}

## 每個角色

「1 級」和「滿級」是普通攻擊一下的傷害／血量上限。「先加攻擊」是攻擊 10 點、體力 ${MOST - 10} 點，「先加體力」是體力 10 點、攻擊 ${MOST - 10} 點；攻擊指力量，法師是智力。「迴避率」左邊是 1 級，右邊是靈巧加滿 10 點。

${table(['角色', '職業', ...NAMES, '1 級', '滿級，先加攻擊', '滿級，先加體力', '迴避率', '加了沒用的'], KEYS.map(k => [name(k), J(jobOf(k), 'n'), ...r(`ABILITY['${k}'].slice(0,4)`), `${n1(as(k, none, 'power()'))}／${as(k, none, 'full()')}`, `${n1(build2(k, 'hit'))}／${life2(k, 'hit')}`, `${n1(build2(k, 'tough'))}／${life2(k, 'tough')}`, `${as(k, none, 'dodgeRate(me)')}%／${as(k, add(3), 'dodgeRate(me)')}%`, useless(k)]))}

## 招式

照第一、二、三招的順序。傷害左邊是沒加點，右邊是那項能力加滿 10 點；「—」是加點不會改變這一招，或這一招不會痛。

${table(['角色', '招式', '類別', '冷卻', '效果', '看哪項能力', '傷害'], skills)}
`;
}
module.exports = { build, OUT };
if (require.main === module) { fs.writeFileSync(OUT, build()); console.log('docs/numbers.md 更新好了'); }
