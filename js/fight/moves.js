'use strict';
/* ───────── 每一招的效果 ─────────
   技能點強化的部分（傷害、範圍……）看 abilities.js 的 TRAIN；u.lv 是放招那一刻強化幾級，u.wide 是範圍的倍率
   MOVE[角色][第幾招]：
     r 範圍；need 附近要有史萊姆才放得出來；aim 放的時候自動面向最近的史萊姆
     go(p,u,mine)    放出來的瞬間      tick(p,u,mine)  每 every 秒一次，第一次在 first 秒後
     frame(p,u,mine,dt) 每一格         end(p,u,mine)   持續時間結束時
   p 是放招的人，u 是這一次（k 是人、role 是角色、x,y 是放的位置、n 是第幾次 tick、shots 給 spells.js 畫），mine 代表是自己放的。
   扣血一律包在 mine 裡：傷害算在放招的人身上。定住史萊姆、回血、加成則是每個人在自己的畫面判斷。
   一個角色的普通攻擊和招式只看同一種攻擊能力：法師用 INT，其他人用 STR，不能兩種都用（npm test 會檢查） */
const INT=()=>stat(me,0),STR=()=>stat(me,1),VIT=()=>stat(me,2);
/* 招式扣血一律用 smite：u.lv 是這一招強化幾級，傷害跟著變高 */
const smite=(u,o,n)=>strike(o,n*(1+trainUp(u.role,u.slot,'hit',u.lv||0)));
const hitAll=(u,a,n)=>{for(const o of a)smite(u,o,n)};
/* 從某一點往外推 */
const shove=(o,p,far,sec,mood)=>{const x=o.x-p.x,y=o.y-p.y,d=Math.hypot(x,y)||1;freeze(o,sec,o.x+x/d*far,o.y+y/d*far,mood)};
/* 往某一點拉近，near 是最後停在多遠 */
const lure=(o,p,part,near,sec,mood)=>{const x=o.x-p.x,y=o.y-p.y,d=Math.hypot(x,y)||1,k=Math.max(near,d*(1-part))/d;if(d>near)freeze(o,sec,p.x+x*k,p.y+y*k,mood);else freeze(o,sec,o.x,o.y,mood)};
/* 一段一段往前移動，遇到障礙就停 */
const glide=(vx,vy,far)=>{for(let i=0;i<far;i+=2){if(block(S.x+vx*2,S.y+vy*2))return;S.x+=vx*2;S.y+=vy*2}};
/* 過一下再打同一隻：牠還在才做 f */
const ifStill=(o,f)=>{const q=slime(o.i);if(q&&q.n===o.n)f(q)};
const mark=(u,o,more)=>u.shots.push({x:o.x,y:o.y,t:clock,...more});

