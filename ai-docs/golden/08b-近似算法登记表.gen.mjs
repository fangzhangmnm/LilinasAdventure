// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// node ai-docs/golden/08b-近似算法登记表.gen.mjs [--check] [--tsv]
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {groups,checkCoverage} from './08b-methods.mjs';
import * as M from '../../src/exact-math/exact.ts';
import * as T from '../../src/tensor/index.ts';
import {implementationIds} from './08b-sources.mjs';
import {runInNewContext} from 'node:vm';
import {spectrumOf} from '../../src/scope.ts';
import {makeMask,hit,overlaps} from '../../src/geometry.ts';
import {TIMED} from '../../src/timed.ts';

checkCoverage();
const file=name=>new URL(name,import.meta.url);
const load=name=>JSON.parse(readFileSync(file(name),'utf8'));
const first=load('08-reference.json'), extra=load('08b-reference.json');
const v=extra.versions;
for(const k of Object.keys(v))assert.equal(first.versions[k].split(' ')[0],v[k]);
// Use the same standalone JS sources as the handbook, without a browser or a substitute implementation.
const handbook=runInNewContext(['neurons.js','matrices.js'].map(n=>readFileSync(file(n),'utf8')).join('\n')+'\n;({curves,exp2})');
const scalar=[],matrix=[];
for(const [key,r] of Object.entries(extra.rows)){
  const name=key.split('@')[0],x=r.x;
  let out;
  if(name==='matrix'){
    const A=T.nested([x.slice(0,2),x.slice(2)]);
    const size=T.max(T.sum(T.abs(A),0));
    assert.equal(Math.max(0,Math.ceil(M.log2(size/5.371920351148152))),r.s);
    out=T.rows(T.expm(A)).flat();
  }else if(name==='sir_infected'){
    const f=TIMED.sir_infected.go;
    out=[f(f(null,x,0).now,x,1).out];
  }else out=[M[name](...x)];
  assert.equal(r.ref.length,out.length);
  const item={key,name,...r,out};
  if(name==='matrix') matrix.push({...item,manual:handbook.exp2(x)});
  else scalar.push(item);
}
const checks=[];
for(const [key,r] of Object.entries(extra.scope)){
  const fft=spectrumOf(r.x,8);
  checks.push(['FFT '+key+' · '+r.k*fft.step+' Hz',r.ref,fft.size[r.k],'NumPy '+r.numpy+' / SciPy '+r.scipy]);
}
const gap=spectrumOf([1,-1,1,-1,NaN,1,-1,1,-1],8);
checks.push(['FFT 交替样本中间插入 NaN','9 个时刻',gap.step+' Hz / 末格 '+gap.size.at(-1),'删去缺失点后按连续 8 点处理']);
const mask=makeMask(2,2,Uint8Array.of(0,1,1,0),1);
const pose={x:0,y:0,size:10,direction:90,rotationStyle:'none'};
checks.push(['同位 2×2 掩码 [0,1;1,0] × 10%','重叠面积 0.02',String(overlaps(pose,mask,pose,mask)),
  '点选 (0.05,0.05) = '+hit(pose,mask,.05,.05)+'，重叠检查取网格中心']);
