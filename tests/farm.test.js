/* 農村：小貨車、田、農會、任務、料理、留言和稻草人 */
'use strict';
const load = require('./game'); let n = 0, bad = 0;
const t = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log('✗', name, got, '!=', want); } };

/* ── 小貨車 ── */
async function truck() {
  for (const [role, who] of [['mama'], ['lulu', '@阿明']]) { const { r, g } = (() => { const g = load(); return { g, r: c => g.run(c) }; })(), m = s => (who || role) + '：' + s;
    r(`join('${role}'${who ? `,'${who}'` : ''});globalThis.go=(x,y)=>{S.x=x*T;S.y=y*T;S.dir=3;cam.x=S.x;cam.y=S.y;hurtAt=-99;step(1,false)}`);
    for (const id of ['farm', 'camp']) t(m(id + ' 下車的地方站得住、走得到'), r(`(()=>{const q=truckSpot('${id}');for(let i=-2;i<3;i++)if(block(q.x+i*9,q.y)||!canReach((q.x+i*9)/T|0,q.y/T|0)&&'${id}'==='farm')return false;return true})()`));
    for (let i = 0; i < 9; i++) await null; g.writes.length = 0;
    r('go(34.9,34.8)'); t(m('車子旁邊的按鈕'), r("$('act').textContent"), '搭車去打怪'); r('interact()'); t(m('到了荒地入口'), r('placeOf(me)'), 'camp'); t(m('入口不會被咬'), r('outdoors()||prey()'), false); r('step(3)'); t(m('回程的按鈕'), r("$('act').textContent"), '搭車回農村');
    t(m('有傳出去新的位置'), g.writes.filter(([p]) => p.startsWith('world/people/')).some(([, v]) => v.x > 1800));
    r('hp=full()/2;interact()'); t(m('回到農村'), r('placeOf(me)'), 'farm'); t(m('血量沒有變'), r('Math.abs(hp-full()/2)<1'));
    for (const [why, on, off] of [['倒下', 'S.z=true', 'S.z=false'], ['搬家具', 'C={f:FURN[0],x:1,y:1}', 'C=null'], ['蓋房子', "landStart('wall')", 'landStop()'], ['剛被打到', 'hurtAt=clock', 'hurtAt=-99'], ['在船上', 'S.b={n:0}', 'S.b=null']]) { r(`go(34.9,34.8);${on}`); t(m(why + '的時候不能搭'), r("truckGo('camp')+','+(S.x<42*T)+($('toast').textContent?'有說':'沒說')"), 'false,true有說'); r(off); }
    r("go(21,24);showMap();$('mapGo').children[0].onclick()"); t(m('大地圖也能搭'), r("placeOf(me)+$('map').open"), 'campfalse'); r("showMap();$('mapGo').children[0].onclick()"); t(m('大地圖也能回來'), r('placeOf(me)'), 'farm');
    r("showMap();hurtAt=clock;$('mapGo').children[0].onclick()"); t(m('大地圖說得出為什麼不能搭'), r("$('map').open&&$('mapGoNote').textContent").includes('喘口氣')); r("$('map').close();hurtAt=-99");
    r("go(17.5,24.6);step(2);interact();$('itemActs').children.find(b=>b.textContent==='搭車去打史萊姆').onclick()"); t(m('櫃檯也能搭'), r("placeOf(me)+$('item').open"), 'campfalse');
    r('go(115,76)'); t(m('在荒地時目標指回小貨車'), r('truckVia({x:20*T,y:20*T}).back')); t(m('在農村時往小貨車走'), r("go(20,35),truckWay().x===truckSpot('farm').x")); }
}

(async () => { for (const [name, f] of [['小貨車', truck]]) try { await f(); } catch (e) { bad++; console.log('✗ ' + name, e.stack.split('\n').slice(0, 6).join('\n')); } console.log(`農村 ${n - bad}/${n} 通過`); process.exitCode = bad ? 1 : 0; })();
