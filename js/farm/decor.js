'use strict';
/* ───────── 用點數換的田邊裝飾 ───────── 找農會的人換，每種一個，擺在田左邊那一排的三個位置，只好看，不擋路。
   存在 farms 的 b（規則收英文字和 0–99 的數字，不用重貼規則）：1 收著、2–4 擺在上、中、下。沒有就是還沒換。
   累積點數 x 不減，能用的點數＝累積－已經有的裝飾的價錢。所以鍵和 p 上線後都不能改，只能往後加；作物的 gives 不能和這些鍵同名 */
const DECOS={
 decopot:{n:'花盆',p:10,s:'一盆小花'},
 decomill:{n:'風車',p:20,s:'風一吹就轉'},
 decobird:{n:'鳥屋',p:30,s:'偶爾有小鳥停下來'},
 decolamp:{n:'石燈籠',p:40,s:'天黑了會亮'},
 decoowl:{n:'貓頭鷹木雕',p:60,s:'站在木樁上看著你的田'},
 decowheel:{n:'小水車',p:80,s:'慢慢轉，有水花'},
 decotea:{n:'老師傅的茶桌',p:0,lv:5,s:'一壺剛泡好的紅茶，會冒煙'} /* 升上第 lv 級農會送的，不花點數（farmer.js 的 rankGift） */
};
const DECO_AT=[['上面',1.75],['中間',2.69],['下面',3.62]]; /* 底部在田的上緣往下幾格；避開隔壁的稻草人和自己的木牌 */
/* 0 沒有、1 收著、2–4 擺著 */
const decoOf=(k,c)=>{const b=obj(obj(W.farms[k]).b);return Object.hasOwn(b,c)&&b[c]>=1&&b[c]<=4&&Number.isInteger(b[c])?b[c]:0};
/* 三個位置各擺了什麼，空的是空字串 */
const decoRow=k=>DECO_AT.map((_,i)=>Object.keys(DECOS).find(c=>decoOf(k,c)===i+2)||'');
/* 還能用幾點 */
const decoSpare=()=>Math.max(0,farmOf(me).x-Object.keys(DECOS).reduce((n,c)=>n+(decoOf(me,c)?DECOS[c].p:0),0));
/* 換一個，有空位就直接擺上去 */
async function decoBuy(c){if(!Object.hasOwn(DECOS,c)||decoOf(me,c)||decoSpare()<DECOS[c].p||DECOS[c].lv>farmerLv(me))return false;const i=decoRow(me).indexOf(''),ok=await farmSave({[mine4('b',c)]:i+2||1});
 if(ok&&farmPageOpen())decoPage(`換到${DECOS[c].n}了，${i<0?'先幫你收著，選一個位置就會換上去':`擺在田的左邊${DECO_AT[i][0]}`}。`);return ok}
/* 擺到第 i 個位置，-1 是收起來。原本在那裡的會收起來，同一次寫入 */
async function decoMove(c,i){if(!decoOf(me,c)||decoOf(me,c)===i+2)return false;const was=i<0?'':decoRow(me)[i],ok=await farmSave({[mine4('b',c)]:i<0?1:i+2,...(was?{[mine4('b',was)]:1}:{})});
 if(ok&&farmPageOpen())decoPage(i<0?`${DECOS[c].n}收起來了。`:`${DECOS[c].n}擺在${DECO_AT[i][0]}${was?`，${DECOS[was].n}先收起來`:''}。`);return ok}

/* ── 視窗 ── */
function decoPage(note=''){const spare=decoSpare();farmRedo=()=>decoPage(note);
 coopCard=el('div',{className:'farmCard'},el('ul',{className:'guests decos'},...Object.entries(DECOS).map(([c,q])=>{const at=decoOf(me,c),pic=el('canvas',{width:18,height:15,className:'px'});pic.getContext('2d').drawImage(decoPics(c)[0],0,0);pic.setAttribute('aria-hidden','true');
  const spot=(text,i)=>{const b=itemBtn(text,()=>decoMove(c,i),at===(i<0?1:i+2)?'go':'alt');b.setAttribute('aria-label',`${q.n}${i<0?'收起來':'擺在'+text}`);b.setAttribute('aria-pressed',String(at===(i<0?1:i+2)));return b};
  const no=q.lv>farmerLv(me)||spare<q.p,buy=itemBtn(q.lv?no?`${RANKS[q.lv-1][0]}才有`:'農會送你的，擺出來':no?`${q.p} 點，還差 ${q.p-spare} 點`:`用 ${q.p} 點換`,()=>decoBuy(c),no?'alt':'go');buy.disabled=no;buy.setAttribute('aria-label',`${q.n}，${buy.textContent}`);
  return el('li',{},pic,el('div',{},el('b',{textContent:q.n}),el('span',{textContent:q.s})),el('div',{className:'decoActs'},...(at?[...DECO_AT.map(([t],i)=>spot(t,i)),spot('收著',-1)]:[buy])))})));
 itemPage({n:'田邊的裝飾',c:null},`${note}你有 ${spare} 點可以用。擺在田的左邊，朋友經過看得到。`,[coopCard],[]);itemNow=null}

