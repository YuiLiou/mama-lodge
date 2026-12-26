'use strict';
/* ───────── 跟物品聊天 ───────── k 是搭話的人，r 是當時的角色，f 是物品，v 是第幾段（0–9）。
   別人跟物品聊天時也會呼叫，所以大家看到的是同一段。台詞在 thing-lines.js
   段號：0–3 物品自己的段落、4 專屬家具遇到主人或特別合得來的人、5 剛被搬過、6 是誰買的、7 換過顏色、8 旁邊有人在睡覺。
   「有沒有這一段」只由搭話的人判斷；內容只用 W 裡大家都有的資料，兩邊才會一樣 */
const THING_ORDER=[4,0,5,1,6,2,7,3,8],thingTold={};
const THING_HMM=[['odd','p:你好？','i:……你剛剛是在跟我說話嗎？']]; /* 新商品還沒寫台詞時先用這段 */
const thingOwn=(o,k)=>Object.hasOwn(o,k)?o[k]:null;
const thingBase=f=>thingOwn(f.made?GOODS_TALK:THING_TALK,f.made?f.t:f.id)||THING_HMM;
const thingFan=(k,f,r=roleOf(k))=>f.made?(GOODS[f.t].own===r||f.t==='art'&&f.k===k)&&thingOwn(OWNER_TALK,f.t)||thingOwn(GOODS_FAN,r+' '+f.t):thingOwn(FAN_TALK,r+' '+f.id);
const thingData=f=>obj((f.made?W.made:W.items)[f.id]);
const justDyed=o=>o.px===0&&o.py===0; /* 換顏色時民宿組會把 px、py 都寫成 0（屋裡沒有這一格） */
/* 物品旁邊兩格半內，離得最近的離線的人 */
function napper(k,f){let who='',best=40;for(const j of crew()){const p=P[j];if(j===k||here(j))continue;const x=p.tx??p.x,y=p.ty??p.y,d=Math.hypot(x-clamp(x,f.x*T,(f.x+f.w)*T),y-clamp(y,f.y*T,(f.y+f.d)*T));if(d<best){best=d;who=j}}return who}
function thingHas(k,f,v){const o=thingData(f);
 return v<4?v<thingBase(f).length:v===4?!!thingFan(k,f):v===5?isWho(o.by)&&!justDyed(o)&&(o.x!==o.px||o.y!==o.py)&&srv()-o.at<6e5:v===6?!!(f.made&&isWho(f.k)):v===7?!!COLORS[o.c]&&(!f.made||justDyed(o)):v===8&&!!napper(k,f)}
const thingDice=s=>[...s].reduce((n,c)=>n*31+c.charCodeAt(0)>>>0,7);
/* 這一段的台詞：[[誰('i' 物品、'p' 搭話的人), 說什麼], …] */
function thingTalk(k,f,v,r=roleOf(k)){
 const o=thingData(f),base=thingBase(f),pick=a=>a[thingDice(f.id)%a.length],nap=v===8?napper(k,f):'',by=v===5?o.by:v===6?f.k:nap;
 const a=v<4?base[v%base.length]:v===4&&thingFan(k,f,r)||v===5&&pick(STATE_TALK[by===k?'mover':'moved'])||v===6&&f.made&&pick(STATE_TALK[by===k?'buyer':'bought'])||v===7&&COLORS[o.c]&&pick(STATE_TALK.color)||v===8&&pick(STATE_TALK.asleep)||base[0];
 const c=(COLORS[o.c]||['新顏色'])[0],fill={n:nick(by),p:f.p,c:c.endsWith('色')?c:c+'色',w:THING_DREAM[roleOf(nap)]||'好睏'},[mood,...l]=a;
 const talk=l.map(x=>{let s=x.slice(2).replace(/\{(\w)\}/g,(_,q)=>fill[q]);if(mood&&x[0]==='p')s=selfWord(r,s);return[x[0],s]});
 if(mood){const l=THING_REPLY[r][mood];talk.push(['p',l[thingDice(f.id+v)%l.length]])}
 return talk}
function chatter(k,f,v,r=roleOf(k)){const id='#'+f.id;if(!isAccount(k)||!P[k]||!standing(id))return;
 perform(k,id,thingTalk(k,f,v,r).map(([w,s])=>[w==='i'?id:k,s]))}
function talkTo(f){const id='#'+f.id;if(S.z||!standing(id)||skipLine(id))return;
 let i=THING_ORDER.indexOf(thingTold[f.id]);do i=(i+1)%THING_ORDER.length;while(!thingHas(me,f,THING_ORDER[i]));
 const v=thingTold[f.id]=THING_ORDER[i];talked=`${f.id}.${v}${Math.random().toString(36).slice(2,4).padEnd(2,'0')}${roleMark(me)}`;
 const x=clamp(S.x,f.x*T,(f.x+f.w)*T)-S.x,y=clamp(S.y,f.y*T,(f.y+f.d)*T)-S.y;if(x||y)S.dir=Math.abs(x)>Math.abs(y)?(x<0?1:2):(y<0?3:0);
 chatter(me,f,v);beat()}
ITEM.push({order:10,label:f=>talking('#'+f.id)?'下一句':'聊聊',run:talkTo});
