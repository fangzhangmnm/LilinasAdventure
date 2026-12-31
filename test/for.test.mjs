// The loop that counts, along one axis or several, and getting out of a loop. created 2026-12-31 by Claude Code
import { paced } from "./paced.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { breaksOut, draftOf, fromBlocks, toProcedure } from "../src/procedure-rewrite.ts";
import { FORMAT, FORMAT_VERSION, parseProject, writeProject } from "../src/project.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

let made = 0;
const block = (type, inputs = {}, fields = {}, extraState) => paced({ type, id: `b${made++}`, fields, ...(extraState ? { extraState } : {}), inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const flag = (...bs) => stack(block("event_onstage"), ...bs), letter = (index) => block("op_index", {}, {}, { index }), op = (type, A, B) => block(type, { A, B });
const V = { VAR: { id: "v" } }, log = (...parts) => block("data_setcell", { CELL: block("data_get", {}, V), VALUE: parts.reduce((A, B) => op("op_join", op("op_join", A, block("la_text", {}, { TEXT: "," })), B), block("data_get", {}, V)) });
/** `axes`: [letter, from, to, step]. */
const each = (axes, body, PACE = "none") => block("control_for", { ...Object.fromEntries(axes.flatMap(([q, from, to, step = 1]) => [[`FROM_${q}`, from], [`TO_${q}`, to], [`STEP_${q}`, step]])), ...(body ? { DO: body } : {}) }, { PACE, ...Object.fromEntries(axes.map(([q]) => [`NAME_${q}`, q])) }, { axes: axes.map(([q]) => q) });
const loop = (type, body, more = {}) => block(type, { DO: body, ...more }, { PACE: "none" }), out = () => block("control_break"), dx = (DX) => block("motion_changex", { DX }), dy = (DY) => block("motion_changey", { DY }), wait = (SECS) => block("control_wait", { SECS });
const when = (COND, DO) => block("control_if", { COND, DO });
const define = (id, ...body) => stack(block("procedures_definition", {}, {}, { id, parts: [{ text: id }] }), ...body), call = (procedure) => block("procedures_call", {}, {}, { procedure });

function make(...blocks) {
  const sprite = { id: "A", name: "A", costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks } };
  const vm = new Vm({ ...oneScene(sprite), variables: [{ id: "v", name: "v", value: "", shown: true, spriteId: null }], messages: [{ id: "hit", name: "hit" }], sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }, new Map([["c1", makeMask(32, 32, new Uint8Array(1024).fill(1), 3)]]));
  vm.heard = []; listen(vm, vm.heard); vm.clock = () => 0; vm.greenFlag();
  return vm;
}
const at = (vm) => [vm.sprite("A").x, vm.sprite("A").y];
/** What one frame of it wrote down, round by round. */
const rounds = (vm) => { vm.tick(); return String(vm.variables.get("v").value).split(",").slice(1).map(Number); };
const pairs = (all) => Array.from({ length: all.length / 2 }, (_, i) => all.slice(2 * i, 2 * i + 2).join(""));

test("one axis: both ends included, by any step, down as well; all in one frame", () => {
  const go = (from, to, step) => { const vm = make(flag(each([["i", from, to, step]], log(letter("i"))))), got = rounds(vm); assert.equal(vm.running, false); assert.deepEqual(vm.heard, []); return got; };
  assert.deepEqual(go(1, 5), [1, 2, 3, 4, 5]); assert.deepEqual(go(0, 10, 4), [0, 4, 8]); assert.deepEqual(go(3, 1, -1), [3, 2, 1]);
  assert.deepEqual(go(5, 1), []); assert.deepEqual(go(2, 2), [2]);
  assert.equal(go(0, 0.3, 0.1).length, 4); assert.equal(go(0, 1, 0.1).length, 11); assert.equal(go(0, 1, 0.1)[10], 1, "not added up");
});
test("several: the last one fastest; one can go by those above it", () => {
  assert.deepEqual(pairs(rounds(make(flag(each([["i", 1, 2], ["j", 1, 3]], log(letter("i"), letter("j"))))))), ["11", "12", "13", "21", "22", "23"]);
  assert.deepEqual(pairs(rounds(make(flag(each([["i", 1, 4], ["j", op("op_add", letter("i"), 1), 4]], log(letter("i"), letter("j"))))))), ["12", "13", "14", "23", "24", "34"], "every two of four once; none is left for the last");
  assert.deepEqual(rounds(make(flag(each([["i", 1, 3], ["j", 5, 1]], log(letter("i")))))), []);
  const vm = make(flag(each([["i", 1, 10], ["j", 1, 10], ["k", 1, 10]], dx(1)))); vm.tick(); assert.equal(at(vm)[0], 1000);
});
test("a round takes a frame if it says so, and that is each of the innermost ones, no more", () => {
  const vm = make(flag(each([["i", 1, 3], ["j", 1, 4]], dx(1), "frame"), dy(1)));
  for (let i = 1; i <= 12; i++) { vm.tick(); assert.deepEqual(at(vm), [i, 0]); }
  vm.tick(); assert.deepEqual(at(vm), [12, 1]);
});
test("the letters stay what they are over a wait, in an if, in what can be interrupted, and in loops in loops; two scripts have their own", () => {
  const vm = make(flag(each([["i", 1, 2]], block("control_interruptible", { DO: each([["j", 1, 2]], stack(wait(0.1), when(op("op_gt", letter("j"), 1), log(letter("i"), letter("j"))))) }, { MESSAGE: "hit" }))), flag(each([["m", 1, 5]], stack(wait(0.05), dx(letter("m"))))));
  for (let i = 0; i < 40; i++) vm.tick();
  assert.deepEqual(pairs(String(vm.variables.get("v").value).split(",").slice(1)), ["12", "22"]); assert.equal(at(vm)[0], 15); assert.deepEqual(vm.heard, []);
});
test("a letter means nothing after the loop, in an axis above, or in a custom block", () => {
  for (const blocks of [[flag(each([["i", 1, 1]], dy(1)), dx(letter("i")))], [flag(each([["i", 1, letter("j")], ["j", 1, 1]], dy(1)))], [flag(each([["i", 1, 1]], call("f"))), define("f", dx(letter("i")))]]) {
    const vm = make(...blocks); vm.tick(); assert.equal(at(vm)[0], 0); assert.equal(vm.heard.length, 1);
  }
});
test("a step of 0, or a start without end: no rounds, and it is told", () => {
  for (const axis of [["i", 1, 5, 0], ["i", op("op_divide", 1, 0), 5]]) { const vm = make(flag(each([axis], dx(1)), dy(1))); vm.tick(); assert.deepEqual(at(vm), [0, 1]); assert.ok(vm.heard.length >= 1); }
});
test("no end of axes with nothing in them does not hang the page", () => {
  const vm = make(flag(each([["i", 1, op("op_divide", 1, 0)], ["j", 5, 1]], dx(1)))); let now = 0; vm.clock = () => (now += 1);
  vm.tick(); assert.equal(vm.isHalfway, true);
});
test("break leaves the innermost loop, whichever, and all axes of one that counts", () => {
  let vm = make(flag(each([["i", 1, 9], ["j", 1, 9]], stack(when(op("op_equals", letter("j"), 3), out()), dx(1))), dy(1))); vm.tick(); assert.deepEqual(at(vm), [2, 1]);
  vm = make(flag(each([["i", 1, 3]], stack(loop("control_forever", stack(dx(1), out())), dy(1))))); vm.tick(); assert.deepEqual(at(vm), [3, 3]);
  vm = make(flag(loop("control_repeat", block("control_interruptible", { DO: stack(dx(1), block("procedures_do", { DO: out() }, {}, { parts: [] }), dx(50)) }, { MESSAGE: "hit" }), { TIMES: 4 }), dy(1))); vm.tick(); assert.deepEqual(at(vm), [1, 1], "out of a mouth and a do as well");
  vm = make(flag(block("control_forever", { DO: stack(dx(1), out()) }), dy(1))); vm.tick(); assert.deepEqual(at(vm), [1, 1], "without waiting for the round");
});
test("break with no loop around it in the same script does nothing, and it is told", () => {
  let vm = make(flag(out(), dx(1))); vm.tick(); assert.deepEqual([at(vm)[0], vm.heard.length], [1, 1]);
  vm = make(flag(loop("control_repeat", stack(call("f"), dx(1)), { TIMES: 2 })), define("f", out(), dy(1))); vm.tick(); assert.deepEqual(at(vm), [2, 2]); assert.ok(vm.heard.length);
});
test("blocks taken out of the loop get the letter handed over", () => {
  const body = () => stack(dx(letter("i")), each([["k", 1, 2]], dy(letter("k")))), s = fromBlocks(body()), { procedure, from } = draftOf(s, [{ param: "i", name: "i", kind: "value" }, { param: "j", name: "j", kind: "value" }], "f");
  assert.deepEqual(procedure.parts.map((q) => q.text ?? q.name), ["f", "i"]);
  const { definition, call: c } = toProcedure(s, procedure, from), vm = make(flag(each([["i", 1, 3]], c)), definition), plain = make(flag(each([["i", 1, 3]], body())));
  vm.tick(); plain.tick(); assert.deepEqual(at(vm), [6, 9]); assert.deepEqual(at(vm), at(plain)); assert.deepEqual(vm.heard, []);
  assert.equal(breaksOut(when(op("op_gt", 1, 0), out())), true); assert.equal(breaksOut(loop("control_forever", out())), false);
});
test("written into a file and read again; what does not fit is refused", () => {
  const file = (blocks) => ({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, costumes: [{ id: "c1", name: "c", image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 1, shapes: [] }], sounds: [], variables: [], messages: [], messagesShown: false, collisionCategories: [{ id: "k", name: "k" }], ...oneScene({ id: "A", name: "A", costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks } }) });
  const again = (b) => parseProject(writeProject(file([b])), null).sprites[0].scripts.blocks[0], b = each([["i", 1, 3], ["j", letter("i"), 9, 2]], stack(dx(letter("j")), out()), "frame");
  assert.deepEqual(again(b), JSON.parse(JSON.stringify(b)));
  const no = (why, change) => { const q = structuredClone(b); change(q); assert.throws(() => again(q), why); };
  no(/axes/, (q) => { delete q.extraState; }); no(/axes/, (q) => { q.extraState.axes = []; }); no(/without a name/, (q) => { delete q.fields.NAME_j; }); no(/does not take: FROM_z/, (q) => { q.inputs.FROM_z = q.inputs.FROM_i; }); no(/what a round/, (q) => { delete q.fields.PACE; });
});
