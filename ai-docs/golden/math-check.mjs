// GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东。离线手册的数学回归检查。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {groups} from './registry.mjs';
const {curves,gammaWord,expandWord,exp2,probeValues}=runInNewContext(['neurons.js','matrices.js'].map(f=>readFileSync(new URL(f,import.meta.url),'utf8')).join('\n')+'\n;({curves,gammaWord,expandWord,exp2,probeValues})');
const items=groups.flatMap(g=>g.items).filter(e=>e.fn);
assert.deepEqual(items.map(e=>e.fn).sort(),Object.keys(curves).sort());
for(const {fn,x,params} of items){
 let args=[[]];
 for(const [,lo,hi,init] of [x,...params])args=args.flatMap(a=>[lo,hi,init].map(v=>[...a,v]));
 for(const a of args)assert(Number.isFinite(curves[fn](...a)),fn);
}
const near=(x,y)=>assert(Math.abs(x-y)<1e-12, x+' ≠ '+y);
for(const x of [0,.1,2,7,10]){
 near(curves.Michaelis(x,2,2),curves.Holling(x,1,.5));
 near(curves.Call(x,4),curves.ReLU(x-4,0));
 near(curves.Relax(x,2),curves.Discount(x,.5));
}
near(curves.Hill(2,2,5),.5);
near(curves.LIF(1,20,2),0);near(curves.LIF(2,20,2),1000/(2+20*Math.log(2)));
near(curves.Resonance(1,.2),2.5);
for(const [a,e] of [[[0,0,0,0],[1,0,0,1]],[[0,1,0,0],[1,1,0,1]],[[0,-Math.PI,Math.PI,0],[-1,0,0,-1]],[[1,0,0,-1],[Math.E,0,0,1/Math.E]]]){
 exp2(a).forEach((x,i)=>near(x,e[i]))
}
// Pauli 字展开后每行只有一项非零。用相位模 4 直接乘矩阵，逐行核对反对易子。
function check(d,p,basis,sign){
 const G=Array.from({length:d},(_,i)=>expandWord(gammaWord(d,p,i,basis,sign)).map(row=>{
  assert.equal(row.filter(x=>x!==null).length,1);
  const j=row.findIndex(x=>x!==null);return [j,row[j]]
 }));
 function product(i,j,r){const [s,u]=G[i][r],[t,v]=G[j][s];return [t,(u+v)%4]}
 for(let i=0;i<d;i++)for(let r=0;r<G[i].length;r++){
  assert.deepEqual(product(i,i,r),[r,i<p?0:2]);
  for(let j=0;j<i;j++){const [k,t]=product(i,j,r);assert.deepEqual(product(j,i,r),[k,(t+2)%4])}
 }
}
for(let d=1;d<=9;d++)for(let p=0;p<=d;p++)for(const basis of ['X','Z'])for(const sign of [1,-1])check(d,p,basis,sign);
for(const basis of ['Dirac','Weyl'])check(4,1,basis,1);
assert.equal(gammaWord(64,1,63,'Z').word.length,32);
const probe=(axis,t,level)=>Array.from(probeValues(axis,t,level).flat());
assert.deepEqual(probe('Y',.5,0),['0','-1','1','0']);
assert.deepEqual(probe('Y',.5,2),['0','−i','i','0']);
assert.deepEqual(probe('X',.5,0),['0','−i','−i','0']);
assert.deepEqual(probe('Z',.5,0),['−i','0','0','i']);
assert.deepEqual(probe('Z',0,0),['1','0','0','1']);
console.log('通过曲线、实二阶矩阵指数与复 Clifford 反对易检查');
// 编辑器里的十八条（src/calc.ts 的 CURVES）和样稿算出同样的数，起始值也一样。Claude Opus 5.6 · Claude Code · 2026-12-29
const {CURVES}=await import('../../src/calc.ts');
for(const e of items){
 const c=CURVES[e.code.split(':')[1]],[,lo,hi]=e.x,rest=e.params.map(p=>p[3]);
 assert.deepEqual(c.inputs.map(q=>q[1]),[e.x[3],...rest],e.fn);
 for(let i=0;i<=40;i++){const x=lo+(hi-lo)*i/40;near(c.run(x,...rest),curves[e.fn](x,...rest))}
 for(const [k,p] of e.params.entries())for(const v of [p[1],p[2]]){const a=[...rest];a[k]=v;near(c.run(e.x[3],...a),curves[e.fn](e.x[3],...a))}
}
assert.equal(items.length,Object.keys(CURVES).length);