/* 馬馬的遊覽車：三台並排往前開，撞得到上下各 half、左右各 reach 點。lanes 是每一台的位置，spells.js 照這個畫 */
const BUS={half:64,reach:240,lanes:[-38,0,38]};
const MOVE={
 kucha:[
  {r:90,need:true,go(p,u,mine){if(mine)for(const o of around(90)){freeze(o,1.2);smite(u,o,17+STR()*2)}}},
  {r:100,need:true,every:.5,first:0,tick(p,u,mine){const o=around(100,p)[0];if(!o)return;mark(u,o);if(mine)smite(u,o,4+STR())}},
  {r:100,need:true,go(p,u){for(const o of around(100,p))freeze(o,4.3)},end(p,u,mine){if(mine)hitAll(u,around(100,u),16+STR()*3)}}],
 mama:[
  {r:115,need:true,every:.35,first:0,tick(p,u,mine){if(u.n>2)return;for(const o of around(115,p)){mark(u,o);later(.22,()=>ifStill(o,q=>{if(mine)smite(u,q,6+STR()*.6)}))}}},
  {r:90,need:true,aim:true,go(p,u,mine){const s=u.dir===1?-1:1;around(90,p).slice(0,8).forEach((o,i)=>{const x=p.x+s*(24+i*22);freeze(o,2,x,p.y+2);mark(u,{x,y:p.y+2});later(.45+i*.12,()=>ifStill(o,q=>{if(mine)smite(u,q,22+STR()*4)}))})}},
  {r:160,aim:true,frame(p,u,mine){const s=u.dir===1?-1:1,x=u.x+s*BUS.reach*(-1+(clock-u.t)/1.4*2);u.bus=x;for(const o of around(90,{x,y:u.y})){const id=o.i+'.'+o.n;if(u.hit[id]||Math.abs(o.x-x)>34||Math.abs(o.y-u.y)>BUS.half)continue;u.hit[id]=true;freeze(o,1,o.x+s*46,o.y+(o.y<u.y?-22:22));if(mine)smite(u,o,24+STR()*3)}}}],
 gage:[
  {r:120,need:true,go(p,u,mine){if(mine)for(const o of around(120).slice(0,3)){for(let i=0;i<5;i++)fx.push({c:'#fff',big:true,x:o.x+(i-2)*5,y:o.y-46-i*5,vx:0,vy:110,life:.4});smite(u,o,13+INT()*2)}}},
  {r:90,need:true,go(p,u){for(const o of around(90,p))freeze(o,4,o.x,o.y,'z')}},
  {r:110,need:true,aim:true,go(p,u){const o=around(110,p)[0];u.tx=o?o.x:p.x+FACES[u.dir][0]*40;u.ty=o?o.y:p.y+FACES[u.dir][1]*40;for(const o of around(62,{x:u.tx,y:u.ty}))freeze(o,.8)},
   end(p,u,mine){const a=around(62,{x:u.tx,y:u.ty});for(const o of a)freeze(o,2);if(mine)hitAll(u,a,16+INT()*3)}}],
 alu:[
  {r:70,need:true,go(p,u,mine){if(mine)for(const o of around(70)){shove(o,S,56,1);smite(u,o,12+STR()*3)}}},
  {r:52,every:.12,first:0,tick(p,u){for(const o of around(52,u))shove(o,u,60-Math.hypot(o.x-u.x,o.y-u.y),.5,'ask')}},
  {r:115,need:true,go(p,u){const a=around(115,p).sort((a,b)=>a.x-b.x);u.ly=clamp(u.y-24,(WILD.y+30.6)*T,(WILD.y+44.6)*T);a.forEach((o,i)=>{const x=u.x+(i-(a.length-1)/2)*20;freeze(o,1.9,x,u.ly);u.hit[o.i]=o.n})},
   end(p,u,mine){if(mine)for(const o of herd())if(u.hit[o.i]===o.n)smite(u,o,28+STR()*6)}}],
 zirou:[
  {},
  {r:90,go(p,u,mine){if(!besideMe(p,90))return;{const n=1.3+trainUp('zirou',1,'might',u.lv);makeup=clock<perk.might?Math.max(makeup,n):n}perk.might=clock+8;if(!mine)toast(`${nick(u.k)}幫你上了戰鬥妝，傷害變高`)}},
  {r:105,need:true,every:.5,first:.4,tick(p,u,mine){const a=around(105,p);if(!a.length)return;const o=a[u.n%Math.min(3,a.length)];mark(u,o,{who:u.n%5});freeze(o,.35);if(mine)smite(u,o,8+STR())}}],
 ange:[
  {r:80,go(p,u,mine){if(mine||besideMe(p,80))heal(.24+(mine?0:trainUp('ange',0,'heal',u.lv)))}},
  {r:70,need:true,aim:true,go(p,u,mine){const o=around(70,p)[0];if(!o)return;mark(u,o);freeze(o,6,o.x,o.y,'z');later(.3,()=>ifStill(o,q=>{if(mine)smite(u,q,22+STR()*5)}))}},
  {r:115,every:1,first:.6,tick(p,u,mine){if(mine)hitAll(u,around(115,u),10+STR()*2)}}],
 huajiang:[
  {r:120,need:true,go(p,u,mine){if(mine)for(const o of around(120)){freeze(o,3);smite(u,o,12+STR()*1.5);if(path[o.i])path[o.i].weak=clock+3}}},
  {r:140,need:true,every:.35,first:0,tick(p,u,mine){if(u.n>2)return;const a=around(140,p),o=a[u.n%Math.min(2,a.length||1)],big=u.n===2;if(!o)return;mark(u,o,{big,fx:p.x,fy:p.y});
   later(.3,()=>ifStill(o,q=>{freeze(q,big?.8:.3);if(mine)hitAll(u,around(big?60:30,q),(big?20:10)+STR()*2)}))}},
  {r:115,every:1,first:.1,tick(p,u,mine){for(const o of around(115,p)){freeze(o,u.n%2?.2:.5,o.x,o.y,'dance');if(mine&&u.n%2)smite(u,o,8+STR()*2)}if(besideMe(p,115))perk.haste=clock+1.2}}],
 lulu:[
  {r:90,need:true,go(p,u,mine){if(mine)hitAll(u,around(90),13+INT()*3)}},
  {r:46,go(p,u,mine){if(mine){const k=Math.hypot(joy.x,joy.y),x=(keys.has('r')?1:0)-(keys.has('l')?1:0),y=(keys.has('d')?1:0)-(keys.has('u')?1:0),d=Math.hypot(x,y),[a,b]=k>.2?[joy.x/k,joy.y/k]:d?[x/d,y/d]:FACES[S.dir];glide(a,b,72);safe=Math.max(safe,clock+1)}},
   end(p,u,mine){const a=around(46,u);for(const o of a)freeze(o,.8);if(mine)hitAll(u,a,10+INT()*2)}},
  {r:120,need:true,aim:true,every:.2,first:0,go(p,u){const o=around(120,p)[0],[a,b]=FACES[u.dir];u.x=p.x+a*60;u.y=p.y+b*54;if(o&&Math.hypot(o.x-p.x,o.y-p.y)>60){u.x=o.x;u.y=o.y}},tick(p,u){for(const o of around(120,u))lure(o,u,.3,5,.5)},
   end(p,u,mine){const a=around(60,u);for(const o of a)shove(o,u,26,1);if(mine)hitAll(u,a,24+INT()*4)}}],
 guagua:[
  {r:95,every:1,tick(p,u,mine){if(mine&&Math.random()<.12){zap(p.x,p.y-44,{x:p.x,y:p.y},'#ffe98a');if(hp>3){hp-=2;fx.push({text:'-2',color:'#ff8a84',x:p.x,y:p.y-26,vy:-18,life:.9})}return}
   const o=around(95,p)[0];if(o){zap(p.x,p.y-44,o,'#ffe98a');if(mine)smite(u,o,10+STR()*2)}}},
  {r:85,go(p,u,mine){if(mine){const o=around(85)[0],[a,b]=FACES[S.dir],d=o?Math.hypot(o.x-S.x,o.y-S.y)||1:1;u.vx=o?(o.x-S.x)/d:a;u.vy=o?(o.y-S.y)/d:b;S.dir=Math.abs(u.vx)>=Math.abs(u.vy)?(u.vx<0?1:2):(u.vy<0?3:0);safe=Math.max(safe,clock+.9)}},
   frame(p,u,mine,dt){if(mine)glide(u.vx,u.vy,dt*230);for(const o of around(24,p)){const id=o.i+'.'+o.n;if(u.hit[id])continue;u.hit[id]=true;shove(o,p,26,1.3);if(mine)smite(u,o,8+STR()*2)}}},
  {r:120,need:true,aim:true,end(p,u,mine){const[a,b]=FACES[p.dir];u.dir=p.dir;u.x=p.x;u.y=p.y;say(u.k,'哈啾！！！',1.4);
   for(const o of around(125,p)){const x=o.x-p.x,y=o.y-p.y,d=Math.hypot(x,y)||1;if(d>20&&(x*a+y*b)/d<.55)continue;shove(o,{x:p.x-a*20,y:p.y-b*20},64,2.2);if(mine)smite(u,o,20+STR()*4)}
   if(mine)glide(-a,-b,36)}}],
 /* 按讚訂閱：u.n 是 0 大拇指、1 訂閱鈕、2 小鈴鐺 */
 jincheng:[
  {r:90,need:true,every:.45,first:0,tick(p,u,mine){if(u.n>2)return;const big=u.n===2,what=u.n;for(const o of around(90,p)){mark(u,o,{what});later(.24,()=>ifStill(o,q=>{if(big)freeze(q,.7);if(mine)smite(u,q,(big?18:9)+STR())}))}}},
  {r:100,every:.25,first:.1,go(p,u){u.x+=u.dir===1?-24:24},tick(p,u){for(const o of around(100*u.wide,u))lure(o,u,.35,17,.5,'ask')}},
  {r:110,need:true,aim:true,go(p,u){const o=around(110,p)[0];u.tx=o?o.x:p.x+FACES[u.dir][0]*40;u.ty=o?o.y:p.y+FACES[u.dir][1]*40;for(const o of around(80,{x:u.tx,y:u.ty}))freeze(o,1.4,o.x,o.y,'ask')},
   end(p,u,mine){say(u.k,'真的不是買的！',1.6);const a=around(80,{x:u.tx,y:u.ty});for(const o of a)freeze(o,2);if(mine)hitAll(u,a,44+STR()*5)}}],
 /* 網路延遲：定住的秒數要比 every 長一點，中間才不會放開。貼在身邊的史萊姆只要放開 0.3 秒就咬得到人 */
 afu:[
  {r:120,every:.6,tick(p,u,mine){const o=around(120,p)[0];if(o){zap(p.x+16,p.y-44,o,'#8fd0ff');if(mine)smite(u,o,11+STR())}}},
  {r:95,every:1,first:.1,tick(p,u){for(const o of around(95,u))freeze(o,1.1,o.x,o.y,'lag');if(besideMe(u,95))perk.fast=clock+1.2}},
  {r:150,need:true,every:.45,first:.4,tick(p,u,mine){if(u.n>5)return;const a=around(150,p),o=a.find(o=>!u.hit[o.i+'.'+o.n])||a[0];if(!o)return;u.hit[o.i+'.'+o.n]=true;mark(u,o);if(mine)smite(u,o,24+STR()*2)}}]
};
