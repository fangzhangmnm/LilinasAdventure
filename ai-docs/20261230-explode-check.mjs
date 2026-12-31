// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// Compare the two actual VM programs. A change is an observation, never an assertion that the old behaviour is right.
import assert from 'node:assert/strict';
import { DEFINITIONS } from '../src/definitions.ts';
import { Vm } from '../src/vm.ts';
import { parseProject, writeProject } from '../src/project.ts';
import { numberText } from '../src/number-text.ts';
import { isApprox } from '../src/numeric.ts';

import {block,from,open,pair,project as starter,run,who,remainder} from './golden/08-samples.mjs';
const project = structuredClone(starter);
project.variables.push({ name:'w', id:'w', spriteId:who, value:3, shown:false });
project.sprites[0].scripts.blocks.push({type:'data_board',x:20,y:10,extraState:{cells:['w']}});
const invalid = block('op_divide',0,0);
const text = t => block('op_join',t,'');
const sample = block('op_randomreal',0,1);
function compare(a,b) {
  if (typeof a !== typeof b) return '类型变化';
  if (Object.is(a,b)) return '相同';
  if (!Number.isFinite(a) || !Number.isFinite(b)) return '非有限变化';
  if (a === b) return '零的符号';
  if (isApprox(a,b)) return '仅近似相等';
  return '超出近似';
}

// A fixed corpus for every definition, including the inputs skipped by a finite-only comparison.
// Keep product sizes small. The additional probes below are outside this count.
function survey() {
  const rows = [], saved = [], counts = {};
  for (const [key,def] of Object.entries(DEFINITIONS)) {
    const arity = def.of.split(' ').filter(Boolean).length;
    const tests = arity ? [
      ['正数',2,3,4],['负数',-2,-1,-3],['零',0,0,0],['小数',0.5,0.25,0.75],
      ['十进制',1,0.1,0.3],['文本数',text('10'),text('2'),text('3')],
      ['无结果',invalid,3,2],['随机',sample,sample,sample],
    ] : [['常量']];
    for (const [label,...args] of tests) {
      const b = block(key,...args.slice(0,arity)), made = open(b);
      const a = run(b), z = run(made);
      const kind = compare(a.value,z.value);
      counts[kind] = (counts[kind] ?? 0) + 1;
      rows.push({key,label,kind,a,z});
      saved.push({...made,x:5,y:40+saved.length*100});
      if (label === '随机') assert.deepEqual([a.draws,z.draws],[arity,arity],key);
    }
  }
  const p = structuredClone(project);
  p.sprites[0].scripts.blocks.push(...saved);
  const reopened = parseProject(writeProject(p)).sprites[0].scripts.blocks.slice(1);
  assert.equal(reopened.length, rows.length);
  reopened.forEach((b,i) => assert.deepEqual(run(b),rows[i].z,rows[i].key));
  return { definitions:Object.keys(DEFINITIONS).length, counts, rows, warningsChanged:rows.filter(({a,z}) => a.warnings.join() !== z.warnings.join()).length };
}
function examples() {
  const localVm = new Vm(project,new Map());
  const lossValue = b => localVm.report(who,b);
  const cell = {type:'data_get',fields:{VAR:{id:'w'}}};
  const square = block('op_squareloss',{type:'op_weight',inputs:{CELL:from(cell)}},1);
  const grad = b => lossValue({type:'op_gradient',inputs:{LOSS:from(b),CELL:from(cell)}});
  function train(loss) {
    const local = new Vm(project,new Map()), warnings = [];
    local.onDiagnostic = d => warnings.push(d.why);
    local.runLoose(who,{type:'ml_train',inputs:{LOSS:from(loss),RATE:from(0.25)}});
    local.tick();
    return {value:local.valueOf(local.variables.get('w')),warnings};
  }
  let maxText;
  try { maxText = numberText(Number.MAX_VALUE); } catch (error) { maxText = error.name; }
  const rows = [
    ['阶乘  (−1)!','op_factorial:single',[-1],'负数超出原块定义域。空的连乘却给出 1。'],
    ['按位取反  0.5','op_bitnot',[.5],'整数恒等式 −x − 1 也能接收小数。'],
    ['较小值  文字「10」与「2」','op_fn2:min',[text('10'),text('2')],'原块按数比较。分支按文字比较，返回的类型也变了。'],
    ['符号  sign(0 ÷ 0)','op_fn1:sign',[invalid],'两次比较都不成立，走到最后一支。上游警告仍在。'],
    ['度分秒  −0° 30′ 0″','op_dms',[-0,30,0],'原块识别负零，−0 < 0 却为假。此例直接喂给解释器。'],
  ].map(([name,key,args,reason]) => ({name,key,reason,values:pair(key,...args)}));
  return {maxText, square:[lossValue(square),lossValue(open(square))], gradient:[grad(square),grad(open(square))],
    training:[train(square),train(open(square))], mod:remainder(), rows};
}
const show = v => typeof v === 'string' ? '「'+v+'」' : Object.is(v,-0) ? '−0' : String(v);
const s = survey(), ex = examples();
console.error(s.definitions, s.rows.length, s.counts, '警告序列变化', s.warningsChanged);
console.error('最大有限数显示',ex.maxText,'余数逐层展开',ex.mod,'平方误差',ex.square,'梯度',ex.gradient,'训练',ex.training);
for (const {name,values,reason} of ex.rows) console.error(name, ...values.map(v=>show(v.value)),reason);
console.log('定义\t输入组\t比较\t原值\t展开值\t原警告\t展开警告');
for (const {key,label,kind,a,z} of s.rows)
  console.log([key,label,kind,show(a.value),show(z.value),a.warnings.join(','),z.warnings.join(',')].join('\t'));
