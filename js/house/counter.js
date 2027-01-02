'use strict';
/* ───────── 民宿櫃檯 ─────────
   買東西要到玄關找櫃檯人員。櫃檯就是原本的家具「登記櫃檯」（代號 reception），大家還是能搬、能換顏色，
   但是不能收進倉庫，也不能搬出民宿。櫃檯人員跟著櫃檯走，只是畫出來的：不擋路、不佔格子、不寫到雲端，
   說的話也只有自己看得到（台詞在 counter-lines.js）。
   舊的存檔裡，櫃檯可能已經收進倉庫、放在空地上，或被家具整個圍住；這時候櫃檯人員改站在玄關走得到的地方，一樣買得到東西。
   蓋房子不用找櫃檯，右上角的按鈕和 B 直接打開（land.js 的 landShop），那裡也能買家具 */
const STAFF='~staff',isCounter=f=>f.id==='reception',counterIn=(x,y)=>x<LODGE&&y<YARD-2; /* counterIn：這一格在不在民宿的屋子裡 */

/* 現在的狀況：desk 櫃檯能不能用、x y 櫃檯人員的腳、spot 給地圖和箭頭用的位置（都是點）。
   家具一有變動，map.js 會把 reached 換成新的，這裡才重算 */
let counterMemo=null;
function counterMan(){reached??=reachOf(solid);if(counterMemo&&counterMemo.from===reached)return counterMemo;
 const f=F.reception,free=([x,y])=>walk(x,y)&&!solid[at(x,y)],own=tiles(f).sort((a,b)=>Math.abs(a[0]-f.x-1)-Math.abs(b[0]-f.x-1)),mid=([x,y])=>({x:(x+.5)*T,y:(y+.5)*T});
 const by=!f.gone&&own.every(([x,y])=>counterIn(x,y))&&own.find(([x,y])=>[[x,y-1],[x,y+1],[x-1,y],[x+1,y]].some(q=>free(q)&&reached[at(...q)]));let stand;
 if(by){ /* 先站後面，再來是左右，最後才站前面；盡量和櫃檯在同一個房間 */
  const all=[...own.map(([x,y])=>[x,y-1]),[f.x-1,f.y],[f.x+f.w,f.y],...own.map(([x,y])=>[x,y+1])].filter(free);stand=all.find(q=>look[at(...q)]===look[at(f.x,f.y)])||all[0]}
 else{const[,a,b,c,d]=ROOMS[5],all=[];for(let y=b;y<=d;y++)for(let x=a;x<=c;x++)all.push([x,y]);
  stand=all.sort((p,q)=>Math.hypot(p[0]-17,p[1]-22)-Math.hypot(q[0]-17,q[1]-22)).find(q=>free(q)&&reached[at(...q)])||DOOR}
 return counterMemo={from:reached,desk:!!by,x:(stand[0]+.5)*T,y:stand[1]*T+14,spot:mid(by||stand)}}
/* 給小地圖和新手目標用：現在要去哪裡買東西 */
function counterSpot(){const{x,y}=counterMan().spot;return{x,y}}

/* ───────── 走過去、按按鈕 ───────── core/update.js 找最近的東西時會問；(px,py) 是面前的那一點 */
const counterWord=()=>talking(STAFF)?'下一句':'買東西',counterUse=()=>{if(!skipLine(STAFF))counterMenu()};
function counterNear(px,py){const m=counterMan();return Math.hypot(m.x-S.x,m.y-S.y)<26?{staff:true,word:counterWord(),use:counterUse,x:m.x,y:m.y-32,d:Math.hypot(m.x-px,m.y-py)-7}:null}
/* 櫃檯這件家具也一樣能按；放在買不到東西的地方時（舊存檔），就只是普通的家具 */
Object.defineProperties(F.reception,{word:{get:()=>counterMan().desk?counterWord():''},use:{get:()=>counterMan().desk?counterUse:null}});
function counterMenu(){const desk=counterMan().desk,f=F.reception;
 npcAsk([[STAFF,'櫃檯人員',lakeWord('staff')+'要買東西，還是聊聊天？']],[['買東西',counterShop],['聊聊',()=>counterChat()],['搭車去打史萊姆',()=>truckAsk('camp')],...(desk?[['整理櫃檯',()=>{if(!housed(f))return;itemPage(f,'搬動和換顏色，動的是這張櫃檯。',[],itemActs(f,talkTo))}]]:[]),['先不用']])}
