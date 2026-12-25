'use strict';
/* ───────── 密碼 ─────────
   密碼不會離開這支裝置：先用 PBKDF2（SHA-256）算成 64 個字的結果，送出去和存起來的都是這個結果，從結果推不回原本的密碼。
   鹽是固定字串加上帳號，所以兩個人用同樣的密碼，結果也不一樣。
   PIN_ROUNDS、鹽和 pinWord 的整理方式改了，全部的人都會登入不了，上線後不能動 */
const PIN_ROUNDS=300000,PIN_SALT='mama-lodge v1 ';
/* 全形的英文和數字當成半形，前後的空白不算，手機輸入法不同也打得出一樣的密碼 */
const pinWord=s=>String(s).normalize('NFKC').trim();
const pinWhy=s=>{const n=[...pinWord(s)].length;return !n?'還沒填密碼':n<4?'密碼至少要 4 個字':n>30?'密碼最多 30 個字':''};
const pinHex=a=>[...a].map(v=>v.toString(16).padStart(2,'0')).join('');
async function pinOf(k,word){const text=new TextEncoder(),key=text.encode(pinWord(word)),salt=text.encode(PIN_SALT+k),box=globalThis.crypto&&crypto.subtle;
 if(!box)return pinHex(await pinSlow(key,salt,PIN_ROUNDS));
 const base=await box.importKey('raw',key,'PBKDF2',false,['deriveBits']);
 return pinHex(new Uint8Array(await box.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:PIN_ROUNDS},base,256)))}

/* ── 備用的算法 ── http 開頭的區網網址（npm start -- --lan）沒有 crypto.subtle，改用自己寫的 SHA-256。
   結果和上面完全一樣，只是比較慢，所以兩種網址可以用同一個帳號 */
const pinSha=(()=>{const K=[],H=[];for(let n=2;K.length<64;n++){let prime=true;for(let i=2;i*i<=n;i++)if(n%i===0)prime=false;if(!prime)continue;const part=v=>(v%1)*4294967296|0;if(H.length<8)H.push(part(Math.sqrt(n)));K.push(part(Math.cbrt(n)))}
 const k=Int32Array.from(K),w=new Int32Array(64);
 /* 把 16 個整數的一塊併進狀態 s，結果寫到 out */
 const mix=(s,m,out)=>{for(let i=0;i<16;i++)w[i]=m[i];
  for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=w[i-16]+((x>>>7|x<<25)^(x>>>18|x<<14)^x>>>3)+w[i-7]+((y>>>17|y<<15)^(y>>>19|y<<13)^y>>>10)|0}
  let a=s[0],b=s[1],c=s[2],d=s[3],e=s[4],f=s[5],g=s[6],h=s[7];
  for(let i=0;i<64;i++){const p=h+((e>>>6|e<<26)^(e>>>11|e<<21)^(e>>>25|e<<7))+(e&f^~e&g)+k[i]+w[i]|0,q=((a>>>2|a<<30)^(a>>>13|a<<19)^(a>>>22|a<<10))+(a&b^a&c^b&c)|0;h=g;g=f;f=e;e=d+p|0;d=c;c=b;b=a;a=p+q|0}
  out[0]=s[0]+a;out[1]=s[1]+b;out[2]=s[2]+c;out[3]=s[3]+d;out[4]=s[4]+e;out[5]=s[5]+f;out[6]=s[6]+g;out[7]=s[7]+h};
 /* 從狀態 s（已經併了 had 個位元組）接著算完 bytes */
 const finish=(s,bytes,had)=>{const n=bytes.length,all=new Uint8Array(Math.ceil((n+9)/64)*64),v=new DataView(all.buffer),out=Int32Array.from(s);all.set(bytes);all[n]=128;v.setUint32(all.length-4,(had+n)*8);
  for(let i=0;i<all.length;i+=64)mix(out,Array.from({length:16},(_,j)=>v.getInt32(i+j*4)),out);return out};
 return{H:Int32Array.from(H),mix,finish}})();
async function pinSlow(key,salt,rounds){const{H,mix,finish}=pinSha,bytes=a=>{const v=new DataView(new ArrayBuffer(32));a.forEach((n,i)=>v.setInt32(i*4,n));return new Uint8Array(v.buffer)};
 const block=new Uint8Array(64);block.set(key.length>64?bytes(finish(H,key,0)):key);
 const pad=q=>{const s=new Int32Array(8),v=new DataView(block.map(b=>b^q).buffer);mix(H,Array.from({length:16},(_,j)=>v.getInt32(j*4)),s);return s},inner=pad(54),outer=pad(92);
 let u=finish(outer,bytes(finish(inner,new Uint8Array([...salt,0,0,0,1]),64)),64);const sum=Int32Array.from(u),m=new Int32Array(16);m[8]=1<<31;m[15]=96*8; /* 之後每一輪都剛好是 64+32 個位元組 */
 for(let i=1;i<rounds;i++){m.set(u);mix(inner,m,u);m.set(u);mix(outer,m,u);for(let j=0;j<8;j++)sum[j]^=u[j];if(i%20000===0)await new Promise(ok=>setTimeout(ok))} /* 中間休息一下，畫面才不會卡住 */
 return bytes(sum)}
