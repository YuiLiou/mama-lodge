/* 存取規則：誰能寫什麼。自己開一台暫時的伺服器，不會動到試玩的存檔 */
'use strict';
const os=require('os'),path=require('path'),fs=require('fs'),{spawn}=require('child_process');
const PORT=20000+process.pid%40000,DB=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'mama-lodge-')),'world.json');
/* 一開始就放一些改版前的資料：人的代號就是角色 */
fs.writeFileSync(DB,JSON.stringify({users:{rold:'uold',rcode:'ucode'},db:{secret:{code:'2027'},pins:{mama:'1234'},members:{uold:{code:'2027',k:'mama',pin:'1234'},ucode:{code:'換掉以前的',k:'@阿甫',pin:'0'.repeat(64)}},doors:{ucode:'換掉以前的'},world:{plots:{f9:'@久未'},farms:{'@久未':{p:9,q:3}},people:{'@久未':{x:9,y:9,d:0,on:false,s:1,r:'alu',at:1},mama:{x:9,y:9,d:0,on:false,s:1,at:1}},wallet:{mama:{c:500,d:'2026-12-01'}},levels:{mama:{x:60,a:1,b:0,c:0}},made:{mold1:{t:'sofa',c:1,k:'mama',x:5,y:5,px:5,py:5,by:'mama',at:1}},land:{'3_50':{x:3,y:50,t:1,by:'mama',at:1}},notes:{nold1:{k:'mama',text:'嗨',x:3,y:4,at:1}}}}}));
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
/* 帳號：建立、登入、冒名。密碼在網頁裡先算成 64 個字，這裡直接給算好的樣子 */
const h=c=>c.repeat(64),pin1=h('a'),pin2=h('b'),root=async(a,m)=>(await fetch(`${B}/db/.json?x-http-method-override=PATCH&print=silent${a?'&auth='+a.t:''}`,{method:'POST',body:JSON.stringify(m)})).status;
const birth=(a,k,n,pin,code='2027')=>({['members/'+a.u]:{code,k,pin},['pins/'+k]:pin,['world/names/'+k]:n}),open=(a,k,n,pin,code)=>root(a,birth(a,k,n,pin,code)),log=(a,k,pin,code='2027')=>put(a,'members/'+a.u,{code,k,pin});
t('能力上限的記號',(await get(null,'rules5')).join(),'200,');t('可以送禮的記號',(await get(null,'rules4')).join(),'200,');t('地圖變大的記號',(await get(null,'rules3')).join(),'200,');t('改版的記號誰都看得到',(await get(null,'rules2')).join(),'200,');t('記號不能寫',await put(a,'rules2',1),401);
t('沒有房間密碼查不到帳號',(await get(a,'world/names/@馬馬'))[0],401);t('房間密碼錯',await put(a,'doors/'+a.u,'x'),401);t('錯了還是查不到',(await get(a,'world/names/@馬馬'))[0],401);t('替別人敲門',await put(a,'doors/'+b.u,'2027'),401);t('匿名敲門',await put(null,'doors/'+a.u,'2027'),401);
t('房間密碼對',await put(a,'doors/'+a.u,'2027'),204);t('查得到有沒有這個帳號',(await get(a,'world/names/@馬馬')).join(),'200,');t('只能一個一個查',(await get(a,'world/names'))[0],401);t('敲門不等於登入',(await get(a,'world'))[0],401);t('敲門的紀錄不能讀',(await get(a,'doors/'+a.u))[0],401);
t('沒有這個帳號不能登入',await log(a,'@馬馬',pin1),401);t('建立時房間密碼錯',await open(a,'@馬馬','馬馬',pin1,'x'),401);t('建立時沒有登入憑證',await root(null,birth(a,'@馬馬','馬馬',pin1)),401);t('替別人的裝置建立',await root(a,birth(b,'@馬馬','馬馬',pin1)),401);
for(const p of['1234','',h('A'),h('g'),'a'.repeat(63),'a'.repeat(65),1234,'密碼'.repeat(32)])t('密碼不是算好的樣子 '+String(p).slice(0,8),await open(a,'@馬馬','馬馬',p),401);
{const all=birth(a,'@馬馬','馬馬',pin1);for(const k in all){const{[k]:_,...less}=all;t('少寫一個地方 '+k.split('/')[0],await root(a,less),401)}t('兩個地方的密碼不一樣',await root(a,{...all,'pins/@馬馬':pin2}),401);t('順便佔別人的名字',await root(a,{...all,'world/names/@阿甫':'阿甫'}),401);t('順便佔別人的密碼',await root(a,{...all,'pins/@阿甫':pin1}),401)}
for(const[k,name]of[['馬馬','馬馬'],['@','@'],['@'+'字'.repeat(11),'字'.repeat(11)],['@a_b','a_b'],['@a b','a b'],['@A','A'],['@a.b','a.b'],['@a$b','a$b'],['@a#b','a#b'],['@a[b','a[b'],['@a]b','a]b'],['@a@b','a@b'],['@a-b','a-b'],['@馬馬','阿甫'],['@馬馬',''],['@馬馬',5],['mama','mama'],['@馬馬','<b>馬馬']])t('不行的帳號 '+k+' '+name,await open(a,k,name,pin1),401);
t('斜線會跑到別的地方',await root(a,{['members/'+a.u]:{code:'2027',k:'@a/b',pin:pin1},'pins/@a/b':pin1,'world/names/@a/b':'a/b'}),401);
t('都沒有留下東西',(await get(a,'world/names/@馬馬'))[1],null);
t('建立',await open(a,'@馬馬','馬馬',pin1),204);t('進得去',(await get(a,'world'))[0],200);t('重送一次不會變',await open(a,'@馬馬','馬馬',pin1),401);t('重送以後還是登入的',(await get(a,'world'))[0],200);
t('別人用別的密碼登入',await log(b,'@馬馬',pin2),401);t('別人用別的密碼再建立',await open(b,'@馬馬','馬馬',pin2),401);t('被擋的人看不到',(await get(b,'world'))[0],401);t('蓋掉密碼',await put(b,'pins/@馬馬',pin2),401);t('自己也不能改密碼',await put(a,'pins/@馬馬',pin2),401);t('刪掉密碼',await put(a,'pins/@馬馬',null),401);t('改名字的寫法',await put(a,'world/names/@馬馬','馬馬'),401);t('刪名字',await put(a,'world/names/@馬馬',null),401);
t('換手機',await log(b,'@馬馬',pin1),204);t('換手機看得到',(await get(b,'world'))[0],200);t('密碼對但房間密碼錯',await log(b,'@馬馬',pin1,'x'),401);
t('大小寫的寫法',await open(d,'@lulu','LuLu',pin2),204);t('寫法讀得到',(await get(a,'world'))[1].names['@lulu'],'LuLu');
/* 同時搶同一個帳號：只有一個人成功，另一個人什麼都沒有 */
{const p=await Promise.all(Array.from({length:8},su)),got=await Promise.all(p.map((q,i)=>open(q,'@搶手','搶手',h(i.toString(16)))));t('只有一個人搶到',got.filter(v=>v===204).length,1);const seen=await Promise.all(p.map(q=>get(q,'world')));t('沒搶到的人沒有登入',seen.map(v=>v[0]===200).join(),got.map(v=>v===204).join());
 const lose=p[got.indexOf(401)];t('沒搶到的人不能用那個帳號寫',await put(lose,'world/msgs/@搶手','x'),401)}
