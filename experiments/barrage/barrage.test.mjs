// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
import {test} from "node:test";
import assert from "node:assert/strict";
import {action,add,always,block,born,change,copies,dust,frame,ink,move,pass,spawn,theatre,touch} from "./score.mjs";

test("same impact, different answers; another group keeps acting on the very same spike",()=>{
  const vm=theatre({dust:dust()});
  frame(vm,spawn("ink",-2),spawn("spike",-1),spawn("dust",20));
  const [pen]=copies(vm,"ink"),[tooth]=copies(vm,"spike"),[cloud]=copies(vm,"dust");
  assert.deepEqual([vm.length("advance"),vm.length("formation")],[3,1]);
  const manager=pass("advance",answer=>block("control_if",{COND:answer(),DO:change("retired",1)}));
  frame(vm,manager,pass("formation"));
  assert.deepEqual([pen.x,tooth.x,cloud.size],[0,0,80]);
  assert.deepEqual([pen.own.get("ink-hits"),tooth.own.get("spike-hits")],[1,1]);
  assert.deepEqual([vm.length("advance"),vm.length("formation"),tooth.y],[2,1,1]);
  assert.equal(vm.sprite("S").own.get("retired"),1);
  for(let i=0;i<2;i++)frame(vm,manager,pass("formation"));
  assert.deepEqual([pen.x,tooth.x,tooth.y,cloud.size],[4,0,3,40]);
  assert.equal(tooth.own.get("spike-hits"),1);
  assert.equal(vm.sprite("S").own.get("retired"),2);
  assert.equal(vm.length("advance"),1);
  frame(vm,manager);
  assert.deepEqual([pen.x,cloud.size],[6,40]);
});

test("two actors from one definition, one wire at birth, two uses of one result",()=>{
  const vm=theatre();
  frame(vm,spawn("ink",8),spawn("ink",-2));
  const [one,two]=copies(vm,"ink");
  const manager=pass("advance",answer=>block("control_if",{COND:answer(),DO:change("retired",1)}));
  frame(vm,manager);
  assert.deepEqual([one.x,two.x,vm.sprite("ink").x],[10,0,0]);
  assert.deepEqual([one.own.get("ink-hits"),two.own.get("ink-hits")],[0,1]);
  assert.equal(vm.sprite("S").own.get("retired"),1);
  frame(vm,manager);
  assert.deepEqual([one.x,two.x,vm.sprite("S").own.get("retired")],[10,2,1]);
});

test("registration follows slot identity through renaming and new code; no fallback by display name",()=>{
  const vm=theatre();
  frame(vm,spawn("ink",-10));
  const [pen]=copies(vm,"ink");
  vm.setScripts("ink",ink(2,"刺一下"));
  frame(vm,pass("advance"));
  assert.equal(pen.x,-8);
  vm.setScripts("ink",ink(5,"刺一下"));
  frame(vm,pass("advance"));
  assert.equal(pen.x,-3);
  vm.setScripts("ink",[action("other","刺一下",move(80),always(true))]);
  assert.throws(()=>frame(vm,pass("advance")),/unwired action/);
  assert.equal(pen.x,-3);
});

test("two neighbours retire without skipping the next entry; the third kind needs no registration table",()=>{
  const vm=theatre({dust:dust()});
  frame(vm,spawn("ink",8),spawn("ink",10),spawn("dust"));
  frame(vm,pass("advance"));
  assert.deepEqual(copies(vm,"ink").map(s=>s.x),[10,12]);
  assert.equal(copies(vm,"dust")[0].size,80);
  assert.equal(vm.length("advance"),1);
});

test("two registrations of the very same action are two calls; remove only the answering occurrence",()=>{
  const vm=theatre({double:[born(add("advance","s"),add("advance","s")),
    action("s","走",move(1),block("op_equals",{A:block("motion_x"),B:1}))]});
  frame(vm,spawn("double"));
  frame(vm,pass("advance"));
  const [d]=copies(vm,"double");
  assert.equal(d.x,2);
  assert.equal(vm.length("advance"),1);
  frame(vm,pass("advance"));
  assert.equal(d.x,3);
});

