'use strict';
/* ───────── 對話 ─────────
   按「聊聊」會演一段固定對白。先演這一對專屬的，再聊就換對方的口頭禪。
   只要把「找誰、第幾段」跟著位置傳出去，旁邊的人就會看到同一段；離線的人用說夢話的 */
const BUB={},met={};let cues=[],talked='',linesAt=0;
/* 對話的雙方用代號表示：人是帳號（@ 開頭），物品是 # 加上物品代號。
   standing 回傳還擺在屋裡的物品；被退掉、收起來或正拿在自己手上就沒有 */
const standing=id=>{const f=id[0]==='#'&&F[id.slice(1)];return f&&FURN.includes(f)&&!(C&&C.f.id===f.id)?f:null};
function say(k,text,sec){let b=BUB[k];if(!b){b=BUB[k]={e:document.createElement('span')};if(k[0]==='#'){b.e.className='thing';b.e.dataset.n=F[k.slice(1)].n}$('says').append(b.e)}b.e.textContent=text;b.e.hidden=false;b.w=b.e.offsetWidth;b.h=b.e.offsetHeight;b.o='';b.until=clock+sec}
/* 會說話的人：畫面上的人，或櫃檯人員（house/counter.js，永遠醒著） */
const speaker=k=>P[k]||(k===STAFF?counterMan():null),awake=k=>k===STAFF||here(k);
const hush=k=>{if(BUB[k])BUB[k].until=0};
/* 結束 k 正在進行的對話，對方的泡泡也收掉 */
function stopTalk(k){cues=cues.filter(q=>q.k!==k&&q.o!==k);for(const j in BUB)if(j===k||BUB[j].o===k)hush(j)}
/* a 和 b 輪流說 l：[[誰, 說什麼], …] */
function perform(a,b,l){stopTalk(a);stopTalk(b);let t=clock;for(const[k,text]of l){const d=1.4+text.length*.11;cues.push({t,k,o:k===a?b:a,text,d});t+=d}}
const talking=k=>cues.find(q=>(q.k===k&&q.o===me)||(q.k===me&&q.o===k));
/* 聊到一半再按一次就跳到下一句；沒有在聊就回傳 false */
function skipLine(k){const n=talking(k);if(!n)return false;const d=n.t-clock;for(const q of cues)if(q.k===me||q.o===me)q.t-=d;return true}
/* a、b 是人，ra、rb 是他們當時的角色：台詞看角色，泡泡和留言跟著人。兩個人角色一樣時講 TWINS */
function skit(a,b,v,ra=roleOf(a),rb=roleOf(b)){if(!isAccount(a)||!isAccount(b))return;const l=[],i=whoNo(a),j=whoNo(b);
 if(v%3===0&&ra===rb)for(const x of TWINS[(i+j+(i>j?2:0)+v/3)%TWINS.length])l.push([x[0]==='a'?a:b,selfWord(ra,x.slice(2))]);
 else if(v%3===0){const flip=KEYS.indexOf(ra)>KEYS.indexOf(rb),d=DUET[flip?rb+' '+ra:ra+' '+rb]||[];for(const x of d)l.push([(x[0]==='a')!==flip?a:b,x.slice(2)])}
 else l.push([b,[CAST[rb].line,...SOLO[rb]][{1:0,2:1,4:2,5:0}[v]||0]],[a,ECHO[ra][v>>1&1]]);
 if(typeof W.msgs[b]==='string')l.push([b,'留言：'+W.msgs[b]]);
 perform(a,b,l)}
/* 傳出去的對話：「對象.第幾段加兩個亂碼」，後面再加兩個人的角色（KEYS 的第幾個），
   對方就算剛好在換角色，每支手機看到的還是同一段。沒寫就看現在的角色。整段最多 24 個字，規則也有限制 */
const roleMark=(...a)=>a.map(k=>KEYS.indexOf(roleOf(k)).toString(36)).join('');
const talkRole=(v,i,k)=>KEYS[parseInt(v[i],36)]||roleOf(k);
/* LuLu 和嘎哥不說「我」。大家共用的台詞要換掉 */
const selfWord=(role,s)=>{const w={lulu:'吾',gage:'本席'}[role];return w?s.replace(/我/g,w):s};
function greet(k){if(skipLine(k))return;
 const v=(met[k]??-1)+1;met[k]=v%6;talked=`${k}.${v%6}${Math.random().toString(36).slice(2,4).padEnd(2,'0')}${roleMark(me,k)}`;S.dir=Math.abs(P[k].x-S.x)>=Math.abs(P[k].y-S.y)?(P[k].x<S.x?1:2):(P[k].y<S.y?3:0);skit(me,k,v%6);beat()}
function lines(){const dt=clock-linesAt;linesAt=clock;
 if(open()){for(const q of cues)if(q.k===me||q.o===me)q.t+=dt;for(const k in BUB)if(k===me||BUB[k].o===me)BUB[k].until+=dt} /* 開著視窗看不到泡泡，自己的對話先暫停 */
 for(const q of cues)if((q.k[0]==='#'&&!standing(q.k))||(q.o[0]==='#'&&!standing(q.o)))q.gone=true;
 cues=cues.filter(q=>{if(q.gone)return false;if(q.t>clock)return true;hush(q.o);const f=standing(q.k),p=speaker(f?q.o:q.k);
  if(p){say(q.k,f||awake(q.k)?q.text:'（夢話）'+q.text,q.d+.3);BUB[q.k].o=q.o;if(f)BUB[q.k].under=p.y<(f.y+f.d)*T+2}return false})}
