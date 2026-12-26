'use strict';
/* ───────── 小舞台 ─────────
   院子的草地、會走路的角色，還有招式示範。示範是真的在這裡打一場：
   擺好史萊姆，用遊戲自己的 cast() 放招，再用 spells.js 畫出來，所以調整招式時不用改這裡。
   遊戲的狀態（me、S、aura、史萊姆……）整頁只有一份，一次只能演一招 */

/* 院子：座標固定的草、雪和石頭，走動時才看得出來在移動。path 是泥土路的上緣和下緣 */
const GRASS=['#487a50','#457549'];
function yard(g,cx,cy,w,h,path){const r=rect(g);
 for(let j=Math.floor(cy/T);j*T<cy+h;j++)for(let i=Math.floor(cx/T);i*T<cx+w;i++){const X=i*T-cx,Y=j*T-cy,q=n=>odd(i*7.3+j*31.7+n),road=path&&j*T>=path[0]&&j*T<path[1];
  if(road){r(X,Y,T,T,'#8a7355');for(let n=0;n<5;n++)r(X+q(n)*14|0,Y+q(n+9)*15|0,2,1,n%2?'#9c8566':'#75603f');continue}
  r(X,Y,T,T,GRASS[i+j&1]);for(let n=0;n<3;n++){const a=X+(q(n)*14|0),b=Y+(q(n+5)*12|0);r(a,b+1,1,2,'#5f9566');r(a+2,b,1,3,'#5f9566')}
  if(q(20)<.16){const a=X+(q(21)*6|0),b=Y+(q(22)*8|0);r(a+1,b,6,1,'#e6eff7');r(a,b+1,9,2,'#e6eff7');r(a+2,b+3,5,1,'#b9cbd8')}}}
const pine=(g,x,y)=>{g.globalAlpha=.3;g.fillStyle='#000';g.fillRect(x-9,y-3,18,3);g.globalAlpha=1;g.drawImage(treeC,x-15,y-44);g.drawImage(treeC.snow,x-15,y-44)}; /* 介紹頁一直是下雪天 */

/* ───────── 招式示範 ─────────
   foes 史萊姆站在哪裡（離角色幾點），chase 會撲過來，swing 邊放招邊揮武器（一定也會撲過來），pal 旁邊有一個朋友，
   hp 開始時剩幾成血，bite 放招後會被撲中，still 靜止畫面取放招後第幾秒。沒寫的用 PLAIN */
const PLAIN={foes:[[42,-16],[56,16],[-46,12],[-36,-26],[14,34]]},CLOSE=[[34,-8],[44,18],[-36,14],[-30,-22],[62,2]],AHEAD=[[40,-6],[60,14],[58,-22],[76,0],[34,26]];
const SCENES={
 kucha:[{still:.2},{still:1.25},{still:2.2}],
 mama:[{foes:CLOSE,still:.55},{still:.9},{foes:AHEAD,still:.8}],
 gage:[{still:.2},{pal:true,still:1.9},{foes:AHEAD,still:1.05}],
 alu:[{still:.2},{pal:true,chase:true,still:1.4},{still:1.42}],
 zirou:[{foes:CLOSE,swing:true,still:.8},{foes:CLOSE,swing:true,pal:true,still:.7},{still:2.2}],
 ange:[{pal:true,hp:.3,still:.4},{foes:[[40,-4],[-44,20]],still:.45},{pal:true,hp:.3,still:2.4}],
 huajiang:[{foes:CLOSE,swing:true,still:1},{foes:AHEAD,still:1.2},{foes:CLOSE,swing:true,pal:true,still:1.8}],
 lulu:[{still:.22},{foes:CLOSE,chase:true,still:.75},{foes:AHEAD,still:1.5}],
 guagua:[{still:2.36},{foes:[[34,0],[58,4],[80,-3],[-30,22]],still:.35},{foes:AHEAD,still:1.14}],
 jincheng:[{foes:CLOSE,chase:true,bite:true,still:1.15},{still:1.6},{hp:.4,still:1.1}],
 afu:[{still:1.55},{pal:true,still:2.2},{still:1.35}]
};
const LEAD=.7,REST_AFTER=1.1,SPOT=[14*T+8,37*T],DAWN=Date.UTC(2026,11,31,12); /* 每次都從同一個時間開始，史萊姆的動作才會一樣 */
const sceneOf=(k,slot)=>({...PLAIN,...(SCENES[k]||[])[slot]});
let act=null;
/* 擺好舞台：清掉上一招留下的東西 */
function setStage(k,slot){const q=sceneOf(k,slot),[x,y]=SPOT;
 for(const o of[aura,wounds,path,P,perk])for(const i in o)delete o[i];Object.assign(perk,{might:0,haste:0,fast:0,brew:0});
 fx.length=pops.length=bolts.length=soon.length=0;ready=[0,0,0];cues=[];casts=0;held=false;told=true;swungAt=hurtAt=dodgedAt=-9;money=0;clock=10;
 me=k;S=P[k]={x,y,dir:2,walk:0};playing=true;W.levels={[levelKey(k,k)]:{x:xpFor(GROW.most)}};hp=full()*(q.hp||1); /* 滿級但沒加點：每一招都放得出來 */
 if(q.pal){const j=KEYS[(KEYS.indexOf(k)+4)%KEYS.length];P[j]={x:x-26,y:y+13,dir:2,walk:0}}
 onTime();HOMES.length=0;W.slimes={};q.foes.forEach(([a,b],i)=>{HOMES.push([(x+a)/T-.5,(y+b)/T-.6]);let n=1;while(chance(i*31+5,n)<(i===1?.03:.38)||chance(i*31+5,n)>=(i===1?.38:1))n++;W.slimes['s'+i]={n,at:0};
  path[i]={n,h:Math.floor(stime()/HOP+chance(i,99)),a:[x+a,y+b],b:[x+a,y+b],on:false}});
 wasX=x;wasY=y;cam.x=x;cam.y=y;act={k,slot,q,t:0,cast:false,last:LEAD+SKILL[k][slot][2]+((SPELL[bid(k,slot)]||{}).tail||0)+REST_AFTER}}
