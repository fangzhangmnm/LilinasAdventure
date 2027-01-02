// GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东。node ai-docs/golden/手册.gen.mjs [--check]
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {FN1,FN2,FN3,CONSTANTS,CURVES,FN_GROUPS,curvesOf} from '../../src/calc.ts';
import {TIMED,timedOf} from '../../src/timed.ts';
import {SHELVES,STANDS,SUPPLIERS,originOf,soonOf} from '../../src/shelves.ts';
import {zh} from '../../src/words/zh.ts';
import {APP_VERSION} from '../../src/version.ts';
import * as registry from './registry.mjs';

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const check=process.argv.includes('--check');
const version=APP_VERSION.split('-')[0];
const {groups,packages,sections,suppliers,retired,picks,presets}=registry;
const write=(name,data)=>{
 const file=new URL(name,import.meta.url);
 if(check)assert(read(name)===data,'手册已变，请重新生成 '+name);
 else writeFileSync(file,data);
};

// 应用的积木栏（src/shelves.ts）和这份注册表逐个展位对账。Claude Opus 5.6 · Claude Code · 2026-12-29 改：原来从源码里截文字数入口，现在直接读同一份清单。
// 作品里新建的积木、调用和「制作新的积木」按钮不在清单里。
const menuOf=(type,fn)=>type==='op_constant'?Object.keys(CONSTANTS):type==='op_curve'?curvesOf(CURVES[fn].field):type==='op_timed'?timedOf(TIMED[fn].field):FN_GROUPS[type]?.find(g=>g.includes(fn));
const codesOf=q=>{
 if(q.type==='control_if')return [q.type+(q.extraState?.default?':else':'')];
 if(q.type==='control_stop')return [q.type+':'+q.fields.WHAT];
 return menuOf(q.type,q.fields?.FN)?.map(k=>q.type+':'+k)??[q.type]
};
const sourceCodes=SHELVES.flatMap(s=>s.contents.filter(q=>q.kind==='block'));
const codes=groups.flatMap(g=>g.items.map(item=>item.code)).filter(id=>!id.startsWith('plan:'));
const sorted=list=>[...new Set(list)].sort();
const STATES={1:'有',2:'有一部分',0:'没做',c:'留给 Codex'};
const rowOf=row=>{const [name,words,state,uses='',soon='']=row.split('|');assert(STATES[state[0]],row);
 return {name,words,state:state[0],casio:state.endsWith('*'),uses:uses?uses.split(',').map(q=>q.split('@')[0]):[],pick:uses.split(',')[0].split('@')[1],soon:soon?soon.split(','):[]}};
const codesIn=name=>{const g=groups.find(q=>q.name===name);assert(g,name);return g.items.map(e=>e.code).filter(id=>!id.startsWith('plan:'))};
assert.deepEqual(suppliers.map(q=>q[4].length),SUPPLIERS.map(q=>q.stands.length));
suppliers.forEach(([name,,,,booths],p)=>{
 assert.equal(name,zh.suppliers[SUPPLIERS[p].key]);
 booths.forEach(([title,list],k)=>{
  const shelf=SUPPLIERS[p].stands[k],rows=list.filter(q=>q[0]!=='#').map(rowOf),blocks=shelf.contents.filter(q=>q.kind==='block').flatMap(codesOf),used=[...new Set(rows.flatMap(r=>r.uses))],at=name+' · '+title+'：积木栏和注册表不一样，请核对 src/shelves.ts 和 registry.mjs';
  assert.equal(title,zh.stands[shelf.key],at);
  for(const id of blocks)assert(used.some(g=>codesIn(g).includes(id)),at+' '+id);
  for(const g of used)assert(!codesIn(g).length||codesIn(g).some(id=>blocks.includes(id)),at+' '+g);
  assert.deepEqual(sorted(rows.flatMap(r=>r.soon)),sorted(shelf.contents.map(soonOf).filter(Boolean)),at);
  for(const r of rows)assert(r.state==='1'?!r.soon.length:r.soon.length,at+' '+r.name);
 })
});
assert.deepEqual(sorted(sourceCodes.flatMap(codesOf)),sorted(codes),'积木栏和注册表收的积木不一样');
// 函数表里有的，积木栏都拿得到。round 走单独的四舍五入。
for(const [type,table] of Object.entries({op_fn1:FN1,op_fn2:FN2,op_fn3:FN3,op_curve:CURVES,op_timed:TIMED,op_constant:CONSTANTS}))
 for(const k of Object.keys(table))assert(codes.includes(type+':'+k)||type+':'+k==='op_fn1:round',type+':'+k);
