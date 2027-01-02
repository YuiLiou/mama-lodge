'use strict';
/* ───────── 升級 ─────────
   每個帳號的每個角色分開練，存在 world/levels/帳號_角色（例如 @阿明_lulu）。帳號裡不能有底線，所以不會認錯。
   改版前的等級（mama、mama_lulu）留在雲端，但不會用到。
   函式的 k 是人，r 是角色，不填就是那個人現在的角色。
   內容是 {x:經驗, a:智力加點, b:力量加點, c:體力加點, d:靈巧加點, e、f、g:三招各強化幾級}，d 是 0 就不寫，e、f、g 都是 0 就都不寫
   加 n 點要有 10*n*(n+1) 的經驗，規則也照這個算，兩邊要一起改。
   most 最多加幾點（49 點就是 50 級），each 每項最多加幾點（規則也要一起改；現在等於 most，可以全部加在同一項）。
   gift 每升 1 級自動加幾點 [智力, 力量, 體力, 靈巧]，效果和自己加的一樣。從等級算出來，不用存，也不能重新分配
   hit、tough：智力和力量、體力每加 1 點，實際只算多少點。數字調大會讓錢變好賺，改了要跑 npm run balance -- 49
   dodge 是迴避率（%）：own 原本的靈巧每 1 點、more 升級每加 1 點、most 上限 */
const GROW={most:49,each:49,gift:[0,0,1,1],hit:.3,tough:.5,dodge:{own:1.5,more:1,most:40}};
const xpFor=n=>10*n*(n+1);
/* 自己的進度：雲端那份隨時會被收到的消息蓋過去，所以還沒存好的部分另外記。
   more 還沒送出的經驗，fly 正在送的那一筆，pick 還沒存好的加點，at 幾時送，fails 連續失敗幾次。
   每個角色各有一份，換了角色之後，舊角色那份還是會繼續存到存好為止 */
const levelKey=(k,r)=>k+'_'+r;
const growing={},mine=(r=roleOf(me))=>growing[levelKey(me,r)]??={k:me,r,more:0,fly:null,pick:null,at:0,fails:0};
const cloudXp=id=>Math.max(0,obj(W.levels[id]).x|0);
const xpOf=(k,r=roleOf(k))=>{const x=cloudXp(levelKey(k,r));if(k!==me)return x;const m=mine(r);return Math.max(x,m.fly?m.fly.x:0)+m.more};
/* 自己加了幾點（0 智力 1 力量 2 體力 3 靈巧，4、5、6 是三招的強化）。grown 再算上升級自動加的 */
const gained=(k,i,r=roleOf(k))=>clamp((k===me&&mine(r).pick?mine(r).pick[i]:obj(W.levels[levelKey(k,r)])['abcdefg'[i]])|0,0,i<4?GROW.each:trainMost(r,i-4));
const grown=(k,i,r=roleOf(k))=>gained(k,i,r)+GROW.gift[i]*(levelOf(k,r)-1);
/* shown 是給人看的能力，stat 是算傷害和血量用的。賺錢的加成只用原本的 ABILITY，升級不會讓錢變好賺 */
const shown=(k,i,r=roleOf(k))=>ABILITY[r][i]+grown(k,i,r);
const stat=(k,i)=>ABILITY[roleOf(k)][i]+grown(k,i)*(i<2?GROW.hit:GROW.tough);
/* 迴避率（%）。靈巧只影響這個，不走 stat */
function dodgeRate(k){return Math.min(GROW.dodge.most,ABILITY[roleOf(k)][3]*GROW.dodge.own+grown(k,3)*GROW.dodge.more)}
const levelOf=(k,r=roleOf(k))=>{const x=xpOf(k,r);let n=0;while(n<GROW.most&&x>=xpFor(n+1))n++;return n+1};
/* 用掉幾點、還有幾點沒加 */
const used=k=>gained(k,0)+gained(k,1)+gained(k,2)+gained(k,3),spare=k=>Math.max(0,levelOf(k)-1-used(k));
/* 技能點：第 slot 招強化幾級、總共用掉幾點、還有幾點 */
const trained=(k,slot,r=roleOf(k))=>gained(k,4+slot,r),trainUsed=(k,r=roleOf(k))=>trained(k,0,r)+trained(k,1,r)+trained(k,2,r),trainSpare=k=>Math.max(0,levelOf(k)-1-trainUsed(k));
/* 強化之後的冷卻秒數 */
const skillCool=(k,slot,r=roleOf(k))=>SKILL[r][slot][1]*(1-trainUp(r,slot,'cool',trained(k,slot,r)));
/* 存到雲端的那一筆 */
const levelNote=(k,r)=>{const d=gained(k,3,r);return{x:xpOf(k,r),a:gained(k,0,r),b:gained(k,1,r),c:gained(k,2,r),...(d?{d}:{}),...(trainUsed(k,r)?{e:trained(k,0,r),f:trained(k,1,r),g:trained(k,2,r)}:{})}};

