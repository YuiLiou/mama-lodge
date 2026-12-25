'use strict';
/* ───────── 操作 ───────── */
const keys=new Set(),MAP={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'},STEP={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]};
let touch=matchMedia('(pointer: coarse)').matches,drag=null;const joy={x:0,y:0,id:null,bx:0,by:0};
/* 戶外有史萊姆在旁邊，或附近沒有人和字條時，按鈕就是揮劍 */
const armed=()=>playing&&!S.z&&!C&&!open()&&outdoors()&&(!near||!!target(40));
function interact(){if(armed())return swing();if(!playing||S.z||C||open()||!near)return;const o=near;
 if(o.k)return greet(o.k);
 if(o.note){const n=W.notes[o.note];return n&&card(n.k,n.text,ago(n.at)+'貼的',o.note)}
 openItem(o)}
addEventListener('keydown',e=>{if(!playing||open()||e.isComposing)return;const d=MAP[e.code];
 if(C){if(d){e.preventDefault();aim(C.x+STEP[d][0],C.y+STEP[d][1])}else if(e.code==='Escape')put_down(false);else if(['Space','Enter','KeyE'].includes(e.code)&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)put_down(true)}return}
 if(e.code==='KeyT'&&!e.metaKey&&!e.ctrlKey){e.preventDefault();showChat()}else if(e.code==='KeyQ'){e.preventDefault();if(!e.repeat)cast()}else if(d){keys.add(d);e.preventDefault()}else if(['Space','Enter','KeyE'].includes(e.code)&&(e.target.tagName!=='BUTTON'||e.target===$('act'))){e.preventDefault();if(!e.repeat){if(armed()){held=true;swing()}else interact()}}});
addEventListener('keyup',e=>{keys.delete(MAP[e.code]);if(['Space','Enter','KeyE'].includes(e.code))held=false});addEventListener('blur',()=>{keys.clear();held=false;stickOff()});
function ui(){const p=playing&&!C&&!open();$('hud').hidden=!me||!S;$('chatBtn').hidden=!p;if(!p)$('ticker').hidden=true;const z=S&&S.z;$('act').hidden=!p||z;$('stick').hidden=!p||z||!touch;$('carry').hidden=!C;$('noteBtn').disabled=$('feedBtn').disabled=$('shopBtn').disabled=$('here').disabled=!!(C||z);if(joy.id===null)stickHome()}
function stickHome(){const s=$('stick');s.classList.add('idle');s.style.left='calc(88px + env(safe-area-inset-left))';s.style.top=innerHeight-90+'px';s.firstElementChild.style.transform=''}
function stickOff(){joy.id=null;joy.x=joy.y=0;drag=null;stickHome()}
const view=$('view'),spot=e=>[(e.clientX/scale+VX)/T,(e.clientY/scale+VY)/T];
view.addEventListener('pointerdown',e=>{if(!playing||open())return;if(e.pointerType!=='mouse'&&!touch){touch=true;ui()}
 if(C){if(drag)return;try{view.setPointerCapture(e.pointerId)}catch{}const[a,b]=spot(e),f=C.f,on=a>=C.x-.5&&a<=C.x+f.w+.5&&b>=C.y-1.5&&b<=C.y+f.d+.5;drag={id:e.pointerId,e,dx:on?a-C.x:f.w/2,dy:on?b-C.y:f.d/2};return dragTo(e)}
 if(e.pointerType==='mouse'||joy.id!==null)return;joy.id=e.pointerId;joy.bx=e.clientX;joy.by=e.clientY;try{view.setPointerCapture(e.pointerId)}catch{}const s=$('stick');s.classList.remove('idle');s.style.left=e.clientX+'px';s.style.top=e.clientY+'px'});
function dragTo(e){drag.e={clientX:e.clientX,clientY:e.clientY};const[a,b]=spot(e),x=Math.round(a-drag.dx),y=Math.round(b-drag.dy);if(x!==C.x||y!==C.y)aim(x,y)}
view.addEventListener('pointermove',e=>{if(C&&drag&&e.pointerId===drag.id)return dragTo(e);if(e.pointerId!==joy.id)return;let x=e.clientX-joy.bx,y=e.clientY-joy.by;const d=Math.hypot(x,y),m=44;if(d>m){x*=m/d;y*=m/d}$('stick').firstElementChild.style.transform=`translate(${x}px,${y}px)`;joy.x=d<8?0:x/m;joy.y=d<8?0:y/m});
for(const t of['pointerup','pointercancel'])view.addEventListener(t,e=>{if(drag&&e.pointerId===drag.id)drag=null;if(e.pointerId===joy.id)stickOff()});
$('skill').addEventListener('pointerdown',e=>{e.preventDefault();cast()});$('skill').addEventListener('click',e=>{if(!e.detail)cast()});let struck=false;$('act').addEventListener('pointerdown',e=>{e.preventDefault();if(struck=armed()){held=true;swing()}});for(const t of['pointerup','pointercancel','pointerleave'])$('act').addEventListener(t,()=>{held=false});
$('act').addEventListener('click',e=>{if(e.detail&&struck)return;interact()});