/* 打開櫃檯，停在上次看的那一頁 */
function counterShop(){if(C||landPlan||open())return;if(shopLand||shopMall)tab=counterTab;shopLand=shopMall=false;petWord='';roomPick=pickF=pickW=-1;showShop();$('shelf').scrollTop=0}

/* ───────── 要擺在哪裡 ─────────
   人在玄關，所以在空地上有房子的人，拿到家具時先問要從哪裡開始擺；沒有房子就直接擺，不多一步。
   go(z)：z 是第幾塊空地，-1 是民宿（-2 是人站在空地上、但是要放民宿）。
   沒鋪地板也能放的東西（f.yard），有蓋牆、門、窗或圍籬就算有家 */
const landHomes=f=>PLOTS.map((_,z)=>z).filter(z=>homeCells(z,f).length);
const homeCells=(z,f)=>Object.keys(W.land).filter(id=>obj(W.land[id]).by===me&&(f&&f.yard?packCell(id):LAND_OF[landRead(id)]==='floor')&&plotAt(W.land[id].x,W.land[id].y)===z).map(id=>[W.land[id].x,W.land[id].y]);
let placeLast=null; /* 上次選哪裡，下次先選好。還沒選過時，從「蓋房子」買的先選自己的房子 */
function placeAsk(f,go){const homes=landInside()||isCounter(f)?[]:landHomes(f);if(!homes.length)return go(-1);
 const a=[-1,...homes],now=placeLast===null&&shopLand?1:Math.max(0,a.indexOf(placeLast)),acts=a.map((z,i)=>itemBtn(z<0?'擺在民宿':`擺在我的房子（${PLOTS[z].n}）`,()=>{$('item').close();placeLast=z;go(z<0&&onLand()?-2:z)},i===now?'go':'alt'));
 itemPage(f,'選好就從那裡開始擺，人不用過去。',[],acts,'先不要');itemNow=null;$('itemClose').className='alt';acts[now].focus()}
/* 自己的房子裡放得下的位置，從房子中間往外找，地板先找，再找房子裡和旁邊的草地（f.yard）；都放不下就停在中間，讓玩家自己移 */
function homeRoom(f,z){const a=homeCells(z,f),mx=a.reduce((n,q)=>n+q[0],0)/a.length,my=a.reduce((n,q)=>n+q[1],0)/a.length,far=([x,y])=>Math.hypot(x+(f.w-1)/2-mx,y+(f.d-1)/2-my);
 const near=l=>l.sort((p,q)=>far(p)-far(q)),fits=([x,y])=>!problem(f,x,y),spot=near(a).find(([x,y])=>tiles(f,x,y).every(([i,j])=>landFloor(i,j)&&(f.flat||!solid[at(i,j)]||f.tiny&&!!deskAt(i,j,f)))&&fits([x,y]));if(spot||!f.yard)return spot||a[0];
 const grass=new Map();for(const[x,y]of a)for(let j=y-2;j<=y+2;j++)for(let i=x-2;i<=x+2;i++)if(plotAt(i,j)===z&&landAt(i,j)<0&&!solid[at(i,j)])grass.set(at(i,j),[i,j]);
 return near([...grass.values()]).slice(0,80).find(fits)||a[0]}

/* ───────── 聊聊 ───────── 第一次先打招呼，說這個角色專屬的那一段；之後輪流說共用的。登記櫃檯原本的台詞也由櫃檯人員來說 */
const counterTold={};let counterHi=0;
function counterDeck(r){const f=F.reception,old=[0,1].map(v=>()=>thingTalk(me,f,v,r)),fan=thingFan(me,f,r)?[()=>thingTalk(me,f,4,r)]:[],cut=l=>l.map(x=>[x[0],x.slice(2)]);
 const small=COUNTER_SMALL.map(l=>()=>cut(l).map(([w,s])=>[w,w==='p'?selfWord(r,s):s]));
 return[()=>[['i',COUNTER_HI[counterHi++%COUNTER_HI.length]],...cut(COUNTER_TALK[r])],...fan,small[0],old[0],small[1],small[2],old[1],...small.slice(3)]}
