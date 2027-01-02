'use strict';
/* ───────── 門牌 ─────────
   寫在門那一格的資料：W.land['x_y'].s，最多 PLATE_LONG 個字，只有門可以有，沒寫就沒有這個欄位。
   字是別人寫的，畫面上一律用 textContent。顯示分兩層：畫布上門旁邊的小木牌（plateItems），
   和上面看得清楚的字（plateTags，排在大家的名字後面，會讓開名字；只顯示附近的幾塊）。
   寫字的視窗（nameAsk）收房子時取名字也用同一個，見 pack.js */
const PLATE_LONG=10,PLATE_FAR=11*T;
/* 去掉看不見的字、頭尾空白，太長就切掉（不會切到半個表情符號） */
const plateCut=(v,long=PLATE_LONG)=>{let s='';for(const c of String(v).replace(/\s+/g,' ').replace(/\p{C}/gu,'').trim()){if((s+c).length>long)break;s+=c}return s.trim()};
const plateText=o=>o&&LAND_OF[o.t]==='door'&&typeof o.s==='string'?plateCut(o.s):'';
/* 把 (c) 蓋到原本的 (o) 上面時，門牌要寫什麼：自己帶著的優先，再來是同一扇門原本的 */
const plateKeep=(c,o)=>{const s=LAND_OF[c.t]==='door'?plateText(c)||(o&&o.by===me?plateText(o):''):'';return s?{s}:{}};

/* ───────── 有一格可以打字的視窗 ─────────
   acts 是 [按鈕, 做什麼(打的字), 樣式]，按 Enter 等於第一顆。沒有 label 就只有按鈕 */
let nameActs=[],nameAt=0,nameLong=PLATE_LONG;
function nameAsk({title,text,label='',value='',hold='',long=PLATE_LONG,acts}){nameLong=long;nameActs=acts;nameAt=Date.now();$('nameTitle').textContent=title;$('nameText').textContent=text;$('nameLabel').hidden=!label;$('nameWhat').textContent=label;
 const i=$('nameWord');i.maxLength=long;i.value=value;i.placeholder=hold;const all=[...acts.map((a,n)=>itemBtn(a[0],()=>nameDone(n),a[2]||'alt')),itemBtn('先不要',()=>$('nameBox').close())];$('nameActs').replaceChildren(...all);
 show('nameBox');if(label){i.focus();i.select&&i.select()}else all.at(-1).focus()}
function nameDone(n){const a=nameActs[n];if(!a||!$('nameBox').open)return;const v=plateCut($('nameWord').value,nameLong);$('nameBox').close();a[1](v)}
/* 中文輸入法選字時的 Enter 不算（Safari 的 isComposing 是 false，但 keyCode 是 229）；按著不放打開視窗的也不算 */
$('nameWord').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing||e.keyCode===229||e.repeat)return;e.preventDefault();nameDone(0)});
/* 手指點門打開視窗，放開的那一下不能又點到視窗 */
$('nameBox').addEventListener('click',e=>{if(Date.now()-nameAt<350){e.stopImmediatePropagation();e.preventDefault()}},true);
MENUS.push('nameBox');

/* ───────── 寫門牌 ───────── 「蓋房子」裡選「門牌」，再點自己的門 */
function plateTap(x,y){const mineDoor=(a,b)=>landDoor(a,b)&&obj(W.land[landId(a,b)]).by===me,o=W.land[landId(x,y)];
 if(landDoor(x,y)&&o.by!==me)return landHint(`這是${landWho(o.by)}的門`);
 const d=[[0,0],[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1]].find(([a,b])=>mineDoor(x+a,y+b)); /* 門畫得比一格高，手指也比一格大，點在旁邊也算 */
 if(d)return plateAsk(landId(x+d[0],y+d[1]));
 const c=landPlan.want.get(landId(x,y));landHint(c&&LAND_OF[c.t]==='door'?'先按「蓋好」，再寫門牌':'要點自己蓋好的門')}
function plateAsk(id){const now=plateText(W.land[id]);
 nameAsk({title:'門牌',text:`寫在門旁邊，走過的人都看得到。最多 ${PLATE_LONG} 個字，免費。`,label:'要寫什麼',value:now||plateCut([...nick(me)].slice(0,PLATE_LONG-2).join('')+'的家'),
  acts:[[now?'換上':'掛上門牌',v=>plateSet(id,v),'go'],...(now?[['拿掉門牌',()=>plateSet(id,'')]]:[])]})}
