// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// 2026-12-31 · GPT-6（小版本、变体未知）· Codex。混合用途文件只取登记的实现片段。
import ts from 'typescript';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

export const mixed={
  'scope-blocks':['numberOn','brief','rateOf','settingOf','point','aim','sayReadings',
    'paint.stretch','paint.values','paint.from','paint.to','paint.all','paint.zero','paint.seconds','cursor-sample'],
  vm:['randomBetween','remembered','op_randomint','op_randomreal'],
  information:['GameRandom'],
  'neurons.js':['curves','sigmoid','ramp','saturation','fmt'],
  'matrices.js':['exp2','probeValues','expandWord','print'],
};
// Scope readouts affect measurements. Marks, colour and drawing geometry do not.
const selected={...mixed,scope:['KEPT','LEAD','MOST_SECONDS','LEAST_SECONDS','Steps','Trace','readingsOf','spectrumOf']};

// Select declarations and switch cases by name. Fail on a rename instead of hashing an empty string.
function sections(name,tree,names){
  const parts=new Map();
  function visit(node,method){
    if(ts.isMethodDeclaration(node))method=node.name.getText(tree);
    let id;
    if(ts.isFunctionDeclaration(node)||ts.isClassDeclaration(node)||ts.isVariableDeclaration(node)||ts.isMethodDeclaration(node)) id=node.name?.getText(tree);
    if(method==='paint' && ts.isVariableDeclaration(node))id='paint.'+id;
    if(ts.isCaseClause(node)&&ts.isStringLiteral(node.expression))id=node.expression.text;
    if(method==='paint' && ts.isIfStatement(node) && node.expression.getText(tree).startsWith('this.cursor !== null'))id='cursor-sample';
    if(names.includes(id)){
      if(!parts.has(id))parts.set(id,[]);
      parts.get(id).push(node);
    }
    ts.forEachChild(node,child=>visit(child,method));
  }
  visit(tree);
  for(const id of names)if(!parts.has(id))throw Error('登记的计算入口已变更 '+name+' '+id);
  return names.flatMap(id=>parts.get(id));
}

export function implementationIds(read=path=>readFileSync(new URL(path,import.meta.url),'utf8')){
  const files=['exact-math/exact','numeric','calculus','polynomials','statistics','calc','graphics','definitions','quantities','learning','timed',
    'number-text','tensor/complex','tensor/linalg','tensor/matfun','tensor/doubled','tensor/spectrum','tensor/contract','tensor/elementwise',...Object.keys(selected)];
  return Object.fromEntries(files.map(name=>{
    const path=name.endsWith('.js')?name:'../../src/'+name+'.ts';
    const src=read(path).replaceAll('\r\n','\n');
    const tree=ts.createSourceFile(path,src,ts.ScriptTarget.Latest,false);
    const hash=createHash('sha256');
    // The parser rescans template spans and regular expressions in their lexical context.
    function tokens(node){
      if(ts.isJSDoc(node))return;
      if(ts.isToken(node)) hash.update(node.getText(tree)).update('\0');
      else for(const child of node.getChildren(tree)) tokens(child);
    }
    for(const node of selected[name]?sections(path,tree,selected[name]):[tree])tokens(node);
    return [name,hash.digest('hex')];
  }));
}
