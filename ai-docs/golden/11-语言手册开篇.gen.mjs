// GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）
// 本章描述作者能区分的东西。运行样例在出图时用现有积木求值，浏览器只切换已核对的结果。
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Vm, flatten } from '../../src/vm.ts';
import { isEqual, textOf } from '../../src/values.ts';
import * as T from '../../src/tensor/index.ts';
import { STARTER_ART } from '../../src/starter-art.ts';
import { oneScene } from '../../test/one-scene.mjs';

const signature='GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）';
const files=['11-第零章-参考系','11a-第一章-积木和值','11b-第一章-数'];
const chapters=['第零章　参考系','第一章　积木和值','第一章　数'];

const sample={id:'L',name:'莉莉娜',x:0,y:0,direction:90,rotationStyle:'left-right',costumeId:'a',costumeIds:['a'],soundIds:[],volume:100,size:100,visible:true,scripts:{languageVersion:0,blocks:[]}};
const vm=new Vm({...oneScene(sample),framesPerSecond:30,variables:[],sounds:[],messages:[]},new Map());
const lit=(id,NUM)=>({type:'la_number',id,fields:{NUM}});
const calc=(type,id,A,B)=>({type,id,inputs:{A:{block:A},...B&&{B:{block:B}}}});
const read=b=>vm.report(sample.id,b);
const plus=x=>calc('op_add','sum',lit('left',1),lit('right',x));
const demo=[1,4,'i'].map(x=>{
  const orig=plus(x), value=read(orig);
  const {nodes}=flatten([orig]);
  assert.deepEqual(nodes.get('sum').inputs,{A:'left',B:'right'});
  return {left:nodes.get('left').fields.NUM,right:nodes.get('right').fields.NUM,sum:textOf(value),count:nodes.size};
});
assert.deepEqual(demo.map(d=>d.sum),['2','5','1+i']);
assert(demo.every(d=>d.count===3));
assert.equal(read(lit('old',2)),read(plus(1)));
const roots=[-1,'-1+0i'].map(x=>textOf(read(calc('op_sqrt','root',lit('n',x)))));
assert.deepEqual(roots,['NaN','i']);
assert(isEqual(read(lit('a',-1)),read(lit('b','-1+0i'))));
assert.equal(read(lit('n','1/10')),0.1);
assert.equal(read(lit('n','9007199254740993')),9007199254740992);
assert(!isEqual(read(lit('n','1/10'))+read(lit('m','2/10')),read(lit('s','3/10'))));
const row=T.nested([1]), matrix=T.nested([[1]]);
assert.deepEqual([1,row,matrix].map(T.shapeOf),[[],[1],[1,1]]);
assert.equal(T.at(row,[0]),1);
assert.equal(T.at(matrix,[0,0]),1);
assert.equal(isEqual(1,row),false);
assert.equal(isEqual(matrix,row),false);
const re=T.nested([1,3]),im=T.nested([2,4]),z=T.complex(re,im);
assert.equal(T.re(z).data,re.data);
assert.equal(T.im(z).data,im.data);
assert.equal(textOf(z),'[1+2i, 3+4i]');
// 新分配的复数结果：实部、虚部挨着，像 Julia 的 ComplexF64
const fresh=T.add(z,0);
assert.equal(fresh.re.data,fresh.im.data);
assert.deepEqual([...fresh.re.data],[1,2,3,4]);


