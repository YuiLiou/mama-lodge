'use strict';
/* ───────── 進門 ───────── */
let choice='';
KEYS.forEach(k=>{const b=document.createElement('button'),i=new Image;b.type='button';b.dataset.k=k;b.setAttribute('aria-pressed','false');i.src=`images/pixel/face/${k}.png`;i.alt='';i.className='px';b.append(i,CAST[k].n,jobTag(k));b.onclick=()=>choose(k);$('pick').append(b)});
function choose(k){choice=k;for(const b of $('pick').children)b.setAttribute('aria-pressed',b.dataset.k===k);$('enter').disabled=false;$('enter').textContent=`我是${CAST[k].n}，進入`;$('mine').replaceChildren(jobCard(k),el('p',{textContent:ABILITY[k][4]}),bars(k,10,null,k),...moveList(k))}
function door(msg=''){$('wait').hidden=true;$('form').hidden=false;$('localHint').hidden=!LOCAL;$('err').textContent=msg}
$('form').onsubmit=async e=>{e.preventDefault();if(!choice)return;const b=$('enter'),k=choice,pin=$('pin').value;b.disabled=true;$('err').textContent='';
 try{await put('members/'+(await token(),auth.uid),{code:$('code').value.trim(),k,pin});await put('pins/'+k,pin);store.set({k});homeStay();await enter(k)}
 catch(x){$('err').textContent=x.status===401?`進不去。請檢查通關密語；如果${CAST[k].n}已經有人用過，也要輸入當時設的密碼。`:'連不上民宿，請檢查網路後再試一次。';door($('err').textContent)}
 b.disabled=false};
async function enter(k){
 await read('world/msgs/'+k); /* 先確認有權限，沒有就回到進門畫面 */
 me=k;await new Promise((ok,no)=>{const t=setTimeout(()=>{first=null;no(fail('timeout'))},12000);first=()=>{first=null;clearTimeout(t);ok()};retry=0;listen()});
 const o=W.people[k];S=P[k]={x:DOOR[0]*T+8+(KEYS.indexOf(k)%5-2)*9,y:DOOR[1]*T+10,dir:0,walk:0,c:'',r:o&&isRole(o.r)&&o.r!==k?o.r:''}; /* 沿用上次的角色 */
 if(o&&walk(o.x/T|0,o.y/T|0)&&!LAND_SHUT[built[at(o.x/T|0,o.y/T|0)]]){S.x=o.x;S.y=o.y;S.dir=clamp(o.d|0,0,3)}else if(o&&lakeSpot(o.x,o.y))[S.x,S.y]=pierSpot(k); /* 上次停在水上又沒有船了 */
 session=Math.max(Date.now(),(o&&o.s||0)+1);playing=true;cam.x=S.x;cam.y=S.y;$('join').hidden=true;document.activeElement&&document.activeElement.blur();
 openPurse();hp=full();homeResume(k);safe=clock+2;resize();roll();beat(true);toast(o?'歡迎回來，看看哪裡變了':'打開商店，挑一件喜歡的家具吧')}
async function start(){
 try{await Promise.all(KEYS.flatMap(k=>[[IMG,`images/pixel/${k}.png`],[FACE,`images/pixel/face/${k}.png`]].map(([o,u])=>new Promise((ok,no)=>{const i=new Image;i.onload=ok;i.onerror=no;i.src=u;o[k]=i}))))}catch{$('wait').textContent='圖片載入失敗，請重新整理';return}
 if(LOCAL)try{const r=await fetch(`${DB}/world.json`);if(r.status!==401)throw 0}catch{$('wait').textContent='民宿還在準備中，晚點再來。';return}
 const k=store.get().k;if(!CAST[k]||homeStay())return door();
 try{await enter(k)}catch(e){choose(k);door(e.status===401?'':'連不上民宿，請檢查網路後再試一次。')}}
layout();paint();resize();requestAnimationFrame(loop);start();
