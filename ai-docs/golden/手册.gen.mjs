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
for(const id of picks)assert(codes.includes(id),id);
for(const name of Object.values(cross).flat())assert(groups.some(g=>g.name===name),name);
for(const p of Object.values(presets))assert(p.length===packages.length&&/^[012]+$/.test(p));
const positions=groups.length+Object.values(cross).flat().length;
const stamp='GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东';
const ink='#19324a',muted='#476174',paper='#f4f7fa',green='#067766',blue='#225cb0',amber='#99500a',purple='#7041a0',red='#b54822';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const pages=[];
let out=[];
function box(x,y,w,h,c='white',r=17,edge='none',dash=''){
 out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+edge+'" stroke-width="2" stroke-dasharray="'+(dash||'none')+'"/>')
}
function text(x,y,t,size=21,color=ink,weight=500,anchor='start'){
 out.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" text-anchor="'+anchor+'">'+esc(t)+'</text>')
}
function line(x1,y1,x2,y2,color){
 out.push('<path d="M '+x1+' '+y1+' L '+x2+' '+y2+'" fill="none" stroke="'+color+'" stroke-width="3"/>')
}
function tag(x,y,w,caption,color){
 box(x,y,w,36,color,9);text(x+w/2,y+25,caption,18,'white',700,'middle')
}
function begin(title,caption){
 out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" width="1440" height="900" role="img" aria-label="'+esc(title)+'" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif">',
 '<title>'+esc(title)+'</title><desc>'+esc(caption)+'</desc><!-- '+stamp+' · 由手册.gen.mjs 生成 -->'];
 box(0,0,1440,900,paper,0);
 text(48,47,'莉莉娜   /   语言与积木   ·   '+version,18,blue,700);
 text(1392,47,'0'+(pages.length+1)+'    /    03',20,muted,700,'end');
 text(48,104,title,40,ink,800);
 text(48,145,caption,22,muted);
}
function end(file,ref){
 line(48,838,1392,838,'#d5dfe7');text(48,874,ref,16,muted);text(1392,874,stamp,15,muted,500,'end');
 out.push('</svg>');const svg=out.join('\n')+'\n';pages.push(svg);write(file,svg)
}
function cell(x,y,w,title,body,color){
 box(x,y,w,111,'white',14,'#dae4eb');box(x+16,y+20,6,70,color,3);
 text(x+40,y+43,title,24,color,700);text(x+40,y+82,body,19);
}

begin('语言核心与周边','把一段程序搬到别的宿主。哪些规则跟着它走，哪些能力要由新环境提供？');
box(48,176,1344,244,'#e2edf7');
tag(68,195,125,'语言核心',blue);
text(216,220,'换掉舞台，仍要读得懂同一段程序',22,ink,700);
cell(68,249,420,'基本控制','顺序、分支、循环、退出',blue);
cell(510,249,420,'名字、值与作用域','表达式、赋值、参数和局部名字',blue);
cell(952,249,420,'例程、协程与消息','调用、广播、等待、打断',blue);
text(68,396,'各主题共用接线规则。失去来源的线自动断开，接收槽留空。第 2 页对照规则与当前实现。',19,blue,650);
line(720,420,720,450,'#88a6bf');
box(48,450,1344,104,'#233f5b');
text(74,491,'运行时',25,'white',700);
text(74,526,'vm.ts',18,'#bddcfb');
text(245,490,'执行脚本、保存调用栈、安排下一拍、投递消息。时钟和随机源需要明确约定。',22,'white');
text(245,526,'当前同一个 VM 还操作角色、镜头和碰撞。这里按职责读，代码尚未拆成这些包。',18,'#d6e6f2');
[258,720,1182].forEach(x=>line(x,554,x,584,'#88a6bf'));
cell(48,584,428,'可移植的计算','根号、三角、插值、求和与求积',green);
cell(506,584,428,'宿主提供的世界','角色、坐标、碰撞、输入、声音',amber);
cell(964,584,428,'编辑与观察','积木商城、变量板、读数、搜索',purple);
box(48,723,1344,88,'white',14);
text(71,760,'读一条线',20,blue,700);text(240,760,'鼠标 x     →     sin ( x )     →     说出结果',24,ink,700);
text(240,793,'指针位置和说话泡泡依赖舞台。中间计算只用传进来的数。四则运算可以出现在多个主题里。',19,muted);
end('01-语言核心与周边.svg','职责图  ·  src/vm.ts、calc.ts、project.ts、block-defs.ts  /  语言单与接线通则');
begin('接线与作用域','全语言的编辑规则     一根线失去来源，就把这根线断开，原来的输入槽留空。');
function sample(x,live){
 const c=live?blue:red;
 box(x,178,654,353,'white',18,'#d8e1e8');
 tag(x+25,202,105,live?'编辑前':'编辑后',c);
 text(x+149,228,live?'使用这一段定义的局部值':'这段代码被移出原作用域',22,ink,700);
 if(live){
  box(x+26,263,602,218,'#eef5ff',15,'#85a6cb','9 5');
  text(x+49,302,'局部名字',19,blue,650);tag(x+153,276,75,'步长',blue);

 }else{
  text(x+48,301,'留在外面的同名变量',19,muted);tag(x+258,276,75,'步长','#677e93');
 }
 box(x+44,339,544,63,green,13);
 text(x+66,380,'移动',22,'white',700);text(x+555,380,'步',22,'white',700,'end');
 box(x+232,350,111,41,live?'#dbeeff':'#fff1e2',12,live?'#dbeeff':'#ffba66',live?'':'6 4');
 if(live)out.push('<path d="M '+(x+190)+' 312 v 9 q 0 6 8 6 h 81 q 8 0 8 8 v 15" stroke="'+blue+'" stroke-width="4" fill="none"/>');
 text(x+287,378,live?'步长':'空槽',19,c,700,'middle');
 text(x+374,378,'×',22,'white',700,'middle');
 box(x+410,350,94,41,'white',12);text(x+457,378,'2',20,green,750,'middle');
 text(x+48,449,live?'只看名字会漏掉这根线的来源。':'保留乘法和 2，不自动接同名的步长。',20,live?ink:c,650);
 text(x+26,508,live?'例子里的“步长”由外层提供。':'图解的是编辑结果。空槽运行时的值另议。',17,muted);
}
sample(48,true);sample(738,false);
tag(48,557,152,'当前程序',green);
text(222,583,'已经按来源标识找参数和求和下标，尚未普遍实现自动断线。',22,ink,700);
cell(48,619,660,'参数和下标越界','现有解释器找不到对应参数或下标时提示并取 0。',green);
cell(732,619,660,'名字相同，来源可以不同','求和下标按标识找所属表达式，改显示字母不换线。',green);
box(48,750,1344,65,'#fff2df',12);
text(72,791,'区分三件事',20,amber,750);
text(240,791,'能否删除来源、来源失效后怎样断线、空槽如何运行。此处只规定第二件。',21,ink);
end('02-接线与作用域.svg','语言单  /  src/sum-blocks.ts、procedures.ts、vm.ts  ·  上图为规则示意，下面为版本实况');

