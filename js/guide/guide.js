'use strict';
/* ───────── 介紹頁 ─────────
   名字、個性、能力、招式、職業全部讀遊戲的檔案（CAST、ABILITY、SKILL、UNLOCK、JOB……）。
   這裡自己寫的只有 FIT：給新手的建議，不寫數字，招式大改時再看一下還對不對 */
const FIT={
 kucha:'想先讓整群停下來，再慢慢收拾的人。史萊姆常常愣在原地，手忙腳亂時很好用。',
 mama:'想快點存錢買家具的人。自己打得不算痛，但是錢加倍的那幾秒很有感。',
 gage:'喜歡讓招式出力的人。揮劍很輕，可是公文和議事槌一下去就是一群。',
 alu:'喜歡正面開打的人。招式會把史萊姆推開或排整齊，被包圍時很好脫身。',
 zirou:'常常跟朋友一起打的人。上妝之後旁邊的人也變強，落單時還能讓史萊姆認不出來。',
 ange:'第一次玩，或想照顧大家的人。血多又會補血，打錯了也救得回來。',
 huajiang:'喜歡熱鬧的人。先黏住史萊姆再打，開演唱會時整隊的攻擊都會變快。',
 lulu:'想一次炸掉一大片的人。站遠一點最安全，血很少，被追上就瞬間移動。',
 guagua:'喜歡刺激的人。打得很痛，但是一碰就倒，偶爾還會劈到自己。',
 jincheng:'不想一直倒下的人。站到最前面讓史萊姆來撲，受傷的會是牠們。',
 afu:'喜歡讓機器幫忙打的人。無人機自己會射，專心走位就好，別站太近。'
};

/* 像素字：用系統字型畫很小的字，去掉柔邊再放大，和招式名稱在遊戲裡的樣子一樣。筆畫多的字會糊掉，所以只用在標題。真正的文字留給螢幕閱讀器 */
function pixelWord(text,size,zoom,color){const[m,mg]=mk(1,1);mg.font=`bold ${size}px system-ui,"PingFang TC","Noto Sans TC",sans-serif`;const w=Math.ceil((mg.measureText(text)||{width:text.length*size}).width)+4,h=Math.ceil(size*1.25)+4;
 const[a,g]=mk(w,h);g.font=mg.font;g.textBaseline='middle';g.fillStyle=color;g.fillText(text,2,h/2);const d=g.getImageData(0,0,w,h);if(d){for(let i=3;i<d.data.length;i+=4)d.data[i]=d.data[i]>105?255:0;g.putImageData(d,0,0)}
 const[c,o]=mk(w,h+1);for(const[x,y]of[[-1,0],[1,0],[0,-1],[0,1],[-1,1],[1,1],[0,2]])o.drawImage(a,x,y);o.globalCompositeOperation='source-in';o.fillStyle=INK;o.fillRect(0,0,w,h+1);o.globalCompositeOperation='source-over';o.drawImage(a,0,0);
 c.className='px';c.style.width=w*zoom+'px';c.setAttribute('aria-hidden','true');return[c,el('span',{className:'sr',textContent:text})]}

/* 職業：把 js/fight/jobs.js 的 JOB 和 ROLE_JOB 整理成這一頁要的樣子。沒有那個檔案時是空的，職業的部分就不顯示 */
const BOOK=typeof JOB==='undefined'?[]:Object.entries(JOB).map(([id,j])=>({id,n:j.n,text:j.info,who:KEYS.filter(k=>ROLE_JOB[k][0]===id),
 arms:`${j.arms}，${j.far?'遠':'近'}距離，傷害看${NAMES[j.use][0]}`,
 kinds:Object.values(j.kinds)}));
const bookOf=k=>BOOK.find(j=>j.who.includes(k));
const badge=(id,z)=>jobPic(jobPics[id],z);

