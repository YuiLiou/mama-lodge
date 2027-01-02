'use strict';
/* ───────── 換顏色、右下角的「蓋房子」按鈕 ─────────
   站在空地上時，右下角多一顆和招式一樣的圓按鈕，打開「蓋房子」選單（和右上角的、按 B 是同一個）。
   選單裡選「換顏色」，點自己的房子選到整棟（和拆房子選的範圍一樣，見 pack.js 的 packHouse），再挑牆和地板的樣式：
     landPlan.paint = {id 點到的那一格, look 牆門窗要換成第幾種, floor 地板要換成第幾種, ids 整棟, n 會變的有幾格}
   會變的格子放進 landPlan.want（多一個 paint），畫面上先看得到，按「換顏色」才和其他草稿一起付錢、一起寫入（landBuild）。
   每格收原價的一半：原價扣掉拆掉會退的那一半，和自己在上面重畫一格一樣 */
const paintTo=(q,t)=>{const k=LAND_OF[t];return k==='floor'?q.floor??t:['wall','door','window'].includes(k)?LAND_KINDS[k].from+(q.look??t%10):t};
const paintCost=t=>landPrice(t)-landBack(t);
function paintTap(x,y){const p=landPlan,id=[landId(x,y),landId(x,y+1)].find(packCell),o=W.land[landId(x,y)];
 if(!id)return landHint(!o?'要點自己蓋的房子':o.by!==me?`這是${landWho(o.by)}蓋的`:'小路沒有別的顏色');
 if(p.paint&&p.paint.ids&&p.paint.ids.includes(id))return paintShelf();
 p.paint={id};p.hint='';landRefresh();paintShelf()}
/* 由 landReview 呼叫：把會變的格子放進草稿。正在畫、正要拆的格子照原本的 */
function paintReview(){const p=landPlan,q=p.paint;if(!q)return;if(p.tool!=='paint'||!packCell(q.id)){p.paint=null;return}
 q.ids=packHouse(q.id);q.n=0;for(const id of q.ids){const o=W.land[id],{top,low}=landParts(o),to=landJoin({top:paintTo(q,top),low:paintTo(q,low)});if(landSame(o,to)||p.cells.has(id)||p.drops.has(id))continue;p.want.set(id,{x:o.x,y:o.y,...to,paint:true});q.n++}}
/* 挑樣式：選一種就先關掉，看看畫面上好不好看；要再挑就按「選顏色」或再點一次房子 */
function paintShelf(){const q=landPlan&&landPlan.paint;if(!q||landBusy)return;if(!q.ids)landRefresh();const e=$('landPickList'),own=q.ids.flatMap(id=>Object.values(landParts(W.land[id]))).filter(t=>t>=0),has=f=>own.some(t=>f(LAND_OF[t]));
 const part=(title,names,box,fits,shot)=>{const ts=own.filter(t=>fits(LAND_OF[t]));if(!ts.length)return[];return[el('h3',{textContent:title}),el('div',{className:'goods small'},...names.map((n,i)=>{const cost=ts.reduce((s,t)=>s+(paintTo({[box]:i},t)===t?0:paintCost(t)),0);
  return tile(shot(i),n,cost?`${cost} 枚`:'現在的',()=>{const now=landPlan&&landPlan.paint;if(!now)return;now[box]=i;$('landPick').close();landRefresh()},q[box]===i)}))]};
 e.replaceChildren(el('p',{className:'hint',textContent:'整棟一起換，每格收原價的一半。選好會先畫給你看，按「換顏色」才付錢。'}),
  ...part('牆、門和窗戶',LAND_LOOKS.map(c=>c[0]),'look',k=>['wall','door','window'].includes(k),i=>landShot([[0,0,10+i],[1,0,30+i],[2,0,10+i]],3,1)),
  ...part('地板',LAND_FLOORS,'floor',k=>k==='floor',i=>landShot([0,1,2].flatMap(x=>[[x,0,i],[x,1,i]]),3,2)),...(has(k=>k!=='fence'&&k!=='path')?[]:[el('p',{textContent:'圍籬只有一種顏色。'})]));landPicker('換顏色')}
/* 上面那一條列的字和按鈕，由 landRefresh 呼叫 */
function paintWords(tap){const p=landPlan,q=p.paint;if(!q)return p.n?null:{sum:'',why:clock<p.till?p.hint:'',help:`${tap}自己的房子，挑新的顏色，收一半的錢`};
 const all=[q.look!==undefined&&LAND_LOOKS[q.look][0],q.floor!==undefined&&LAND_FLOORS[q.floor]].filter(Boolean).join('、');return{sum:p.n?`${p.n} 格，${p.cost<0?`拿回 ${-p.cost}`:p.cost} 枚`:'',why:p.why,help:!all?'按「選顏色」挑一種':q.n?`換成${all}`:`已經是${all}了`}}
function paintButtons(){const p=landPlan;if(p.tool!=='paint')return;const a=$('landPack'),b=$('landOk');a.hidden=!p.paint;a.textContent='選顏色';a.disabled=landBusy;if(p.paint&&!landBusy)b.textContent='換顏色'}
/* 選到的那一棟外圍描一圈，不塗顏色，才看得到換過的樣子 */
function paintOver(r,cx,cy){const q=landPlan.paint,all=new Set(q.ids),c='#d8f0ff';for(const id of q.ids){const{x,y}=obj(W.land[id]);if(x===undefined)continue;const X=x*T-cx,Y=y*T-cy;if(X<-T||Y<-T||X>VW||Y>VH)continue;
  const top=!all.has(landId(x,y-1)),up=top&&landTall(landAt(x,y))?11:0;if(top)r(X,Y-up,T,2,c);if(!all.has(landId(x,y+1)))r(X,Y+T-2,T,2,c);if(!all.has(landId(x-1,y)))r(X,Y-up,2,T+up,c);if(!all.has(landId(x+1,y)))r(X+T-2,Y-up,2,T+up,c)}}

/* ───────── 右下角的圓按鈕 ───────── 每一格由 landTick 呼叫 */
function landButton(){const on=playing&&onLand()&&!S.z&&!C&&!landPlan&&!open()&&!arrive;if($('landBtn').hidden===on)$('landBtn').hidden=!on}
$('landBtn').onclick=()=>{$('landBtn').blur();landShop()};
