// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
import assert from "node:assert/strict";
import { test } from "node:test";
import { ld40 } from "../experiments/ld40/work.mjs";
import { makeMask } from "../src/geometry.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { Vm } from "../src/vm.ts";

// Unit tests give the collision engine solid rectangles. The editor loads the real art.
function play(project) {
  const p = parseProject(writeProject(project));
  const vm = new Vm(p, new Map(p.costumes.map((c) => {
    const width = c.id === "rail" ? 408 : 24;
    return [c.id, makeMask(width, 24, new Uint8Array(width * 24).fill(1), 1)];
  })));
  const warnings = [];
  vm.onDiagnostic = (d) => warnings.push(d);
  vm.clock = () => 0;
  const girl = vm.sprite(p.sprites[0].id);
  const list = (id) => girl.own.get(id).items.map((a) => vm.whoIs(a));
  const advance = () => { for (let frame = 0; frame < 48; frame++) vm.tick(); };
  return { vm, girl, list, advance, warnings };
}

for (const dust of [false, true]) test(`LD40: reopen, run and restart with ${dust ? "a fourth actor" : "two spikes and a brush"}`, () => {
  const { vm, girl, list, advance, warnings } = play(ld40(dust));
  let previous;
  for (let run = 0; run < 2; run++) {
    vm.greenFlag(); vm.tick();
    const [seven, eight, pen, extra] = list("active");
    const marks = () => vm.sprites.filter((s) => s.clone && s.costumeId === "ink").length;
    assert.notEqual(seven, previous);
    previous = seven;
    assert.equal(list("active").length, dust ? 4 : 3);
    assert.equal(list("line").length, 2);
    assert.equal(list("line")[0], seven);
    assert.equal(list("line")[1], eight);
    assert.equal(seven.own.get("ready"), 1);
    vm.tick(); // the two hats copied their arguments before this report
    assert.equal(girl.bubble, "出生编号 7、8\n已上场 1 次");
    assert.equal(girl.own.get("gone"), 0);
    assert.equal(marks(), 0);
    const state = () => [seven.y, eight.y, pen.y, pen.own.get("hits"), marks(), girl.own.get("gone")];
    advance();
    assert.deepEqual(state(), [40, 40, 40, 0, 1, 0]);
    assert.equal(seven.own.get("ready"), 1);
    assert.equal(list("active").length, dust ? 4 : 3);
    advance();
    assert.deepEqual(state(), [-40, -40, -40, 1, 2, 2]);
    const remaining = () => list("active").map((s) => s.actor);
    const keep = dust ? [pen.actor, extra.actor] : [pen.actor];
    assert.deepEqual(remaining(), keep);
    advance();
    assert.deepEqual(state(), [24, -40, -40, 1, 2, 2]);
    advance();
    assert.deepEqual(state(), [24, 24, -120, 1, 3, 2]);
    assert.deepEqual(remaining(), keep);
    assert.deepEqual(list("line").map((s) => s.actor), [seven.actor, eight.actor]);
    if (dust) assert.equal(extra.y, 12);
    assert.deepEqual(warnings, []);
  }
});

test("LD40: moving the target away prevents all three hits", () => {
  const p = ld40();
  p.sprites.find((s) => s.costumeId === "rail").y = -160;
  const { vm, girl, list, advance, warnings } = play(p);
  vm.greenFlag(); vm.tick(); vm.tick(); advance(); advance();
  assert.deepEqual(list("active").map((s) => s.y), [-40, -40, -40]);
  assert.equal(list("active")[2].own.get("hits"), 0);
  assert.equal(girl.own.get("gone"), 0);
  assert.deepEqual(warnings, []);
});