/* 登入過的裝置換成別的帳號，舊的身分就沒了；登入失敗則不影響原本的 */
t('b 登入失敗',await log(b,'@lulu',pin1),401);t('b 還是馬馬',await put(b,'world/msgs/@馬馬','哈'),204);t('b 換成 LuLu',await log(b,'@lulu',pin2),204);t('b 不再是馬馬',await put(b,'world/msgs/@馬馬','哈'),401);
t('c 建立',await open(c,'@阿甫','阿甫',h('0')),204);const e=await su();
for(const p of['pins','pins/@馬馬','secret','secret/code','members','members/'+a.u,'doors',''])t('讀不到 '+p,(await get(a,p))[0],401);t('改房間密碼',await put(a,'secret/code','z'),401);t('清空世界',await put(a,'world',null),401);t('清空家具',await put(a,'world/items',null),401);t('清空名字',await put(a,'world/names',null),401);
const it={x:5,y:9,px:4,py:8,by:'@馬馬',at:N};
t('搬家具',await put(a,'world/items/sofa',it),204);t('未加入搬',await put(e,'world/items/sofa',it),401);t('冒名搬',await put(a,'world/items/sofa',{...it,by:'@阿甫'}),401);t('超出地圖',await put(a,'world/items/sofa',{...it,x:42}),401);t('小數',await put(a,'world/items/sofa',{...it,x:1.5}),401);t('假時間',await put(a,'world/items/sofa',{...it,at:1}),401);t('多餘欄位',await put(a,'world/items/sofa',{...it,z:1}),401);t('刪家具',await put(a,'world/items/sofa',null),401);
const nt={k:'@馬馬',text:'嗨',x:3,y:4,at:N};
t('貼字條',await put(a,'world/notes/nabc1',nt),204);t('別人撕',await put(c,'world/notes/nabc1',null),401);t('別人改',await put(c,'world/notes/nabc1',{...nt,k:'@阿甫'}),401);t('冒名貼',await put(c,'world/notes/nabc2',nt),401);t('太長',await put(a,'world/notes/nabc3',{...nt,text:'字'.repeat(61)}),401);t('自己撕',await put(a,'world/notes/nabc1',null),204);
const pe={x:9,y:9,d:0,on:true,s:1,r:'mama',at:N};t('走動',await put(a,'world/people/@馬馬',pe),204);t('閒晃的人 x 多 0.5',await put(a,'world/people/@馬馬',{...pe,x:9.5}),204);t('替別人走',await put(a,'world/people/@阿甫',pe),401);t('留言',await put(a,'world/msgs/@馬馬','哈'),204);t('刪留言',await put(a,'world/msgs/@馬馬',null),204);t('改別人留言',await put(a,'world/msgs/@阿甫','哈'),401);
for(const f of['tools/rules.json','.save/world.json','CLAUDE.md','tests/game.js','.git/config','images/../tools/serve.js'])t('不外流 '+f,(await fetch(B+'/'+f)).status,404);

const pat=async(a,m)=>(await fetch(`${B}/db/world.json?x-http-method-override=PATCH&print=silent&auth=${a.t}`,{method:'POST',body:JSON.stringify(m)})).status;
const D='2026-12-25',mk={t:'chair',c:1,k:'@馬馬',x:5,y:5,px:5,py:5,by:'@馬馬',at:N};
t('買',await pat(a,{'wallet/@馬馬':{c:170,d:D},'made/mabc':mk}),204);t('買到',(await get(a,'world/made/mabc'))[1].t,'chair');
t('冒名買',await pat(c,{'made/mabd':mk}),401);t('改別人錢包',await pat(c,{'wallet/@馬馬':{c:9,d:D}}),401);t('負錢',await pat(a,{'wallet/@馬馬':{c:-1,d:D}}),401);
t('一半失敗全退',await pat(c,{'wallet/@阿甫':{c:5,d:D},'made/mabc':null}),401);t('錢沒動',(await get(c,'world/wallet/@阿甫'))[1],null);
t('別人搬',await put(c,'world/made/mabc',{...mk,x:6,by:'@阿甫'}),204);t('別人換主人',await put(c,'world/made/mabc',{...mk,k:'@阿甫',by:'@阿甫'}),401);t('別人改色',await put(c,'world/made/mabc',{...mk,c:2,by:'@阿甫'}),401);t('別人退',await put(c,'world/made/mabc',null),401);t('本人退',await pat(a,{'wallet/@馬馬':{c:200,d:D},'made/mabc':null}),204);t('真的退了',(await get(a,'world/made/mabc'))[1],null);
t('畫',await pat(a,{'made/mart1':{...mk,t:'art',art:'0123456789abcdef'.repeat(16)}}),204);t('壞畫',await pat(a,{'made/mart2':{...mk,t:'art',art:'zz'}}),401);t('別人改畫',await put(c,'world/made/mart1',{...mk,t:'art',art:'1'.repeat(256),by:'@阿甫'}),401);
t('換地板',await pat(c,{'styles/r1':{f:7,w:2,by:'@阿甫',at:N}}),204);t('沒這房間',await pat(c,{'styles/r7':{f:7,w:2,by:'@阿甫',at:N}}),401);t('沒這地板',await pat(c,{'styles/r1':{f:10,w:2,by:'@阿甫',at:N}}),401);t('未加入改',await pat(e,{'styles/r1':{f:7,w:2,by:'@阿甫',at:N}}),401);t('整批清空',await put(a,'world/made',null),401);

const sl=(a,id,n,by)=>put(a,'world/slimes/'+id,{n,by,at:N});
t('打倒',await sl(a,'s3',1,'@馬馬'),204);t('同一隻再打',await sl(c,'s3',1,'@阿甫'),401);t('還沒重生',await sl(c,'s3',2,'@阿甫'),401);t('冒名打',await sl(c,'s4',1,'@馬馬'),401);t('跳號',await sl(c,'s4',5,'@阿甫'),401);t('沒這隻',await sl(c,'s12',1,'@阿甫'),401);t('未加入打',await sl(e,'s4',1,'@阿甫'),401);t('刪紀錄',await put(c,'world/slimes/s3',null),401);
/* 下一隻是第幾階：可有可無，只能是數字 1 或 2（沒有 t 可以，上面的「打倒」已經試過） */
const st=(id,tier)=>put(c,'world/slimes/'+id,{n:1,by:'@阿甫',at:N,t:tier});
for(const[n,v]of[['0',0],['3',3],['1.5',1.5],['負的',-1],['文字','1'],['對錯',true],['物件',{a:1}]])t('史萊姆階級不能是 '+n,await st('s5',v),401);
t('史萊姆第 1 階',await st('s5',1),204);t('史萊姆第 2 階',await st('s6',2),204);t('階級有存進去',(await get(c,'world/slimes/s6'))[1].t,2);
/* 幾秒重生：可有可無，6–39 的整數。寫 12 的要等 7 秒才能再打倒（留 5 秒給時鐘不準的人），所以先開始，最後再看結果 */
const sw=(id,n,w,by='@阿甫',a=c)=>put(a,'world/slimes/'+id,{n,by,at:N,w}),nap=ms=>new Promise(ok=>setTimeout(ok,ms));
for(const[n,v]of[['1.9',1.9],['40',40],['39.5',39.5],['文字','12'],['0',0],['負的',-12],['對錯',true]])t('重生秒數不能是 '+n,await sw('s7',1,v),401);
t('重生 39 秒',await sw('s8',1,39),204);t('重生 12 秒',await sw('s7',1,12),204);t('重生 5.3 秒',await sw('s10',1,5.3),204);t('6 秒的馬上再打倒',await sw('s10',2,6,'@馬馬',a),401);t('和階級一起寫',await put(c,'world/slimes/s9',{n:1,by:'@阿甫',at:N,t:2,w:18}),204);
const quick=(async()=>{t('12 秒的太早打倒',await sw('s7',2,12,'@馬馬',a),401);await nap(6000);t('寫 6 秒的這時可以了',await sw('s10',2,6,'@馬馬',a),204);t('6 秒還是太早',await sw('s7',2,12,'@馬馬',a),401);await nap(1300);
 t('7 秒後可以，不寫 w 也可以（舊網頁）',await sl(a,'s7',2,'@馬馬'),204);t('上一筆沒寫 w 就要等 35 秒',await sw('s7',3,12),401);t('39 秒的還沒到',await sw('s8',2,12),401)})();
