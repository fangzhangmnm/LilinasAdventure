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
    assert.equal(!!vm.whoIs(ref(monster)),mode==="stop");
    if(mode!=="self")assert.equal(read("mine"),7);
  }
});

test("placed identities round-trip forward references, action receivers and keys without scripts",()=>{
  const {p,vm}=cabin(), model=vm.sprite(p.sprites[1].id), home=model.parent;
  const add=x=>vm.whoIs(vm.clone(model,home,x,15,new Map(),true));
  const size=()=>Buffer.byteLength(writeProject({...p,...vm.state()}));
  const old=size(), a=add(7), one=size()-old,z=add(8);
  for(let i=2;i<100;i++)add(i);
  console.log({one,hundred:size()-old});
  vm.setValueIn(a,vm.variables.get("cheese"),ref(z));
  vm.setValueIn(z,vm.variables.get("cheese"),{action:"move",receiver:ref(a)});
  vm.setValueIn(undefined,vm.variables.get("roster"),{pairs:[[ref(z),8],[ref(a),7]]});
  vm.goOff(home.id);
  const source={...p,...vm.state()}, file=writeProject(source), raw=JSON.parse(file);
  assert.ok(raw.instances.every(q=>!("scripts" in q || "born" in q)));
  const {vm:back,read}=play(source), [first,second]=[a,z].map(q=>back.whoIs(ref(q)));
  assert.deepEqual([first.x,second.x],[7,8]);
  assert.equal(back.whoIs(first.own.get("cheese")),second);
  assert.equal(back.whoIs(second.own.get("cheese").receiver),first);
  assert.equal(back.whoIs(read("roster").pairs[0][0]),second);
  vm.remove(z); const next=add(8); assert.notEqual(next.actor,z.actor);
  assert.equal(play({...p,...vm.state()}).vm.whoIs(ref(z)),undefined);
  raw.instances[0].actor=raw.instances[1].actor;
  assert.throws(()=>parseProject(JSON.stringify(raw)),/duplicate identity/);
  raw.instances[0].id="absent";raw.instances[0].actor="fresh";
  assert.throws(()=>parseProject(JSON.stringify(raw)),/no sprite/);
});

test("ten scene entries, placed once versus spawn every time",()=>{
  for (const keep of [false,true]) {
    const p=commands(), [maker,chair]=p.sprites;
    for(let q=maker.scripts.blocks[0];q;q=q.next?.block) if(q.type==="control_cloneabsolute") q.fields.LIFE=keep?"keep":"scene";
    const {vm,tick}=play(p), home=vm.sprite(maker.id).parent;
    const placed = vm.clone(vm.sprite(chair.id),home,-22,0,new Map(),true);
    for(let i=1;i<=10;i++){
      vm.greenFlag(home.id);tick(4);
      assert.equal(vm.sprites.filter(s=>s.clone).length,1+2*(keep?i:1));
      assert.equal(vm.whoIs(placed).x,-22);
    }
    const q=vm.instances()[0];
    vm.editInstance(q.actor,{...q,onStage:false});
    assert.equal(vm.whoIs(placed).onStage,false);
    vm.editInstance(q.actor,q);assert.equal(vm.whoIs(placed).onStage,true);
    vm.editInstance(q.actor,null);assert.equal(vm.whoIs(placed),undefined);
  }
});

