'use strict';
const BALL=['#d9566b','#4b7fc4','#5a9c62','#f0c96d','#c98a4a','#7f899c'];
const WINS=[16.5,30.8,36]; /* 牆上的窗，單位是格 */
/* 地板與牆預先畫好 */
const [bgC,bg]=mk(LODGE*T,MH*T),bgPen=snowArt(bgC,bg); /* 只有民宿這一邊，湖在 lake/lake.js 另外畫；積雪在 bgC.snow */
const look=new Int8Array(MW*MH).fill(-1);ROOMS.forEach(([,a,b,c,d],i)=>{for(let y=b;y<=d;y++)for(let x=a;x<=c;x++)look[at(x,y)]=i}); /* 每一格屬於哪個房間 */
const styleOf=(x,y)=>look[at(x,y)]<0?{}:obj(W.styles['r'+look[at(x,y)]]);
/* 一格地面：f 是地面代號（0 是戶外的樹叢，其他見 core/map.js，16 以上是換過的地板樣式），q 是亂數 */
function groundTile(r,q,f,x,y){const X=x*T,Y=y*T;
 if(!f){r(X,Y,T,T,'#16291f');for(let i=0;i<3;i++){const a=X+(q()*9|0),b=Y+(q()*8|0);r(a,b,7,7,'#234632');r(a+1,b,4,3,'#2f5c40');if(q()>.5)r(a+1,b,3,1,'#dfe9f2')}}
 else if(f===1){for(let i=0;i<4;i++){r(X,Y+i*4,T,4,(x*3+y*5+i)%3?'#94663f':'#8a5d39');r(X,Y+i*4+3,T,1,'#704a2e');r(X+((x*7+i*5+y*3)%16),Y+i*4,1,3,'#704a2e')}}
 else if(f===2){r(X,Y,T,T,(x+y)%2?'#c9cfd3':'#a9b8bd');r(X,Y+15,T,1,'#8b9ba2');r(X+15,Y,1,T,'#8b9ba2')}
 else if(f===3){r(X,Y,T,T,'#7a2f3a');r(X,Y,T,T,(x+y)%2?'#7f323d':'#762d38');if((x+y)%4===0){r(X+7,Y+6,2,4,'#c8954f');r(X+6,Y+7,4,2,'#c8954f')}}
 else if(f===4){r(X,Y,T,T,'#4f6a86');for(let i=0;i<5;i++)r(X+q()*15|0,Y+q()*15|0,1,1,i%2?'#5d7a97':'#445d77')}
 else if(f===5){for(let i=0;i<2;i++){r(X+i*8,Y,8,T,(x+i)%2?'#7d6a55':'#74614d');r(X+i*8+7,Y,1,T,'#584838')}}
 else if(f===16){r(X,Y,T,T,'#c3bd7f');for(let i=0;i<8;i++)r(X,Y+i*2,T,1,'#b4ae70');if(x%2)r(X+15,Y,1,T,'#4f5d3a');if(y%3===0)r(X,Y,T,1,'#4f5d3a')}
 else if(f===17){r(X,Y,T,T,(x+y)%2?'#e6e8ee':'#33364a');r(X,Y+15,T,1,(x+y)%2?'#c3c6d2':'#272a3b')}
 else if(f===18){r(X,Y,T,T,(x+y)%2?'#5d9a55':'#569050');for(let i=0;i<4;i++){const a=X+q()*14|0,b=Y+q()*12|0;r(a,b,1,3,'#74b368');r(a+1,b+1,1,2,'#4a7f46')}if((x*7+y*5)%11===0){r(X+6,Y+6,3,3,'#fff');r(X+7,Y+7,1,1,'#f0c96d')}}
 else if(f===19){r(X,Y,T,T,'#d98fa5');for(let i=0;i<5;i++)r(X+q()*15|0,Y+q()*15|0,1,1,i%2?'#eba9bb':'#c97b93')}
 else if(f===7){r(X,Y,T,T,'#6d7280');r(X,Y+15,T,1,'#4b4f5e');r(X+(y%2?15:7),Y,1,T,'#4b4f5e');r(X+2,Y+2,4,1,'#868c9a')}
 else if(f===8&&(plotAt(x,y)>=0))plotGrass(r,q,x,y);
 else if(f===8){r(X,Y,T,T,(x+y)%2?'#487a50':'#457549');for(let i=0;i<3;i++){const a=X+(q()*14|0),b=Y+(q()*12|0);r(a,b+1,1,2,'#5f9566');r(a+2,b,1,3,'#5f9566')}
  if(q()<.16){const a=X+(q()*6|0),b=Y+(q()*9|0);r(a+1,b,7,5,'#c9d8e4');r(a,b+1,9,3,'#c9d8e4');r(a+1,b,6,3,'#eef4fa')}else if(q()<.07){const a=X+4+(q()*6|0),b=Y+4+(q()*6|0);r(a,b+1,3,1,'#fff');r(a+1,b,1,3,'#fff');r(a+1,b+1,1,1,'#f0c96d')}}
 else if(f>10)placeTile(r,q,f,x,y);
 else if(f===9){r(X,Y,T,T,'#8a7355');for(let i=0;i<5;i++)r(X+(q()*14|0),Y+(q()*15|0),2,1,i%2?'#9c8566':'#75603f')}
}
function paint(){const r=bgPen;let s=7;const q=()=>(s=(s*16807)%2147483647)/2147483647;
r(0,0,LODGE*T,MH*T,'#0a0f1a');
for(let y=0;y<LAND;y++)for(let x=0;x<LODGE;x++){const f0=floor[at(x,y)],st=f0&&f0!==6?styleOf(x,y).f|0:0,f=st>5?st+10:st||f0,X=x*T,Y=y*T;
 if(!f&&y>=YARD)groundTile(r,q,0,x,y);
 else if(!f){const below=y+1<MH&&floor[at(x,y+1)]&&floor[at(x,y+1)]!==6,near=[[-1,0],[1,0],[0,-1],[-1,1],[1,1],[0,2],[-1,-1],[1,-1],[-1,2],[1,2]].some(([a,b])=>floor[at(clamp(x+a,0,LODGE-1),clamp(y+b,0,MH-1))]);
  if(below){const c=WALLS[styleOf(x,y+1).w|0]||WALLS[0];r(X,Y,T,T,c[1]);r(X,Y,T,2,c[2]);r(X,Y+11,T,5,c[3]);r(X,Y+11,T,1,c[4]);if(x%2)r(X,Y+2,1,9,c[5])}
  else if(near){r(X,Y,T,T,'#2d3347');r(X,Y+T-1,T,1,'#1f2434')}
 }else groundTile(r,q,f,x,y)
}
landPaint();
/* 走廊地毯邊、客廳地毯 */
if(!obj(W.styles.r3).f){r(2*T,14*T,38*T,2,'#c8954f');r(2*T,17*T-2,38*T,2,'#c8954f')}
if(!obj(W.styles.r1).f){r(18*T,4*T+8,5*T,3*T,'#2f4a7a');r(18*T+3,4*T+11,5*T-6,3*T-6,'#3d5c93');r(18*T+6,4*T+14,5*T-12,3*T-12,'#2f4a7a')}
/* 牆面裝飾 */
const pic=(x,y,c)=>{r(x,y,14,8,INK);r(x+1,y+1,12,6,'#f0c96d');r(x+2,y+2,10,4,c);r(x+2,y+4,10,2,'#2b5a78')};
pic(16*T,13*T+2,'#6f9fd0');pic(12*T,13*T+2,'#e08a5a');pic(24*T,2*T+2,'#6f9fd0');pic(9*T,18*T+2,'#e08a5a');
/* 窗：看得到湖 */
for(const x of WINS){const X=x*T;r(X,2*T+1,26,9,INK);r(X+1,2*T+2,24,7,'#16294a');r(X+1,2*T+6,24,3,'#23446c');r(X+12,2*T+2,1,7,INK);r(X+18,2*T+3,2,2,'#f4f0d0')}
/* 配電箱 */
r(27*T+2,13*T,12,12,INK);r(27*T+3,13*T+1,10,10,'#9aa5b1');r(27*T+5,13*T+3,6,5,'#5d6875');r(27*T+6,13*T+4,1,3,'#e3e8ee');r(27*T+9,13*T+4,1,3,'#e3e8ee');
/* 大門與玄關踏墊 */
r(20*T,26*T+6,32,10,'#6b7a4a');r(20*T+2,26*T+8,28,6,'#7f9058');for(const x of[20*T-4,22*T]){r(x,27*T-2,4,34,INK);r(x+1,27*T-1,2,31,'#a9764a')}
/* 民宿外牆：亮著燈的窗、門口的燈 */
for(const x of[3,7,11,15,25]){r(x*T,28*T+1,20,9,INK);r(x*T+1,28*T+2,18,7,'#f0c96d');r(x*T+1,28*T+2,18,2,'#fbe6a6');r(x*T+9,28*T+2,2,7,INK)}
for(const x of[19*T,22*T+8]){r(x+1,28*T+1,6,9,INK);r(x+2,28*T+2,4,6,'#fbe6a6')}
/* 露台欄杆 */
r(28*T,23*T-3,12*T,3,'#3e3227');for(let x=28*T;x<40*T;x+=12)r(x,23*T-8,2,8,'#3e3227');r(28*T,23*T-9,12*T,2,'#8f7a60');for(let x=0;x<12*T;x++)if(x*7%19>4)r(28*T+x,23*T-10-(x*5%13>7?1:0),1,x*5%13>7?2:1,'#e8f0fb'); /* 欄杆積雪 */
}

