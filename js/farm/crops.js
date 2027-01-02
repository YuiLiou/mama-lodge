'use strict';
/* ───────── 作物 ─────────
   n 名稱、gives 收成後是哪一種材料、min 幾分鐘長好、get 一壟收幾份、q 做完幾個任務才能種。
   第一批（first 開頭）是任務專用的，幾分鐘就熟，新玩家才不用等：做完 till 個任務、或手上已經有 need 份，就不再給。
   代號會寫進 farms 的 b 和每一壟的 c，上線後不能改。雲端規則只檢查格式，加新作物不用重貼規則 */
const CROPS={
 firstrice:{n:'第一批稻米',gives:'rice',min:3,get:4,q:2,till:5,need:2},
 greens:{n:'青菜',gives:'greens',min:10,get:4,q:5},
 rice:{n:'稻米',gives:'rice',min:60,get:6,q:5},
 yam:{n:'地瓜',gives:'yam',min:120,get:8,q:6},
 millet:{n:'小米',gives:'millet',min:480,get:10,q:7},
 tea:{n:'紅茶',as:'茶葉',gives:'tea',min:240,get:6,q:7,lv:4}, /* as 是收下來的材料叫什麼；lv 是農夫第幾級才能種（farmer.js） */
 firstgreens:{n:'第一批青菜',gives:'greens',min:2,get:4,q:5,till:7,need:4},
 firstyam:{n:'第一批地瓜',gives:'yam',min:3,get:4,q:6,till:7,need:4}
};
const CROP_MOST=99,CROP_WET=.1,CROP_WETS=3; /* 每種最多存幾份、澆一次快多少、一壟最多算幾次 */
const cropOk=c=>typeof c==='string'&&Object.hasOwn(CROPS,c);
const cropStock=c=>CROPS[c].as||CROPS[c].n;
const needText=need=>Object.entries(need).map(([c,n])=>`${cropStock(c)} ${n} 份`).join('、');

/* ── 圖 ── 一格一株，四個階段：發芽、長葉、長高、熟了。底部對齊格子的下緣 */
const cropPics={};
function cropPic(c,s){c=CROPS[c].gives;return cropPics[c+s]??=(()=>{const[e,g]=mk(16,22),r=rect(g),D='#2f6b3c',M='#4f9a4e',L='#8fd06a';
 if(s===0){for(const x of[4,10]){r(x,17,2,4,D);r(x-2,15,3,2,M);r(x+1,14,3,2,L)}return e}
 if(c==='rice'){const h=[0,7,12,14][s],k=s===3?'#c9a23a':D,l=s===3?'#f0cf62':s===2?M:L;
  for(const x of[2,5,8,11,13]){r(x,21-h+(x%3),1,h-x%3,k);r(x+1,22-h+(x%2),1,h-2,l)}
  if(s===3)for(const[x,y]of[[1,6],[5,5],[9,6],[12,7]]){r(x,y,3,5,INK);r(x,y+1,2,3,'#ffe487');r(x+1,y+3,2,2,'#f0b93e')}
  else if(s===2)for(const x of[3,9,12])r(x,9,2,3,L)}
 else if(c==='greens'){const w=[0,8,12,14][s],x=8-w/2;r(x,20-w*.6|0,w,w*.6|0,INK);r(x+1,21-w*.6|0,w-2,(w*.6|0)-2,s===3?'#5fb84f':M);for(let i=0;i<3;i++)r(x+1+i*(w-4)/2|0,18-w*.6-i%2*2|0,3,5,i%2?L:s===3?'#7fd062':M);r(6,18,4,3,'#eef6dc')}
 else if(c==='yam'){const w=[0,8,13,14][s],x=8-w/2;r(x,14,w,6,D);for(let i=0;i<w;i+=4){r(x+i,13+i%3,3,3,M);r(x+i+1,12+i%3,2,1,L)}if(s>1)for(const q of[3,10])r(q,12,1,2,'#d9a8e0');
  if(s===3)for(const[a,b]of[[2,16],[9,17]]){r(a,b,6,5,INK);r(a+1,b+1,4,3,'#c9605a');r(a+1,b+1,2,1,'#ef9a86')}}
 else if(c==='tea'){const h=[0,8,12,14][s],w=[0,10,14,16][s],x=8-w/2;r(7,18,2,4,'#6b452e');r(x+1,20-h,w-2,h,INK);r(x,22-h,w,h-4,INK);r(x+2,21-h,w-4,h-2,'#2f6b3c');r(x+1,23-h,w-2,h-6,'#2f6b3c');for(let i=0;i<w-4;i+=3)r(x+2+i,24-h+i*2%5,2,2,M);
  if(s>1)for(const[a,b]of s===3?[[2,0],[7,-2],[12,0],[4,5],[10,4]]:[[3,1],[10,1]]){r(a,19-h+b+2,3,2,L);r(a+1,19-h+b,1,3,s===3?'#e2f59a':L)}}
 else{const h=[0,7,13,16][s];for(const x of[3,8,12]){r(x,21-h,1,h,s===3?'#9a8a3a':D);r(x-2,19-h*.4|0,2,2,M);r(x+1,18-h*.6|0,2,2,L)}
  if(s>1)for(const x of[2,7,11]){const k=s===3?['#d9772e','#f4ad4e']:['#5f9a4e','#8fc46a'];r(x,20-h-1,3,7,INK);r(x,20-h,3,5,k[0]);r(x,20-h,1,4,k[1])}}
 return e})()}
/* 材料的小圖，視窗裡用 */
const cropIcon=c=>{const e=el('canvas',{width:16,height:22,className:'px'});e.getContext('2d').drawImage(cropPic(c,3),0,0);e.setAttribute('aria-hidden','true');return e};