/* 戰鬥等級要有農夫資格才能再往上（專案主人：「戰鬥升級到15級 如果還是見習農夫 就不能繼續往上升」，後來又加「應該要卡25等 35等 45等 分別要有農夫資格限制」），每個角色都一樣。
   FARM_GATES 是 [停在幾級, 要農夫第幾級才能再升]，級數對照 farm/farmer.js 的 RANKS。
   經驗停在差 1 點就升級的地方。已經超過的人不降級，只是停在現在這一級。還沒登記的人算第 0 級 */
const FARM_GATES=[[15,2],[25,3],[35,4],[45,5]];
const farmNeed=()=>(FARM_GATES.filter(([lv])=>levelOf(me)>=lv).at(-1)||FARM_GATES[0])[1],farmNeedName=()=>RANKS[farmNeed()-1][0]; /* 現在這一級要再往上，得是農夫第幾級 */
const farmHeld=()=>levelOf(me)>=FARM_GATES[0][0]&&levelOf(me)<=GROW.most&&farmerLv(me)<farmNeed();
const xpMost=()=>{if(farmHeld())return xpFor(levelOf(me))-1;const q=FARM_GATES.find(([lv,n])=>lv>levelOf(me)&&farmerLv(me)<n);return q?xpFor(q[0])-1:xpFor(GROW.most)};
const farmStuck=()=>farmHeld()&&xpOf(me)>=xpMost();
const farmHow=()=>{const n=farmNeed(),left=RANKS[n-1][1]-farmOf(me).x;return!farmerLv(me)?`先到農會登記成農夫，再存到 ${RANKS[n-1][1]} 點`:left>0?`農會點數再 ${left} 點升上${farmNeedName()}`:'農會點數已經夠了，回農村就會升級'};
let stuckAt=-999;
/* 打倒史萊姆得到經驗，數字飄在金錢數字的下面。note 是加在前面的字（旁邊的人分到的）。滿級就不再累積，少傳一點資料 */
function gainXp(w,note=''){const m=mine(),was=levelOf(me),life=full(),n=Math.min(w.sort.xp,xpMost()-xpOf(me));
 if(farmStuck()){fx.push({text:`先升上${farmNeedName()}`,color:'#ffe28a',x:w.x,y:w.y+3,vy:-16,life:1.1});if(clock-stuckAt>120){stuckAt=clock;toast(`升上${farmNeedName()}，戰鬥才能再升級。${farmHow()}`)}}
 if(n<=0)return;
 if(!unsaved())m.at=Math.max(m.at,clock+4);m.more+=n;fx.push({text:`${note}EXP +${n}`,color:'#9fd8ff',x:w.x,y:w.y+3,vy:note?-3:-16,life:1.1});if(levelOf(me)>was){if(!S.z)hp+=full()-life;levelUp()}}
function levelUp(){const n=levelOf(me);const i=UNLOCK.indexOf(n);toast(`升到 ${n} 級！體力、靈巧、技能點 +1`+(i>0?`，學會第 ${i+1} 招「${SKILL[roleOf(me)][i][0]}」`:'')+(farmHeld()?`。要再往上，得先升上${farmNeedName()}`:''));fx.push({text:`升級！Lv.${n}`,color:'#fff1b0',x:S.x,y:S.y-46,vy:-9,life:2.2});
 if(!REDUCED){for(let i=0;i<24;i++){const a=i/24*Math.PI*2;fx.push({c:i%2?'#f0c96d':'#fff6d0',x:S.x+Math.cos(a)*8,y:S.y-10+Math.sin(a)*6,vx:Math.cos(a)*75,vy:Math.sin(a)*58,life:.7})}
  for(let i=0;i<18;i++)fx.push({c:['#f0c96d','#fff6d0','#9fd8ff'][i%3],x:S.x-15+i*11%30,y:S.y+4-i%8,vx:0,vy:-24-i*17%42,life:.8+i*7%9/10})}
 if($('team').open)teamList()}

