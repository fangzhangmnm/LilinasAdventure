// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkCoverage,groups} from '../ai-docs/golden/08b-methods.mjs';
import {implementationIds} from '../ai-docs/golden/08b-sources.mjs';

test('scientific entry points and numerical variants are accounted for',()=>{
  checkCoverage();
  for(const {items} of groups) for(const row of items){
    assert.ok(row.origin && row.method && row.label,row.names.join(' '));
  }
});

test('numerical source changes are reflected in the algorithm register',()=>{
  const svg=readFileSync(new URL('../ai-docs/golden/08b-近似算法登记表.svg',import.meta.url),'utf8');
  const recorded=JSON.parse(svg.match(/<metadata id="implementations">([^<]+)<\/metadata>/)[1]);
  assert.deepEqual(implementationIds(),recorded,'近似算法实现有改动。核对 ai-docs/golden/08b-methods.mjs 的算法、出处和对拍记录，再重新出图。');
});

test('科学登记跟踪模型时间和频谱，跳过游戏动作和画线舍入',()=>{
  const root=new URL('../ai-docs/golden/08b-sources.mjs',import.meta.url);
  const original=implementationIds();
  for(const name of ['geometry','game-host','pictures','looks','audio','record','gif']){
    assert.ok(!Object.hasOwn(original,name),name);
  }
  function change(edits){
    return implementationIds(path=>{
      const source=readFileSync(new URL(path,root),'utf8');
      const target=edits[path];
      if(!target)return source;
      assert.match(source,target);
      return source.replace(target,'$& void 0;');
    });
  }
  const presentation=change({'../../src/vm.ts':/private remove\(.*\{\s*$/m,'../../src/scope.ts':/function outline\(.*\{\s*$/m});
  assert.deepEqual(presentation,original);
  const models=change({'../../src/vm.ts':/private remembered\(.*\{\s*$/m,'../../src/scope.ts':/function spectrumOf\(.*\{\s*$/m});
  assert.notEqual(models.vm,original.vm);
  assert.notEqual(models.scope,original.scope);
});
