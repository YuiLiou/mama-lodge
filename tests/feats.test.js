/* 成就（js/social/feats.js）：清單、吃遍伊達邵、以前做過的也算、存雲端、沒存到會補、不給錢 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const rest = async () => { for (let i = 0; i < 40; i++) await null; };
const MORE = `globalThis.eat=(...a)=>{const was=tasted();store.set({tasted:{...store.get().tasted,[me]:{...was,...Object.fromEntries(a.map(i=>[i,1]))}}})};
  globalThis.quiet=()=>{$('sight').hidden=true;toastT=0;featAt=0;partyCard=0;step(1)};globalThis.card=()=>$('sight').hidden?'':$('sightName').textContent+'|'+$('sightText').textContent+'|'+$('sightNew').textContent;
  globalThis.mineF=()=>featAll().filter(q=>featGot(q.id)).map(q=>q.id).join();globalThis.seeF=id=>{const s=featAll().find(q=>q.id===id).see();return s.n+'/'+s.all};
  globalThis.row=id=>{const q=featAll().find(q=>q.id===id);return featRow(q)};globalThis.words=e=>(e.textContent||'')+e.children.map(c=>typeof c==='string'?c:words(c)).join('|');`;
(async () => {
  for (const [role, who] of [['mama', '@馬馬'], ['lulu', '@阿明']]) { const g = load(), r = c => g.run(c), m = s => who + ' ' + s; r(`newfeats=true;join('${role}','${who}');${MORE}tourMine().off=true;money=50;W.made={};W.land={};W.farms={};layout();step(2)`); await rest();
    t(m('代號寫得進規則、沒有重複'), r("(a=>a.every(q=>/^[a-z]{1,12}$/.test(q.id))&&new Set(a.map(q=>q.id)).size===a.length&&new Set(a.map(q=>q.n)).size===a.length)(featAll())")); t(m('一共 20 個'), r('featAll().length'), 20); t(m('每一個都算得出進度'), r("featAll().every(q=>{const s=q.see();return Number.isFinite(s.n)&&s.all>0&&s.n<=s.all})")); t(m('新帳號一個都沒有'), r('mineF()'), '');
    t(m('伊達邵一共 11 樣'), r("seeF('itafood')"), '0/11'); r("eat('mochi','teaice','guabao','fishsoup','eelstick','shroom','kingshroom','soup','blacktea','milktea');quiet()"); t(m('差一樣還沒解開'), r("mineF()+seeF('itafood')"), '10/11'); t(m('寫得出差哪一樣'), r("words(row('itafood'))").includes('還差：紅茶蛋糕'));
    r("g0=0;globalThis.maps=[];globalThis.realCommit=commit;commit=m=>{maps.push(Object.keys(m).join());return realCommit(m)}".replace('g0=0;', '')); r("eat('teacake');quiet()"); await rest(); t(m('吃完就解開'), r('mineF()'), 'itafood'); t(m('有卡片'), r('card()').startsWith('吃遍伊達邵|')); t(m('存到雲端'), r('maps.join()+Object.keys(W.feats[me]).join()'), `feats/${who}/itafooditafood`); t(m('不給錢'), r('money'), 50);
    r('maps.length=0;quiet();quiet()'); await rest(); t(m('不會再慶祝、再存一次'), r("card()+maps.length"), '0');
    /* 換手機：裝置上沒有紀錄，雲端還有 */
    r("store.set({tasted:{},feats:{}});quiet()"); t(m('換手機還在'), r("mineF()+card()"), 'itafood'); t(m('解開的寫解開了'), r("words(row('itafood'))").includes('解開了'));
    /* 一次好幾個：只跳一張卡片 */
    r("W.pets[me]={o:'cat',p:{cat:1350},n:{},s:{}};featMark('giver');quiet()"); await rest(); t(m('一次解開三個'), r('card()').startsWith('解開 3 個成就|')); t(m('哪三個'), r('mineF()'), 'itafood,petfirst,petbest,giver');
    /* 沒存到：這支手機先記著，晚一點補存 */
    r("commit=async()=>{throw 0};featMark('jackpot');quiet()"); await rest(); t(m('沒存到也算解開'), r("featGot('jackpot')+','+Object.hasOwn(W.feats[me],'jackpot')"), 'true,false'); r('commit=realCommit;quiet()'); await rest(); t(m('不會一直重試'), r("Object.hasOwn(W.feats[me],'jackpot')"), false); r('featSaveAt=0;quiet()'); await rest(); t(m('之後補存'), r("Object.hasOwn(W.feats[me],'jackpot')"));
    /* 等級看最高的角色 */
    r(`W.levels[levelKey(me,'gage')]={x:xpFor(10),a:0,b:0,c:0}`); t(m('等級看最高的角色'), r("seeF('levelten')"), '10/10'); t(m('只有一個角色 10 級'), r("seeF('threeroles')"), '1/3');
    r("for(let i=0;i<20;i++)W.made['mf'+i]={t:i<3?'egg':'vase',c:0,k:me,x:3,y:4,px:0,py:0,by:me,at:1}"); t(m('食物不算家具'), r("seeF('furniture')"), '17/20'); r('W.made={}');
    /* 視窗 */
    r("$('sight').hidden=true;featsOpen()"); t(m('打得開'), r("$('feats').open&&$('featSum').textContent===featSum()&&$('featList').children.length"), 8); r("$('feats').close();$('teamFeats').onclick()"); t(m('從線上名單打得開'), r("$('feats').open")); r("$('feats').close();showMap()"); t(m('大地圖寫得出幾個'), r("$('mapFeats').textContent==='成就 '+featSum()")); r("$('mapFeats').onclick()"); t(m('從大地圖打得開'), r("$('feats').open&&!$('map').open")); r("$('feats').close();C={f:F.gacha,x:1,y:1};featsOpen()"); t(m('搬家具時打不開'), r("$('feats').open"), false); r('C=null');
    /* 真的送禮 */
    r("store.set({featMarks:{}});W.names={'@小華':'小華',[me]:'我'};money=500"); r("globalThis.sent=sendGift('egg','@小華')"); await rest(); t(m('送禮會記下來'), r("seeF('giver')"), '1/1'); }
  console.log(`成就 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('✗', e.stack.split('\n').slice(0, 6).join('\n')); process.exitCode = 1; });
