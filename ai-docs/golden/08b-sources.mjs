// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
import ts from 'typescript';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

// Fingerprint source tokens only. A formatting or comment edit should not trigger numerical review.
export function implementationIds(){
  const files=['exact-math/exact','numeric','calc','definitions','quantities','learning','timed',
    'number-text','tensor/complex','tensor/linalg','tensor/contract','tensor/elementwise'];
  return Object.fromEntries(files.map(name=>{
    const src=readFileSync(new URL('../../src/'+name+'.ts',import.meta.url),'utf8').replaceAll('\r\n','\n');
    const scan=ts.createScanner(ts.ScriptTarget.Latest,true,ts.LanguageVariant.Standard,src);
    const hash=createHash('sha256');
    while(scan.scan()!==ts.SyntaxKind.EndOfFileToken) hash.update(scan.getTokenText()).update('\0');
    return [name,hash.digest('hex')];
  }));
}
