// GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东。node ai-docs/golden/手册.gen.mjs [--check]
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {FN1,FN2,FN3,CONSTANTS} from '../../src/calc.ts';
import {APP_VERSION} from '../../src/version.ts';
import * as registry from './registry.mjs';

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const check=process.argv.includes('--check');
const version=APP_VERSION.split('-')[0];
const {groups,packages,cross,picks,presets}=registry;
const write=(name,data)=>{
 const file=new URL(name,import.meta.url);
 if(check)assert(read(name)===data,'手册已变，请重新生成 '+name);
 else writeFileSync(file,data);
};

// Verify fixed placements without loading the browser-only Blockly bundle.
// Global names, buttons and calls constructed from a particular project are excluded.
const source=read('../../src/block-defs.ts');
const slice=(s,a,b)=>{assert(s.includes(a)&&s.includes(b));return s.split(a)[1].split(b)[0]};
const constants=read('../../src/project.ts')+'\n'+read('../../src/procedures.ts');
const codeFor=name=>name.startsWith('"')?JSON.parse(name):constants.match(new RegExp('export const '+name+' = "([^"]+)"'))[1];
const ordinary=slice(source,'export const TOOLBOX =','export const DIRECTOR_TOOLBOX');
const boards=source.split('export function variableCategory(')[1].split('\n}')[0];
const procedures=slice(read('../../src/procedure-blocks.ts'),'function procedureCategory(','function setUpProcedures');
const inPalette=[...ordinary.matchAll(/\bb\("([^"]+)"/g)].map(m=>m[1]);
const data=[...boards.matchAll(/\bb\(("[^"]+"|[A-Z_]+)\s*[,)]/g)].map(m=>m[1]).filter(t=>t!=='NAME_BLOCK').map(codeFor);
const custom=[...procedures.matchAll(/kind: "block", type: ([A-Z_]+)\s*}/g)].map(m=>codeFor(m[1]));
assert(data.length>0&&custom.length>0&&inPalette.length>0);
const sourceCodes=[...inPalette,...data,...custom];
const menus={op_fn1:FN1,op_fn2:FN2,op_fn3:FN3,op_constant:CONSTANTS};
const options=sourceCodes.flatMap(type=>{
 if(type==='control_stop')return [];
 if(!menus[type])return [type];
 return Object.keys(menus[type]).filter(k=>type!=='op_fn1'||k!=='round').map(k=>type+':'+k)
});
options.push(...Array.from(ordinary.matchAll(/b\("control_stop", undefined, \{ WHAT: "([^"]+)" \}/g),m=>'control_stop:'+m[1]));
const codes=groups.flatMap(g=>g.items.map(item=>item.code)).filter(id=>!id.startsWith('plan:'));
assert.deepEqual(codes.slice().sort(),options.sort(),'固定入口或函数菜单变了，请核对 registry.mjs');
assert.equal(new Set(codes).size,codes.length);
assert.equal(new Set(groups.map(g=>g.name)).size,groups.length);
for(const id of picks)assert(groups.some(g=>g.items.some(e=>e.code===id)),id);
for(const name of Object.values(cross).flat())assert(groups.some(g=>g.name===name),name);
for(const p of Object.values(presets))assert(p.length===packages.length&&/^[012]+$/.test(p));
const positions=groups.filter(g=>!g.items[0].fn&&!g.items[0].lab).length+Object.values(cross).flat().length;
const {mathSections}=registry;
const responses=groups.flatMap(g=>g.items).filter(e=>e.fn);
const mathList=mathSections.flatMap(([,items])=>items);
const forPkg=p=>groups.filter(g=>g.pkg===p).map(g=>g.name);
assert.deepEqual([...mathList].sort(),[...cross[2],...forPkg(2)].sort());
assert.equal(new Set(responses.map(e=>e.fn)).size,responses.length);
for(const e of responses)assert(e.x.length===5&&e.params.every(p=>p.length===5));
const stamp='GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东';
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
function end(file,title,height,note){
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
const brief={
 '循环':'重复 N 次 / 一直 / 直到条件成立',
 '分支':'如果 / 如果…否则','按条件取值':'满足条件取 A，否则取 B','做一段':'自制积木与局部名字',
 '退出':'离开当前调用或脚本','停止全部脚本':'停止所有脚本','变量板':'实例各有一份','常量板':'同种角色共享，脚本只读',
 '改变量':'设为 / 增加','组合条件':'与 / 或','条件取反':'非','连接文字':'拼接两段文字','文字模板':'按槽填入值',
 '取整与拆数':'round / floor / ceil / trunc / fract','大小与范围':'min、max（两数或三数） / clamp',
 '符号与绝对值':'取负 / abs / sign','余数':'mod','幂与根':'幂 / 平方根 / n 次根','指数与对数':'exp / ln / log₁₀ / 指定底数',
 '方向与长度':'atan2 / hypot（平面或空间）','角度换算':'角度 → 弧度','求和与求积':'Σ、Π · 可拖出下标',
 '插值与阶跃':'lerp（mix）/ step / smoothstep',
 '广播':'发送 / 并等待 / 只给自己','收到消息时':'启动一段接收脚本','等待':'等秒数 / 条件 / 下一次广播','允许打断':'收到指定广播就放弃这一段','随机数':'两端之间取数',
 '上场时':'角色或场景上场','移动':'沿当前方向走 N 步','转向':'左转 / 右转','面向':'角度 / 目标','旋转方式':'左右翻转 / 自由旋转 / 不旋转',
 '说话':'说 / 说 N 秒','切换造型':'指定造型 / 下一个','改坐标':'x 或 y，设为或增加','碰撞':'碰到目标 / 指定双方类别','生成':'我的位置 / 相对位置 / 绝对位置',
 '删除此克隆体':'移除正在运行的克隆体','上场与下场':'上场 / 下场','切换场景':'切换正在演出的场景','按键时':'按键事件','点击角色时':'角色点击事件',
 '播放':'立即继续 / 等待播完','停止所有声音':'停止播放','清除音效':'重置音效','读音量':'当前音量','音效':'音调或左右平衡，增加或设为'
};
function catalog(pkg,x,y){
 const [name,c]=packages[pkg],top=y;
 const source=pkg===2?mathSections:[['',[...(cross[pkg]||[]),...forPkg(pkg)]]];
 const title=name;
 const meta=pkg===2?mathSections.length+' 个子区':packages[pkg][2];
 box(x,y,C,33,c,4);text(x+11,y+23,title,19,'white',700);text(x+C-11,y+22,meta,15,'white',550,'end');y+=33;
 let index=0;
 for(const [section,list] of source){
  if(section){box(x,y,C,25,'#e0f0eb');text(x+11,y+18,section,16,c,700);y+=25}
  for(const name of list){
   const i=ids.get(name),g=groups[i],link=pkg!==g.pkg;
   const words=g.items.filter(e=>!e.code.startsWith('plan:')||e.fn||e.lab).map(e=>e.label);
   const lines=brief[name]?[brief[name]]:split(words,22.2);
   const h=lines.length*22+7;
   const j=name==='幂与根'?1:0;
   out.push('<g data-demo="'+i+','+j+'" aria-label="试一试'+esc(name)+'">');
   box(x,y,C,h,index++%2?'#eff3f6':'white');
   text(x+10,y+20,(link?'↗ ':'')+name,16,c,700);
   lines.forEach((s,k)=>text(x+141,y+20+k*22,s,16));
   line(x+130,y,x+130,y+h);out.push('</g>');y+=h
  }
 }
 box(x,top,C,y-top,'none',4,'#c7d3dc');return y+10
}
begin('积木列表','点一行试用。↗ 同一组也在别处。当前 '+sourceCodes.length+' 个固定位置归成 '+groups.filter(g=>!g.items[0].fn&&!g.items[0].lab).length+' 组，另有 '+responses.length+' 条一元曲线和矩阵试算。');
const bottoms=[[0,1,3,7],[2],[4,5,6]].map((list,i)=>list.reduce((y,p)=>catalog(p,M+i*(C+G),y),68));
const common=[
 ['神经激活','ReLU(x)','max(x, 0)'],
 ['金融','看涨到期支付','ReLU(S − K)'],
 ['生态','Holling II','米氏  V=1/h，K=1/(ah)'],
 ['插值与阶跃','线性插值 lerp','mix(a, b, t)'],
 ['方向与长度','平面长度 hypot','length(vec2(x, y))']
];
const commonIds=['ReLU','Call','Holling','lerp','hypot'];
let by=bottoms[0];
box(M,by,C,33,blue,4);text(M+11,by+23,'跨领域对照   /   同一个算式',18,'white',700);
by+=33;
common.forEach(([name,op,glsl],k)=>{
 const i=ids.get(name),j=groups[i].items.findIndex(e=>(e.fn||e.code.split(':').at(-1))===commonIds[k]);
 assert(j>=0);out.push('<g data-demo="'+i+','+j+'" aria-label="'+esc(op)+'">');box(M,by,C,29,k%2?'#eff3f6':'white');
 text(M+10,by+20,op,16,blue,700);text(M+206,by+20,'↔',16,muted);text(M+251,by+20,glsl,16);
 out.push('</g>');by+=29
});
bottoms[0]=by+9;
end('01-积木列表.svg','积木列表',Math.max(...bottoms)+42,'按普通角色统计。作品里新建的变量和调用另计。激活函数也可搜「××神经元」。Swish 与 SiLU 共用一项。');
begin('语言特性','基本控制、值、消息和作用域放在一起读。下方区分仓主决定、当前实现和手册试验。');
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
 ['循环','次数在入口读取并四舍五入。「直到」在每圈开始前检查，真就停止。','「一直重复」没有后接口。循环体中途等待时，外层不会重新检查条件。'],
 ['例程与局部','自制积木接收参数，「做」可以声明局部名字。调用和返回有自己的边界。','「执行并退出」把当前位置交给被调用者。退出和停止所有脚本作用范围不同。'],
 ['协程与消息','广播可同时唤起多段脚本。「并等待」等这批接收脚本。给自己只通知本实例。','等待广播从此刻等下一次消息。允许打断的区域能在内部等待时被中止。'],
 ['值与状态','数、文字和真假可以接到输入槽。变量存状态，读值时取当时的内容。','列表已定为一等值。仓主要逐项遍历 foreach，相关积木还在试验。']
]);
l=table(M,l,col,'运行时与周边   /   换宿主要重新核对什么',green,[
 ['执行与时间','VM 管调用、任务、消息和每一拍。循环通常让到下一帧，不刷新屏幕时有例外。','等待、随机源和事件的时机要有约定。当前 VM 也直接操作角色与镜头。'],
 ['可移植计算','sin、开方、插值等只依赖输入。求和与求积还需要语言绑定下标。','例如 鼠标 x → sin(x) → 说出结果。只有中间这一步不依赖舞台。'],
 ['宿主能力','坐标、碰撞、角色、场景、按键、声音。导演没有自己的场景。','图形里的相邻片元差分要有画面上下文。'],
 ['编辑和观察','积木商城负责找与拿。变量板负责查看和改值。舞台读数用来观察运行状态。']
]);
let r=table(x2,68,col,'接线与作用域   /   一条全语言规则',purple,[
 ['来源决定身份','读数按来源标识识别。显示名相同也不能顺手接到另一格。','求和与求积的下标只在每一项内有效，自己的上下限读不到它。'],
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
 ['按用途查找','幂、根号、分数用积木本身表达层次。试验区可直接改分子、分母和根次。','激活与 sin 同属数学。每条曲线有一个主输入，参数在曲线旁调。']
]);
let y=Math.max(l,r);
y=table(M,y,W-2*M,'积木商城   /   同一件事可以从几个地方找到',ink,[
 ['归并与切换','按用途选函数，选好再长出槽。下拉改循环保留循环体。四则运算可以出现在值与状态、数学、二维舞台，引用同一个定义。'],
 ['发现','让从未听过「广播」的人看到几段脚本可以一起开始。各包独立选择陈列，搜索查全库。是否看见一个入口不改变作品的依赖。']
]);
end('02-语言特性.svg','语言特性',y+41,'按职责整理  ·  语言单、变量板单、值与错误、编辑手感  /  src/vm.ts、procedures.ts、sum-blocks.ts');
const definitions=Object.entries(registry).map(([k,v])=>'const '+k+'='+JSON.stringify(v).replaceAll('<','\\u003c')+';').join('\n');
const html=read('手册.template.html')
 .replaceAll('__VERSION__',version)
 .replace('/*REGISTRY*/',()=>definitions)
 .replace('/*NEURONS*/',()=>read('neurons.js')+'\n'+read('matrices.js'))
 .replace('<!--PAGES-->',()=>pages.join(''))
 .replace('<!doctype html>','<!doctype html>\n<!-- 由手册.gen.mjs 生成，请修改模板或注册表。 -->');
write('手册.html',html);
console.log(version,sourceCodes.length,'个固定入口',codes.length,'个示例',positions,'个试排位置，另有',responses.length,'条曲线试算。',check?'生成物一致':'已生成 2 页 SVG 和独立 HTML');
