'use strict';
/* ───────── 農夫登記 ───────── 交完第一批米，農會的人幫忙登記，發農夫證。之後照累積點數 x 升級，只升不降（專案主人要的養成感）。
   等級只有稱號和好看的東西，不讓作物長更快、點數拿更多。存在 farms 的 b（規則收英文字和 0–99，不用重貼規則），鍵上線後不能改：
     farmlv 農會確認過的等級（1–5，0 是還沒登記），升級時才寫一次，旁邊的人也靠它看到特效
     regdlo、regdhi 登記那天是 2027-01-01 之後第幾天；sowlo、sowhi 播種幾次；aidlo、aidhi 幫鄰居澆水幾次。都拆成「個位十位」和「百位以上」
   登記之前的播種和澆水沒有紀錄，從這個功能上線那天才開始數 */
const RANKS=[['見習農夫',0],['正式農夫',20],['熟練農夫',60],['種田達人',150],['農會老師傅',300]];
/* 升級後，下次找農會的人時說的話 */
const RANK_CHEER=['','你現在是正式農夫了！戰鬥等級也可以升過 15 級了。我幫你把稱號寫在木牌上，路過的人都看得到。','熟練農夫！你下田的樣子，跟剛來的時候完全不一樣。戰鬥也可以升過 25 級了。示範田常有麻雀來偷吃，以後也請你幫忙趕。','種田達人耶！好幾個人跑來問我，那塊漂亮的田是誰種的。戰鬥可以升過 35 級了。這是紅茶的苗，我只給達人種。收了茶葉，可以用廚房做紅茶凍。','我在農會這麼久，沒見過幾個老師傅。戰鬥可以一路升到 50 級了。這張茶桌送你，擺在田邊，累了就坐下來喝杯茶。'];
/* 每一級多了什麼：農夫證會寫下一級的；已經在那一級的人，下次找農會時說一次 */
const RANK_GIFT=['','戰鬥可以升過 15 級，木牌寫上稱號','戰鬥可以升過 25 級，有新的小工作：趕麻雀','戰鬥可以升過 35 級，可以種紅茶，做紅茶凍','戰鬥可以升到 50 級，農會送你老師傅的茶桌'];
const REG_DAY0=Date.UTC(2027,0,1)/864e5;
const tallyOf=(k,c)=>{const b=obj(obj(W.farms[k]).b),n=s=>Object.hasOwn(b,c+s)?int(b[c+s],99):0;return n('hi')*100+n('lo')};
const tallyPut=(c,n)=>({[mine4('b',c+'lo')]:n%100,[mine4('b',c+'hi')]:Math.min(99,Math.floor(n/100))});
/* 多記一次，和播種、澆水同一次寫入 */
const tallyMore=c=>tallyPut(c,Math.min(9999,tallyOf(me,c)+1));
/* 照點數該是第幾級（1–5）、農會確認過的等級、稱號。還沒登記就是 0 和空字串 */
const rankFor=x=>RANKS.filter(([,n])=>x>=n).length;
const farmerLv=k=>{const b=obj(obj(W.farms[k]).b);return Object.hasOwn(b,'farmlv')?int(b.farmlv,RANKS.length):0};
const farmerTitle=k=>{const n=farmerLv(k);return n?RANKS[n-1][0]:''};
/* 木牌上的稱號，正式農夫以上才寫 */
const farmerSignText=k=>farmerLv(k)>1?`・${farmerTitle(k)}`:'';
const rankNext=x=>{const r=RANKS[rankFor(x)];return r?`再 ${r[1]-x} 點升上${r[0]}`:'已經是最高的一級了'};

/* ── 登記 ── */
let signAsked=false; /* 這次進遊戲說過「先做別的事」 */
const signAsk=()=>coopTell('你的米種得不錯，要不要登記成農夫？幫農會做事存點數，就能一級一級升上去。要登記嗎？',[['登記成農夫',farmerSign],['做別的事',()=>{signAsked=true;coopPage()}]]);
async function farmerSign(){const f=farmOf(me);if(farmerLv(me)||f.q<CHORE_FROM)return false;const n=rankFor(f.x);
 if(!await farmSave({[mine4('b','farmlv')]:n,...tallyPut('regd',clamp(farmDay()-REG_DAY0,0,9999))}))return false;farmJot({rankSaid:n});rankSeen[me]=n;
 rankShine(me,'登記成功！',n,()=>coopTell(`登記好了，這是你的農夫證。${nick(me)}，從今天起你就是${RANKS[n-1][0]}！`+(n>1?'之前存的點數都算進去了。':'')+`訂單、小工作、幫鄰居澆水和湖邊跑腿都有點數，${rankNext(f.x)}。`));return true}
