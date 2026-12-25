/* 存取規則：誰能寫什麼。自己開一台暫時的伺服器，不會動到試玩的存檔 */
'use strict';
const os=require('os'),path=require('path'),fs=require('fs'),{spawn}=require('child_process');
const PORT=20000+process.pid%40000,DB=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'mama-lodge-')),'world.json');
const server=spawn(process.execPath,[path.join(__dirname,'../tools/serve.js')],{env:{...process.env,PORT,LODGE_DB:DB},stdio:['ignore','pipe','inherit']});
const B='http://127.0.0.1:'+PORT,N={'.sv':'timestamp'};let bad=0,n=0;
const su=async()=>{const j=await(await fetch(B+'/auth/accounts:signUp',{method:'POST'})).json();return{t:j.idToken,u:j.localId,r:j.refreshToken}};
const put=async(a,p,v)=>(await fetch(`${B}/db/${p}.json?x-http-method-override=PUT&print=silent${a?'&auth='+a.t:''}`,{method:'POST',body:JSON.stringify(v)})).status;
const get=async(a,p)=>{const r=await fetch(`${B}/db/${p}.json${a?'?auth='+a.t:''}`);return[r.status,await r.json()]};
const t=(name,got,want)=>{n++;if(got!==want){bad++;console.log('✗',name,got,'!=',want)}};
(async()=>{
await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('exit',()=>no(new Error('伺服器沒有開起來')))});
const a=await su(),b=await su(),c=await su(),d=await su();
t('匿名讀',(await get(null,'world'))[0],401);t('未加入讀',(await get(a,'world'))[0],401);
t('密語錯',await put(a,'members/'+a.u,{code:'x',k:'mama',pin:'1234'}),401);
t('pin 格式錯',await put(a,'members/'+a.u,{code:'2027',k:'mama',pin:'12'}),401);
t('角色不存在',await put(a,'members/'+a.u,{code:'2027',k:'bob',pin:'1234'}),401);
t('替別人加入',await put(a,'members/'+b.u,{code:'2027',k:'mama',pin:'1234'}),401);
t('加入',await put(a,'members/'+a.u,{code:'2027',k:'mama',pin:'1234'}),204);t('設 pin',await put(a,'pins/mama','1234'),204);t('重送 pin',await put(a,'pins/mama','1234'),204);
t('冒用角色',await put(b,'members/'+b.u,{code:'2027',k:'mama',pin:'9999'}),401);
t('換手機',await put(b,'members/'+b.u,{code:'2027',k:'mama',pin:'1234'}),204);
t('改 pin',await put(b,'pins/mama','9999'),401);
t('c 加入',await put(c,'members/'+c.u,{code:'2027',k:'afu',pin:'0000'}),204);t('c pin',await put(c,'pins/afu','0000'),204);
t('讀 pin',(await get(a,'pins'))[0],401);t('讀密語',(await get(a,'secret'))[0],401);t('讀成員',(await get(a,'members'))[0],401);t('改密語',await put(a,'secret/code','z'),401);t('清空世界',await put(a,'world',null),401);t('清空家具',await put(a,'world/items',null),401);
const it={x:5,y:9,px:4,py:8,by:'mama',at:N};
t('搬家具',await put(a,'world/items/sofa',it),204);t('未加入搬',await put(d,'world/items/sofa',it),401);t('冒名搬',await put(a,'world/items/sofa',{...it,by:'afu'}),401);t('超出地圖',await put(a,'world/items/sofa',{...it,x:42}),401);t('小數',await put(a,'world/items/sofa',{...it,x:1.5}),401);t('假時間',await put(a,'world/items/sofa',{...it,at:1}),401);t('多餘欄位',await put(a,'world/items/sofa',{...it,z:1}),401);t('刪家具',await put(a,'world/items/sofa',null),401);
const nt={k:'mama',text:'嗨',x:3,y:4,at:N};
t('貼字條',await put(a,'world/notes/nabc1',nt),204);t('別人撕',await put(c,'world/notes/nabc1',null),401);t('別人改',await put(c,'world/notes/nabc1',{...nt,k:'afu'}),401);t('冒名貼',await put(c,'world/notes/nabc2',nt),401);t('太長',await put(a,'world/notes/nabc3',{...nt,text:'字'.repeat(61)}),401);t('自己撕',await put(a,'world/notes/nabc1',null),204);
const pe={x:9,y:9,d:0,on:true,s:1,at:N};t('走動',await put(a,'world/people/mama',pe),204);t('替別人走',await put(a,'world/people/afu',pe),401);t('留言',await put(a,'world/msgs/mama','哈'),204);t('刪留言',await put(a,'world/msgs/mama',null),204);t('改別人留言',await put(a,'world/msgs/afu','哈'),401);
for(const f of['tools/rules.json','.save/world.json','CLAUDE.md','tests/game.js','.git/config','images/../tools/serve.js'])t('不外流 '+f,(await fetch(B+'/'+f)).status,404);

