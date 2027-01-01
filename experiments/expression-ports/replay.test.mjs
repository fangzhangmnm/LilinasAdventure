// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
import assert from "node:assert/strict";
import { test } from "node:test";
import { flatten, Vm } from "../../src/vm.ts";
import { makeMask } from "../../src/geometry.ts";
import { oneScene } from "../../test/one-scene.mjs";
import { rehearse } from "./rehearse.mjs";
import { example } from "../../tools/learning-example.mjs";
import { weights } from "../hand-over/weights.mjs";
import { walkBlocks } from "../../src/project.ts";
import { expression, differentiate, preview, captureCell } from "./expression.mjs";

const b = (type, fields = {}, inputs = {}) => ({type, fields,
  inputs:Object.fromEntries(Object.entries(inputs).map(([name,block]) => [name,{block}]))});
const cell = id => b("data_get", {VAR:{id}});
const w = id => b("op_weight", {}, {CELL:cell(id)});
const times = (A, B) => b("op_multiply", {}, {A,B});
const squareError = (A, B) => b("op_squareloss", {}, {A,B});
function pack(node) {
  const p = flatten([node, b("control_forever")]);
  const f = expression(p,p.tops[0]);
  assert.equal(f.get(p.tops[1]), undefined);
  return f;
}
const sprite = (id,x) => ({id,name:id,x,y:0,direction:90,rotationStyle:"left-right",
  costumeId:"box",costumeIds:["box"],soundIds:[],volume:100,size:100,visible:true,
  scripts:{languageVersion:0,blocks:[]}});
function scene() {
  const mask = makeMask(32,32,new Uint8Array(1024).fill(1),3);
  return new Vm({...oneScene(sprite("L",0),sprite("H",150)),framesPerSecond:30,
    variables:[],messages:[],sounds:[]},new Map([["box",mask]]));
}
test("one definition, two receivers, fresh state and an independent what-if query",()=>{
  const vm = scene(), report = tree => vm.report("H",tree);
  const define = (spriteId,id,name,value) => {
    const v = {spriteId,id,name,value,shown:false};
    vm.setVariable(v);
    return captureCell(vm,vm.sprite(spriteId),v.id);
  };
  const hp=define("L","a","HP",2), other=define("H","b","HP",6), durability=define("H","c","耐久度",4);
  assert.throws(()=>captureCell(vm,vm.sprite("H"),"a"),/wrong owner/);
  const f=pack(squareError(times(w("u"),cell("x")),cell("target")));
  const bind=source=>f.bind(new Map([["u",source],["x",{read:()=>3}],["target",{read:()=>1}]]));
  assert.equal(bind().open.length,1);
  assert.throws(()=>bind().sample(),/unwired/);
  const held=bind(hp), moved=bind(durability), old=held.sample();
  assert.equal(preview(old,report),25);
  const [weight] = differentiate(old).keys();
  assert.equal(differentiate(old).get(weight),30);
  assert.equal(preview(old,report,new Map([[weight,4]])),121);
  assert.deepEqual([hp.read(),other.read(),durability.read()],[2,6,4]);
  assert.equal(preview(moved.sample(),report),121);
  vm.setValueIn(vm.sprite("L"),vm.variables.get("a"),3);
  assert.equal(preview(old,report),25);
  assert.equal(preview(held.sample(),report),64);
  assert.deepEqual([...differentiate(held.sample()).values()],[48]);
  assert.deepEqual([...differentiate(moved.sample()).values()],[66]);
});

test("two wires to one live cell read once and accumulate both paths",()=>{
  let reads=0;
  const shared={read:()=>{reads++;return 5}};
  const e=pack(times(w("left"),w("right")));
  const s=e.bind(new Map([["left",shared],["right",shared]])).sample();
  assert.deepEqual([...differentiate(s).values()],[10]);
  assert.equal(reads,1);
});

