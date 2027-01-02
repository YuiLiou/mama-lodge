'use strict';
/* ───────── 操作 ───────── */
const keys=new Set(),MAP={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'},STEP={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]};
let touch=matchMedia('(pointer: coarse)').matches,drag=null;const joy={x:0,y:0,id:null,bx:0,by:0};
/* 戶外有史萊姆在旁邊，或附近沒有人和字條時，按鈕就是攻擊 */
const armed=()=>playing&&!S.z&&!C&&!open()&&outdoors()&&(!near||!!target(40));
function interact(){if(armed())return swing();if(!playing||S.z||C||landPlan||open())return;if(S.b)return boatUse();if(!near)return;const o=near;
 if(nearWho())return greet(o.k);
 if(o.note){const n=W.notes[o.note];return n&&card(n.k,n.text,ago(n.at)+'貼的',o.note)}
 if(o.boat!==undefined)return boatBoard(o.boat);if(o.use)return o.use(); /* 碼頭叫船、對岸的東西 */
 if(talking('#'+o.id))return talkTo(o); /* 跟物品聊到一半，再按就跳到下一句 */
 openItem(o)}
/* ───────── 快捷鍵 ─────────
   PRESS：按一下做一件事。WINDOWS：開視窗，開著同一個視窗時再按一次就關掉 */
const tapOn=id=>{const b=$(id);if(!b.disabled&&b.onclick)b.onclick()};
const PRESS={KeyQ:()=>cast(0),Digit1:()=>cast(0),Digit2:()=>cast(1),Digit3:()=>cast(2),Numpad1:()=>cast(0),Numpad2:()=>cast(1),Numpad3:()=>cast(2),Digit4:()=>drink('h'),Digit5:()=>drink('p'),Numpad4:()=>drink('h'),Numpad5:()=>drink('p'),KeyP:()=>toggleMusic()};
const WINDOWS={KeyB:['shop',()=>tapOn('shopBtn')],KeyI:['bagBox',()=>openBag()],KeyK:['shop',()=>openMall()],KeyJ:['feats',()=>featsOpen()],KeyN:['write',()=>tapOn('noteBtn')],KeyV:['news',()=>tapOn('feedBtn')],KeyC:['team',()=>tapOn('here')],KeyR:['roles',()=>showRoles()],KeyT:['chat',()=>showChat()],KeyH:['help',()=>showKeys()]};
/* 畫面上的說明：[按鍵, 做什麼]。名稱會變的（招式）用函式 */
const GUIDE=[[['W','A','S','D'],'走路和選選項，方向鍵也可以'],[['空白','E','Enter'],()=>`攻擊（${jobOf(roleOf(me)).hit}），或是跟旁邊的人和東西互動`],...[0,1,2].map(i=>[i?[i+1]:[1,'Q'],()=>`招式「${SKILL[roleOf(me)][i][0]}」${levelOf(me)<UNLOCK[i]?`，${UNLOCK[i]} 級學會`:''}`]),...['h','p'].map(k=>[[POTION[k].key],()=>`喝${POTION[k].n}（${POTION[k].kind}），剩 ${flask[k]} 瓶`]),[['B'],'蓋房子'],[['I'],'背包：食物、家具、收起來的房子'],[['K'],'商城：寵物用品和藥水'],[['J'],'成就'],[['N'],'寫字條和留言'],[['V'],'最近動態'],[['C'],'大家的能力'],[['R'],'換角色'],[['T'],'公共頻道'],[['P'],'音樂開關'],[['H','?'],'這個說明'],[['Esc'],'關掉視窗']];
function showKeys(){if(!playing||C||open())return;$('helpTour').hidden=!tourHidden();$('helpList').replaceChildren(...GUIDE.flatMap(([k,t])=>[el('dt',{},...k.map(c=>el('kbd',{textContent:c}))),el('dd',{textContent:typeof t==='string'?t:t()})]));show('help')}
const typing=e=>!!e.isComposing||e.keyCode===229||['INPUT','TEXTAREA','SELECT'].includes(e.target&&e.target.tagName)||!!(e.target&&e.target.isContentEditable);
const isUse=e=>['Space','Enter','NumpadEnter','KeyE'].includes(e.code);
/* ───────── 用方向鍵選選項 ───────── 只有按鈕的視窗才用，有文字要捲動的視窗維持原樣。
   左右照順序走，上下找隔壁那一排最近的，走到底就繞回另一頭。boxes 是每顆按鈕的位置，回傳要去第幾顆 */
const MENUS=['item','goHome'];
function menuNext(boxes,i,d){const n=boxes.length;if(i<0)return d==='u'||d==='l'?n-1:0;if(d==='l'||d==='r')return(i+(d==='r'?1:n-1))%n;
 const s=d==='d'?1:-1,mid=b=>b.left+b.width/2,a=boxes[i];let best=-1,score=1e9;boxes.forEach((b,j)=>{const y=(b.top-a.top)*s;if(y<a.height/2)return;const q=Math.round(y)*1e3+Math.abs(mid(b)-mid(a));if(q<score){score=q;best=j}});
 return best<0?(s>0?0:n-1):best}
function menuKey(e,d){const m=MENUS.map($).find(m=>m.open);if(!m)return false;const all=[...m.querySelectorAll('button:not([disabled])')],i=all.indexOf(document.activeElement);
 if(d&&all.length){all[menuNext(all.map(b=>b.getBoundingClientRect()),i,d)].focus();return true}
 if(isUse(e)&&e.repeat)return true; /* 按著不放打開選單時，不要馬上又選了第一個 */
 if(e.code==='KeyE'&&i>=0){all[i].click();return true}
 return false}
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey){keys.clear();held=false;return}if(!playing||typing(e))return;
 const d=MAP[e.code],code=e.key==='?'||e.key==='？'?'KeyH':e.code,w=WINDOWS[code],button=e.target&&e.target.tagName==='BUTTON';
 if(open()){if(menuKey(e,d))e.preventDefault();else if(w&&!e.repeat&&$(w[0]).open){e.preventDefault();$(w[0]).close()}else if(code==='KeyP'&&!e.repeat)PRESS.KeyP();return}
 if(landPlan)return landKey(e,d);
 if(C){if(d){e.preventDefault();aim(C.x+STEP[d][0],C.y+STEP[d][1])}else if(e.code==='Escape')put_down(false);else if(isUse(e)&&!button){e.preventDefault();if(!e.repeat)put_down(true)}else if(code==='KeyP'&&!e.repeat)PRESS.KeyP();return}
 if(d){keys.add(d);e.preventDefault()}
 else if(w||PRESS[code]){e.preventDefault();if(!e.repeat)(w?w[1]:PRESS[code])()}
 else if(isUse(e)&&(!button||e.target===$('act'))){e.preventDefault();if(!e.repeat){if(armed()){held=true;swing()}else interact()}}});
