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