/* 泡泡的位置。物品的泡泡在物品上方；人站在物品後面、旁邊或上面時改放下方，才不會蓋住人。
   站在櫃檯人員前面聊天時，自己的也放下方，才看得出是誰在說話 */
/* 對話框避開名字：先往左右讓（箭頭還是指著說話的人），讓不開再往上移，最多 6 行；都不行就留在原位。
   tags 也可以放畫面上的按鈕（多一個 h 是高度）；must 是找不到就回傳 null
   x 是說話的人，y 是對話框下緣，left／right 是左邊可以放的範圍，up 是最多往上幾行 */
function bubbleSpot(x,y,w,h,tags,left,right,up=6,must=false){const l0=clamp(x-w/2,left,right),lo=Math.max(left,x-w+23),hi=Math.min(right,x-17);
 const hits=(l,b)=>tags.filter(a=>l<a.x+a.w/2+3&&l+w>a.x-a.w/2-3&&b-h<a.y+3&&b>a.y-(a.h||TAG_H));
 for(let n=0;n<=up;n++){const b=y-n*TAG_H;if(n&&b-h<66)break;const hit=hits(l0,b);if(!hit.length)return[l0,b];
  const side=tags.flatMap(a=>[a.x+a.w/2+4,a.x-a.w/2-w-4]).filter(l=>l>=lo&&l<=hi).sort((p,q)=>Math.abs(p-l0)-Math.abs(q-l0)).find(l=>!hits(l,b).length);if(side!==undefined)return[side,b]}
 return must?null:[l0,y]}
/* 畫面上固定的東西，泡泡要避開：經驗條、左上角那一欄、右上角。橫拿手機很矮，常常避不開，這時蓋到的先淡出，說完再回來：
   左上角由 tour.js 的 sideShy 收，其他的由 bubbleClear 收 */
const BUB_CLEAR=['xpBar','foodBar','farmBar','mini','homeBtn','musicBtn','chatBtn','landBtn','bagBtn','mallBtn'];let bubHud=[],bubHudAt=-9;
function bubbleHud(){if(clock<bubHudAt||clock-bubHudAt>.25){bubHudAt=clock;bubHud=[...BUB_CLEAR,...SIDE_OWN].map(id=>$(id)).filter(e=>e&&!e.hidden).map(e=>e.getBoundingClientRect()).filter(q=>q.width).map(q=>({x:(q.left+q.right)/2,y:q.bottom,w:q.width,h:q.height}))}return bubHud}
function bubbleClear(on){for(const id of BUB_CLEAR){const e=$(id),q=on.length&&!e.hidden&&e.getBoundingClientRect(),hit=!!q&&on.some(a=>a.l<q.right+3&&a.l+a.w>q.left-3&&a.t<q.bottom+3&&a.t+a.h>q.top-3);if(!!e.aside!==hit){e.aside=hit;e.classList.toggle('aside',hit)}}}
function bubbles(cx,cy){const on=[];for(const k in BUB){const b=BUB[k],f=standing(k),p=f||speaker(k);if(!p||b.until<clock||open()||rankBusy(k)){b.e.hidden=true;if(k[0]==='#'&&!f){b.e.remove();delete BUB[k]}continue}
 let x,y,off;const w=b.w||(b.w=b.e.offsetWidth),h=b.h||(b.h=b.e.offsetHeight);
 if(f){x=((f.x+f.w/2)*T-cx)*scale;const q=P[b.o],end=((f.y+f.d)*T-cy)*scale;y=b.under?Math.min(end+12,innerHeight-h-8):end-(f.h+(f.on?f.on.top:0))*scale-12;
  if(!b.under&&q&&Math.abs((q.x-cx)*scale-x)<w/2+40)y=Math.min(y,(q.y-cy-31)*scale-26);off=x<-w/2||x>innerWidth+w/2||end<60||y>innerHeight+60}
 else{b.under=k===me&&b.o===STAFF&&p.y>speaker(STAFF).y;x=(p.x-cx)*scale;y=b.under?(p.y-cy+7)*scale+10:(p.y-cy-(awake(k)?31:20))*scale-26;off=x<-30||y<0||x>innerWidth+30||y>innerHeight+60}
 b.e.hidden=off;if(off)continue;b.e.classList.toggle('under',!!b.under);
 const edge=b.under&&y+h>innerHeight-204?110:6,right=Math.max(6,innerWidth-w-edge); /* 太低時往左讓開右下角的按鈕 */
 const low=b.under?y+h:Math.max(66+h,y),up=b.under?0:6,[l,b2]=bubbleSpot(x,low,w,h,[...tagsAt,...bubbleHud()],6,right,up,true)||bubbleSpot(x,low,w,h,tagsAt,6,right,up);on.push({l,t:b2-h,w,h});
 b.e.style.setProperty('--tip',clamp(x-l-3,14,w-20)+'px');b.e.style.transform=`translate(${Math.round(l)}px,${Math.round(b2-h)}px)`}bubbleClear(on)}
