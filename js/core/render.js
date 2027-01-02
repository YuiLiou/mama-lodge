'use strict';
const TAG={};
function tag(k,x,y,cls,text){let e=TAG[k];if(!e){e=TAG[k]=document.createElement('span');$('tags').append(e)}if(e.textContent!==text){e.textContent=text;e.w=0}if(e.className!==cls){e.className=cls;e.w=0}const off=x<-40||y<0||x>VW+40||y>VH+40;e.hidden=off;if(!off)tagged.push({e,x:x*scale,y:y*scale,first:k===me?2:cls==='off'?0:1})}
/* 名字疊在一起時往上錯開，最多往上 5 行。自己的先排，再來是站得比較前面的人，最後是睡著的人 */
const TAG_H=19;let tagged=[],tagsAt=[]; /* tagsAt：這一格名字排好的位置，對話框要避開 */
function spreadTags(){const done=[];for(const a of tagged.sort((a,b)=>b.first-a.first||b.y-a.y)){const w=a.e.w||=a.e.offsetWidth,low=a.y;
  for(let hit;low-a.y<TAG_H*5&&(hit=done.find(b=>Math.abs(a.x-b.x)<(w+b.w)/2+2&&Math.abs(a.y-b.y)<TAG_H));)a.y=hit.y-TAG_H;
  a.w=w;done.push(a);a.e.style.transform=`translate(${Math.round(a.x)}px,${Math.round(a.y)}px) translate(-50%,-100%)`}tagsAt=done;tagged=[]}