/* ───────── 會動的畫面 ───────── 只有看得到的才畫。開了「減少動態效果」就只畫一格 */
const scenes=new Map();
const watcher=typeof IntersectionObserver==='function'?new IntersectionObserver(a=>a.forEach(e=>{const q=scenes.get(e.target);if(q)q.seen=e.isIntersecting})):null;
/* 畫布填滿外框的寬度，每一點放大成整數倍，才不會有的粗有的細 */
function fit(c,zoom){const b=c.parentElement,w=Math.ceil((b.clientWidth||340)/zoom),h=Math.ceil((b.clientHeight||224)/zoom);if(c.width!==w||c.height!==h){c.width=w;c.height=h;c.style.width=w*zoom+'px';c.style.height=h*zoom+'px';c.getContext('2d').imageSmoothingEnabled=false}return[c.getContext('2d'),w,h]}
function scene(c,draw){const q={draw,seen:true,t:0};scenes.set(c,q);if(watcher)watcher.observe(c);if(pictures)draw(0)}
function dropScene(c){scenes.delete(c);if(watcher)watcher.unobserve(c)}
let pictures=false,live=null,then=0;
function turn(now){requestAnimationFrame(turn);const dt=Math.min(.05,(now-then)/1000);if(dt<.028)return;then=now; /* 一秒畫 30 格就夠，比較省電 */
 for(const[,q]of scenes)if(q.seen&&!(live&&q===live)){q.t+=dt;q.draw(q.t)}
 if(live&&onScreen(live.c))playOn(dt)}
const onScreen=c=>{const b=c.getBoundingClientRect();return b.bottom>0&&b.top<innerHeight};

/* 開頭：大家一起在院子裡散步，史萊姆跟在後面 */
const ROAD=[43*T,45*T],roomy=()=>innerWidth>=700&&innerHeight>480; /* 橫拿手機時用小的 */
function parade(t){const c=$('parade'),wide=roomy(),z=wide?3:2,[g,w,h]=fit(c,z),r=rect(g),gap=w>340?30:27,far=gap*(KEYS.length+3),long=Math.max(w+40,far),cy=ROAD[1]-h+(wide?14:12);
 yard(g,0,cy,w,h,ROAD);const edge=ROAD[0]-26;g.fillStyle='#122019';g.fillRect(0,0,w,Math.max(0,edge-22-cy));for(let row=0;row<4;row++)for(let i=-1;i*21<w+30;i++)pine(g,i*21+(row%2)*10+odd(i+row*9)*5|0,edge-cy-(3-row)*12);
 g.fillStyle='#0b1320a8';g.fillRect(0,0,w,edge-cy);
 const X=i=>REDUCED?w/2+(i-Math.min(KEYS.length-1,w/gap|0)/2)*gap:((t*18-i*gap)%long+long)%long-20;
 KEYS.forEach((k,i)=>{const y=ROAD[0]+20+(i%2)*5-cy;person(g,k,Math.round(X(i)),y,REDUCED?0:2,REDUCED?0:((t*7+i)|0)%4)});
 if(!REDUCED)['green','blue','gold'].forEach((s,i)=>{const q=(t*1.1+i*.31)%1,x=X(KEYS.length+i*.9)|0,z=Math.sin(q*Math.PI)*11|0,y=ROAD[0]+24-cy;g.globalAlpha=.33;r(x-7,y-1,14,3,'#000');g.globalAlpha=1;g.drawImage(SORT[s].img,x-10,y-14-z)});
 snow(g,0,-h,w,h*2,wide?130:80,t,.8)}
/* 角色頁的大圖：原地走路，草地往後退；每隔一陣子轉一圈 */
function stroll(c,k){return t=>{const[g,w,h]=fit(c,innerWidth>=900?5:4),far=REDUCED?0:t*16,cy=ROAD[0]+17-h+7,turnAt=t%9,dir=REDUCED?0:turnAt<6.6?2:[0,1,3,0][Math.min(3,(turnAt-6.6)/.6|0)],walked=REDUCED?0:(Math.floor(t/9)*6.6+Math.min(turnAt,6.6))*16|0;
  yard(g,walked,cy,w,h,ROAD);const long=w+60;for(let i=0;i<3;i++){const x=((i*long/3-walked*1)%long+long)%long-30;pine(g,x|0,ROAD[0]-cy-6-i*5)}
  person(g,k,w>>1,ROAD[0]+17-cy,dir,dir===2&&!REDUCED?(t*7|0)%4:0);snow(g,0,0,w,h,26,t,.8)}}

