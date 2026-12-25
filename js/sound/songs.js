'use strict';
/* ───────── 曲譜 ───────── 三首都是為這間民宿寫的原創曲
   一小節 16 格（一格是十六分音符）。旋律寫「音名:格數」，- 是休止；和弦一小節寫一個，寫兩個就各佔半小節。
   bass 和 comp 是每小節重複的型：R 根音、5 五音、0～3 是和弦由低到高的第幾個音、all 是一起按下去。
   beat 每格一個字：k 大鼓、s 小鼓、h 沙鈴、w 木魚、. 沒有。
   form 是段落順序，後面可以換主旋律的音色（lead）或拿掉某個聲部（off） */
const SONGS=(()=>{
 /* 和弦：第一個音是低音，後面四個由低到高 */
 const warm={Fmaj7:'F2 A3 C4 E4 A4',F6:'F2 A3 C4 D4 A4',Am7:'A2 G3 C4 E4 G4',Bbmaj7:'Bb2 A3 D4 F4 A4',Bbm6:'Bb2 G3 Db4 F4 G4',C7:'C3 Bb3 E4 G4 Bb4',Csus:'C3 Bb3 F4 G4 Bb4',Dm7:'D3 A3 C4 F4 A4',Gm7:'G2 Bb3 D4 F4 Bb4'};
 const brisk={C:'C3 G3 C4 E4 G4',F:'F2 A3 C4 F4 A4',G:'G2 G3 B3 D4 G4',G7:'G2 G3 B3 D4 F4',Am:'A2 A3 C4 E4 A4',Dm:'D3 A3 D4 F4 A4',D7:'D3 F#3 A3 C4 F#4',Em:'E3 G3 B3 E4 G4',E7:'E3 G#3 B3 D4 G#4'};
 return{
 /* 屋裡：搖晃的慢板，像窩在暖爐旁邊看湖上下雪 */
 home:{n:'湖邊的暖爐',bpm:76,swing:.5,every:4,vol:1,voices:{lead:'flute',comp:'pluck',pad:'pad',bass:'bass'},chords:warm,
  form:[['A'],['A2'],['B'],['A2',{lead:'bell'}],['C',{lead:'bell'}],['B',{lead:'reed'}]],
  parts:{
   A:{chords:'Fmaj7|Am7|Bbmaj7|C7|Dm7|Am7|Gm7|C7',
    lead:'C5:6 A4:2 C5:4 E5:4|D5:2 C5:2 G4:8 -:4|D5:6 C5:2 D5:4 F5:4|E5:2 D5:2 C5:8 -:4|F5:6 E5:2 D5:4 A4:4|C5:6 A4:2 G4:8|Bb4:4 D5:4 F5:6 D5:2|E5:6 D5:2 G4:8',
    comp:'0:2 2:2 1:2 2:2 3:2 2:2 1:2 2:2',bass:'R:6 -:2 5:5 -:3',beat:'h...h...h...h...'},
   A2:{chords:'Fmaj7|Am7|Bbmaj7|C7|Dm7|Am7|Gm7 C7|F6',
    lead:'C5:6 A4:2 C5:4 E5:4|G5:6 E5:2 C5:8|D5:4 F5:4 A5:6 F5:2|G5:8 E5:4 C5:4|F5:6 E5:2 F5:4 A5:4|G5:6 E5:2 C5:4 E5:4|D5:4 F5:2 D5:2 C5:4 E5:4|F5:10 -:6',
    comp:'0:2 2:2 1:2 2:2 3:2 2:2 1:2 2:2',bass:'R:6 -:2 5:4 R:3 -:1',beat:'k.h.s.h.k.h.s.h.'},
   B:{chords:'Bbmaj7|C7|Am7|Dm7|Gm7|C7|Fmaj7|C7',
    lead:'A5:8 F5:4 D5:4|G5:8 E5:4 C5:4|E5:4 G5:4 C6:6 G5:2|A5:12 -:4|-:2 Bb5:2 A5:2 G5:2 F5:4 D5:4|-:2 G5:2 E5:2 D5:2 E5:4 C5:4|C5:4 E5:4 A5:6 G5:2|G5:12 -:4',
    comp:'0:4 all:2 -:4 all:4 -:2',bass:'R:4 -:2 R:2 5:4 R:4',beat:'k.h.s.hhk.h.s.h.'},
   C:{chords:'Dm7|Bbmaj7|Fmaj7|C7|Dm7|Gm7|Bbmaj7|C7',
    lead:'-:8 A5:4 F5:4|D5:12 -:4|-:8 C5:4 E5:4|G5:12 -:4|-:8 F5:4 A5:4|Bb5:8 G5:4 D5:4|F5:8 D5:8|E5:12 -:4',
    comp:'0:2 1:2 2:2 3:2 2:2 1:2 2:2 3:2',bass:'R:14 -:2',beat:'................'}}},
 /* 深夜的屋裡：同一個主題放慢，換成音樂盒，沒有鼓 */
 night:{n:'大家都睡了',bpm:56,swing:0,every:4,vol:1,voices:{lead:'box',comp:'harp',pad:'pad',bass:'bass'},chords:warm,
  form:[['A'],['B'],['A2'],['C']],
  parts:{
   A:{chords:'Fmaj7|Dm7|Bbmaj7|Csus|Fmaj7|Am7|Bbmaj7|Bbm6',
    lead:'C5:8 E5:8|D5:4 C5:4 A4:8|D5:8 F5:8|G5:4 F5:4 C5:8|A5:12 E5:4|G5:4 E5:4 C5:8|D5:8 F5:4 A4:4|F5:4 Db5:4 Bb4:8',
    comp:'0:4 1:4 2:4 1:4',bass:'R:14 -:2'},
   B:{chords:'Dm7|Am7|Bbmaj7|Fmaj7|Gm7|Am7|Bbmaj7|Csus',
    lead:'-:4 F5:4 A5:8|G5:12 -:4|-:4 D5:4 F5:8|E5:12 -:4|-:4 Bb4:4 D5:8|C5:8 E5:8|F5:8 D5:8|C5:12 -:4',
    comp:'0:4 2:4 3:4 2:4',bass:'R:14 -:2'},
   A2:{chords:'Fmaj7|Dm7|Bbmaj7|Csus|Fmaj7|Am7|Bbm6|F6',
    lead:'C5:8 E5:8|D5:4 F5:4 A5:8|D5:8 A5:8|G5:8 C5:8|A5:8 C6:8|G5:12 -:4|F5:8 Db5:8|C5:14 -:2',
    comp:'0:2 1:2 2:4 3:4 2:4',bass:'R:8 5:6 -:2'},
   C:{chords:'Bbmaj7|Fmaj7|Gm7|Dm7|Bbmaj7|Am7|Gm7|Csus',
    lead:'-:8 A5:8|C5:12 -:4|-:8 Bb5:8|A5:12 -:4|-:8 F5:8|E5:12 -:4|-:4 D5:4 F5:4 G5:4|F5:12 -:4',
    comp:'0:4 -:4 2:4 -:4',bass:'R:14 -:2'}}},
 /* 戶外：一跳一跳的，跟著史萊姆的節奏 */
 yard:{n:'雪地跳跳',bpm:112,swing:.22,every:2,vol:1,voices:{lead:'chip',comp:'stab',pad:'',bass:'hop'},chords:brisk,
  form:[['A'],['A2'],['B',{lead:'reed'}],['A2'],['C',{lead:'flute'}],['B'],['A2',{lead:'bell'}]],
  parts:{
   A:{chords:'C|F|C|G|Am|F|D7|G7',
    lead:'G4:2 C5:2 E5:2 -:2 G5:3 E5:1 C5:2 -:2|A5:2 -:2 F5:2 -:2 A5:3 G5:1 F5:2 -:2|E5:2 -:2 G5:2 E5:2 C5:2 D5:2 E5:2 -:2|D5:4 B4:2 D5:2 G4:4 -:4|A4:2 C5:2 E5:2 -:2 A5:3 G5:1 E5:2 -:2|F5:2 -:2 A5:2 -:2 C6:3 A5:1 F5:2 -:2|F#5:2 A5:2 F#5:2 D5:2 C5:2 D5:2 F#5:4|G5:4 D5:2 F5:2 B4:4 -:4',
    comp:'-:4 all:2 -:6 all:2 -:2',bass:'R:3 -:1 5:2 -:2 R:3 -:1 5:2 -:2',beat:'k..hw.h.k..hw.h.'},
   A2:{chords:'C|F|C|E7|Am|Dm|F G|C',
    lead:'G4:2 C5:2 E5:2 -:2 G5:3 E5:1 C5:2 -:2|A5:2 -:2 F5:2 -:2 A5:3 G5:1 F5:2 -:2|G5:2 -:1 G5:1 E5:2 C5:2 D5:2 E5:2 G5:2 -:2|G#5:4 E5:2 D5:2 B4:4 -:4|C5:2 E5:2 A5:2 -:2 C6:3 B5:1 A5:2 -:2|F5:2 -:2 A5:2 F5:2 D5:4 -:4|A5:2 F5:2 C5:2 F5:2 G5:2 D5:2 B4:2 D5:2|C5:4 E5:2 G5:2 C6:4 -:4',
    comp:'-:2 all:1 -:3 all:1 -:3 all:1 -:3 all:1 -:1',bass:'R:3 -:1 5:2 -:2 R:2 R:1 -:1 5:2 -:2',beat:'k.h.s.h.k.k.s.hw'},
   B:{chords:'Am|Am|Em|Em|F|C|D7|G7',
    lead:'E5:3 D#5:1 E5:2 -:2 A4:2 C5:2 E5:2 -:2|C5:2 -:2 A4:2 -:6 E5:2 C5:2|B4:3 A#4:1 B4:2 -:2 E5:2 G5:2 B5:2 -:2|G5:2 -:2 E5:2 -:6 D5:2 E5:2|F5:3 E5:1 F5:2 -:2 A5:2 F5:2 C5:2 -:2|E5:3 D5:1 E5:2 -:2 G5:2 E5:2 C5:2 -:2|D5:2 F#5:2 A5:2 -:2 C6:2 A5:2 F#5:4|G5:4 F5:2 D5:2 B4:4 -:4',
    comp:'-:6 0:1 1:1 2:1 -:1 3:1 -:1 2:1 -:3',bass:'R:2 -:4 R:1 -:1 5:2 -:2 R:2 -:2',beat:'k...w..wk...w.w.'},
   C:{chords:'F|G|Em|Am|F|G|C|G7',
    lead:'C5:4 F5:4 A5:6 G5:2|G5:12 -:4|B4:4 E5:4 G5:6 D5:2|E5:12 -:4|A5:4 C6:4 F5:6 E5:2|D5:4 G5:4 B5:8|C6:6 G5:2 E5:8|D5:4 F5:4 G5:4 -:4',
    comp:'0:2 1:2 2:2 3:2 2:2 1:2 2:2 3:2',bass:'R:6 -:2 5:6 -:2',beat:'h..hh..hh..hh.h.'}}}}})();