function render(){
 const g=cv,r=rect(g),t=REDUCED?0:clock,s=S;
 /* 小地圖比畫面大時跟著人；底部留白，按鈕才不會蓋住民宿 */
 const top=Math.ceil(BAR/scale),bot=landPlan?Math.ceil(landPlan.foot/scale):touch?70:0;let cx=Math.round(cam.x-VW/2),cy=Math.round(cam.y-(landPlan?(top+VH-bot)/2:12+VH/2));
 cx=VW>MW*T?-(VW-MW*T>>1):clamp(cx,0,MW*T-VW);cy=VH>MH*T+top+bot?-(top+(VH-top-MH*T>>1)):clamp(cy,-top,MH*T-VH+bot);VX=cx;VY=cy;
 r(0,0,VW,VH,'#0a0f1a');drawSnowy(g,bgC,-cx,-cy);lakeUnder(g,r,cx,cy,t);skyGround(g,r,cx,cy,t);
 landUnder(g,r,cx,cy);farmUnder(g,r,cx,cy);
 const held=new Set(crew().filter(k=>k!==me&&here(k)&&P[k].c).map(k=>P[k].c)),pic=(f,x,y,up=0)=>g.drawImage(f.img,x*T-cx,(y+f.d)*T-f.h-up-cy);
 const one=f=>{g.globalAlpha=C&&C.f===f?.3:held.has(f.id)?.6:1;pic(f,f.x,f.y,f.on?f.on.top:0);g.globalAlpha=1};for(const f of FURN)if(f.flat)one(f);
 puddle(r,cx,cy);const list=[...FURN.filter(f=>!f.flat).map(f=>({y:f.on?(f.on.y+f.on.d/2)*T+.2+f.y*.01:(f.y+f.d/2)*T,d:()=>one(f)})),...TREES.map(([x,y])=>({y:(y+.8)*T,d(){g.globalAlpha=.3;r(x*T-1-cx,(y+1)*T-3-cy,18,3,'#000');g.globalAlpha=1;drawSnowy(g,treeC,x*T-7-cx,(y+1)*T-44-cy)}})),...landItems(g,r,cx,cy),...plateItems(g,r,cx,cy),...counterItems(g,cx,cy,t),...lakeItems(g,r,cx,cy,t),...placeItems(g,r,cx,cy,t),...truckItems(g,cx,cy),...farmItems(g,r,cx,cy,t),...shoreItems(g,r,cx,cy,t),...partyItems(g,r,cx,cy),...petItems(g,r,cx,cy,t),...herd().map(o=>({y:o.y,d:()=>blob(g,r,o,cx,cy)})),
  ...crew().filter(k=>!boatSeat(k)).map(k=>{const p=P[k];return{y:p.y,d(){const x=Math.round(p.x-cx),y=Math.round(p.y-cy);const bed=bedOf(p);if(bed&&!p.z)return bedFace(g,r,k,bed,cx,cy,t);if(here(k)&&p.z)fallen(g,r,k,x,y,t);else if(here(k)){if(k===me&&clock<hurtAt+.8&&(clock*12|0)%2)return;if(p.dir===3)slash(g,p,x,y,roleOf(k));if(casting(k,'zirou'))g.globalAlpha=.5;person(g,roleOf(k),x,y-partyHop(k),p.dir,p.walk?(p.walk|0)%4:0);g.globalAlpha=1;if(p.dir!==3)slash(g,p,x,y,roleOf(k));if(k===me&&(hp<full()||outdoors())){const v=hp/full();r(x-13,y+3,26,5,INK);r(x-12,y+4,24,3,'#4a4456');r(x-12,y+4,Math.ceil(24*v),3,v>.5?'#6fcf6a':v>.25?'#f0c96d':'#e0555f')}}else sleeper(g,r,k,x,y,t)}}})].sort((a,b)=>a.y-b.y);
 list.forEach(o=>o.d());
 for(const id in W.notes){const n=W.notes[id];if(!isWho(n.k))continue;const x=n.x*T+4-cx,y=n.y*T+4-cy;r(x,y,9,10,INK);r(x+1,y+1,7,8,'#fbf0d2');r(x+2,y+3,5,1,'#7a6a55');r(x+2,y+5,4,1,'#7a6a55');r(x+3,y-1,3,2,'#d9566b')}
 skyLight(g,cx,cy);g.globalAlpha=skyLamp(); /* 會發光的家具，白天沒有光暈 */
 if(g.globalAlpha>.03)for(const f of FURN)if(f.glow){const x=f.x*T+f.glow[0]-cx,y=(f.y+f.d)*T-f.h+f.glow[1]-(f.on?f.on.top:0)-cy,q=g.createRadialGradient(x,y,2,x,y,34);q.addColorStop(0,'rgba(255,225,140,.32)');q.addColorStop(1,'rgba(255,225,140,0)');g.fillStyle=q;g.fillRect(x-34,y-34,68,68)}
 g.globalAlpha=1;lakeSky(g,r,cx,cy,t);shoreGlow(g,r,cx,cy,t);skyFall(g,r,cx,cy,t);partyOver(g,r,cx,cy);landOver(g,r,cx,cy,t);farmOver(g,r,cx,cy);
 spell(g,r,cx,cy,t);
 for(const f of fx){const x=Math.round(f.x-cx),y=Math.round(f.y-cy);if(f.coin){g.save();g.translate(x-5,y-5);g.scale(.65,.65);coin(g,0,0);g.restore()}else if(f.text){g.font=`bold ${f.size||11}px system-ui,sans-serif`;g.textAlign='center';g.lineWidth=3;g.strokeStyle=INK;g.lineJoin='round';g.strokeText(f.text,x,y);g.fillStyle=f.color||'#ffdf80';g.fillText(f.text,x,y)}else if(f.zap){const[a,b,c,d]=f.zap;g.strokeStyle=f.color;g.lineWidth=2;g.beginPath();g.moveTo(a-cx,b-cy);for(let i=1;i<5;i++)g.lineTo(a+(c-a)*i/5-cx+(i%2?5:-5),b+(d-b)*i/5-cy);g.lineTo(c-cx,d-cy);g.stroke()}else if(f.big){r(x-4,y-5,8,10,INK);r(x-3,y-4,6,8,'#fff');r(x-2,y-2,4,1,'#8e98a3');r(x-2,y,4,1,'#8e98a3')}else r(x-1,y-1,3,3,f.c)}
 if(C){const f=C.f;for(const[a,b]of tiles(f,C.x,C.y)){g.globalAlpha=.55;r(a*T-cx,b*T-cy,T,T,C.why?'#e0555f':'#6fd08c')}g.globalAlpha=.9;pic(f,C.x,C.y-.25,deskUp(f,C.x,C.y));g.globalAlpha=1}
 else if(near&&!open()){const f=near.id?near:null,x=Math.round((f?clamp(s.x,f.x*T+6,(f.x+f.w)*T-6):near.x)-cx),y=Math.round((f?(f.y+f.d)*T-f.h-(f.on?f.on.top:0):near.y-(nearWho()?46:14))-cy)-8+(Math.sin(t*5)>0?1:0);r(x-4,y-1,9,3,INK);r(x-3,y+1,7,3,INK);r(x-2,y+3,5,3,INK);r(x-3,y,7,1,'#f0c96d');r(x-2,y+1,5,2,'#f0c96d');r(x-1,y+3,3,1,'#f0c96d');r(x,y+4,1,1,'#f0c96d')}
 for(const k in TAG)if(!P[k]){TAG[k].remove();delete TAG[k]}
 for(const k in P){const p=P[k],on=here(k);tag(k,p.x-cx,boatHead(k)-cy-(bedOf(p)?35:on?31:20),k===me?dozing()?'me doze':'me':on?'':'off',`${tagName(k)}${tagName(k).endsWith('）')?'':' '}Lv.${levelOf(k)}`+(on&&p.z?' 被打死了':'')+(k===me&&dozing()?' 發呆中':'')+(on&&bedOf(p)?' 躺著':'')+(wandering(k)?' 閒晃中':'')+(!on&&nearWho()===k&&p.at?`，${ago(p.at)}離開`:'')+(on&&p.c&&F[p.c]?` 正在搬${F[p.c].n}`:''))}
 lakeTags(cx,cy);counterTag(cx,cy);petTag(cx,cy);spreadTags();plateTags(cx,cy);bubbles(cx,cy)}
/* 先排好下一格再更新：某一格出錯時，遊戲才不會整個停住 */
let last=0;function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000||0);last=now;if(S){update(dt);render()}else doorLake(dt)}