assert.equal(new Set(codes).size,codes.length);
assert.equal(new Set(groups.map(g=>g.name)).size,groups.length);
for(const id of picks)assert(groups.some(g=>g.items.some(e=>e.code===id)),id);
for(const p of Object.values(presets))assert(p.length===packages.length&&/^[012]+$/.test(p));
const positions=sections.flat().flatMap(([,names])=>names).filter(n=>{const e=groups.find(g=>g.name===n).items[0];return !e.fn&&!e.lab}).length;
const responses=groups.flatMap(g=>g.items).filter(e=>e.fn);
assert.equal(new Set(responses.map(e=>e.fn)).size,responses.length);
for(const e of responses)assert(e.x.length===5&&e.params.every(p=>p.length===5));
const originalStamp='GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东';
const W=1620,M=22,C=516,G=14;
const ink='#192b40',muted='#44576a',green='#067165',blue='#215da4',amber='#98520b',purple='#6f358c';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pages=[];
let out=[];
function box(x,y,w,h,c='white',r=0,edge='none'){
 out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+edge+'"/>')
}
function text(x,y,t,size=17,color=ink,weight=500,anchor='start'){
 out.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" text-anchor="'+anchor+'">'+esc(t)+'</text>')
}
function line(x1,y1,x2,y2,color='#d2dce3',width=1){
 out.push('<path d="M '+x1+' '+y1+' L '+x2+' '+y2+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>')
}
function begin(title,note){
 out=[];text(M,41,title,29,ink,800);text(205,39,note,17,muted);
 text(W-M,38,'莉莉娜    /    '+version+'    ·    0'+(pages.length+1)+' / 02',17,blue,700,'end');
 line(M,55,W-M,55,ink,2)
}
function end(file,title,height,note,stamp=originalStamp){
 const h=Math.ceil(height);
 line(M,h-39,W-M,h-39,ink);
 text(M,h-14,note,15,muted);text(W-M,h-14,stamp,14,muted,500,'end');
 const svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+h+'" width="'+W+'" height="'+h+'" role="img" aria-label="'+esc(title)+'" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif">',
 '<title>'+esc(title)+'</title><desc>'+esc(note)+'</desc><!-- '+stamp+' · 手册.gen.mjs -->',
 '<rect width="100%" height="100%" fill="#fbfbf8"/>',...out,'</svg>'].join('\n')+'\n';
 pages.push(svg);write(file,svg)
}
// Fixed-width columns. The height of each row follows its labels.
const len=s=>Array.from(s).reduce((n,c)=>n+(c.charCodeAt(0)>255?1:/[MW@]/.test(c)?.94:/[il t.]/.test(c)?.37:.65),0);
function split(words,limit){
 const lines=[''];for(const w of words){const s=lines.at(-1);if(!s)lines[0]=w;
  else if(len(s+'  ·  '+w)>limit)lines.push(w);else lines[lines.length-1]+='  ·  '+w}
 return lines
}
const ids=new Map(groups.map((g,i)=>[g.name,i]));
// 第一页按供应商、展位、互换组画，颜色是展位的。Claude Code · 2026-12-29（美东）改，原来按八个包画。
function dot(x,y,state,c){
 const ring=(fill,edge)=>out.push('<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+fill+'" stroke="'+edge+'" stroke-width="1.6"/>');
 if(state==='1')ring(c,c);
 else if(state==='2'){ring('white',c);out.push('<path d="M '+x+' '+(y-5)+' A 5 5 0 0 0 '+x+' '+(y+5)+' Z" fill="'+c+'"/>')}
 else if(state==='0')ring('white',c);
 else text(x,y+5,'C',14,muted,700,'middle')
}
let stands=0;
function catalog(p,x,y){
 const [name,c,,,booths]=suppliers[p],top=y,keys=SUPPLIERS[p].stands.map(q=>q.key);
 box(x,y,C,33,c,4);text(x+11,y+23,name,19,'white',700);text(x+C-11,y+22,booths.length>1?booths.length+' 个展位':'',15,'white',550,'end');y+=33;
 let index=0;
 booths.forEach(([section,rows],k)=>{
  const colour=originOf(keys[k]+'_block').light?.mark??STANDS[keys[k]];stands++;
  box(x,y,C,27,'#e4eaf0');box(x,y,9,27,colour);out.push('<circle cx="'+(x+24)+'" cy="'+(y+13.5)+'" r="7.5" fill="'+colour+'"/>');text(x+39,y+20,section,16,ink,700);y+=27;
  for(const q of rows){
   if(q[0]==='#'){box(x,y,C,24,'#f3f6f8');box(x,y,4,24,colour);text(x+30,y+17,q.slice(1),14,muted,700);y+=24;continue}
   const r=rowOf(q);
   const wide=len(r.name)>8,at=wide?250:148,quiet=r.state==='c'||r.state==='0';
   const lines=r.words?split(r.words.split(' / '),(C-at-30)/16).map(s=>s.replaceAll('  ·  ',' / ')):[''];
   const h=lines.length*22+7,i=r.uses.length?ids.get(r.uses[0]):-1,j=i<0||!r.pick?0:groups[i].items.findIndex(e=>e.code===r.pick);
   assert(j>=0,r.name);
   out.push(i<0?'<g>':'<g data-demo="'+i+','+j+'" aria-label="试一试'+esc(r.name)+'">');
   box(x,y,C,h,index++%2?'#eff3f6':'white');box(x,y,4,h,colour);dot(x+17,y+15,r.state,colour);
   text(x+30,y+20,r.name,16,quiet?muted:ink,700);
   lines.forEach((s,k)=>text(x+at,y+20+k*22,s,16,quiet?muted:ink));
   out.push('</g>');y+=h
  }
 });
 box(x,top,C,y-top,'none',4,'#c7d3dc');return y+10
}
begin('积木列表','供应商 → 展位 → 互换组。颜色跟着展位。● 有　◐ 有一部分　○ 没做，积木栏里是灰色占位　C 留给 Codex');
const bottoms=[[0,3,4],[2],[1,5,6,7]].map((list,i)=>list.reduce((y,p)=>catalog(p,M+i*(C+G),y),68));
const common=[
 ['神经激活','ReLU(x)','max(x, 0)'],
 ['金融','看涨到期支付','ReLU(S − K)'],
 ['生态','Holling II','米氏  V=1/h，K=1/(ah)'],
 ['插值与阶跃','线性插值 lerp','mix(a, b, t)'],
 ['方向与长度','平面长度 hypot','length(vec2(x, y))']
];
const commonIds=['ReLU','Call','Holling','lerp','hypot'];
let by=bottoms[2],bx=M+2*(C+G);
box(bx,by,C,33,blue,4);text(bx+11,by+23,'跨领域对照   /   同一个算式',18,'white',700);
by+=33;
common.forEach(([name,op,glsl],k)=>{
 const i=ids.get(name),j=groups[i].items.findIndex(e=>(e.fn||e.code.split(':').at(-1))===commonIds[k]);
 assert(j>=0);out.push('<g data-demo="'+i+','+j+'" aria-label="'+esc(op)+'">');box(bx,by,C,29,k%2?'#eff3f6':'white');
 text(bx+10,by+20,op,16,blue,700);text(bx+206,by+20,'↔',16,muted);text(bx+251,by+20,glsl,16);
 out.push('</g>');by+=29
});
bottoms[2]=by+9;
end('01-积木列表.svg','积木列表',Math.max(...bottoms)+42,'和程序的积木栏逐个展位对过。已拿掉：'+retired.join('、')+'。旧作品里的照样能跑。');
begin('语言特性','控制、值、消息和作用域放在一起读。下方区分仓主决定、当前实现和手册试验。');
function table(x,y,width,title,color,parts){
 box(x,y,width,35,color,4);text(x+12,y+24,title,19,'white',700);y+=35;
 parts.forEach(([left,...right],n)=>{
  const h=right.length*24+13;
  box(x,y,width,h,n%2?'#eef3f6':'white');text(x+12,y+24,left,17,color,700);
  right.forEach((s,i)=>text(x+157,y+24+24*i,s,16));
  line(x+143,y,x+143,y+h);line(x,y+h,x+width,y+h);y+=h
 });return y+13
}
const col=781;
const x2=M+col+G;
let l=table(M,68,col,'语言核心   /   写下什么，按什么顺序做',blue,[
 ['顺序与分支','按次序执行。条件分支选一段做。算式里的选择只算被选中的一边。'],
 ['循环','次数在入口读取并四舍五入。while 每圈开始前检查，do until 做完一圈才检查。','「一直重复」没有后接口。循环体中途等待时，外层不会重新检查条件。'],
 ['分工已定','事件脚本决定何时开始。例程定义输入和输出，协程保存执行进度。','「做」划出可抽取、可消融的边界。张量承载多维数值。'],
 ['执行模型已定','底层统一支持挂起。编译器证明一段代码不会挂起后，可优化为普通调用。'],
 ['例程与局部','自制积木接收参数，「做」可以声明局部名字。「做」不截住 return。','甲调用乙，乙「跳转到」丙。丙结束后直接回到甲。'],
 ['协程与消息','接收帽点＋声明参数，多顶帽各得本次值。「并等待」等这一批，给自己只通知本实例。','等待广播从此刻等下一次消息。允许打断的区域能在内部等待时被中止。'],
 ['值与状态','数、文字和真假可以接到输入槽。变量存状态，读值时取当时的内容。','列表已定为一等值。仓主要逐项遍历 foreach，相关积木还在试验。']
]);
l=table(M,l,col,'运行时与周边   /   换宿主要重新核对什么',green,[
 ['执行与时间','VM 管调用、任务、消息和每一拍。只有写明等的积木才占时间。','等待、随机源和事件的时机要有约定。当前 VM 也直接操作角色与镜头。'],
 ['可移植计算','sin、开方、插值等只依赖输入。求和与求积还需要语言绑定下标。','例如 鼠标 x → sin(x) → 说出结果。只有中间这一步不依赖舞台。'],
 ['宿主能力','坐标、碰撞、角色、场景、按键、声音。导演没有自己的场景。','图形里的相邻片元差分要有画面上下文。'],
 ['编辑和观察','积木商城负责找与拿。变量板负责查看和改值。舞台读数用来观察运行状态。']
]);
let r=table(x2,68,col,'接线与作用域   /   一条全语言规则',purple,[
 ['来源决定身份','读数按来源标识识别。显示名相同也不能顺手接到另一格。','求和与求积的下标只在每一项内有效，自己的上下限读不到它。'],
 ['定义一次','写下「攻击」就能在本角色里调用。调用积木由定义生成，无需另行登记。','熊什么时候出招，写在各个调用处。想改这一招的动作，只改定义。'],
 ['失去来源','仓主已定，失去来源的线自动断开，接收槽留空。其余接线保留。','能否删除来源是另一个决定。空槽如何运行也要单独确定。'],
 ['程序现状','参数或求和下标越界时，解释器仍可能提示后取 0。自动断线还未全面实现。','foreach 的 item、for 的 i、逐对遍历的 k 和 v，建议只在各自循环体内可用。']
]);
box(x2,r,col,90,'#f3eefa',5);text(x2+12,r+24,'移出循环体时，只断开失效的那根线',17,purple,700);
for(const [dx,word,c] of [[13,'item',blue],[429,'空槽',amber]]){
 box(x2+dx,r+34,331,44,green,7);text(x2+dx+14,r+63,'移动',17,'white',650);
 box(x2+dx+81,r+40,82,32,'white',7);text(x2+dx+122,r+62,word,17,c,700,'middle');
 text(x2+dx+190,r+63,'×     2      步',18,'white',650)
}
text(x2+385,r+64,'→',26,ink,700,'middle');r+=103;
r=table(x2,r,col,'函数与参数   /   换写法时保留输入',amber,[
 ['角色对应','同样两个槽，atan2 先 y 后 x，hypot 常写成先 x 后 y。','用 atan2(y, x) → hypot(x, y) → atan2(y, x) 检查接线有没有交换。'],
 ['槽数变化','min、max、hypot 各有两数和三数版本。增加一个槽时保留原来两个。','少一个槽时，旧输入仍有来源。移到旁边和断开失效的来源是两种操作。'],
 ['按用途查找','幂、根号、分数用积木本身表达层次。试验区可直接改分子、分母和根次。','激活与 sin 同属数学。每条曲线有一个主输入，参数各有名字和自己的槽。']
]);
let y=Math.max(l,r);
y=table(M,y,W-2*M,'积木商城   /   同一件事可以从几个地方找到',ink,[
 ['三级陈列','供应商下面有多个展位，展位里放互换组。同组的积木用下拉互换。为了可发现性，一组可以摆出好几块，也可以并排，比如加减乘除。'],
 ['归并与切换','按用途选函数，选好再长出槽。下拉改循环保留循环体。四则运算可以出现在几个展位，引用同一个定义。'],
 ['发现','让从未听过「广播」的人看到几段脚本可以一起开始。各展位独立选择陈列，还没做的用灰色占位摆着。搜索查全库。是否看见一个入口不改变作品的依赖。']
]);
end('02-语言特性.svg','语言特性',y+41,'按职责整理  ·  语言单、变量板单、值与错误、编辑手感  /  src/vm.ts、procedures.ts、sum-blocks.ts','GPT-6（小版本、变体未知）· Codex · 2026-12-30 美东');
const definitions=Object.entries(registry).map(([k,v])=>'const '+k+'='+JSON.stringify(v).replaceAll('<','\\u003c')+';').join('\n');
const html=read('手册.template.html')
 .replaceAll('__VERSION__',version)
 .replace('/*REGISTRY*/',()=>definitions)
 .replace('/*NEURONS*/',()=>read('neurons.js')+'\n'+read('matrices.js'))
 .replace('<!--PAGES-->',()=>pages.join(''))
 .replace('<!doctype html>','<!doctype html>\n<!-- 由手册.gen.mjs 生成，请修改模板或注册表。 -->');
write('手册.html',html);
console.log(version,sourceCodes.length,'个固定入口',codes.length,'个示例',positions,'个试排位置，另有',responses.length,'条一元响应曲线。',check?'生成物一致':'已生成 2 页 SVG 和独立 HTML');
