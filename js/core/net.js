'use strict';
/* ───────── 連線：Firebase 的 REST 介面 ───────── */
/* 在自己電腦或同一個 Wi-Fi 試玩時，一律用本機的存檔，不碰大家的民宿；網址加上 ?cloud 才會連到雲端 */
const LOCAL=!CLOUD.db||/^(localhost$|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname)&&!/[?&]cloud\b/.test(location.search);
const DB=LOCAL?location.origin+'/db':CLOUD.db.replace(/\/+$/,'');
const ID=LOCAL?location.origin+'/auth':'https://identitytoolkit.googleapis.com/v1',TOKEN=LOCAL?location.origin+'/auth/token':'https://securetoken.googleapis.com/v1/token';
const NOW={'.sv':'timestamp'};
const store={get(){try{return JSON.parse(localStorage.getItem('lodge'))||{}}catch{return{}}},set(v){try{localStorage.setItem('lodge',JSON.stringify({...store.get(),...v}))}catch{}}};
const auth={token:'',exp:0,uid:'',wait:null};
const fail=(m,status=0)=>Object.assign(new Error(m),{status});
/* 拿登入憑證，快過期就換新的。第一次會自動建立匿名身分 */
function token(fresh){
 if(!fresh&&auth.token&&Date.now()<auth.exp)return Promise.resolve(auth.token);
 return auth.wait??=(async()=>{
  const old=store.get().r;let v=null;
  if(old){const r=await fetch(`${TOKEN}?key=${CLOUD.key}`,{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:old})});
   if(r.ok){const j=await r.json();v={t:j.id_token,r:j.refresh_token,e:j.expires_in,u:j.user_id}}else if(r.status!==400)throw fail('auth',r.status)}
  if(!v){const r=await fetch(`${ID}/accounts:signUp?key=${CLOUD.key}`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"returnSecureToken":true}'});if(!r.ok)throw fail('auth',r.status);const j=await r.json();v={t:j.idToken,r:j.refreshToken,e:j.expiresIn,u:j.localId}}
  auth.token=v.t;auth.uid=v.u;auth.exp=Date.now()+(+v.e*1000)*.9;store.set({r:v.r});return v.t})().finally(()=>auth.wait=null)}
/* 資料庫裡某個地方的網址。帳號有中文，路徑要先編碼 */
const dbUrl=path=>`${DB}/${encodeURI(path)}.json`;
/* 用 POST 加上覆寫參數，瀏覽器就不必每次先問一次能不能寫 */
async function put(path,v,opt={},again=true){
 const t=await token(),r=await fetch(`${dbUrl(path)}?x-http-method-override=PUT&print=silent&auth=${t}`,{method:'POST',body:JSON.stringify(v),...opt});
 if(r.ok)return;if(r.status===401&&again&&Date.now()>auth.exp-6e4){await token(true);return put(path,v,opt,false)}throw fail('put',r.status)}
/* 一次改好幾個地方：不是全部成功，就是全部沒改（付錢和拿到家具才不會只成功一半） */
async function commit(map){return patchAt('world',map)}
async function patchAt(path,map,again=true){
 const t=await token(),r=await fetch(`${dbUrl(path)}?x-http-method-override=PATCH&print=silent&auth=${t}`,{method:'POST',body:JSON.stringify(map)});
 if(r.ok)return;if(r.status===401&&again&&Date.now()>auth.exp-6e4){await token(true);return patchAt(path,map,false)}throw fail('patch',r.status)}
async function read(path){const r=await fetch(`${dbUrl(path)}?auth=${await token()}`);if(!r.ok)throw fail('get',r.status);return r.json()}

/* 官方沒有寫明通知裡的中文路徑會不會編碼，兩種都認得。我們的代號都不會有 % */
const plainKey=q=>{if(q.includes('%'))try{return decodeURIComponent(q)}catch{}return q};
function patch(path,v){
 const k=path.split('/').filter(Boolean).map(plainKey);
 if(!k.length){for(const q in W)W[q]=obj(obj(v)[q])}
 else if(!Object.hasOwn(W,k[0]))return;
 else if(k.length===1)W[k[0]]=obj(v);
 else{let o=W[k[0]];for(const q of k.slice(1,-1))o=o[q]=obj(o[q]);const q=k.at(-1);if(v===null)delete o[q];else o[q]=v}
 if(!k.length||k[0]==='land')landSync(k[1]);
 if(!k.length||k[0]==='bags')bagSync(k[1]);
 if(!k.length||k[0]==='items'||k[0]==='made')layout();
 if(!k.length||k[0]==='styles')paint();
 if(!k.length||k[0]==='people')crowd(k[1]);
 if(!k.length||k[0]==='chat')heard(k[1]);
 if(!k.length||k[0]==='gifts')giftsIn();
 if(!k.length||k[0]==='pets')petsIn(k[1]);
 if(!k.length||/^(farms|plots|water|loot|guest)$/.test(k[0]))farmIn(k[0],k[1]);
 if(k[0]==='slimes'&&k[1])down(+k[1].slice(1));
 if(!k.length||k[0]==='notes')near=null}
let es=null,retry=0,online=false;
async function listen(){
 if(es)es.close();es=null;let t;try{t=await token()}catch{return again()}
 const e=es=new EventSource(`${DB}/world.json?auth=${t}`);
 const on=(n,f)=>e.addEventListener(n,m=>{if(e!==es)return;let d=null;try{d=JSON.parse(m.data)}catch{}f(d)});
 on('put',d=>{if(!d)return;patch(d.path,d.data);if(d.path==='/'){online=true;retry=0;$('net').hidden=true;first&&first()}});
 on('patch',d=>{if(d)for(const k in d.data)patch(d.path+'/'+k,d.data[k])});
 on('auth_revoked',()=>{auth.exp=0;listen()});on('cancel',again);e.onerror=()=>{if(e===es)again()}}
let againT;function again(){if(es)es.close();es=null;online=false;if(playing)$('net').hidden=false;clearTimeout(againT);againT=setTimeout(listen,Math.min(15000,1000*2**retry++))}
let first=null;
