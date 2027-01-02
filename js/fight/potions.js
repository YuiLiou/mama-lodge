'use strict';
/* ───────── 藥水 ─────────
   民宿櫃檯或右下角的商城買、戰鬥中喝。瓶數在錢包裡（core/purse.js 的 flask），h 是補藥、p 是攻擊藥，代號會寫進存檔，不要改。
   效果只有自己看得到：補藥直接回血，攻擊藥記在 perk.brew，傷害在 skills.js 的 might() 一起算。
   改了價錢或效果要跑 npm run balance -- potions，一直喝藥不能比不喝還賺 */
const POTION={
 h:{n:'野菜補汁',kind:'補藥',p:15,wait:15,part:.5,key:4,c:['#5cc06a','#b6f2ae'],text:'馬上回復一半的血。喝完要等 15 秒才能再喝。'},
 p:{n:'爆氣辣湯',kind:'攻擊藥',p:15,last:30,key:5,c:['#e2503f','#ffb09a'],text:'30 秒內傷害變成 1.5 倍。效果還在時再喝，會重新算 30 秒，不會更痛。'}
};
for(const k in POTION){const[c,g]=mk(16,18),r=rect(g),[a,b]=POTION[k].c;r(5,0,6,4,INK);r(6,1,4,2,'#c98a4a');r(4,3,8,4,INK);r(5,4,6,3,'#dfe9ff');r(2,6,12,12,INK);r(1,8,14,8,INK);r(3,7,10,10,a);r(2,9,12,6,a);r(3,8,2,4,b);
 if(k==='h'){r(7,9,2,6,'#fff');r(5,11,6,2,'#fff')}else{r(7,8,2,7,'#fff1b0');r(6,9,4,1,'#fff1b0');r(5,10,6,2,'#fff1b0')}POTION[k].img=c}
const flaskPic=(k,z)=>{const{img}=POTION[k],c=el('canvas',{width:img.width,height:img.height,className:'px'});c.getContext('2d').drawImage(img,0,0);c.style.width=img.width*z+'px';return c};

/* 喝：sipAt 是補藥幾時能再喝，gulpAt 是上次喝攻擊藥的時間（手機連點兩下只算一瓶） */
let sipAt=0,gulpAt=-9;
function drink(k){if(!playing||S.z||C||open())return false;const q=POTION[k];
 if(!flask[k]){toast(`沒有${q.n}，${outdoors()?'離開荒地後，':''}${touch?'按「商城」':'按 K 打開商城'}就能買`);return false}
 if(k==='h'){if(clock<sipAt)return false;if(Math.ceil(hp)>=full()){toast('血量是滿的');return false}sipAt=clock+q.wait;heal(q.part)}
 else{if(clock-gulpAt<.6)return false;gulpAt=clock;perk.brew=clock+q.last;fx.push({text:'傷害 1.5 倍',color:'#ffb09a',x:S.x,y:S.y-54,vy:-10,life:1.2})}
 flask[k]--;save();
 if(!REDUCED)for(let i=0;i<12;i++){const a=i*.524;fx.push({c:q.c[i%2],x:S.x+Math.cos(a)*6,y:S.y-12+Math.sin(a)*6,vx:Math.cos(a)*42,vy:Math.sin(a)*34-26,g:90,life:.45+i%4*.07})}
 potionButtons();return true}

/* 畫面右邊的圓鈕，有藥才出現；冷卻時顯示剩幾秒 */
const SIPS=Object.keys(POTION).map(k=>{const t=el('span'),n=el('b'),h=el('kbd',{textContent:POTION[k].key}),b=el('button',{type:'button',className:k,hidden:true},flaskPic(k,1.5),t,n,h);h.setAttribute('aria-hidden','true');
 b.addEventListener('pointerdown',e=>{e.preventDefault();drink(k)});b.addEventListener('click',e=>{if(!e.detail)drink(k)});$('potions').append(b);return{k,b,t,n,h,id:''}});