begin('积木商城索引','按用途重排已有积木。'+sourceCodes.length+' 个固定位置归入 '+groups.length+' 组，计入跨主题复用后陈列在 '+positions+' 个位置。分组供试用。');

function indexCard(p,x,y,w,h){
 const [title,c]=packages[p],extra=cross[p]||[],items=groups.filter(g=>g.pkg===p).map(g=>g.name);
 box(x,y,w,h,'white',15,'#d8e1e8');
 tag(x+17,y+16,140,title,c);
 text(x+w-17,y+42,items.length+' 组'+(extra.length?'  +  '+extra.length+' 共用':''),17,muted,600,'end');
 let xx=x+18,yy=y+86;
 for(const [name,shared] of [...extra.map(v=>[v,true]),...items.map(v=>[v,false])]){
  const str=(shared?'↗ ':'')+name,sw=str.length*19;
  if(xx+sw>x+w-12){xx=x+18;yy+=33}
  assert(yy<y+h-4,title+' 换行超出卡片');
  text(xx,yy,str,18,shared?c:ink,shared?700:500);xx+=sw+21
 }
}
indexCard(0,48,178,428,153);
indexCard(1,48,348,428,190);
indexCard(3,48,555,428,183);
indexCard(4,506,178,428,342);
indexCard(5,506,537,428,201);
indexCard(2,964,178,428,233);
indexCard(6,964,428,428,155);
indexCard(7,964,600,428,138);
text(48,777,'↗  同一组积木，多处可找。「发现」专门展示可能想不到去搜的做法。例如一个广播可以同时唤起多段脚本。',20,blue,650);
text(48,810,'按普通角色统计。新建按钮、作品里的全局变量、普通调用和尾调用另计。试案中的遍历语法未算入现有能力。',18,muted);
end('03-积木索引.svg','手册的主题索引  ·  registry.mjs  /  核对 src/block-defs.ts、procedure-blocks.ts、calc.ts');
const definitions=Object.entries(registry).map(([k,v])=>'const '+k+'='+JSON.stringify(v).replaceAll('<','\\u003c')+';').join('\n');
const html=read('手册.template.html')
 .replaceAll('__VERSION__',version)
 .replace('/*REGISTRY*/',()=>definitions)
 .replace('<!--PAGES-->',()=>pages.join(''))
 .replace('<!doctype html>','<!doctype html>\n<!-- 由手册.gen.mjs 生成，请修改模板或注册表。 -->');
write('手册.html',html);
console.log(version,sourceCodes.length,'个固定入口',codes.length,'个示例',groups.length,'组',positions,'个陈列位置。',check?'生成物一致':'已生成 3 页 SVG 和独立 HTML');
