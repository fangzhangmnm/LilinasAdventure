// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
import * as Blockly from "blockly/core";
import {pointAtAnswer} from "./sample.mjs";
import {rows,norm} from "../../src/tensor/index.ts";
import * as zh from "blockly/msg/zh-hans";
import {chain,copies,dust,frame,ink,pass,spawn,spikes,theatre} from "./score.mjs";

const $=id=>document.getElementById(id);
const actor={ink:"画笔",spike:"地刺",dust:"尘粒"};
const list={advance:"弹幕",formation:"队形"};
const explain={
  S:"每张表轮到时才取出当时的成员。列表没有问过它们是什么角色。点「地刺」，看同一只怎样把两个动作交给两张表。",
  ink:"每一支新画笔都沿出生帽子上的同一根线登记。碰到玩家只记一次命中，画到 x ≥ 10 才退场。试试中途换步长，已经出生的画笔也会用新的积木。",
  spike:"这只地刺递出两块动作。命中后「刺一下」从弹幕表移除，「升高」仍在队形表里。交换顺序重来，先升高就避开了玩家。",
  dust:"尘粒只交出「散开」。它用大小决定何时退场，无需继承画笔或地刺，也不用改动导演的积木。",
};
const defs={
  trial_action:["定义动作 %1 %2 是否移除 %3","NAME BODY OUT","hat","#724e95"],
  trial_add:["把我的 %1 加入 %2","SLOT LIST","step","#975036"],
  trial_each:["逐个取出 %1 中的项 %2","LIST DO","step","#975036"],
  trial_ask:["调用这一项　得到回答 %1","DO","step","#724e95"],
  trial_remove:["移除这一项","","step","#975036"],
  argument_reporter_boolean:["本次回答","","value","#724e95"],
  control_startasclone:["当我作为克隆体出生","","start"],
  control_if:["如果 %1 %2","COND DO","step"],
  control_cloneabsolute:["生成 %1 到 %2 %3","TARGET X Y","step"],
  looks_changesize:["大小增加 %1","DELTA","step","#704e98"],
  looks_size:["大小","","value","#704e98"],
  sensing_touching:["碰到 %1","TARGET","value","#267e75"],
  data_get:["命中次数","","value","#267e75"],
  data_changecell:["让 %1 增加 %2","CELL VALUE","step","#267e75"],
  la_number:["%1","NUM","value","#267e75"],
  op_equals:["%1 = %2","A B","value","#267e75"],
  op_ge:["%1 ≥ %2","A B","value","#267e75"],
  op_le:["%1 ≤ %2","A B","value","#267e75"],
  motion_changex:["x 增加 %1","DX","step"],
  motion_changey:["y 增加 %1","DY","step"],
  motion_x:["x","","value"],
};
Blockly.setLocale(zh);
Blockly.common.defineBlocksWithJsonArray(Object.entries(defs).map(([type,[message0,params,kind,colour="#346986"]])=>{
  const args0=params.split(" ").filter(Boolean).map(name=>{
    if (["NUM","NAME","SLOT","LIST","TARGET"].includes(name))return {type:"field_label_serializable",name,text:" "};
    return {type:["DO","BODY"].includes(name)?"input_statement":"input_value",name};
  });
  const shape=kind==="value"?{output:null}:kind==="hat"?{}:kind==="start"?{nextStatement:null}:{previousStatement:null,nextStatement:null};
  const spec={type,message0,args0,inputsInline:true,colour,...shape};
  const mouth=args0.findIndex(a=>a.type==="input_statement");
  if(mouth===-1)return spec;
  // A statement mouth gets its own row even when the reporter inputs are inline.
  const [head,tail]=message0.split("%"+(mouth+1));
  const rows={message0:head.trim(),args0:args0.slice(0,mouth),message1:"%1",args1:[args0[mouth]]};
  if(tail.trim())Object.assign(rows,{message2:tail.trim().replace("%3","%1"),args2:args0.slice(mouth+1)});
  return {...spec,...rows};
}));
const ws=Blockly.inject($("space"),{readOnly:true,media:"data:,",renderer:"geras",sounds:false,
  move:{scrollbars:false,drag:false,wheel:false},zoom:{startScale:.86,minScale:.32,maxScale:1},
  grid:{spacing:20,length:1.5,colour:"#dbe7e6",snap:false}});