const gelu=first.rows.gelu;
checks.push(['手册 NormalGELU(−3)',gelu.ref,handbook.curves.NormalGELU(-3),'SciPy '+gelu.scipy+' / Julia '+gelu.julia]);
const tsv=process.argv.includes('--tsv');
if(tsv){
  console.log('id\tx\tref\tLilina\tNumPy\tSciPy\tJulia\ts\tideal\thandbook');
  for(const r of [...matrix,...scalar])console.log([r.key,r.x,r.ref,r.out,r.numpy,r.scipy,r.julia,r.s,r.ideal,r.manual].join('\t'));
}
const W=1980,L=28,R=W-L,F=R-L;
const ink='#172e44',mid='#38546b',teal='#006b62',blue='#205795',ochre='#974218',muted='#627582';
const author='GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const out=[];
const sourceIds=implementationIds();
let y;
const box=(x,w,h,c)=>out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
function text(x,width,s,size=18,c=ink,bold=500,dy=26){
  out.push(`<text x="${x}" y="${y+dy}" data-width="${width}" font-size="${size}" fill="${c}" font-weight="${bold}">${esc(s)}</text>`);
}
function line(s){text(L,F,s,18,mid,500);y+=36;}
function head(title,no){
  y=12;
  text(L,1000,title,34,ink,800,42);
  text(R-383,315,'莉莉娜    /    科学计算现状',21,mid,650,40);
  text(R-62,65,no,31,blue,800,42);
  y+=60;box(L,F,2,ink);y+=10;
}
function finish(no,title){
  y+=10;box(L,F,2,ink);y+=5;
  line('对拍环境    NumPy '+v.numpy+'    /    SciPy '+v.scipy+'    /    Julia '+first.versions.julia+'    /    mpmath '+v.mpmath+'          原始记录    08-reference.json  ·  08b-reference.json');
  const h=y+12;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="title" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif">
<title id="title">${title}</title>
<!-- ${author} -->
<metadata id="implementations">${JSON.stringify(sourceIds)}</metadata>
<rect width="${W}" height="${h}" fill="#f8faf9"/>
${out.join('\n')}
</svg>\n`;
  const path=file(no+'-'+title+'.svg');
  if(process.argv.includes('--check')) assert.ok(readFileSync(path,'utf8')===svg,no+' 与登记或实测不同');
  else if(!tsv)writeFileSync(path,svg);
  if(!tsv)console.log(title,W,h);
  out.length=0;
}
function band(label){box(L,F,40,ink);text(L+14,F-28,label,20,'white',700,28);y+=40;}
function row(cols,values,i,colors=[]){
  const header=i===-1;
  box(L,F,36,header?'#dbe7ef':i%2?'#edf2f6':'white');
  values.forEach((s,j)=>{
    const left=cols[j],end=cols[j+1]??R;
    text(left+12,end-left-23,s,header?17:18,header?blue:colors[j]??ink,header||j===0?650:500,25);
    if(j)box(left,1,36,'#cfdae3');
  });
  y+=36;
}
function evidence(item){
  const result=[];
  for(const id of item.cases){
    const matches=item.source==='Scope'?[extra.scope[id]]:item.source==='M'||['matrix','sir_infected'].includes(id)
      ? Object.entries(extra.rows).filter(([k])=>k.split('@')[0]===id).map(([,v])=>v)
      : [first.rows[id]];
    assert.ok(matches.length && matches[0],id);
    const codes=['numpy','scipy','julia'].filter(k=>matches.every(r=>k in r)).map(k=>k[0].toUpperCase()).join('');
    const last=result.at(-1);
    if(last && last.codes===codes)last.ids.push(id);
    else result.push({codes,ids:[id]});
  }
  return result.map(r=>r.ids.join('/')+' · '+r.codes).join('    ')||'—';
}
const title='近似算法登记表';
head(title,'08b');
line('范围    科学计算内核、曲线、训练与时序模型。并列登记有舍入风险的直接算法。来源栏标实现谱系或论文，提交号指本仓，外库未考表示未确认代码移植。');
line('对拍    N = NumPy，S = SciPy，J = Julia。只覆盖末栏列出的用例，— 表示未登记外库实测。基础核、矩阵指数、SIR、手册和频谱查 08c，其余查 08。');
const cols=[L,345,1188,1584];
for(const g of groups){
  band(g.label);
  row(cols,['入口','计算方法、近似条件与截断','实现来源或方法依据','对拍用例 · 外库'],-1);
  g.items.forEach((i,j)=>row(cols,[i.label,i.method,i.origin,evidence(i)],j,[ink,mid,ink,i.cases.length?teal:muted]));
  y+=12;
}
line('展开式    src/definitions.ts · 41f7343。直接执行积木表达式，沿用上列算子；erf 和 Jₙ 的展开式改用定积分。普通计算和展开式分列对照，见 08。');
line('代码谱系    CatsUp src/utilities/exact-math/exact.ts 与本仓去除首行的文件字节一致。F、B 和 V8 为该文件标明的参考，未核实的上游版本不推定。');
finish('08b',title);
const page='矩阵指数与基础函数对拍';
head(page,'08c');
line('矩阵指数    固定 [13/13] Padé。s = max(0, ceil(log₂(‖A‖₁ / 5.371920351148152)))，X = A / 2ˢ。解 P(−X)Y = P(X)，重复平方 s 次。');
line('系数    c₀ = 1，cⱼ = cⱼ₋₁ (14−j) / [j(27−j)]。有理数核对 P(−x)exp(x) − P(x) 的 0 至 26 次系数均为 0。阈值属于缩放判据，无逐元素末位保证。');
line('误差    max |Yᵢⱼ − Eᵢⱼ| / max |Eᵢⱼ|。理想 Padé 列以 560、650 位计算并核对 5 位有效数字。其余列用舍入到 binary64 的参照，0 表示该样本逐项一致。');
line('参照    R(t) = [[0,−t],[t,0]] 用 sin、cos。J(t) = [[1,t],[0,1]] 用 e·J(t)。N(t) = [[0,t],[0,0]] 用 I+N(t)。对角阵逐项取指数，稠密例用 mpmath.expm。');
band('01    矩阵指数    /    莉莉娜 tensor.expm    ·    SciPy linalg.expm    ·    Julia LinearAlgebra.exp');
const mc=[L,460,551,818,1095,1370,1645];
row(mc,['输入 A','s','理想 Padé','莉莉娜','SciPy','Julia','手册 exp2'],-1);
function matrixName([a,b,c,d]){
  if(a===0 && b===-c)return 'R('+c+')';
  if(c===0 && a===d)return (a===0?'N(':'J(')+(b===1?'1':'2^'+Math.log2(b))+')';
  return '[['+a+', '+b+'], ['+c+', '+d+']]';
}
function err(r,z){
  const d=Math.max(...z.map((x,i)=>Math.abs(x-r.ref[i])))/Math.max(...r.ref.map(Math.abs));
  return d===0?'0':d.toExponential(4);
}
matrix.forEach((r,i)=>row(mc,[matrixName(r.x),r.s,r.ideal,err(r,r.out),err(r,r.scipy),err(r,r.julia),err(r,r.manual)],i,[ink,mid,mid,teal,mid,mid]));
y+=12;
band('02    基础函数与 SIR    /    各列相对 binary64 参照的有向间隔数。= 表示逐位一致，— 表示未测，大偏差直接列值。');
line('基础核参照用 mpmath 100、180 位转 binary64 比对。SIR 用 β=1、γ=0、I₀=⅛，t=1，参照 1/(1+7/e)，另用 SciPy DOP853。');
const sc=[L,449,878,1288,1642];
row(sc,['输入','独立参照','莉莉娜','NumPy / SciPy¹','Julia'],-1);
const view=new DataView(new ArrayBuffer(8));
function rank(x){
  view.setFloat64(0,Math.abs(x));
  const v=view.getBigUint64(0);
  return x<0?-v:v;
}
function offset(z,[ref]){
  if(!z)return '—';
  const x=z[0],d=rank(x)-rank(ref);
  if(Object.is(x,ref))return '=';
  if(!Number.isFinite(x)||d>999999n||d< -999999n||d===0n)return '值 '+x;
  return (d>0?'+':'')+d;
}
scalar.forEach((r,i)=>{
  const name=r.name==='sir_infected'?'sir_infected ¹':r.name+'('+r.x.join(', ')+')';
  const values=[r.out,r.numpy??r.scipy,r.julia].map(z=>offset(z,r.ref));
  row(sc,[name,r.ref[0],...values],i,[ink,ink,...values.map(s=>s==='='?teal:s==='—'?muted:ochre)]);
});
y+=12;
line('¹ 该列仅 SIR 使用 SciPy，其余使用 NumPy。三角函数以弧度输入，大角度约化分支的高字阈值 0x414921fb 对应 3294198。');
y+=12;
band('03    观测值、碰撞采样与手册实现    /    实测原值');
const qc=[L,525,921,1288];
row(qc,['检查项','参照或输入','本仓结果','复核'], -1);
checks.forEach((r,i)=>row(qc,r,i,[ink,mid,teal,mid]));
line('FFT 输入    8 Hz 采样。interior 为 [0,1,0,−1] 重复两次，nyquist 为 [1,−1] 重复四次。周期 Hann 窗，单边幅值参照只对内部频格乘 2。');
finish('08c',page);