test("temporary members and director lists reset independently, save and stop do not reset",()=>{
  const p=commands(), [maker,chair]=p.sprites;
  p.variables.push({...cell("work","工作表",null,{items:[1]}),initial:{items:[1]}},
    {...cell("scratch","这一场",chair.id,5),initial:5});
  chair.scripts.blocks.at(-1).extraState.cells.push("scratch");
  const {vm,read,tick}=play(p), scene=vm.sprite(maker.id).parent;
  vm.greenFlag();tick(3);
  const q=vm.whoIs(vm.clone(vm.sprite(chair.id),scene,4,6,new Map(),true));
  vm.setValueIn(q,vm.variables.get("scratch"),96);
  vm.setValueIn(undefined,vm.variables.get("work"),{items:Array(10000).fill(55)});
  vm.stopAll();
  const file=writeProject({...p,...vm.state()});
  assert.equal(q.own.get("scratch"),96);assert.equal(read("work").items.length,10000);
  assert.ok(!file.includes("55,55,55"));assert.ok(!Object.hasOwn(JSON.parse(file).instances[0].own,"scratch"));
  const back=play(parseProject(file));assert.deepEqual(back.read("work"),{items:[1]});
  assert.equal(back.vm.whoIs(ref(q)).own.get("scratch"),5);
  vm.greenFlag(scene.id);assert.equal(q.own.get("scratch"),5);assert.equal(read("work").items.length,10000);
  vm.greenFlag();assert.deepEqual(read("work"),{items:[1]});
});

import { b } from "../experiments/hand-over/work.mjs";
test("ten thousand exits leave seven active and no retained bodies. Saved keys keep their identities",()=>{
  const {vm,p}=cabin(), model=vm.sprite(p.sprites[1].id), home=model.parent;
  const ask=()=>vm.report(home.id,b("actor_clones",{},{TARGET:model.id})).items;
  const old=[], alive=[];
  const bytes=()=>Buffer.byteLength(writeProject({...p,...vm.state()}));
  const before=bytes();
  for(let i=0;i<10000;i++){
    const q=vm.clone(model,home,i,0,new Map());
    old.push(q);alive.push(q);
    if(alive.length>7)vm.remove(vm.whoIs(alive.shift()));
  }
  const batch=ask();assert.deepEqual(batch,alive);
  vm.whoIs(alive[2]).visible=false;vm.sprites.reverse();assert.deepEqual(ask(),batch);
  vm.remove(vm.whoIs(alive[3]));assert.equal(ask().length,6);assert.equal(batch.length,7);
  vm.goOff(home.id);assert.equal(ask().length,0);
  assert.equal([...vm.holders.all()].filter(q=>q.clone).length,0);
  assert.equal(bytes(),before);
  const put=v=>vm.setValueIn(undefined,vm.variables.get("roster"),v);
  put({items:old});const different=bytes()-before;put({items:Array(10000).fill(old[0])});
  console.log({different,repeated:bytes()-before,alive:ask().length});
  put({items:[old[0],old[1],old[0]]});
  vm.setValueIn(undefined,vm.variables.get("mine"),{pairs:[[old[0],"A"],[old[1],"B"]]});
  const {read}=play({...p,...vm.state()});
  const [a,z,c]=read("roster").items;
  assert.deepEqual(a,c);assert.notEqual(a.actor,z.actor);
  assert.deepEqual(read("mine"),{pairs:[[a,"A"],[z,"B"]]});
});