const pat=async(a,m)=>(await fetch(`${B}/db/world.json?x-http-method-override=PATCH&print=silent&auth=${a.t}`,{method:'POST',body:JSON.stringify(m)})).status;
const D='2026-12-25',mk={t:'chair',c:1,k:'mama',x:5,y:5,px:5,py:5,by:'mama',at:N};
t('買',await pat(a,{'wallet/mama':{c:170,d:D},'made/mabc':mk}),204);t('買到',(await get(a,'world/made/mabc'))[1].t,'chair');
t('冒名買',await pat(c,{'made/mabd':mk}),401);t('改別人錢包',await pat(c,{'wallet/mama':{c:9,d:D}}),401);t('負錢',await pat(a,{'wallet/mama':{c:-1,d:D}}),401);
t('一半失敗全退',await pat(c,{'wallet/afu':{c:5,d:D},'made/mabc':null}),401);t('錢沒動',(await get(c,'world/wallet/afu'))[1],null);
t('別人搬',await put(c,'world/made/mabc',{...mk,x:6,by:'afu'}),204);t('別人換主人',await put(c,'world/made/mabc',{...mk,k:'afu',by:'afu'}),401);t('別人改色',await put(c,'world/made/mabc',{...mk,c:2,by:'afu'}),401);t('別人退',await put(c,'world/made/mabc',null),401);t('本人退',await pat(a,{'wallet/mama':{c:200,d:D},'made/mabc':null}),204);t('真的退了',(await get(a,'world/made/mabc'))[1],null);
t('畫',await pat(a,{'made/mart1':{...mk,t:'art',art:'0123456789abcdef'.repeat(16)}}),204);t('壞畫',await pat(a,{'made/mart2':{...mk,t:'art',art:'zz'}}),401);t('別人改畫',await put(c,'world/made/mart1',{...mk,t:'art',art:'1'.repeat(256),by:'afu'}),401);
t('換地板',await pat(c,{'styles/r1':{f:7,w:2,by:'afu',at:N}}),204);t('沒這房間',await pat(c,{'styles/r7':{f:7,w:2,by:'afu',at:N}}),401);t('沒這地板',await pat(c,{'styles/r1':{f:10,w:2,by:'afu',at:N}}),401);t('未加入改',await pat(d,{'styles/r1':{f:7,w:2,by:'afu',at:N}}),401);t('整批清空',await put(a,'world/made',null),401);

const sl=(a,id,n,by)=>put(a,'world/slimes/'+id,{n,by,at:N});
t('打倒',await sl(a,'s3',1,'mama'),204);t('同一隻再打',await sl(c,'s3',1,'afu'),401);t('還沒重生',await sl(c,'s3',2,'afu'),401);t('冒名打',await sl(c,'s4',1,'mama'),401);t('跳號',await sl(c,'s4',5,'afu'),401);t('沒這隻',await sl(c,'s12',1,'afu'),401);t('未加入打',await sl(d,'s4',1,'afu'),401);t('刪紀錄',await put(c,'world/slimes/s3',null),401);
t('在戶外',await put(c,'world/people/afu',{x:300,y:700,d:0,on:true,s:1,w:3,at:N}),204);t('倒下',await put(c,'world/people/afu',{x:300,y:700,d:0,on:true,s:1,z:true,at:N}),204);t('用技能',await put(c,'world/people/afu',{x:300,y:700,d:0,on:true,s:1,q:3,at:N}),204);t('倒下亂填',await put(c,'world/people/afu',{x:300,y:700,d:0,on:true,s:1,z:'x',at:N}),401);t('太遠',await put(c,'world/people/afu',{x:300,y:1300,d:0,on:true,s:1,at:N}),401);