/* 用畫面下方的對話框，按一下才說下一句（social/npc-talk.js）。auto 是閒晃時自己來聊：不能開視窗，用頭上的泡泡 */
function counterChat(auto=false){if(S.z||auto&&skipLine(STAFF))return;stopTalk(me);const r=roleOf(me),deck=counterDeck(r),n=counterTold[r]=((counterTold[r]??-1)+1)%deck.length,m=counterMan(),x=m.x-S.x,y=m.y-S.y;
 S.dir=Math.abs(x)>Math.abs(y)?(x<0?1:2):(y<0?3:0);const l=deck[n]();
 if(auto)perform(me,STAFF,l.map(([w,s])=>[w==='i'?STAFF:me,s]));else npcSay(l.map(([w,s])=>w==='i'?[STAFF,'櫃檯人員',s]:[r,nick(me),s]))}

/* ───────── 畫出來 ───────── 藍綠色的制服和小圓帽，瞇著眼睛笑。wave 是揮手，low 是頭低一點（呼吸） */
const staffPics={};
function staffPic(wave,low){return staffPics[[wave,low]]??=(()=>{const[e,g]=mk(32,32),r=rect(g),A='#1f8a83',B='#14605f',L='#4fb8ab',H='#9a8f86',D='#6f655f',K='#ffd9bd',G='#f0c96d',h=low;
 /* 腳 */ r(11,26,10,5,INK);r(12,26,3,3,'#3b4252');r(17,26,3,3,'#3b4252');
 /* 身體：制服、兩排金釦子、白領巾、名牌 */ r(9,18,14,9,INK);r(10,18,12,8,A);r(10,18,1,8,L);r(21,18,1,8,B);r(10,25,12,1,B);r(14,18,4,2,'#fff');r(15,20,2,1,'#fff');for(const y of[21,23]){r(13,y,1,1,G);r(18,y,1,1,G)}r(19,20,2,1,'#fff');
 /* 手 */ r(7,19,3,6,INK);r(8,19,2,4,A);r(8,23,2,1,K);if(wave){r(22,12,4,9,INK);r(22,15,3,5,A);r(23,13,2,2,K)}else{r(22,19,3,6,INK);r(22,19,2,4,A);r(22,23,2,1,K)}
 /* 頭：短短的灰褐色頭髮、瞇瞇眼 */ r(8,7+h,16,10,INK);r(9,6+h,14,13,INK);r(9,8+h,14,9,H);r(10,10+h,12,8,K);r(9,8+h,14,2,D);r(10,10+h,4,1,H);r(18,10+h,4,1,H);r(9,10+h,1,6,D);r(22,10+h,1,6,D);
 for(const x of[11,18]){r(x,13+h,3,1,INK);r(x,14+h,1,1,INK);r(x+2,14+h,1,1,INK)}r(11,15+h,2,1,'#ffab9a');r(19,15+h,2,1,'#ffab9a');r(15,16+h,2,1,'#b0524a');
 /* 小圓帽，斜斜的 */ r(11,2+h,11,6,INK);r(12,3+h,9,4,A);r(12,3+h,9,1,L);r(12,6+h,9,1,G);r(16,1+h,2,2,INK);r(16,2+h,2,1,G);return e})()}
/* 對話框裡的大頭照 */
let staffShot='';const staffFace=()=>{if(!staffShot){const[e,g]=mk(20,20);g.drawImage(staffPic(false,0),-6,0);staffShot=e.toDataURL()}return staffShot};
function counterItems(g,cx,cy,t){const m=counterMan(),x=Math.round(m.x-cx),y=Math.round(m.y-cy);if(x<-20||y<-4||x>VW+20||y>VH+36)return[];
 return[{y:m.y,d(){const hi=!!S&&!S.b&&!talking(STAFF)&&Math.hypot(S.x-m.x,S.y-m.y)<52&&(REDUCED||t%2<1.2);g.fillStyle='#00000055';g.fillRect(x-7,y-1,14,3);g.drawImage(staffPic(hi,Math.sin(t*2.2)>.4?1:0),x-16,y-30)}}]}
/* 頭上的名字，和大家的名字一起排，才不會疊在一起 */
const staffTag=el('span',{className:'staff',textContent:'櫃檯人員'});$('tags').append(staffTag);
function counterTag(cx,cy){const m=counterMan(),x=m.x-cx,y=m.y-31-cy;if(!(staffTag.hidden=x<-40||y<0||x>VW+40||y>VH+40))tagged.push({e:staffTag,x:x*scale,y:y*scale,first:1})}
