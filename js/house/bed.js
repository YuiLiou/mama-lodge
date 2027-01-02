'use strict';
/* ───────── 躺在床上 ─────────
   跟床互動選「躺一下」。躺著只是站在床上一個走不到的位置（bedSpots），所以不用多傳東西：大家看到這個位置，就畫成躺在床上。
   自己買的床擺在自己蓋的房子裡的人，下線後大家看到的都是躺在那張床上，不管是在哪裡離開的。
   只是畫面上這樣顯示，雲端記的還是離開時的位置，再進來會從那裡開始；就在床上離開的，進來時還躺著 */
const BEDS=new Set(['bed','double']),BED_OLD=new Set(['bed1','bed2']);
const isBed=f=>!!f&&(f.made?BEDS.has(f.t):BED_OLD.has(f.id));
/* 枕頭的位置：單人床一個，雙人床兩個 */
const bedSpots=f=>(f.w>2?[13,35]:[16]).map(x=>({f,x:f.x*T+x,y:f.y*T+30}));
const bedAll=()=>FURN.filter(f=>isBed(f)&&!f.gone).flatMap(bedSpots);
/* 這個人現在躺在哪裡，沒有就是 undefined。下線的人回自己床上睡，位置由 bedTick 改 */
let bedList=[],bedListAt=-9;
const bedNow=()=>{if(clock<bedListAt||clock-bedListAt>.5){bedListAt=clock;bedList=bedAll()}return bedList};
const bedOf=p=>bedNow().find(q=>q.x===Math.floor(p.x)&&q.y===p.y);
/* 自己的床，而且在自己蓋的房子裡：床下的地板是自己鋪的，或圍起來、沒鋪地板 */
const bedHome=(k,f)=>f.made&&f.k===k&&tiles(f).every(([x,y])=>landIn(x,y)&&(LAND_ROOF[built[at(x,y)]]||landFloor(x,y)||landShell[at(x,y)]))&&tiles(f).every(([x,y])=>{const o=obj(W.land[landId(x,y)]);return!o.by||o.by===k});
function bedTick(){const all=bedNow(),used=new Set,key=q=>q.x+'_'+q.y,off=[];
 for(const k of crew()){const p=P[k];if(!here(k)&&!boatSeat(k)){off.push(k);continue}const q=bedOf(p);if(q)used.add(key(q))}
 /* 下線的人：先讓主人回自己的床，再看原本就躺在床上的客人；床被佔了就睡在床腳 */
 const put=(p,q)=>{p.x=p.tx=q.x;p.y=p.ty=q.y;p.walk=0},foot=(p,f)=>{p.x=p.tx=(f.x+f.w/2)*T;p.y=p.ty=(f.y+f.d)*T+10;p.walk=0},guests=[];
 for(const k of off.sort()){const mine=all.filter(q=>bedHome(k,q.f));if(!mine.length){guests.push(k);continue}const q=mine.find(q=>!used.has(key(q)));if(q){used.add(key(q));put(P[k],q)}else foot(P[k],mine[0].f)}
 for(const k of guests){const q=bedOf(P[k]);if(!q)continue;if(used.has(key(q)))foot(P[k],q.f);else used.add(key(q))}}
/* 躺下、起來 */
const bedMine=()=>S&&!S.b&&bedOf(S);
/* 下線的客人不佔位子，會讓到床腳（bedTick）；下線的主人睡在自己床上時，別人不能躺 */
function lieDown(f){if(boatBusy('先下船，再躺下來')||S.z||C||landPlan||!housed(f))return false;const busy=crew().filter(k=>k!==me&&(here(k)||bedHome(k,f))).map(k=>[k,bedOf(P[k])]).filter(([,q])=>q&&q.f===f),free=bedSpots(f).filter(q=>!busy.some(([,b])=>b.x===q.x));
 if(!free.length){toast(`${nick(busy[0][0])}正躺在這張床上`);return false}
 const q=free.sort((a,b)=>Math.abs(a.x-S.x)-Math.abs(b.x-S.x))[0];stopTalk(me);S.x=q.x;S.y=q.y;S.dir=0;S.walk=0;stickOff();keys.clear();
 toast(bedHome(me,f)?'躺好了。你下線後，大家會看到你睡在這張床上':touch?'躺好了，拖曳畫面就會起來':'躺好了，按方向鍵就會起來');beat();return true}
/* 站到床邊走得到的地方，(mx,my) 是想往哪個方向起來 */
function getUp(mx=0,my=0){const q=bedMine();if(!q)return false;const f=q.f,a=[];
 for(let y=f.y-1;y<=f.y+f.d;y++)for(let x=f.x-1;x<=f.x+f.w;x++){const X=x*T+8,Y=y*T+11;if(!block(X,Y)){const dx=X-S.x,dy=Y-S.y,d=Math.hypot(dx,dy)||1;a.push([d-(dx*mx+dy*my)/d*40,X,Y])}}
 if(!a.length)return false;a.sort((p,q)=>p[0]-q[0]);S.x=a[0][1];S.y=a[0][2];near=null;beat();return true}
/* 畫：頭在枕頭上，身體蓋在棉被下面。下線的人多一個 Zzz */
function bedFace(g,r,k,q,cx,cy,t){const X=q.x-cx,Y=q.f.y*T-4-cy;g.drawImage(IMG[roleOf(k)],0,0,32,22,X-16,Y+2,32,22);if(!here(k))snore(g,r,k,X+4,Y+22,t)}
ITEM.push({order:5,label:f=>isBed(f)?'躺一下':'',run:lieDown});
