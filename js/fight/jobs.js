'use strict';
/* ───────── 職業 ─────────
   職業跟著「角色」走：這裡的函式都收角色代號（lulu、gage……），不是人。查某個人的要寫 jobOf(roleOf(人))。
   只決定普通攻擊和招式的分類；三招的內容在 abilities.js、moves.js。改了數字要跑 npm run balance -- skills

   n 名稱、info 一句話介紹、arms 武器、hit 普通攻擊的名字（按鈕和加點說明都用它）
   guard 被咬時受傷的倍率：近戰要貼近史萊姆，所以比較耐打
   use 傷害看哪項能力（0 智力、1 力量）、dmg 傷害倍率：一下是（5＋能力）×dmg
   wait 兩下之間幾秒、reach 打多遠（遠距是瞄得到多遠；16 是一格）
   近戰：手短，所以每秒的傷害比遠距高很多。blow 是打中的手感：[數字多大, 史萊姆退幾點, 噴幾個碎片]，越重的武器越大，不影響傷害（見 blowOf）
   近戰：arc 面前多寬，1 是正前方一條線、0 是前面半圈、負的連旁邊後面一點也打得到（貼身 15 以內不管方向）
   遠距：far、fly 最多飛多遠、speed 飛多快、shot 飛出去的樣子
   pose 揮武器的動作：t 幾秒、turn 轉的角度（一半）、stab 往前刺多遠
   tone 圓鈕的底色、kinds 招式的類別：[名稱, 顏色] */
const JOB={
 mage:{n:'法師',info:'站得遠遠的丟魔法彈，靠腦袋打架。',arms:'魔杖',hit:'魔法彈',use:0,dmg:1,guard:1,wait:.95,reach:85,far:true,fly:126,speed:230,shot:'orb',pose:{t:.22,turn:1.25},tone:'#46327f',
  kinds:{area:['範圍魔法','#c39bff'],trick:['幻術','#8fc4ff'],burst:['爆發魔法','#ff8fa8']}},
 rogue:{n:'俠盜',info:'匕首又輕又快，貼近了連續刺。',arms:'匕首',hit:'匕首',use:1,dmg:.95,guard:.9,wait:.26,reach:28,arc:.5,blow:[12,9,5],pose:{t:.16,stab:11},tone:'#1d5647',
  kinds:{mask:['偽裝','#8fe0c0'],boost:['強化','#ffb0d2'],clone:['分身','#ffd98a']}},
 sword:{n:'劍士',info:'拿劍站在最前面，一下一下砍得很扎實。',arms:'長劍',hit:'揮劍',use:1,dmg:1.5,guard:.7,wait:.4,reach:34,arc:.35,blow:[15,12,7],pose:{t:.22,turn:1.25},tone:'#70302b',
  kinds:{cut:['斬擊','#ffb27a'],guard:['防守','#b9d2ee'],counter:['反擊','#ff948a']}},
 bow:{n:'弓箭手',info:'躲得遠遠的射箭，一箭比較輕。',arms:'弓箭',hit:'射箭',use:1,dmg:.84,guard:.85,wait:.7,reach:85,far:true,fly:135,speed:320,shot:'arrow',pose:{t:.3},tone:'#48561c',
  kinds:{volley:['連射','#d5ea7a'],trap:['陷阱','#a9d8ff'],snipe:['狙擊','#ff9d8a']}},
 nurse:{n:'護士',info:'抱著一支大針筒打怪，也會幫大家補血。',arms:'大針筒',hit:'大針筒',use:1,dmg:1.75,guard:.9,wait:.5,reach:36,arc:.6,blow:[16,13,8],pose:{t:.24,stab:10},tone:'#17595e',
  kinds:{heal:['治療','#9cf0a0'],jab:['打針','#a6e6f5']}},
 pirate:{n:'海盜',info:'彎刀揮得慢，但是一刀掃過一大片。',arms:'彎刀',hit:'彎刀',use:1,dmg:1.68,guard:.5,wait:.6,reach:40,arc:-.2,blow:[17,14,9],pose:{t:.3,turn:1.9},tone:'#214579',
  kinds:{cannon:['砲擊','#ffb57a'],order:['船長號令','#ffe08a'],storm:['風暴','#9fd8ff']}}
};
/* 每個角色：[職業, 第一招的類別, 第二招, 第三招, 飛出去的樣子（和職業不同才寫）] */
const ROLE_JOB={
 lulu:['mage','area','trick','burst'],gage:['mage','area','trick','burst','paper'],
 zirou:['rogue','mask','boost','clone'],
 alu:['sword','cut','guard','cut'],jincheng:['sword','counter','guard','counter'],
 kucha:['bow','trap','volley','trap'],afu:['bow','volley','trap','snipe'],
 ange:['nurse','heal','jab','heal'],
 mama:['pirate','order','order','cannon'],huajiang:['pirate','cannon','cannon','order'],guagua:['pirate','storm','storm','storm']
};
const jobOf=role=>JOB[ROLE_JOB[role][0]];
/* 和同職業的人不一樣耐打的角色：馬馬三招都不能擋史萊姆，前兩招也不會打痛，所以身體最硬；呱呱打得最痛，本來就一碰就倒 */
const ROLE_GUARD={mama:.25,guagua:.85},guardOf=role=>ROLE_GUARD[role]??jobOf(role).guard;
/* 打中一下的手感，strike 用。TAP 是平常的（遠距和招式），近戰的普通攻擊看職業的 blow。
   史萊姆只是晃出去再回來（0.25 秒），d 是牠離我多遠：最多退到武器的邊緣，下一刀才不會揮空。減少動態效果時不多退 */