const references=[
  ['数据模型','Lua','先列出能传递的东西，再逐项写清它的行为。','两个人都指着同一只史莱姆，谁会看到它掉血？','https://www.lua.org/manual/5.4/manual.html#2.1'],
  ['数值与运算','Julia','让复数、分数也能参加熟悉的运算。','一块加号遇到一个实数和一个复数，结果是什么？','https://docs.julialang.org/en/v1/manual/conversion-and-promotion/'],
  ['数组与科学计算','NumPy · SciPy','用轴和形状描述数据，数值算法单独核对。','矩阵转置时，哪些数挪了位置？','https://numpy.org/doc/stable/reference/arrays.ndarray.html','https://docs.scipy.org/doc/scipy/reference/linalg.html'],
  ['程序作为数据','Lisp · Julia','保留写下的式子，允许程序读取结构。','拿到 1 + 1 和拿到 2，各能看见什么？','https://www.lispworks.com/documentation/HyperSpec/Body/s_quote.htm','https://docs.julialang.org/en/v1/manual/metaprogramming/'],
  ['编辑环境','Self','直接看对象、选中它、搬动它的部件。','拖走一个部件，哪几根线还连着原来的角色？','https://handbook.selflanguage.org/2024.1/morphic.html'],
  ['事件与协程','Scratch','从一顶帽子出发，跟踪一段行为怎样跨帧。','等待一秒，下一帧谁还能继续走？','https://raw.githubusercontent.com/scratchfoundation/scratch-vm/develop/src/engine/thread.js'],
  ['公式的读写','卡西欧 991','让纸面上的数学写法出现在积木上。','根号盖到哪里，能否直接看出来？','https://support.casio.com/global/en/calc/manual/fx-570ESPLUS_991ESPLUS_en/'],
  ['形式化表达','Lean','把表达式写准确，再问哪些变形可以证明。','要把两项交换位置，得先知道什么？','https://lean-lang.org/doc/reference/latest/Terms/']
];
const W=1440,H=1000,ink='#152f3e',deep='#103c48',mid='#425c69',teal='#006b60',teal2='#d8eee5',blue='#214d8e',ice='#e6effc',gold='#97491b',sand='#fbead9',line='#cddad9',white='#fff',paper='#fcfcf7',fade='#f0f5f3';
const colors=[teal,blue,gold], sheets=[];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let buf=[];
const add=s=>buf.push(s);
const rect=(x,y,w,h,color,r=0,border='none')=>add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" stroke="${border}"/>`);
const path=(d,c=line,s=1.5)=>add(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${s}" stroke-linejoin="round" stroke-linecap="round"/>`);
function tx(x,y,s,size=22,c=ink,b=500,max=W-x-44,anchor='start',key=''){
  add(`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-weight="${b}" text-anchor="${anchor}" data-width="${max}"${key?' data-field="'+key+'"':''}>${esc(s)}</text>`);
}
const ct=(x,y,s,size=22,c=ink,b=600,max=190,key)=>tx(x,y,s,size,c,b,max,'middle',key);
const rule=(y,x=44,w=1352)=>path(`M${x} ${y}h${w}`);
function art(i,x,y,size){
  add(`<image x="${x}" y="${y}" width="${size}" height="${size}" style="image-rendering:pixelated" xlink:href="${STARTER_ART[i].costumes[0].image}"/>`);
}
function tab(x,y,word,fg=teal,bg=teal2,w=84) {
  rect(x,y,w,32,bg,5);
  ct(x+w/2,y+23,word,17,fg,700,w-6);
}
function start(i,head,lead,desc){
  buf=[];
  add(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="'Noto Sans CJK SC','Microsoft YaHei','PingFang SC',sans-serif" role="img" aria-labelledby="title${i} desc${i}">`);
  add(`<title id="title${i}">${chapters[i]}</title><desc id="desc${i}">${esc(desc)}</desc>`);
  rect(0,0,W,H,paper);
  for(let j=0;j<3;j++)rect(44+45*j,30,38,6,i===j?colors[i]:line);
  tx(201,41,'莉莉娜的语言手册',19,mid,700,202);
  tx(1396,41,chapters[i],19,colors[i],700,405,'end');
  tx(44,113,head,48,ink,850,1100);
  tx(45,158,lead,24,mid,500,1305);
  art([0,1,3][i],1306,56,75);
}
function finish(footer){
  rule(940);
  tx(44,975,footer,17,mid,500,776);
  tx(1396,975,signature,16,mid,500,540,'end');
  add('</svg>');
  sheets.push(buf.join('\n')+'\n');
}
function arrow(x,y,to,c=mid){
  path(`M${x} ${y}H${to}m-10 -7l10 7l-10 7`,c,2.5);
}
function section(x,y,title,w=800){tx(x,y,title,26,deep,750,w)}
function addBlock(x,y,editable){
  const {left,right}=demo[0];
  rect(x,y,248,82,teal,41);
  for(const [i,val] of [left,right].entries()){
    const sx=x+15+130*i;
    rect(sx,y+11,88,60,white,30);
    ct(sx+44,y+53,val,34,deep,700,80,i&&editable?'right':'');
  }
  ct(x+124,y+53,'+',34,white,700,40);
}

// 第零章。参照系只回答借什么，不把外部软件的选择当成语言公理。
start(0,'大人也喜欢玩的图形化编程语言','第零章从八个具体问题出发。遇到设计分歧，可以先找一个小例子，看看它在别处怎样工作。','八组参考。用同一个加号试读原稿和取值。');
rect(44,192,1352,49,deep,5);
const cols=[64,292,513,962];
['要设计什么','向谁借鉴','借哪一点','拿什么来试'].forEach((s,i)=>tx(cols[i],225,s,19,white,700,196));
references.forEach(([topic,who,lesson,example],i)=>{
  const y=241+i*67;
  if(i%2===0)rect(44,y,1352,67,fade);
  tx(64,y+42,topic,22,ink,700,220);
  tx(292,y+42,who,22,teal,750,210);
  tx(513,y+42,lesson,20,ink,500,440);
  tx(962,y+42,example,19,mid,500,426);
  if(i===7)tab(359,y+18,'远期',gold,sand,66);
  rule(y+67);
});
rect(44,801,1352,116,teal2,8);
art(0,66,821,74);
tx(167,847,'怎么读这本手册',24,teal,800,295);
tx(167,888,'先看作者能观察到的差别。',21,deep,550,294);
path('M485 826v66','#abcac1',2);
tx(519,848,'同样读到 2，一个人手里是 1 + 1，另一个人手里只有结果。',23,deep,650,855);
tx(519,889,'谁能指着右边那个 1，把它改成 4？',23,deep,650,850);
finish('第零章　／　参考方向已确认。各行的例题供试用，具体行为按本书逐条说明。');

// 第一章。读者先分辨作品、读数和引用，再看收纳方式。这里不承诺一种统一的对象模型。
start(1,'同一个加号，两个 1','起初，两个输入口各放一块写着 1 的积木。它们读出的数相等。你可以只改右边那一块。','同一个加号的原稿与结果。用莉莉娜与锤子说明值、状态、身份、引用。');
rect(44,190,1352,217,deep,9);
tx(71,228,'原稿',20,'#a6e2cf',700,240);
tx(71,263,'一块加号，两个输入',22,white,650,253);
tx(71,299,'改右边，左边保持 1。',20,'#d4e7e5',500,250);
addBlock(365,240,true);
ct(424,358,'左边',18,white,550,112);
ct(554,358,'右边',18,white,550,112);
arrow(653,281,803,'#a6e2cf');
ct(728,259,'求值',19,'#bfeadf',700,130);
rect(847,234,155,94,white,13);
ct(924,296,demo[0].sum,42,blue,750,134,'sum');
tx(1052,228,'这次的值',20,'#a6e2cf',700,280);
tx(1052,263,'只拿到结果，能看出',22,white,600,318);
tx(1052,299,'原来两块是怎么接的吗？',22,white,600,318);
tx(71,383,'把最初的结果单独存下来，再改原稿，存下来的数仍是 2。',19,'#d4e7e5',500,1190);
section(44,454,'1.1　拿到的是什么？',614);
section(761,454,'1.2　一个角色，两次读取',630);
rule(472,44,655);rule(472,761,635);
const glossary=[
  ['值','看内容。数、布尔值、文字、数值张量都能存下来。'],
  ['对象','看身份。两只同名、同血量的史莱姆仍是两只。'],
  ['引用','记住指向谁。角色改了名字，仍能指到那一只。'],
  ['变量','保存当前值的一格。写入新值后，下次读到新值。'],
  ['积木','作品中可以单独指认、接线、修改的一处结构。'],
  ['协程','一段程序的一次执行。它记得上回走到了哪里。']
];
glossary.forEach(([word,def],i)=>{
  const y=473+49*i;
  tx(48,y+32,word,21,blue,750,88);
  tx(141,y+32,def,20,ink,500,554);
  rule(y+48,44,655);
});
art(0,767,490,74);
tx(856,515,'莉莉娜的横坐标 x',22,ink,700,385);
tx(856,551,'先读到 10，再让 x 增加 3。',20,mid,500,499);
path('M808 604H1310',mid,2);
for(const [x,k] of [[825,'10'],[1170,'13']]){
  rect(x-9,595,18,18,blue,9);
  ct(x,644,'x = '+k,22,blue,750,124);
}
ct(998,594,'向右 3',20,mid,600,165);
art(1,1290,549,71);
tx(769,692,'锤子保存第一次读到的数',21,ink,550,422);
tx(1388,692,'仍然是 10',22,blue,750,181,'end');
rule(712,761,635);
tx(769,749,'锤子拿着指向 x 的引用，再读一次',21,ink,550,410);
tx(1388,749,'现在是 13',22,blue,750,181,'end');
tab(1259,425,'设计示例',blue,ice,130);
rect(44,793,1352,125,fade,6);
tx(63,836,'1.3　组合',24,ink,750,190);
tx(63,880,'设计方向',18,mid,600,190);
for(const [i,word,caption,ex] of [[0,'列表','按次序放','背包里的三件物品'],[1,'字典','按键查找','物品编号对应的价格'],[2,'结构体','把不同字段放在一起','物品的重量和颜色']]){
  const x=284+377*i;
  path(`M${x-22} 818v74`);
  tx(x,838,word,23,blue,750,99);
  tx(x+108,838,caption,19,mid,500,243);
  tx(x,880,ex,21,ink,550,340);
}
finish('第一章　／　设计中，引用也能当作值来传递。是否有单独的空值，待定。');

// 数。测试特定语言读数，保持精确数的目标和物理存储相互独立。
const pairs=T.nested([[1,2],[3,4]]);
const shared=T.complex(T.slice(pairs,[null,0]),T.slice(pairs,[null,1]));
assert.equal(T.re(shared).data,pairs.data);
assert.equal(T.im(shared).data,pairs.data);
assert.equal(T.isEqual(z,shared),true);
assert.equal(T.isEqual(T.dot(shared,shared),30),true);
assert.equal(T.isEqual(T.dot(z,z),30),true);
start(2,'数与数表','复数由实部和虚部组成。把数排成数值张量，还要说清每条轴有多长。','实数、复数、形状和精度。比较普通数和一项向量，同一个加号在实数和复数下的结果。');
section(44,219,'1.4　同一块加号',545);
tab(1263,192,'现行读数',teal,teal2,130);
rule(239);
const get=()=>({type:'data_get',fields:{VAR:{id:'w'}}});
const vm2=new Vm({...oneScene(sample),framesPerSecond:30,variables:[{id:'w',name:'w',value:0,shown:false,spriteId:null}],sounds:[],messages:[]},new Map());
const twice=calc('op_add','twice',get(),get());
const cases=[1,T.complex(1,2),T.nested([[1,2],[3,4]])].map(v=>{
  vm2.setValueIn(vm2.sprite('L'),vm2.variables.get('w'),v);
  return [textOf(v),textOf(vm2.report('L',twice))];
});
assert.deepEqual(cases.map(r=>r[1]),['2','2+4i','[[2, 4], [6, 8]]']);
for(const [x,s] of [[57,'w 里装着什么'],[298,'读 w'],[668,'求 w + w'],[1006,'怎样读结果']])tx(x,275,s,19,mid,650,335);
for(const [i,[x,y]] of cases.entries()){
  const base=290+56*i;
  if(i!==1)rect(44,base,1352,56,fade);
  tx(57,base+37,['实数','复数','矩阵'][i],22,ink,750,225);
  tx(298,base+37,x,23,blue,650,306);
  arrow(548,base+29,618);
  tx(668,base+37,y,23,teal,700,320);
  tx(1006,base+37,['两个 1 相加','实部与虚部分别相加','相同位置上的数相加'][i],21,ink,500,365);
}
section(44,510,'1.5　数值相等，接下来怎么算？',679);
section(764,510,'1.6　一格和一个数',579);
rule(529,44,663);rule(529,764,632);
tx(53,571,'−1 和 −1 + 0i 数值相等。后者仍按复数运算。',21,ink,550,649);
for(const [i,[s,how]] of [['−1','按实数开方'],['−1 + 0i','按复数开方']].entries()){
  const y=591+65*i;
  tx(56,y+34,how,20,mid,550,166);
  const edge= i ? 377:328;
  path(`M223 ${y+24}l8 -3 9 19 12 -39H${edge}`,deep,2.8);
  tx(264,y+34,s,24,deep,600,132);
  arrow(429,y+24,499);
  tx(553,y+34,roots[i],25,teal,700,120);
}
tx(52,756,'NaN 表示这次运算没有得到一个实数结果。',19,mid,500,648);
const shapeRows=[['1','无轴','标量'],['[1]','一条轴，长度 1','向量'],['[[1]]','两条轴，各长 1','矩阵']];
shapeRows.forEach(([s,n,t],i)=>{
  const y=572+i*57;
  tx(776,y,s,23,blue,700,174);
  tx(942,y,n,21,ink,550,264);
  tx(1295,y,t,21,teal,700,90);
});
tx(775,725,'取出向量或矩阵里唯一的那一格，',20,mid,500,595);
tx(775,757,'就得到和直接写下的 1 相同的数。',20,mid,500,596);
rect(44,792,1352,128,sand,7);
tx(66,836,'1.7　精度',24,gold,750,200);
tx(66,882,'现状与计划',18,gold,550,174);
tx(270,835,'现行',20,gold,700,78);
tx(359,835,'整数和小数都用双精度浮点数。写下 1/10 能保留原稿，计算时取近似值。',21,ink,550,1010);
tx(270,883,'计划',20,gold,700,78);
tx(359,883,'大整数要分清 2⁵³ 和 2⁵³ + 1。精确分数要让 1/10 + 2/10 恰好等于 3/10。',21,ink,550,1010);
finish('第一章　／　数值张量按内容取值。元素是实数还是复数，与轴的个数分开看。');

const html=`<!doctype html>
<html lang="zh-Hans">
<!-- ${signature} -->
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>莉莉娜的语言手册 · 第零章与第一章</title>
<style>
*{box-sizing:border-box}
:root{color:${ink};background:#e8eeeb;font-family:"Noto Sans CJK SC","Microsoft YaHei","PingFang SC",sans-serif}
body{max-width:1450px;margin:auto;padding:0 16px 24px}
nav,.tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
nav{padding:14px 0}
nav strong{margin-right:auto;font-size:19px}
button,a{font:inherit;color:${deep};font-weight:600}
button{background:${paper};border:1px solid #bdcdca;border-radius:7px;min-height:44px;padding:7px 16px;cursor:pointer}
button[aria-pressed=true]{background:${deep};border-color:${deep};color:white}
button:hover{box-shadow:inset 0 0 0 2px #65b7a9}
button:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid #e29431;outline-offset:2px}
svg{display:block;width:100%;height:auto}
.sheet{background:${paper};box-shadow:0 2px 12px #19393316;border-radius:6px;overflow:hidden}
.tools{font-size:16px;padding:12px 18px;background:#fff;border-bottom:1px solid #c9d5d3}
.tools span{font-weight:650}
output{margin-left:auto;color:${teal};font-weight:700}
details{padding:11px 16px;background:#f9fcfa;font-size:16px;line-height:1.8}
summary{cursor:pointer;font-weight:650;color:${teal}}
details p{max-width:56em}
.sources{display:flex;gap:12px 20px;flex-wrap:wrap;margin:12px 0}
footer{margin-top:16px;font-size:14px;color:#48616d}
@media(max-width:900px){body{padding:0 5px 10px}nav{padding:8px 4px}nav strong{font-size:16px}nav button{font-size:15px;padding:5px 9px}.sheet{overflow:auto}.sheet svg{min-width:750px}output{margin-left:0}}
@media(max-width:640px){nav strong{width:100%}.sheet svg{min-width:920px}nav{gap:6px}.tools{padding:6px}}
@page{size:A4 landscape;margin:6mm}
@media print{body{margin:0;padding:0;background:white}nav,.tools,details,footer{display:none}section[hidden]{display:block!important}section{break-after:page}section:last-of-type{break-after:auto}.sheet{box-shadow:none;border:0;overflow:visible}.sheet svg{width:100%;min-width:0;max-height:196mm}}
</style>
<nav aria-label="翻页"><strong>莉莉娜的语言手册</strong>${chapters.map((c,i)=>`<button data-show="${i}" aria-pressed="${i===0}">${c}</button>`).join('')}</nav>
<main>
${sheets.map((sheet,i)=>`<section aria-label="${chapters[i]}">
${i===1?`<div class="tools"><span>改右边的积木</span>${demo.map((d,j)=>`<button aria-pressed="${!j}" data-example="${j}">${esc(d.right)}</button>`).join('')}<output aria-live="polite"></output></div>`:''}
<div class="sheet">${sheet}</div>
${[
`<details><summary>八组参考的原文</summary><div class="sources">${references.map(([,who,,, ...urls])=>urls.map((url,j)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${who.split(' · ')[j]}</a>`).join('')).join('')}</div>手册离线可读。点参考资料会访问相应网站。</details>`,
`<details><summary>从积木中读出什么？</summary><p>数值计算可以直接交出 2。另一个程序若来数积木，应当仍能看到两块写着 1 的积木和一块加号。优化过的结果不能替代作者的原稿。</p><p>图上方的三次试算来自莉莉娜实际的加号积木。引用传递、列表、字典和结构体是用来说明设计的例子，当前编辑器还不能逐项搭出。</p></details>`,
`<details><summary>实现备注　复数在内存里怎么排？</summary>
<p>同一向量 [1+2i, 3+4i]，Julia 的 ComplexF64 数组把每个实部和虚部挨着放，得到 [1, 2, 3, 4]。莉莉娜可以用两列 [1, 3] 和 [2, 4] 表示它，也能从第一种排法中隔一个数读一项，直接得到两列视图。两种排法下，向量与自身的共轭点积都是 30。</p>
<p>新分配的稠密复数张量跟 Julia 一样，每个实部后紧跟它的虚部。拿现成的两列合成复数时不抄，两列原样共用。这里核对了读数、排列和内存共享，未比较速度。矩阵的轴序照旧。</p>
<div class="sources"><a href="https://docs.julialang.org/en/v1/base/arrays/#Base.reinterpret" target="_blank" rel="noopener noreferrer">Julia 数组视图</a><a href="https://fftw.org/fftw3_doc/Interleaved-and-split-arrays.html" target="_blank" rel="noopener noreferrer">FFTW 的两种布局</a><a href="https://netlib.org/lapack/explore-html/dd/d09/group__gemm_ga6c04c90bf399ae5d66a5f7a237bb43e4.html" target="_blank" rel="noopener noreferrer">BLAS 复矩阵乘</a></div></details>`
][i]}</section>`).join('\n')}
</main>
<footer>设计稿 · 第 11 组　　← → 翻页　　打印可得三页　　算例核对版本 v0.2.133</footer>
<script>
const pages=[...document.querySelectorAll('section')], tabs=[...document.querySelectorAll('[data-show]')];
const inputs=[...document.querySelectorAll('[data-example]')], results=${JSON.stringify(demo)};
function select(k){
  const chosen=results[k];
  for(const t of document.querySelectorAll('[data-field]')) t.textContent=chosen[t.dataset.field];
  inputs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
  document.querySelector('output').textContent='当前结果　'+chosen.sum+'　　先前保存的值　2';
}
let current=0;
function go(k){
  current=k;
  pages.forEach((p,i)=>p.hidden=k!==i);
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)));
}
inputs.forEach((b,i)=>b.onclick=()=>select(i));
tabs.forEach((b,i)=>b.onclick=()=>{go(i);window.scrollTo(0,0)});
addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();tabs[Math.min(2,Math.max(0,current+(e.key==='ArrowLeft'?-1:1)))].click();
});
select(0);go(0);
</script></html>
`;
for(const [file,content] of [...files.map((n,i)=>[n+'.svg',sheets[i]]),['11-莉莉娜语言手册开篇.html',html]]){
  const url=new URL('./'+file,import.meta.url);
  if(process.argv.includes('--check'))assert(readFileSync(url,'utf8')===content,'需重画 '+file);
  else writeFileSync(url,content);
}
console.log('手册开篇 · 三张 SVG 和单文件 HTML 核对完成');
