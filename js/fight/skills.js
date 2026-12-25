'use strict';
/* ───────── 技能 ───────── 只傳「第幾次*10+第幾招」（casts），效果由每個人自己的畫面演 */
const aura={};let ready=0,casts=0;
const glow=k=>me===k&&aura[k]&&clock<aura[k].until;
const around=r=>herd().map(o=>({o,d:Math.hypot(o.x-S.x,o.y-S.y)})).filter(a=>a.d<r).sort((a,b)=>a.d-b.d).map(a=>a.o);
const freeze=(o,sec,x=o.x,y=o.y)=>{const p=path[o.i];if(p&&p.n===o.n){p.stuck=[clamp(x,1.6*T,40.4*T),clamp(y,(x>27.5*T?30.6:29.7)*T,44.6*T)];p.till=clock+sec}};
const heal=()=>{if(S.z)return;const n=Math.min(full()-hp,full()*.5);hp+=n;if(n>=1)fx.push({text:'+'+Math.round(n),color:'#8ee88a',x:S.x,y:S.y-28,vy:-16,life:1})};
const zap=(x,y,o,c)=>fx.push({zap:[x,y,o.x,o.y-7],color:c,x:0,y:0,vy:0,life:.16});
const RANGE={kucha:90,gage:120,alu:70,ange:80,huajiang:75,lulu:90,guagua:95,afu:120};
function shine(k,slot=0){const p=P[k];if(!p)return;aura[k]={t:clock,until:clock+SKILL[k][2],x:p.x,y:p.y,next:clock+.3};cues=cues.filter(q=>q.k!==k&&q.o!==k);say(k,SKILL[k][4],1.6);if(k==='ange'&&k!==me&&playing&&Math.hypot(p.x-S.x,p.y-S.y)<RANGE.ange)heal()}
function cast(slot=0){if(!playing||S.z||C||open()||!outdoors()||clock<ready)return;const a=stat(me,0),b=stat(me,1),near=around(RANGE[me]||0);
 if(['kucha','gage','alu','huajiang','lulu'].includes(me)&&!near.length)return toast('附近沒有史萊姆');
 ready=clock+SKILL[me][1];casts=((casts/10|0)+1)%1000*10+slot;shine(me,slot);S.sw=clock;
 if(me==='kucha')for(const o of near){freeze(o,2);strike(o,20+a*3)}
 if(me==='gage')for(const o of near.slice(0,3)){for(let i=0;i<5;i++)fx.push({c:'#fff',big:true,x:o.x+(i-2)*5,y:o.y-46-i*5,vx:0,vy:110,life:.4});strike(o,15+a*4)}
 if(me==='alu')for(const o of near){const d=Math.hypot(o.x-S.x,o.y-S.y)||1;freeze(o,1.5,o.x+(o.x-S.x)/d*56,o.y+(o.y-S.y)/d*56);strike(o,20+b*4)}
 if(me==='huajiang')for(const o of near){freeze(o,6);path[o.i].weak=clock+6}
 if(me==='lulu')for(const o of near)strike(o,20+a*5);
 if(me==='ange')heal();
 beat()}
/* 持續型的技能和飛行中的魔法彈 */
function magic(dt){for(const b of bolts){const a=b.i===undefined?null:slime(b.i);if(a){const x=a.x-b.x,y=a.y-b.y,d=Math.hypot(x,y)||1;b.vx=x/d*230;b.vy=y/d*230}b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(b.n){const o=herd().find(o=>Math.hypot(o.x-b.x,o.y-b.y)<13);if(o){b.life=0;strike(o,b.n)}}}for(let i=bolts.length;i--;)if(bolts[i].life<=0)bolts.splice(i,1);
 for(const k of['guagua','afu']){const u=aura[k],p=P[k];if(!u||!p||p.z||clock>=u.until||clock<u.next)continue;u.next+=k==='afu'?.6:1;const o=herd().map(o=>({o,d:Math.hypot(o.x-p.x,o.y-p.y)})).filter(a=>a.d<RANGE[k]).sort((a,b)=>a.d-b.d)[0]?.o;
  if(k==='guagua'&&k===me&&Math.random()<.12){zap(p.x,p.y-44,{x:p.x,y:p.y},'#ffe98a');if(hp>3){hp-=2;fx.push({text:'-2',color:'#ff8a84',x:p.x,y:p.y-26,vy:-18,life:.9})}continue}
  if(!o)continue;zap(p.x+(k==='afu'?16:0),p.y-44,o,k==='afu'?'#8fd0ff':'#ffe98a');if(k===me)strike(o,k==='afu'?8+stat(me,0):14+stat(me,1)*2)}
 const e=$('skill'),on=playing&&!!S&&!S.z&&!C&&!open()&&outdoors(),left=Math.ceil(ready-clock),m=left>0?String(left):SKILL[me][0];e.hidden=!on;if(on&&e.textContent!==m){e.textContent=m;e.classList.toggle('wait',left>0);e.setAttribute('aria-label',left>0?`${SKILL[me][0]}，還要 ${left} 秒`:SKILL[me][0])}}