const TAP={size:11,push:7,bits:4},blowOf=(job,d)=>job.blow?{size:job.blow[0],push:REDUCED?TAP.push:clamp(job.reach-d,TAP.push,job.blow[1]),bits:job.blow[2]}:TAP;
/* 某個角色的第幾招屬於哪一類：{id 代號, n 名稱, c 顏色} */
const skillKind=(role,slot)=>{const id=ROLE_JOB[role][slot+1],[n,c]=jobOf(role).kinds[id];return{id,n,c}};

/* ───────── 圖 ───────── 用字排出來，一個字一格，「.」是空的 */
const JOB_INK={k:INK,w:'#fff',s:'#dfe5ec',g:'#9fb0c4',d:'#6b452e',b:'#b07a42',y:'#f0c96d',r:'#e0404c',p:'#a06bff',P:'#6a3fd0',G:'#3f9a7c',D:'#2a6a56',N:'#35568f',l:'#8ee88a',e:'#e9fbff'};
const jobArt=(rows,ink=JOB_INK)=>{const[c,g]=mk(rows[0].length,rows.length),r=rect(g);rows.forEach((s,y)=>[...s].forEach((q,x)=>{if(ink[q])r(x,y,1,1,ink[q])}));return c};
const JOB_ICON={
 mage:['.........kkkk...','........kpPPk...','.......kppkk....','......kpppk.....','.....kppppPk....','.....kpyppPk....','....kppppppPk...','....kpppypPPk...','...kpppppppPPk..','...kyyyyyyyyyk..','...kyyyyyyyyyk..','.kkkpppppppPPkkk','kpppppppppppPPPk','kPPPPPPPPPPPPPPk','.kkkkkkkkkkkkkk.','................'],
 rogue:['.....kkkkkk.....','...kkGGGGGGkk...','..kGGGGGGGGGGk..','.kGGGkkkkkkGGGk.','.kGGkkkkkkkkGGk.','.kGkkkkkkkkkkGk.','.kGkwwkkkkwwkGk.','.kGkkwwkkwwkkGk.','.kGkkkkkkkkkkGk.','.kDGkkkkkkkkGDk.','.kDGGkkkkkkGGDk.','kDDGGGkkkkGGGDDk','kDDDGGGGGGGGDDDk','kDDDDGGGGGGDDDDk','.kkkkkkkkkkkkkk.','................'],
 sword:['............kkkk','...........kwwsk','..........kwwsgk','.........kwwsgk.','........kwwsgk..','.......kwwsgk...','..k...kwwsgk....','.kyk.kwwsgk.....','.kyykwwsgk......','..kyyksgk.......','...kyykk........','..kdkyyk........','.kdbkkyyk.......','kdbk..kyk.......','kbk....k........','.k..............'],
 bow:['....kkkk........','....kbbdkk......','.....kkkbdk.....','.....s..kkbk....','.....s...kbdk...','.....s....kbk...','kk...s....kbkkk.','krkkkkkkkkkbkssk','kwbbbbbbbbbbbssk','krkkkkkkkkkbkssk','kk...s....kbkkk.','.....s....kbk...','.....s...kbdk...','.....s..kkbk....','.....kkkbdk.....','....kbbdkk......'],
 nurse:['................','....kkkkkkkk....','..kkwwwwwwwwkk..','.kwwwwwrrwwwwwk.','.kwwwwwrrwwwwwk.','kwwwwrrrrrrwwwwk','kwwwwrrrrrrwwwwk','kwwwwwwrrwwwwwwk','.kwwwwwrrwwwwwk.','.kwwwwwwwwwwwwk.','.kseeeeeeeeeesk.','..kssssssssssk..','...kkkkkkkkkk...','................','................','................'],
 pirate:['................','......kkkk......','....kkNNNNkk....','...kNNwwwwNNk...','..kNNwwwwwwNNk..','.kNNNwkwwkwNNNk.','.kNNNwwwwwwNNNk.','kNNNNNwwwwNNNNNk','kNNNNNwkkwNNNNNk','kNNNNNNNNNNNNNNk','kyyyyyyyyyyyyyyk','.kkkkkkkkkkkkkk.','................','................','................','................']
};
/* 招式類別的小圖示，9×9，# 是有顏色的地方 */
const KIND_ICON={
 area:['....#....','.#..#..#.','..#...#..','...###...','##.###.##','...###...','..#...#..','.#..#..#.','....#....'],
 trick:['...####..','..###....','.###.....','.###...#.','.###.....','.###.....','..###...#','...#####.','....###..'],
 burst:['....#....','...##....','...###.#.','..#####..','.#######.','.###.###.','.##...##.','.##...##.','..#####..'],
 mask:['.........','#########','#########','#..###..#','#..###..#','####.####','.##...##.','.........','.........'],
 boost:['....#....','...###...','..#####..','.##...##.','....#....','...###...','..#####..','.##...##.','.........'],
 clone:['.........','.##...##.','.##...##.','.........','####.####','####.####','####.####','.##...##.','.##...##.'],
 cut:['........#','.......##','......##.','.....##..','#...##...','.#.##....','..##.....','.#..#....','#....#...'],
 guard:['####.####','#########','#########','#########','#########','.#######.','..#####..','...###...','....#....'],
 counter:['...#.....','..##.....','.#######.','..##...##','...#....#','........#','.......##','.#######.','.........'],
 volley:['.........','#..#..#..','##.##.##.','.##.##.##','..#..#..#','.##.##.##','##.##.##.','#..#..#..','.........'],
 trap:['.........','#.#.#.#.#','#########','.#.....#.','.........','.#.....#.','#########','#.#.#.#.#','.........'],
 snipe:['....#....','..#####..','.#..#..#.','.#.....#.','###.#.###','.#.....#.','.#..#..#.','..#####..','....#....'],
 heal:['.##...##.','####.####','#########','#########','.#######.','..#####..','...###...','....#....','.........'],
 jab:['.........','#........','#.#####..','#.#####..','#########','#.#####..','#.#####..','#........','.........'],
 cannon:['.....##.#','....#..#.','...###...','..#####..','.#######.','.##.####.','.#######.','..#####..','...###...'],
 order:['#........','#######..','########.','########.','#######..','#........','#........','#........','#........'],
 storm:['.....##..','....##...','...##....','..#####..','....##...','...##....','..##.....','.##......','.#.......']
};
const jobPics=Object.fromEntries(Object.entries(JOB_ICON).map(([k,a])=>[k,jobArt(a)]));
/* 網頁上用的小圖：每次都是新的一張，z 是放大幾倍 */
const jobPic=(img,z=1)=>{const c=el('canvas',{width:img.width,height:img.height,className:'px'});c.getContext('2d').drawImage(img,0,0);c.style.width=img.width*z+'px';c.setAttribute('aria-hidden','true');return c};
const jobIcon=(role,z=1)=>jobPic(jobPics[ROLE_JOB[role][0]],z);
const kindIcon=(role,slot,c,z=2)=>{const k=skillKind(role,slot);return jobPic(jobArt(KIND_ICON[k.id],{'#':c||k.c}),z)};

