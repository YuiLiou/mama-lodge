'use strict';
/* ───────── 音色 ───────── 不放音檔，每個音都是當場合成的。AudioContext 和檢查波形用的 OfflineAudioContext 都能用
   h 是各個泛音的強度；a 起音秒數、d 衰減快慢、s 持續的音量、r 放開後收尾快慢、v 音量、echo 送進回音的量 */
const chipSynth=(()=>{
 /* 紅白機那種方波，高的泛音收掉一點才不刺耳；duty 越小聲音越細 */
 const pulse=(duty,soft)=>Array.from({length:16},(_,i)=>Math.sin(Math.PI*(i+1)*duty)/(i+1)*Math.exp(-i/soft));
 const VOICE={
  flute:{h:[1,.32,.16,.05,.03],a:.045,d:.5,s:.72,r:.09,v:.165,echo:.3},
  reed:{h:pulse(.5,5),a:.03,d:.4,s:.6,r:.07,v:.18,echo:.25},
  bell:{h:[1,0,.22,0,.1,0,.04],a:.006,d:.55,s:.16,r:.18,v:.15,echo:.35},
  box:{h:[1,.08,0,.2,0,0,.05],a:.005,d:.7,s:.12,r:.3,v:.23,echo:.4},
  chip:{h:pulse(.25,5),a:.006,d:.16,s:.6,r:.035,v:.205,echo:.16},
  pluck:{h:pulse(.5,3),a:.008,d:.16,s:.2,r:.08,v:.16,echo:.12},
  harp:{h:[1,.3,.1],a:.01,d:.5,s:.15,r:.35,v:.12,echo:.25},
  stab:{h:pulse(.25,3),a:.006,d:.07,s:.25,r:.03,v:.19,echo:.05},
  pad:{h:[1,.12,.12,.02],a:.35,d:1,s:.85,r:.3,v:.038,echo:0},
  bass:{h:[1,.42,.2,.06],a:.015,d:.5,s:.65,r:.07,v:.19,echo:0},
  hop:{h:[1,.5,.26,.1,.05],a:.008,d:.14,s:.45,r:.035,v:.2,echo:0}};
 const ROOM={home:{cut:3400,gain:.95},night:{cut:2600,gain:1},yard:{cut:6500,gain:1}};
 /* 打擊：先算好短短的波形，之後每一下只要播一次 */
 const HIT={k:[.16,.27],s:[.12,.07],h:[.045,.05],w:[.06,.12]},RATE=22050;
 const hits=ctx=>{const o={};let z=1;const noise=()=>{const b=(z^z>>1)&1;z=z>>1|b<<14;return b?1:-1};
  for(const k in HIT){const n=HIT[k][0]*RATE|0,b=ctx.createBuffer(1,n,RATE),a=b.getChannelData(0);let ph=0,last=0;
   for(let i=0;i<n;i++){const t=i/RATE,left=1-i/n;let x;
    if(k==='k'){ph+=(48+95*Math.exp(-t*38))/RATE;x=Math.sin(2*Math.PI*ph)*left*left}
    else if(k==='w')x=(Math.sin(2*Math.PI*880*t)+.4*Math.sin(2*Math.PI*1310*t))*Math.exp(-t*75)*left*.7;
    else{const q=noise();x=k==='h'?(q-last)*.5:q*.6+last*.4;last=q;x*=left**(k==='h'?3:4)}
    a[i]=x*Math.min(1,i/24)}
   o[k]=b}return o};
 /* 每個 AudioContext 共用的波形 */
 const kits=new WeakMap(),kit=ctx=>{let k=kits.get(ctx);if(!k){k={hits:hits(ctx),wave:{}};for(const n in VOICE){const h=VOICE[n].h,im=new Float32Array(h.length+1);h.forEach((x,i)=>{im[i+1]=x});k.wave[n]=ctx.createPeriodicWave(new Float32Array(im.length),im)}kits.set(ctx,k)}return k};
 /* 一首曲子的線路：聲音 → 濾掉刺耳的高音 → out，另外接一條淡淡的回音 */
 function rig(ctx,score){const r=ROOM[score.id],out=ctx.createGain(),dry=ctx.createBiquadFilter(),wet=ctx.createDelay(1.5),soft=ctx.createBiquadFilter(),back=ctx.createGain();
  dry.type=soft.type='lowpass';dry.frequency.value=r.cut;dry.Q.value=.5;soft.frequency.value=1800;soft.Q.value=.5;wet.delayTime.value=score.step*3;back.gain.value=.32;
  dry.connect(out);wet.connect(soft);soft.connect(dry);soft.connect(back);back.connect(wet);
  return{ctx,out,dry,wet,kit:kit(ctx),gain:r.gain*SONGS[score.id].vol,step:score.step}}
 const done=function(){this.disconnect();this.tail.disconnect();if(this.send)this.send.disconnect()};
 /* 在 t 秒彈一個音 */
 function play(g,e,t){const c=g.ctx,env=c.createGain(),p=env.gain;let o;
  if(e.part==='beat'){o=c.createBufferSource();o.buffer=g.kit.hits[e.hit];p.setValueAtTime(HIT[e.hit][1]*e.g*g.gain,t);o.connect(env);env.connect(g.dry);o.start(t)}
  else{const v=VOICE[e.v],top=v.v*e.g*g.gain,a=v.a,end=t+Math.max(a+.02,e.dur*g.step-v.r*.6),stop=end+v.r*7;
   o=c.createOscillator();o.setPeriodicWave(g.kit.wave[e.v]);o.frequency.value=e.f;
   p.setValueAtTime(0,t);p.linearRampToValueAtTime(top,t+a);p.setTargetAtTime(top*v.s,t+a,v.d);p.setTargetAtTime(0,end,v.r);
   o.connect(env);env.connect(g.dry);
   if(v.echo){const s=o.send=c.createGain();s.gain.value=v.echo;env.connect(s);s.connect(g.wet)}
   o.start(t);o.stop(stop)}
  o.tail=env;o.onended=done;return o}
 return{rig,play,VOICE}})();