t('在戶外',await put(c,'world/people/@阿甫',{x:300,y:700,d:0,on:true,s:1,r:'afu',w:3,at:N}),204);t('倒下',await put(c,'world/people/@阿甫',{x:300,y:700,d:0,on:true,s:1,r:'afu',z:true,at:N}),204);t('用技能',await put(c,'world/people/@阿甫',{x:300,y:700,d:0,on:true,s:1,r:'afu',q:3,at:N}),204);t('倒下亂填',await put(c,'world/people/@阿甫',{x:300,y:700,d:0,on:true,s:1,r:'afu',z:'x',at:N}),401);t('太遠',await put(c,'world/people/@阿甫',{x:300,y:1900,d:0,on:true,s:1,r:'afu',at:N}),401);

const ch=(a,id,k,text)=>pat(a,{['chat/'+id]:{k,text,at:N}});
t('說話',await ch(a,'cabc','@馬馬','嗨'),204);t('冒名說話',await ch(c,'cabd','@馬馬','嗨'),401);t('改別人的話',await ch(c,'cabc','@阿甫','x'),401);t('改自己的話',await ch(a,'cabc','@馬馬','x'),401);t('刪別人的話',await put(c,'world/chat/cabc',null),401);t('清掉不存在的',await pat(c,{'chat/czzz':null,'chat/cabe':{k:'@阿甫',text:'安',at:N}}),204);t('太長',await ch(a,'cabf','@馬馬','字'.repeat(81)),401);t('空白',await ch(a,'cabf','@馬馬',''),401);t('未加入說話',await ch(e,'cabf','@阿甫','x'),401);t('收回',await put(a,'world/chat/cabc',null),204);
const lv=(a,k,x,p,q,r)=>put(a,'world/levels/'+k,{x,a:p,b:q,c:r});
t('經驗',await lv(a,'@馬馬_mama',25,1,0,0),204);t('加太多點',await lv(a,'@馬馬_mama',59,2,0,0),401);t('剛好兩點',await lv(a,'@馬馬_mama',60,1,1,0),204);t('經驗倒退',await lv(a,'@馬馬_mama',50,1,0,0),401);t('改別人等級',await lv(c,'@馬馬_mama',99,1,0,0),401);t('單項超過',await lv(a,'@馬馬_mama',9999,20,0,0),401);t('總共超過',await lv(a,'@馬馬_mama',9999,7,7,6),401);t('滿級',await lv(a,'@馬馬_mama',3800,14,5,0),204);t('小數點數',await lv(a,'@馬馬_mama',3800,1.5,0,0),401);t('少欄位',await put(a,'world/levels/@馬馬_mama',{x:3000}),401);
const nd=(a,k,v)=>put(a,'world/levels/'+k,v);
t('沒有靈巧',await nd(c,'@阿甫_afu',{x:60,a:1,b:1,c:0}),204);t('加靈巧',await nd(c,'@阿甫_afu',{x:60,a:1,b:0,c:0,d:1}),204);t('讀回靈巧',(await get(a,'world/levels/@阿甫_afu'))[1].d,1);t('靈巧經驗不夠',await nd(c,'@阿甫_afu',{x:60,a:1,b:1,c:0,d:1}),401);t('靈巧剛好夠',await nd(c,'@阿甫_afu',{x:120,a:1,b:1,c:0,d:1}),204);t('別人的靈巧',await nd(a,'@阿甫_afu',{x:200,a:0,b:0,c:0,d:1}),401);
for(const q of'abcd'){t(q+' 加到 19',await nd(c,'@阿甫_gage',{x:3800,a:0,b:0,c:0,[q]:19}),204);t(q+' 超過 19',await nd(c,'@阿甫_gage',{x:9999,a:0,b:0,c:0,[q]:20}),401)}t('一項 19 但經驗不夠',await nd(c,'@阿甫_afu',{x:3799,a:19,b:0,c:0}),401);t('含靈巧超過 19',await nd(c,'@阿甫_afu',{x:9999,a:5,b:5,c:5,d:5}),401);t('靈巧小數',await nd(c,'@阿甫_afu',{x:9999,a:0,b:0,c:0,d:1.5}),401);t('靈巧負的',await nd(c,'@阿甫_afu',{x:9999,a:5,b:5,c:5,d:-1}),401);t('靈巧文字',await nd(c,'@阿甫_afu',{x:9999,a:0,b:0,c:0,d:'1'}),401);t('只有靈巧',await nd(c,'@阿甫_afu',{x:9999,d:1}),401);t('靈巧滿點',await nd(c,'@阿甫_afu',{x:3800,a:4,b:0,c:0,d:15}),204);t('收回靈巧',await nd(c,'@阿甫_afu',{x:3800,a:4,b:0,c:0}),204);t('真的收回',(await get(a,'world/levels/@阿甫_afu'))[1].d,undefined);
/* 技能點：e、f、g 要一起寫，各 0～9，總共不超過等級，還沒學會的招不能強化 */
{const sk=(x,e,f,g,more)=>nd(c,'@阿甫_alu',{x,a:0,b:0,c:0,e,f,g,...more});
 t('強化第一招',await sk(20,1,0,0),204);t('讀回強化',(await get(a,'world/levels/@阿甫_alu'))[1].e,1);t('技能點和能力點分開算',await nd(c,'@阿甫_alu',{x:20,a:0,b:1,c:0,e:1,f:0,g:0}),204);t('技能點不夠',await sk(59,2,0,0),401);t('技能點剛好',await sk(60,1,1,0),204);
 t('第二招還沒學會',await nd(c,'@阿甫_ange',{x:59,a:0,b:0,c:0,e:0,f:1,g:0}),401);t('第三招還沒學會',await sk(299,1,1,1),401);t('第三招學會了',await sk(300,1,1,1),204);t('兩招練滿',await sk(3800,9,1,9),204);t('一招超過 9',await sk(9999,10,0,0),401);t('總共超過 19',await sk(9999,9,9,2),401);t('總共 19 但經驗不夠',await nd(c,'@阿甫_ange',{x:3799,a:0,b:0,c:0,e:9,f:9,g:1}),401);
 t('加上靈巧',await sk(3800,9,1,9,{d:19}),204);t('少寫一招',await nd(c,'@阿甫_alu',{x:9999,a:0,b:0,c:0,e:1}),401);t('只寫第二招',await nd(c,'@阿甫_alu',{x:9999,a:0,b:0,c:0,f:1}),401);t('強化小數',await sk(9999,1.5,0,0),401);t('強化負的',await sk(9999,7,7,-1),401);t('強化文字',await sk(9999,'1',0,0),401);t('別人的強化',await nd(a,'@阿甫_alu',{x:9999,a:0,b:0,c:0,e:1,f:0,g:0}),401);t('收回技能點',await nd(c,'@阿甫_alu',{x:3800,a:0,b:0,c:0}),204);}
