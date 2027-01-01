// 一种运算接到实数、复数、矢量、矩阵、张量各会怎样。每一格都是解释器当场算的，不是写上去的；Julia 和 NumPy / SciPy 的答案在 14-reference.json。
// node ai-docs/golden/14-数学运算和数据类型.gen.mjs [--check]
// 加了行或改了两家的写法，先重跑外库：node ai-docs/golden/14-数学运算和数据类型.gen.mjs --refs <装了 SciPy 的 python> [julia]
// created 2026-12-31 by Claude Code
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import * as T from '../../src/tensor/index.ts';
import {APP_VERSION} from '../../src/version.ts';
import {Vm} from '../../src/vm.ts';
import {oneScene} from '../../test/one-scene.mjs';

// ---- 接进去的东西 ----
const M=[[2,2],[1,3]],S=[[5,4],[4,5]],X=[[0,1],[1,0]];
const given={x:4,z:T.complex(3,4),v:T.nested([1,4]),M:T.nested(M),T:T.nested([M,S]),two:2,u:T.nested([1,2]),X:T.nested(X)};
const ONE=[['x','实数','x = 4'],['z','复数','z = 3+4i'],['v','矢量','v = [1, 4]'],['M','矩阵',null],['T','张量（三条轴以上）',null]];
const PAIRS=[['x','two','数 ∘ 数'],['v','two','矢量 ∘ 数'],['M','two','矩阵 ∘ 数'],['two','M','数 ∘ 矩阵'],['v','u','矢量 ∘ 矢量'],['M','u','矩阵 ∘ 矢量'],['M','X','矩阵 ∘ 矩阵'],['T','X','张量 ∘ 矩阵']];

// ---- 有哪些运算：名字、积木、Julia 的写法、Python 的写法 ----
const op=(type,fields,extra)=>({type,fields,extra}),fn=(FN,type='op_fn1')=>op(type,{FN}),over=type=>op(type,{INDEX:'k'},{index:'k'});
const UNARY=[
 ['每个数各算各的',[
  ['取负',op('op_negate'),'.-a','-a'],['平方根',op('op_sqrt'),'sqrt.(a)','np.sqrt(a)'],['绝对值',op('op_abs'),'abs.(a)','np.abs(a)'],['exp',fn('exp'),'exp.(a)','np.exp(a)'],['ln',fn('ln'),'log.(a)','np.log(a)'],['sin',fn('sin'),'sin.(a)','np.sin(a)'],
  ['倒数 1 ÷ a',op('op_divide'),'1 ./ a','1/a'],['取整，和别的只收实数的',op('op_floor'),'floor.(a)','np.floor(a)']]],
 ['整个矩阵一起算',[
  ['a 的 2 次方',op('op_power'),'a^2','a**2'],['a 的 −1 次方',op('op_power'),'a^-1','a**-1.0'],['a 的 0.5 次方、sqrtm',op('op_power'),'a^0.5','sl.sqrtm(a)'],['矩阵指数',op('op_expm'),'exp(a)','sl.expm(a)'],['logm',fn('logm','op_matrixfn'),'log(a)','sl.logm(a)'],['sinm、cosm、tanm 等',fn('sinm','op_matrixfn'),'sin(a)','sl.sinm(a)'],
  ['逆',op('op_inverse'),'inv(a)','nl.inv(a)'],['转置',op('op_transpose'),'permutedims(a)','np.matrix_transpose(a)'],['行列式',op('op_det'),'det(a)','nl.det(a)'],['迹',op('op_trace'),'tr(a)','nl.trace(a)'],['特征值',op('op_eigenvalues'),'eigvals(a)','nl.eigvals(a)']]],
 ['整张一起算',[['范数',op('op_norm'),'norm(a)','nl.norm(a)'],['归一化',op('op_normalize'),'normalize(a)','a/nl.norm(a)']]],
 ['一项一项合起来',[['∑，k 从 1 到 2',over('op_sum'),'sum(a for k in 1:2)','sum(a for k in range(2))'],['∏，k 从 1 到 2',over('op_product'),'prod([a for k in 1:2])','a@a if np.ndim(a) else a*a'],['∫ t × a dt，0 到 1',over('op_integral'),'quadgk(t->t*a,0,1)[1]','si.quad_vec(lambda t:t*a,0,1)[0]'],['t² × a 在 t = 1 求导',over('op_derivative'),'',''],['求根 x × x = a，从 a 找',over('op_solve'),'','so.newton(lambda x:x*x-a,a,lambda x:2*x)']]],
];
const BINARY=[
 ['每个数各算各的',[['＋  −',op('op_add'),'a .+ b','a+b'],['×',op('op_multiply'),'a .* b','a*b'],['÷',op('op_divide'),'a ./ b','a/b'],['每格的次方',op('op_powereach'),'a .^ b','np.power(np.asarray(a,float),b)'],['max、min、余数等',fn('max','op_fn2'),'max.(a, b)','np.maximum(a,b)']]],
 ['整个矩阵一起算',[['次方',op('op_power'),'a ^ b','a**b'],['矩阵乘',op('op_matmul'),'a * b','a@b'],['解方程 a x = b',op('op_linearsolve'),'a \\ b','nl.solve(a,b)']]],
 ['矢量和矩阵的别的乘法',[['点乘',op('op_dot'),'dot(a, b)','np.vecdot(a,b)'],['二维叉乘',op('op_cross2'),'',''],['外积',op('op_outer'),'a * transpose(b)','np.multiply.outer(a,b)'],['克罗内克积',op('op_kron'),'kron(a, b)','np.kron(a,b)']]],
 ['比较',[['=',op('op_equals'),'a == b','np.array_equal(a,b)'],['<  >  ≤  ≥',op('op_lt'),'a < b','']]],
];
/** 这几块第二个槽填什么。 */
const SECOND={'a^2':2,'a^-1':-1,'a^0.5':0.5};