import { pictured } from "../src/table-picture.ts";
import { tabulate } from "../src/tensor/index.ts";
import { game, at, stack } from "../experiments/hand-over/work.mjs";
test("red stop gates external events across ticks, unlike testing a stack",()=>{
  const up=()=>b("motion_changex",{DX:1});
  const {vm,tick,p}=play(game([stack(b("event_key",{},{KEY:"a"}),up()),stack(b("event_click"),up()),
    stack(b("event_pad",{},{BUTTON:"a"}),up()),stack(b("microbit_whenbutton",{},{BUTTON:"A"}),up())]));
  const s=vm.sprite(p.sprites[0].id);
  vm.greenFlag();vm.keyDown("a");tick();vm.redStop();tick(40);
  vm.keyDown("a");vm.clickSprite(s);vm.mouseDown();vm.padIs({held:new Set(["a"]),sticks:{}});vm.microbitIs({on:new Set(["button:A"])});
  tick(40);assert.equal(s.x,1);assert.equal(vm.mouse.down,false);
  vm.runLoose(s.id,up());tick();vm.clickSprite(s);tick();assert.equal(s.x,2);
  vm.playInput();vm.keyDown("a");tick();assert.equal(s.x,3);
  vm.keyUp("a");vm.clickSprite(s);tick();assert.equal(s.x,4);
});
test("pixel pressure: explicit holds keep results, numbers never keep bodies",()=>{
  const {p,vm}=cabin(), model=vm.sprite(p.sprites[1].id), home=model.parent;
  const bytes=()=>Buffer.byteLength(writeProject({...p,...vm.state()}));
  const old=bytes();
  for(const how of ["each","scene","restart","stop"])for(const mode of ["none","list","self","mutual","action","copy","shared"]){
    home.onStage=true;
    const pic=i=>pictured({width:64,height:64,data:new Uint8ClampedArray(16384).fill(i)});
    const group=Array.from({length:100},(_,i)=>vm.whoIs(vm.clone(model,home,i,0,new Map())));
    const shared=pic(128);
    for(const [i,s] of group.entries()){
      s.painted=mode==="shared"?shared:pic(i);
      if(["self","mutual"].includes(mode))vm.setValueIn(s,vm.variables.get("cheese"),ref(mode==="self"?s:group[i^1]));
    }
    if(["list","action"].includes(mode))vm.setValueIn(undefined,vm.variables.get("roster"),{items:group.map(q=>mode==="action"?{action:"move",receiver:ref(q)}:ref(q))});
    if(mode==="copy")vm.setValueIn(undefined,vm.variables.get("mine"),group[79].painted);
    const pixels=()=>[...new Set([...vm.holders.all()].map(s=>s.painted).filter(Boolean))].reduce((a,p)=>a+p.dots.data.byteLength,0);
    assert.equal(pixels(),mode==="shared"?16384:1638400);
    if(how==="stop"){vm.redStop();assert.equal(pixels(),mode==="shared"?16384:1638400);}
    if(how==="each")for(const s of group)vm.remove(s);
    else if(how==="restart")vm.greenFlag(home.id);else vm.goOff(home.id);
    assert.equal(pixels(),0);assert.equal([...vm.holders.all()].filter(s=>s.clone).length,0);
    if(mode==="copy")assert.equal(vm.valueOf(vm.variables.get("mine")).dots.data[0],79);
    vm.setValueIn(undefined,vm.variables.get("mine"),0);vm.setValueIn(undefined,vm.variables.get("roster"),{items:[]});
    vm.goOff(home.id);vm.stopAll();home.onStage=true;
    assert.equal(bytes(),old);
  }
  const weights=tabulate([10000,4],(i,j)=>[i/7,Math.sin(i),Math.cos(i),i%151][j]);
  vm.setValueIn(undefined,vm.variables.get("mine"),weights);
  console.log("10k weights bytes",bytes()-old);
  assert.deepEqual(play({...p,...vm.state()}).read("mine"),weights);
});

import { piece } from "../experiments/outputs/commands.mjs";
import { set } from "../experiments/hand-over/work.mjs";
export const hit = (target,DO) => b("control_iftouch",{DO},{TARGET:target,MINE:"any",THEIRS:"any"},{index:"touched"});
test("touch and a zero length ray choose the first same-kind actor, and keep the number beyond a wait",()=>{
  const p=game([]),[girl,tile]=p.sprites;tile.onStage=false;
  const born=()=>b("control_cloneabsolute",{X:0,Y:0},{TARGET:tile.id});
  const ray=b("sensing_raycast",{DIRECTION:90,LENGTH:0},{TARGET:tile.id,THEIRS:"any"},{outs:{hit:"yes",distance:"d",x:"x",y:"y",actor:"who"}});
  p.variables=["contact","ray"].map(id=>cell(id,id,girl.id));
  girl.scripts.blocks=[at(40,40,stack(b("event_onstage"),born(),born(),ray,
    hit(tile.id,stack(b("control_waitframes",{FRAMES:2}),set("contact",piece("touched")),set("ray",piece("who")))))),board(["contact","ray"])];
  const {vm,read,tick,warnings}=play(p);
  vm.greenFlag();tick();const [a,z]=vm.sprites.filter(s=>s.clone);
  a.x=100;z.visible=false;vm.remove(a);tick(4);
  assert.equal(read("ray").actor,a.actor);assert.equal(read("contact").actor,a.actor);
  assert.equal(vm.whoIs(read("ray")),undefined);assert.deepEqual(warnings,[]);
  assert.ok(Number.isNaN(vm.report(girl.id,b("sensing_ray",{DIRECTION:90,LENGTH:100},{TARGET:tile.id,THEIRS:"any",MET:"actor"}))));
});