/* 武器都是尖端朝上，握把在下面。法師和劍士沿用 art.js 的魔杖和木劍 */
const ARMS={
 rogue:jobArt(['...k...','..kwk..','..kwk..','.kwsgk.','.kwsgk.','.kwsgk.','.kwsgk.','.kwsgk.','kkkkkkk','kDGGGDk','kkkkkkk','..kdk..','..kdk..','..kkk..']),
 nurse:jobArt(['.....k.....','.....g.....','.....g.....','.....g.....','.....g.....','....kgk....','...kkkkk...','..kewwwsk..','..kellesk..','..kellekk..','..kellesk..','..kellekk..','..kellesk..','..kellekk..','..kellesk..','..kewwwsk..','.kkkkkkkkk.','....kgk....','....kgk....','....kgk....','..kkkkkkk..','..krrrrrk..','..kkkkkkk..']),
 pirate:jobArt(['......kkk....','.....kwwsk...','....kwwsgk...','...kwwsgk....','..kwwssgk....','..kwwsgk.....','.kwwssgk.....','.kwwssgk.....','.kwwssgk.....','.kwwssgk.....','.kwwssgk.....','..kwwssgk....','..kwwssgk....','...kwwsgk....','...kkkkkkk...','..kyyyyyyyk..','...kkyyykyk..','.....kdkyk...','.....kdkyk...','.....kdyk....','.....kkk.....']),
 bow:jobArt(['...........k...........','..........ksk..........','.........kssk..........','.....kkkkkkbkkkkkk.....','...kkbbbbbbbbbbbbbkk...','..kbbbkkkkkbkkkkkbbbk..','.kbbkk.....b.....kkbbk.','kbbk.......b.......kbbk','kbkssssssssssssssssskbk','kkk........w........kkk','..........rwr..........'])
};
const SHOT={
 arrow:jobArt(['rr.........kk..','wwr........ksk.','bbbbbbbbbbbbssk','wwr........ksk.','rr.........kk..']),
 paper:jobArt(['kkkkk...........','kwwwskkkk.......','.kwwwwwwskkkk...','.kkkkkkkkkkwskk.','.kwwwwwwskkkk...','kwwwskkkk.......','kkkkk...........'])
};
/* 揮武器：sw 是開始揮的時間，role 是角色代號。自己和別人都用這個畫 */
function slash(g,p,x,y,role){const job=jobOf(role),{t,turn=0,stab=0}=job.pose,q=(clock-(p.sw??-9))/t;if(q<0||q>1)return;const pic=ARMS[ROLE_JOB[role][0]];
 g.save();g.translate(x,y-11);g.rotate([Math.PI,-Math.PI/2,Math.PI/2,0][p.dir]+(q*2-1)*turn*(p.dir===1?-1:1));
 if(!pic)job===JOB.mage?g.drawImage(staffC,-4,-31):g.drawImage(swordC,-3,-29);
 else g.drawImage(pic,-(pic.width>>1),job.far?-20:-pic.height-(stab?3:7)-Math.round(Math.sin(q*Math.PI)*stab));
 g.restore()}
