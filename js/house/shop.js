'use strict';
/* ───────── 櫃檯賣的東西 ───────── 找櫃檯人員打開（counter.js）。蓋房子也用這個視窗，內容在 land.js，上面的分頁一樣能買家具 */
const mineCount=()=>Object.values(W.made).filter(o=>o.k===me).length;
/* 先拿在手上擺擺看，放下時才付錢 */
function tryOut(t,c,art=''){if(boatBusy())return;const p=GOODS[t].p;if(money<p)return toast(`還差 ${p-money} 枚，搭計程車去打史萊姆賺錢吧`);if(mineCount()>=LIMIT)return toast(`每個人最多放 ${LIMIT} 件，先退掉幾件吧`);
 const f=goods(t,c,art,'new');f.k=me;placeAsk(f,z=>{$('shop').close();const[x,y]=roomFor(f,z);C={f,x,y,why:'',fresh:true};hold()})}
async function buy(f,x,y){const id='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),v={t:f.t,c:f.c,k:me,x,y,px:x,py:y,by:me,at:srv(),...(f.art?{art:f.art}:{})};W.made[id]=v;layout();
 if(await pay(f.p,{['made/'+id]:{...v,at:NOW}})){toast(`${f.n}擺好了`);tourDid('buy')}else if(W.made[id]===v){delete W.made[id];layout()}}
$('sell').onclick=()=>{if(!C||C.fresh||C.f.k!==me)return;const f=C.f;C=null;ui();scrap(f,'退掉')};
const TABS={goods:'家具',own:'專屬',room:'房間',draw:'畫畫',pet:'寵物',depot:'倉庫',potion:'藥水'};
/* 「家具」這一頁的分類，wareNow 是現在看哪一類（空白是全部） */
const WARES=[['客廳','chair,bean,table,long,couch,shelf,lamp,telly,hearth,kotatsu,piano,tank,switch,psfive'],['臥室','bed,double,closet,bedside,study'],['廚房和浴室','icebox,cooker,sinkset,toilet,bathtub,washer'],['擺飾','console,vase,photo,teddy,globe,candle,trophy,cactus,luckycat,radio,hourglass,guitar,gramo,bigclock,camera,cattree'],['植物和過節','tree,flower,xmas,snowman,lantern,disco,fire,grill,tent,swing'],['地墊和隔間','rug,round,seat,wall,fence']].map(([n,s])=>[n,s.split(',')]);
let wareNow='';
const wareTile=t=>tile(goodsPic(t,hue),GOODS[t].n,GOODS[t].p,()=>tryOut(t,hue));
function wareShelf(e){const pick=(n,k)=>pressed(el('button',{type:'button',textContent:n,onclick(){wareNow=k;stock();$('shelf').scrollTop=0}}),wareNow===k);
 e.append(el('div',{className:'roomPick'},pick('全部',''),...WARES.map(([n])=>pick(n,n))),hues());
 for(const[n,a]of WARES)if(!wareNow||wareNow===n){e.append(el('h3',{textContent:n}));if(n==='擺飾')e.append(el('p',{textContent:'花瓶這類小擺飾可以放地上，也可以放在桌上（餐桌、書桌、邊櫃、流理台都行）。放在空地上不用先鋪地板。'}));e.append(el('div',{className:'goods'},...a.map(wareTile)))}}