/* 史萊姆看伺服器時間跳，示範時改看舞台自己的時間 */
function onTime(){skew=tick=DAWN+clock*1000-Date.now()}
function stepStage(dt){clock+=dt;act.t+=dt;onTime();
 if(!act.q.bite||!act.cast)safe=clock+(act.q.chase||act.q.swing?.75:2);else hp=full(); /* safe 剩不到 .8 秒時史萊姆會撲過來，但是還咬不到 */
 if(!act.cast&&act.t>=LEAD){act.cast=true;cast(act.slot)}held=!!act.q.swing&&act.cast&&act.t<act.last-REST_AFTER;
 fight(dt);magic(dt);cam.x+=(S.x-cam.x)*Math.min(1,dt*6);cam.y+=(S.y-cam.y)*Math.min(1,dt*6)}
/* 和 core/render.js 的 render 同樣的前後順序，只畫院子裡有的東西 */
function drawStage(g,w,h){cv=g;VW=w;VH=h;const r=rect(g),cx=Math.round(cam.x-w/2),cy=Math.round(cam.y-h*.7);
 g.globalAlpha=1;yard(g,cx,cy,w,h);puddle(r,cx,cy);
 [...TREES.map(([x,y])=>({y:(y+.8)*T,d:()=>pine(g,x*T+8-cx,(y+1)*T-cy)})),...herd().map(o=>({y:o.y,d:()=>blob(g,r,o,cx,cy)})),
  ...Object.keys(P).map(k=>({y:P[k].y,d(){const p=P[k],x=Math.round(p.x-cx),y=Math.round(p.y-cy);if(p.dir===3)slash(g,p,x,y,k);if(k===me&&glow('zirou'))g.globalAlpha=.5;person(g,k,x,y,p.dir,0);g.globalAlpha=1;if(p.dir!==3)slash(g,p,x,y,k);
   if(k===me){const v=hp/full();r(x-13,y+3,26,5,INK);r(x-12,y+4,24,3,'#4a4456');r(x-12,y+4,Math.ceil(24*v),3,v>.5?'#6fcf6a':v>.25?'#f0c96d':'#e0555f')}}}))].sort((a,b)=>a.y-b.y).forEach(o=>o.d());
 snow(g,-cx,Math.floor(cy/h)*h-cy,MW*T,h*2,150,clock,.75);spell(g,r,cx,cy,clock);
 for(const f of fx){const x=Math.round(f.x-cx),y=Math.round(f.y-cy);if(f.coin){g.save();g.translate(x-5,y-5);g.scale(.65,.65);coin(g,0,0);g.restore()}else if(f.text)word(g,f.text,x,y,f.size||11,f.color||'#ffdf80');
  else if(f.zap){const[a,b,c,d]=f.zap;g.strokeStyle=f.color;g.lineWidth=2;g.beginPath();g.moveTo(a-cx,b-cy);for(let i=1;i<5;i++)g.lineTo(a+(c-a)*i/5-cx+(i%2?5:-5),b+(d-b)*i/5-cy);g.lineTo(c-cx,d-cy);g.stroke()}
  else if(f.big){r(x-4,y-5,8,10,INK);r(x-3,y-4,6,8,'#fff');r(x-2,y-2,4,1,'#8e98a3');r(x-2,y,4,1,'#8e98a3')}else r(x-1,y-1,3,3,f.c)}}
/* 靜止畫面：一口氣算到招式最好看的那一刻，只畫最後一格 */
function snapshot(g,w,h,k,slot){setStage(k,slot);const end=LEAD+(act.q.still??.5);while(act.t<end)stepStage(1/30);drawStage(g,w,h)}
