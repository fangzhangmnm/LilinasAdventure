// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// 2026-12-31 · GPT-6（小版本、变体未知）· Codex。混合用途文件只取登记的实现片段。
import ts from 'typescript';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

export const mixed={
  'scope-blocks':['brief','settingOf','Screen'],
  'game-host':['frame'],
  vm:['randomBetween','remembered','bounce','LONGEST_RAY','motion_glide','op_randomint','op_randomreal'],
  information:['GameRandom'],
  pictures:['load','fromFile','SMALL','LONG_SIDE'],
  'neurons.js':['curves','sigmoid','ramp','saturation','fmt','draw'],
  'matrices.js':['exp2','probeValues','matrixLab'],
  audio:['decode','play','FADE','RATE'],
  record:['filmSize','gifSize'],
  gif:['toGif','SAMPLES'],
};

// Select declarations and switch cases by name. Fail on a rename instead of hashing an empty string.
function sections(name,tree,names){
  const parts=new Map();
  function visit(node){
    let id;
    if(ts.isFunctionDeclaration(node)||ts.isClassDeclaration(node)||ts.isVariableDeclaration(node)||ts.isMethodDeclaration(node)) id=node.name?.getText(tree);
    if(ts.isCaseClause(node)&&ts.isStringLiteral(node.expression))id=node.expression.text;
    if(names.includes(id)){
      if(!parts.has(id))parts.set(id,[]);
      parts.get(id).push(node);
    }
    ts.forEachChild(node,visit);
  }
  visit(tree);
  for(const id of names)if(!parts.has(id))throw Error('登记的计算入口已变更 '+name+' '+id);
  return names.flatMap(id=>parts.get(id));
}

export function implementationIds(){
  const files=['exact-math/exact','numeric','calc','definitions','quantities','learning','timed',
    'number-text','tensor/complex','tensor/linalg','tensor/contract','tensor/elementwise','scope','geometry','looks',...Object.keys(mixed)];
  return Object.fromEntries(files.map(name=>{
    const path=name.endsWith('.js')?name:'../../src/'+name+'.ts';
    const src=readFileSync(new URL(path,import.meta.url),'utf8').replaceAll('\r\n','\n');
    const tree=ts.createSourceFile(path,src,ts.ScriptTarget.Latest,false);
    const hash=createHash('sha256');
    // The parser rescans template spans and regular expressions in their lexical context.
    function tokens(node){
      if(ts.isJSDoc(node))return;
      if(ts.isToken(node)) hash.update(node.getText(tree)).update('\0');
      else for(const child of node.getChildren(tree)) tokens(child);
    }
    for(const node of mixed[name]?sections(path,tree,mixed[name]):[tree])tokens(node);
    return [name,hash.digest('hex')];
  }));
}