test("one query, multiple outputs, target moves before the next query",()=>{
  const vm=scene(), lily=vm.sprite("L"), hammer=vm.sprite("H");
  // Test adapter enters the real VM's private cast directly. No result is read from the drawing cache.
  const shoot=()=>{
    const {hit,reach,to}=vm.cast(lily,"one-site",90,200,"any","any");
    return Object.freeze({hit,distance:reach,x:to.x,y:to.y});
  };
  const first=shoot();
  assert.equal(first.hit,true);
  hammer.x=300;
  assert.ok(Math.abs(first.distance-102)<1e-9);
  assert.equal(first.x,first.distance);
  assert.equal(first.y,0);
  assert.equal(vm.casts().length,1);
  const next=shoot();
  assert.deepEqual(next,{hit:false,distance:200,x:200,y:0});
  assert.equal(first.x,first.distance);
  assert.equal(vm.casts().length,2);
});

test("same definition and same number, two clones versus one clone twice",()=>{
  const vm=scene(), original=vm.sprite("L"), report=tree=>vm.report("H",tree);
  const v={spriteId:"L",id:"w",name:"w",value:5,shown:false};
  vm.setVariable(v);
  vm.clone(original,original,0,0,[]);
  vm.clone(original,original,0,0,[]);
  const [a,other]=vm.sprites.filter(s=>s.clone);
  assert.notEqual(a,other);
  const f=pack(times(w(v.id),b("la_number",{NUM:2})));
  const as=s=>f.bind(new Map([[v.id,captureCell(vm,s,v.id)]]));
  const left=as(a), right=as(other);
  const subtract=pack(b("op_subtract",{},{A:cell("A"),B:cell("B")}));
  const compare=rhs=>subtract.bind(new Map([["A",left],["B",rhs]]));
  // Independently capture the left clone's cell a second time.
  const tied=compare(as(a)), separate=compare(right);
  for (const pair of [tied,separate]) assert.equal(preview(pair.sample(),report),0);
  assert.deepEqual([...differentiate(tied.sample()).values()],[0]);
  assert.deepEqual([...differentiate(separate.sample()).values()],[2,-2]);
  const trial = pair => {
    const sample = pair.sample();
    return rehearse(sample,0.25,values=>preview(sample,report,values));
  };
  assert.equal(trial(tied),0);
  assert.equal(trial(separate),-2);
  assert.deepEqual([vm.valueIn(a,v),vm.valueIn(other,v)],[5,5]);
  vm.setValueIn(a,v,6);
  assert.equal(preview(tied.sample(),report),0);
  assert.equal(preview(separate.sample(),report),2);
  vm.stopAll();
  assert.throws(()=>separate.sample(),/lost cell/);
});

test("a plain read of the very same cell contributes no derivative",()=>{
  const v={read:()=>5};
  const s=pack(times(w("w"),cell("w"))).bind(new Map([["w",v]])).sample();
  assert.deepEqual([...differentiate(s).values()],[5]);
});

// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
test("all 8⁴ wirings of (a*b + c - d)², including ordinary d reading a weight's location", () => {
  const p = weights(), vm = new Vm(p, new Map());
  vm.greenFlag(); vm.tick(); vm.tick();
  const [seven, eight] = vm.sprites.filter(s => s.clone);
  const original = vm.sprite(seven.id), hammer = vm.sprite(p.sprites[1].id);
  // The third column is the independent oracle. Four private cells and one shared cell.
  const wires = [
    [seven,"w",0], [eight,"w",1], [original,"w",2], [hammer,"mine",3],
    [seven,"g",4], [eight,"g",4], [original,"g",4], [hammer,"g",4],
  ];
  const f = pack(squareError(b("op_add", {}, { A: times(w("a"), w("b")), B: w("c") }), cell("d")));
  const report = tree => vm.report(hammer.id, tree);
  for (const values of [[5,5,5,5,5], [-4,-1,2,3,7], [3,0,-2,9,-1]]) {
    for (const [s,id,k] of wires) vm.setValueIn(s, vm.variables.get(id), values[k]);
    for (const a of wires) for (const b of wires) for (const c of wires) for (const d of wires) {
      const inputs = [a,b,c,d], [i,j,k,l] = inputs.map(wire => wire[2]);
      const sample = f.bind(new Map(inputs.map(([s,id],n) => ["abcd"[n], vm.captureCell(s,id)]))).sample();
      const error = values[i]*values[j] + values[k] - values[l], slope = new Map();
      for (const [row,factor] of [[i,values[j]], [j,values[i]], [k,1]])
        slope.set(row, (slope.get(row) ?? 0) + 2*error*factor);
      assert.deepEqual([...differentiate(sample).values()], [...slope.values()]);
      // d gives no derivative, but reads the trial value when its cell also occurs under a weight.
      const next = values.map((n,row) => n - 0.125*(slope.get(row) ?? 0));
      const trial = rehearse(sample, 0.125, changes => preview(sample, report, changes));
      assert.equal(trial, (next[i]*next[j] + next[k] - next[l])**2);
      assert.equal(preview(sample, report), error**2);
    }
    for (const [s,id,k] of wires) assert.equal(vm.valueIn(s,vm.variables.get(id)), values[k]);
  }
});

