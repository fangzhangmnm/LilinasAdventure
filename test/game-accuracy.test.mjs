// GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkGame} from '../ai-docs/golden/09-game.mjs';

for(const sample of checkGame()){
  // The report also measures open cases. Never freeze a known miss as the correct result.
  if(sample.probe) continue;
  test('游戏行为 · '+sample.name,()=>assert.deepEqual(sample.got,sample.want,sample.input));
}