/* 從「蓋房子」打開時（shopLand）看得到的分頁：蓋的時候會用到的都能買，房間樣式、倉庫、藥水還是要找櫃檯 */
const LAND_TABS=['land','goods','own','draw'],TAB_IDS=['land',...Object.keys(TABS)];let shopLand=false;
/* 從右下角的「商城」打開時（shopMall）看得到的分頁，不用走到櫃檯。家具、房間樣式、倉庫還是找櫃檯 */
const MALL_TABS=['pet','potion'];let shopMall=false;
/* counterTab 是蓋房子之前看的那一頁，roomPick 是「房間」選了哪一間（-1 是人在的那間，不在房間裡就是玄關） */
let tab='goods',counterTab='goods',roomPick=-1,hue=0,mineHue=-1,pickF=-1,pickW=-1,ink=0,drawing=isArt(store.get().art)?store.get().art:'1'.repeat(256);
for(const k of TAB_IDS){const b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.textContent=TABS[k]||'蓋房子';b.onclick=()=>{tab=k;if(shopMall)mallTab=k;pickF=pickW=-1;stock();$('shelf').scrollTop=0};$('tabs').append(b)}
const pressed=(b,v)=>(b.setAttribute('aria-pressed',v),b);
function showShop(){if(C||landPlan)return;stock();show('shop')}
$('shopBtn').textContent='蓋房子';$('shopBtn').onclick=()=>landShop();
function tile(img,name,p,fn,on){const c=el('canvas',{width:img.width,height:img.height,className:'px'}),z=Math.min(2,92/img.width);c.getContext('2d').drawImage(img,0,0);c.style.width=img.width*z+'px';const b=el('button',{type:'button',onclick:fn},c,name);if(typeof p==='string')b.append(el('span',{className:'hint',style:'margin:0'},p));else if(p!==null)b.append(price(p));if(p>money)b.classList.add('poor');if(on!==undefined)pressed(b,on);return b}
const hues=(now=hue,pick=i=>{hue=i},then=stock)=>el('div',{className:'sw'},...COLORS.map((c,i)=>{const b=pressed(el('button',{type:'button',onclick(){pick(i);then()}}),i===now);b.setAttribute('aria-label',c[0]);b.style.background=c[1];return b}));
const roomNow=()=>{const i=roomPick>=0||!S?roomPick:look[at(S.x/T|0,S.y/T|0)];return i<0?5:i};
/* 地板和牆壁的小樣本：直接從畫好的民宿規則畫一塊 */
function sample(kind,i){const[c,g]=mk(48,32),r=rect(g);if(kind==='w'){const a=WALLS[i];r(0,0,48,32,a[1]);r(0,0,48,3,a[2]);r(0,22,48,10,a[3]);r(0,22,48,1,a[4]);for(let x=8;x<48;x+=16)r(x,3,1,19,a[5]);return c}
 const p=[null,['#94663f','#8a5d39'],['#c9cfd3','#a9b8bd'],['#7f323d','#762d38'],['#4f6a86','#567290'],['#7d6a55','#74614d'],['#c3bd7f','#b4ae70'],['#e6e8ee','#33364a'],['#5d9a55','#569050'],['#d98fa5','#dc97ac']][i||ROOMS[roomNow()][5]];for(let y=0;y<2;y++)for(let x=0;x<3;x++)r(x*16,y*16,16,16,p[(x+y)%2]);return c}
function stock(){[...$('tabs').children].forEach((b,i)=>{const k=TAB_IDS[i];b.setAttribute('aria-selected',k===tab);b.hidden=shopMall?!MALL_TABS.includes(k):shopLand?!LAND_TABS.includes(k):k==='land'});cash();$('tabs').className=shopMall?'mall':shopLand?'land':'';$('shopTitle').textContent=shopMall?'商城':shopLand?'蓋房子':'櫃檯';const e=$('shelf');e.textContent='';
 if(tab==='goods')wareShelf(e);
 else if(tab==='own'){const now=roleOf(me),t=Object.keys(GOODS).find(k=>GOODS[k].own===now),rest=Object.keys(GOODS).filter(k=>GOODS[k].own&&k!==t),h=mineHue<0?GOODS[t].hue:mineHue;
  e.append(el('h3',{textContent:`扮成${CAST[now].n}才買得到`}),hues(h,i=>{mineHue=i}),el('div',{className:'goods'},tile(goodsPic(t,h),GOODS[t].n,GOODS[t].p,()=>tryOut(t,h))),el('h3',{textContent:'換成別的角色，就能買這些'}),el('div',{className:'goods'},...rest.map(k=>tile(goodsPic(k,GOODS[k].hue),`${CAST[GOODS[k].own].n}的${GOODS[k].n}`,null,()=>toast(`先換成${CAST[GOODS[k].own].n}，才能買這件`)))))}
 else if(tab==='room'){const i=roomNow();
  e.append(el('h3',{textContent:'要換哪一間'}),el('div',{className:'roomPick'},...ROOMS.map(([n],j)=>pressed(el('button',{type:'button',textContent:n,onclick(){roomPick=j;pickF=pickW=-1;stock()}}),j===i))));
  const now=obj(W.styles['r'+i]),f=pickF<0?now.f|0:pickF,w=pickW<0?now.w|0:pickW,p=(f!==(now.f|0)?FLOOR_P:0)+(w!==(now.w|0)?WALL_P:0);
  const go=el('button',{type:'button',className:'go',disabled:!p,onclick:()=>restyle(i,f,w,p)},p?`換上，${p} 枚`:'選一個新樣式');
  e.append(el('h3',{textContent:`${ROOMS[i][0]}的地板`}),el('div',{className:'goods'},...FLOORS.map((n,j)=>tile(sample('f',j),n,j===(now.f|0)?'目前':FLOOR_P,()=>{pickF=j;stock()},j===f))),el('h3',{textContent:`${ROOMS[i][0]}的牆壁`}),el('div',{className:'goods'},...WALLS.map((a,j)=>tile(sample('w',j),a[0],j===(now.w|0)?'目前':WALL_P,()=>{pickW=j;stock()},j===w))));
  if(landMine())e.append(el('p',{style:'margin:18px 0 0',textContent:'自己蓋的房子要用右上角的「蓋房子」換：選新的樣式，畫在舊的上面。'}));
  go.style.width='100%';e.append(el('div',{className:'foot'},go))}
 else if(tab==='land')landShelf(e,stock);
 else if(tab==='depot'){const a=[...BASICS,...Object.values(F).filter(f=>f.made)].filter(f=>f.gone);e.append(el('p',{textContent:a.length?'大家收起來的家具，點一下就能拿出來。':'倉庫是空的。走到民宿原有的家具旁邊，可以把它收進來。'}),el('div',{className:'goods'},...a.map(f=>tile(f.img,f.n,'免費',()=>takeOut(f)))))}
 else if(tab==='potion')potionShelf(e);
 else if(tab==='pet')petShelf(e);
 else studio(e)}
