// GPT-6（小版本、变体未知）· Codex · 2026-12-29（美东）
// 2026-12-30（美东）· GPT-6（小版本、变体未知）· Codex 更新类型约束和错误暂议。
// 设计页。现状的例子直接读标量实现，张量算例只校验图内推导。单独生成，不进手册 HTML。
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { readTyped, isEqual } from '../../src/values.ts';
import { gcd } from '../../src/numeric.ts';
import { series, root } from '../../src/calc.ts';

const target = new URL('./05-复数、矢量、矩阵和张量规则.svg', import.meta.url);
const title = '复数、矢量、矩阵和张量规则';
const author = 'GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）';
const W=1620, H=1506, left=22, right=819, half=779, full=1576;
const ink='#192e43', mid='#40566b', teal='#08685e', blue='#215b99', plum='#713c88', ochre='#924708';
const paper='#fafbf9', light='#edf3f7', ice='#e6f0fd', mint='#dbf2eb', lilac='#f0eaf8', sand='#fff0dc';
const out=[];
const add=s=>out.push(s);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function box(x,y,w,h,c,r=0,stroke='none'){
  add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}" stroke="${stroke}"/>`);
}
function txt(x,y,s,size=19,c=ink,bold=500,anchor='start',limit=W-x-12){
  add(`<text x="${x}" y="${y}" data-width="${limit}" font-size="${size}" fill="${c}" font-weight="${bold}" text-anchor="${anchor}">${esc(s)}</text>`);
}
function center(x,y,s,size=19,c=ink,weight=600,limit=300){txt(x,y,s,size,c,weight,'middle',limit)}
function edge(d,c='#aebecd',width=2,arrow=false){
  add(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}" stroke-linejoin="round"${arrow?' marker-end="url(#arrow)"':''}/>`);
}
function pad(x,y,s,w,c,bg){box(x,y,w,27,bg,3);center(x+w/2,y+20,s,16,c,700,w-6)}
function panel(x,y,w,h,name,status,c){
  box(x,y,w,h,'#fff',4,'#cad6df');box(x,y,w,42,c,4);
  txt(x+15,y+29,name,22,'white',700,'start',w-175);
  txt(x+w-14,y+28,status,17,'white',600,'end',145);
}
function row(x,y,widths,cells,height=35,fill='white',color=ink,sz=18){
  box(x,y,widths.reduce((a,b)=>a+b),height,fill);
  for(let k=0;k<cells.length;k++){
    txt(x+14,y+Math.round((height+sz*.72)/2),cells[k],sz,k===0?color:ink,k===0?700:500,'start',widths[k]-21);
    x+=widths[k];
  }
}
function strip(x,y,w,s,bg=light,c=ink,sz=18){box(x,y,w,36,bg);txt(x+14,y+25,s,sz,c,600,'start',w-27)}
function node(x,y,w,s,c,bg){box(x,y,w,44,bg,5,c);center(x+w/2,y+29,s,20,c,700,w-6)}
function grid(x,y,rows,cell,bg,accent){
  for(const [j,r] of rows.entries())for(const [i,v] of r.entries()){
    const hi=v===accent;
    box(x+i*cell,y+j*cell,cell-2,cell-2,hi?teal:bg,2);
    center(x+i*cell+cell/2-1,y+j*cell+.69*cell,v,Math.min(19,cell*.62),hi?'white':ink,hi?700:500);
  }
}
add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="title desc" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif">
<title id="title">${title}</title><desc id="desc">先看元素和轴，再看复数提升、存储、缩并、计算图与静态检查。已定指设计共识，标量现状由程序核对，其余是试案和问题。</desc>
<!-- ${author} · 修改同名 .gen.mjs 后重新生成 -->
<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${mid}"/></marker></defs>`);
box(0,0,W,H,paper);
txt(22,43,title,33,ink,700);
txt(611,41,'莉莉娜    /    语言设计',19,mid,600);
pad(936,19,'已定 · 设计',122,teal,mint);
pad(1070,19,'现有 · 标量',122,ink,light);
pad(1204,19,'试案 · 待评',122,blue,ice);
pad(1338,19,'未定 · 问题',122,ochre,sand);
txt(1598,43,'05',30,blue,700,'end',92);
edge('M22 61H1598',ink);

panel(left,75,full,219,'张量的两个类型参数    元素类型 T 与轴数 N     ·     Tensor⟨T, N⟩','已定 · 设计',teal);
const ranks=[
  ['零轴    标量','[]','希望零维结果就是普通数'],
  ['一轴    矢量','[1]','例中只有一个分量，仍有轴'],
  ['二轴    矩阵','[1, 1]','取一格与保留两条轴要分清'],
  ['三轴    体素世界','[2, 3, 4]','2 层 × 3 行 × 4 列，共 24 格']
];
ranks.forEach(([name,shape,caption],i)=>{
  const x=22+i*394;
  if(i)edge(`M${x} 126v105`,'#d1dde6',1);
  if(!i)center(x+51,191,'1',35,teal,700);
  if(i===1)grid(x+28,160,[[1]],46,ice);
  if(i===2){grid(x+28,160,[[1]],46,mint);edge(`M${x+28} 154h-6v56h6 M${x+72} 154h6v56h-6`,teal,2)}
  if(i===3)for(let z=0;z<2;z++)for(let a=0;a<3;a++)for(let b=0;b<4;b++)
    box(x+12+z*15+b*17,168-z*24+a*17,15,15,z===1?teal:'#80b6ac',2,'white');
  txt(x+112,156,name,21,ink,700);txt(x+112,189,'shape  '+shape,20,teal,650);
  txt(x+112,221,caption,17,mid,500,'start',278);
});
strip(22,246,1576,'轴数看 shape 有几项，格数看各项的乘积。轴长可以在运行时才知道。   二维地图与权重矩阵都可以有两条轴，形状本身不决定运算。',mint,teal,19);

panel(left,310,half,294,'实数和复数    从哪里来的 1','试案',blue);
const shapeRows=[
  ['手填 1 或取出 [1] 中的 1','[]','同一个实标量 1'],
  ['切片保留一项','[1]','仍是矢量，不自动拆开'],
  ['两条等长实矢量完全缩并','[]','标量，可继续参与求导'],
  ['实单位阵 I 加泡利矩阵 σᵧ','[2, 2]','结果为复矩阵，原 I 不改'],
];
shapeRows.forEach((r,i)=>row(left,352+i*37,[319,122,338],r,37,i%2?light:'white',blue));
strip(left,500,half,'I + σᵧ   =   [[ 1, −i ], [ i, 1 ]]      两种元素相加，实数提升为复数。',ice,blue);
pad(36,548,'未定',59,ochre,sand);
txt(106,569,'取出 −1 + 0i 再开方，和取出 −1 再开方，是否必须同答？',18,ochre,600);
txt(36,594,'若按数域分派，即使数值相等，替换后也可能改变结果。',17,mid);

panel(right,310,half,294,'一块数据，两种读法    描述与数据区分离','已定 · 设计',teal);
// 下面固定以元素为单位、从缓冲区零号偏移计算。用户下标的起点尚未决定。
const buf=[0,1,2,3,4,5,6];
function read(shape,strides,offset){
  return Array.from({length:shape[0]},(_,i)=>Array.from({length:shape[1]},(_,j)=>buf[offset+i*strides[0]+j*strides[1]]));
}
const a=read([2,3],[3,1],1),at=read([3,2],[1,3],1);
assert.deepEqual(a,[[1,2,3],[4,5,6]]);
assert.deepEqual(at,a[0].map((_,j)=>a.map(r=>r[j])));
txt(835,382,'buffer',19,teal,700);
grid(916,357,[buf],36,light,5);
txt(1193,382,'offset = 1    跳过起始的 0',18,mid);
grid(838,422,a,35,ice,5);grid(1213,404,at,35,mint,5);
txt(958,431,'A',21,blue,700);txt(958,462,'shape     [2, 3]');txt(958,492,'strides   [3, 1]');
txt(1300,431,'转置 Aᵀ',21,teal,700);txt(1300,462,'shape     [3, 2]');txt(1300,492,'strides   [1, 3]');
edge('M1133 456h60',mid,2,true);
strip(right,519,half,'地址偏移 = offset + Σ (轴内偏移 × stride)     此例按元素计，轴内偏移从 0 起。',mint,teal);
txt(834,586,'示例中转置共享缓冲区。共享内存是否允许互相改写，另行决定。',18,mid);

panel(left,620,half,306,'张量网络    一条腿代表一条轴','试案',blue);
edge('M86 719H171 M286 719H484 M599 719H698',blue,3);
node(171,697,115,'A',blue,ice);node(484,697,115,'B',blue,ice);
center(126,702,'2',17,blue);center(649,702,'4',17,blue);
center(385,702,'3    缩并    3',18,plum,700);
center(229,768,'[2, 3]',18);center(542,768,'[3, 4]',18);
center(385,754,'输出 [2, 4]',18,teal,700);
row(left,780,[147,632],['缩并','连起来的轴长度须相同。沿这条轴相乘求和，保留外侧两轴。'],36,light,blue);
row(left,816,[147,632],['按轴扩展','[2, 3] + [3] → [2, 3]，同一根矢量加到两行上。名称暂用。'],36,'white',blue);
row(left,852,[147,632],['两种指数','对 2 × 2 零矩阵逐项取 exp 得全 1，取矩阵指数得单位阵。'],36,light,blue);
row(left,888,[147,632],['复数','转置只交换轴，共轭转置还需将每个元素的虚部变号。'],36,'white',blue);

panel(right,620,half,306,'计算图    一条线传一次计算的结果','方向已定 · 图例',teal);
edge('M989 718V672H1348V696',mid,2.5,true);
edge('M935 718H1040',mid,2.5,true);edge('M1160 718H1312',mid,2.5,true);edge('M1384 718H1484',mid,2.5,true);
add('<circle cx="989" cy="718" r="5" fill="'+mid+'"/>');
node(852,696,83,'X',teal,mint);node(1040,696,120,'f(X)',blue,ice);node(1312,696,72,'+',teal,mint);node(1484,696,83,'Y',teal,mint);
center(1166,767,'Y = f(X) + X    旧的 X 还有人用',18,mid);
row(right,780,[139,640],['状态','读取世界₀，计算世界₁。同步更新的元胞都读取同一代。'],36,light,teal);
row(right,816,[139,640],['编译','允许编译器安全复用内存。一次定义不等于独占一份内存。'],36,'white',teal);
row(right,852,[139,640],['反向传播','还要用的前向值，必须保留或能正确重算。'],36,light,teal);
row(right,888,[139,640],['高阶导数','试 f(x) = x³。先求导再代 x = 1，一至三阶应得 3、6、6。'],36,'white',ochre);

strip(left,938,full,'已定    字面量和哑变量尽量推断类型。函数输入和输出都要声明类型。状态有稳定的类型约束。张量强类型，和一般列表分开。',mint,teal,19);
add('<g transform="translate(0 52)">');
panel(left,942,full,228,'静态检查能保证什么    把确定冲突、尚未知道和没有填完分开','暂议 · 见第 8 刀',blue);
const checkRows=[
 ['已知可行','[2, 3] × [3, 4] 做矩阵乘法','内轴同长，推得 [2, 4]','这项无需再检查'],
 ['已知冲突','[2, 3] × [4, 2] 做矩阵乘法','3 与 4 不相等','编辑时阻止这条错误连接'],
 ['取决于数据','[m, k] × [j, n]，k 和 j 独立','只知道输出应为 [m, n]','先核 k = j，成立才计算'],
 ['下标','长度为 n，位置由运行时给出','整数性与在界内是两个条件','只检查尚未证明的条件'],
 ['没写完','空条件与不合法的形状','一个是空缺，一个是矛盾','空条件按假并提醒，形状错误如何处理待定']
];
row(left,984,[215,499,416,446],['情形','例子','能提前知道什么','余下的责任'],30,ice,blue,17);
checkRows.forEach((r,i)=>row(left,1014+31*i,[215,499,416,446],r,31,i%2?light:'white',[teal,ochre,blue,blue,ochre][i]));

panel(left,1186,half,208,'整数条件    同一套数也能限制输入','现有 · 标量',ink);
const one=readTyped('1.0'), fraction=readTyped('7/7');
assert.equal(readTyped('1'),one);
assert.equal(one,1);assert.equal(fraction,1);
assert.equal(isEqual(one,fraction),true);
assert.equal(gcd(6,4),2);assert.ok(Number.isNaN(gcd(6.5,4)));
assert.equal(series(true,1,2.5,k=>k),null);
assert.equal(readTyped('2.000000000000000001'),2);
assert.equal(isEqual(2**53+1,2**53),true);
assert.ok(Number.isNaN(root(-1,2)));
const examples=[
 ['手填 1、1.0、7/7','在读数字的槽里都得 1'],
 ['最大公约数 (6.5, 4)','得 NaN。此运算要求安全整数'],
 ['求和上界 2.5','不接受小数端点'],
 ['2.000000000000000001','读入后已是 2，事后看不出原差别'],
 ['2⁵³ + 1 = 2⁵³','真。双精度在这里已经丢了个位']
];
examples.forEach((r,i)=>row(left,1228+i*33,[323,456],r,33,i%2?light:'white',ink));
panel(right,1186,half,208,'下一轮需要决定的五件事','未定',ochre);
const questions=[
 ['一个数','零维结果如何既像普通数，又保留求导依赖？'],
 ['一个变量','实矩阵换了形状还能赋回吗？哪些轴长要固定？'],
 ['一张表','整数是否单列为类型？哪些运算保证精确？'],
 ['一次失败','出错时停到哪一层？整代更新怎样一起提交？'],
 ['一个符号','下标写方括号还是放右下角？起点已定，张量从 0 起。']
];
questions.forEach((r,i)=>row(right,1228+i*33,[146,633],r,33,i%2?sand:'white',ochre));
edge('M22 1410H1598',ink,1.5);
txt(22,1439,'参照  03 边界情况  ·  04 UI规范之积木  ·  值和错误第 1、3、8 刀      设计共识不表示解释器已实现。',16,mid);
txt(1598,1439,author,15,mid,500,'end',530);
add('</g>');
const svg=out.join('\n')+'\n</svg>\n';
if(process.argv.includes('--check'))assert.ok(readFileSync(target,'utf8')===svg,'请检查规则后重新生成第 05 页');
else writeFileSync(target,svg);
console.log(title,process.argv.includes('--check')?'一致':'已生成',W+'×'+H);
