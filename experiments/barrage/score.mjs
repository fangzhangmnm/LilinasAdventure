// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
// Build ordinary block trees just as in test/vm.test.mjs. No per-frame host callbacks.
import { makeMask } from "../../src/geometry.ts";
import { oneScene } from "../../test/one-scene.mjs";
import { ActionVm } from "./vm.mjs";

let serial = 0;
export function block(type,inputs={},fields={},id="node-"+(++serial)) {
  const sockets = Object.entries(inputs).filter(([,v])=>v!==undefined).map(([k,v])=>
    [k,{block:typeof v==="number" ? block("la_number",{},{NUM:v}) : v}]);
  return {type,id,inputs:Object.fromEntries(sockets),fields};
}
export function chain(...items) {
  items=items.filter(Boolean);
  for(let i=1;i<items.length;i++) items[i-1].next={block:items[i]};
  return items[0];
}
export const action = (id,name,BODY,OUT) => block("trial_action",{BODY,OUT},{NAME:name},id);
export const add = (LIST,SLOT) => block("trial_add",{},{LIST,SLOT});
export const born = (...items) => chain(block("control_startasclone"),...items);
export const spawn = (TARGET,X=0,Y=0) => block("control_cloneabsolute",{X,Y},{TARGET});
export const touch = () => block("sensing_touching",{},{TARGET:"player"});
export const always = yes => block("op_equals",{A:1,B:yes?1:0});
export const move = DX => block("motion_changex",{DX});
export const cell = id => block("data_get",{},{VAR:{id}});
export const change = (id,VALUE) => block("data_changecell",{CELL:cell(id),VALUE});
export const hitCount = id => block("control_if",{COND:touch(),DO:change(id,1)});

// This is the whole update policy. The experimental VM never decides to retire anything.
export function pass(LIST,observe) {
  const each=block("trial_each",{},{LIST});
  const ask=block("trial_ask",{},{EACH:each.id});
  const answer=()=>({...block("argument_reporter_boolean"),extraState:{param:ask.id}});
  const remove=block("trial_remove",{},{EACH:each.id});
  const retire=block("control_if",{COND:answer(),DO:remove});
  ask.inputs.DO={block:chain(retire,observe?.(answer))};
  each.inputs.DO={block:ask};
  return each;
}

// A link chosen at birth is shared by every future spawn site. Display names are cosmetic.
export const ink = (dx=2,name="画一笔") => [
  born(add("advance","a1")),
  action("a1",name,chain(move(dx),hitCount("ink-hits")),
    block("op_ge",{A:block("motion_x"),B:10})),
];
export const spikes = (height=1) => [
  born(add("advance","a2"),add("formation","a3")),
  action("a2","刺一下",chain(move(1),hitCount("spike-hits")),touch()),
  action("a3","升高",block("motion_changey",{DY:height}),always(false)),
];
export const dust = () => [
  born(add("advance","a4")),
  action("a4","散开",block("looks_changesize",{DELTA:-20}),
    block("op_le",{A:block("looks_size"),B:40})),
];

const sprite = (id,blocks) => ({id,name:id,x:0,y:0,direction:90,rotationStyle:"left-right",
  costumeId:"dot",costumeIds:["dot"],soundIds:[],volume:100,size:100,visible:true,
  scripts:{languageVersion:0,blocks}});
export function theatre(guests={}) {
  const pieces={ink:ink(),spike:spikes(),player:[],...guests};
  const variables=[["ink-hits","ink"],["spike-hits","spike"],["retired","S"]]
    .map(([id,spriteId])=>({id,spriteId,name:"n",value:0,shown:false}));
  const cast=Object.entries(pieces).map(([id,blocks])=>sprite(id,blocks));
  const mask=makeMask(4,4,new Uint8Array(16).fill(1),1);
  const vm=new ActionVm({...oneScene(...cast),framesPerSecond:30,variables,messages:[],sounds:[]},
    new Map([["dot",mask]]));
  vm.newList("advance");vm.newList("formation");
  return vm;
}
export function frame(vm,...blocks) {
  vm.runLoose("S",chain(...blocks));
  vm.tick();
}
export const copies=(vm,id)=>vm.sprites.filter(s=>s.id===id&&s.clone).sort((a,b)=>a.born-b.born);