import { enter, send, hat, change } from "../experiments/world.mjs";
import { gap, get } from "../experiments/hand-over/work.mjs";
const packet = (body, hats, fields=[gap("n","层号","number")])=>{
  const keys=["a","z","last","end"];
  const p=game([at(15,30,stack(enter(),...body)),...hats.map((h,i)=>at(30,200+i*150,stack(hat(),...h))),board(keys)],keys.map(k=>({id:k,name:k,value:0})));
  p.messages=[{id:"land",name:"落地",params:fields}];return p;
};
const takeN=()=>piece("message/n"),waitFor=FRAMES=>b("control_waitframes",{FRAMES});
test("three message sends share ids. Two hats restart with new bindings, old waiters finish",()=>{
  for(const type of ["event_broadcast","event_broadcastself","event_broadcastwait"]){
    const p=packet([send(type,{ARG_n:2}),send(type,{ARG_n:9}),set("end",1)],[[waitFor(3),change("a",takeN())],[waitFor(4),change("z",takeN())]]);
    const {vm,read,tick,warnings}=play(p);
    vm.greenFlag();tick(20);
    const sum=type.endsWith("wait")?11:9;
    assert.deepEqual([read("a"),read("z"),read("end"),vm.running,warnings],[sum,sum,1,false,[]]);
  }
});
test("a computed name checks ids, missing inputs and kinds, never reuses the previous packet",()=>{
  for(const args of [{ARG_n:7},{ARG_foreign:7},{ARG_n:"seven"},{}]){
    const p=packet([b("event_broadcast",{MESSAGE:"落地",...args})],[[set("last",takeN())]]);
    const {vm,read,tick,warnings}=play(p);
    vm.greenFlag();tick(4);assert.deepEqual([read("last"),!!warnings.length],args.ARG_n===7?[7,false]:[0,true]);
  }
});
test("a list is held separately by each hat. A nested send sees the current input",()=>{
  const p=packet([set("a",b("list_empty")),send("event_broadcast",{ARG_n:get("a")}),b("list_add",{CELL:get("a"),VALUE:8})],
    [[set("z",takeN()),b("list_add",{CELL:get("z"),VALUE:3})],[waitFor(2),b("event_broadcastself",{MESSAGE:"内层",ARG_m:takeN()})]],[gap("n","物品","list")]);
  p.messages.push({id:"nest",name:"内层",params:[gap("m","物品","list")]});
  p.sprites[0].scripts.blocks.push(at(480,220,stack(b("event_received",{},{MESSAGE:"nest"}),set("last",piece("message/m")))));
  const {vm,read,tick,warnings}=play(p);vm.greenFlag();tick(10);
  assert.deepEqual([read("a").items,read("z").items,read("last").items,warnings],[[8],[3],[],[]]);
});
test("a receiver removed, rewired, or given a different signature releases a waiting sender",()=>{
  for(const how of ["none","wire","kind","gone"]){
    const p=packet([send("event_broadcastwait",{ARG_n:7}),set("end",1)],how==="none"?[]:[[waitFor(100),set("last",takeN())]]);
    if(how==="gone"){p.sprites[0].scripts.blocks.splice(1,1);p.sprites[1].scripts.blocks.push(at(30,40,stack(hat(),waitFor(100))));}
    const {vm,read,tick}=play(p);vm.greenFlag();tick(2);
    if(how==="wire")vm.setScripts(p.sprites[0].id,[p.sprites[0].scripts.blocks[0]]);
    if(how==="kind")vm.checkMessages([{id:"land",name:"落地",params:[gap("n","层号","text")]}]);
    if(how==="gone")vm.goOff(p.sprites[1].id);
    tick(10);assert.deepEqual([read("last"),read("end"),vm.running],[0,1,false],how);
  }
});
test("two concurrent waiters restart the same hat, copy of the hat has its own binding",()=>{
  const p=packet([send("event_broadcastwait",{ARG_n:2}),set("end",1)],[[waitFor(3),change("a",takeN())],[waitFor(1),change("last",takeN())]]);
  p.sprites[0].scripts.blocks.push(at(320,35,stack(enter(),send("event_broadcastwait",{ARG_n:8}),set("z",1))));
  const {vm,read,tick,warnings}=play(p);vm.greenFlag();tick(12);
  assert.deepEqual([read("a"),read("last"),read("z"),read("end"),vm.running,warnings],[8,8,1,1,false,[]]);
});