function potionButtons(){const on=playing&&!!S&&!S.z&&!C&&!open();$('potions').hidden=!on;if(!on)return;
 for(const e of SIPS){const q=POTION[e.k],n=flask[e.k],left=e.k==='h'&&n?Math.max(0,Math.ceil(sipAt-clock)):0;if(left)e.b.style.setProperty('--left',Math.round((sipAt-clock)/q.wait*100)+'%');
  const id=[n,left,touch].join();if(id===e.id)continue;e.id=id;e.b.hidden=!n;e.n.textContent=n;e.t.textContent=left||'';e.h.hidden=touch;e.b.classList.toggle('wait',left>0);
  e.b.setAttribute('aria-label',`喝${q.n}，剩 ${n} 瓶`+(left?`，還要 ${left} 秒`:''))}}

/* 攻擊藥有效時，頭旁邊有一個小瓶子，藥會越來越少；最後 5 秒變黃並倒數 */
function brewMark(g,r,cx,cy){const left=perk.brew-clock;if(left<=0)return;const x=Math.round(S.x-cx)-25,y=Math.round(S.y-cy)-25,last=left<=5,h=Math.ceil(7*Math.min(1,left/POTION.p.last));
 if(last)word(g,String(Math.ceil(left)),x+5,y+23,10,'#ffe98a');if(last&&!REDUCED&&(clock*5|0)%2)return;
 r(x+3,y,5,4,INK);r(x+4,y+1,3,3,'#dfe9ff');r(x+1,y+3,9,10,INK);r(x,y+5,11,7,INK);r(x+1,y+5,9,7,'#4a4456');r(x+1,y+12-h,9,h,last?'#f0c96d':'#ff6b4f');r(x+2,y+5,1,5,'#ffffff66')}

/* ───────── 櫃檯的「藥水」 ───────── 買完停在這一頁。只更新文字、不重畫按鈕，連續按才不會漏掉。
   視窗會蓋住 toast，所以結果寫在這一頁上面 */
let potionCards=[],potionNote=null;
const potionSay=m=>{if(potionNote)potionNote.textContent=m};
const flaskSum=k=>flask[k]+flaskDue[k]; /* 連正在付錢的一起算 */
function potionShelf(e){potionNote=el('p',{className:'potionNote',textContent:touch?'買好的藥會出現在畫面右邊，點一下就喝。':'買好的藥按 4 和 5 就能喝，也可以點畫面右邊的圓鈕。'});potionNote.setAttribute('role','status');
 potionCards=Object.entries(POTION).map(([k,q])=>{const n=el('small'),b=el('button',{type:'button',className:'go',onclick:()=>buyPotion(k)});return{k,n,b,e:el('div',{className:'potion'},flaskPic(k,3),el('div',{},el('h3',{textContent:`${q.n}（${q.kind}）`}),el('p',{textContent:q.text}),n),b)}});
 e.append(potionNote,...potionCards.map(c=>c.e));potionStock()}
function potionStock(){for(const{k,n,b}of potionCards){const top=flaskSum(k)>=FLASKS,q=POTION[k];n.textContent=`你有 ${flask[k]} 瓶，最多帶 ${FLASKS} 瓶`;b.disabled=top;b.classList.toggle('poor',money<q.p);b.textContent=top?'帶滿了':`買 1 瓶，${q.p} 枚`}}
async function buyPotion(k){const q=POTION[k];if(!playing||S.z||C)return false;if(flaskSum(k)>=FLASKS){potionSay(`${q.n}最多帶 ${FLASKS} 瓶`);return false}
 if(money<q.p){potionSay(`還差 ${q.p-money} 枚，搭小貨車去打史萊姆賺錢吧`);return false}
 const wait=pay(q.p,{},k);potionStock();const ok=await wait;potionStock();potionSay(ok?`買到${q.n}了，現在有 ${flask[k]} 瓶`:'沒有成功，錢已經還給你，請再試一次');return ok}