/* 家具繪製：r 的原點在圖片左上，W/H 為整張圖大小，e 為立面高 */
const box=(r,x,y,w,h,e,top,front)=>{r(x,y,w,h,INK);r(x+1,y+1,w-2,h-e-1,top);r(x+1,y+h-e,w-2,e-1,front)};
const DRAW={
 fridge(r,W,H){box(r,1,0,W-2,H,H-5,'#e3e8ee','#c3ccd6');r(2,17,W-4,1,INK);r(W-7,8,2,6,'#7c8894');r(W-7,20,2,7,'#7c8894')},
 counter(r,W,H){box(r,0,0,W,H,13,'#d9dde2','#8a5d39');r(6,3,16,7,'#8e98a3');r(7,4,14,5,'#6c7783');r(13,1,2,4,'#e3e8ee');for(let i=0;i<3;i++){r(2+i*16,15,12,9,'#9c6d46');r(12+i*16,18,1,3,'#f0c96d')}},
 stove(r,W,H){box(r,0,0,W,H,13,'#4a505c','#6c7480');r(4,3,9,8,INK);r(5,4,7,6,'#8e98a3');r(19,3,9,8,INK);r(6,16,20,7,INK);r(8,18,16,3,'#3a3f4b')},
 cupboard(r,W,H){box(r,0,0,W,H,H-6,'#a9764a','#8a5d39');for(const x of[2,17]){r(x,8,13,12,INK);r(x+1,9,11,10,'#5c8fa8');r(x+2,14,3,4,'#fff');r(x+7,14,3,4,'#f0c96d');r(x,22,13,11,'#9c6d46')}},
 dining(r,W,H){box(r,0,0,W,H-3,6,'#b98452','#7d5539');r(2,H-4,3,4,INK);r(W-5,H-4,3,4,INK);r(6,6,9,7,'#e9edf4');r(8,8,5,3,'#6fa35c');r(30,8,9,7,'#e9edf4');r(20,14,8,1,'#f0dcb0');r(20,16,8,1,'#f0dcb0')},
 books(r,W,H){box(r,0,0,W,H,H-4,'#a9764a','#6b452e');const c=['#c44b4b','#4b7fc4','#e0b04e','#5a9c62','#8a63b0','#d9dde2'];for(let j=0;j<3;j++){r(2,6+j*10,W-4,8,'#3d281c');for(let i=0;i<9;i++)r(3+i*3,7+j*10+(i*j)%2,2,7,c[(i*2+j)%6])}},
 tv(r,W,H){box(r,0,16,W,H-16,8,'#7d5539','#5a3a29');r(6,0,36,19,INK);r(8,2,32,14,'#243049');r(10,4,12,1,'#3c4d70');r(10,6,7,1,'#3c4d70');r(22,18,4,3,INK)},
 sofa(r,W,H){r(0,0,W,H,INK);r(1,1,W-2,10,'#4f8a86');r(1,11,W-2,H-13,'#3b6e6c');r(1,4,5,H-6,'#5fa09b');r(W-6,4,5,H-6,'#5fa09b');r(W/2-.5|0,2,1,H-5,'#2f5a59');r(3,H-2,3,2,'#5a3a29');r(W-6,H-2,3,2,'#5a3a29')},
 buffet(r,W,H){box(r,0,0,W,H,10,'#f4efe2','#d8cdb6');for(const[x,y,w,h]of[[3,4,12,10],[17,3,10,10],[7,16,8,8]])r(x,y,w,h,'#fffaf0');r(4,5,10,8,'#c98a4a');r(6,7,6,4,'#fffaf0');r(18,4,8,8,'#d9566b');r(20,6,4,4,'#ffe3dc');r(8,17,6,6,'#8fc7d8');r(20,16,4,8,'#6d3b7a')},
 plant1(r,W,H){r(4,H-10,8,10,INK);r(5,H-9,6,8,'#b5683c');r(1,4,14,13,INK);r(2,5,12,11,'#3f8549');r(6,1,4,6,'#63b35c');r(3,7,3,3,'#63b35c');r(10,9,3,3,'#63b35c')},
 shelf(r,W,H){box(r,0,0,W,H,H-4,'#8e98a3','#3b4252');for(let j=0;j<3;j++){r(2,14+j*10-1,W-4,1,'#8e98a3');for(let i=0;i<3;i++){r(4+i*9,7+j*10,6,6,INK);r(5+i*9,8+j*10,3,3,i===j?'#5c8fb5':'#566072')}}},
 drybox(r,W,H){box(r,0,0,24,H,H-4,'#5d6875','#3b4252');r(3,7,18,H-11,'#c9e2ec');r(3,15,18,1,'#5d6875');r(3,23,18,1,'#5d6875');r(5,10,6,4,INK);r(13,18,5,4,INK);r(23,6,8,H-7,INK);r(24,7,6,H-9,'#9fc3d1');r(17,2,3,1,'#53d06a')},
 stand(r,W,H){r(7,12,2,H-14,INK);r(3,H-4,10,2,INK);r(2,0,12,13,INK);r(3,1,10,11,'#fbf0d2');r(5,3,6,7,'#fff')},
 desk(r,W,H){box(r,0,4,W,H-4,10,'#b98452','#8a5d39');r(9,0,15,12,INK);r(10,1,13,9,'#33506b');r(12,3,4,5,'#e8b08f');r(18,4,4,1,'#8fd0ff');r(26,8,3,4,'#f0c96d')},
 props(r,W,H){box(r,0,3,W,H-3,11,'#8a5d39','#a9764a');r(3,0,8,8,'#d9566b');r(12,1,8,7,'#4b7fc4');r(21,0,8,8,'#efd277');r(13,15,6,4,'#f0c96d')},
 vanity(r,W,H){r(6,0,20,17,INK);r(7,1,18,15,'#f0c96d');r(9,3,14,12,'#a9cfe0');r(11,4,3,6,'#e5f5fb');box(r,0,16,W,H-16,9,'#e8c9c9','#c99a9f');r(4,18,3,3,'#d23c3c');r(25,18,4,3,'#fff')},
 wardrobe(r,W,H){box(r,0,0,W,H,H-4,'#a9764a','#8a5d39');r(3,7,12,H-11,'#9c6d46');r(17,7,12,H-11,'#9c6d46');r(15,5,2,H-7,INK);r(12,20,2,4,'#f0c96d');r(18,20,2,4,'#f0c96d')},
 bed1(r,W,H){r(0,0,W,H,INK);r(1,1,W-2,8,'#8a5d39');r(2,7,W-4,H-12,'#eef0f5');r(5,9,W-10,8,'#fff');r(5,16,W-10,1,'#c3c6da');r(2,22,W-4,H-27,'#c45a62');r(2,22,W-4,3,'#e88a88');r(1,H-5,W-2,4,'#7d5539')},
 luggage(r,W,H){r(5,0,6,5,INK);r(6,1,4,4,'#8e98a3');r(1,4,14,H-5,INK);r(2,5,12,H-7,'#e0953e');r(5,5,1,H-7,'#b87428');r(10,5,1,H-7,'#b87428');r(3,H-1,2,1,INK);r(11,H-1,2,1,INK)},
 shoes(r,W,H){box(r,0,0,W,H,H-7,'#b98452','#6b452e');for(let j=0;j<2;j++)for(let i=0;i<4;i++){r(4+i*11,10+j*9,8,5,'#3d281c');r(5+i*11,12+j*9,3,3,['#d23c3c','#fff','#4b7fc4','#2a2833'][(i+j)%4]);r(9+i*11,12+j*9,3,3,['#d23c3c','#fff','#4b7fc4','#2a2833'][(i+j)%4])}},
 router(r,W,H){box(r,0,8,W,H-8,9,'#b98452','#8a5d39');r(8,0,1,9,INK);r(22,0,1,9,INK);r(6,7,19,7,INK);r(7,8,17,5,'#e3e8ee');r(3,20,10,1,INK)},
 reception(r,W,H){box(r,0,0,W,H,14,'#c89a63','#7d5539');r(8,3,12,7,'#fbf0d2');r(10,5,8,1,'#7a6a55');r(10,7,6,1,'#7a6a55');r(34,4,5,5,'#f0c96d');r(4,15,W-8,7,'#8f6444')},
 umb(r,W,H){r(4,6,2,9,'#4b7fc4');r(8,2,2,12,'#d23c3c');r(11,5,1,9,'#f0c96d');r(2,10,12,H-10,INK);r(3,11,10,H-12,'#5d6875')},
 deck(r,W,H){r(1,0,14,12,INK);r(2,1,12,10,'#d8c7a8');r(7,12,2,H-12,INK);r(4,3,5,5,'#b3323e');r(10,5,3,3,'#fff')},
 scope(r,W,H){r(7,12,2,14,INK);r(3,H-3,3,3,INK);r(10,H-3,3,3,INK);r(1,3,14,8,INK);r(2,4,12,6,'#e0b04e');r(12,3,3,8,'#8fd0ff')}
};
DRAW.gacha=(r,W,H)=>{r(1,1,14,16,INK);r(2,2,12,14,'#cfe6f0');[[3,10,0],[7,11,1],[11,10,3],[5,7,2],[9,7,4],[3,4,5],[8,4,0]].forEach(([x,y,c])=>r(x,y,3,3,BALL[c]));r(3,3,1,9,'#fff');r(0,16,16,H-17,INK);r(1,17,14,H-19,'#d23c3c');r(1,17,14,1,'#ff8a84');r(3,20,5,5,INK);r(4,21,3,3,'#f0c96d');r(10,20,3,1,INK);r(9,H-7,5,4,INK)};
DRAW.plant2=DRAW.plant1;DRAW.bed2=DRAW.bed1;
/* 原有家具換顏色：每件挑出代表它的幾個顏色，寫上深淺（0 主色、1 最亮、-1 最暗、-2 接近外框），
   畫的時候換成新顏色裡同樣深淺的色，外框、玻璃、杯子和書這些小東西維持原樣 */
