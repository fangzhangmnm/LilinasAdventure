// What a block is made of comes out as the block itself does, wherever the plain formula is good. created 2026-12-30 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { CURVES, calcOf, inputsOf, wholeOf } from "../src/calc.ts";
import { DEFINITIONS, explode } from "../src/definitions.ts";
import { FORMAT, FORMAT_VERSION, parseProject, writeProject } from "../src/project.ts";
import { isApprox } from "../src/tensor/index.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

const project = (blocks) => ({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, messagesShown: true, collisionCategories: [{ id: "k", name: "k" }], messages: [{ id: "m", name: "m" }], sounds: [], variables: [],
  costumes: [{ id: "c", name: "c", image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 3, shapes: [] }],
  ...oneScene({ id: "A", name: "A", costumeIds: ["c"], costumeId: "c", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks } }) });
let made = 0;
const withIds = (b) => ({ ...b, id: `b${made++}`, inputs: Object.fromEntries(Object.entries(b.inputs ?? {}).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([q, c]) => [q, withIds(c)]))])) });
const say = (b) => { const vm = new Vm(project([]), new Map()), told = []; listen(vm, told, (w) => w); return [vm.report("A", withIds(b)), told.map((w) => w.text)]; };
const blockOf = (key, x) => { const [type, FN] = key.split(":"), calc = calcOf(type), names = calc ? inputsOf(calc, FN) : ["A", "B"]; return { type, ...(FN ? { fields: { FN } } : {}), inputs: Object.fromEntries(x.map((NUM, i) => [names[i], { shadow: { type: "la_number", fields: { NUM } } }])) }; };
const near = (a, b) => a === b || Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b)) || Math.abs(a - b) < 1e-12;

const ANY = [-2.5, -1, -0.3, 0, 0.4, 1, 2, 3.7], WHOLE = [0, 1, 2, 5], SHARE = [-0.9, -0.3, 0, 0.5, 0.99], ABOVE = [0.3, 1, 2, 4.5];
/** Only where the block has an answer, and the usual formula too. */
/** 2 ÷ 0.4 is 5 once it is rounded, and 0.4 goes into 2 four times and a bit: the block counts the times. So quotients are tried with numbers a computer has exactly. */
const TRY = { op_quotient: [-2.5, -1, 0.5, 2, 7], "op_fn1:atanh": SHARE, "op_fn1:acosh": [1, 2, 5], op_sqrt: [0, ...ABOVE], "op_fn1:log": ABOVE, op_log: [0.3, 2, 4.5], "op_fn2:beta": ABOVE, "op_fn1:cot": ABOVE, "op_fn1:csc": ABOVE };
const all = (x, n) => (n ? all(x, n - 1).flatMap((q) => x.map((v) => [...q, v])) : [[]]);

test("a block and what it is made of give the same", () => {
  let compared = 0;
  for (const [key, { of }] of Object.entries(DEFINITIONS)) {
    const [type, FN] = key.split(":"), n = of.split(" ").filter(Boolean).length, x = TRY[key] ?? (type === "op_curve" && CURVES[FN].field !== "neuron" ? ABOVE : wholeOf(type, FN).length ? WHOLE : ANY);
    let here = 0;
    for (const given of all(x, n)) {
      const b = blockOf(key, given), [want] = say(b);
      if (!Number.isFinite(want)) continue;
      const [got, told] = say(explode(b));
      assert.ok(near(got, want), `${key} (${given}): ${got}, not ${want}`); assert.deepEqual(told, [], `${key} (${given})`); here++;
    }
    assert.ok(here, `${key} was never compared`); compared += here;
  }
  assert.ok(compared > 1000);
});
test("every curve can be taken apart, and what comes is a project that can be saved and opened", () => {
  for (const FN of Object.keys(CURVES)) assert.ok(DEFINITIONS[`op_curve:${FN}`], FN);
  const blocks = Object.entries(DEFINITIONS).map(([key, { of }], i) => withIds({ ...explode(blockOf(key, of.split(" ").filter(Boolean).map(() => 1))), x: 0, y: i * 100 }));
  assert.doesNotThrow(() => parseProject(writeProject(project(blocks))));
});
test("what was in a socket stands after the formula once, under the word that was in front of it", () => {
  const inner = { type: "op_randomreal", inputs: { A: { shadow: { type: "la_number", fields: { NUM: 0 } } }, B: { shadow: { type: "la_number", fields: { NUM: 1 } } } } };
  const f = explode({ type: "op_curve", fields: { FN: "relu" }, inputs: { x: { block: inner } } }, ["x", "负侧斜率"]);
  assert.deepEqual(Object.values(f.fields), ["x", "负侧斜率"]); assert.equal(JSON.stringify(f).split("op_randomreal").length, 2);
  assert.deepEqual(f.inputs[`WHERE_${f.extraState.where[0]}`].block, inner);
  // a name in a socket stays that name; in a formula there is then nothing to put around it
  const named = { type: "op_fn1", fields: { FN: "tan" }, inputs: { A: { block: { type: "op_index", extraState: { index: "q" } } } } }, open = explode(named, undefined, true);
  assert.equal(open.type, "op_divide"); assert.equal(open.inputs.A.block.inputs.A.block.extraState.index, "q"); assert.equal(explode(named).type, "op_textbook"); assert.equal(explode(named).extraState, undefined);
  assert.equal(explode({ type: "op_fn1", fields: { FN: "gamma" }, inputs: {} }), undefined); assert.equal(explode({ type: "op_add", inputs: {} }), undefined);
});
test("of a table a power in the formula is that of each number, as the block is", () => {
  const root = { type: "op_sqrt", inputs: { A: { block: { type: "op_table", extraState: { shape: [2, 2] }, inputs: Object.fromEntries([1, 4, 9, 16].map((NUM, i) => [`C${i >> 1}_${i & 1}`, { shadow: { type: "la_number", fields: { NUM } } }])) } } } };
  const [want] = say(root), [got, told] = say(explode(root, undefined, false, true));
  assert.ok(isApprox(got, want)); assert.deepEqual(told, []);
});