/* 農會的人先說的：還沒登記就問，剛升級就恭喜。有話要說就回傳 true */
function farmerGreet(){const n=farmerLv(me),said=farmNote().rankSaid;if(farmOf(me).q<CHORE_FROM)return false;if(!n){if(signAsked)return false;signAsk();return true}
 if(!(said<n)){if(n<3||farmNote().rankNews>=n)return false;farmJot({rankNews:n});npcSay([[CLERK,'農會的人',`${RANKS[n-1][0]}，農會現在多了新東西。${RANK_GIFT.slice(2,n).join('。')}。`]],()=>coopPage());return true}
 farmJot({rankSaid:n,rankNews:n});npcSay([[CLERK,'農會的人',RANK_CHEER[n-1]]],()=>coopPage());return true}

/* ── 升級 ── 每秒看一次（field.js 的 farmTick）。自己的先寫進雲端，成功才放特效；別人的看到等級變高就放 */
const rankSeen={};let rankWait=0;
function rankLook(){for(const k of crew()){const n=farmerLv(k),was=rankSeen[k];rankSeen[k]=n;if(k!==me&&was>0&&n>was&&here(k))rankShine(k,'LEVEL UP!',n)}}
async function rankCheck(){const was=farmerLv(me),n=rankFor(farmOf(me).x);if(!was||n<=was||clock<rankWait||$('toast').className==='on')return false;rankWait=clock+15;
 if(!await farmSave({[mine4('b','farmlv')]:n},false))return false;rankWait=0;rankSeen[me]=n;rankShine(me,'LEVEL UP!',n,()=>toast(`升上${RANKS[n-1][0]}了！農會的人想恭喜你`));return true}

/* 老師傅的茶桌：升上去就送，有空位直接擺。已經是老師傅的人，更新後也會拿到 */
function rankGift(){const c='decotea';if(farmerLv(me)<DECOS[c].lv||decoOf(me,c)||rankBusy(me)||clock<rankWait||$('toast').className==='on')return false;rankWait=clock+15;const i=decoRow(me).indexOf('');
 farmSave({[mine4('b',c)]:i+2||1},false).then(ok=>{if(ok)toast(`農會送你${DECOS[c].n}，${i<0?'先幫你收著，到農會選「換裝飾」擺出來':`擺在田的左邊${DECO_AT[i][0]}`}`)});return true}