async function restyle(i,f,w,p){if(money<p)return toast(`還差 ${p-money} 枚，搭計程車去打史萊姆賺錢吧`);const id='r'+i,old=W.styles[id],v={f,w,by:me,at:srv()};W.styles[id]=v;paint();$('shop').close();pickF=pickW=-1;
 if(await pay(p,{['styles/'+id]:{...v,at:NOW}}))toast(`${ROOMS[i][0]}換新樣子了`);else if(W.styles[id]===v){if(old)W.styles[id]=old;else delete W.styles[id];paint()}}
/* 畫畫：16×16 的像素畫，草稿留在這支手機 */
let bucket=false;
function studio(e){const pad=el('canvas',{id:'pad',width:16,height:16,className:'px'}),g=pad.getContext('2d'),draw=()=>{for(let i=0;i<256;i++){g.fillStyle=INKS[parseInt(drawing[i],16)];g.fillRect(i%16,i/16|0,1,1)}},keep=()=>store.set({art:drawing});pad.setAttribute('aria-label','畫布，16 乘 16 格');draw();
 let on=null,lx,ly;const set=(x,y)=>{if(x<0||y<0||x>15||y>15)return;const i=y*16+x;drawing=drawing.slice(0,i)+ink.toString(16)+drawing.slice(i+1)};
 const cell=v=>{const r=pad.getBoundingClientRect();return[Math.floor((v.clientX-r.left)/r.width*16),Math.floor((v.clientY-r.top)/r.height*16)]};
 const flood=(x,y)=>{const was=drawing[y*16+x];if(!was||was===ink.toString(16))return;const q=[[x,y]];for(const[a,b]of q){if(a<0||b<0||a>15||b>15||drawing[b*16+a]!==was)continue;set(a,b);q.push([a+1,b],[a-1,b],[a,b+1],[a,b-1])}};
 pad.onpointerdown=v=>{if(on!==null)return;const[x,y]=cell(v);if(bucket)flood(clamp(x,0,15),clamp(y,0,15));else{on=v.pointerId;try{pad.setPointerCapture(on)}catch{}set(x,y);lx=x;ly=y}draw();keep()};
 pad.onpointermove=v=>{if(v.pointerId!==on)return;const[x,y]=cell(v),n=Math.max(Math.abs(x-lx),Math.abs(y-ly));for(let i=1;i<=n;i++)set(Math.round(lx+(x-lx)*i/n),Math.round(ly+(y-ly)*i/n));lx=x;ly=y;draw()};
 pad.onpointerup=pad.onpointercancel=v=>{if(v.pointerId===on){on=null;keep()}};
 const inks=el('div',{className:'inks'},...INKS.map((c,i)=>{const b=pressed(el('button',{type:'button',onclick(){ink=i;[...inks.children].forEach((q,j)=>pressed(q,j===i))}}),i===ink);b.style.background=c;b.setAttribute('aria-label',`顏色 ${i+1}`);return b}));
 const fillB=pressed(el('button',{type:'button',className:'alt',onclick(){bucket=!bucket;fillB.textContent=bucket?'改用畫筆':'改用填滿'}},bucket?'改用畫筆':'改用填滿'),false);fillB.removeAttribute('aria-pressed');
 e.append(pad,inks,el('div',{className:'row',style:'margin:0 0 16px'},fillB,el('button',{type:'button',className:'alt',onclick(){drawing=ink.toString(16).repeat(256);draw();keep()}},'整張塗滿')),el('h3',{textContent:'畫框顏色'}),hues(),el('button',{type:'button',className:'go',style:'width:100%',onclick:()=>{keep();tryOut('art',hue,drawing)}},`拿去擺，${GOODS.art.p} 枚`))}
$('drop').onclick=()=>put_down(true);$('undo').onclick=()=>put_down(false);
