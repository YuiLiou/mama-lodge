'use strict';
/* ───────── 招式 ─────────
   只傳「第幾次*10+第幾招」（casts），效果由每個人自己的畫面演。
   這裡管冷卻、解鎖、按鈕和每一格的更新；每一招做什麼寫在 moves.js 的 MOVE */
/* 正在放的招式，鍵 auraId 是「人」加第幾招，中間用斜線隔開（帳號最後一個字可能是數字），兩個人同時用同一個角色才不會互相蓋掉。
   bid 是「角色」加第幾招（第一招不加數字），只用來查 SPELL */
const aura={},auraId=(k,slot)=>k+'/'+slot,bid=(role,slot)=>slot?role+slot:role;
let ready=[0,0,0],casts=0;
/* 某個人扮演 role 時的那一招還有沒有效；glow 是問自己 */
const casting=(k,role,slot=0)=>{const u=aura[auraId(k,slot)];return!!u&&u.role===role&&clock<u.until},glow=(role,slot=0)=>casting(me,role,slot);
const around=(r,p=S)=>herd().map(o=>({o,d:Math.hypot(o.x-p.x,o.y-p.y)})).filter(a=>a.d<r).sort((a,b)=>a.d-b.d).map(a=>a.o);
/* 讓史萊姆停在某個地方幾秒；mood 是牠頭上的樣子：z 睡著、dance 跳舞、lag 斷線、ask 疑惑，沒寫就是頭暈 */
const freeze=(o,sec,x=o.x,y=o.y,mood='')=>{const p=path[o.i];if(p&&p.n===o.n){p.till=Math.max(p.stuck&&p.till||0,clock+sec);p.stuck=[clamp(x,1.6*T,40.4*T),clamp(y,(x>27.5*T?30.6:29.7)*T,44.6*T)];p.mood=mood}};
const heal=(part=.5)=>{if(S.z)return;const n=Math.min(full()-hp,full()*part);if(n<=0)return;hp+=n;if(n>=1)fx.push({text:'+'+Math.round(n),color:'#8ee88a',x:S.x,y:S.y-42,vy:-12,life:1})};
const zap=(x,y,o,c)=>fx.push({zap:[x,y,o.x,o.y-7],color:c,x:0,y:0,vy:0,life:.16});
let makeup=1.3; /* 戰鬥妝的倍率，看上妝的人強化幾級 */
/* 身上的加成，記到什麼時候結束。隊友給的：might 傷害 1.3 倍、haste 攻擊變快、fast 跑得快；自己喝的：brew 傷害 1.5 倍。
   戰鬥妝和攻擊藥可以一起用，合計最多 MIGHT_TOP 倍 */
const MIGHT_TOP=1.8,perk={might:0,haste:0,fast:0,brew:0},might=()=>Math.min(MIGHT_TOP,(clock<perk.might?makeup:1)*(clock<perk.brew?1.5:1));
const besideMe=(p,r)=>playing&&!S.z&&Math.hypot(p.x-S.x,p.y-S.y)<r;
const soon=[],later=(sec,f)=>soon.push({t:clock+sec,f}); /* 過幾秒再做 */

/* 某個人放了第幾招：自己和別人都走這裡。go 是放出來的瞬間，最後一個參數代表是不是自己放的（只有自己放的才扣血） */
function shine(k,slot=0){const p=P[k],role=roleOf(k),q=SKILL[role]&&SKILL[role][slot];if(!p||!q)return;const m=MOVE[role][slot],u=aura[auraId(k,slot)]={k,role,slot,t:clock,until:clock+q[2],x:p.x,y:p.y,dir:p.dir|0,next:clock+(m.first??.3),n:0,shots:[],hit:{},lv:trained(k,slot,role)};u.wide=1+trainUp(role,slot,'wide',u.lv);
 cues=cues.filter(q=>q.k!==k&&q.o!==k);say(k,q[4],1.6);if(m.go)m.go(p,u,k===me)}
