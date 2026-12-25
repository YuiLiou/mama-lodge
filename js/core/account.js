'use strict';
/* ───────── 帳號 ─────────
   人的代號是「@」加上整理過的帳號，例如 @阿明、@lulu。@ 讓帳號不會和角色代號（mama、lulu……）、家具代號，
   還有 constructor 這種程式自己的名字撞在一起。整理的方法：全形變半形、去掉前後空白、英文變小寫。
   大小寫只留著給人看，存在 world/names（@lulu → LuLu）。
   帳號裡不能有底線，等級的鍵才拆得開（@阿明_lulu）。格式在 tools/rules.json 也檢查一次，改了要一起改 */
const ACCOUNT=/^@[a-z0-9\u3400-\u4dbf\u4e00-\u9fff]{1,10}$/;
const isAccount=k=>typeof k==='string'&&ACCOUNT.test(k);
/* 改版前，人的代號就是角色代號。以前留下的家具、字條、房子還認得出是誰的 */
const isOldWho=k=>isRole(k),isWho=k=>isAccount(k)||isOldWho(k);
/* 名字會讓人以為是系統說的話，或和畫面上的說法混在一起 */
const NOT_A_NAME=/系統|管理員|官方|客服|公告|伺服器|版主|^(你|我|您|自己|別人|有人|大家|所有人|公共頻道|admin|administrator|system|server|root|moderator|null|undefined)$/;
/* 把打進去的字變成 {k 代號, name 給人看的名字}；不能用就回傳 {why 原因} */
function accountOf(text){const name=String(text).normalize('NFKC').trim(),k='@'+name.toLowerCase(),n=[...name].length;
 return!n?{why:'還沒填帳號'}:n>10?{why:'帳號最多 10 個字'}:!isAccount(k)?{why:'帳號只能用中文、英文和數字，中間也不能有空白'}:NOT_A_NAME.test(k.slice(1))?{why:`「${name}」會讓人誤會，請換一個帳號`}:{k,name}}
/* 某個人的帳號，畫面上講到「誰」都用這個；nameOf（people.js）會再加上角色 */
const nickFrom=(k,n)=>typeof n==='string'&&'@'+n.toLowerCase()===k?n:k.slice(1);
const nick=k=>isAccount(k)?nickFrom(k,Object.hasOwn(W.names,k)?W.names[k]:''):isOldWho(k)?CAST[k].n:'有人';

/* ───────── 登入 ─────────
   pins/帳號 是密碼算出來的結果，誰都讀不到；members/這支裝置 寫著「我是哪個帳號」，要房間密碼和密碼都對，規則才讓它寫進去。
   所以先直接登入，不行再查原因：doors/這支裝置 只要房間密碼對就寫得進去，寫進去之後才能問某個帳號有沒有人用。
   登入失敗不會動到 members，原本登入的帳號還能繼續用。
   回傳：in 登入了、room 房間密碼不對、new 還沒有這個帳號、pin 有這個帳號但密碼不對。連不上會丟出錯誤 */
const doorNo=e=>{if(e.status!==401)throw e;return false};
async function knock(code,k,pin){await token();
 if(await put('members/'+auth.uid,{code,k,pin}).then(()=>true,doorNo))return'in';
 if(!await put('doors/'+auth.uid,code).then(()=>true,doorNo))return'room';
 return await read('world/names/'+k)===null?'new':'pin'}
/* 建立帳號：三個地方要嘛一起成功，要嘛都沒有。兩個人同時搶同一個帳號，只有一個會成功，另一個再查一次原因 */
async function openAccount(code,k,name,pin){await token();
 return await patchAt('',{['members/'+auth.uid]:{code,k,pin},['pins/'+k]:pin,['world/names/'+k]:name}).then(()=>true,doorNo)?'in':knock(code,k,pin)}
