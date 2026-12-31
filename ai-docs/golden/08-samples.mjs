// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// Build a block with its real input names and evaluate it in the interpreter.
import assert from 'node:assert/strict';
import { explode } from '../../src/definitions.ts';
import { calcOf, inputsOf } from '../../src/calc.ts';
import { Vm } from '../../src/vm.ts';
import { newProject } from '../../src/starter.ts';

const project = newProject(), who = project.sprites[0].id;
let serial = 0;
const open = b => explode(b, undefined, false, () => 'audit-' + ++serial);
const from = input => {
  if (typeof input === 'number') return {shadow:{type:'la_number', fields:{NUM:input}}};
  if (typeof input === 'string') return {block:{type:'la_text', fields:{TEXT:input}}};
  return {block:input};
};
function block(key, ...args) {
  const [type,FN] = key.split(':'), c = calcOf(type);
  const names = c ? inputsOf(c,FN) : ['A','B','C'];
  assert.equal(names.slice(0,args.length).length,args.length,key);
  return {type, fields:FN ? {FN} : {}, inputs:Object.fromEntries(args.map((v,i) => [names[i],from(v)]))};
}
let draws = 0;
const vm = new Vm(project, new Map(), () => ++draws / 8);
function run(b) {
  draws = 0;
  const warnings = [];
  vm.onDiagnostic = d => warnings.push(d.why);
  const value = vm.report(who,b);
  return { value, warnings, draws };
}
export function pair(key,...args) {
  const b = block(key,...args);
  return [run(b),run(open(b))];
}

export function value(key,...args) {
  return run(block(key,...args)).value;
}
export function remainder() {
  const q = block('op_mod',1,0.1), f = open(q);
  // Observe the second layer, with the references to a and b still bound in the enclosing formula.
  const product = f.inputs.BODY.block.inputs.B.block;
  const once = run(f);
  product.inputs.B.block = explode(product.inputs.B.block, undefined, true);
  const two = run(f);
  return [run(q),once,two].map(r=>r.value);
}
export {block, from, open, project, run, who};