// ---- 外库：同一份输入、各自的写法，结果记成尺寸和逐个的数 ----
const refsAt=new URL('./14-reference.json',import.meta.url);
const jobs=()=>[...UNARY.flatMap(([,rows])=>rows.flatMap(([,,jl,py])=>ONE.map(([a])=>({a,b:null,jl,py})))),...BINARY.flatMap(([,rows])=>rows.flatMap(([,,jl,py])=>PAIRS.map(([a,b])=>({a,b,jl,py}))))];
const keyOf=({a,b,jl,py})=>[a,b??'',jl,py].join(' | ');
if(process.argv.includes('--refs')){
 const at=process.argv.indexOf('--refs'),python=process.argv[at+1],julia=process.argv[at+2]??'julia',dir=mkdtempSync(join(tmpdir(),'refs-')),all=jobs();
 const jl=`using LinearAlgebra, QuadGK
x=4.0; z=3.0+4.0im; v=[1.0,4.0]; M=[2.0 2;1 3]; T=zeros(2,2,2); T[1,:,:]=M; T[2,:,:]=[5.0 4;4 5]; two=2; u=[1.0,2.0]; X=[0.0 1;1 0]
num(q)=(w=complex(float(q)); "["*join(map(t->isnan(t) ? "\\"NaN\\"" : isinf(t) ? (t>0 ? "\\"Infinity\\"" : "\\"-Infinity\\"") : repr(Float64(t)),(real(w),imag(w))),",")*"]")
say(y::Bool)="{\\"is\\":$(y)}"
say(y::Number)="{\\"shape\\":[],\\"flat\\":["*num(y)*"]}"
say(y::AbstractArray)=(q=collect(y); "{\\"shape\\":["*join(size(q),",")*"],\\"flat\\":["*join(num.(vec(permutedims(q,ndims(q):-1:1))),",")*"]}")
run(f)=try println(say(f())) catch; println("null") end
println(repr(string(VERSION)))
${all.map(j=>j.jl?`run(()->(let a=${j.a}${j.b?`,b=${j.b}`:''}; ${j.jl} end))`:'println("null")').join('\n')}`;
 const py=`import json,warnings,numpy as np,numpy.linalg as nl,scipy,scipy.linalg as sl,scipy.integrate as si,scipy.optimize as so
warnings.filterwarnings('ignore')
E=dict(x=4.0,z=3+4j,v=np.array([1.,4.]),M=np.array([[2.,2.],[1.,3.]]),T=np.array([[[2.,2.],[1.,3.]],[[5.,4.],[4.,5.]]]),two=2,u=np.array([1.,2.]),X=np.array([[0.,1.],[1.,0.]]))
def say(y):
  if isinstance(y,(bool,np.bool_)): return {'is':bool(y)}
  q=np.asarray(y)
  if q.dtype==object: raise TypeError
  f=lambda t: float(t) if np.isfinite(t) else str(float(t)).replace('inf','Infinity').replace('nan','NaN')
  return {'shape':list(q.shape),'flat':[[f(np.real(w)),f(np.imag(w))] for w in q.ravel()]}
print(json.dumps(np.__version__+' / '+scipy.__version__))
for a,b,s in json.loads(${JSON.stringify(JSON.stringify(all.map(j=>[j.a,j.b,j.py])))}):
  try: print(json.dumps(say(eval(s,dict(np=np,nl=nl,sl=sl,si=si,so=so,a=E[a],b=E[b] if b else None))) if s else None))
  except Exception: print('null')
`;
 writeFileSync(join(dir,'r.jl'),jl);writeFileSync(join(dir,'r.py'),py);
 const lines=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim().split('\n').map(s=>JSON.parse(s));
 const [jv,...js]=lines(julia,['--startup-file=no',join(dir,'r.jl')]),[pv,...ps]=lines(python,['-I',join(dir,'r.py')]);
 assert.equal(js.length,all.length);assert.equal(ps.length,all.length);
 writeFileSync(refsAt,'{\n"julia": '+JSON.stringify(jv)+',\n"python": '+JSON.stringify(pv)+',\n"cases": {\n'+all.map((j,i)=>JSON.stringify(keyOf(j))+': '+JSON.stringify([js[i],ps[i]])).join(',\n')+'\n}\n}\n');
}
const refs=JSON.parse(readFileSync(refsAt,'utf8'));