t('技能點的記號',(await get(null,'rules6')).join(),'200,');t('20 級的記號',(await get(null,'rules7')).join(),'200,');t('重生更快的記號',(await get(null,'rules8')).join(),'200,');t('寵物的記號',(await get(null,'rules9')).join(),'200,');
/* 寵物：只有自己能寫，成長值不能倒退，跟著的那隻和取名字的那隻都要真的有 */
{const pt=(a,k,v)=>put(a,'world/pets/'+k,v),ok={o:'cat',p:{cat:0}};
 t('買寵物',await pat(a,{'pets/@馬馬':ok,'wallet/@馬馬':{c:50,d:D}}),204);t('別人讀得到',(await get(c,'world/pets/@馬馬'))[1].o,'cat');t('整套',await pt(a,'@馬馬',{o:'cat',p:{cat:30,duck:0},n:{cat:'小橘'},s:{a:3,b:0,c:99}}),204);t('都在休息',await pt(a,'@馬馬',{o:'none',p:{cat:30,duck:0}}),204);
 t('改別人的寵物',await pt(c,'@馬馬',ok),401);t('匿名',await pt(null,'@馬馬',ok),401);t('改版前的人',await pt(a,'mama',ok),401);t('整筆刪掉',await pt(a,'@馬馬',null),401);t('成長值倒退',await pt(a,'@馬馬',{o:'cat',p:{cat:29}}),401);
 const p={cat:30};for(const[name,v]of Object.entries({沒有的寵物跟著:{o:'shiba',p},少寫跟著誰:{p},沒有寵物:{o:'none'},成長值是字:{o:'cat',p:{cat:'30'}},成長值小數:{o:'cat',p:{cat:30.5}},成長值太大:{o:'cat',p:{cat:10000}},成長值負的:{o:'none',p:{cat:30,duck:-1}},種類亂寫:{o:'none',p:{cat:30,CAT:1}},種類太長:{o:'none',p:{cat:30,abcdefghijklm:1}},名字太長:{o:'cat',p,n:{cat:'字'.repeat(11)}},名字空白:{o:'cat',p,n:{cat:''}},名字是數字:{o:'cat',p,n:{cat:5}},幫沒有的取名字:{o:'cat',p,n:{duck:'呱'}},零食太多:{o:'cat',p,s:{a:100}},零食負的:{o:'cat',p,s:{a:-1}},零食亂寫:{o:'cat',p,s:{ab:1}},多一個欄位:{o:'cat',p,z:1},跟著的是數字:{o:5,p}}))t('寵物 '+name,await pt(a,'@馬馬',v),401);
 t('錢不夠格式就都沒寫',await pat(a,{'pets/@馬馬':{o:'cat',p:{cat:99}},'wallet/@馬馬':{c:-1,d:D}}),401);t('成長值沒變',(await get(a,'world/pets/@馬馬'))[1].p.cat,30)}
/* 種田：認養要兩個地方一起寫，只有自己能改自己的田；澆水寫自己的名字，值是那一壟種下的時間；留言一人一則 */
{t('種田的記號',(await get(null,'rules10')).join(),'200,');const claim=(k,n,more={})=>({['plots/f'+n]:k,[`farms/${k}/p`]:n,[`farms/${k}/q`]:1,...more}),A='@馬馬',C='@阿甫',f=(a,k,v,w=1)=>put(a,`world/farms/${k}`,v);
 t('只寫田',await pat(a,{'plots/f3':A}),401);t('只寫自己的',await pat(a,{[`farms/${A}/p`]:3,[`farms/${A}/q`]:1}),401);t('兩邊不一樣',await pat(a,{...claim(A,3),[`farms/${A}/p`]:4}),401);t('替別人領',await pat(a,claim(C,3)),401);t('未加入領',await pat(await su(),claim(A,3)),401);t('沒登入領',await pat({t:''},claim(A,3)),401);for(const n of['100','x','-1','1.5'])t('沒有這塊田 '+n,await pat(a,{['plots/f'+n]:A,[`farms/${A}/p`]:+n||0,[`farms/${A}/q`]:1}),401);
 t('認養',await pat(a,claim(A,3)),204);t('搶別人的田',await pat(c,claim(C,3)),401);t('沒有搶到一半',(await get(a,'world/farms/'+C))[1],null);t('一人只能一塊',await pat(a,claim(A,5)),401);t('別塊可以',await pat(c,claim(C,4)),204);t('清空田',await put(a,'world/plots/f3',null),401);t('清空大家的田',await put(a,'world/plots',null),401);t('刪掉自己的紀錄',await f(a,A,null),401);
 const row={c:'rice',at:N},my=(p,v,who=a,k=A)=>put(who,`world/farms/${k}/${p}`,v);t('播種',await my('r0',row),204);t('種別人的田',await my('r0',row,c),401);t('假的時間',await my('r1',{c:'rice',at:1}),401);t('亂寫作物',await my('r1',{c:'Rice',at:N}),401);t('作物太長',await my('r1',{c:'a'.repeat(13),at:N}),401);t('多一個欄位',await my('r1',{...row,z:1}),401);t('少了時間',await my('r1',{c:'rice'}),401);t('沒有這一壟',await my('r3',row),401);t('第三壟先留著',await my('r2',row),204);
 for(const[p,v]of[['b/rice',100],['b/rice',-1],['b/rice',1.5],['b/rice','5'],['b/RICE',1],['b',5],['q',100],['q','3'],['x',-1],['x',1e6],['o',1.5],['h',10],['s',''],['s','字'.repeat(21)],['s',5],['zz',1]])t(`田的格式 ${p} ${JSON.stringify(v)}`,await my(p,v),401);
 for(const[p,v]of[['b/rice',99],['b/yam',0],['q',8],['x',60],['o',20819],['h',3],['s','字'.repeat(20)],['s',null]])t(`田可以寫 ${p}`,await my(p,v),204);t('任務不能倒退',await my('q',7),401);t('點數不能倒退',await my('x',59),401);
 const at3=(await get(a,`world/farms/${A}/r0/at`))[1],wa=(who,k,by,v=at3,r='r0')=>put(who,`world/water/${k}/${r}/${by}`,v);t('幫忙澆水，同時拿點數',await pat(c,{[`water/${A}/r0/${C}`]:at3,[`farms/${C}/x`]:1}),204);t('自己澆',await wa(a,A,A),204);t('冒名澆',await wa(c,A,'@lulu'),401);t('時間不對',await wa(c,A,C,at3-1),401);t('澆空的壟',await wa(c,A,C,at3,'r1'),401);t('幫忙的人不能清掉',await put(c,`world/water/${A}/r0`,null),401);
 t('收成：清壟、加米、清澆水',await pat(a,{[`farms/${A}/r0`]:null,[`farms/${A}/b/rice`]:6,[`water/${A}/r0`]:null}),204);t('清乾淨了',(await get(a,'world/water'))[1],null);t('重送一次不會壞',await pat(a,{[`farms/${A}/r0`]:null,[`farms/${A}/b/rice`]:6,[`water/${A}/r0`]:null}),204);
 const gu=(who,k,by,v)=>put(who,`world/guest/${k}/${by}`,v),ok={t:'你好',s:1,at:N};t('留言',await gu(c,A,C,ok),204);t('只蓋章',await gu(c,A,C,{s:0,at:N}),204);t('冒名留言',await gu(c,A,'@lulu',ok),401);t('留給自己',await gu(a,A,A,ok),401);t('沒有這個人',await gu(c,'@沒有',C,ok),401);for(const[name,v]of Object.entries({太長:{...ok,t:'字'.repeat(21)},空的字:{...ok,t:''},字是物件:{...ok,t:{a:1}},沒有章:{t:'x',at:N},章亂寫:{...ok,s:10},章小數:{...ok,s:.5},假時間:{...ok,at:1},多一個:{...ok,z:1}}))t('留言格式 '+name,await gu(c,A,C,v),401);
 t('別人不能刪',await gu(b,A,C,null),401);t('田主可以刪',await gu(a,A,C,null),204);await gu(c,A,C,ok);t('自己也能刪',await gu(c,A,C,null),204);t('清空留言簿',await put(a,'world/guest',null),401);
 /* 30 天沒上線，田才能讓人；c 剛剛有走動 */
 await put(c,'world/people/'+C,{...pe,r:'afu'});const q=await su();t('新鄰居',await open(q,'@鄰居','鄰居',h('5')),204);t('田主還常來，不能拿走',await pat(q,claim('@鄰居',4)),401);t('太久沒來的可以',await pat(q,claim('@鄰居',9)),204);t('田換人了',(await get(q,'world/plots/f9'))[1],'@鄰居');t('讓給別人以後馬上再搶不行',await pat(c,{'plots/f9':C,[`farms/${C}/p`]:9}),401);}
