// Claude Code · 2026-12-30（美东）
// 设计页，都还没做。刀的先后和状态当场从导出单的刀表读，别的是手写的说明。画法沿用第 05 页。
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const target = new URL('./06-幼年期、导出和老编辑器.svg', import.meta.url);
const order = readFileSync(new URL('../workorders/export-html.md', import.meta.url), 'utf8');
const knives = new Map([...order.matchAll(/^\| (\d+) \| (\w+) \| ([\d,-]+) \| (.+) \|$/gm)].map(m => [+m[1], { state: m[2], needs: m[3] === '-' ? [] : m[3].split(',').map(Number) }]));
const title = '幼年期、导出和老编辑器';
const author = 'Claude Code · 2026-12-30（美东）';
const W=1620, H=1786, left=22, right=819, half=779, full=1576;
const ink='#192e43', mid='#40566b', teal='#08685e', blue='#215b99', plum='#713c88', ochre='#924708', red='#a8322d';
const paper='#fafbf9', light='#edf3f7', ice='#e6f0fd', mint='#dbf2eb', lilac='#f0eaf8', sand='#fff0dc';
const out=[], add=s=>out.push(s);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const box=(x,y,w,h,c,r=0,stroke='none',sw=1)=>add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}" stroke="${stroke}" stroke-width="${sw}"/>`);
const txt=(x,y,s,size=19,c=ink,bold=500,anchor='start')=>add(`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" font-weight="${bold}" text-anchor="${anchor}">${esc(s)}</text>`);
const center=(x,y,s,size=19,c=ink,bold=600)=>txt(x,y,s,size,c,bold,'middle');
const edge=(d,c=mid,width=2,arrow=false,dash='')=>add(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}" stroke-linejoin="round"${dash?` stroke-dasharray="${dash}"`:''}${arrow?' marker-end="url(#arrow)"':''}/>`);
const pad=(x,y,s,w,c,bg)=>{box(x,y,w,27,bg,3);center(x+w/2,y+20,s,16,c,700)};
const panel=(x,y,w,h,name,status,c)=>{box(x,y,w,h,'#fff',4,'#cad6df');box(x,y,w,42,c,4);txt(x+15,y+29,name,22,'white',700);txt(x+w-14,y+28,status,17,'white',600,'end')};
const strip=(x,y,w,s,bg,c)=>{box(x,y,w,38,bg);txt(x+14,y+26,s,19,c,600)};
const PARTS={ work:['作品',ochre,sand], player:['播放器',teal,mint], editor:['编辑器',blue,ice] };
/** 一份文件：折角的纸，里面装着什么就画什么。 */
function file(x,y,w,h,name,parts){
  add(`<path d="M${x} ${y}H${x+w-22}L${x+w} ${y+22}V${y+h}H${x}Z" fill="white" stroke="${mid}" stroke-width="2" stroke-linejoin="round"/><path d="M${x+w-22} ${y}V${y+22}H${x+w}" fill="none" stroke="${mid}" stroke-width="2"/>`);
  txt(x+12,y+25,name,17,mid,700);
  const room=h-46; let at=y+36; const total=parts.reduce((a,[,n])=>a+n,0);
  for(const [p,n] of parts){ const [label,c,bg]=PARTS[p], tall=room*n/total-6; box(x+10,at,w-20,tall,bg,4,c); center(x+w/2,at+tall/2+7,label,19,c,700); at+=tall+6; }
}
const node=(x,y,w,h,s,c,bg,size=19)=>{box(x,y,w,h,bg,5,c,2);center(x+w/2,y+h/2+7,s,size,c,700)};

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="title desc" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif">
<title id="title">${title}</title><desc id="desc">三种文件各装什么，幼年期怎样读作品，到 5.0 时怎样还用 0.2 的编辑器，程序里谁认识谁，东西放哪才留得久，刀的先后。</desc>
<!-- ${author} · 修改同名 .gen.mjs 后重新生成 -->
<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${mid}"/></marker></defs>`);
box(0,0,W,H,paper);
txt(22,43,title,33,ink,700); txt(425,41,'莉莉娜    /    设计图。导出和老编辑器都还没做',19,mid,600);
pad(1204,19,'仓主定的',122,teal,mint); pad(1338,19,'Claude 的做法',132,blue,ice);
txt(1598,43,'06',30,blue,700,'end'); edge('M22 61H1598',ink);

// 一、三种文件
panel(left,75,full,262,'三种文件，各装什么','仓主定的',teal);
const files=[
  ['作品.json',[['work',1]],'存成文件','照旧，一下就存','0.19 MB（跳台）','发给 AI 老师，一下午十份'],
  ['跳台.html',[['player',1],['work',1]],'只能玩','在「导出」里主动选','约 0.3 MB','发 itch，发朋友'],
  ['编辑器 0.2.html',[['editor',2.2],['player',1]],'这一版的编辑器','在「导出」里主动选','约 0.8 MB','灾难备份。里面没有作品'],
];
files.forEach(([name,parts,what,how,size,use],i)=>{
  const x=44+i*526; if(i)edge(`M${x-22} 134v186`,'#d1dde6',1);
  file(x,132,176,188,name,parts);
  txt(x+198,162,what,24,ink,700); txt(x+198,199,how,18,mid); txt(x+198,238,size,22,blue,700); txt(x+198,278,use,18,ink,600);
});

// 二、到 5.0 的那一天
panel(left,353,full,342,'到了 5.0，怎么继续做 0.2 的游戏','仓主定的',teal);
txt(44,430,'0.2 这条线',22,blue,700); txt(44,457,'都是仓主手里的文件',17,mid);
file(232,408,150,112,'编辑器 0.2',[['editor',1]]); center(405,471,'+',30,mid,700); file(428,408,150,112,'作品 0.2',[['work',1]]);
edge('M590 464H668',mid,2.5,true);
node(680,430,236,68,'照常改、照常玩',blue,ice,21);
edge('M928 464H1006',mid,2.5,true);
file(1018,408,150,112,'新作品 0.2',[['work',1]]);
txt(1196,440,'电脑上双击打开，断网也行。',19,ink,600); txt(1196,470,'没有服务器，没有更新，',18,mid); txt(1196,497,'每次打开也不用解决冲突。',18,mid);
edge('M44 534H1576','#aebecd',2,false,'9 7');
txt(44,590,'5.0 这条线',22,plum,700); txt(44,617,'线上最新的那一版',17,mid);
node(232,562,346,68,'莉莉娜 5.0',plum,lilac,21);
edge('M503 522V552',mid,2.5,true);
txt(610,588,'把 0.2 的作品拿给 5.0：读得懂就开，读不懂就拒开，说明原因，原件不动。',19,ink,600);
txt(610,618,'0.2 当成另一个平行宇宙的 alien 写的。5.0 里没有兼容分支，没有转换。',18,mid);
strip(left+1,656,full-2,'两条线互不认识，所以 5.0 可以随便吃书，0.2 的游戏一样能接着做。',mint,teal);

// 三、幼年期
panel(left,711,full,484,'幼年期的快速开发：可以丢掉昨天的设计，要保住人手里那份原件','仓主定的方向，Codex 整理成规范',teal);
file(44,772,130,112,'一份作品',[['work',1]]);
edge('M184 830H250',mid,2.5,true); node(262,798,262,64,'今天的定义读得懂吗？',ink,light,20);
edge('M524 818H580V793H628',mid,2.5,true); edge('M524 842H580V869H628',mid,2.5,true);
node(640,768,176,50,'懂：照常打开',teal,mint); txt(838,799,'每一份作品都只问这一句，不问它是哪天、哪一版写的。',19,ink,600);
node(640,844,252,50,'不懂：拒开，说哪里不懂',red,'#fbe5e2',18); edge('M892 869H932',mid,2.5,true);
node(944,844,190,50,'原件原样存出来',ochre,sand,18); edge('M1134 869H1174',mid,2.5,true);
node(1186,844,150,50,'挑一份给 AI',ochre,sand,18); edge('M1336 869H1376',mid,2.5,true);
node(1388,844,188,50,'另写新的，原件不动',ochre,sand,18);
strip(left+1,914,full-2,'例子  今天删掉一种积木。甲用过它，拒开。乙没用过，照开。程序不用知道两份都是昨天做的。',mint,teal);
[['开发的人不用背',blue,ice,['不留兼容分支，不写一版一版的转换','不猜，不悄悄补一块、改一个数','退役一种积木，不为它升大号','不留旧样本，不拿旧程序的输出当标准','研究只验证研究的问题，可以没有存档']],
 ['一定要守住',red,'#fbe5e2',['打不开，眼前的作品和原文件都不动','自动存档读不成：停写，先让人取回原文','没点头之前，不往那一格上面盖','同一版存的，同一版要能重开','没存上就照实说没存上']],
 ['开发的节奏',teal,mint,['快档绿了就推开发版','碰到存和读，先跑红线再推','别的测试推完再补，整跑不挡路','推正式版要仓主点头','从哪天起承诺兼容，由仓主定']]].forEach(([head,c,bg,list],i)=>{
  const x=44+i*518; box(x,968,496,38,bg,4); txt(x+14,994,head,20,c,700);
  list.forEach((t,k)=>{ box(x+14,1024+k*34,9,9,c,2); txt(x+34,1035+k*34,t,19,ink,500); });
});
add('<g transform="translate(0 500)">');

// 四、谁认识谁
panel(left,711,half,304,'程序里谁认识谁','Claude 的做法',blue);
node(46,776,150,50,'编辑器',blue,ice); node(46,848,150,50,'播放器',teal,mint);
node(290,804,216,66,'跑作品的模块',ink,light,20);
edge('M196 801H240V828H280',mid,2.5,true); edge('M196 873H240V846H280',mid,2.5,true);
txt(528,797,'解释器、对象模型、',18,ink,600); txt(528,824,'JIT、AOT 都关在这里。',18,ink,600);
txt(528,854,'只有一份，编辑器里玩',17,mid); txt(528,878,'和导出后玩一样。',17,mid);
edge('M44 916H779','#d1dde6',1);
node(46,936,150,38,'一组文件',mid,light,17); edge('M196 955H280',mid,2.5,true);
node(290,930,216,50,'写成一个 HTML',ink,light,20); edge('M506 955H590',mid,2.5,true);
file(602,925,64,62,'',[]); txt(682,962,'.html',20,mid,700);
txt(46,1003,'它只管订成一页，不知道里面是解释器还是作品。',17,mid);

// 五、放哪才留得久
panel(right,711,half,304,'放在哪里，能指望多久','仓主定的',teal);
[['仓主手里的文件','真相都在这里',612,teal,mint,'编辑器 HTML、作品 JSON'],
 ['我们的网站','给玩家多一个逃生口',372,ochre,sand,'玩具不能指望我们'],
 ['浏览器里的存储','只当草稿',180,red,'#fbe5e2','比网站还短命']].forEach(([where,role,w,c,bg,note],i)=>{
  const y=764+i*74; box(843,y,w,58,bg,5,c,2); txt(859,y+37,where,20,c,700);
  const tx=w>500?1042:843+w+18; txt(tx,y+26,role,19,ink,700); txt(tx,y+49,note,16,mid);
});
txt(843,1000,'条越长越能指望，不按比例。iPad 不为灾难备份专门设计，launcher 以后再说。',16,mid);

// 六、刀的先后
panel(left,1031,full,208,'先后','导出单的刀表',blue);
const at={1:[44,1088,'拿出跑作品的模块'],2:[336,1088,'播放器'],3:[44,1174,'写成一个 HTML'],4:[620,1088,'存只能玩的'],5:[336,1174,'原型：手工订一份'],6:[640,1174,'取文件只走一个口'],7:[960,1131,'存这一版的编辑器'],10:[1290,1131,'更新前先存一份']};
const wide={1:232,2:204,3:232,4:280,5:244,6:260,7:270,10:266};
const lines={'2,1':'M276 1109H328','4,2':'M540 1109H608','4,3':'M160 1174V1152H760V1140','5,3':'M276 1195H328','6,5':'M580 1195H632','7,4':'M900 1109H930V1144H952','7,6':'M900 1195H930V1160H952','10,7':'M1230 1152H1282'};
const drawn=new Set();
for(const [n,[x,y,s]] of Object.entries(at)){
  const k=knives.get(+n); assert.ok(k,`导出单里没有第 ${n} 刀`);
  for(const q of k.needs){ const key=`${n},${q}`; assert.ok(lines[key],`图上少一条线 ${key}`); drawn.add(key); edge(lines[key],mid,2.5,true); }
  const done=k.state==='done'||k.state==='review'; const c=done?teal:(+n===4||+n===7)?plum:blue;
  node(x,y,wide[n],42,`${n}  ${s}${done?' ✓':''}`,c,done?mint:(+n===4||+n===7)?lilac:ice,18);
}
assert.deepEqual([...drawn].sort(),Object.keys(lines).sort(),'图上多了刀表里没有的线');
txt(1290,1093,'紫色 = 仓主拿得到东西的刀',16,plum,600);
txt(1290,1203,'要先让老文件留到人点了更新再删',16,mid);

add('</g>');
edge('M22 1755H1598',ink,1.5);
txt(22,1777,'出处  导出单 export-html.md，家族根 20261229-prototype-persistence.md，本仓测试分档。大小是 v0.2.69 和 v0.2.96 量的。',16,mid);
txt(1598,1777,author,15,mid,500,'end');
const svg=out.join('\n')+'\n</svg>\n';
if(process.argv.includes('--check'))assert.ok(readFileSync(target,'utf8')===svg,'请重新生成第 06 页');
else writeFileSync(target,svg);
console.log(title,process.argv.includes('--check')?'一致':'已生成',W+'×'+H);