test("one list can feed another in this frame; reversing the mouths changes which frame",()=>{
  for(const earlier of [true,false]){
    const vm=theatre({launcher:[
      born(add("formation","s")),
      action("s","发射",add("advance","b"),always(true)),
      action("b","飞",move(5),always(true))]});
    frame(vm,spawn("launcher"));
    const [who]=copies(vm,"launcher");
    const order=[pass("formation"),pass("advance")];
    frame(vm,...(earlier?order:order.reverse()));
    assert.equal(who.x,earlier?5:0);
    assert.equal(vm.length("advance"),earlier?0:1);
    frame(vm,pass("advance"));
    assert.equal(who.x,5);
  }
});

test("an insertion during this list's turn survives removal and waits for the next pass",()=>{
  const vm=theatre({seed:[born(add("advance","s")),
    action("s","分裂",add("advance","b"),always(true)),
    action("b","飞",move(4),always(true))]});
  frame(vm,spawn("seed"));
  const [who]=copies(vm,"seed");
  frame(vm,pass("advance"));
  assert.deepEqual([who.x,vm.length("advance")],[0,1]);
  frame(vm,pass("advance"));
  assert.deepEqual([who.x,vm.length("advance")],[4,0]);
});

test("current VM schedules the clone hat after this running stack, even if creation precedes the pass",()=>{
  const vm=theatre();
  frame(vm,spawn("ink",1),pass("advance"));
  const [pen]=copies(vm,"ink");
  assert.deepEqual([pen.x,vm.length("advance")],[1,1]);
  frame(vm,pass("advance"));
  assert.equal(pen.x,3);
});

test("the container can put the same two stages in opposite orders without changing either participant",()=>{
  const scripts=[
    born(add("advance","a"),add("formation","b")),
    action("a","判碰撞",move(1),touch()),
    action("b","抬起",block("motion_changey",{DY:20}),always(false))];
  const vm=theatre({spike:scripts});
  frame(vm,spawn("spike",-1));
  frame(vm,pass("formation"),pass("advance"));
  assert.equal(vm.length("advance"),1);
  const other=theatre({spike:scripts});
  frame(other,spawn("spike",-1));
  frame(other,pass("advance"),pass("formation"));
  assert.equal(other.length("advance"),0);
});

test("failure on an incompatible edit comes before this action moves, no stale result",()=>{
  for (const [body,out,error] of [
    [move(40),undefined,/missing/],
    [move(40),block("la_number",{},{NUM:0}),/expected bool/],
    [block("control_wait",{SECS:1}),always(true),/outside immediate/],
    [change("spike-hits",1),always(false),/unbound private cell/],
  ]){
    const vm=theatre();
    frame(vm,spawn("ink"));
    const [pen]=copies(vm,"ink");
    vm.setScripts("ink",[action("a1","画一笔",body,out)]);
    assert.throws(()=>frame(vm,pass("advance")),error);
    assert.deepEqual([pen.x,vm.length("advance")],[0,1]);
  }
});

test("the foreach item cannot be used by a detached mouth",()=>{
  const vm=theatre();
  const detached=pass("advance").inputs.DO.block;
  assert.throws(()=>frame(vm,detached),/outside foreach/);
});

test("two views of one recorded point do not call the action again or follow its receiver",async()=>{
  const {pointAtAnswer}=await import("./sample.mjs");
  const {rows,norm,stack}=await import("../../src/tensor/index.ts");
  const vm=theatre();
  frame(vm,spawn("spike",-1));
  const samples=[];
  vm.observe=(event,list,entry)=>{
    if(event==="answer") samples.push(pointAtAnswer(entry.receiver));
  };
  frame(vm,pass("advance"),pass("formation"));
  const [spike]=copies(vm,"spike");
  assert.deepEqual([spike.x,spike.y],[0,1]);
  assert.deepEqual(rows(stack(samples,0)),[[0,0],[0,1]]);
  assert.deepEqual([norm(samples[0]),norm(samples[1])],[0,1]);
  frame(vm,pass("formation"));
  assert.deepEqual([spike.y,samples.length],[2,3]);
  assert.deepEqual(rows(stack(samples,0)),[[0,0],[0,1],[0,2]]);
});