function cast(slot=0){const role=roleOf(me);if(!playing||S.z||C||open()||!SKILL[role][slot])return;if(!outdoors())return toast('走到院子裡才能放招式');
 const[name]=SKILL[role][slot],cool=skillCool(me,slot),m=MOVE[role][slot];if(levelOf(me)<UNLOCK[slot])return toast(`「${name}」要 ${UNLOCK[slot]} 級才學得會`);if(clock<ready[slot])return;
 const o=around((m.r||0)*(1+trainUp(role,slot,'wide',trained(me,slot))))[0];if(m.need&&!o)return toast('附近沒有史萊姆');
 if(m.aim&&o){const x=o.x-S.x,y=o.y-S.y;S.dir=Math.abs(x)>=Math.abs(y)?(x<0?1:2):(y<0?3:0)}
 ready[slot]=clock+cool;casts=((casts/10|0)+1)%1000*10+slot;S.sw=clock;shine(me,slot);beat()}

/* 每一格：飛行中的魔法彈和箭、持續型的招式、加成 */
let wasX=0,wasY=0;
function magic(dt){for(const b of bolts){const a=b.i===undefined?null:slime(b.i);if(a){const x=a.x-b.x,y=a.y-b.y,d=Math.hypot(x,y)||1;b.vx=x/d*b.v;b.vy=y/d*b.v}b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(boltGone(b.x,b.y))b.life=0;else{const all=herd(),o=all.find(o=>Math.hypot(o.x-b.x,o.y-b.y)<b.near);if(o){b.life=0;if(b.blast){b.x=o.x;b.y=o.y}pop(b);if(b.n)for(const q of b.blast?all:[o])if(q===o||Math.hypot(q.x-b.x,q.y-b.y)<b.blast)strike(q,b.n)}}}for(let i=pops.length;i--;)if(clock-pops[i].t>.4)pops.splice(i,1);for(let i=bolts.length;i--;)if(bolts[i].life<=0)bolts.splice(i,1);
 for(let i=soon.length;i--;)if(soon[i].t<=clock)soon.splice(i,1)[0].f();
 for(const id in aura){const u=aura[id],p=P[u.k],m=MOVE[u.role][u.slot],mine=u.k===me;if(!p||u.done)continue;
  if(p.z){u.done=u.slot>0;continue}
  if(clock>=u.until){u.done=true;if(m.end)m.end(p,u,mine);continue}
  if(m.frame)m.frame(p,u,mine,dt);if(m.tick&&clock>=u.next){u.next+=m.every;m.tick(p,u,mine);u.n++}}
 if(clock<perk.haste)swungAt-=dt*.3;
 const dx=S.x-wasX,dy=S.y-wasY;if(clock<perk.fast&&S.walk&&Math.hypot(dx,dy)<6){if(!block(S.x+dx*.35,S.y))S.x+=dx*.35;if(!block(S.x,S.y+dy*.35))S.y+=dy*.35}wasX=S.x;wasY=S.y;
 skillButtons();potionButtons()}

/* 三個圓鈕：可以放、冷卻中（剩幾秒）、還沒學會（幾級） */
const SLOTS=UNLOCK.map((_,i)=>{const t=el('span'),n=el('kbd',{textContent:i+1}),b=el('button',{type:'button'},t,n);n.setAttribute('aria-hidden','true');$('skills').append(b);return{b,t,n,lock:null,key:''}});
function skillButtons(){const on=playing&&!!S&&!S.z&&!C&&!open()&&outdoors();$('skills').hidden=!on;const level=levelOf(me),role=roleOf(me);
 SLOTS.forEach((e,i)=>{const[name]=SKILL[role][i],cool=skillCool(me,i),lock=level<UNLOCK[i],left=lock?0:Math.max(0,Math.ceil(ready[i]-clock));
  if(e.lock&&!lock&&e.who===role)fx.push({text:`學會「${name}」！`,x:S.x,y:S.y-52-i*14,vy:-7,life:3});e.lock=lock;e.who=role;if(!on)return;
  if(left)e.b.style.setProperty('--left',Math.min(100,Math.round((ready[i]-clock)/cool*100))+'%');
  const key=[role,lock,left,touch].join();if(key===e.key)return;e.key=key;skillLook(e.b,role,i);
  e.t.textContent=lock?`🔒 ${UNLOCK[i]} 級`:left?String(left):name;e.n.hidden=touch;e.b.classList.toggle('wait',left>0);e.b.classList.toggle('lock',lock);
  e.b.setAttribute('aria-label',`${name}，${skillKind(role,i).n}`+(lock?`，${UNLOCK[i]} 級學會`:left?`，還要 ${left} 秒`:''))})}