// ---- 算 ----
let made=0;
const block=(type,inputs={},fields={},extraState)=>({type,id:'b'+made++,fields,...(extraState&&{extraState}),inputs:Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,{block:v}]))});
const actor={id:'A',name:'A',costumeIds:[],costumeId:'',soundIds:[],volume:100,x:0,y:0,direction:90,rotationStyle:'left-right',size:100,visible:true,scripts:{languageVersion:0,blocks:[]}};
const vm=new Vm({...oneScene(actor),variables:Object.keys(given).map(id=>({id,name:id,value:0,shown:false,spriteId:null})),messages:[],sounds:[],framesPerSecond:30},new Map());
const get=id=>block('data_get',{},{VAR:{id}}),num=NUM=>block('la_number',{},{NUM});
function run(b){const told=[];vm.onDiagnostic=d=>told.push(d.text);for(const [k,v] of Object.entries(given))vm.variables.get(k).value=v;return {v:vm.report('A',b),told}}
/** 不收的时候少说几个字。每一种都要认得，认不得就停下来。 */
const SHORT=[[/次方只收一个矩阵和一个数/,'只收一个矩阵一个数'],[/矩阵的次方要行数/,'要方阵'],[/行数和列数一样/,'要方阵'],[/有行有列/,'要有行有列'],[/要矢量或者矩阵/,'要矢量或矩阵'],[/要一个实数|要实数/,'要实数'],[/要一个数，/,'要一个数'],[/尺寸对不上/,'尺寸对不上'],[/比不出/,'比不出先后'],[/算不出来/,'算不出来']];
function answer(b){
 const {v,told}=run(b);
 if(!told.length)return {v};
 const short=SHORT.find(([r])=>r.test(told[0]));assert.ok(short,'没有见过的提示 '+told[0]);return {no:short[1]};
}
function build(o,jl,a,b){
 if(o.type.startsWith('op_matrixfn')||!b&&!['op_power','op_divide','op_sum','op_product','op_integral','op_derivative','op_solve'].includes(o.type))return block(o.type,{A:get(a)},o.fields,o.extra);
 if(o.type==='op_divide'&&!b)return block('op_divide',{A:num(1),B:get(a)});
 if(o.type==='op_power'&&!b)return block('op_power',{A:get(a),B:num(SECOND[jl])});
 const t=()=>block('op_index',{},{},{index:'k'}),times=(A,B)=>block('op_multiply',{A,B});
 if(o.type==='op_derivative')return block(o.type,{AT:num(1),EACH:times(times(t(),t()),get(a))},o.fields,o.extra);
 if(o.type==='op_solve')return block(o.type,{AT:get(a),EACH:block('op_subtract',{A:times(t(),t()),B:get(a)})},o.fields,o.extra);
 if(o.type==='op_integral')return block(o.type,{FROM:num(0),TO:num(1),EACH:times(t(),get(a))},o.fields,o.extra);
 if(o.extra)return block(o.type,{FROM:num(1),TO:num(2),EACH:get(a)},o.fields,o.extra);
 return block(o.type,{A:get(a),B:get(b)},o.fields,o.extra);
}
/** 和外库比：一样 same，对方不收 none，两边都不收 null，别的都是 other。 */
function against(mine,ref){
 if(!ref||ref.flat?.every(q=>q.includes('NaN')))return 'no' in mine?null:'none';
 if('no' in mine)return 'other';
 if('is' in ref)return mine.v===ref.is?'same':'other';
 // SciPy 把单个数的答案写成 1 × 1
 if(typeof mine.v==='boolean'||T.shapeOf(mine.v).join()!==(ref.flat.length===1&&!T.shapeOf(mine.v).length?'':ref.shape.join()))return 'other';
 const flat=T.flat(mine.v).map(q=>T.isComplex(q)?[q.re,q.im]:[q,0]),big=Math.max(1e-300,...flat.flat().map(Math.abs).filter(Number.isFinite));
 return flat.every((q,i)=>q.every((w,k)=>{const r=Number(ref.flat[i][k]);return w===r||Math.abs(w-r)<=1e-12*big}))?'same':'other';
}