const DYES={
 fridge:{'#e3e8ee':.35,'#c3ccd6':-.15},counter:{'#8a5d39':-.6,'#9c6d46':0},stove:{'#4a505c':-.7,'#6c7480':0},
 cupboard:{'#a9764a':.3,'#8a5d39':-.5,'#9c6d46':0},dining:{'#b98452':-.25,'#7d5539':-1},books:{'#a9764a':.4,'#6b452e':-.2,'#3d281c':-1.4},
 tv:{'#7d5539':.2,'#5a3a29':-.5},sofa:{'#4f8a86':0,'#3b6e6c':-.6,'#5fa09b':.5,'#2f5a59':-1},buffet:{'#f4efe2':.3,'#d8cdb6':-.4},
 plant1:{'#b5683c':0},shelf:{'#8e98a3':.3,'#3b4252':-1},drybox:{'#5d6875':0,'#3b4252':-.6},stand:{'#fbf0d2':0},
 desk:{'#b98452':0,'#8a5d39':-.7},props:{'#8a5d39':-.8,'#a9764a':0},vanity:{'#e8c9c9':.4,'#c99a9f':-.3},
 wardrobe:{'#a9764a':.4,'#8a5d39':-.6,'#9c6d46':0},bed1:{'#c45a62':0,'#e88a88':.7,'#8a5d39':-.8,'#7d5539':-1},luggage:{'#e0953e':0,'#b87428':-.8},
 shoes:{'#b98452':.2,'#6b452e':-.4,'#3d281c':-1.5},router:{'#b98452':.2,'#8a5d39':-.5},reception:{'#c89a63':.2,'#7d5539':-.8,'#8f6444':-.2},
 gacha:{'#d23c3c':0,'#ff8a84':.8},umb:{'#5d6875':0},deck:{'#d8c7a8':.45},scope:{'#e0b04e':0}
};
DYES.plant2=DYES.plant1;DYES.bed2=DYES.bed1;
const mixHue=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
const dyeShade=([,main,dark,light],v)=>v>=0?mixHue(main,light,v):v>=-1?mixHue(main,dark,-v):mixHue(dark,INK,-1-v);
/* 每件每色只畫一次；c 是 null 就是原色 */
const basicPics={};
function basicPic(f,c=null){return basicPics[f.id+(c??'')]??=(()=>{const w=f.w*T,h=f.d*T+f.e,[e,g]=mk(w,h),r=rect(g),to={};if(c!==null)for(const k in DYES[f.id])to[k]=dyeShade(COLORS[c],DYES[f.id][k]);DRAW[f.id]((x,y,a,b,k)=>r(x,y,a,b,to[k]||k),w,h);return e})()}
FURN.forEach(f=>{f.c=null;f.img=basicPic(f);f.h=f.d*T+f.e});