/* ── 特效 ── 一道白光從腳下衝上去、變寬、慢慢散開，加上大字和往上飄的光點。不閃爍；減少動態效果時只有淡淡的光和字 */
const SHINE_LONG=3;let rankShines=[];
/* 正在放的時候泡泡先讓開，才不會蓋住字（social/skit.js 的 bubbles） */
const rankBusy=k=>rankShines.some(q=>q.k===k);
function rankShine(k,text,n,done){rankShines=rankShines.filter(q=>q.k!==k);rankShines.push({k,text,title:RANKS[n-1][0],at:clock,done})}
function rankShineTick(){for(const q of[...rankShines])if(clock-q.at>=SHINE_LONG||!P[q.k]){rankShines=rankShines.filter(o=>o!==q);if(q.done)q.done()}}
function rankOver(g,cx,cy){for(const q of rankShines){const p=P[q.k];if(!p)continue;const t=clock-q.at,x=Math.round(p.x-cx),y=Math.round(p.y-cy);if(x<-90||x>VW+90||y<-20||y>VH+150)continue;
  const up=REDUCED?1:Math.min(1,t/.22),wide=REDUCED?22:5+26*skyEase(clamp((t-.2)/.35,0,1)),gone=clamp((SHINE_LONG-t)/1.4,0,1),a=REDUCED?.3*gone:(t<.6?.95:.95-.6*Math.min(1,(t-.6)/.5))*gone,top=y+3-170*up;
  g.save();g.globalCompositeOperation='lighter';
  const beam=(w,s)=>{g.fillStyle='#fffdf0';for(let i=1;i<7;i++){const e=Math.max(1,Math.round(w*i/6));g.globalAlpha=s/6;g.fillRect(x-e,top,e*2,y+3-top)}};beam(wide,a*.75);beam(wide*.4,a*.6);
  g.globalAlpha=a;for(let i=0;i<2;i++){const e=REDUCED?1:clamp((t-.15-i*.18)/.8,0,1);if(!e||!REDUCED&&e>=1)continue;g.strokeStyle=`rgba(255,247,210,${REDUCED?.6:1-e})`;g.lineWidth=2;g.beginPath();g.ellipse(x,y+1,8+e*30,3+e*10,0,0,7);g.stroke()}
  g.restore();g.save();
  if(!REDUCED)for(let i=0;i<16;i++){const s=t-.25-i*.07;if(s<0||s>1.3)continue;g.globalAlpha=(1-s/1.3)*gone;g.fillStyle=i%3?'#fff8dc':'#f0cf62';const X=x+Math.round(Math.sin(i*2.4)*24),Y=Math.round(y-s*58-i%5*4);g.fillRect(X,Y-1,1,3);g.fillRect(X-1,Y,3,1)}
  const s=REDUCED?1:t<.25?0:t<.45?(t-.25)/.2*1.25:t<.6?1.25-(t-.45)/.15*.25:1;if(s>0){g.globalAlpha=Math.min(1,gone*1.6);/* 頭上放不下（橫拿手機）就放在腳下 */g.translate(x,y-100<BAR/scale?y+30:y-76-(REDUCED?0:Math.min(6,t*2)));g.scale(s,s);g.textAlign='center';g.lineJoin='round';
   const word=(m,size,Y,c)=>{g.font=`900 ${size}px system-ui,sans-serif`;g.lineWidth=5;g.strokeStyle=INK;g.strokeText(m,0,Y);g.fillStyle=c;g.fillText(m,0,Y)};word(q.text,21,0,'#ffe27a');word(q.title,12,16,'#fff')}
  g.restore()}}

/* ── 畫面上方的農夫經驗 ── 和戰鬥經驗（fight/levels.js 的 xpBar）一起出現，登記後才有（專案主人要求的）。數字和農夫證一樣是累積點數 */
const rankStep=x=>{const n=rankFor(x),from=RANKS[n-1][1],to=RANKS[n]?RANKS[n][1]:0;return{to,v:to?(x-from)/(to-from)*100:100}};
let farmerBarSeen='';
function farmerBar(){const e=$('farmBar'),n=farmerLv(me),off=!n||$('xpBar').hidden;if(e.hidden!==off)e.hidden=off;if(off)return;const{x}=farmOf(me),{to,v}=rankStep(x),text=`${farmerTitle(me)}　${to?`${x}／${to}`:`${x} 點`}`;if(text===farmerBarSeen)return;
 farmerBarSeen=text;e.firstElementChild.style.width=v+'%';e.lastElementChild.textContent=text;e.setAttribute('aria-label',`農夫經驗：${text}`)}

/* ── 農夫證 ── 自己的 */
function farmerPage(){const f=farmOf(me),n=farmerLv(me);if(!n)return;farmRedo=farmerPage;const d=new Date((tallyOf(me,'regd')+REG_DAY0)*864e5),line=(a,b)=>el('p',{},el('small',{textContent:a}),el('b',{textContent:b})),bar=el('i');bar.style.width=`${rankStep(f.x).v}%`;
 coopCard=el('div',{className:'farmCard'},el('div',{className:'farmerId'},rolePic(roleOf(me)),el('div',{},el('b',{textContent:nick(me)}),el('span',{textContent:`${farmerTitle(me)}（${n}／${RANKS.length}）`}),el('div',{className:'farmerBar'},bar),el('small',{textContent:`累積 ${f.x} 點，${rankNext(f.x)}`}),RANKS[n]?el('small',{textContent:`下一級：${RANK_GIFT[n]}`}):'')),
  el('div',{className:'farmerFacts'},line('登記',`${d.getUTCFullYear()}/${d.getUTCMonth()+1}/${d.getUTCDate()}`),line('播種',`${tallyOf(me,'sow')} 次`),line('幫鄰居澆水',`${tallyOf(me,'aid')} 次`)),farmStock());
 itemPage({n:'農夫證',c:null},`魚池鄉農會登記。還有 ${decoSpare()} 點可以換裝飾，換了也不會降級。`,[coopCard],[]);itemNow=null}
