'use strict';
/* ───────── 音樂 ─────────
   每 0.4 秒看一次現在該放哪首，把接下來一小段的音交給瀏覽器排好，其他時間都不做事。
   關掉、切到別的 App、還沒進遊戲時整個暫停，連計時都停。這裡不會寫任何東西到雲端 */
const MUSIC=(()=>{
 const BEAT=400,AHEAD=1.3,FADE=.38,GONE=2; /* 每幾毫秒排一次、一次排幾秒、淡入淡出快慢（約 1.5 秒）、幾秒後真的停 */
 const saved=store.get(),b=$('musicBtn'),now=()=>ctx.currentTime;
 let on=saved.music!==false,vol=Number.isFinite(saved.musicVol)?clamp(saved.musicVol,0,1):.4;
 let ctx=null,mix,tone,level,timer=0,rest=0,scene='',low=null,seen=-1,still=0;const decks={};
 const Audio=()=>window.AudioContext||window.webkitAudioContext;
 const want=()=>on&&playing&&!document.hidden;
 const dark=()=>skyNow().dark>.5&&!skyFete(); /* 遊戲裡的晚上。跨年那四小時一直是晚上，照樣放平常的歌才熱鬧 */
 const spot=()=>outdoors()?'yard':afloat()?'lake':partyHere()?'party':'room'; /* 客廳有派對時放戶外那首，比較熱鬧（social/party.js） */
 /* 湖上放安靜的那首。屋裡放哪首在進屋時決定（calm），待在屋裡天黑或天亮了，等整首放完才換，不會唱到一半突然換歌 */
 let place='',maybe='',calm=false;const pick=()=>place==='yard'||place==='party'?'yard':place==='lake'||calm?'night':'home';
 const glide=(p,v,s)=>{const x=p.value;p.cancelScheduledValues(now());p.setValueAtTime(x,now());p.setTargetAtTime(v,now(),s)};
 const quiet=f=>{try{const p=f();if(p&&p.catch)p.catch(()=>{})}catch{}};

 /* ── 曲子 ── 每首記得自己放到哪裡，離開再回來就從下一小節接著放 */
 function enter(id){const d=decks[id]??={score:songScore(id),i:0,t0:0,live:false,end:0,rig:null};
  if(!d.live){d.rig??=chipSynth.rig(ctx,d.score);const{ev,len,step}=d.score;let s=Math.ceil(ev[d.i].s/16)*16;if(s>=len)s=0;
   d.i=ev.findIndex(e=>e.s>=s);d.t0=now()+.08-s*step;d.live=true;d.rig.out.gain.value=0;d.rig.out.connect(mix)}
  d.end=Infinity;glide(d.rig.out.gain,1,FADE)}
 function exit(id){const d=decks[id];if(d&&d.live&&d.end===Infinity){d.end=now()+GONE;glide(d.rig.out.gain,0,FADE)}}
 function fillDeck(d){if(now()>=d.end){d.live=false;d.rig.out.disconnect();return}
  const{ev,len,step}=d.score,to=Math.min(now()+AHEAD,d.end),lag=now()-(d.t0+ev[d.i].at*step);
  if(lag>.02)d.t0+=lag+.05; /* 手機卡住來不及排，整首往後延，不跳過任何音 */
  for(let e;d.t0+(e=ev[d.i]).at*step<to;){chipSynth.play(d.rig,e,Math.max(now(),d.t0+e.at*step));if(++d.i===ev.length){d.i=0;d.t0+=len*step;if(d===decks[scene])calm=dark()}}}

 /* ── 開始和暫停 ── */
 function build(){const A=Audio();if(!A)return false;
  try{window.navigator.audioSession.type='ambient'}catch{} /* iPhone：不打斷自己在聽的音樂，也跟著靜音鍵 */
  try{ctx=new A({latencyHint:'playback'})}catch{try{ctx=new A()}catch{return false}}
  mix=ctx.createGain();tone=ctx.createBiquadFilter();level=ctx.createGain();tone.type='lowpass';tone.frequency.value=16000;tone.Q.value=.3;level.gain.value=0;mix.connect(tone);tone.connect(level);level.connect(ctx.destination);
  for(const k in decks){decks[k].rig=null;decks[k].live=false}scene=place=maybe='';low=null;seen=-1;still=0;ctx.onstatechange=sync;return true}
 function loudness(){low=!!S.z;glide(tone.frequency,low?420:16000,low?.15:.5);glide(level.gain,vol*(low?.5:1),low?.15:.35)}
 function tick(){if(!ctx||!want()||ctx.state!=='running')return;
  /* iPhone 切回來有時會說「正在播」但時間不動：記下來，下次碰畫面就整個重開 */
  still=now()===seen?still+1:0;seen=now();if(still)return;
  /* 站在門檻上來回踩時先不換，連續兩次都在同一邊才換 */
  const p=spot();if(p!==place&&(!place||p===maybe)){place=p;calm=dark()}maybe=p;
  const s=pick();if(s!==scene){exit(scene);enter(s);scene=s}
  if(low!==!!S.z)loudness();
  for(const k in decks)if(decks[k].live)fillDeck(decks[k])}
 function sync(){paintBtn();if(!ctx)return;
  if(want()){clearTimeout(rest);rest=0;if(ctx.state!=='running'){quiet(()=>ctx.resume());return}if(!timer){timer=setInterval(tick,BEAT);loudness();tick()}}
  else{const go=timer;clearInterval(timer);timer=0;if(ctx.state!=='running')return;
   /* 看不到畫面就馬上停，自己關掉的先很快淡出，才不會有「啪」一聲 */
   if(document.hidden||!go&&!rest){clearTimeout(rest);rest=0;quiet(()=>ctx.suspend())}else if(go){glide(level.gain,0,.07);rest=setTimeout(()=>{rest=0;if(!want())quiet(()=>ctx.suspend())},450)}}}
 /* 瀏覽器規定要碰過畫面才能出聲；被來電打斷後也靠這裡接回來 */
 function poke(){if(!on||document.hidden||ctx&&(!playing||ctx.state==='running'&&still<3))return;
  if(ctx&&(still>=3||ctx.state==='closed')){const old=ctx;clearInterval(timer);timer=0;old.onstatechange=null;ctx=null;quiet(()=>old.close())}
  if(!ctx&&!build())return;quiet(()=>ctx.resume());sync()}
 for(const t of['pointerup','touchend','click','keydown'])addEventListener(t,poke,{capture:true,passive:true});
 document.addEventListener('visibilitychange',sync);addEventListener('pageshow',sync);

 /* ── 按鈕 ── 顯示的時機和頻道按鈕一樣：玩的時候才有，搬家具和開視窗時收起來 */
 const pen=b.querySelector('canvas').getContext('2d');let drawn=null;
 function paintBtn(){b.hidden=!playing||!!C||open()||!Audio();if(drawn===on)return;drawn=on;b.setAttribute('aria-pressed',String(on));
  pen.clearRect(0,0,16,16);const r=rect(pen),c=on?'#f0c96d':'#7d8aa0';
  r(5,2,9,3,c);r(5,5,2,7,c);r(12,5,2,5,c);r(2,10,5,4,c);r(9,8,5,4,c);if(on){r(6,2,7,1,'#fff1b0');r(3,10,2,1,'#fff1b0');r(10,8,2,1,'#fff1b0')}
  else for(let i=1;i<15;i++){r(i-1,i,4,1,'#0f1a2b');r(i,i,2,1,'#ff7d78')}}
 if(window.MutationObserver)new MutationObserver(sync).observe($('chatBtn'),{attributes:true,attributeFilter:['hidden']});
 function toggle(){on=!on;store.set({music:on});paintBtn();if(on){poke();if(ctx&&timer===0)sync()}else sync();toast(on?'音樂開了':'音樂關了')}
 function volume(v){vol=clamp(+v||0,0,1);store.set({musicVol:vol});if(ctx&&timer&&S)loudness()}
 /* 按一下開關；按住半秒（或按右鍵）調音量 */
 let hold=0,held=false;const drop=()=>{clearTimeout(hold);hold=0};
 const tune=()=>{drop();if(open()||!playing||C)return;held=true;$('musicVol').value=Math.round(vol*100);show('sound')};
 b.addEventListener('pointerdown',e=>{held=false;drop();if(!e.button)hold=setTimeout(tune,500)});for(const t of['pointerup','pointercancel','pointerleave'])b.addEventListener(t,drop);
 b.addEventListener('contextmenu',e=>{e.preventDefault();if(!held)tune()});
 b.addEventListener('click',e=>{drop();if(held&&e.detail){held=false;return}toggleMusic();if(e.detail)b.blur()}); /* 留著焦點的話，空白鍵會變成開關音樂而不是攻擊 */
 $('musicVol').addEventListener('input',e=>volume(e.target.value/100));
 paintBtn();
 return{toggle,volume,sync,tick,get state(){return{on,vol,ctx,scene,timer:!!timer,low,decks}}}})();
function toggleMusic(){MUSIC.toggle()}
