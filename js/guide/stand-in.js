'use strict';
/* ───────── 介紹頁的替身 ─────────
   介紹頁直接載入遊戲的戰鬥檔案，招式示範才會和遊戲一模一樣。
   連線、錢包、操作、對話、鏡頭這些檔案沒有載入，它們的名字由這裡代替。
   這一頁不連線：put 什麼都不送。遊戲檔案用到新的共用名稱時，npm test 會說缺了哪一個，補在這裡就好 */
const IMG={},FACE={},P={},keys=new Set(),joy={x:0,y:0};
let me='',playing=false,S=null,C=null,clock=0,skew=0,landPlan=null,touch=true,money=0,cues=[];
let cv=null,VW=170,VH=112;const cutTop=()=>6;const cam={x:0,y:0};
const NOW=0,here=k=>!!P[k],crew=()=>Object.keys(P),placeOf=()=>'wild',roleOf=k=>k,nick=k=>CAST[k].n,open=()=>false,dozing=()=>false,block=()=>false,onLand=()=>false;
function put(){return Promise.resolve()}
function toast(){}function say(){}function ui(){}function beat(){}function save(){}function cash(){}function stickOff(){}function show(){}
const starving=()=>false,toastT=0,farmerLv=()=>2;function bellyCast(){}function dozeTick(){}function tourKill(){}
function potionButtons(){}function brewMark(){}
/* 和 core/purse.js 的錢幣同一個樣子 */
function coin(g,x,y){const r=rect(g);r(x+5,y+1,6,14,INK);r(x+3,y+2,10,12,INK);r(x+2,y+4,12,8,INK);r(x+5,y+2,6,12,'#f0c96d');r(x+4,y+3,8,10,'#f0c96d');r(x+3,y+5,10,6,'#f0c96d');r(x+5,y+3,5,1,'#fff1b0');r(x+4,y+4,1,5,'#fff1b0');r(x+7,y+5,2,6,'#9a6f1f')}
