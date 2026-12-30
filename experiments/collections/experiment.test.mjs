// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
import test from "node:test";
import assert from "node:assert/strict";
import {project} from "./adventure.mjs";
import {run,walkBlocks,countBlocks} from "./runner.mjs";
import {operations,pages} from "./recipes.mjs";
import {List,Dict} from "./values.mjs";
import {fixture,cases,direct,execute} from "./network.mjs";

function session(random=()=>0){
  const trees=project(),roots=Object.values(trees);
  let state=new Map();
  const get=k=>state.get(k);
  const action=(page,args)=>run(roots,{},page,{state,args,random});
  function start(){
    const previous=get("keyNo")??0;
    state=new Map();
    action("init",{previous});
  }
  const move=x=>action("move",{dx:x-get("player")});
  function collect(){
    for(const i of [3,1,2]){
      move(get("pos").at(i));
      action("battle");action("battle");
    }
    for(let i=0;i<3;i++)action("pack");
    move(get("gate"));action("door");move(get("goldX"));
    assert.equal(get("scene"),2);
  }
  start();
  return {get,action,move,start,trees,roots,collect};
}

test("每页有帽子，注册的每种积木在游戏或小实验里都有实例",()=>{
  const roots=Object.values(project());
  assert.deepEqual(new Set(roots.map(x=>x.fields.name)),new Set(Object.keys(pages)));
  const stats=countBlocks(roots);
  assert.equal(stats.types,Object.keys(operations).length+1);
  console.log("含试验台",stats,"游戏",countBlocks(roots.slice(0,-2)));
});
test("剑的输入只有位置与匿名引用，交回碰到的原对象",()=>{
  const ref=Object.freeze({}),contacts=new Dict([[ref,314]]);
  for(const [x,answer] of [[314,ref],[550,0]]){
    const hit=run(Object.values(project()),{},"hit",{args:{message:new List([x,contacts])}});
    assert.equal(hit.steps,answer);
  }
});
test("三只同名史莱姆分开扣血，动作不能隔空取物、重复取物或提前过门",()=>{
  const {action,get,move}=session();
  assert.equal(new Set(get("targets")).size,3);
  assert.equal(action("battle").steps,0);
  move(900);assert.equal(action("door").steps,0);
  move(522);action("battle");
  assert.deepEqual([...get("targets")].map(id=>get("health").get(id)),[2,1,2]);
  action("battle");assert.equal(action("battle").steps,0);action("pack");
  assert.equal(action("pack").steps,0);assert.equal(get("slots").at(2).shape.length,3);
  assert.equal(get("contacts").size,2);
});
test("改一块减法的数字，第一次挥击就会掉落",()=>{
  const {trees,move,action,get}=session();
  const subtract=walkBlocks([trees.battle]).find(b=>b.fields?.math==="-");
  subtract.inputs.b.block.fields.num=2;
  move(238);assert.equal(action("battle").steps,1);
  assert.equal(get("drops").size,1);
});
test("九把钥匙，倒换击杀顺序，假锤真调用五页，越权改数和改稿不改变验算分数",()=>{
  for(let k=1;k<=9;k++){
    const {get,action,move,collect,roots}=session(()=>(k-.5)/9);
    const untouched=JSON.stringify(roots);
    assert.equal(get("keyNo"),k);
    collect();
    const original=get("hero"),target=k**3+2*k+2;
    assert.equal(get("target"),target);
    assert.equal(action("verify").steps,0);
    for(const protect of [0,1]){
      const r=action("trade",{choice:protect});
      assert.equal(r.shown.length,6);
      assert.equal(r.shown[0].length,5);
      for(const p of ["mps","run","evaluate","volume","fold","permit","guest"])assert.ok(r.calls.includes(p));
      assert.equal(get("paper").length,5);
      assert.deepEqual([...get("returned")],[target-2,1-protect,1-protect,1,1-protect]);
      assert.equal(get("hero").at(2).get(1,1,1),k+1);
      assert.equal(original.at(2).get(1,1,1),k);
      assert.equal(get("hero").at(1).get(1,2),1-protect);
      assert.equal(get("hero").at(3).get(1,2),1-protect);
      assert.equal(action("trade",{choice:1-protect}).steps,0);assert.equal(get("protect"),protect);
      move(794);
      const verify=action("verify");
      assert.ok(!verify.calls.includes("run")&&!verify.calls.includes("fold"));
      assert.equal(verify.steps,protect);
      assert.deepEqual([...get("scorecard")],[target,1,protect,protect]);
      assert.equal(JSON.stringify(roots),untouched);
      if(!protect){action("retry");assert.equal(get("hero"),original);assert.equal(get("keyNo"),k)}
    }
    assert.equal(get("won"),1);assert.equal(get("hero").length,3);
  }
});
test("重复随机源也能换钥匙，再玩换一批角色，重试只回到交易前",()=>{
  const {get,start}=session(()=>.999);
  for(let turn=0;turn<10;turn++){
    const key=get("keyNo"),id=get("targets").at(1),hammer=get("master");
    start();assert.notEqual(key,get("keyNo"));assert.notEqual(id,get("targets").at(1));assert.notEqual(hammer,get("master"));
    assert.equal(get("count"),0);
  }
});
test("来宾程序中断，不提交半次交易。修改接收端规则能让保护失效",()=>{
  const {trees,action,collect,get,move}=session();collect();
  const send=walkBlocks([trees.guest]).filter(b=>b.type==="lab_send").at(-1);
  const saved=send.inputs.c;delete send.inputs.c;
  assert.throws(()=>action("trade",{choice:1}),/空着/);
  assert.equal(get("lent"),0);assert.equal(get("hero"),get("original"));
  send.inputs.c=saved;
  trees.permit.next=trees.permit.next.block.next;
  action("trade",{choice:1});move(794);action("verify");
  assert.equal(get("codeOK"),1);assert.equal(get("valueOK"),1);assert.equal(get("dataOK"),0);assert.equal(get("won"),0);
});
test("改掉借出算法的返回值会改变假锤回执，真锤拒绝",()=>{
  const {trees,action,collect,get,move}=session();collect();
  walkBlocks([trees.mps]).find(b=>b.type==="lab_ret"&&b.inputs.a.block.type==="lab_fold").inputs.a.block={type:"lab_number",fields:{num:42}};
  action("trade",{choice:1});assert.equal(get("before"),42);
  move(794);action("verify");assert.equal(get("valueOK"),0);assert.equal(get("after"),5);
});
test("九种连接下逐步执行和直接缩并一致，分组可由积木写出",()=>{
  const roots=Object.values(project());
  for(const name of Object.keys(cases)){
    const g=fixture(name),route=run(roots,g),result=execute(g,route);
    const plain=v=>typeof v==="number"?v:[v.shape,v.flat()];
    assert.deepEqual(plain(result.value),plain(direct(g)),name);
    const groups=run(roots,g,"groups").steps;
    assert.equal([...groups].reduce((n,x)=>n+x.length,0),g.input.length);
    if(name==="triple"){assert.equal(result.value,63);assert.equal(groups.length,1)}
    if(name==="chain")assert.equal(route.steps.at(1).left,2);
    assert.throws(()=>execute(fixture(name),route),/另一张图/);
  }
  const g=fixture("same"),steps=run(roots,g);g.write(g.input.at(1),[3,4]);
  assert.equal(execute(g,steps).value,25);
  assert.equal(run(roots,g,"toys").shown.length,12);
});
