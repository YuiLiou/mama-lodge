'use strict';
/* ───────── 公共頻道 ───────── 留最近 60 則，更舊的在有人說話時順便清掉 */
const KEEP=60,known=new Set();let readAt=store.get().read||0;
const talks=()=>Object.entries(W.chat).filter(([,o])=>o&&isWho(o.k)&&typeof o.text==='string').sort((a,b)=>a[1].at-b[1].at);
function heard(id){const o=id&&W.chat[id];
 if(!id){for(const[i,q]of talks().slice(-3))if(!known.has(i)&&srv()-q.at<6e5)fresh.set(i,Date.now()+STAY);for(const i in W.chat)known.add(i)} /* 剛進來或重新連上：補看最近幾句 */
 else if(o&&isWho(o.k)&&typeof o.text==='string'&&!known.has(id)){known.add(id);fresh.set(id,Date.now()+STAY);stopTalk(o.k);if(P[o.k]&&here(o.k))say(o.k,o.text,3+o.text.length*.1)}
 log()}
/* 畫面左下角直接顯示最近 4 句（手機 3 句），每句留 15 秒；點一下打開頻道 */
const STAY=15000,fresh=new Map();let lately='';
function chatLines(){const e=$('ticker'),now=Date.now(),a=talks().filter(([i])=>fresh.get(i)>now).slice(touch?-3:-4),id=a.map(q=>q[0]).join();
 e.hidden=!a.length||!playing||!!C||open();e.classList.toggle('touch',touch);if(id===lately)return;lately=id;e.replaceChildren(...a.map(([,o])=>el('span',{},el('b',{textContent:nick(o.k)}),'：'+o.text)))}
setInterval(()=>{if(open())for(const[i,t]of fresh)fresh.set(i,t+1000);for(const[i,t]of fresh)if(t<Date.now())fresh.delete(i);chatLines()},1000); /* 開著視窗看不到，先不計時 */
function log(){partySync();chatLines();const a=talks();if($('chat').open){const e=$('log'),end=e.scrollHeight-e.scrollTop-e.clientHeight<60;e.textContent='';
  if(!a.length)e.append(el('li',{textContent:'還沒有人說話，來說第一句吧。'}));
  for(const[id,o]of a.slice(-KEEP)){const i=new Image;i.src=FACE[roleOf(o.k)].src;i.alt='';i.className='px';const l=el('li',{},i,el('div',{},el('b',{textContent:nick(o.k)}),el('small',{textContent:ago(o.at)}),el('br'),o.text));if(o.k===me&&!partyOf(id))l.append(el('button',{type:'button',onclick:()=>unsay(id)},'收回'));e.append(l)}
  if(end)e.scrollTop=e.scrollHeight;const t=a.length?a.at(-1)[1].at:0;if(t>readAt){readAt=t;store.set({read:t})}}
 const n=a.filter(([,o])=>o.k!==me&&o.at>readAt).length,i=$('chatBtn').firstElementChild;i.hidden=!n;i.textContent=n>99?'99+':n;$('chatBtn').setAttribute('aria-label',n?`公共頻道，${n} 則新訊息`:'公共頻道')}
function showChat(){if(!playing||C||open())return;show('chat');log();$('log').scrollTop=1e9;$('chatText').focus()}
$('chatBtn').onclick=$('ticker').onclick=showChat;
/* 在頻道說一句，回傳有沒有送出 */
async function chatSend(text){const id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),old=srv()-39e5,map={['chat/'+id]:{k:me,text,at:NOW}};
 talks().slice(0,-KEEP).forEach(([q,o])=>{if(o.at<old)map['chat/'+q]=null});W.chat[id]={k:me,text,at:srv()};heard(id);$('log').scrollTop=1e9;
 try{await commit(map);return true}catch{delete W.chat[id];log();hush(me);toast('沒有送出，請再試一次');return false}}
$('chatForm').onsubmit=async e=>{e.preventDefault();const i=$('chatText'),text=i.value.trim();if(!text)return;i.value='';if(!await chatSend(text)&&!i.value)i.value=text};
async function unsay(id){const o=W.chat[id];delete W.chat[id];log();try{await put('world/chat/'+id,null)}catch{W.chat[id]=o;log();toast('沒有收回，請再試一次')}}
/* 手機鍵盤跳出來時，把對話視窗縮到鍵盤上方 */
if(window.visualViewport){const v=visualViewport,fit=()=>{const d=document.documentElement.style;d.setProperty('--vh',v.height+'px');d.setProperty('--vt',v.offsetTop+'px');if($('chat').open)$('log').scrollTop=1e9};v.addEventListener('resize',fit);v.addEventListener('scroll',fit);fit()}
