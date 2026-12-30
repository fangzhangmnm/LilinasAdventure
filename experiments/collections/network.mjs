// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// An occurrence, a slot in a shared definition and its binding in one instance are distinct.
import {List, Dict, tensor, shapeOf, contract} from "./values.mjs";

const token=()=>Object.freeze({});
function insist(condition,text){if(!condition)throw Error(text)}
export const cases={
  triple:"三项共用一条腿",chain:"三块张量",outer:"两只同名角色 · 外积",
  inner:"两只同名角色 · 内积",trace:"同一条腿用两遍",order:"输出换序",
  keep:"共同指标保留",ring:"闭合三角形",same:"同一节点取两次"
};
export function fixture(name="triple"){
  const [x,y,z,k,h]=Array.from({length:5},token);
  const slots=[token(),token(),token()],owners=[token(),token()];
  const nodes=[],bindings=new Map(),letters=new Map([[x,"α"],[y,"β"],[z,"γ"],[k,"δ"],[h,"ε"]]);
  function put(w,s,axes,shape,flat){
    let table=bindings.get(owners[w]);if(!table)bindings.set(owners[w],table=new Map());
    if(!table.has(slots[s]))table.set(slots[s],tensor(shape,flat));
    const n=Object.freeze({owner:owners[w],slot:slots[s]});
    nodes.push([n,new List(axes)]);
  }
  let out;
  if(name==="chain"){
    put(0,0,[x,k],[2,2],[1,2,3,4]);
    put(0,1,[k,h,y],[2,4,2],Array.from({length:16},(_,i)=>i%5-2));
    put(0,2,[h,z],[4,2],[2,0,1,-1,3,1,1,0]);out=[x,y,z];
  }else if(name==="trace"||name==="order"){
    put(0,0,[x,name==="trace"?x:y],[2,2],[1,3,2,4]);out=name==="trace"?[]:[y,x];
  }else if(name==="ring"){
    put(0,0,[x,y],[2,3],[1,2,3,4,5,6]);
    put(0,1,[y,z],[3,2],[5,3,2,4,1,6]);
    put(1,0,[z,x],[2,2],[2,3,1,4]);out=[];
  }else{
    insist(Object.hasOwn(cases,name),"未知样例");
    put(0,0,[x],[2],[1,2]);
    put(name==="same"?0:1,0,[name==="outer"?y:x],[2],[5,6]);
    if(name==="triple")put(0,1,[x],[2],[3,4]);
    out=name==="outer"?[x,y]:name==="keep"?[x]:[];
  }
  const structure=token(),input=new List(nodes.map(([n])=>n)),axes=new Dict(nodes),output=new List(out);
  const read=n=>{const t=bindings.get(n.owner)?.get(n.slot);insist(t!==undefined,"引用无效");return t};
  let lengths=new Dict();
  for(const n of input){
    const dims=shapeOf(read(n));
    let i=0;
    for(const a of axes.get(n)){
      const d=dims.at(++i);insist(!lengths.has(a)||lengths.get(a)===d,"同一指标长度不符");
      lengths=lengths.set(a,d);
    }
  }
  function write(n,flat){
    const t=read(n);
    bindings.get(n.owner).set(n.slot,tensor(shapeOf(t),flat));
  }
  return Object.freeze({structure,input,axes,output,lengths,read,write,
    label:n=>["●","◆"][owners.indexOf(n.owner)]+["🐱","🐰","🐻"][slots.indexOf(n.slot)],
    axis:a=>letters.get(a)});
}
// The provider receives a sequence of choices. Validate the boundary before applying each one.
export function execute(graph,program){
  insist(graph.structure===program.structure,"这份步骤属于另一张图，请重新选路。");
  const {input,axes,output,read}=graph;
  const parts=[...input].map(n=>({axes:axes.get(n),value:read(n),label:graph.label(n)})),trace=[];
  insist(program.steps instanceof List&&program.steps.length===parts.length-1,"选路例程应交出 n−1 步的列表。");
  for(const step of program.steps){
    const i=step.left-1,j=step.right-1,a=parts[i],b=parts[j];
    insist(i<j&&a&&b,"候选项已经失效。");
    const remaining=new Set(output);
    parts.forEach((t,u)=>{if(u!==i&&u!==j)for(const x of t.axes)remaining.add(x)});
    const needed=new Set([...a.axes,...b.axes].filter(x=>remaining.has(x)));
    const keep=[...step.legs];
    insist(keep.length===needed.size&&keep.every(x=>needed.delete(x)),"选路丢了仍要用的指标，或保留了多余指标。");
    const value=contract([a,b],keep);
    trace.push({a:a.label,b:b.label,keep:keep.map(graph.axis),score:step.score,value});
    parts.splice(j,1);parts.splice(i,1);
    parts.push({axes:keep,value,label:"第 "+trace.length+" 步"});
  }
  return {value:contract(parts,output),trace};
}
export function direct(graph){
  return contract([...graph.input].map(n=>({value:graph.read(n),axes:graph.axes.get(n)})),graph.output);
}
