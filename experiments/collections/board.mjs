// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
import * as Blockly from "blockly/core";
import * as zh from "blockly/msg/zh-hans";
import {operations,fields,pages} from "./recipes.mjs";
import {project} from "./adventure.mjs";
import {walkBlocks} from "./runner.mjs";
const categories={
  flow:["流程","#276992"],data:["值","#276c65"],call:["例程","#7b4589"],loan:["角色与借用","#95435c"],
  list:["列表","#955124"],dict:["字典","#37669a"],sets:["集合","#417438"],array:["张量","#5b51a0"]};
function select(values,name){
  return {type:"field_dropdown",name,options:Object.entries(values).map(([id,label])=>[label,id])};
}
function definition([key,[message0,args,kind]]){
  const args0=args.split(" ").filter(Boolean).map(name=>{
    if(fields[name])return select(fields[name],name);
    if(name==="num")return {name,type:"field_number",value:1};
    if(name==="literal")return {name,type:"field_input",text:key==="text"?"你好":"1 2 3"};
    return {name,type:name==="body"?"input_statement":"input_value"};
  });
  const connectors=kind==="flow"?{previousStatement:null,...(key==="ret"?{}:{nextStatement:null})}:{output:null};
  return {type:"lab_"+key,message0,args0,inputsInline:true,colour:categories[kind][1],...connectors};
}
const plain=value=>JSON.parse(JSON.stringify(value));
export function board(container){
  Blockly.setLocale(zh);
  Blockly.common.defineBlocksWithJsonArray([
    {type:"lab_root",message0:"◆ %1",args0:[select(pages,"name")],nextStatement:null,colour:"#164a4c"},
    ...Object.entries(operations).map(definition)]);
  const contents=Object.entries(categories).map(([key,[name,colour]])=>({kind:"category",name,colour,
    contents:Object.keys(operations).filter(k=>operations[k][2]===key).map(k=>({kind:"block",type:"lab_"+k}))}));
  const ws=Blockly.inject(container,{
    toolbox:{kind:"categoryToolbox",contents},sounds:false,media:"data:,",trashcan:false,renderer:"geras",
    grid:{spacing:24,length:1.5,colour:"#cfdfd9",snap:false},
    zoom:{controls:false,wheel:true,startScale:.72,minScale:.16,maxScale:1.6,scaleSpeed:1.16},
    move:{scrollbars:true,drag:true,wheel:false}});
  new ResizeObserver(()=>Blockly.svgResize(ws)).observe(container);
  let trees=project(),free={},current,hat;
  function record(){
    if(!current)return;
    if(!hat||!ws.getBlockById(hat.id))throw Error("缺少例程帽。请撤销或还原这页。");
    const save=b=>plain(Blockly.serialization.blocks.save(b,{addCoordinates:true}));
    trees[current]=save(hat);
    free[current]=ws.getTopBlocks(false).filter(b=>b!==hat).map(save);
  }
  function load(page){
    if(!Object.hasOwn(pages,page))throw Error("未知积木页。");
    Blockly.Events.disable();
    try{
      ws.clear();
      const append=x=>Blockly.serialization.blocks.append(structuredClone(x),ws);
      hat=append(trees[page]);hat.setDeletable(false);hat.setMovable(false);
      hat.getField("name").setEnabled(false);
      for(const x of free[page]??[])append(x);
      current=page;
    }finally{Blockly.Events.enable()}
    ws.clearUndo();ws.setScale(.83);ws.scroll(0,0);
  }
  function open(data){
    const fresh=project();
    if(!data||data.format!=="lilina-lab-1")throw Error("只接受本实验保存的 JSON。");
    const pack={};
    for(const page of Object.keys(fresh)){
      const root=data.pages?.[page];
      if(root?.type!=="lab_root"||root.fields?.name!==page)throw Error("缺少积木页或页名不符。");
      pack[page]=root;
      for(const node of walkBlocks([root,...(data.free?.[page]??[])])){
        if(node!==root&&!Object.hasOwn(operations,node.type.slice(4)))throw Error("不认识这块积木。");
        if(!node.type.startsWith("lab_")||node.extraState||node.icons)throw Error("格式不适用于本实验。");
      }
    }
    record();
    const old={trees,free,current};
    try{trees=pack;free=data.free??{};load("init")}
    catch(e){trees=old.trees;free=old.free;load(old.current);throw e}
  }
  return {ws,record,open,
    export(){record();return {format:"lilina-lab-1",pages:trees,free}},
    change(page){if(page!==current){record();load(page)}},
    restore(){trees[current]=project()[current];free[current]=[];load(current)},
    get trees(){return trees},get current(){return current}};
}
export function inspect(element,root){
  const view=Blockly.inject(element,{readOnly:true,renderer:"geras",sounds:false,media:"data:,",
    move:{scrollbars:true,drag:true},zoom:{wheel:true,startScale:1,minScale:.25,maxScale:1.5}});
  Blockly.serialization.blocks.append(structuredClone(root),view);
  view.zoomToFit();
  if(view.scale>1.04)view.setScale(1.04);
  view.scrollCenter();
  return view;
}
