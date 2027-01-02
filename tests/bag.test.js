/* 背包裡的家具（js/house/bag-box.js）：收進去、擺出來、件數上限、畫、不能收的、沒存到、別的手機先拿走 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };
const rest = async () => { for (let i = 0; i < 40; i++) await null; };
const MORE = `globalThis.put1=(id,t,x,y,o={})=>{W.made[id]={t,c:3,k:me,x,y,px:0,py:0,by:me,at:1,...o};layout()};globalThis.say=()=>$('toast').textContent;
  globalThis.acts=f=>itemActs(f).map(b=>b.textContent);globalThis.tap=(f,w)=>{openItem(f);$('itemActs').children.find(b=>b.textContent===w).onclick()};
  globalThis.tiles0=()=>{const g=$('bagGoods').children[2];return g?g.children:[]};globalThis.bagSum=()=>furnsOf().map(o=>o.t+o.c+(o.art?'畫':'')).join();globalThis.mine0=()=>Object.values(W.made).filter(o=>o.k===me).map(o=>o.t+o.c+(o.art?'畫':'')).join();`;

(async () => {
  for (const [role, who] of [['lulu', '@阿明'], ['kucha', '@晴老師']]) { const g = load(), r = c => g.run(c), m = s => who + ' ' + s; r(`join('${role}','${who}');${MORE}money=77;step(2)`);
    r('openBag()'); t(m('空的會說怎麼放'), r("$('bagGoods').children.map(e=>e.textContent).join('|')"), '家具，0／10 件|還沒有。走到自己買的家具旁邊，選「放進背包」。'); r("$('bagBox').close()");
    r("put1('ma','chair',20,22)"); t(m('自己的家具選得到'), r("acts(F.ma).includes('放進背包')")); t(m('民宿原有的沒有'), r("acts(F.gacha).includes('放進背包')"), false); r("put1('mb','chair',22,22,{k:WHO.afu})"); t(m('別人的沒有'), r("acts(F.mb).includes('放進背包')"), false); r("put1('mc','latte',24,22)"); t(m('食物只有一個放進背包'), r("acts(F.mc).filter(s=>s==='放進背包').length"), 1); r("delete W.made.mc;delete W.made.mb;layout()");
    r("globalThis.maps=[];globalThis.realCommit=commit;commit=m=>{maps.push(Object.entries(m).map(([k,v])=>k.replace(me,'我').replace(/made.m[a-z0-9.]+/,'made')+(v?'+':'-')).sort().join());return realCommit(m)}");
    r("tap(F.ma,'放進背包')"); await rest(); t(m('收進去了，顏色還在'), r("bagSum()+'|'+mine0()+'|'+say().startsWith('椅子放進背包了')"), 'chair3||true'); t(m('同一次寫入'), r('maps.pop()'), 'gifts/我/f0+,made-'); t(m('不用錢'), r('money'), 77); t(m('不佔食物的位子'), r('mealSlot()+mealsOf().length'), 'p00');
    /* 擺出來 */
    r('openBag()'); t(m('背包看得到'), r("$('bagGoods').children[0].textContent+tiles0().length"), '家具，1／10 件1'); r('tiles0()[0].onclick()'); t(m('拿在手上選位置'), r("$('bagBox').open+C.f.t+C.f.c+C.bag+$('drop').textContent+$('undo').textContent+$('sell').hidden"), 'falsechair3f0放在這裡放回背包true');
    r('put_down(false)'); t(m('放回背包就回到背包'), r("!C&&$('bagBox').open&&bagSum()"), 'chair3'); r("tiles0()[0].onclick();put_down(true)"); await rest(); t(m('擺出來了，背包少一件'), r("bagSum()+'|'+mine0()+'|'+say()+money"), '|chair3|椅子擺好了77'); t(m('擺出來也是同一次寫入'), r('maps.pop()'), 'gifts/我/f0-,made+');
    /* 畫：內容要一起帶著 */
    r("W.made={};globalThis.ART='0123456789abcdef'.repeat(16);globalThis.pic=Object.keys(GOODS).find(t=>t==='frame'||t==='canvas'||/畫/.test(GOODS[t].n));put1('md',pic,20,22,{art:ART})"); r("furnBag(F.md)"); await rest(); t(m('畫收得進去'), r('furnsOf()[0].art===ART&&!mine0()')); r("openBag();tiles0()[0].onclick();put_down(true)"); await rest(); t(m('畫的內容沒有不見'), r('Object.values(W.made)[0].art===ART&&!bagSum()'));
    /* 沒存到 */
    r("W.made={};put1('me','vase',20,22);commit=async()=>{throw 0}"); await r('furnBag(F.me)'); t(m('沒收成功就還在原地'), r("bagSum()+'|'+mine0()+say()"), '|vase3沒有成功，家具還在原地，請再試一次'); r("commit=realCommit"); await r('furnBag(F.me)'); r("commit=async()=>{throw 0};openBag();tiles0()[0].onclick();put_down(true)"); await rest(); t(m('沒擺成功就還在背包'), r("bagSum()+'|'+mine0()+say()"), 'vase3|沒有成功，家具還在背包裡，請再試一次'); r('commit=realCommit');
    /* 拿在手上時，別的手機先擺掉了 */
    r("openBag();tiles0()[0].onclick();W.gifts[me]={};put_down(true)"); await rest(); t(m('已經不在背包裡就不會變兩件'), r("mine0()+say()"), '花瓶已經不在背包裡了');
    /* 上限 */
    r("W.made={};for(let i=0;i<10;i++)W.gifts[me]['f'+i]={t:'vase',c:1,k:me,at:i+1};put1('mf','chair',20,22)"); t(m('滿了回傳 false'), await r('furnBag(F.mf)'), false); t(m('滿了會說'), r("say()+mine0()"), '背包的家具滿了，最多 10 件chair3'); t(m('家具滿了食物還能放'), r('mealWhy()'), '');
    r("for(let i=mineCount();i<LIMIT;i++)W.made['mz'+i]={t:'photo',c:0,k:me,x:3,y:4,px:0,py:0,by:me,at:1};layout();openBag();tiles0()[0].onclick()"); t(m('家裡 40 件時擺不出來'), r("!C&&$('bagBox').open&&$('bagNote').textContent.includes('最多擺 40 件')")); r("W.made={};layout();$('bagBox').close()");
    r("S.b={n:0,t:1,seen:true};openBag();tiles0()[0].onclick()"); t(m('船上不能擺'), r("!C&&$('bagNote').textContent"), '先下船再擺家具'); r("S.b=null;$('bagBox').close();S.x=20*T+WX;S.y=38*T+WY;openBag();tiles0()[0].onclick()"); t(m('荒地裡不能擺'), r("!C&&$('bagNote').textContent"), '這裡有史萊姆，先離開荒地再擺家具'); r("$('bagBox').close();S.x=21*T;S.y=24*T");
    /* 有自己的房子：先問擺哪裡 */
    r("for(const[a,b,q]of landHouse(1,0,0))W.land[landId(6+a,80+b)]={x:6+a,y:80+b,t:q,by:me,at:1};landSync();layout();openBag();tiles0()[0].onclick();$('itemActs').children.find(b=>b.textContent.startsWith('擺在我的房子')).onclick();put_down(true)"); await rest(); t(m('可以直接擺在自己的家'), r("Object.values(W.made).filter(o=>landIn(o.x,o.y)).length+','+furnsOf().length"), '1,9');
    /* 壞掉的資料 */
    r("W.gifts[me]={f0:{t:'constructor',c:0,k:me,at:1},f1:{t:'chair',c:99,k:me,at:1},f2:{t:'egg',c:0,k:me,at:1},f3:null,f12:{t:'chair',c:0,k:me,at:1},f4:{t:'chair',c:0,k:me,at:1}}"); t(m('壞掉的跳過'), r('bagSum()'), 'chair0'); }

  console.log(`背包的家具 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('✗', e.stack.split('\n').slice(0, 6).join('\n')); process.exitCode = 1; });
