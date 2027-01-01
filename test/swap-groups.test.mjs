// The groups of blocks that can take each other's place, and what is kept. created 2026-12-29 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { OF_BOTH } from "../src/project.ts";
import { ABREAST, SHELVES, SUPPLIERS, standOfFn } from "../src/shelves.ts";
import { rewriteBranches } from "../src/branch-swap.ts";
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
test("what the basic language and the sciences both have is there twice, and the sciences have their own", () => {
  const keys = (own) => SUPPLIERS.find((q) => q.key === own).stands.flatMap((s) => s.contents).filter((q) => q.type && !["la_number"].includes(q.type)).map((q) => [keyOf(q.type, (f) => q.fields?.[f]), q.extraState?.science === true]);
  const basic = keys("basic"), here = new Set(basic.map(([k]) => k)), sciences = keys("science");
  assert.ok(basic.every(([, of]) => !of));
  for (const [k, of] of sciences) { assert.equal(of, OF_BOTH.has(k), k); if (here.has(k)) assert.ok(of, `${k} is in both and the same`); }
  for (const k of OF_BOTH) { const g = groupOf(k); if (g) for (const q of g) assert.ok(OF_BOTH.has(q), `${k} would become ${q}, which the sciences have no block of`); if (k.startsWith("op_fn1:")) assert.equal(standOfFn(k.slice(7)), "logic"); }
});
test("what is in an input goes to the one that means the same", () => {
  const map = (from, has, to, takes) => Object.fromEntries(carryOver(from, has, to, takes, value));
  assert.deepEqual(map("op_fn2:atan2", ["A", "B"], "op_fn2:hypot", ["A", "B"]), { A: "B", B: "A" }, "y stays y");
  assert.deepEqual(map("op_log", ["A", "B"], "op_fn1:ln", ["A"]), { B: "A" }, "not the base");
  assert.deepEqual(map("motion_changex", ["DX"], "motion_sety", ["Y"]), { DX: "Y" }, "the only one there is");
  assert.deepEqual(map("op_round", ["A"], "op_floor", ["A"]), { A: "A" });
  assert.deepEqual(map("sound_playpitch", ["SOUND", "PITCH"], "sound_playnote", ["SOUND", "NOTE"]), { SOUND: "SOUND" }, "20 higher is not the note 20");
  assert.deepEqual(map("control_wait", ["SECS"], "control_waitbeats", ["BEATS"]), { SECS: "BEATS" });
});
test("what says which one it is, is a menu it has", () => { assert.equal(keyOf("op_fn1", (f) => ({ FN: "ln" })[f]), "op_fn1:ln"); assert.equal(keyOf("op_add", () => null), "op_add"); assert.equal(WAY.op_gate, "GATE"); });

const typed = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } }), x = (id) => ({ block: { type: "data_get", id, fields: { VAR: { id: "v" } } } });
const is = (id, b) => ({ block: { type: "op_equals", inputs: { A: x(id), B: typed(b) } } }), does = (id) => ({ block: { type: "looks_show", id } }), copy = (b) => structuredClone(b);
test("an if that asks what one thing is becomes a switch over it, and back", () => {
  const old = { type: "control_if", extraState: { cases: ["k"], default: true }, inputs: { COND: is("a", "1"), DO: does("one"), CASE_k: is("b", "2"), DO_k: does("two"), ELSE: does("else") } };
  const to = rewriteBranches(old, "control_switch", copy), [first, second] = to.extraState.cases;
  assert.deepEqual([to.aside, second, to.extraState.default], [[], "k", true]);
  assert.deepEqual(to.inputs, { VALUE: x("a"), [`CASE_${first}`]: typed("1"), [`DO_${first}`]: does("one"), CASE_k: typed("2"), DO_k: does("two"), ELSE: does("else") });
  const back = rewriteBranches({ type: "control_switch", extraState: to.extraState, inputs: to.inputs }, "control_if", copy);
  assert.deepEqual(JSON.parse(JSON.stringify(back.inputs, (k, v) => (k === "id" && (v === "a" || v === "b") ? undefined : v))), JSON.parse(JSON.stringify(old.inputs, (k, v) => (k === "id" && (v === "a" || v === "b") ? undefined : v))));
  assert.deepEqual(back.extraState, old.extraState);
});
test("two variables are not the same thing", () => {
  const y = { block: { type: "op_equals", inputs: { A: { block: { type: "data_get", fields: { VAR: { id: "w" } } } }, B: typed("2") } } };
  assert.deepEqual(rewriteBranches({ type: "control_if", extraState: { cases: ["k"] }, inputs: { COND: is("a", "1"), CASE_k: y } }, "control_switch", copy).aside, ["COND", "CASE_k"]);
});
test("other conditions have no place in a switch: they are put aside, what is done stays", () => {
  const cond = { block: { type: "sensing_mousedown" } }, to = rewriteBranches({ type: "control_if", extraState: { default: true }, inputs: { COND: cond, DO: does("one"), ELSE: does("else") } }, "control_switch", copy);
  assert.deepEqual(to.aside, ["COND"]); assert.equal(to.extraState.default, true); assert.deepEqual(to.inputs[`DO_${to.extraState.cases[0]}`], does("one")); assert.deepEqual(to.inputs.ELSE, does("else"));
});
test("a switch without cases", () => {
  assert.deepEqual(rewriteBranches({ type: "control_switch", inputs: { VALUE: x("a") } }, "control_if", copy), { inputs: {}, extraState: {}, aside: ["VALUE"] });
});
test("noise with more or fewer dimensions: the layers and the exponent stay what they are", () => {
  const over = (from, a, to, b) => Object.fromEntries(carryOver(from, [...a], to, [...b], () => true));
  assert.deepEqual(over("op_noise", "ABCD", "op_noise4", "ABCDEF"), { A: "A", B: "B", C: "E", D: "F" });
  assert.deepEqual(over("op_noise4", "ABCDEF", "op_noise3", "ABCDE"), { A: "A", B: "B", C: "C", E: "D", F: "E" });
  assert.deepEqual(over("op_noise3", "ABCDE", "op_noise1", "ABC"), { A: "A", D: "B", E: "C" });
});