// ---- 画 ----
const W=1800,L=22,LABEL=318,out=[];
const ink='#192b40',muted='#52667a',teal='#067165',blue='#215da4',plum='#6f358c',ochre='#98520b',pale='#9aa8b4';
const KIND={'每个数各算各的':[teal,'#e3f4ef'],'整个矩阵一起算':[blue,'#e6effa'],'整张一起算':[plum,'#f1eaf7'],'一项一项合起来':[plum,'#f1eaf7'],'矢量和矩阵的别的乘法':[plum,'#f1eaf7'],'比较':[ochre,'#fbf0df']};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const box=(x,y,w,h,c='white',r=0,edge='none')=>out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${edge}"/>`);
const text=(x,y,t,size=16,color=ink,weight=500,anchor='start',more='')=>out.push(`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}" text-anchor="${anchor}"${more}>${esc(t)}</text>`);
const line=(d,color='#d2dce3',width=1)=>out.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`);
const wide=(s,size)=>[...s].reduce((n,c)=>n+(/[⺀-￿]/.test(c)?1:/[.,:]/.test(c)?.3:/[+−=<>∞]/.test(c)?.6:.56),0)*size;
const short=x=>{if(!Number.isFinite(x))return x>0?'∞':x<0?'−∞':'NaN';const r=Math.abs(x)<1e-12?0:Number(x.toPrecision(3));return String(r).replace('-','−').replace(/e\+?/,'e')};
const word=q=>{if(!T.isComplex(q))return short(q);const im=short(Math.abs(q.im));return Math.abs(q.im)<1e-12?short(q.re):(Math.abs(q.re)<1e-12?'':short(q.re))+(q.im<0?'−':Math.abs(q.re)<1e-12?'':'+')+(im==='1'?'':im)+'i'};
/** 一块数表，中心在 cx、cy。返回宽。 */
function grid(rows,cx,cy,size,color,draw=true){
 const cols=rows[0].map((_,j)=>Math.max(...rows.map(r=>wide(r[j],size)))),gap=size*.62,w=cols.reduce((a,b)=>a+b)+gap*(cols.length-1),h=rows.length*(size+3);
 if(draw){let x=cx-w/2;cols.forEach((c,j)=>{rows.forEach((r,i)=>text(x+c/2,cy-h/2+(i+.8)*(size+3),r[j],size,color,600,'middle'));x+=c+gap});
  for(const s of [-1,1]){const at=cx+s*(w/2+5);line(`M ${at-s*4} ${cy-h/2} H ${at} V ${cy+h/2} H ${at-s*4}`,color,1.3)}}
 return w+12;
}
function show(v,cx,cy,room,color=ink){
 if(typeof v==='boolean')return text(cx,cy+6,v?'真':'假',17,color,700,'middle');
 const shape=T.shapeOf(v),f=T.flat(v).map(word);
 if(!shape.length)return text(cx,cy+6,f[0],17,color,700,'middle');
 const pages=shape.length===1?[[f]]:shape.length===2?[Array.from({length:shape[0]},(_,i)=>f.slice(i*shape[1],(i+1)*shape[1]))]:shape.length===3?Array.from({length:shape[0]},(_,p)=>Array.from({length:shape[1]},(_,i)=>f.slice((p*shape[1]+i)*shape[2],(p*shape[1]+i+1)*shape[2]))):null;
 if(pages)for(let size=15;size>=10.5;size-=.5){
  const ws=pages.map(p=>grid(p,0,0,size,color,false)),all=ws.reduce((a,b)=>a+b)+6*(ws.length-1);
  if(all>room||pages[0].length*(size+3)>42)continue;
  let x=cx-all/2;pages.forEach((p,i)=>{grid(p,x+ws[i]/2,cy,size,color);x+=ws[i]+6});return;
 }
 text(cx,cy+6,shape.join(' × '),16,color,700,'middle');
}
const count={same:0,none:0,other:0};
function badge(x,y,name,is){
 if(!is)return;count[is]++;
 const c=is==='same'?teal:is==='other'?'#c2410c':pale;
 box(x-8,y-8,16,16,is==='none'?'white':c,3,c);text(x,y+4.5,name,11.5,is==='none'?pale:'white',700,'middle');
}
const ROW=48;
function section(y,title,cols,groups,cells){
 const w=(W-2*L-LABEL)/cols.length;
 box(L,y,W-2*L,62,ink,4);text(L+14,y+38,title,21,'white',700);
 cols.forEach((c,i)=>{const cx=L+LABEL+w*(i+.5);if(c.held){text(cx,y+18,c.name,15,'white',700,'middle');show(c.held,cx,y+41,w-20,'#dbe7f3')}else{text(cx,y+26,c.name,16,'white',700,'middle');if(c.says)text(cx,y+49,c.says,c.small??16,'#dbe7f3',600,'middle')}});
 y+=62;
 for(const [name,rows] of groups){
  const [c,bg]=KIND[name];
  box(L,y,W-2*L,26,bg);text(L+14,y+19,name,15,c,700);y+=26;
  rows.forEach((row,r)=>{
   const [label,o,jl,py]=row;
   box(L,y,W-2*L,ROW,r%2?'#f6f9fb':'white');box(L,y,4,ROW,c);
   text(L+14,y+20,label,16,ink,700);
   if(jl||py)text(L+14,y+39,[jl,py].filter(Boolean).join('   ·   ').replace('np.power(np.asarray(a,float),b)','np.power(a,b)').replace('a@a if np.ndim(a) else a*a','a@a').replace('sum(a for k in range(2))','同左').replace('quadgk(t->t*a,0,1)[1]','quadgk').replace('si.quad_vec(lambda t:t*a,0,1)[0]','si.quad_vec').replace('so.newton(lambda x:x*x-a,a,lambda x:2*x)','so.newton'),11.5,muted,500,'start',' font-family="DejaVu Sans Mono, Consolas, monospace"');
   cells.forEach(([a,b],i)=>{
    const x=L+LABEL+w*i,mine=answer(build(o,jl,a,b)),[j,n]=refs.cases[keyOf({a,b:b??null,jl,py})]??assert.fail('外库没有这一格，先跑 --refs '+keyOf({a,b,jl,py}));
    line(`M ${x} ${y} V ${y+ROW}`);
    if('no' in mine){box(x+1,y+1,w-2,ROW-2,'#f3eeee');text(x+w/2-8,y+ROW/2+5,mine.no,13.5,'#8d5a55',500,'middle')}else show(mine.v,x+w/2-8,y+ROW/2,w-38);
    badge(x+w-12,y+14,'J',jl?against(mine,j):null);badge(x+w-12,y+34,'N',py?against(mine,n):null);
   });
   y+=ROW;
  });
 }
 line(`M ${L} ${y} H ${W-L}`,'#aebecd',1.5);
 return y;
}
const version=APP_VERSION.split('-')[0];
text(L,43,'数学运算和数据类型',31,ink,800);text(340,41,'同一块积木，接到数、矢量、矩阵、张量各得什么。格子里是解释器当场算出的答案。',17,muted);
text(W-L,40,'莉莉娜    /    '+version+'    ·    14',17,blue,700,'end');line(`M ${L} 57 H ${W-L}`,ink,2);
// 三句话
const third=(W-2*L-28)/3;
[['每个数各算各的',teal,'#e3f4ef','＋ × ÷、平方根、exp、取整这些，什么尺寸都收，','尺寸不变。公式里能看出是张量时带点，写成 sqrt.、.∗。'],['整个矩阵一起算',blue,'#e6effa','次方、矩阵乘、逆、名字带 m 的函数，只收方阵或对得上','的尺寸。张量看最后两条轴，前面的轴各算各的。'],['不按形状猜',ochre,'#fbf0df','两种都说得通的，就是两块积木。点「次方」能换成','「每格的次方」，exp 和「矩阵指数」也是两块。']].forEach(([t,c,bg,a,b],i)=>{const x=L+i*(third+14);box(x,70,third,88,bg,5);text(x+16,97,t,18,c,800);text(x+16,122,a,15.5);text(x+16,146,b,15.5)});
let y=170;const legendAt=y;y+=36;
y=section(y,'接一样东西    a',ONE.map(([k,name,says])=>says?{name,says}:{name:name+(k==='M'?' M':' T'),held:given[k]}),UNARY,ONE.map(([a])=>[a]))+18;
const shown={x:'4',two:'2',v:'v',u:'u',M:'M',X:'X',T:'T'};
y=section(y,'接两样东西    a ∘ b',PAIRS.map(([a,b,name])=>({name,says:shown[a]+' ∘ '+shown[b]})),BINARY,PAIRS)+12;
text(L+14,y+18,'v = [1, 4]，u = [1, 2]，X = [[0, 1], [1, 0]]，M 和 T 见上表。',15.5,ink,600);y+=32;
// 图例
{const at=legendAt+20;text(L,at+5,'每格右边两个小方块是对照，写法在左栏。',15);let x=322;
 for(const [k,t] of [['same','结果一样'],['none','对方不收'],['other','对方的答案不一样，或者对方收、这里不收']]){const q={...count};badge(x,at-1,'J',k);badge(x+20,at-1,'N',k);Object.assign(count,q);text(x+36,at+5,t,15);x+=56+wide(t,15)+14}
 text(W-L,at+5,'J = Julia '+refs.julia+'，N = NumPy / SciPy '+refs.python,14,muted,500,'end')}
// 差在哪
const notes=[
 ['次方','NumPy 的 a**2 对矩阵是每格平方，这里照 Julia，是矩阵自乘。要每格平方，用「每格的次方」。'],
 ['矩阵 ∘ 矢量怎么对齐','每格各算时，矢量和矩阵的每一行对上，照 NumPy，从最后一条轴对起。Julia 从第一条轴对起，矢量和每一列对上，张量同理。'],
 ['三条轴以上','Julia 的矩阵运算不收。这里照 NumPy，看最后两条轴，前面的轴各算各的。点乘和二维叉乘看最后一条轴。'],
 ['单个数放进矩阵的运算','Julia 把它当 1 × 1 收，逆、行列式、迹、矩阵指数、归一化都是。这里说要方阵。数乘矩阵用 ×，不用矩阵乘和克罗内克积。'],
 ['点乘、外积','两个矩阵点乘，Julia 把整张加成一个数，这里照 NumPy 的 vecdot，一行一个。外积把两边的轴接起来，同 NumPy。'],
 ['特征值的次序、比先后','特征值从小到大排，次序在积木上选，NumPy 不保证次序。Julia 的矢量能按字典序比先后，这里张量都不比。'],
 ['张量里有复数','和实数的一样算。只收实数的那些（取整、最大最小、余数、ReLU、单位换算）会说张量里有复数。'],
 ['负数','每格各算时，实张量里的负数开平方、取对数得 NaN 并提示。整个矩阵算时，特征值是负的就给复矩阵，同 Julia。'],
 ['积分、求导、求根','式子给出复数、矢量、矩阵都行，每格各算。积分的两端是一个数，可以是复数。求根从什么出发就解出什么，有几个数就要几个式子。'],
 ['对矢量、矩阵求导','位置放矢量，式子给一个数得梯度，给矢量得雅可比矩阵，一行一个式子。结果的轴先是式子的，后是位置的，同 JAX 和 PyTorch。'],
 ['解方程，A 是长方形','给误差平方和最小的 x，有好几个就给最短的，同 Julia 的 \\ 和 NumPy 的 lstsq。方阵的行列式是 0 时说没有唯一的解，两家也不收。'],
 ['还没做的','矩阵不能参与训练时的求导。'],
];
box(L,y,W-2*L,36,ochre,4);text(L+14,y+25,'哪里和别家不一样，哪里还没做',18,'white',700);y+=36;
notes.forEach(([a,b],i)=>{box(L,y,W-2*L,31,i%2?'#fffaf2':'white');text(L+14,y+21,a,15.5,ochre,700);text(L+LABEL,y+21,b,15.5);y+=31});
y+=16;text(L,y+8,'Claude Code · 2026-12-31（美东）    由同名 .gen.mjs 生成，不手改。',14,muted);const H=y+24;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="数学运算和数据类型" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif">
<rect width="${W}" height="${H}" fill="#fafbf9"/>
${out.join('\n')}
</svg>
`;
const target=new URL('./14-数学运算和数据类型.svg',import.meta.url);
if(process.argv.includes('--check'))assert.ok(readFileSync(target,'utf8')===svg,'运算的行为变了，重新生成第 14 页');
else writeFileSync(target,svg);
console.log('14 '+(process.argv.includes('--check')?'一致':'已生成'),W+'×'+H,JSON.stringify(count));