/* 加點和重新分配。體力變了，目前的血量跟著加減同樣的差額；
   收回時最少留 1 滴，沒扣到的記在 bloodOwed，加回來時先扣掉，才不能拿重新分配來補血 */
let bloodOwed=0;
function setPoints(pick){const was=full(),m=mine();m.pick=pick;if(!m.fails)m.at=clock+1.5;const d=full()-was;if(S.z)return;
 if(d>0){const q=Math.min(bloodOwed,d);bloodOwed-=q;hp+=d-q}else if(hp+d<1){bloodOwed+=1-hp-d;hp=1}else hp+=d}
const pickNow=f=>[0,1,2,3,4,5,6].map(j=>f(j,gained(me,j)));
function addPoint(i){if(spare(me)<1||gained(me,i)>=GROW.each)return false;setPoints(pickNow((j,n)=>j===i?n+1:n));return true}
function takeBack(){if(!used(me))return false;setPoints(pickNow((j,n)=>j<4?0:n));return true}
/* 強化第 slot 招（要先學會）和收回技能點 */
function trainSkill(slot){if(trainSpare(me)<1||levelOf(me)<UNLOCK[slot]||trained(me,slot)>=trainMost(roleOf(me),slot))return false;setPoints(pickNow((j,n)=>j===4+slot?n+1:n));return true}
function trainBack(){if(!trainUsed(me))return false;setPoints(pickNow((j,n)=>j<4?n:0));return true}

/* 存到雲端：幾秒合併成一筆，失敗就越等越久再試。經驗只會加在雲端的數字上面，不會蓋掉比較大的 */
const unsaved=(r=roleOf(me))=>{const m=mine(r);return m.more>0||!!m.pick&&!(m.fly&&m.fly.pick===m.pick)};
function saveLevels(now,r=roleOf(me)){const m=mine(r),k=me,id=levelKey(k,r),old=m.fly;if(old&&(!now||old.now&&!unsaved(r))||!old&&!unsaved(r))return;
 const v=levelNote(k,r),f=m.fly={x:v.x,n:m.more+(old?old.n:0),pick:m.pick,now};m.more=0;
 return put('world/levels/'+id,v,now?{keepalive:true}:{}).then(()=>{if(cloudXp(id)<=v.x)W.levels[id]=v;if(m.fly!==f)return;m.fly=null;m.fails=0;if(m.pick===f.pick)m.pick=null},
  ()=>{if(m.fly!==f)return;m.fly=null;if(cloudXp(id)<f.x)m.more+=f.n;m.at=clock+Math.min(60,4*2**m.fails++)})}
/* 我練過的每個角色都存。沒有寫 now 就只存時間到的 */
function saveAllLevels(now){for(const id in growing){const{k,r,at}=growing[id];if(k===me&&(now||clock>=at&&unsaved(r)))saveLevels(now,r)}}
/* 這一級練到哪裡：n 等級、top 滿級了沒、got 這一級拿了多少、need 這一級總共要多少、v 百分比 */
function xpStep(){const n=levelOf(me),x=xpOf(me),top=n>GROW.most,a=xpFor(n-1),need=xpFor(n)-a;return{n,top,got:x-a,need,v:top?100:(x-a)/need*100}}
/* 畫面上方的經驗條，有變才更新 */
let xpSeen='';
function xpBar(){const{n,top,got,need,v}=xpStep(),e=$('xpBar'),text=top?`Lv.${n}　已經滿級`:farmStuck()?`Lv.${n}　先升${farmNeedName()}`:`Lv.${n}　經驗 ${got}／${need}`;if(text===xpSeen)return;xpSeen=text;e.firstElementChild.style.width=v+'%';e.lastElementChild.textContent=text;e.setAttribute('aria-label',text)}
/* 每一格都會跑：時間到了就存、更新經驗條。有點數沒加的提醒在 point-hint.js */
function levelTick(){xpBar();if(bloodOwed&&hp>=full())bloodOwed=0;saveAllLevels()}