import {jump} from "../experiments/world.mjs";
test("jump: a single pop, jump and score on every downward contact, even if the animation moves first",()=>{
  for(const direct of [true,false]) for(const early of [true,false]) for(const overlap of [false,true]){
    const {p,vm,tick,sounds,warnings,read}=play(jump({direct,early,overlap}));
    const [hammer,girl,tile,layer,title,round]=p.sprites;
    vm.greenFlag();tick();vm.clickSprite(vm.sprite(hammer.id));tick();
    const log=[];
    for(let frame=1;frame<=85;frame++){
      tick();if(read("count")>log.length)log.push([frame,read("score"),read("jumps"),read("pops"),sounds.length]);
    }
    if(!early) console.log({direct,overlap,log});
    assert.deepEqual(warnings,[]);
    assert.ok(log.length>=3);
    log.forEach(([, ...row],i)=>assert.deepEqual(row,[i===0||overlap?1:2,i+1,i+1,i+1]));
    vm.keyDown("right");tick(70);vm.keyUp("right");
    const best=overlap?1:2;
    assert.deepEqual([vm.sprite(title.id).onStage,vm.sprite(round.id).onStage,read("record"),vm.sprite(hammer.id).bubble,vm.sprites.filter(q=>q.clone).length],[true,false,best,"点锤子开局 · 纪录 "+best,0]);
    vm.clickSprite(vm.sprite(hammer.id));tick(3);
    assert.deepEqual([read("score"),read("count"),read("record")],[0,0,best]);
    tick(12);assert.equal(read("score"),1);
    vm.keyDown("right");tick(50);assert.equal(read("record"),best);
    assert.deepEqual(warnings,[]);
  }
});
test("the number reported at contact survives the responding platform leaving",()=>{
  const {p,vm,tick,sounds,read,warnings}=play(jump({retire:true,early:true}));
  vm.greenFlag(p.sprites[5].id);tick(17);
  assert.deepEqual([vm.sprites.filter(s=>s.clone).length,read("score"),read("jumps"),sounds.length,warnings],[1,1,1,1,[]]);
});

import {house} from "../experiments/world.mjs";
test("a trip round the editable house: two actors, one answer, a fresh visitor and the cheese kept",()=>{
  const {vm,p,tick,read,warnings}=play(house());
  const press=k=>{vm.keyDown(k);tick(2);vm.keyUp(k);tick();};
  vm.greenFlag();tick();press("a");
  const seats=()=>vm.instances().map(q=>q.own.cushions);
  assert.deepEqual([seats(),read("last")],[[1,3],3]);
  press("f");const first=read("visitor");assert.ok(vm.whoIs(first));
  press("s");assert.equal(vm.whoIs(first),undefined);assert.equal(read("loot"),7);
  press("h");press("f");assert.notEqual(read("visitor").actor,first.actor);assert.equal(read("fruit"),1);
  press("h");assert.equal(vm.whoIs(read("visitor")),undefined);vm.greenFlag();tick();press("a");
  assert.deepEqual([seats(),read("last"),read("loot"),warnings],[[1,4],4,7,[]]);
  const back=play({...p,...vm.state()});assert.deepEqual(back.vm.instances().map(q=>q.own.cushions),[1,4]);
});
