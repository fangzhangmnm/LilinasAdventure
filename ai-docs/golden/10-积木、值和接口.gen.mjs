// GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）
// 单页讨论稿。用现行积木树和张量库核对数例，图上的接口不是已经实现的积木。
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {flatten,Vm} from '../../src/vm.ts';
import * as T from '../../src/tensor/index.ts';
import {STARTER_ART} from '../../src/starter-art.ts';
import {oneScene} from '../../test/one-scene.mjs';

const name='10-积木、值和接口';
const target=new URL('./'+name+'.svg',import.meta.url);
const author='GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）';
const num=(id,NUM)=>({id,type:'la_number',fields:{NUM}});
const ast={id:'plus',type:'op_add',inputs:{A:{block:num('one',1)},B:{block:num('two',2)}}};
const nodes=flatten([ast]).nodes;
assert.deepEqual(nodes.get('plus').inputs,{A:'one',B:'two'});
const sample={id:'L',name:'莉莉娜',x:0,y:0,direction:90,rotationStyle:'left-right',costumeId:'a',costumeIds:['a'],soundIds:[],volume:100,size:100,visible:true,scripts:{languageVersion:0,blocks:[]}};
const vm=new Vm({...oneScene(sample),framesPerSecond:30,variables:[],sounds:[],messages:[]},new Map());
const total=vm.report('L',ast);
assert.equal(total,3);
assert.equal(vm.report('L',num('other',3)),total);
// Two JS cells model the proposed semantics. Only the vector addition is an existing library operation.
const W={value:T.nested([1,2])}, V={value:W.value}, old=W.value, ref=W;
const delta=T.nested([3,4]);
W.value=T.add(W.value,delta);
assert.deepEqual(T.rows(old),[1,2]);
assert.deepEqual(T.rows(V.value),[1,2]);
assert.deepEqual(T.rows(ref.value),[4,6]);
const vec=x=>'['+T.rows(x).join(', ')+']';
const Wd=1520,H=1344, L=26,R=1494;
const ink='#162f46',mid='#415c70',blue='#21568b',green='#08665d',berry='#683d82',rust='#944716',
 white='#fff',paper='#f8faf9',ice='#e7f1fc',mint='#ddf3eb',lilac='#f2eaf9',sand='#fff0dc',line='#cad6de';