/* 整格重寫，字是空的就拿掉。沒存成功就還原，這段時間又被改過的話以後來的為準 */
async function plateSet(id,text){const o=W.land[id];if(landRead(id)<0||o.by!==me||LAND_OF[o.t]!=='door')return toast('這扇門已經不在了');if(plateText(o)===text)return;
 const v={x:o.x,y:o.y,...landJoin(landParts(o)),by:me,at:srv(),...(text?{s:text}:{})};W.land[id]=v;landSync(id);
 if(await queue(()=>put('world/land/'+id,{...v,at:NOW})).then(()=>true,()=>false))return toast(text?`門牌掛好了：${text}`:'門牌拿掉了');
 if(W.land[id]===v){W.land[id]=o;landSync(id)}toast('門牌沒有存到，請再試一次')}

/* ───────── 顯示 ───────── */
let plateStale=true,plates=[]; /* 房子有變動時 landSync 會設成 true，下次要畫才重新整理 */
function plateList(){if(plateStale){plateStale=false;plates=[];for(const id in W.land){const s=landRead(id)>=0&&plateText(W.land[id]);if(s)plates.push({id,x:W.land[id].x,y:W.land[id].y,s})}}return plates}
/* 門旁邊的小木牌：有牆就掛在牆上，沒有就插一根柱子 */
function plateItems(g,r,cx,cy){const list=[];for(const{x,y}of plateList()){const X=x*T-cx,Y=y*T-cy;if(X<-40||Y<-20||X>VW+20||Y>VH+20)continue;
  const right=landHigh(landAt(x+1,y)),left=landHigh(landAt(x-1,y)),wall=landAcross(x,y,landAt)&&(right||left),a=wall&&!right?X-13:X+T+2;
  list.push({y:(y+.5)*T+.2,d(){if(!wall){r(a+4,Y+8,3,8,INK);r(a+5,Y+8,1,7,'#b98452')}r(a,Y+1,11,9,INK);r(a+1,Y+2,9,7,'#f3dfb0');r(a+1,Y+8,9,1,'#b98452');r(a+2,Y+4,7,1,'#6b452e');r(a+3,Y+6,5,1,'#6b452e')}})}
 return list}
/* 字：離畫面中間最近的幾塊，放在門的上面。被名字或別塊擋到就往上讓，讓不開就先不顯示 */
const plateEls={};
function plateTags(cx,cy){const most=innerWidth<700?4:7,seen=new Set(),done=[...tagsAt];
 for(const p of[...plateList(),...farmPlates()].map(p=>({...p,d:Math.hypot((p.x+.5)*T-cam.x,(p.y+.5)*T-cam.y)})).filter(p=>p.d<PLATE_FAR).sort((a,b)=>a.d-b.d).slice(0,most)){
  const x=((p.x+.5)*T-cx)*scale;let y=(p.y*T-10-cy)*scale;if(x<0||y<0||x>innerWidth||y>innerHeight)continue;
  let e=plateEls[p.id];if(!e){e=plateEls[p.id]=el('span',{className:'plate'});$('tags').append(e)}if(e.textContent!==p.s){e.textContent=p.s;e.w=0}e.hidden=false;seen.add(p.id);
  const w=e.w||=e.offsetWidth,hit=()=>done.some(b=>Math.abs(x-b.x)<(w+b.w)/2+3&&Math.abs(y-b.y)<TAG_H+1);let n=0;while(hit()&&n<4){y-=TAG_H/2;n++}
  if(hit()){e.hidden=true;continue}done.push({x,y,w});e.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`}
 for(const id in plateEls)if(!seen.has(id)){plateEls[id].remove();delete plateEls[id]}}
/* 選了「門牌」時，把自己的門框起來 */
function plateOver(r,cx,cy){const[x0,y0,x1,y1]=landSeen(cx,cy);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(landDoor(x,y)&&obj(W.land[landId(x,y)]).by===me){const X=x*T-cx-1,Y=y*T-cy-9,c='#8fd0ff';r(X,Y,T+2,2,c);r(X,Y+T+8,T+2,2,c);r(X,Y,2,T+10,c);r(X+T,Y,2,T+10,c)}}
