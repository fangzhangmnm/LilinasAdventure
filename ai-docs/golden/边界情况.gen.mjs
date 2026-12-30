// 语言的边界情况。每个答案都是解释器当场算的，不是写上去的；别家语言的那几列除外。node ai-docs/golden/边界情况.gen.mjs [--check]
// created 2026-12-29 by Claude Code
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {Vm} from '../../src/vm.ts';
import {textOf} from '../../src/values.ts';
import {APP_VERSION} from '../../src/version.ts';
import {oneScene} from '../../test/one-scene.mjs';

// ---- 算 ----
let made=0;
const block=(type,inputs={},fields={})=>({type,id:'b'+made++,fields,inputs:Object.fromEntries(Object.entries(inputs).filter(([,v])=>v!==undefined).map(([k,v])=>[k,{block:structuredClone(typeof v==='number'?block('la_number',{},{NUM:v}):typeof v==='string'?block('la_text',{},{TEXT:v}):v)}]))});
const op=(name,A,B,fields)=>block('op_'+name,{A,B},fields);
const yes=op('and',op('equals',1,1),op('equals',1,1)),no=op('not',yes),nan=op('divide',0,0),inf=op('divide',1,0);
/** 积木拼出来的文字。直接手填的 50 是数。 */
const txt=s=>op('join',s,'');
const actor=id=>({id,name:id,costumeIds:[],costumeId:'',soundIds:[],volume:100,x:0,y:0,direction:90,rotationStyle:'left-right',size:100,visible:true,scripts:{languageVersion:0,blocks:[]}});
const vm=new Vm({...oneScene(actor('A')),variables:[],messages:[],sounds:[],framesPerSecond:30},new Map());
/** 答案，和出没出 warning。 */
function run(b){let told=0;vm.greenFlag();vm.onDiagnostic=()=>told++;const v=vm.report('A',b);return {v,told}}
const word=v=>v===true?'真':v===false?'假':v===''?'「」':typeof v==='string'?'「'+v+'」':v===Infinity?'∞':v===-Infinity?'−∞':textOf(v).replace(/^-/,'−');
const answer=b=>{const {v,told}=run(b);return {says:b.type==='op_choose'?v:word(v),told:told>0}};
const holds=(a,b)=>run(op('equals',a,b)).v;

// ---- 画 ----
const W=1620,M=22,G=14,C=516;
const ink='#192b40',muted='#44576a',green='#067165',blue='#215da4',amber='#98520b',purple='#6f358c',red='#a8322d';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const out=[];
const box=(x,y,w,h,c='white',r=0,edge='none')=>out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${edge}"/>`);
const text=(x,y,t,size=16,color=ink,weight=500,anchor='start')=>out.push(`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}" text-anchor="${anchor}">${esc(t)}</text>`);
const line=(x1,y1,x2,y2,color='#d2dce3',width=1)=>out.push(`<path d="M ${x1} ${y1} L ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="${width}"/>`);
const head=(x,y,w,t,c)=>{box(x,y,w,35,c,4);text(x+12,y+24,t,18,'white',700);return y+35};
/** 式子、答案、一句话。答案旁边的 ⚠ 是出了 warning。 */
function cases(x,y,title,c,rows,note=[]){
 y=head(x,y,C,title,c);
 rows.forEach(([says,b,why=''],i)=>{
  const a=answer(b);
  box(x,y,C,29,i%2?'#eef3f6':'white');text(x+12,y+20,says);text(x+212,y+20,a.says,16,c,700);
  if(a.told)text(x+212+Math.max(38,a.says.length*13+8),y+20,'⚠',15,amber,700);
  text(x+C-10,y+20,why,14,muted,500,'end');y+=29
 });
 return lines(x,y,C,note)+G
}
function lines(x,y,w,note){
 if(!note.length)return y;
 const h=note.length*23+13;box(x,y,w,h,'#f6f2e8');note.forEach((s,i)=>text(x+12,y+23+23*i,s,15));return y+h
}