const ch=(a,id,k,text)=>pat(a,{['chat/'+id]:{k,text,at:N}});
t('說話',await ch(a,'cabc','mama','嗨'),204);t('冒名說話',await ch(c,'cabd','mama','嗨'),401);t('改別人的話',await ch(c,'cabc','afu','x'),401);t('改自己的話',await ch(a,'cabc','mama','x'),401);t('刪別人的話',await put(c,'world/chat/cabc',null),401);t('清掉不存在的',await pat(c,{'chat/czzz':null,'chat/cabe':{k:'afu',text:'安',at:N}}),204);t('太長',await ch(a,'cabf','mama','字'.repeat(81)),401);t('空白',await ch(a,'cabf','mama',''),401);t('未加入說話',await ch(d,'cabf','afu','x'),401);t('收回',await put(a,'world/chat/cabc',null),204);
const lv=(a,k,x,p,q,r)=>put(a,'world/levels/'+k,{x,a:p,b:q,c:r});
t('經驗',await lv(a,'mama',25,1,0,0),204);t('加太多點',await lv(a,'mama',59,2,0,0),401);t('剛好兩點',await lv(a,'mama',60,1,1,0),204);t('經驗倒退',await lv(a,'mama',50,1,0,0),401);t('改別人等級',await lv(c,'mama',99,1,0,0),401);t('單項超過',await lv(a,'mama',9999,11,0,0),401);t('總共超過',await lv(a,'mama',9999,5,5,5),401);t('滿級',await lv(a,'mama',2100,10,4,0),204);t('小數點數',await lv(a,'mama',2100,1.5,0,0),401);t('少欄位',await put(a,'world/levels/mama',{x:3000}),401);
const nd=(a,k,v)=>put(a,'world/levels/'+k,v);
t('沒有靈巧',await nd(c,'afu',{x:60,a:1,b:1,c:0}),204);t('加靈巧',await nd(c,'afu',{x:60,a:1,b:0,c:0,d:1}),204);t('讀回靈巧',(await get(a,'world/levels/afu'))[1].d,1);t('靈巧經驗不夠',await nd(c,'afu',{x:60,a:1,b:1,c:0,d:1}),401);t('靈巧剛好夠',await nd(c,'afu',{x:120,a:1,b:1,c:0,d:1}),204);t('別人的靈巧',await nd(a,'afu',{x:200,a:0,b:0,c:0,d:1}),401);
t('靈巧超過 10',await nd(c,'afu',{x:9999,a:0,b:0,c:0,d:11}),401);t('含靈巧超過 14',await nd(c,'afu',{x:9999,a:5,b:5,c:0,d:5}),401);t('靈巧小數',await nd(c,'afu',{x:9999,a:0,b:0,c:0,d:1.5}),401);t('靈巧負的',await nd(c,'afu',{x:9999,a:5,b:5,c:5,d:-1}),401);t('靈巧文字',await nd(c,'afu',{x:9999,a:0,b:0,c:0,d:'1'}),401);t('只有靈巧',await nd(c,'afu',{x:9999,d:1}),401);t('靈巧滿點',await nd(c,'afu',{x:2100,a:4,b:0,c:0,d:10}),204);t('收回靈巧',await nd(c,'afu',{x:2100,a:4,b:0,c:0}),204);t('真的收回',(await get(a,'world/levels/afu'))[1].d,undefined);
/* 換角色：r 可有可無；等級分開存在 人_角色，只有本人能寫。這裡 a 是馬馬、c 是阿甫、d 還沒加入 */
const ro=(a,k,r)=>put(a,'world/people/'+k,{...pe,...(r===undefined?{}:{r})});
t('扮成別人',await ro(a,'mama','lulu'),204);t('讀回角色',(await get(c,'world/people/mama'))[1].r,'lulu');t('變回本人就不寫',await ro(a,'mama'),204);t('角色清掉了',(await get(c,'world/people/mama'))[1].r,undefined);
for(const r of['bob','','lulu ','LULU','lulu_mama',3,true,{x:1}])t('亂寫的角色 '+JSON.stringify(r),await ro(a,'mama',r),401);t('替別人換角色',await ro(c,'mama','lulu'),401);
const l0={x:60,a:1,b:1,c:0};
for(const k of['kucha','gage','alu','zirou','ange','huajiang','lulu','guagua','jincheng','afu'])t('馬馬練 '+k,await nd(a,'mama_'+k,l0),204);
t('LuLu 的等級沒有被動到',(await get(a,'world/levels/lulu'))[1],null);t('本人的等級沒有被動到',(await get(a,'world/levels/mama'))[1].x,2100);
t('別人寫我的',await nd(c,'mama_lulu',{...l0,x:99}),401);t('別人用自己的名字當角色寫我的',await nd(c,'mama_afu',{...l0,x:99}),401);t('自己的也寫得到',await nd(c,'afu_mama',l0),204);t('還沒加入的人',await nd(d,'mama_lulu',{...l0,x:99}),401);t('匿名寫',await nd(null,'mama_lulu',{...l0,x:99}),401);
for(const k of['mama_mama','mama_bob','mama_','_lulu','mama_lulu_afu','mama_mama_lulu','mamalulu','mama_LULU','lulu','bob','xmama_lulu','mama__lulu'])t('亂寫的代號 '+k,await nd(a,k,l0),401);
t('角色經驗倒退',await nd(a,'mama_lulu',{x:59,a:0,b:0,c:0}),401);t('角色加點超過',await nd(a,'mama_lulu',{x:60,a:2,b:1,c:0}),401);t('角色單項超過',await nd(a,'mama_lulu',{x:9999,a:11,b:0,c:0}),401);t('角色含靈巧超過',await nd(a,'mama_lulu',{x:9999,a:5,b:5,c:0,d:5}),401);t('角色滿級',await nd(a,'mama_lulu',{x:2100,a:10,b:0,c:0,d:4}),204);t('刪掉角色等級',await nd(a,'mama_lulu',null),401);t('多餘欄位',await nd(a,'mama_lulu',{x:2100,a:0,b:0,c:0,r:'lulu'}),401);
/* 坐船：b 是船號、號碼牌、船頭方向；湖在東邊，x 最大到 1728 */
const bo=(a,k,o)=>put(a,'world/people/'+k,{x:1300,y:780,d:2,on:true,s:1,at:N,...o});
for(const b of['01','01a','112p','0999','1999p'])t('坐船 '+b,await bo(a,'mama',{b}),204);t('讀回船號',(await get(c,'world/people/mama'))[1].b,'1999p');t('坐船又扮成別人',await bo(a,'mama',{b:'02',r:'lulu',e:'~egg.1abd'}),204);
for(const b of['','2','21','0','00','00a','01q','01A','01aa','01000','1 1','x01','01a ',1,true,{n:0}])t('亂寫的船號 '+JSON.stringify(b),await bo(a,'mama',{b}),401);
t('替別人坐船',await bo(c,'mama',{b:'01'}),401);t('還沒加入就坐船',await bo(d,'mama',{b:'01'}),401);t('湖的最東邊',await bo(a,'mama',{x:1728,b:'01a'}),204);t('超出湖',await bo(a,'mama',{x:1729,b:'01a'}),401);t('超出湖的南邊',await bo(a,'mama',{y:1217,b:'01a'}),401);t('家具不能放湖上',await put(a,'world/items/sofa',{...it,x:60}),401);
t('下船就沒有船號',await bo(a,'mama',{x:576,y:384}),204);t('船號清掉了',(await get(c,'world/people/mama'))[1].b,undefined);
/* 規則只能用官方文件列出的方法，本機伺服器連不存在的 JS 方法也會照跑，所以在這裡擋 */
{const ok=['child','parent','val','exists','hasChild','hasChildren','isString','isNumber','isBoolean','getPriority','matches','contains','beginsWith','endsWith','replace','toLowerCase','toUpperCase'],all=[];(function walk(o){for(const k in o)typeof o[k]==='string'?all.push(o[k]):walk(o[k])})(JSON.parse(fs.readFileSync(path.join(__dirname,'../tools/rules.json'),'utf8')));
t('只用官方的方法',all.flatMap(s=>[...s.replace(/\/\^.*?\$\//g,'/x/').matchAll(/\.(\w+)(\()?/g)]).filter(m=>m[2]?!ok.includes(m[1]):!['length','uid'].includes(m[1])).map(m=>m[0]).join(),'')}
/* 真的 Firebase 不能拿 null 去加，試玩伺服器卻可以；所以另外檢查：不存在的欄位不能被讀出來 */
{const rule=new Function('newData','data','return '+JSON.parse(fs.readFileSync(path.join(__dirname,'../tools/rules.json'),'utf8')).rules.world.levels.$k['.validate']),snap=o=>({exists:()=>o!==null,hasChildren:a=>a.every(k=>k in o),child:k=>({exists:()=>k in o,val(){if(!(k in o))throw Error('讀了不存在的 '+k);return o[k]}})}),run=v=>{try{return rule(snap(v),snap(null))}catch(e){return e.message}};
t('規則不會拿空的去加',run({x:60,a:1,b:1,c:0}),true);t('規則有算靈巧',run({x:60,a:1,b:1,c:0,d:1}),false)}
t('原有家具換色',await put(a,'world/items/tv',{...it,c:3}),204);t('原有家具收起來',await put(c,'world/items/tv',{...it,by:'afu',c:3,gone:true}),204);t('沒這顏色',await put(a,'world/items/tv',{...it,c:8}),401);
t('從倉庫拿出來',await put(a,'world/items/tv',{...it,c:3,gone:false}),204);t('換色記號',await put(a,'world/items/tv',{...it,px:0,py:0,c:4}),204);t('恢復原色',await put(a,'world/items/tv',{...it,px:0,py:0}),204);t('買來換色用',await pat(a,{'wallet/mama':{c:140,d:D},'made/mdye':mk}),204);t('主人換色',await pat(a,{'wallet/mama':{c:120,d:D},'made/mdye':{...mk,c:2}}),204);t('別人不能換色',await put(c,'world/made/mdye',{...mk,c:4,by:'afu'}),401);
t('跟物品聊天',await put(c,'world/people/afu',{x:300,y:700,d:0,on:true,s:1,e:'mabcdefgh1234.0ab',at:N}),204);t('第三招',await put(c,'world/people/afu',{x:300,y:700,d:0,on:true,s:1,q:9992,at:N}),204);
t('藥水',await pat(a,{'wallet/mama':{c:100,d:D,h:2,p:1}}),204);t('藥水太多',await pat(a,{'wallet/mama':{c:100,d:D,h:10}}),401);t('藥水半瓶',await pat(a,{'wallet/mama':{c:100,d:D,p:.5}}),401);
const ld=(a,id,x,y,by,t=1)=>pat(a,{['land/'+id]:{x,y,t,by,at:N}});
t('蓋房子',await ld(a,'5_50',5,50,'mama'),204);t('主人改',await ld(a,'5_50',5,50,'mama',2),204);t('改別人的',await ld(c,'5_50',5,50,'afu'),401);t('拆別人的',await pat(c,{'land/5_50':null}),401);t('冒名蓋',await ld(c,'6_50',6,50,'mama'),401);t('蓋在草地外',await ld(a,'5_45',5,45,'mama'),401);t('蓋出地圖',await ld(a,'41_50',41,50,'mama'),401);t('格子不符',await ld(a,'7_50',8,50,'mama'),401);t('未加入蓋',await ld(d,'9_50',9,50,'mama'),401);t('主人拆',await pat(a,{'land/5_50':null}),204);{const many=(k,n=60,more={})=>({['wallet/'+k]:{c:50,d:D},...Object.fromEntries(Array.from({length:n},(_,i)=>{const x=1+i%40,y=60+(i/40|0);return['land/'+x+'_'+y,{x,y,t:i%10,by:k,at:N}]})),...more});
t('一次蓋 60 格',await pat(a,many('mama')),204);t('60 格都在',Object.keys((await get(a,'world/land'))[1]).length,60);t('有一格是別人的就全部不算',await pat(c,{...many('afu',1),'land/9_70':{x:9,y:70,t:1,by:'afu',at:N}}),401);t('沒有蓋到一半',(await get(a,'world/land/9_70'))[1],null);t('代號太大',await ld(a,'9_71',9,71,'mama',40),401);t('一次拆 60 格',await pat(a,Object.fromEntries(Object.entries(many('mama')).map(([k,v])=>[k,k.startsWith('land')?null:v]))),204);t('都拆掉了',(await get(a,'world/land'))[1],null)}
t('家具放新地',await put(a,'world/items/tv',{...it,y:60,py:60}),204);
/* 憑證過期後自動換新 */
const w=await(await fetch(B+'/auth/token',{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:a.r})})).json();t('換憑證',(await get({t:w.id_token},'world'))[0],200);
for(const f of['','index.html','css/style.css','js/core/base.js','images/pixel/lulu.png'])t('打得開 '+f,(await fetch(B+'/'+f)).status,200);
console.log(`規則 ${n-bad}/${n} 通過`);process.exitCode=bad?1:0})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.kill());