/* 飛在空中的東西，(x,y) 是畫面上的位置 */
function drawShot(g,r,b,x,y){if(b.look==='orb'){r(x-4,y-2,9,5,'#5a2fb0');r(x-2,y-4,5,9,'#5a2fb0');r(x-2,y-2,5,5,'#c9a2ff');r(x-1,y-1,2,2,'#fff');return}
 g.save();g.translate(x,y);g.rotate(Math.atan2(b.vy,b.vx));
 if(b.look==='paper'){for(let i=0;i<4;i++){g.globalAlpha=.75-i*.17;r(-14-i*5,i%2?-3:1,4,3,i%2?'#c9a2ff':'#7a3fe0')}g.globalAlpha=.55;oval(g,0,0,11,7,'#7a3fe0');g.globalAlpha=1;g.drawImage(SHOT.paper,-8,-3)}
 else g.drawImage(SHOT.arrow,-8,-2);
 g.restore()}

/* 射出一發。n 是傷害，0 代表別人的、只有畫面；i 是瞄準的那隻，會稍微追著牠轉彎 */
const bolts=[];
function bolt(p,role,vx,vy,n,i){const j=jobOf(role);bolts.push({i,x:p.x+vx*8,y:p.y+vy*8,vx:vx*j.speed,vy:vy*j.speed,v:j.speed,n,life:j.fly/j.speed,look:ROLE_JOB[role][4]||j.shot})}
/* 飛到屋裡、湖上、空地或地圖外就不見，不會穿牆 */
const boltGone=(x,y)=>y<YARD*T||y>=(LAND-.6)*T||!walk(x/T|0,y/T|0);
/* 別人攻擊了一下：只演出來，不扣史萊姆的血 */
function showHit(role,p){p.sw=clock;if(jobOf(role).far)bolt(p,role,...FACES[p.dir],0)}

/* ───────── 給人看的職業 ───────── */
const jobTag=role=>el('span',{className:'jobTag'},jobIcon(role),jobOf(role).n);
const kindTag=(role,slot)=>{const e=el('span',{className:'kindTag'},kindIcon(role,slot),skillKind(role,slot).n);e.style.setProperty('--kind',skillKind(role,slot).c);return e};
/* 選角色時的職業卡：介紹、武器、招式有哪幾類 */
function jobCard(role){const j=jobOf(role);return el('div',{className:'jobCard'},jobIcon(role,3),el('div',{},el('b',{textContent:j.n}),el('small',{textContent:j.info}),el('small',{textContent:`武器：${j.arms}（${j.far?'遠':'近'}距離，傷害看${NAMES[j.use][0]}）`}),el('small',{textContent:'技能：'+Object.values(j.kinds).map(k=>k[0]).join('、')})))}
/* 招式圓鈕：底色看職業，外框和右上角的小圖示看類別 */
function skillLook(b,role,slot){const k=skillKind(role,slot),i=b.badge??=el('i');b.style.setProperty('--tone',jobOf(role).tone);b.style.setProperty('--kind',k.c);i.replaceChildren(kindIcon(role,slot,INK));if(!b.dressed){b.dressed=true;b.append(i)}}