const version=APP_VERSION.split('-')[0];
text(M,41,'边界情况',29,ink,800);text(165,39,'相等、NaN、空、无穷、真假、精度。粗字是解释器当场算出的答案，⚠ 表示同时出 warning。',17,muted);
text(W-M,38,'莉莉娜    /    '+version+'    ·    03',17,blue,700,'end');line(M,55,W-M,55,ink,2);
box(M,68,W-2*M,62,'#fbeeea',5,red);
text(M+16,93,'早期可以经常吃书。',19,red,800);
text(M+200,93,'这张图写的是今天的定义，不是承诺。觉得哪一格恶心就改，改了重新生成这张图，不留旧的写法，不迁就已有的作品。',16);
text(M+200,117,'数的写法现在照卡西欧 991，以后改成 Julia 的标准，到时候这里会有一批格子跟着变。',16);

let y0=144;
// 相等的表
const values=[['0',0],['1',1],['「」',''],['「0」',txt('0')],['「1」',txt('1')],['「01」',txt('01')],['真',yes],['假',no],['「true」','true'],['「A」','A'],['「a」','a'],['NaN',nan],['「NaN」','NaN'],['∞',inf]];
const cw=58,rh=27,lw=76,tw=lw+cw*values.length;
let y=head(M,y0,tw,'「=」两边放什么算相等',blue);
box(M,y,tw,rh,'#e4eaf0');values.forEach(([n],i)=>text(M+lw+cw*i+cw/2,y+19,n,14,ink,700,'middle'));y+=rh;
values.forEach(([n,a],i)=>{
 box(M,y,tw,rh,i%2?'#eef3f6':'white');text(M+lw-10,y+19,n,14,ink,700,'end');
 values.forEach(([,b],j)=>{
  const same=holds(a,b),cx=M+lw+cw*j+cw/2;assert.equal(same,holds(b,a),'「=」换边答案不一样');
  if(same)box(cx-21,y+3,42,rh-6,i===j?'#d5e2f1':'#f7d9a8',4);
  if(i===j&&!same)box(cx-21,y+3,42,rh-6,'#f3c9c5',4);
  text(cx,y+19,same?'=':i===j?'≠':'·',same||i===j?16:14,same?ink:i===j?red:'#9aa8b4',same||i===j?700:500,'middle')
 });y+=rh
});
// 传递性断在哪
for(const [,a] of values)for(const [,b] of values)for(const [,c] of values)assert(!(holds(a,b)&&holds(b,c))||holds(a,c),'「=」接不上力了');
y=lines(M,y,tw,[
 '照 Julia 的 ==：数和文字永远不相等，文字分大小写，真当 1、假当 0。蓝 = 自己等于自己；黄 = 不同却相等；红 = 不等于自己。',
 '加「」的是文字，表里的是积木拼出来的。直接在槽里手填 50、7/7 就是数；手填 007 开头带 0，是文字。',
 '相等能接力：甲 = 乙，乙 = 丙，那么甲 = 丙。只有 NaN 不等于自己。switch 用同一条规则。'
])+G;
const left=y;

// 别家
const x2=M+tw+G,w2=W-M-x2;
const B=v=>v?'真':'假';
let r=head(x2,y0,w2,'同一个问题，别家怎么答',purple);
const cols=['莉莉娜','Scratch','JS ==','JS ===','Python','Julia'],first=148,kw=(w2-first)/cols.length;
box(x2,r,w2,rh,'#e4eaf0');cols.forEach((n,i)=>text(x2+first+kw*(i+.5),r+19,n,14,i?ink:purple,700,'middle'));r+=rh;
// Scratch 照 scratch-vm 的 Cast.compare 源码。Python 3、Julia 各跑过一遍，抄在这里。JS 当场算。
[
 ['1 =「1」',[1,txt('1')],[1,'1'],'真','假','假'],
 ['1 = 真',[1,yes],[1,true],'真','真','真'],
 ['0 =「」',[0,''],[0,''],'假','假','假'],
 ['「A」=「a」',['A','a'],['A','a'],'真','假','假'],
 ['「01」=「1」',[txt('01'),txt('1')],['01','1'],'真','假','假'],
 ['NaN = NaN',[nan,nan],[NaN,NaN],'真','假','假'],
 ['0 = −0',[0,op('multiply',0,-1)],[0,-0],'真','真','真'],
 ['0.1+0.2 = 0.3',[op('add',.1,.2),.3],[.1+.2,.3],'假','假','假'],
].forEach(([n,[a,b],[p,q],scratch,python,julia],i)=>{
 assert.equal(B(holds(a,b)),julia,n+'：和 Julia 不一样了');
 box(x2,r,w2,rh,i%2?'#eef3f6':'white');text(x2+10,r+19,n,15);
 [B(holds(a,b)),scratch,B(p==q),B(p===q),python,julia].forEach((s,k)=>text(x2+first+kw*(k+.5),r+19,s,15,k?s==='真'?ink:muted:purple,k?500:700,'middle'));r+=rh
});
r=lines(x2,r,w2,['莉莉娜只有一种「=」，和 Julia 的 == 每一格都一样。','不另做 ===。','「≈」照 Julia 的 isapprox，只看相对误差：',
 `0.1+0.2 ≈ 0.3 为${B(run(op('approx',op('add',.1,.2),.3)).v)}，1.380649×10⁻²³ ≈ 0 为${B(run(op('approx',1.380649e-23,0)).v)}。`]);
