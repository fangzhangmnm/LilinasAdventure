// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// Use the actual Lilina project block tree and flattening pass with a small experimental evaluator.
import {flatten} from "../../src/vm.ts";
import {BagSet, List, Dict, tensor, broadcast, reshape, permute, at, changed, windowOf, shapeOf, elementsOf, contract, lendBlocks} from "./values.mjs";
import {fields,names,pages,signatures,receivers} from "./recipes.mjs";
function requireType(value,C){
  if(!(value instanceof C))throw Error("这里需要 "+({List:"列表",BagSet:"集合",Dict:"字典"}[C.name]??C.name));
  return value;
}
const list=v=>requireType(v,List),dict=v=>requireType(v,Dict);
const arithmetic={"+":(x,y)=>x+y,"-":(x,y)=>x-y,"*":(x,y)=>x*y,"<":(x,y)=>+(x<y),">":(x,y)=>+(x>y),"=":(x,y)=>+(x===y)};
const amount=x=>{
  if(!Number.isSafeInteger(x)||x<0||x>10000)throw Error("重复次数须为 0 到 10000 的整数。");
  return x;
};
const actors=new WeakMap(),ports=new WeakMap();
function equal(x,y){
  if(x===y)return true;
  if(x instanceof List)return y instanceof List&&x.length===y.length&&[...x].every((v,i)=>equal(v,y.at(i+1)));
  if(x?.shape&&y?.shape)return equal(shapeOf(x),shapeOf(y))&&equal(elementsOf(x),elementsOf(y));
  if(Array.isArray(x)&&Array.isArray(y))return JSON.stringify(x)===JSON.stringify(y);
  return false;
}
export function walkBlocks(roots){
  const all=[];
  function visit(n){
    if(!n)return;
    all.push(n);
    for(const input of Object.values(n.inputs??{}))visit(input.block??input.shadow);
    visit(n.next?.block);
  }
  roots.forEach(visit);
  return all;
}
export function countBlocks(roots){
  const nodes=walkBlocks(roots);
  return {instances:nodes.length,types:new Set(nodes.map(n=>n.type)).size};
}
// Copy the transitive closure of direct procedure calls, including the entry page.
function bundle(trees,first){
  const ids=new Set([first]),result=[];
  for(const id of ids){
    const root=trees.find(t=>t.fields.name===id);
    if(!root)throw Error("没有可借出的例程。");
    result.push(root);
    for(const node of walkBlocks([root])){
      const page=node.type.slice(4);
      if(Object.hasOwn(signatures,page))ids.add(page);
    }
  }
  return structuredClone(result);
}
function bind(page,args){
  const sig=signatures[page];
  if(!sig||args.length!==sig.length)throw Error("例程参数数目不符。");
  return Object.fromEntries(sig.map((key,i)=>[key,args[i]]));
}
export function run(trees,graph={},entry="run",options={}){
  const tx=options.tx??{budget:200000,actors:new Map(),visited:new Set(),calls:[],ports:new Set()};
  const state=options.state&&new Map(options.state);
  const prefix=options.tx?"loan/":"";
  const random=options.random??Math.random;
  const globals={input:graph.input,axes:graph.axes,lengths:graph.lengths,output:graph.output};
  const {nodes,tops}=flatten(trees),roots=new Map(),shown=[];
  for(const id of tops){
    const root=nodes.get(id);
    if(root.type!=="lab_root")continue;
    const page=root.fields.name;
    if(roots.has(page))throw Error("同一页出现两顶例程帽。");roots.set(page,root);
  }

  function invoke(page,args,level=0,persistent){
    if(level>24)throw Error("原型限制调用深度 24。");
    const env=persistent??new Map(Object.entries(globals));
    for(const [k,v] of Object.entries(args))env.set(k,v);
    if(!tx.calls.includes(page))tx.calls.push(page);
    const root=roots.get(page);
    if(!root)throw Error("找不到「"+pages[page]+"」的帽子。");
    const read=k=>{if(!env.has(k))throw Error("这里还没有「"+names[k]+"」。");return env.get(k)};
    function evaluate(id){
      if(--tx.budget<0)throw Error("超过原型每次求值预算。");
      const n=nodes.get(id);
      if(!n)throw Error("有一处输入还空着。");
      tx.visited.add(prefix+id);
      const f=n.fields,arg=p=>evaluate(n.inputs[p]),a=()=>arg("a"),b=()=>arg("b");
      const method=n.type.slice(4);
      if(Object.hasOwn(signatures,method)){
        const params=signatures[method].map((_,i)=>arg("v"+i));
        return invoke(method,bind(method,params),level+1);
      }
      switch(n.type){
        case "lab_actor":{
          const ref=Object.freeze({});
          actors.set(ref,{page:f.role,state:new Map()});
          return ref;
        }
        case "lab_ask":{
          const actor=actors.get(a()),message=b();
          if(!actor)throw Error("点名需要角色。");
          if(!tx.actors.has(actor))tx.actors.set(actor,new Map(actor.state));
          return invoke(actor.page,{message},level+1,tx.actors.get(actor));
        }
        case "lab_random":{
          const lo=a(),hi=b();
          if(!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||hi<lo)throw Error("随机范围不对。");
          return lo+Math.floor(random()*(hi-lo+1));
        }
        case "lab_numbers":{
          const xs=f.literal.trim().split(/[ ,，]+/).map(Number);
          if(xs.some(x=>!Number.isFinite(x)))throw Error("数字列格式不对。");
          return new List(xs);
        }
        case "lab_text":return f.literal;
        case "lab_abs":return Math.abs(a());
        case "lab_join":return new List([...list(a()),...list(b())]);
        case "lab_equal":return +equal(a(),b());
        case "lab_contract":{
          const values=list(a()),axes=list(b()),output=arg("c");
          if(values.length!==axes.length)throw Error("数表与轴序的项数不同。");
          return contract([...values].map((value,i)=>({value,axes:[...axes.at(i+1)]})),[...output]);
        }
        case "lab_copyCode":return bundle(trees,f.method);
        case "lab_seal":return lendBlocks(a());
        case "lab_mirror":return new List(walkBlocks(a()));
        case "lab_opIs":{const op=a();return +(op.type==="lab_calc"&&op.fields.math===f.arithmetic)}
        case "lab_alter":{
          const op=a();
          if(op.type!=="lab_calc"||!Object.hasOwn(fields.arithmetic,f.arithmetic))return 0;
          return +Reflect.set(op.fields,"math",f.arithmetic);
        }
        case "lab_port":{
          const token=Object.freeze({});
          ports.set(token,{page:f.receiver,env});tx.ports.add(token);
          return token;
        }
        case "lab_send":{
          const token=a();
          if(!tx.ports.has(token))return 0;
          const port=ports.get(token);
          const values=[b(),arg("c")];
          const args=Object.fromEntries(receivers[port.page].map((name,i)=>[name,values[i]]));
          return invoke(port.page,args,level+1,port.env);
        }
        case "lab_invoke":{
          const code=a(),page=code[0].fields.name,args=bind(page,[...list(b())]);
          const result=run(code,{},page,{args,tx,random,depth:level+1});
          shown.push(...result.shown);
          return result.steps;
        }
        case "lab_read":return read(f.var);
        case "lab_number":return Number(f.num);
        case "lab_calc":{
          if(f.math==="and")return +(!!a()&&!!b());
          if(f.math==="or")return +(!!a()||!!b());
          return arithmetic[f.math](a(),b());
        }
        case "lab_list":return new List();
        case "lab_vector":return new List([a(),b()]);
        case "lab_indices":return new List(Array.from({length:amount(a())},(_,i)=>i+1));
        case "lab_dictionary":return new Dict();
        case "lab_put":return dict(a()).set(b(),arg("c"));
        case "lab_drop":return dict(a()).remove(b());
        case "lab_get":return dict(a()).get(b());
        case "lab_setOf":return new BagSet(a());
        case "lab_combine":{
          if(!Object.hasOwn(fields.op,f.op))throw Error("集合操作未知。");
          return requireType(a(),BagSet)[f.op](b());
        }
        case "lab_has":return +a().has(b());
        case "lab_equalSet":return +requireType(a(),BagSet).equals(b());
        case "lab_size":{
          const x=a();
          if(x instanceof List)return x.length;
          if(x instanceof Dict||x instanceof BagSet)return x.size;
          throw Error("个数需要列表、字典或集合。");
        }
        case "lab_at":return list(a()).at(b());
        case "lab_replace":return list(a()).replace(b(),arg("c"));
        case "lab_remove":return list(a()).remove(b());
        case "lab_append":return list(a()).append(b());
        case "lab_newRef":return Object.freeze({});
        case "lab_proposal":return Object.freeze({left:a(),right:b(),legs:arg("c"),score:arg("d")});
        case "lab_part":return a()[f.part];
        case "lab_array":return tensor(list(a()),list(b()));
        case "lab_reshape":return reshape(a(),list(b()));
        case "lab_permute":return permute(a(),list(b()));
        case "lab_broad":return broadcast(arithmetic[f.arithmetic],a(),b());
        case "lab_access":return at(a(),list(b()));
        case "lab_edit":return changed(a(),list(b()),arg("c"));
        case "lab_window":return windowOf(a(),list(b()),list(arg("c")));
        case "lab_shape":return shapeOf(a());
        case "lab_elements":return elementsOf(a());
        default:throw Error("未知值积木 "+n.type);
      }
    }
    function execute(id){
      for(;id;){
        if(--tx.budget<0)throw Error("超过每次运算预算。");
        tx.visited.add(prefix+id);
        const n=nodes.get(id),a=()=>evaluate(n.inputs.a),body=()=>execute(n.inputs.body);
        switch(n.type){
          case "lab_set":env.set(n.fields.var,a());break;
          case "lab_show":shown.push(a());break;
          case "lab_ret":return {value:a()};
          case "lab_when":{if(a()){const r=body();if(r)return r}break}
          case "lab_repeat":{
            const count=amount(a());
            for(let i=0;i<count;i++){const r=body();if(r)return r}
            break;
          }
          case "lab_each":{
            const k=n.fields.var,existed=env.has(k),old=env.get(k),items=a();
            try{for(const x of items instanceof Dict?items.entries():items){env.set(k,x);const r=body();if(r)return r}}
            finally{if(existed)env.set(k,old);else env.delete(k)}
            break;
          }
          default:throw Error("未知命令积木 "+n.type);
        }
        id=n.next;
      }
    }
    const result=execute(root.next);if(!result)throw Error("「"+pages[page]+"」没有交出结果。");
    return result.value;
  }
  const steps=invoke(entry,options.args??{},options.depth??0,state);
  if(!options.tx){
    for(const [actor,value] of tx.actors)actor.state=value;
    if(state)for(const [k,v] of state)options.state.set(k,v);
  }
  return {structure:graph.structure,steps,shown,visited:tx.visited,calls:tx.calls};
}
