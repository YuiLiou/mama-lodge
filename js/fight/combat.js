'use strict';
/* 史萊姆倒下：自己打過就有錢，每一隻只算一次 */
function down(i){const w=wounds[i],o=W.slimes['s'+i];if(!w||!o||o.n!==w.n+1)return;delete wounds[i];tourKill();const gain=Math.round(w.sort.pay*smart()*(glow('mama')?2:1));gainXp(w);money=Math.min(99999,money+gain);cash(true);save();splat(w,12);
 fx.push({text:'+'+gain,x:w.x,y:w.y-12,vy:-16,life:1.1});for(let k=0;k<Math.min(6,Math.ceil(gain/5));k++)fx.push({coin:true,x:w.x,y:w.y-6,vx:(Math.random()-.5)*90,vy:-50-Math.random()*40,life:.7})}
function splat(o,n){if(!REDUCED)for(let k=0;k<n;k++)fx.push({c:o.sort.c[k%3],x:o.x,y:o.y-6,vx:(Math.random()-.5)*110,vy:-20-Math.random()*70,g:220,life:.35+Math.random()*.2})}
/* 回血：屋裡馬上開始，戶外要離開戰鬥 CALM 秒才會慢慢回。mend 是每秒回多少 */
const CALM=5,mend=()=>full()*(wild()?.04:.2);
function fight(dt){const d=skew-tick;tick=Math.abs(d)>1500?skew:tick+d*Math.min(1,dt*.5);
 for(const f of fx){f.life-=dt;if(f.coin&&f.life<.45){f.x+=(S.x-f.x)*Math.min(1,dt*12);f.y+=(S.y-14-f.y)*Math.min(1,dt*12)}else{f.x+=(f.vx||0)*dt;f.y+=f.vy*dt;f.vy+=(f.g||(f.coin?160:0))*dt}}for(let k=fx.length;k--;)if(fx[k].life<=0)fx.splice(k,1);
 levelTick();dozeTick();if(S.z){const n=Math.ceil(WAKE-(clock-deadAt)),e=$('wake'),m=`${$('dead').dataset.lost}${n} 秒後在玄關醒來`;if(n<=0)return wake();if(e.textContent!==m)e.textContent=m;return}
 if(hp<full()&&(!wild()||clock-hurtAt>CALM))hp=Math.min(full(),hp+mend()*dt);
 if(!outdoors()){held=false;return}if(!told){told=true;toast(touch?'按住按鈕攻擊，史萊姆撲過來要躲開':'按住空白鍵攻擊，史萊姆撲過來要躲開')}
 if(prey())for(const o of herd())if(!o.tame&&!puff(o.sort,o.p.h)&&o.ms>LEAP*.6&&o.ms<LEAP*1.15&&!o.p.hit&&Math.hypot(o.x-S.x,o.y-S.y)<14){o.p.hit=true;hurt(o.low?{...o,sort:{...o.sort,bite:o.sort.bite*GENTLE}}:o)}
 if(held&&!open())swing()}