r+=G;
r=head(x2,r,w2,'null、undefined、None',amber);
r=lines(x2,r,w2,[
 '没有这种值。值只有三种：数、文字、真假。',
 '空着没填的条件格照 Lean 的 sorry：照样跑，出 warning。',
 '读一个已经不在的变量，得 0，出 warning。','「没有数据」和 0 现在分不开，要不要加缺失值没定。']);
y=Math.max(left,r+G);

const x=i=>M+i*(C+G),fn=(f,a)=>block('op_fn1',{A:a},{FN:f}),fn2=(f,a,b)=>block('op_fn2',{A:a,B:b},{FN:f}),pick=c=>block('op_choose',{COND:c,A:'做',B:'不做'});
const neg0=op('multiply',0,-1);
let a=cases(x(0),y,'NaN：没有算出数',red,[
 ['0 ÷ 0',nan],['√ −1',op('sqrt',-1)],['ln −1',fn('ln',-1)],['∞ − ∞',op('subtract',inf,inf)],['5 除以 0 的余数',op('mod',5,0)],
 ['0 ÷ 0 + 1',op('add',nan,1),'一路传下去'],['NaN 的 0 次方',op('power',nan,0),'JS、Julia 得 1'],['min(NaN, 1)',fn2('min',nan,1)],
 ['NaN > 5',op('gt',nan,5)],['NaN ≤ 5',op('le',nan,5),'两个都不成立'],['NaN ≠ NaN',op('ne',nan,nan),'只有 ≠ 成立'],
 ['如果 NaN',pick(nan)],
],['只有最先算不出的那一块出 warning。','移动、等待这类动作接到 NaN：当 0 做，也出 warning。']);
a=cases(x(0),a,'无穷和负零',blue,[
 ['1 ÷ 0',inf,'不出 warning'],['−1 ÷ 0',op('divide',-1,0)],['∞ = ∞',op('equals',inf,inf)],['1 ÷ ∞',op('divide',1,inf)],['ln 0',fn('ln',0)],['10 的 400 次方',op('power',10,400),'大过双精度'],
 ['0 × −1',neg0,'其实是 −0'],['1 ÷ (0 × −1)',op('divide',1,neg0),'这里露馅'],
],['移到 ∞ 的位置：原地不动。等 ∞ 秒：一直等。都出 warning。']);
a=cases(x(0),a,'空着没填的槽（sorry）',red,[
 ['不成立〔　〕',op('not',undefined),'空的当假'],['真 且〔　〕',op('and',yes,undefined)],['真 或〔　〕',op('or',yes,undefined),'没读到，不提醒'],['如果〔　〕',pick(undefined)],
],['空的条件格是程序还没写完：照样跑，读到时提醒。','文字格里的空文字「」是一个值，不算没填。']);
let b=cases(x(1),y,'文字拿去算数',green,[
 ['「abc」+ 1',op('add','abc',1),'当 0'],['「」+ 1',op('add','',1),'当 0'],['「2」+「3」',op('add','2','3'),'加号不拼文字'],['「 7 」+ 1',op('add',' 7 ',1),'两头的空格不管'],['「1e3」+ 1',op('add','1e3',1)],
 ['「0x10」+ 1',op('add','0x10',1),'按十六进制读'],['「1,000」+ 1',op('add','1,000',1),'千位逗号读不懂'],['「７」+ 1',op('add','７',1),'全角数字读不懂'],['「7/7」+ 1',op('add','7/7',1),'只有手填在「=」、设为里才认'],['手填 7/7 = 1',op('equals','7/7',1)],
 ['「Infinity」+ 1',op('add','Infinity',1)],['真 + 真',op('add',yes,yes),'真当 1，假当 0'],['「true」+ 1',op('add','true',1),'文字不当 1'],
 ['10⁻²³ 拼成文字 + 0',op('add',op('join',1e-23,''),0),'×10ⁿ 读不回来'],
],['移动、等待这类动作接到文字：当 0 做，也出 warning。']);
b=cases(x(1),b,'比大小',purple,[
 ['手填 10 > 9',op('gt','10','9'),'两边都是数'],['「10」>「9」',op('gt',txt('10'),txt('9')),'文字从头一个一个比'],['「Banana」<「apple」',op('lt','Banana','apple'),'大写排在小写前面'],['「苹果」<「香蕉」',op('lt','苹果','香蕉'),'照 Unicode 编号'],['「」<「a」',op('lt','','a'),'空文字排最前'],['「50」≤ 50',op('le',txt('50'),50),'数和文字比不出大小'],['「50」> 50',op('gt',txt('50'),50),'反过来也不成立'],['真 > 0',op('gt',yes,0),'真当 1'],
],['照 Julia 的 <。数和文字比，Julia 会报错停下，','这里算不成立，出 warning。']);
let c=cases(x(2),y,'什么算真',amber,[
 ['如果 0',pick(0)],['如果「」',pick('')],['如果「0」',pick('0')],['如果「false」',pick('false'),'不分大小写'],['如果「0.0」',pick('0.0'),'文字，不是 0'],['如果「 」',pick(' '),'一个空格'],['如果「假」',pick('假'),'只认 false'],['如果 −1',pick(-1)],
],['算假的只有 0、NaN、空文字、「0」、「false」和假。','条件本来要真假，接到文字就出 warning。']);
c=cases(x(2),c,'数的边角',ink,[
 ['0.1 + 0.2',op('add',.1,.2),'显示 10 位'],['0.1 + 0.2 = 0.3',op('equals',op('add',.1,.2),.3),'比的是全部位数'],['2⁵³ + 1 = 2⁵³',op('equals',op('add',2**53,1),2**53),'丢了个位'],
 ['2.5 四舍五入',op('round',2.5),'Python、Julia 得 2'],['−2.5 四舍五入',op('round',-2.5),'一半往上'],['−7 除以 3 的余数',op('mod',-7,3),'跟着除数的正负'],['7 除以 −3 的余数',op('mod',7,-3)],['−7 除以 3 的商',op('quotient',-7,3),'往下取'],
 ['0 的 0 次方',op('power',0,0)],['−8 的 1/3 次方',op('power',-8,op('divide',1,3))],['−8 的立方根',op('root',-8,3),'和上一行不同'],['171!',op('factorial',171,undefined,{FN:'single'}),'大过双精度'],
]);
c=head(x(2),c,C,'没定的',red);
c=lines(x(2),c,C,['缺失值（没测到的数据）等有了列表和统计再看。','error 怎么分、停到哪里：工单第 8 刀专门谈。','列表、复数、矩阵有了以后，相等怎么算。']);

const H=Math.max(a,b,c+G)+39,note='出处  src/vm.ts、values.ts、numeric.ts、number-text.ts  ·  没定的见 workorders/values-errors.md',stamp='Claude Code · 2026-12-29 美东';
line(M,H-39,W-M,H-39,ink);text(M,H-14,note,15,muted);text(W-M,H-14,stamp,14,muted,500,'end');
const svg=[`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="边界情况" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif">`,`<title>边界情况</title><desc>${esc(note)}</desc><!-- ${stamp} · 边界情况.gen.mjs -->`,'<rect width="100%" height="100%" fill="#fbfbf8"/>',...out,'</svg>'].join('\n')+'\n';
const file=new URL('03-边界情况.svg',import.meta.url);
if(process.argv.includes('--check'))assert(readFileSync(file,'utf8')===svg,'语义变了，请重新生成 03-边界情况.svg');else writeFileSync(file,svg);
console.log(version,'边界情况',process.argv.includes('--check')?'一致':'已生成',W+'×'+H);