let page="S", reversed=false,dx=2, scripts,vm,members,step,records=[],labels;
const entries=()=>Object.keys(actor).flatMap(k=>copies(vm,k));
function project(node) {
  const fields={};
  for(const [k,v] of Object.entries(node.fields)) {
    if (k==="SLOT") fields[k]=labels[v];
    if (k==="LIST") fields[k]=list[v];
    if (k==="NUM"||k==="NAME") fields[k]=String(v);
    if (k==="TARGET") fields[k]=actor[v]??"玩家";
  }
  const inputs=Object.fromEntries(Object.entries(node.inputs).map(([k,v])=>[k,{block:project(v.block)}]));
  return {id:node.id,type:node.type,fields,inputs,...(node.next?{next:{block:project(node.next.block)}}:{})};
}
function show() {
  document.querySelectorAll("[data-page]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.page===page)));
  $("info").textContent=explain[page];
  Blockly.Events.disable();
  try {
    ws.clear();
    let y=0,w=0;
    for (const tree of scripts[page]) {
      const b=Blockly.serialization.blocks.append(project(tree),ws);
      b.moveBy(17,y+15);
      const box=b.getHeightWidth();
      w=Math.max(w,box.width);y+=box.height+18;
    }
    const el=$("space");
    ws.setScale(Math.min(.95,(el.clientWidth-42)/w,(el.clientHeight-20)/y));
    $("count").textContent=ws.getAllBlocks(false).length+" 块";
  } finally { Blockly.Events.enable(); }
}
new ResizeObserver(()=>{Blockly.svgResize(ws);if(scripts)show()}).observe($("space"));
function label(s){return actor[s.id]+(copies(vm,s.id).indexOf(s)+1)}
function render(){
  $("time").textContent=step?"第 "+step+" 拍":"出生完毕";
  $("order").textContent=reversed?"先队形 → 再弹幕":"先弹幕 → 再队形";
  $("members").innerHTML=Object.entries(list).map(([id,name])=>'<div class="list"><b>'+name+" · "+vm.length(id)+'</b>'+
    ([...members[id]].map(e=>'<span class="pill">'+label(e.receiver)+" / "+labels[e.slot]+'</span>').join("")||"已空")+"</div>").join("");
  $("actors").innerHTML=entries().map(s=>'<tr><td><span class="dot '+s.id+'"></span>'+label(s)+'</td><td>'+s.x+'</td><td>'+s.y+'</td><td>'+s.size+'%</td><td>'+(s.own.get(s.id+"-hits")??"—")+'</td></tr>').join("");
  $("log").innerHTML=records.map(line=>"<li>"+line+"</li>").join("")||"<li>两张表都空了，重来或再生成一支画笔。</li>";
  $("fast").textContent="把画笔的步长换成 "+(dx===2?5:2);
  $("spawn").disabled=copies(vm,"ink").length>=6;
}
function restart(){
  dx=2;step=0;records=[];
  const order=[pass("advance"),pass("formation")];
  scripts={ink:ink(),spike:spikes(6),dust:dust(),S:[chain(...(reversed?order.reverse():order))]};
  labels=Object.fromEntries(Object.values(scripts).flat().filter(n=>n.type==="trial_action").map(n=>[n.id,n.fields.NAME]));
  vm=theatre({ink:scripts.ink,spike:scripts.spike,dust:scripts.dust});
  members={advance:new Set(),formation:new Set()};
  vm.observe=(event,id,entry,answer)=>{
    const subject=label(entry.receiver)+" · "+labels[entry.slot];
    if(event==="add"){members[id].add(entry);records.push(subject+" 加入"+list[id]+"表");}
    if(event==="answer"){
      const point=pointAtAnswer(entry.receiver);
      records.push(list[id]+"表调用 "+subject+"，回答"+(answer?"<b>是</b>":"否")+
        ' <span class="coord">['+rows(point).join(", ")+']　距原点 '+Number(norm(point).toFixed(2))+'</span>');
    }
    if(event==="remove"){members[id].delete(entry);records.push(subject+" 从"+list[id]+"表移除");}
  };
  frame(vm,spawn("ink",-2),spawn("spike",-1),spawn("dust",12));
  $("why").textContent="按「生成画笔再遍历」，看新画笔什么时候加入。";
  show();render();
}
function play(extra){
  records=[];step++;
  frame(vm,...(extra?[spawn("ink",-2)]:[]),scripts.S[0]);
  $("why").textContent=extra?"导演先生成，接着遍历。出生帽子排在这段程序之后，新画笔这一拍还停在 −2。":"同一拍内，先行那张表造成的变化，后一张表立刻看得见。";
  render();
}
$("step").onclick=()=>play(false);
$("spawn").onclick=()=>play(true);
$("reset").onclick=restart;
$("swap").onclick=()=>{reversed=!reversed;restart()};
$("fast").onclick=()=>{
  dx=dx===2?5:2;
  scripts.ink=ink(dx);
  vm.setScripts("ink",scripts.ink);
  $("why").textContent="已换实现，积木的身份没换。下一拍，表里的旧画笔也会走 "+dx+" 格。";
  page="ink";show();render();
};
document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>{page=b.dataset.page;show()});
restart();
