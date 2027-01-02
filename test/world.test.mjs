// GPT-6（小版本、变体未知）· Codex · 2027-01-02 美东
import assert from "node:assert/strict";
import { test } from "node:test";
import { late } from "../experiments/world.mjs";
import { parseProject, writeProject } from "../src/project.ts";
import { makeMask } from "../src/geometry.ts";
import { Vm } from "../src/vm.ts";

function play(source) {
  const p = parseProject(writeProject(source)), sounds = [], warnings = [];
  const vm = new Vm(p,new Map(p.costumes.map(c=>[c.id,makeMask(24,24,new Uint8Array(576).fill(1),1)])),Math.random,{play(id){ sounds.push(id); return {done:true,stop(){},set(){}}; }});
  vm.clock = () => 0;
  vm.onDiagnostic = d => warnings.push(d);
  const tick = (n=1) => { for(let i=0;i<n;i++) vm.tick(); };
  const read = id => vm.valueOf(vm.variables.get(id));
  return {p,vm,sounds,warnings,tick,read};
}
test("late contact recheck loses the sound and score after shrinking",()=>{
  for(const wait of [false,true]){
    const {p,vm,sounds,warnings,tick,read}=play(late(wait));
    vm.greenFlag(p.sprites[5].id); tick(10);
    const platforms=vm.sprites.filter(s=>s.clone);
    assert.equal(platforms.length,2);
    console.log({wait,contact:platforms[0].actor,jumps:read("jumps"),sounds:sounds.length,score:read("score")});
    assert.deepEqual([read("jumps"),sounds.length,read("score"),warnings],[1,+wait,+wait,[]]);
  }
});

import { cell, board } from "../experiments/world.mjs";
import { commands } from "../experiments/outputs/commands.mjs";
const ref = s => ({actor:s.actor,of:s.id});
function cabin() {
  const p=commands(), [child,chair]=p.sprites;
  chair.name="木椅";
  p.variables.push(cell("cheese","奶酪",chair.id),cell("roster","名单",null,{items:[]}),cell("mine","抢到的奶酪"));
  chair.scripts.blocks.at(-1).extraState.cells.push("cheese");
  return play(p);
}
test("two chairs and a forest encounter: five ways out",()=>{
  for(const mode of ["list","stop","scene","self","none"]){
    const {p,vm,tick,read}=cabin();
    vm.greenFlag(); tick(3);
    const [a,z]=vm.sprites.filter(s=>s.clone);
    assert.deepEqual([a.y,z.y],[-72,24]);
    const monster=vm.whoIs(vm.clone(vm.sprite(a.id),a,0,0,new Map()));
    const put=(s,key,v)=>vm.setValueIn(s,vm.variables.get(key),v);
    monster.painted={pixels:new Uint8ClampedArray(64*64*4),width:64,height:64};
    put(monster,"cheese",mode==="self"?ref(monster):7);
    if(mode!=="self")put(undefined,"mine",vm.valueIn(monster,vm.variables.get("cheese")));
    if(!["self","none"].includes(mode))put(undefined,"roster",{items:[ref(monster)]});
    if(mode==="scene")vm.goOff(monster.parent.id);
    else if(mode!=="stop")vm.remove(monster);
    vm.stopAll();
    assert.equal(!!vm.whoIs(ref(monster)),mode!=="none");
    if(mode!=="self")assert.equal(read("mine"),7);
  }
});
