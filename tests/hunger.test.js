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
  { const g = load(); t('每一種食物都吃得飽', g.run("Object.keys(FOODS).filter(id=>!(fillOf(id)>0)).join()"), ''); t('貴的比便宜的飽', g.run("fillOf('fishsoup')>fillOf('blacktea')")); }
  console.log(`飽足度 ${ok}/${ok + bad} 通過`); process.exit(bad ? 1 : 0);
})();