/* ───────── 招式示範 ───────── */
function stopLive(){if(!live)return;const q=live;live=null;q.tell(false);poster(q)}
function poster(q){try{const[g,w,h]=fit(q.c,2);snapshot(g,w,h,q.k,q.slot)}catch(e){console.error(e);q.box.hidden=true}}
function playOn(dt){const q=live;try{if(act.t>act.last)setStage(q.k,q.slot);stepStage(dt);const[g,w,h]=fit(q.c,2);drawStage(g,w,h)}catch(e){console.error(e);live=null;q.box.hidden=true}}
function filmOf(k,slot,name){const c=el('canvas',{className:'px'}),box=el('div',{className:'film'},c),q={c,k,slot,box,tell(){}};c.setAttribute('aria-hidden','true');
 if(!REDUCED){const label=el('span',{textContent:'看示範'}),b=el('button',{type:'button',onclick(){const again=live===q;stopLive();if(again)return;live=q;setStage(k,slot);q.tell(true)}},label);
  q.tell=on=>{label.textContent=on?'停止':'看示範';b.classList.toggle('on',on);b.setAttribute('aria-label',on?`停止「${name}」的示範`:`看「${name}」的示範`)};q.tell(false);box.append(b)}
 return q}

/* ───────── 角色 ───────── */
/* 遊戲裡的血量、傷害公式都是算「自己」，所以先當一下那個角色 */
function vitals(k){const was=[me,S];me=k;S={x:0,y:0};const v=[['血量',full()],[`${BOOK.length?jobOf(k).hit:mage()?'魔法彈':'揮劍'}一下`,+power().toFixed(1)],['迴避率',dodgeRate(k)+'%']];[me,S]=was;return v}
let shownRole='',films=[];
function moveCard(k,slot){const[name,cool,,info,shout]=SKILL[k][slot],film=filmOf(k,slot,name);films.push(film);
 return el('li',{className:'move'},film.box,el('div',{className:'about'},el('h4',{textContent:name}),el('p',{className:'facts'},...(BOOK.length?[kindTag(k,slot)]:[]),el('span',{textContent:slot?`${UNLOCK[slot]} 級學會`:'一開始就會'}),el('span',{textContent:`冷卻 ${cool} 秒`})),el('p',{textContent:info}),el('p',{className:'shout',textContent:shout})))}
function showRole(k){if(k===shownRole)return;stopLive();const old=$('sheet').portrait;if(old)dropScene(old);shownRole=k;films=[];
 const j=bookOf(k),e=$('sheet'),c=el('canvas',{className:'px'}),name=el('h2',{id:'who',textContent:CAST[k].n}),list=rolesNow().length>2?rolesNow():KEYS,at=list.indexOf(k),step=n=>list[(at+n+list.length)%list.length];
 c.setAttribute('aria-hidden','true');e.portrait=c;e.style.setProperty('--hue',HUE[k]);
 const copy=el('button',{type:'button',className:'alt',textContent:'複製這個角色的網址',onclick(){copyLink(k,copy)}});copy.setAttribute('aria-live','polite');
 e.replaceChildren(
  el('div',{className:'face'},el('div',{className:'portrait'},c,el('p',{className:'bubble',textContent:CAST[k].line})),
   el('div',{className:'id'},name,...(j?[el('p',{className:'job'},badge(j.id,2),j.n)]:[]),el('p',{className:'who',textContent:ABILITY[k][4]}),
    bars(k,10),el('dl',{className:'vitals'},...vitals(k).map(([n,v])=>el('div',{},el('dt',{textContent:n}),el('dd',{textContent:v})))),
    el('h3',{textContent:'適合這樣的你'}),el('p',{textContent:FIT[k]}),copy)),
  el('div',{className:'skills'},el('h3',{textContent:'特殊招式'}),el('ol',{},...SKILL[k].map((_,i)=>moveCard(k,i)))),
  el('nav',{className:'pager'},...[[-1,'上一個'],[1,'下一個']].map(([n,t])=>{const a=el('a',{href:'#'+step(n)},el('small',{textContent:t}),CAST[step(n)].n);return a})));
 e.querySelector('.pager').setAttribute('aria-label','看別的角色');
 for(const a of $('roster').children){const on=a.dataset.k===k;if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}
 if(pictures)drawRole()}
