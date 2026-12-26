'use strict';
/* ───────── 雲端設定 ─────────
   在自己電腦上試玩（npm start）一律用本機的存檔，不會連到這裡。
   正式上線要填入 Firebase 專案的資料庫網址和網頁 API 金鑰；金鑰本來就是公開的，擋人靠的是存取規則 */
const CLOUD={db:'https://mama-mmo-14a70-default-rtdb.asia-southeast1.firebasedatabase.app',key:'AIzaSyA7oTK6vKBn0hzlQPFSqcYSCOLKCBNJaqw'};

const $=id=>document.getElementById(id),T=16,INK='#1b1626';
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ───────── 人物 ───────── line：還沒寫留言時的預設 */
const CAST={
 kucha:{n:'茶哥',line:'先別動，這個角度很好。'},mama:{n:'馬馬',line:'改造預算？老闆說不足喔～我聽說的。'},gage:{n:'嘎哥',line:'本席建議成立裝潢專案小組。'},alu:{n:'阿嚕',line:'這張沙發破壞了世界的構圖。'},
 zirou:{n:'紫柔',line:'光打好，什麼家具都好看。'},ange:{n:'安哥',line:'冰箱不要搬太遠，我找不到宵夜。'},huajiang:{n:'花醬',line:'手工花生醬，參觀民宿買二送一。'},lulu:{n:'LuLu',line:'吾在闇影之中，守護這張沙發。'},
 guagua:{n:'呱呱',line:'拜託不要把家具放在我會滑倒的地方。'},jincheng:{n:'晉丞',line:'不是我搬的！真的不是我！'},afu:{n:'阿甫',line:'這裡差一座無人機停機坪。'}
};
const KEYS=Object.keys(CAST);
/* 共用小工具：mk 開一張畫布、rect 畫方塊、el 做網頁元素 */
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return[c,g]};
const rect=g=>(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
/* 積雪另外畫一層，下雨和晴天才能融掉：snowPen 看顏色分，SNOW 裡的顏色畫到 h（積雪那張），其他的畫到 r，順便擦掉底下的雪。
   所以 SNOW 的顏色只能拿來畫戶外的雪，別的白色要換一個；snowArt 給一張圖加上積雪層（c.snow），用 core/sky.js 的 drawSnowy 畫出來 */
const SNOW=new Set(['#f2f7fc','#c9d8e8','#e6eff7','#e8f0fb','#d5e2ee','#c5d3e4','#eef4fa','#c9d8e4','#dfe9f2','#dbe6f0','#e2ebf4','#b4c6d6']);
const snowPen=(r,h)=>{const s=rect(h);return(x,y,w,e,c)=>{if(SNOW.has(c))s(x,y,w,e,c);else{r(x,y,w,e,c);h.clearRect(x,y,w,e)}}};
const snowArt=(c,g)=>{const[e,h]=mk(c.width,c.height);c.snow=e;return snowPen(rect(g),h)};
const el=(n,o={},...c)=>{const e=Object.assign(document.createElement(n),o);e.append(...c);return e};
