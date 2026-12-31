// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）。沿用 Claude Code 第 08 页标题。
// node ai-docs/golden/08-科学计算的精确和近似.gen.mjs [--check] [--tsv]
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pair,value,remainder} from './08-samples.mjs';
import {definitionOf} from '../../src/definitions.ts';
import {numberText} from '../../src/number-text.ts';
import {isApprox,derivative,integral,solve} from '../../src/numeric.ts';
import {isEqual} from '../../src/values.ts';
import * as T from '../../src/tensor/index.ts';

const target = new URL('./08-科学计算的精确和近似.svg', import.meta.url);
const {rows,versions:v} = JSON.parse(readFileSync(new URL('./08-reference.json', import.meta.url),'utf8'));
const title = '科学计算的精确和近似';
const author = 'GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）';
const n = 2**27;
let unsure=false;
const parts=[];
function group(label){ parts.push({label,items:[]}); }
function addCase(id,name,algorithm,actual,opened){
  assert.ok(rows[id] && typeof actual==='number',id);
  parts.at(-1).items.push({id,name,algorithm,actual,opened});
}
function calc(id,name,algorithm,key,...args){
  const [type,fn]=key.split(':');
  if(definitionOf(type,fn)) {
    const [a,b]=pair(key,...args);
    addCase(id,name,algorithm,a.value,b.value);
  } else addCase(id,name,algorithm,value(key,...args));
}
group('01    基本运算与舍入');
calc('sum','0.1 + 0.2','binary64 加法，最近偶数舍入','op_add',.1,.2);
calc('q','商 (1, 0.1)','由浮点余数反推，异号修正','op_quotient',1,.1);
calc('mod','余数 (1, 0.1)','浮点余数，非零时随除数符号','op_mod',1,.1);
calc('round','round(0.49999999999999994)','取最近整数，中点向 +∞','op_round',.49999999999999994);
calc('tie','round(−1.5)','中点向 +∞，NumPy rint 取偶¹','op_round',-1.5);
calc('sind','sin 180°','角度先折回，再转弧度','op_fn1:sind',180);
calc('sin','sin(π₆₄)    rad','二进制 π 近似值作输入','op_fn1:sin',Math.PI);
calc('hypot','hypot(3e200, 4e200)','二次幂缩放，补偿平方和','op_fn2:hypot',3e200,4e200);
calc('comb','C(200, 199)','取 min(r, n−r)，逐项乘除','op_choosing:combinations',200,199);
group('02    特殊函数、响应曲线与损失');
calc('erf','erf(1)','|x| < 2 用级数，相对项阈值 1e−17','op_fn1:erf',1);
calc('erfc','erfc(8)','2 ≤ x ≤ 27.5 用 120 层连分式','op_fn1:erfc',8);
calc('gamma','Γ(0.5)','Lanczos 近似，8 个分式项','op_fn1:gamma',.5);
calc('beta','B(90, 100)','合并 Lanczos 对数项','op_fn2:beta',90,100);
calc('j','J₂(3)','贝塞尔积分，45 点等距中点法','op_fn2:besselj',2,3);
calc('normal','Φ(−8)','erfc(8 / √2) / 2','op_normal:P',-8);
calc('sigmoid','Sigmoid(−40)    陡度 1','按符号分支，指数取 −|x|','op_curve:sigmoid',-40,1);
calc('soft','Softplus(−40)    锐度 1','max(x, 0) + log1p(exp(−|x|))','op_curve:softplus',-40,1);
calc('bce','二元交叉熵 (logit 40, 目标 1)','线性项 + log1p(exp(−|x|))','op_binaryloss',40,1);
calc('gelu','GELU(−3)    正态分布','x Φ(x)，Φ 由 erfc 计算','op_curve:gelu',-3);
calc('tanh','GELU(−3)    tanh 近似','三次项系数 0.044715，独立参照²','op_curve:gelu_tanh',-3);
group('03    张量库与数值积分');
addCase('norm','‖(3e200, 4e200)‖₂','按最大分量缩放后求平方和',T.norm(T.nested([3e200,4e200])));
addCase('tiny','‖(3e−200, 4e−200)‖₂','按最大分量缩放后求平方和',T.norm(T.nested([3e-200,4e-200])));
addCase('det','det [[n, n−1], [n+1, n]]','n = 2²⁷，直接按 ad − bc 展开',T.det(T.nested([[n,n-1],[n+1,n]])));
addCase('area','∫₀¹ x² dx','自适应 Gauss–Kronrod 7 / 15',integral(x=>x*x,0,1));
addCase('pulse','∫₀¹ 10⁵ · 1[x < 1e−5] dx','未指定断点，初始 8 段，全零检查',integral(x=>x<1e-5?1e5:0,0,1,()=>{unsure=true;}));
const all=parts.flatMap(p=>p.items);
assert.deepEqual(all.map(x=>x.id).sort(),Object.keys(rows).sort());
const W=1880,L=30,R=W-L,F=R-L;
const ink='#172e44', mid='#415b70', teal='#006b62', blue='#205795', ochre='#994213',red='#9c3028';
const paper='#f8faf9', rule='#c8d6df', gray='#657888';
const out=[],add=t=>out.push(t);
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function box(x,y,w,h,fill){add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`)}
function line(x,y,x2,y2,c=rule,w=1){add(`<path d="M${x} ${y} L${x2} ${y2}" stroke="${c}" stroke-width="${w}" fill="none"/>`)}
function txt(x,y,s,size=19,c=ink,bold=500,width=R-x,anchor='start'){
  add(`<text x="${x}" y="${y}" data-width="${width}" font-size="${size}" fill="${c}" font-weight="${bold}" text-anchor="${anchor}">${esc(s)}</text>`);
}
function right(x,y,s,size,c,bold,w){txt(x,y,s,size,c,bold,w,'end')}
function raw(x){
  if(x===undefined) return '';
  if(Object.is(x,-0)) return '-0';
  return String(x);
}
const fmt=x=>raw(x).replaceAll('-','−').replace('Infinity','∞').replace('e+','e');
const bits=new DataView(new ArrayBuffer(8));
function rank(x){
  bits.setFloat64(0,Math.abs(x));
  const k=bits.getBigUint64(0);
  return x<0?-k:k;
}
function delta(x,ref){
  if(x===undefined) return ['—',gray];
  if(Object.is(x,ref)) return ['=',teal];
  if(!Number.isFinite(x)) return [fmt(x),red];
  if(ref===0 && x===Number(rows.sin.ref)) return ['值 sin(π₆₄)',red];
  if(x===0 || ref===0 || Math.sign(x)!==Math.sign(ref)) return ['值 '+fmt(x),red];
  const d=rank(x)-rank(ref);
  if(d>999999n || d< -999999n) return ['值 '+fmt(x),red];
  return [(d>0?'+':'')+fmt(d),ochre];
}
function results(item){
  const r=rows[item.id];
  return [item.actual,item.opened,...['numpy','scipy','julia'].map(k=>k in r?Number(r[k]):undefined)];
}
if(process.argv.includes('--tsv')){
  console.log('id\tinput\tref\tLilina\texpanded\tNumPy\tSciPy\tJulia');
  for(const item of all) console.log([item.id,item.name,rows[item.id].ref,...results(item).map(raw)].join('\t'));
}
txt(L,53,title,36,ink,800,420);
txt(478,51,'数值检查表    /    binary64',23,mid,600,490);
right(R-82,50,'莉莉娜    ·    实现现状',21,mid,650,490);
right(R,53,'08',36,blue,800,64);
line(L,74,R,74,ink,2);
txt(L,110,'参照    E  整数、有理数或解析特值，舍入到 binary64。    M  mpmath 用 90 位和 170 位十进制精度重算，转为 binary64 后一致。',19,ink,550,F);
txt(L,146,'结果    =  与参照逐位一致。    ±k  相对参照偏移 k 个可表示数，正号偏大。    值  直接列结果。    —  未对拍或无展开式。    炸开列只展开一层。',19,ink,550,F);
const left=[L+16,373,761,808], widths=[317,376,39,303];
const centers=[1193,1342,1486,1630,1774];
let y=170;
for(const {label,items} of parts){
  box(L,y,F,43,ink);
  txt(left[0],y+29,label,20,'white',700,widths[0]);
  txt(left[1],y+29,'莉莉娜算法',18,'#dbeaf2',600,widths[1]);
  txt(left[2],y+29,'参照值    /    binary64',18,'#dbeaf2',600,337);
  ['莉莉娜','炸开','NumPy','SciPy','Julia'].forEach((s,i)=>txt(centers[i],y+29,s,18,i<2?'#a0f4e5':'#f5f8fc',700,137,'middle'));
  y+=43;
  items.forEach((item,j)=>{
    const r=rows[item.id], ref=Number(r.ref);
    box(L,y,F,39,j%2?'#edf2f6':'#ffffff');
    txt(left[0],y+26,item.name,18,ink,600,widths[0]);
    txt(left[1],y+26,item.algorithm,18,mid,500,widths[1]);
    txt(left[2],y+26,r.method==='exact'?'E':'M',16,blue,700,widths[2]);
    txt(left[3],y+26,fmt(ref),18,ink,550,widths[3]);
    results(item).forEach((x,i)=>{
      const [s,c]=delta(x,ref);
      txt(centers[i],y+26,s,s.length>11?15:19,c,700,139,'middle');
    });
    y+=39;
  });
  for(const x of [359,744,1114,1268,1414,1558,1702])line(x,y-39*items.length,x,y);
  line(L,y,R,y);
  y+=15;
}
const mod=remainder(), sum=value('op_add',.1,.2);
const detail=[
 ['数值表示','数字与分数按 binary64 参与运算。转文字最多 10 位有效数字。0.1 + 0.2 转文字为 '+numberText(sum)+'。与 0.3 比较，精确相等 '+isEqual(sum,.3)+'，近似相等 '+isApprox(sum,.3)+'。'],
 ['比较与舍入','有限数 ≈ 使用 |a − b| ≤ 2⁻²⁶ max(|a|, |b|)。¹ Julia 取 RoundNearestTiesUp。按位数舍入用十进制移位，roundTo(1.005, 2) = '+value('op_roundto',1.005,2)+'。'],
 ['多层展开','余数 (1, 0.1)    原块 '+fmt(mod[0])+'    /    展开余数 '+fmt(mod[1])+'    /    再展开商 '+fmt(mod[2])+'。末步的商采用 floor(1 / 0.1)。'],
 ['函数近似','² tanh 版参照为 x[1 + tanh(√(2/π) · (x + 0.044715x³))] / 2。x = −3 时，两版参照值之差约为 '+(Number(rows.tanh.ref)-Number(rows.gelu.ref)).toExponential(8)+'。'],
 ['积分','初始 8 段，至多 150 段。误差估计 ≤ 1e−10 × 绝对值积分估计时停止。窄脉冲全部采样值为 0，'+(unsure?'有':'无')+'不确定提示。'],
 ['数值求导','四点中心差分，按噪声估计调整步长。d|x|/dx 在 0 处不存在，计算值 '+fmt(derivative(Math.abs,0))+'。'],
 ['求根','牛顿法，至多 100 次。常规停止条件为函数值等于 0 或 |步长| ≤ 1e−13 |x|。x² − 2，从 1 起算，结果 '+fmt(solve(x=>x*x-2,1))+'。'],
];
box(L,y,F,43,blue);txt(L+16,y+29,'04    精度、停止条件与算法差异',20,'white',700,F-32);y+=43;
detail.forEach(([name,note],j)=>{
  box(L,y,F,38,j%2?'#edf2f6':'white');
  txt(L+16,y+26,name,18,blue,650,188);
  txt(L+226,y+26,note,18,ink,500,F-250);
  y+=38;
});
line(L,y,R,y,ink,1.5);
txt(L,y+33,'NumPy '+v.numpy+'    /    SciPy '+v.scipy+'    /    Julia '+v.julia+'    /    mpmath '+v.mpmath,17,mid,600,F);
txt(L,y+66,'输入小数按 binary64 取值。参照按各行指定函数计算。误差仅适用于所列输入。对拍调用与原始值见 08-reference.py、08-reference.jl、08-reference.json。',17,mid,500,F);
const H=y+90;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="title desc" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif">
<title id="title">${title}</title><desc id="desc">莉莉娜的算法、近似条件及其与独立参照、NumPy、SciPy 和 Julia 的逐项数值对照。</desc>
<!-- ${author} -->
<rect width="${W}" height="${H}" fill="${paper}"/>
${out.join('\n')}
</svg>\n`;
if(process.argv.includes('--check')) assert.equal(readFileSync(target,'utf8')===svg,true,'第 08 页与实测结果不一致');
else if(!process.argv.includes('--tsv')) writeFileSync(target,svg);
if(!process.argv.includes('--tsv')) console.log(title,W,H);