const out=[], push=x=>out.push(x);
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function rect(x,y,w,h,c,r=0,s='none'){push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+s+'"/>')}
function text(x,y,str,size=21,fill=ink,weight=500,width=Wd-x-24,anchor='start'){
  push('<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" data-width="'+width+'">'+esc(str)+'</text>');
}
function midtext(x,y,str,size,c,b,w){text(x,y,str,size,c,b,w,'middle')}
function path(d,c=mid,arrow=false,stroke=2.4) {
  push('<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+stroke+'" stroke-linecap="round" stroke-linejoin="round"'+(arrow?' marker-end="url(#arr)"':'')+'/>')
}
function wire(x,y,end){path('M'+x+' '+y+'H'+(end-6),mid,true)}
function box(x,y,w,h,word,c,bg,size=21,weight=650) {
  rect(x,y,w,h,bg,7);
  midtext(x+w/2,y+h/2+size*.35,word,size,c,weight,w-12);
}
function section(x,y,w,h,num,title,tag,c){
  rect(x,y,w,h,white,6,line);
  rect(x,y,w,47,c,5);
  text(x+16,y+32,num+'　'+title,23,white,700,w-205);
  text(x+w-15,y+31,tag,17,white,600,180,'end');
}
function addBlock(x,y,filled=true,scale=1) {
  push('<g transform="translate('+x+' '+y+') scale('+scale+')">');
  rect(0,0,160,58,green,22);
  for(const [k,j] of [[0,12],[1,96]]) {
    rect(j,10,52,38,white,18);
    if(filled)midtext(j+26,38,nodes.get(k?'two':'one').fields.NUM,25,green,750,46);
  }
  midtext(80,39,'+',30,white,700,29);
  push('</g>');
}
function lily(x,y,size=65) {
  push('<image x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" style="image-rendering:pixelated" xlink:href="'+STARTER_ART[0].costumes[0].image+'"/>');
}
function hat(x,y,w,label) {
  push('<g transform="translate('+x+' '+y+')">');
  push('<path d="M0 19 Q40 -9 95 12 H'+(w-6)+'q6 0 6 6v34H49l-6 6H26l-6-6H0Z" fill="'+berry+'"/>');
  midtext(w/2,40,label,19,white,650,w-18);push('</g>');
}
push('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+Wd+'" height="'+H+'" viewBox="0 0 '+Wd+' '+H+'" role="img" aria-labelledby="title desc" font-family="Noto Sans CJK SC,Microsoft YaHei,PingFang SC,sans-serif">');
push('<title id="title">积木、值和接口</title><desc id="desc">用加法与莉莉娜说明程序数据和使用它的接口。给一个加号接上舞台画法，再看权重 W 更新前后的值与引用。</desc>');
push('<defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6.5" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7Z" fill="'+mid+'"/></marker></defs>');
rect(0,0,Wd,H,paper);
text(L,51,'积木、值和接口',36,ink,800,345);
text(351,49,'第一章　数据结构',22,mid,600,310);
text(R,48,'莉莉娜的语言手册　／　10　　 讨论稿',19,mid,650,530,'end');
section(L,78,1468,306,'1.1','积木是一份数据。谁来读它，想从它得到什么？','设计方向 · 接口举例',blue);
const columns=[52,415,678,1100];
for(const [i,h] of ['拿到的东西','谁来读','要它回答的问题','这一次得到'].entries())text(columns[i],158,h,18,mid,650,270);
for(const [i,row] of [
  ['加法模板','积木商城','新建时给作者哪种积木？','一块留着两个空位的加号'],
  ['放好的加法','编辑器','左边和右边各接着谁？','左边是 1，右边是 2'],
  ['同一块加法','求值器','两边的数加起来是多少？','数值 '+total],
  ['七号莉莉娜','舞台','这一帧要画什么？','她此刻的造型']
].entries()){
  const y=171+i*51;
  rect(27,y,1466,50,i%2?white:'#f0f5f8');
  if(i<3)addBlock(51,y+5,i!==0,.68);else lily(82,y+1,48);
  text(187,y+33,row[0],20,ink,650,200);
  text(columns[1],y+33,row[1],21,blue,700,215);
  text(columns[2],y+33,row[2],20,ink,500,395);
  text(columns[3],y+33,row[3],20,ink,600,360);
}
section(L,401,1468,293,'1.2','把「舞台问我画什么」拖给这一块加号，会发生什么？','试案 · 先试一顶帽子',berry);
hat(53,475,292,'当舞台问我画什么');
lily(85,548,61);
text(165,578,'回答「我的造型」',20,ink,650,214);
text(165,604,'原先由莉莉娜回答',17,mid,500,224);
wire(361,513,451);
text(405,492,'拖过去',17,berry,600,96,'middle');
rect(464,467,465,158,lilac,7);
hat(481,476,276,'当舞台问我画什么');
addBlock(778,497,true,.81);
text(486,567,'「我的造型」指向哪里？',22,berry,700,430);
text(486,600,'加号没有造型。这里有一根线要补。',20,ink,500,430);
wire(941,544,1006);
rect(1022,467,449,158,mint,7);
text(1043,503,'把回答接到「我的积木外形」',21,green,700,403);
rect(1043,518,147,67,ink,4);
addBlock(1054,529,true,.77);
text(1210,558,'舞台画出这块算式',20,ink,600,249);
text(1043,611,'它仍然能参加计算，求值才得到 3。',19,ink,500,415);
rect(44,638,1430,42,'#f7f4fa',4);
text(59,666,'只拖问题，留空等作者答。拖整段实现，检查「我的造型」接到谁。拖七号的引用，舞台仍问七号，七号换装时画面跟着变。',19,berry,550,1400);
section(L,712,725,315,'1.3','两个格子起初装着同一个值','设计共识',green);
section(769,712,725,315,'1.4','普通赋值可以先看完整算式','计算试案',blue);
text(46,795,'甲和乙各有自己的权重格。起初两格的数相同。',20,ink,500,675);
box(49,815,152,52,'甲的 W',white,green);
box(49,881,152,52,'乙的 V',white,green);
box(236,815,134,52,vec(old),green,mint,22);
box(236,881,134,52,vec(V.value),green,mint,22);
wire(204,841,234);wire(204,907,234);
box(545,815,163,52,vec(ref.value),white,green,23);
box(545,881,163,52,vec(V.value),green,mint,22);
midtext(456,834,'加 '+vec(delta),17,blue,650,155);
midtext(456,900,'未写入',17,mid,500,155);
wire(384,849,533);wire(384,915,533);
text(49,968,'递甲的 W 这格，稍后读到 [4, 6]。',20,green,650,674);
text(49,1003,'递更新前的值，稍后拿到的仍是 [1, 2]。',20,ink,550,674);
text(790,795,'例如  W ← W + Δ　　右边已经是一棵积木树。',20,ink,550,670);
box(792,816,151,44,'读旧 W',blue,ice,19);
box(792,876,151,44,'读 Δ',blue,ice,19);
path('M948 838H975V854H1003',mid,true);path('M948 898H975V882H1003',mid,true);
box(1010,839,126,58,'相加',white,blue,21);
wire(1144,868,1199);box(1207,839,240,58,'算完，写回 W',green,mint,20);
text(792,960,'编译时可先安排怎么算。执行时读本次输入。',20,blue,650,675);
text(792,996,'优化须保留数值语义、取样和写入的次数与次序。',19,ink,500,675);
section(L,1044,1468,218,'1.5','先分清递过去的是什么','讨论例',ink);
const cases=[
  ['积木原稿','1 + 2 和 3 求值相同。看原稿时，一个有两个输入，一个是字面量。'],
  ['组合结构','复制一份春游名单，删掉一行只改新名单。两份名单仍能指向同一个小明。'],
  ['宿主对象','两人可以拿到同一台运行中的虚拟机的引用。要各跑一台，需要另外创建实例。'],
];
for (const [i,[a,b]] of cases.entries()){
 const y=1101+i*51;
 box(47,y,198,42,a,[blue,green,berry][i],[ice,mint,lilac][i],19);
 text(265,y+29,b,20,ink,500,1200);
}
path('M26 1283H1494',line,false,1.5);
text(26,1315,'张量布局见第 05 页。算例由数值库与解释器核对。帽子、画法和名单是讨论例。',16,mid,500,910);
text(R,1315,author,15,mid,500,525,'end');
const svg=out.join('\n')+'\n</svg>\n';
if(process.argv.includes('--check'))assert.equal(readFileSync(target,'utf8'),svg);
else writeFileSync(target,svg);
console.log(name,process.argv.includes('--check')?'一致':'已生成',Wd,H);
