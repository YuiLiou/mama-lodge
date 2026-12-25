'use strict';
/* ───────── 能力與血量 ───────── 血量只留在自己這邊，倒下時才告訴大家 */
const NAMES=[['智力','#7fb4f0'],['力量','#e8804f'],['體力','#6fcf6a']];
const bars=k=>el('div',{className:'abil'},...NAMES.flatMap(([n,c],i)=>{const v=ABILITY[k][i],b=el('i');b.style.setProperty('--v',v*10+'%');b.style.setProperty('--c',c);return[el('span',{textContent:n}),b,el('b',{textContent:v})]}));
const smart=()=>1+ABILITY[me][0]*.05,mage=()=>me==='lulu',power=()=>Math.round((5+ABILITY[me][mage()?0:1])*(glow('zirou')?1.5:1)),full=()=>20+ABILITY[me][2]*4;
$('here').onclick=()=>{if(C||!playing)return;$('folk').replaceChildren(...[...KEYS].sort((a,b)=>(b===me)-(a===me)||here(b)-here(a)).map(k=>{const i=new Image;i.src=FACE[k].src;i.alt='';i.className='px';return el('li',{},i,el('div',{},el('p',{},el('b',{textContent:CAST[k].n}),el('small',{textContent:k===me?`血量 ${Math.ceil(hp)}／${full()}`:here(k)?'在線上':'不在線上'}),el('br'),ABILITY[k][3]),bars(k),el('p',{style:'margin-top:4px'},el('b',{textContent:SKILL[k][0]+'：'}),SKILL[k][3])))}));show('team');$('team').scrollTop=0};
let hp=1,safe=0,hurtAt=-9,deadAt=0;const WAKE=5;
function hurt(o){if(clock<safe||S.z)return;if(glow('jincheng')){safe=clock+.3;return strike(o,30+ABILITY[me][2]*4)}safe=clock+.8;hurtAt=clock;hp-=o.sort.bite;fx.push({text:'-'+o.sort.bite,color:'#ff8a84',x:S.x,y:S.y-26,vy:-18,life:.9});if(hp>0)return;
 /* 被打死：掉一成的錢（最多 50 枚），五秒後在玄關醒來 */
 hp=0;S.z=true;S.walk=0;deadAt=clock;held=false;keys.clear();stickOff();cues=cues.filter(q=>q.k!==me&&q.o!==me);const lost=Math.min(50,Math.floor(money*.1));if(lost){money-=lost;cash();save()}
 $('dead').firstElementChild.textContent=`你被${o.sort.n}史萊姆打死了`;$('lastWord').textContent=`「${LAST[me]}」`;$('dead').dataset.lost=lost?`掉了 ${lost} 枚，`:'';$('dead').hidden=false;ui();beat(true)}
function wake(){S.z=false;S.x=DOOR[0]*T+8;S.y=DOOR[1]*T+10;S.dir=0;cam.x=S.x;cam.y=S.y;hp=full();safe=clock+2;$('dead').hidden=true;ui();beat(true);toast('你在玄關醒來了')}
