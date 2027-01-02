'use strict';
/* ───────── 能力與血量 ───────── 血量只留在自己這邊，倒下時才告訴大家 */
/* 血量上限＝base＋體力×each。藍色史萊姆咬一口 8 滴，體力最低的人也要挨得住 7 下。改了要跑 npm run balance */
const LIFE={base:50,each:6};
const NAMES=[['智力','#7fb4f0'],['力量','#e8804f'],['體力','#6fcf6a'],['靈巧','#c79bf0']];
/* 能力條：top 是滿格代表多少，超過就停在滿格；升級自動加的和自己加的那一段是金色。BAR_TOP 是練到滿級也放得下的長度。more(i) 可以在每一項後面多放一些東西，r 是角色 */
const BAR_TOP=110,bars=(k,top=10,more,r=roleOf(k))=>el('div',{className:more?'abil plus':'abil'},...NAMES.flatMap(([n,c],i)=>{const v=shown(k,i,r),b=el('i');b.style.setProperty('--v',Math.min(100,v/top*100)+'%');b.style.setProperty('--own',ABILITY[r][i]/v*100+'%');b.style.setProperty('--c',c);return[el('span',{textContent:n}),b,el('b',{textContent:v}),...(more?more(i):[])]}));
const smart=()=>1+ABILITY[roleOf(me)][0]*.05,myJob=()=>jobOf(roleOf(me)),power=()=>(5+stat(me,myJob().use))*myJob().dmg*(glow('zirou')?1.4+trainUp('zirou',0,'might',trained(me,0)):1),full=()=>LIFE.base+stat(me,2)*LIFE.each;
/* 被咬一口實際扣多少：guardOf（jobs.js，近戰比較耐打）再乘上新手保護。NOVICE 是 1、2、3 級的倍率，4 級起照原本的算。
   扣血有小數，血量照實扣，畫面上四捨五入 */
const NOVICE=[.7,.8,.9],biteCut=()=>guardOf(roleOf(me))*(NOVICE[levelOf(me)-1]??1);
/* 某一項加 1 點，對自己有什麼效果；沒有效果就是空白 */
function pointGain(i){const r=roleOf(me);if(i===3){const n=Math.min(GROW.dodge.more,GROW.dodge.most-dodgeRate(me));return n>0?`迴避率 +${n}%`:''}
 const moves=SKILL[r].flatMap(([n],s)=>BOOST[r][s]===String(i)?[`「${n}」`+(levelOf(me)<UNLOCK[s]?`（${UNLOCK[s]} 級學會）`:'')]:[]);
 return[i===2?`血量上限 +${GROW.tough*LIFE.each}`:i===myJob().use?`${myJob().hit}傷害 +${+(GROW.hit*myJob().dmg).toFixed(2)}`:'',moves.length?moves.join('')+'更痛':''].filter(Boolean).join('，')}
/* 有幾點加在對自己沒有效果的攻擊能力上（智力或力量）。體力一定會加血、靈巧一定會閃，都不算浪費 */
const wastedPoints=()=>[0,1].reduce((n,i)=>n+(pointGain(i)?0:gained(me,i)),0);
/* 自己那一列：等級、經驗、加點 */
function growth(){const left=spare(me),lost=wastedPoints(),{n,top,got,need,v}=xpStep(),
  bar=el('i',{className:'xp'});bar.style.setProperty('--v',v+'%');bar.setAttribute('role','img');bar.setAttribute('aria-label',top?'已經滿級':`經驗 ${got}／${need}`);
 const back=el('button',{type:'button',className:'alt takeBack',textContent:'重新分配',disabled:!used(me),onclick(){if(takeBack()){teamList(0);toast('點數全部收回來了，可以重新加')}}});
 return[el('p',{className:'xpText'},el('b',{textContent:`${n} 級`}),el('small',{textContent:top?'已經滿級':farmStuck()?`升上${farmNeedName()}才能再升級。${farmHow()}`:`再 ${need-got} 經驗升級`})),bar,
  el('p',{className:left?'left':'',textContent:left?`還有 ${left} 點可以加`:top?'點數都加完了':'升級就會得到 1 點'}),el('p',{className:'gift',textContent:`每升 1 級，體力和靈巧會自動 +1${n>1?`（已經 +${n-1}）`:''}`}),...(lost?[el('p',{className:'wasted',textContent:`有 ${lost} 點加在沒有效果的能力上，可以免費重新分配`})]:[]),
  bars(me,BAR_TOP,i=>{const e=el('button',{type:'button',textContent:'+',disabled:!left||gained(me,i)>=GROW.each,onclick(){if(addPoint(i))teamList(i)}});e.dataset.add=i;const gain=pointGain(i),tip=gain||(i===3?`迴避率最高 ${GROW.dodge.most}%，再加沒有效果`:'對你沒有效果，不用加');e.className=gain?'':'none';e.setAttribute('aria-label',`${NAMES[i][0]}加 1 點：${tip}`);return[e,el('small',{className:gain?'gain':'gain none',textContent:tip})]}),
  el('p',{className:'now'},`${myJob().hit}傷害 ${+power().toFixed(1)}，血量上限 ${full()}，迴避率 ${dodgeRate(me)}%`),back]}