/* 換角色：r 一定要有；等級分開存在 帳號_角色，只有自己能寫。這裡 a 是馬馬、c 是阿甫、e 還沒加入 */
const ro=(a,k,r)=>put(a,'world/people/'+k,{...pe,r});
t('扮成別人',await ro(a,'@馬馬','lulu'),204);t('讀回角色',(await get(c,'world/people/@馬馬'))[1].r,'lulu');t('一定要寫角色',await put(a,'world/people/@馬馬',{...pe,r:null}),401);t('角色沒有被清掉',(await get(c,'world/people/@馬馬'))[1].r,'lulu');
for(const r of['bob','','lulu ','LULU','lulu_mama',3,true,{x:1}])t('亂寫的角色 '+JSON.stringify(r),await ro(a,'@馬馬',r),401);t('替別人換角色',await ro(c,'@馬馬','lulu'),401);
const l0={x:60,a:1,b:1,c:0};
for(const k of['kucha','gage','alu','zirou','ange','huajiang','lulu','guagua','jincheng','afu'])t('馬馬練 '+k,await nd(a,'@馬馬_'+k,l0),204);
t('LuLu 的等級沒有被動到',(await get(a,'world/levels/@lulu_lulu'))[1],null);t('馬馬練馬馬的沒有被動到',(await get(a,'world/levels/@馬馬_mama'))[1].x,3800);
t('別人寫我的',await nd(c,'@馬馬_lulu',{...l0,x:99}),401);t('別人用自己的名字當角色寫我的',await nd(c,'@馬馬_afu',{...l0,x:99}),401);t('自己的也寫得到',await nd(c,'@阿甫_mama',l0),204);t('還沒加入的人',await nd(e,'@馬馬_lulu',{...l0,x:99}),401);t('匿名寫',await nd(null,'@馬馬_lulu',{...l0,x:99}),401);
for(const k of['mama','lulu','mama_lulu','@馬馬','@馬馬_bob','@馬馬_','_lulu','@馬馬_lulu_afu','@馬馬_mama_lulu','@馬馬lulu','@馬馬_LULU','@lulu_lulu','bob','x@馬馬_lulu','@馬馬__lulu','@馬_lulu','@馬馬馬_lulu'])t('亂寫的代號 '+k,await nd(a,k,l0),401);
t('角色經驗倒退',await nd(a,'@馬馬_lulu',{x:59,a:0,b:0,c:0}),401);t('角色加點超過',await nd(a,'@馬馬_lulu',{x:60,a:2,b:1,c:0}),401);t('角色單項超過',await nd(a,'@馬馬_lulu',{x:9999,a:20,b:0,c:0}),401);t('角色含靈巧超過',await nd(a,'@馬馬_lulu',{x:9999,a:5,b:5,c:5,d:5}),401);t('角色滿級',await nd(a,'@馬馬_lulu',{x:3800,a:15,b:0,c:0,d:4}),204);t('刪掉角色等級',await nd(a,'@馬馬_lulu',null),401);t('多餘欄位',await nd(a,'@馬馬_lulu',{x:3800,a:0,b:0,c:0,r:'lulu'}),401);
/* 坐船：b 是船號、號碼牌、船頭方向；湖和對岸在東邊，x 最大到 2240、y 最大到 1856；1728、1216 是地圖變大以前的 */
const bo=(a,k,o)=>put(a,'world/people/'+k,{x:1300,y:780,d:2,on:true,s:1,at:N,r:'mama',...o});
for(const b of['01','01a','112p','0999','1999p'])t('坐船 '+b,await bo(a,'@馬馬',{b}),204);t('讀回船號',(await get(c,'world/people/@馬馬'))[1].b,'1999p');t('坐船又扮成別人',await bo(a,'@馬馬',{b:'02',r:'lulu',e:'~egg.1abd'}),204);
for(const b of['','2','21','0','00','00a','01q','01A','01aa','01000','1 1','x01','01a ',1,true,{n:0}])t('亂寫的船號 '+JSON.stringify(b),await bo(a,'@馬馬',{b}),401);
t('替別人坐船',await bo(c,'@馬馬',{b:'01'}),401);t('還沒加入就坐船',await bo(e,'@馬馬',{b:'01'}),401);t('湖的最東邊',await bo(a,'@馬馬',{x:1728,b:'01a'}),204);t('超出地圖東邊',await bo(a,'@馬馬',{x:2241}),401);t('超出地圖南邊',await bo(a,'@馬馬',{y:1857}),401);t('地圖的角落',await bo(a,'@馬馬',{x:2240,y:1856}),204);
for(const f of['0112zz','130000','00zzzz'])t('空船的字條 '+f,await bo(a,'@馬馬',{f}),204);for(const f of['0412zz','2112zz','01','0112zzz','0112ZZ',12,''])t('字條亂填 '+f,await bo(a,'@馬馬',{f}),401);t('替別人留字條',await bo(c,'@馬馬',{f:'0112zz'}),401);t('船長也能帶著字條',await bo(a,'@馬馬',{b:'01a',f:'0112zz'}),204);
t('家具不能放湖上',await put(a,'world/items/sofa',{...it,x:60}),401);
t('下船就沒有船號',await bo(a,'@馬馬',{x:576,y:384}),204);t('船號清掉了',(await get(c,'world/people/@馬馬'))[1].b,undefined);
/* 規則只能用官方文件列出的方法，本機伺服器連不存在的 JS 方法也會照跑，所以在這裡擋 */
{const ok=['child','parent','val','exists','hasChild','hasChildren','isString','isNumber','isBoolean','getPriority','matches','contains','beginsWith','endsWith','replace','toLowerCase','toUpperCase'],all=[];(function walk(o){for(const k in o)typeof o[k]==='string'?all.push(o[k]):walk(o[k])})(JSON.parse(fs.readFileSync(path.join(__dirname,'../tools/rules.json'),'utf8')));
t('只用官方的方法',all.flatMap(s=>[...s.replace(/\/\^.*?\$\//g,'/x/').matchAll(/\.(\w+)(\()?/g)]).filter(m=>m[2]?!ok.includes(m[1]):!['length','uid'].includes(m[1])).map(m=>m[0]).join(),'')}
/* 真的 Firebase 不能拿 null 去加，試玩伺服器卻可以；所以另外檢查：不存在的欄位不能被讀出來 */
{const rule=new Function('newData','data','return '+JSON.parse(fs.readFileSync(path.join(__dirname,'../tools/rules.json'),'utf8')).rules.world.levels.$k['.validate']),snap=o=>({exists:()=>o!==null,hasChildren:a=>a.every(k=>k in o),child:k=>({exists:()=>k in o,val(){if(!(k in o))throw Error('讀了不存在的 '+k);return o[k]}})}),run=v=>{try{return rule(snap(v),snap(null))}catch(e){return e.message}};
t('規則不會拿空的去加',run({x:60,a:1,b:1,c:0}),true);t('規則有算靈巧',run({x:60,a:1,b:1,c:0,d:1}),false)}
t('原有家具換色',await put(a,'world/items/tv',{...it,c:3}),204);t('原有家具收起來',await put(c,'world/items/tv',{...it,by:'@阿甫',c:3,gone:true}),204);t('沒這顏色',await put(a,'world/items/tv',{...it,c:8}),401);
t('從倉庫拿出來',await put(a,'world/items/tv',{...it,c:3,gone:false}),204);t('換色記號',await put(a,'world/items/tv',{...it,px:0,py:0,c:4}),204);t('恢復原色',await put(a,'world/items/tv',{...it,px:0,py:0}),204);t('買來換色用',await pat(a,{'wallet/@馬馬':{c:140,d:D},'made/mdye':mk}),204);t('主人換色',await pat(a,{'wallet/@馬馬':{c:120,d:D},'made/mdye':{...mk,c:2}}),204);t('別人不能換色',await put(c,'world/made/mdye',{...mk,c:4,by:'@阿甫'}),401);
t('跟物品聊天',await put(c,'world/people/@阿甫',{x:300,y:700,d:0,on:true,s:1,r:'afu',e:'mabcdefgh1234.0ab',at:N}),204);t('第三招',await put(c,'world/people/@阿甫',{x:300,y:700,d:0,on:true,s:1,r:'afu',q:9992,at:N}),204);
t('藥水',await pat(a,{'wallet/@馬馬':{c:100,d:D,h:2,p:1}}),204);t('藥水太多',await pat(a,{'wallet/@馬馬':{c:100,d:D,h:10}}),401);t('藥水半瓶',await pat(a,{'wallet/@馬馬':{c:100,d:D,p:.5}}),401);
const ld=(a,id,x,y,by,t=1)=>pat(a,{['land/'+id]:{x,y,t,by,at:N}});
t('蓋房子',await ld(a,'5_82',5,82,'@馬馬'),204);t('主人改',await ld(a,'5_82',5,82,'@馬馬',2),204);t('改別人的',await ld(c,'5_82',5,82,'@阿甫'),401);t('拆別人的',await pat(c,{'land/5_82':null}),401);t('冒名蓋',await ld(c,'6_82',6,82,'@馬馬'),401);t('蓋在草地外',await ld(a,'5_45',5,45,'@馬馬'),401);t('蓋出地圖',await ld(a,'41_82',41,82,'@馬馬'),401);
for(const[x,y]of[[1,78],[40,114],[110,20],[135,45],[120,30]]){t(`可以蓋在 ${x},${y}`,await ld(a,x+'_'+y,x,y,'@馬馬'),204);t('拆掉',await pat(a,{['land/'+x+'_'+y]:null}),204)}
for(const[x,y]of[[1,45],[1,46],[40,74],[20,60],[0,50],[41,60],[20,75],[20,76],[20,77],[41,90],[20,115],[80,40],[109,30],[136,30],[120,19],[120,46],[120,60],[120,90],[62,70],[70,36],[20,20],[20.5,90],[20,90.5]])t(`不能蓋在 ${x},${y}`,await ld(a,x+'_'+y,x,y,'@馬馬'),401);
t('格子不符',await ld(a,'7_82',8,82,'@馬馬'),401);t('未加入蓋',await ld(e,'9_82',9,82,'@馬馬'),401);t('主人拆',await pat(a,{'land/5_82':null}),204);{const many=(k,n=60,more={})=>({['wallet/'+k]:{c:50,d:D},...Object.fromEntries(Array.from({length:n},(_,i)=>{const x=1+i%40,y=92+(i/40|0);return['land/'+x+'_'+y,{x,y,t:i%10,by:k,at:N}]})),...more});
t('一次蓋 60 格',await pat(a,many('@馬馬')),204);t('60 格都在',Object.values((await get(a,'world/land'))[1]).filter(q=>q.by==='@馬馬').length,60);t('有一格是別人的就全部不算',await pat(c,{...many('@阿甫',1),'land/9_102':{x:9,y:102,t:1,by:'@阿甫',at:N}}),401);t('沒有蓋到一半',(await get(a,'world/land/9_102'))[1],null);t('代號太大',await ld(a,'9_103',9,103,'@馬馬',40),401);t('一次拆 60 格',await pat(a,Object.fromEntries(Object.entries(many('@馬馬')).map(([k,v])=>[k,k.startsWith('land')?null:v]))),204);t('都拆掉了',Object.keys((await get(a,'world/land'))[1]).join(),'3_50')}
/* 門牌：只有門可以有 */
{const pl=(a,s,t=20,by='@馬馬')=>pat(a,{'land/6_84':{x:6,y:84,t,by,at:N,s}});
t('掛門牌',await pl(a,'阿明的家'),204);t('讀回門牌',(await get(a,'world/land/6_84'))[1].s,'阿明的家');t('改門牌',await pl(a,'字'.repeat(10),29),204);t('門牌太長',await pl(a,'字'.repeat(11)),401);t('空的門牌',await pl(a,''),401);t('門牌不是字',await pl(a,5),401);t('門牌是物件',await pl(a,{a:'x'}),401);
for(const q of[0,9,10,17,19,30,38,39])t('不是門不能有門牌 '+q,await pl(a,'家',q),401);t('改別人的門牌',await pl(c,'阿甫的家',20,'@阿甫'),401);t('冒名改門牌',await pl(c,'x'),401);t('沒登入改門牌',await pat({t:''},{'land/6_84':{x:6,y:84,t:20,by:'@馬馬',at:N,s:'x'}}),401);t('拿掉門牌',await ld(a,'6_84',6,84,'@馬馬',20),204);t('拿掉了',(await get(a,'world/land/6_84'))[1].s,undefined);
/* 背包：收的時候一定要同時拆掉自己的房子，拿出來的時候一定要真的有 */
const bag={o:'6_84',w:2,h:2,c:'k_0D',at:N},B1='bags/@馬馬/b1',cut={'land/6_84':null},back=()=>ld(a,'6_84',6,84,'@馬馬',20),stow=(v,id=B1,more=cut,who=a)=>pat(who,{[id]:v,...more});
t('沒拆房子不能收',await stow(bag,B1,{}),401);t('房子不存在不能收',await stow({...bag,o:'7_84'},B1,{...cut,'land/7_84':null}),401);t('收別人的房子',await stow(bag,'bags/@阿甫/b1',cut,c),401);t('放進別人的背包',await stow(bag,'bags/@阿甫/b1'),401);t('別人放進我的背包',await stow(bag,B1,{},c),401);t('未加入',await stow(bag,B1,{},e),401);t('沒登入',await stow(bag,B1,cut,{t:''}),401);
const{o:_o,...noO}=bag,{at:_a,...noAt}=bag;for(const[name,v]of Object.entries({'格數不符':{...bag,c:'k_0'},'代號不對':{...bag,c:'k_0E'},'有空白':{...bag,c:'k_ 0'},'不是字':{...bag,c:1234},'太寬':{...bag,w:41,h:1,c:'0'.repeat(41)},'太多格':{...bag,w:25,h:25,c:'0'.repeat(625)},'小數':{...bag,w:1.6,h:2.5},'零':{...bag,w:0,h:0,c:''},'寬是字':{...bag,w:'2'},'名字太長':{...bag,n:'字'.repeat(11)},'名字是空的':{...bag,n:''},'名字不是字':{...bag,n:{a:1}},'門牌太長':{...bag,s:{d0:'字'.repeat(11)}},'門牌的鍵不對':{...bag,s:{x0:'家'}},'門牌不是物件':{...bag,s:'家'},'假時間':{...bag,at:1},'多餘欄位':{...bag,z:1},'少了原本的位置':noO,'少了時間':noAt,'位置亂寫':{...bag,o:'6_84/by'},'只有字':'房子'}))t('背包格式：'+name,await stow(v),401);
for(const id of['b10','b','c1','1','bx'])t('背包代號 '+id,await stow(bag,'bags/@馬馬/'+id),401);t('都沒有收進去，房子還在',(await get(a,'world/land/6_84'))[1].t+' '+(await get(a,'world/bags'))[1],'20 null');
t('收進背包',await stow({...bag,n:'字'.repeat(10),s:{d0:'阿明的家'}}),204);t('房子拆了、背包有了',(await get(a,'world/land/6_84'))[1]+' '+(await get(a,'world/bags/@馬馬/b1'))[1].s.d0,'null 阿明的家');t('登入的人讀得到',(await get(c,'world/bags/@馬馬/b1'))[0],200);t('同一棟不能收第二次',await stow(bag,'bags/@馬馬/b2'),401);await back();t('不能蓋掉背包裡的',await stow(bag),401);t('不能只改背包',await pat(a,{[B1+'/n']:'新'}),401);t('整個背包不能一次改',await put(a,'world/bags/@馬馬',null),401);t('清空大家的背包',await put(a,'world/bags',null),401);t('刪別人的',await pat(c,{[B1]:null}),401);t('沒登入刪',await pat({t:''},{[B1]:null}),401);
const out={'land/8_84':{x:8,y:84,t:20,by:'@馬馬',at:N,s:'阿明的家'},[B1]:null};t('有一格蓋不了，背包就還在',await pat(a,{...out,'land/8_45':{x:8,y:45,t:0,by:'@馬馬',at:N}}),401);t('還在',(await get(a,'world/bags/@馬馬/b1'))[1].w,2);t('拿出來蓋',await pat(a,out),204);t('同一棟不能蓋兩次',await pat(a,{'land/9_84':{x:9,y:84,t:20,by:'@馬馬',at:N},[B1]:null}),401);t('沒有多一棟',(await get(a,'world/land/9_84'))[1],null);
/* 最大的一棟：120 格，連空格 600 */
const big=Array.from({length:120},(_,i)=>[1+i%24,80+(i/24|0)]),own=v=>Object.fromEntries(big.map(([x,y])=>[`land/${x}_${y}`,v&&{x,y,t:20,by:'@馬馬',at:N,s:'字'.repeat(10)}]));t('一次蓋 120 格',await pat(a,own(true)),204);
t('一次收 120 格',await pat(a,{...own(null),'wallet/@馬馬':{c:50,d:D},'bags/@馬馬/b9':{o:'1_80',n:'字'.repeat(10),w:24,h:25,c:'k'.repeat(120)+'_'.repeat(480),s:Object.fromEntries(big.map((_,i)=>['d'+i,'字'.repeat(10)])),at:N}}),204);t('一次拿出來 120 格',await pat(a,{...own(true),'bags/@馬馬/b9':null}),204);await pat(a,{...own(null),...cut,'land/8_84':null});t('都收乾淨了',Object.keys((await get(a,'world/land'))[1]).join()+(await get(a,'world/bags'))[1],'3_50null')}
/* 換過房間密碼：以前登入的裝置要用新的再登入一次。改版前登入過的裝置看得到，但是不能用舊代號出現 */
{const back=async r=>{const j=await(await fetch(B+'/auth/token',{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:r})})).json();return{t:j.id_token,u:j.user_id}},u=await back('rcode'),o=await back('rold');
t('房間密碼換掉就看不到',(await get(u,'world'))[0],401);t('也查不到帳號',(await get(u,'world/names/@馬馬'))[0],401);t('用新的再登入就好',await log(u,'@阿甫',h('0')),204);t('又看得到了',(await get(u,'world'))[0],200);t('舊裝置不能用舊代號出現',await put(o,'world/people/mama',pe),401)}
/* 改版前留下的東西（伺服器一開始就有）：看得到、搬得動、收得起來，但是不能刪掉、改成自己的，也不能再用舊代號 */
{const old={t:'sofa',c:1,k:'mama',x:5,y:5,px:5,py:5,by:'@阿甫',at:N};t('舊家具還在',(await get(a,'world/made/mold1'))[1].k,'mama');t('大家都能搬舊家具',await put(c,'world/made/mold1',{...old,x:6}),204);t('大家都能收起來',await put(c,'world/made/mold1',{...old,gone:true}),204);t('再拿出來',await put(a,'world/made/mold1',{...old,by:'@馬馬',gone:false}),204);
t('不能刪舊家具',await put(a,'world/made/mold1',null),401);t('不能變成自己的',await put(a,'world/made/mold1',{...old,k:'@馬馬',by:'@馬馬'}),401);t('舊家具不能亂填',await put(a,'world/made/mold1',{...old,by:'@馬馬',gone:'x'}),401);t('帳號買的不能收起來',await put(a,'world/made/mdye',{...mk,c:2,gone:true}),401);t('不能用舊代號買',await put(a,'world/made/mold2',{...mk,k:'mama'}),401);
t('舊房子不能拆',await pat(a,{'land/3_50':null}),401);t('舊字條不能撕',await put(a,'world/notes/nold1',null),401);t('舊錢包不能領',await pat(a,{'wallet/mama':{c:1,d:D}}),401);t('舊等級不能寫',await nd(a,'mama',{x:99,a:0,b:0,c:0}),401);t('舊代號不能走動',await put(a,'world/people/mama',pe),401);
for(const[k,p]of[['mama','1234'],['mama',pin1],['@mama','1234']])t('舊密碼不能登入 '+k,await log(e,k,p),401);}
for(const[x,y]of[[20,100],[40,114],[110,20],[135,45]]){t(`家具可以放 ${x},${y}`,await put(a,'world/items/tv',{...it,x,y,px:x,py:y}),204);t('字條也可以',await put(a,'world/notes/nmap1',{k:'@馬馬',text:'嗨',x,y,at:N}),204)}
for(const[x,y]of[[20,115],[42,60],[80,40],[109,30],[136,30],[120,19],[120,46]])t(`家具不能放 ${x},${y}`,await put(a,'world/items/tv',{...it,x,y}),401),t(`也不能從那裡搬來 ${x},${y}`,await put(a,'world/items/tv',{...it,px:x,py:y}),401);
t('對岸的字條',await put(a,'world/notes/nmap2',{k:'@馬馬',text:'嗨',x:120,y:56,at:N}),204);t('地圖外的字條',await put(a,'world/notes/nmap3',{k:'@馬馬',text:'嗨',x:140,y:56,at:N}),401);
t('家具放新地',await put(a,'world/items/tv',{...it,y:60,py:60}),204);
/* 禮物：只能用自己的名字送給有帳號的人，送出去不能改，只有收的人能拿走 */
{const G={t:'guabao',k:'@馬馬',at:N},at=(k,id)=>`world/gifts/${k}/${id}`,x=await su();
t('送禮',await put(a,at('@阿甫','g0'),G),204);t('大家看得到',(await get(c,at('@阿甫','g0')))[1].k,'@馬馬');t('最後一格',await put(a,at('@阿甫','g19'),G),204);
for(const id of['g20','g','g01','m1','g1a','g99'])t('只有二十格 '+id,await put(a,at('@阿甫',id),G),401);
t('不能冒名',await put(a,at('@阿甫','g1'),{...G,k:'@阿甫'}),401);t('不能送給自己',await put(a,at('@馬馬','g1'),G),401);t('沒有這個帳號',await put(a,at('@沒有這個人','g1'),G),401);t('舊代號不能收',await put(a,at('mama','g1'),G),401);
t('沒登入不能送',await put(null,at('@阿甫','g1'),G),401);t('沒加入不能送',await put(x,at('@阿甫','g1'),G),401);t('沒登入不能拿',await put(null,at('@阿甫','g0'),null),401);
for(const[name,v]of[['沒有哪一樣',{k:'@馬馬',at:N}],['沒有誰送的',{t:'guabao',at:N}],['沒有時間',{t:'guabao',k:'@馬馬'}],['時間亂寫',{...G,at:5}],['代號有大寫',{...G,t:'Guabao'}],['代號太長',{...G,t:'a'.repeat(13)}],['代號不是字',{...G,t:5}],['多寫東西',{...G,text:'嗨'}],['只是一句話','嗨']])t('格式不對：'+name,await put(a,at('@阿甫','g1'),v),401);
t('不能改自己送的',await put(a,at('@阿甫','g0'),{...G,t:'mochi'}),401);t('送的人不能拿回來',await put(a,at('@阿甫','g0'),null),401);t('收的人也不能改',await put(c,at('@阿甫','g0'),{...G,k:'@阿甫'}),401);t('不能一次清空別人的',await put(a,'world/gifts/@阿甫',null),401);
const home={t:'guabao',c:0,k:'@阿甫',x:20,y:20,px:20,py:20,by:'@阿甫',at:N};t('收的人帶回民宿，同時拿走',await pat(c,{'made/mgift1':home,'gifts/@阿甫/g0':null}),204);t('同一份不能再放一次',await pat(c,{'made/mgift2':home,'gifts/@阿甫/g0':null}),401);t('沒有多出來',(await get(c,'world/made/mgift2'))[1],null);
t('收的人可以吃掉',await put(c,at('@阿甫','g19'),null),204);t('空出來又能送',await put(a,at('@阿甫','g0'),G),204);t('付錢和送出一起',await pat(a,{'wallet/@馬馬':{c:70,d:D},'gifts/@阿甫/g2':G}),204);t('格子有人放了就連錢也不扣',await pat(a,{'wallet/@馬馬':{c:40,d:D},'gifts/@阿甫/g2':G}),401);t('錢還在',(await get(a,'world/wallet/@馬馬'))[1].c,70)}
/* 帶回民宿的食物：19 個代號，家具和禮物都用同一個。只有主人能吃掉（刪掉） */
{const all='egg tofu douhua shroom kingshroom soup blacktea milktea teacake latte cocoa cinnamon cheesecake quiche mochi fishsoup eelstick teaice guabao'.split(' '),dish=(t,k,x=20)=>({t,c:0,k,x,y:20,px:x,py:20,by:k,at:N});
for(const q of all){t('帶回民宿 '+q,await pat(a,{['made/mfood'+q]:dish(q,'@馬馬'),'wallet/@馬馬':{c:50,d:D}}),204);t('送 '+q,await put(a,'world/gifts/@阿甫/g9',{t:q,k:'@馬馬',at:N}),204);t('收下 '+q,await put(c,'world/gifts/@阿甫/g9',null),204);t('別人不能吃 '+q,await put(c,'world/made/mfood'+q,null),401);t('自己吃掉 '+q,await put(a,'world/made/mfood'+q,null),204)}}
/* 線上派對：訊息和拿走自己的食物一次寫入。代號最長 24 個字；夾了別人的食物就整筆不算 */
{const food=k=>({t:'egg',c:0,k,x:20,y:20,px:20,py:20,by:k,at:N}),say=(k,text='在客廳辦派對！')=>({k,text,at:N}),id='cpartymy3t4er4ikabcdefgh',eat=Object.fromEntries([...'12345678'].map(i=>['made/mpty'+i,null]));
for(const i of'12345678')await put(a,'world/made/mpty'+i,food('@馬馬'));await put(c,'world/made/mpty9',food('@阿甫'));t('代號 24 個字',id.length,24);
t('夾了別人的食物',await pat(a,{...eat,'made/mpty9':null,['chat/'+id]:say('@馬馬')}),401);t('整筆都沒寫',[(await get(a,'world/chat/'+id))[1],(await get(a,'world/made/mpty1'))[1]?.t,(await get(a,'world/made/mpty9'))[1]?.t].join(),',egg,egg');
t('用別人的名字辦',await pat(a,{...eat,['chat/'+id]:say('@阿甫')}),401);t('開始派對',await pat(a,{...eat,['chat/'+id]:say('@馬馬')}),204);t('食物拿走了',(await get(a,'world/made/mpty8'))[1],null);t('大家看得到',(await get(c,'world/chat/'+id))[1].k,'@馬馬');t('時間是伺服器的',typeof(await get(c,'world/chat/'+id))[1].at,'number');
t('別人加菜',await pat(c,{'made/mpty9':null,'chat/cpartymy3t4er4zz9':say('@阿甫','派對加菜！')}),204);t('別人不能改派對',await put(c,'world/chat/'+id,say('@阿甫')),401);t('代號 25 個字不行',await pat(a,{['chat/'+id+'i']:say('@馬馬')}),401);t('自己填時間不行',await pat(a,{'chat/cpartymy3t4er5zza':{k:'@馬馬',text:'x',at:9e12}}),401);t('81 個字不行',await pat(a,{'chat/cpartymy3t4er5zza':say('@馬馬','字'.repeat(81))}),401)}
/* 憑證過期後自動換新 */
const w=await(await fetch(B+'/auth/token',{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:a.r})})).json();t('換憑證',(await get({t:w.id_token},'world'))[0],200);
for(const f of['','index.html','css/style.css','js/core/base.js','images/pixel/lulu.png'])t('打得開 '+f,(await fetch(B+'/'+f)).status,200);
await quick;console.log(`規則 ${n-bad}/${n} 通過`);process.exitCode=bad?1:0})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.kill());