/* ── 圖 ── 18×15，底部對齊，剛好一格高，三個排在一起才不會互相遮住。會動的有好幾張，輪流畫 */
const decoShots={},decoArt=f=>lakeArt(18,15,f);
const decoPics=c=>decoShots[c]??=({
 decopot:()=>[decoArt(r=>{r(4,8,10,7,INK);r(5,9,8,5,'#c9734a');r(5,9,8,2,'#e0966a');r(6,5,6,3,'#3f7d4a');for(const[x,y,h]of[[2,3,'#ff9fc0'],[7,0,'#f0c96d'],[12,3,'#fff6f0']]){r(x,y,5,5,INK);r(x+1,y+1,3,3,h);r(x+2,y+2,1,1,'#b9543f')}})],
 decomill:()=>[0,1].map(f=>decoArt(r=>{r(7,7,4,8,INK);r(8,8,2,7,'#e8dcc0');const h=['#d9434f','#f0c96d','#4f9ab8','#8fd06a'];
  (f?[[3,0,5,5],[10,0,5,5],[10,6,5,5],[3,6,5,5]]:[[7,0,4,5],[10,4,6,4],[7,7,4,5],[2,4,6,4]]).forEach(([x,y,w,t],i)=>{r(x,y,w,t,INK);r(x+1,y+1,w-2,t-2,h[i])});r(7,4,4,4,INK);r(8,5,2,2,'#fff6d0')})),
 decobird:()=>[0,1].map(f=>decoArt(r=>{r(7,12,4,3,INK);r(8,12,2,3,'#a9764a');r(3,6,12,7,INK);r(4,7,10,5,'#e0b67c');r(1,4,16,3,INK);r(4,2,10,3,INK);r(2,4,14,2,'#4b8a66');r(5,3,8,1,'#f2f7fc');r(7,7,4,4,INK);r(6,11,6,1,'#6b452e');if(f){r(9,0,6,4,INK);r(10,1,4,2,'#6fb3dd');r(12,1,1,1,INK);r(14,1,2,1,'#f0c96d')}})),
 decolamp:()=>[decoArt(r=>{r(4,12,10,3,INK);r(5,13,8,1,'#8b91a0');r(6,10,6,3,INK);r(7,10,4,3,'#aab1c0');r(3,4,12,7,INK);r(4,5,10,5,'#8b91a0');r(6,5,6,4,'#ffdf8a');r(8,5,2,4,'#ffc75a');r(1,2,16,3,INK);r(5,0,8,3,INK);r(2,3,14,1,'#aab1c0');r(6,1,6,2,'#aab1c0');r(6,1,6,1,'#f2f7fc')})],
 decoowl:()=>[decoArt(r=>{r(6,12,6,3,INK);r(7,12,4,2,'#8a6340');r(3,1,12,12,INK);r(3,0,3,3,INK);r(12,0,3,3,INK);r(4,2,10,10,'#a9764a');r(4,1,1,2,'#a9764a');r(13,1,1,2,'#a9764a');r(4,3,5,4,'#fbf0d2');r(9,3,5,4,'#fbf0d2');r(6,4,2,2,INK);r(10,4,2,2,INK);r(8,6,2,2,'#f0c96d');r(6,8,6,3,'#d8ae7f');r(7,9,1,1,'#6b452e');r(10,9,1,1,'#6b452e')})],
 decowheel:()=>[0,1].map(f=>decoArt(r=>{r(0,11,18,4,INK);r(1,12,16,2,'#4f8ea6');r(f?3:9,12,5,1,'#a9dcec');r(5,0,8,13,INK);r(3,2,12,9,INK);r(6,1,6,11,'#a9764a');r(4,3,10,7,'#a9764a');r(6,3,6,7,'#3b2a1c');if(f)for(let i=0;i<7;i++){r(5+i,3+i,2,1,'#d8ae7f');r(11-i,3+i,2,1,'#d8ae7f')}else{r(8,2,2,9,'#d8ae7f');r(5,5,8,2,'#d8ae7f')}r(7,4,4,4,INK);r(8,5,2,2,'#f0c96d');r(f?15:16,8,1,2,'#dff2f8');r(f?17:15,6+f*3,1,2,'#a9dcec')})),
 decotea:()=>[0,1].map(f=>decoArt(r=>{r(0,9,18,3,INK);r(2,11,3,4,INK);r(13,11,3,4,INK);r(1,9,16,2,'#a9764a');r(1,9,16,1,'#d8ae7f');r(3,11,1,3,'#6b452e');r(14,11,1,3,'#6b452e');r(4,4,8,6,INK);r(2,5,3,3,INK);r(11,4,3,5,INK);r(5,5,6,4,'#b9543f');r(5,5,6,1,'#e0806a');r(3,6,2,1,'#b9543f');r(12,6,1,1,'#f5f0e4');r(7,3,2,2,INK);r(13,7,4,3,INK);r(14,8,2,1,'#f5f0e4');r(f?3:2,1,1,2,'#eef6ff');r(f?2:3,3,1,2,'#eef6ff');r(f?15:14,3,1,2,'#eef6ff')}))
})[c]();
/* 現在畫哪一張：風車和水車一直轉，小鳥每 20 秒停 6 秒；n 讓每塊田不一樣 */
function decoFrame(c,n,t){const a=decoPics(c);return a[REDUCED||a.length<2?0:c==='decobird'?+((t+n*7)%20<6):Math.floor(t*(c==='decomill'?5:2)+n)%2]}
const decoSpot=(q,i)=>({x:(q.x-.5)*T,y:(q.y+DECO_AT[i][1])*T});
/* field.js 的 farmItems、farmOver 呼叫 */
function decoItems(put,q,n,k,t){decoRow(k).forEach((c,i)=>{if(!c)return;const{x,y}=decoSpot(q,i);put(decoFrame(c,n,t),x-9,y-15,y-2)})}
function decoGlow(g,cx,cy){if(cx>43*T)return;FIELDS.forEach((q,n)=>{const k=fieldWho(n),i=k?decoRow(k).indexOf('decolamp'):-1;if(i<0)return;const s=decoSpot(q,i),X=s.x-cx,Y=s.y-8-cy;if(X>-40&&Y>-40&&X<VW+40&&Y<VH+40)lakeGlow(g,X,Y,36)})}