/* 自己那一列的三招：強化幾級、下一級多什麼、+ 按鈕。還沒學會的不能加 */
function training(r){const left=trainSpare(me),lv=levelOf(me);
 return[el('p',{className:'trainHead'+(left?' left':''),textContent:left?`技能點還有 ${left} 點，選一招強化`:lv>GROW.most?'技能點都用完了':'技能點：升級就會得到 1 點'}),
  ...moveList(r).map((e,i)=>{const n=trained(me,i),lock=lv<UNLOCK[i],most=trainMost(r,i),top=n>=most,name=SKILL[r][i][0],tip=lock?`${UNLOCK[i]} 級學會後才能強化`:top?`已經練滿：${trainText(r,i,n)}`:n?`現在${trainText(r,i,n)}；下一級${trainText(r,i,n+1)}`:trainRule(r,i);
   const b=el('button',{type:'button',textContent:'+',disabled:!left||lock||top,onclick(){if(trainSkill(i))teamList(4+i)}});b.dataset.add=4+i;b.setAttribute('aria-label',`強化「${name}」：${tip}`);
   e.className='move train';return el('div',{className:'trainRow'},e,b,el('small',{className:'trainTip'},el('b',{textContent:`強化 ${n}／${most}`}),'　'+tip))}),
  el('button',{type:'button',className:'alt takeBack trainBack',textContent:'重新分配技能點',disabled:!trainUsed(me),onclick(){if(trainBack()){teamList(4);toast('技能點全部收回來了，可以重新選')}}})]}
/* 重畫名單；focus 是剛剛按的那一項（4 以上是三招），畫完把焦點放回去。同一組都不能按了就放到「重新分配」，不會跳去另一組 */
function teamList(focus){const all=crew(),away=Object.keys(W.names).filter(k=>isAccount(k)&&!P[k]).length;
 $('folk').replaceChildren(...all.sort((a,b)=>(b===me)-(a===me)||here(b)-here(a)).map(k=>{const i=new Image,own=k===me,r=roleOf(k);i.src=FACE[r].src;i.alt='';i.className='px';return el('li',{},i,el('div',{},el('p',{},el('b',{textContent:nameOf(k)}),jobTag(r),el('small',{textContent:own?`血量 ${Math.ceil(hp)}／${full()}`:`${levelOf(k)} 級，${here(k)?'在線上':'不在線上'}`}),el('br'),ABILITY[r][4]),...(own?[el('button',{type:'button',className:'alt turnBtn',textContent:'換角色',onclick:showRoles}),...tourAgain(),...growth()]:[bars(k,BAR_TOP)]),...(own?training(r):moveList(r))))}),...(away?[el('li',{className:'awayNote',textContent:`還有 ${away} 個人最近沒有來`})]:[]));
 if(focus>=0){const b=[...$('folk').querySelectorAll('[data-add]')],group=focus<4?b.slice(0,4):b.slice(4);(b[focus]&&!b[focus].disabled?b[focus]:group.find(e=>!e.disabled)||$('folk').querySelector(focus<4?'.takeBack':'.trainBack'))?.focus()}}
$('here').onclick=()=>{if(C||!playing)return;teamList();show('team');$('team').scrollTop=0};
let hp=1,safe=0,hurtAt=-9,deadAt=0,fell={by:'',lost:0};const WAKE=5; /* fell：這次被誰打死、掉了幾枚 */
/* 閃開了：不扣血，和受傷一樣有 0.8 秒不會再被撲中。殘影畫在 art.js，只有自己看得到 */
let dodgedAt=-9,dodgeSide=1;
function sidestep(o){safe=clock+.8;dodgedAt=clock;dodgeSide=o.x<S.x?1:-1;fx.push({text:'閃開！',color:'#e3c9ff',x:S.x,y:S.y-45,vy:-18,life:.9})}
function hurt(o){if(clock<safe||S.z||afloat()||dozing())return;if(Math.random()*100<dodgeRate(me))return sidestep(o);safe=clock+.8;hurtAt=clock;const bite=o.sort.bite*biteCut();hp-=bite;fx.push({text:'-'+Math.max(1,Math.round(bite)),color:'#ff8a84',x:S.x,y:S.y-26,vy:-18,life:.9});if(hp>0)return;
 /* 被打死：掉一成的錢（最多 50 枚），五秒後在玄關醒來 */
 hp=0;S.z=true;S.walk=0;deadAt=clock;held=false;keys.clear();stickOff();cues=cues.filter(q=>q.k!==me&&q.o!==me);const lost=Math.min(50,Math.floor(money*.1));if(lost){money-=lost;cash();save()}
 fell={by:o.sort.n,lost};showDead();beat(true)}
function showDead(){const{by,lost}=fell;$('dead').firstElementChild.textContent=`你被${by}${Object.values(SORT).some(q=>q.beast&&q.n===by)?'':'史萊姆'}打死了`;$('lastWord').textContent=`「${LAST[roleOf(me)]}」`;$('dead').dataset.lost=lost?`掉了 ${lost} 枚，`:'';$('dead').hidden=false;ui()}
function wake(){S.z=false;S.x=DOOR[0]*T+8;S.y=DOOR[1]*T+10;S.dir=0;cam.x=S.x;cam.y=S.y;hp=full();belly=Math.max(belly,HUNGER.wake);bellyTold=0;safe=clock+2;$('dead').hidden=true;ui();beat(true);toast('你在玄關醒來了')}