test("the public network can be passed as one block and rehearsed before the actual training step",()=>{
  compareWithTraining(example());
});

function compareWithTraining(p) {
  const actor=p.sprites[0], vm=new Vm(p,new Map()), s=vm.sprite(actor.id);
  const block=[...walkBlocks(actor.scripts.blocks)].find(n=>n.type==="ml_train");
  const program=flatten([{...block,next:undefined}]), train=program.nodes.get(program.tops[0]);
  const loss=train.inputs.LOSS, formula=program.nodes.get(loss);
  assert.equal(formula.type,"op_squareloss");
  const handles=new Map();
  function capture(id) {
    const f=expression(program,id);
    for (const key of f.ports) if (!handles.has(key)) {
      handles.set(key,captureCell(vm,s,key));
    }
    return f.bind(handles);
  }
  // Hand two already-bound expressions to a different block.
  const combined=pack(squareError(cell("prediction"),cell("answer"))).bind(new Map([
    ["prediction",capture(formula.inputs.A)], ["answer",capture(formula.inputs.B)]
  ]));
  const report=tree=>vm.report(s.id,tree);
  const old=combined.sample(), before=vm.value(s,program,loss), initial=vm.state();
  assert.equal(preview(old,report),before);
  const predicted=rehearse(old,vm.value(s,program,train.inputs.RATE),trial=>preview(old,report,trial));
  assert.deepEqual(vm.state(),initial);
  assert.equal(preview(combined.sample(),report),before);
  vm.runLoose(s.id,{...block,next:undefined});
  vm.tick();
  const after=vm.value(s,program,loss);
  assert.notEqual(before,after);
  assert.equal(predicted,after);
  assert.equal(preview(old,report),before);
  assert.equal(preview(combined.sample(),report),after);
}

// Optional local comparison. The owner's project is never copied into this experiment.
if (process.env.LILINA_SINE) test("author's hand-built neuron",async()=>{
  const { readFileSync }=await import("node:fs");
  const { parseProject }=await import("../../src/project.ts");
  compareWithTraining(parseProject(readFileSync(process.env.LILINA_SINE,"utf8"),null));
});

test("a value alone loses the derivative and a ray cannot be silently replayed as arithmetic",()=>{
  const vm=scene(), report=tree=>vm.report("H",tree);
  const x={read:()=>5};
  const raw=pack(times(w("x"),w("x"))).bind(new Map([["x",x]])).sample();
  const snapshot=pack(cell("result")).bind(new Map([["result",{read:()=>preview(raw,report)}]])).sample();
  assert.equal(preview(raw,report),preview(snapshot,report));
  assert.deepEqual([...differentiate(raw).values()],[10]);
  assert.throws(()=>differentiate(snapshot),/no gradient/);
  assert.throws(()=>pack(times(cell("x"),b("sensing_rayread"))),/unsupported expression/);
  assert.equal(vm.casts().length,0);
});