function drawRole(){const e=$('sheet');scene(e.portrait,stroll(e.portrait,shownRole));films.forEach(poster)}
async function copyLink(k,b){const url=location.href.split('#')[0]+'#'+k;try{await navigator.clipboard.writeText(url);b.textContent='網址複製好了'}catch{b.textContent=url}setTimeout(()=>{b.textContent='複製這個角色的網址'},4000)}

/* ───────── 職業 ───────── 點一下只看那個職業，再點一下看全部 */
let jobNow='';
const rolesNow=()=>{const j=BOOK.find(j=>j.id===jobNow);return j?KEYS.filter(k=>j.who.includes(k)):KEYS};
function pickJob(id){jobNow=id===jobNow?'':id;const j=BOOK.find(j=>j.id===jobNow);
 for(const b of $('jobPick').children)b.setAttribute('aria-pressed',b.dataset.j===jobNow);
 for(const a of $('roster').children)a.hidden=!!j&&!j.who.includes(a.dataset.k);
 $('allRoles').hidden=!j;
 $('jobInfo').replaceChildren(...(j?[el('p',{className:'sum',textContent:j.text}),el('dl',{},...[['武器',j.arms],['技能類別',el('span',{className:'kinds'},...j.kinds.map(([n,c])=>{const e=el('b',{textContent:n});e.style.setProperty('--kind',c);return e}))],['角色',j.who.map(k=>CAST[k].n).join('、')]].flatMap(([n,v])=>[el('dt',{textContent:n}),el('dd',{},v)]))]:[el('p',{className:'hint',textContent:'點一個職業，看它怎麼打、有哪些角色。'})]));
 const k=rolesNow().includes(shownRole)?shownRole:rolesNow()[0];shownRole='';showRole(k)}

$('allRoles').textContent=`看全部 ${KEYS.length} 個`;$('allRoles').onclick=()=>{pickJob('');$('castTitle').focus({preventScroll:true})};

/* ───────── 網址 ───────── guide.html#lulu 直接打開那個角色 */
const asked=()=>{const k=(location.hash||'').slice(1);return Object.hasOwn(CAST,k)?k:''};
function goTo(first){const k=asked();if(!k)return;if(!rolesNow().includes(k))pickJob('');showRole(k);const e=$('sheet'),y=e.getBoundingClientRect().top;
 if(first||y<0||y>innerHeight*.45)e.scrollIntoView({block:'start'});if(!first)e.focus({preventScroll:true})}
addEventListener('hashchange',()=>goTo());
let sized=0;addEventListener('resize',()=>{if(innerWidth===sized)return;sized=innerWidth;drawTitle();if(!pictures)return;stopLive();for(const[,q]of scenes)q.draw(q.t);films.forEach(poster)});

/* ───────── 開始 ───────── 文字先出來，圖片載入完再畫 */
let titled=0;function drawTitle(){const z=roomy()?5:3;if(z!==titled){titled=z;$('title').replaceChildren(...pixelWord('一起改造民宿',18,z,'#f0c96d'))}}
drawTitle();
$('roster').replaceChildren(...KEYS.map(k=>{const j=bookOf(k),p=el('span',{className:'walker'}),a=el('a',{href:'#'+k},p,el('b',{textContent:CAST[k].n}),...(j?[el('small',{textContent:j.n})]:[]));p.style.backgroundImage=`url(images/pixel/${k}.png)`;a.dataset.k=k;return a}));
if(BOOK.length){$('jobs').hidden=false;$('jobPick').replaceChildren(...BOOK.map(j=>{const b=el('button',{type:'button',onclick:()=>pickJob(j.id)},badge(j.id,3),j.n);b.dataset.j=j.id;return b}));pickJob('')}
showRole(asked()||KEYS[0]);if(asked())goTo(true);
Promise.all(KEYS.flatMap(k=>[[IMG,`images/pixel/${k}.png`],[FACE,`images/pixel/face/${k}.png`]].map(([o,u])=>new Promise(ok=>{const i=new Image;i.onload=i.onerror=ok;i.src=u;o[k]=i})))).then(()=>{pictures=true;sized=innerWidth;scene($('parade'),parade);drawRole();if(asked())goTo(true);if(!REDUCED)requestAnimationFrame(turn)});
