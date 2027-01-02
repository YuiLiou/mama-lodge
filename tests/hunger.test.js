/* 飽足度：多久會餓、太餓扣血、吃東西會飽、重新整理接回來、什麼時候不會餓。
     node tests/hunger.test.js */
'use strict';
const load = require('./game');
let ok = 0, bad = 0; const t = (n, a, b = true) => { if (a === b) ok++; else { bad++; console.log('✗', n, a, '!=', b); } };
const start = (role = 'lulu', who = '') => { const g = load(); g.run(`join('${role}'${who ? `,'${who}'` : ''});step(30)`); return g; };
/* 一邊走動一邊過時間，不然站著不動會停下來 */
const LIVE = 'globalThis.live=s=>{for(let i=0;i<s;i++){bellyAt=clock;step(30,false)}}';

(async () => {
  for (const who of ['', '@阿明']) {
    const g = start('lulu', who), r = c => g.run(c), m = s => `${who || 'lulu'}：${s}`; r(LIVE);
    t(m('一開始是飽的'), r("Math.round(belly)+$('foodBar').lastElementChild.textContent"), '100飽足 100%');
    r('live(60)'); t(m('一分鐘掉多少'), Math.round(r('(100-belly)*10')) / 10, 2.3);
    r('hp=full();belly=41;bellyTold=0;live(40)'); t(m('有點餓先提醒'), r('bellyTold'), 1); t(m('提醒寫去哪裡吃'), /有點餓.*(對岸|廚房|禮物|食物)/.test(r("$('toast').textContent"))); t(m('還不會扣血'), r('hp===full()'));
    /* 太餓 */
    r('belly=20;toastT=0;globalThis.hp0=hp;live(10)'); t(m('太餓會扣血，十秒約一成'), Math.abs(r('(hp0-hp)/full()') - .1) < .01); t(m('變紅'), r("bellyTold===2&&$('foodBar').getAttribute('aria-label').includes('太餓')"));
    t(m('有寫扣多少'), r("globalThis.cry=false;for(let i=0;i<8;i++){live(1);cry||=fx.some(f=>/^肚子餓 -\\d+$/.test(f.text||''))}cry")); r('live(200)'); t(m('最少留 1 滴，不會餓倒'), r('hp===1&&!S.z')); t(m('不會變負的'), r('belly>=0'));
    r('heal(.5)'); t(m('技能和補藥照樣補得到'), r('hp>full()*.4'));
    /* 吃 */
    r('money=500;globalThis.b0=belly=10;hp=5;ateAt=-9'); t(m('買來吃'), await r("buyFood('mochi')")); t(m('變飽、血補滿'), r('Math.round(belly-b0)+"_"+(hp===full())'), '40_true'); t(m('提示有寫'), /飽足度 50%/.test(r("$('toast').textContent")));
    r('belly=95;step(300,false);ateAt=-9'); await r("buyFood('mochi')"); t(m('最多 100'), r('belly<=100&&belly>99')); r('belly=60;hp=10;live(8)'); t(m('不餓就會自己回血'), r('hp>10'));
    r("stallNow={s:STALLS[2],c:0,pick:'mochi',way:''}"); r('foodPage()'); t(m('買之前看得到會飽多少'), /飽足度 \+40/.test(r("$('stallText').textContent")));
    /* 不會餓的時候 */
    r('belly=50;bellyAt=clock;step(30*60*3,false)'); t(m('放著不動一分鐘後就不再餓'), r('50-belly') < 2.5 && r('50-belly') > 2);
    r('belly=10;hp=full();globalThis.h1=hp;bellyAt=-999;step(600,false)'); t(m('放著不動也不扣血'), r('hp===h1'));
    /* 倒下醒來 */
    r('belly=3;S.z=true;wake()'); t(m('醒來不會馬上又餓'), r('belly===HUNGER.wake&&!starving()')); r('belly=80;S.z=true;wake()'); t(m('本來比較飽就不變'), r('belly'), 80);
    /* 重新整理 */
    r('belly=33.3;hp=20;bodySave();belly=100;bodyBack(me)'); t(m('重新整理接回來'), r('belly'), 33.3);
    r("belly=5;hp=20;bodySave();const o=store.get().body;o[me].at-=6e5;store.set({body:o});belly=100;bodyBack(me)"); t(m('離線不會更餓，也不會偷偷回血'), r('belly+"_"+hp'), '5_20');
    r("store.set({body:{...store.get().body,[me]:{at:Date.now(),hp:20}}});bodyBack(me)"); t(m('舊的紀錄沒有飽足度就當作飽的'), r('belly'), 100);
    r("store.set({body:{...store.get().body,[me]:{at:Date.now(),hp:20,belly:'x'}}});bodyBack(me)"); t(m('壞掉的紀錄'), r('belly>=0&&belly<=100'));
    /* 去哪裡吃 */
    r('money=0'); t(m('沒錢先去打史萊姆'), /打史萊姆/.test(r("farmOf(me).q>=5?'打史萊姆':foodHint()"))); r("W.gifts[me]={g0:{t:'egg',k:'@小明',at:1}}"); t(m('有禮物先吃禮物'), /禮物/.test(r('foodHint()')));
    r("openItem(F.sofa);ui()"); t(m('開視窗時收起來'), r("$('foodBar').hidden")); g.off?.();
  }
  /* 放招式會多餓一點：三招各扣多少、沒放出來不扣、普通攻擊不扣、不會變負的 */
  for (const who of ['@lulu', '@阿明']) { const g = load(), r = c => g.run(c), m = s => `${who}：${s}`; r(`for(const q in SORT)SORT[q].hp=1e6;join('lulu','${who}');W.levels[levelKey(me,'lulu')]={x:xpFor(9),a:0,b:0,c:0};S.x=21.5*T+WX;S.y=39*T+WY;HOMES.forEach((h,i)=>{[h[0],h[1]]=i<3?[WILD.x+21+i,WILD.y+39]:[-50,-50]});step(3,false)`);
    const cost = s => r(`safe=clock+9;S.x=21.5*T+WX;S.y=39*T+WY;ready=[0,0,0];belly=50;cast(${s});Math.round((50-belly)*100)/100`);
    t(m('三招各扣多少'), [0, 1, 2].map(cost).join(), '0.1,0.3,0.5'); t(m('冷卻中再按不會扣'), r('belly=50;ready=[clock+9,clock+9,clock+9];cast(0);cast(1);cast(2);belly'), 50);
    t(m('普通攻擊不扣'), r('belly=50;S.sw=-9;swing();belly'), 50); t(m('不會變負的'), r('belly=.2;ready=[0,0,0];cast(2);belly'), 0); t(m('太餓還是放得出來'), r('ready[2]>clock'));
    r('belly=50;ready=[0,0,0];S.x=S.y=400'); r('cast(0)'); t(m('在民宿放不出來就不扣'), r('belly'), 50); }
  { const g = load(); t('每一種食物都吃得飽', g.run("Object.keys(FOODS).filter(id=>!(fillOf(id)>0)).join()"), ''); t('貴的比便宜的飽', g.run("fillOf('fishsoup')>fillOf('blacktea')")); }
  console.log(`飽足度 ${ok}/${ok + bad} 通過`); process.exit(bad ? 1 : 0);
})();
