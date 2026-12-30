// The groups of blocks that can take each other's place, and what is kept. created 2026-12-29 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { ABREAST, SHELVES } from "../src/shelves.ts";
import { WAY, carryOver, groupOf, keyOf, keysOf, typeOf } from "../src/swap-groups.ts";

const inPalette = new Set(SHELVES.flatMap((s) => s.contents.flatMap((q) => (q.type ? [q.type] : []))));
const groups = [...new Set([...inPalette].flatMap((t) => keysOf(t).map(groupOf)))];
const value = () => true;

test("a block is in one group at most, and all of them are in the palette", () => {
  const all = groups.flat();
  assert.equal(new Set(all).size, all.length);
  for (const k of all) assert.ok(inPalette.has(typeOf(k)), k);
});
test("a stand that has one of a group has the others too, or its list would offer what cannot be shown there", () => {
  for (const s of SHELVES) {
    const here = s.contents.filter((q) => q.type).map((q) => keyOf(q.type, (f) => q.fields?.[f]));
    for (const g of groups) if (!ABREAST.includes(g) && here.some((k) => g.includes(k))) for (const k of g) assert.ok(here.some((q) => g.includes(q) && typeOf(q) === typeOf(k)), `${s.key} has no ${k}`);
  }
});
test("the loop that is not offered any more can still be changed into the others", () => {
  assert.ok(groupOf("control_repeatuntil").includes("control_while"));
  assert.ok(!groupOf("control_repeatuntil").includes("control_repeatuntil"));
});
test("what is in an input goes to the one that means the same", () => {
  const map = (from, has, to, takes) => Object.fromEntries(carryOver(from, has, to, takes, value));
  assert.deepEqual(map("op_fn2:atan2", ["A", "B"], "op_fn2:hypot", ["A", "B"]), { A: "B", B: "A" }, "y stays y");
  assert.deepEqual(map("op_log", ["A", "B"], "op_fn1:ln", ["A"]), { B: "A" }, "not the base");
  assert.deepEqual(map("motion_changex", ["DX"], "motion_sety", ["Y"]), { DX: "Y" }, "the only one there is");
  assert.deepEqual(map("op_round", ["A"], "op_floor", ["A"]), { A: "A" });
});
test("what says which one it is, is a menu it has", () => { assert.equal(keyOf("op_fn1", (f) => ({ FN: "ln" })[f]), "op_fn1:ln"); assert.equal(keyOf("op_add", () => null), "op_add"); assert.equal(WAY.op_gate, "GATE"); });