/* 電腦上第一次進來，提醒一次有快捷鍵。等進門的提示消失、沒有視窗開著、沒在搬家具或蓋房子才說（蓋房子時按 H 沒有用）。
   畫面上還有別的提示就再等，不要把「沒有成功」這種蓋掉 */
let hinting=false;function hintKeys(){if(hinting||!playing||touch||store.get().keys)return;hinting=true;const tell=()=>{if(touch)return;if(!playing||open()||C||landPlan||arrive||toastT)return setTimeout(tell,3000);store.set({keys:1});toast('按 H 看快捷鍵')};setTimeout(tell,3200)}
addEventListener('keyup',e=>{keys.delete(MAP[e.code]);if(isUse(e))held=false});addEventListener('blur',()=>{keys.clear();held=false;stickOff()});
function ui(){const p=playing&&!C&&!landPlan&&!open()&&!arrive;landUi();$('hud').hidden=!me||!S||!!arrive;$('chatBtn').hidden=$('homeBtn').hidden=$('xpBar').hidden=$('foodBar').hidden=$('leftSide').hidden=!p;chatLines();const z=S&&S.z;$('act').hidden=!p||z;$('stick').hidden=!p||z||!touch;$('carry').hidden=!C;$('noteBtn').disabled=$('feedBtn').disabled=$('shopBtn').disabled=!!(C||z||landPlan);$('here').disabled=!!(C||z||landPlan);if(joy.id===null)stickHome();hintKeys()}
function stickHome(){const s=$('stick');s.classList.add('idle');s.style.left='calc(88px + env(safe-area-inset-left))';s.style.top=innerHeight-90+'px';s.firstElementChild.style.transform=''}
function stickOff(){joy.id=null;joy.x=joy.y=0;drag=null;stickHome()}
const view=$('view'),spot=e=>[(e.clientX/scale+VX)/T,(e.clientY/scale+VY)/T];
view.addEventListener('pointerdown',e=>{if(!playing||open()||landPlan)return;if(e.pointerType!=='mouse'&&!touch){touch=true;ui()}
 if(C){if(drag)return;try{view.setPointerCapture(e.pointerId)}catch{}const[a,b]=spot(e),f=C.f,on=a>=C.x-.5&&a<=C.x+f.w+.5&&b>=C.y-1.5&&b<=C.y+f.d+.5;drag={id:e.pointerId,e,dx:on?a-C.x:f.w/2,dy:on?b-C.y:f.d/2};return dragTo(e)}
 if(e.pointerType==='mouse'||joy.id!==null)return;joy.id=e.pointerId;joy.bx=e.clientX;joy.by=e.clientY;try{view.setPointerCapture(e.pointerId)}catch{}const s=$('stick');s.classList.remove('idle');s.style.left=e.clientX+'px';s.style.top=e.clientY+'px'});
function dragTo(e){drag.e={clientX:e.clientX,clientY:e.clientY};const[a,b]=spot(e),x=Math.round(a-drag.dx),y=Math.round(b-drag.dy);if(x!==C.x||y!==C.y)aim(x,y)}
view.addEventListener('pointermove',e=>{if(C&&drag&&e.pointerId===drag.id)return dragTo(e);if(e.pointerId!==joy.id)return;let x=e.clientX-joy.bx,y=e.clientY-joy.by;const d=Math.hypot(x,y),m=44;if(d>m){x*=m/d;y*=m/d}$('stick').firstElementChild.style.transform=`translate(${x}px,${y}px)`;joy.x=d<8?0:x/m;joy.y=d<8?0:y/m});
for(const t of['pointerup','pointercancel'])view.addEventListener(t,e=>{if(drag&&e.pointerId===drag.id)drag=null;if(e.pointerId===joy.id)stickOff()});
SLOTS.forEach(({b},i)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();cast(i)});b.addEventListener('click',e=>{if(!e.detail)cast(i)})});
let struck=false;$('act').addEventListener('pointerdown',e=>{e.preventDefault();if(struck=armed()){held=true;swing()}});for(const t of['pointerup','pointercancel','pointerleave'])$('act').addEventListener(t,()=>{held=false});
$('act').addEventListener('click',e=>{if(e.detail&&struck)return;interact()});
for(const[id,k]of[['shopBtn','B'],['noteBtn','N'],['feedBtn','V'],['here','C'],['chatBtn','T']])$(id).title=`快捷鍵 ${k}`;
