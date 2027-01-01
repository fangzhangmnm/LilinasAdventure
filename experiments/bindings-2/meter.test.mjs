// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
import assert from "node:assert/strict";
import { test } from "node:test";
import { writeProject } from "../../src/project.ts";
import { bench, example } from "./meter.mjs";

test("both editor scopes really require their own import even though the VM has captureCell", () => {
  for (const index of [0, 1]) {
    const p = example(), { scripts } = p.sprites[index];
    scripts.blocks = scripts.blocks.filter(b => b.type !== "data_importboard");
    assert.throws(() => bench(writeProject(p)), /没有导入|without importing/);
  }
});

test("a name can change, a receiver can move and equal readings can belong to different games", () => {
  const lab = bench(), start = lab.pulse();
  assert.deepEqual(start.values, [10, 10, 10, 14]);
  assert.equal(start.home.cell, start.direct.cell);
  assert.notEqual(start.away.cell, start.direct.cell);
  assert.notEqual(start.pocket.cell, start.direct.cell);
  lab.rename();
  const renamed = lab.pulse();
  assert.equal(renamed.direct.name, "金库");
  assert.equal(renamed.home.cell, start.direct.cell);
  assert.deepEqual(renamed.values, start.values);
  lab.add("甲", 3);
  lab.move("乙");
  const moved = lab.pulse();
  assert.deepEqual(moved.values, [10, 13, 99, 17]);
  assert.equal(moved.local.cell, start.away.cell);
  lab.add("乙", -86);
  assert.deepEqual(lab.pulse().values, [10, 13, 13, 17]);
  lab.add("甲", 1);
  assert.deepEqual(lab.pulse().values, [10, 14, 13, 18]);
  lab.move("甲");
  assert.deepEqual(lab.pulse().values, [10, 14, 14, 18]);
});

test("putting back just the program preserves both cells, removing the sender loses only the right input", () => {
  const lab = bench(), start = lab.pulse();
  lab.showSenderProgram(false);
  lab.addPocket();
  const detached = lab.pulse();
  assert.equal(detached.sender, null);
  assert.deepEqual(detached.values, [10, 10, 10, 15]);
  lab.showSenderProgram(true);
  const restored = lab.pulse();
  assert.equal(restored.sender, 15);
  assert.equal(restored.pocket.cell, start.pocket.cell);
  assert.equal(restored.home.cell, start.home.cell);
  lab.add("甲", 3);
  lab.move("乙");
  lab.remove();
  const removed = lab.pulse();
  assert.equal(removed.sender, null);
  assert.deepEqual(removed.lost, ["pocket"]);
  assert.equal(removed.pocket.value, undefined);
  assert.deepEqual(removed.values, [10, 13, 99, NaN]);
  lab.add("甲", 8);
  const later = lab.pulse();
  assert.deepEqual(later.values, [10, 21, 99, NaN]);
  assert.equal(later.direct.cell, later.home.cell);
  assert.equal(lab.trace.count, 5);
  assert.deepEqual(lab.trace.values("4", { from: 0, to: 5 }), [14, 15, 15, NaN, NaN]);
});

test("with a live sender it is possible to lose only the left input, and zero is still data", () => {
  const lab = bench();
  lab.add("甲", -10);
  assert.deepEqual(lab.pulse().values, [10, 0, 0, 4]);
  lab.drop();
  const gone = lab.pulse();
  assert.deepEqual(gone.lost, ["coins"]);
  assert.equal(gone.pocket.value, 4);
  assert.equal(gone.home.warning, "nobody");
  assert.deepEqual(gone.values, [10, NaN, 0, NaN]);
  lab.restore();
  const back = lab.pulse();
  assert.equal(back.sender, 4);
  assert.equal(back.home.warning, undefined);
  assert.deepEqual(back.lost, ["coins"]);
  assert.deepEqual(back.values, [10, NaN, 0, NaN]);
});

test("same name, same ID and even the very same declaration object do not revive the old reader", () => {
  const lab = bench();
  lab.rename();
  lab.add("甲", 11);
  lab.remove();
  const initial = lab.pulse();
  const cells = new Set([initial.home.cell]);
  for (const [act, id, value, socket] of [
    [lab.drop, undefined, undefined, 0], [lab.rebuild, "new-coins", 55, 0],
    [lab.reuseId, "coins", 42, 42], [lab.restore, "coins", 21, 21],
  ]) {
    act();
    const r = lab.pulse();
    assert.deepEqual(r.lost, ["coins", "pocket"]);
    assert.deepEqual(r.values, [10, NaN, socket, NaN]);
    assert.equal(r.home.warning, id === "coins" ? undefined : "nobody");
    assert.equal(r.source?.id, id);
    assert.equal(r.source?.value, value);
    assert.equal(r.direct.cell, initial.home.cell);
    assert.equal(r.direct.value, undefined);
    if (!id) continue;
    assert.equal(r.source.name, initial.direct.name);
    assert.equal(r.home.cell, id === "coins" ? r.source.cell : undefined);
    assert.ok(!cells.has(r.source.cell));
    cells.add(r.source.cell);
  }
  lab.add("甲", 1);
  assert.deepEqual(lab.pulse().values, [10, NaN, 22, NaN]);
});
