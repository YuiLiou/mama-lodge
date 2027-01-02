'use strict';
/* 史萊姆倒下：自己打過就有錢，每一隻只算一次。沒打過但是在旁邊，分到一部分經驗。
   path[i] 是這支手機最後看到的那一隻，算過就記 told；自己打倒的消息會再從雲端傳回來一次，才不會多算 */
function down(i){const w=wounds[i],o=W.slimes['s'+i],p=path[i],fresh=!!(o&&p&&p.sort&&p.n===o.n-1&&!p.told);if(fresh)p.told=true;if(!w||!o||o.n!==w.n+1){if(fresh)nearXp(i,p.sort);return}delete wounds[i];tourKill();const gain=Math.round(w.sort.pay*smart());gainXp(w);money=Math.min(99999,money+gain);cash(true);save();splat(w,12);
 fx.push({text:'+'+gain,x:w.x,y:w.y-12,vy:-16,life:1.1});for(let k=0;k<Math.min(6,Math.ceil(gain/5));k++)fx.push({coin:true,x:w.x,y:w.y-6,vx:(Math.random()-.5)*90,vy:-50-Math.random()*40,life:.7})}
/* 小惡魔出現時說一次，10 級以上的人才說（低等級的人牠不會理）。每支手機自己算，同一隻只說一次 */
let impTold='';
function impCall(){if(toastT)return;const i=HOMES.findIndex((_,j)=>impAt(j)),o=i>=0&&slime(i);if(!o||!o.sort.boss||levelOf(me)<o.sort.lv)return;const id=`${me}_${i}_${o.n}`;if(id===impTold)return;impTold=id;toast(`小惡魔出現在${impWay(o)}！打倒牠有很多錢和經驗`)}
/* 每次出現的地方都不一樣，所以說一下在哪個方向 */
const impWay=o=>{const x=o.x-S.x,y=o.y-S.y;if(Math.hypot(x,y)<4*T)return'你旁邊';const a=Math.abs(x),b=Math.abs(y);return'你的'+(a>b*.45?x<0?'左':'右':'')+(b>a*.45?y<0?'上':'下':'')+'方'}
/* 旁邊的人分到的經驗：離牠 far 格以內，拿 part 倍（小數進位）。只有經驗，沒有錢，也不算新手目標。發呆、倒下、不在荒地都沒有 */
const NEARBY={far:6,part:.5};
function nearXp(i,sort){if(!playing||S.z||!outdoors()||dozing())return;const[x,y]=spotOf(i);if(Math.hypot(x-S.x,y-S.y)>NEARBY.far*T)return;
 /* 字飄在自己腳下：史萊姆那邊會被隊友的名字蓋住，在 375 寬的手機上還可能超出畫面。連續好幾個就往下排 */
 const note='一起打 ',row=fx.filter(f=>f.text&&f.text.startsWith(note)).length%3;gainXp({sort:{xp:Math.ceil(sort.xp*NEARBY.part)},x:S.x,y:S.y+19+row*12},note)}
function splat(o,n){if(!REDUCED)for(let k=0;k<n;k++)fx.push({c:o.sort.c[k%3],x:o.x,y:o.y-6,vx:(Math.random()-.5)*110,vy:-20-Math.random()*70,g:220,life:.35+Math.random()*.2})}
/* 回血：屋裡馬上開始，戶外要離開戰鬥 CALM 秒才會慢慢回。mend 是每秒回多少 */
const CALM=5,mend=()=>full()*(wild()?.04:.2);
function fight(dt){const d=skew-tick;tick=Math.abs(d)>1500?skew:tick+d*Math.min(1,dt*.5);
 for(const f of fx){f.life-=dt;if(f.coin&&f.life<.45){f.x+=(S.x-f.x)*Math.min(1,dt*12);f.y+=(S.y-14-f.y)*Math.min(1,dt*12)}else{f.x+=(f.vx||0)*dt;f.y+=f.vy*dt;f.vy+=(f.g||(f.coin?160:0))*dt}}for(let k=fx.length;k--;)if(fx[k].life<=0)fx.splice(k,1);
 levelTick();dozeTick();if(S.z){const n=Math.ceil(WAKE-(clock-deadAt)),e=$('wake'),m=`${$('dead').dataset.lost}${n} 秒後在玄關醒來`;if(n<=0)return wake();if(e.textContent!==m)e.textContent=m;return}
 if(hp<full()&&!starving()&&(!wild()||clock-hurtAt>CALM))hp=Math.min(full(),hp+mend()*dt);
 if(!outdoors()){held=false;return}if(!told){told=true;toast(touch?'按住按鈕攻擊，史萊姆撲過來要躲開':'按住空白鍵攻擊，史萊姆撲過來要躲開')}
 impCall();if(prey())for(const o of herd())if(!o.tame&&!puff(o.sort,o.p.h)&&o.ms>LEAP*.6&&o.ms<LEAP*1.15&&!o.p.hit&&Math.hypot(o.x-S.x,o.y-S.y)<14){o.p.hit=true;hurt(o.low?{...o,sort:{...o.sort,bite:o.sort.bite*GENTLE}}:o)}
 if(held&&!open())swing()}