/* 把曲譜攤平成一串照時間排好的音：at、dur 的單位是格，f 是頻率，v 是哪種聲音，g 是輕重。只算一次 */
const songScore=(()=>{
 const NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11},done={};
 const midi=s=>{const m=/^([A-G])([#b]?)(\d)$/.exec(s);if(!m)throw new Error('看不懂的音：'+s);return NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+(+m[3]+1)*12};
 const bar=s=>{let t=0;return s.split(' ').map(q=>{const[n,d]=q.split(':'),o={n,at:t,dur:+d};t+=+d;return o})};
 return id=>done[id]??=(()=>{const q=SONGS[id],ev=[],bars=[];
  /* 搖擺：每一拍（或半拍）中間的那格往後延一點 */
  const lean=s=>{const m=s%q.every,h=q.every/2;return s-m+(m<h?m*(1+q.swing/h):h+q.swing+(m-h)*(1-q.swing/h))};
  let n=0;const add=(part,v,m,s,dur,g)=>ev.push({part,v,m,f:v?440*2**((m-69)/12):0,s,len:dur,at:lean(s),dur:lean(s+dur)-lean(s),g:g*(s%16===0?1:s%4===0?.93:.85)});
  for(const[name,o={}]of q.form){const p=q.parts[name],ch=p.chords.split('|'),lead=p.lead.split('|'),bass=bar(p.bass),comp=bar(p.comp),off=o.off||[];
   ch.forEach((c,b)=>{const t0=n*16,cs=c.split(' ').map(k=>q.chords[k].split(' ').map(midi)),half=16/cs.length,on=s=>cs[s/half|0],cut=a=>Math.min(a.dur,half-a.at%half);
    if(!off.includes('lead'))for(const a of bar(lead[b]))if(a.n!=='-')add('lead',o.lead||q.voices.lead,midi(a.n),t0+a.at,a.dur,1);
    if(!off.includes('bass'))for(const a of bass)if(a.n!=='-'){const r=on(a.at)[0];add('bass',q.voices.bass,a.n==='R'?r:r+7>50?r-5:r+7,t0+a.at,cut(a),a.n==='R'?1:.85)}
    if(!off.includes('comp'))for(const a of comp)if(a.n!=='-')for(const m of a.n==='all'?on(a.at).slice(1,4):[on(a.at)[1+ +a.n]])add('comp',q.voices.comp,m,t0+a.at,cut(a),a.n==='all'?.7:1);
    if(q.voices.pad&&!off.includes('pad'))cs.forEach((c,i)=>{for(const m of c.slice(1,4))add('pad',q.voices.pad,m,t0+i*half,half,1)});
    if(p.beat)[...p.beat].forEach((x,i)=>{if(x!=='.')ev.push({part:'beat',v:'',hit:x,s:t0+i,len:1,at:lean(t0+i),dur:1,g:i%8===0?1:i%4===0?.85:.65})});
    bars.push({name,chords:cs,lead:lead[b],bass:p.bass,comp:p.comp,beat:p.beat});n++})}
  ev.sort((a,b)=>a.at-b.at);return{id,ev,bars,len:n*16,step:15/q.bpm}})()})();
