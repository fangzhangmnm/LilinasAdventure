// "When I come on stage", one hat for every way of coming; and what a new one is given at birth. created 2026-12-28 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { BIRTH_VALUE, FORMAT_VERSION, GIVE, givenBy, parseProject, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { Vm } from "../src/vm.ts";
import { listen } from "./told.mjs";

let made = 0;
const num = (NUM) => block("la_number", {}, { NUM }), typed = (TEXT) => block(BIRTH_VALUE, {}, { TEXT }), text = (TEXT) => block("la_text", {}, { TEXT });
const block = (type, inputs = {}, fields = {}) => ({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? num(v) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const onstage = (...bs) => stack(block("event_onstage"), ...bs), flag = (...bs) => stack(block("event_flag"), ...bs), born = (...bs) => stack(block("control_startasclone"), ...bs);
const VAR = (id) => ({ VAR: { id } }), get = (id) => block("data_get", {}, VAR(id)), set = (id, VALUE) => block("data_setcell", { CELL: get(id), VALUE }), add = (id, VALUE) => block("data_changecell", { CELL: get(id), VALUE });
const give = (values) => Object.fromEntries(Object.entries(values).map(([id, v]) => [GIVE + id, v]));
const clone = (TARGET, values = {}) => block("control_clone", give(values), { TARGET });
const when = (COND, ...DO) => block("control_if", { COND, DO: stack(...DO) }), lt = (A, B) => block("op_lt", { A, B }), plus = (A, B) => block("op_add", { A, B });
const wait = (SECS) => block("control_wait", { SECS });

const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
const sprite = (id, blocks = [], more = {}) => ({ id, name: id, kind: "sprite", parentId: "S", onStage: true, costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks }, ...more });
const own = (id, spriteId, value = 0, more = { atBirth: true }) => ({ id, name: `名${id}`, value, shown: false, spriteId, ...more }), shared = (id) => own(id, null, 0, {});
function make(cast, variables, app = [], scene = []) {
  const sprites = [...cast, sprite("S", scene, { kind: "scene", parentId: null, visible: false, camera: { x: 0, y: 0 } }), sprite("Q", app, { kind: "app", parentId: null, visible: false })];
  const vm = new Vm({ sprites, variables, messages: [], messagesShown: true, sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }, new Map([["c1", mask]]), () => 0.5, { play: () => ({ done: true, set() {}, stop() {} }) });
  vm.told = []; listen(vm, vm.told);
  return vm;
}
const run = (vm, ticks = 1) => { for (let i = 0; i < ticks; i++) vm.tick(); };
const value = (vm, id) => vm.valueOf(vm.variables.get(id)), clones = (vm, id) => vm.sprites.filter((s) => s.clone && s.id === id);

test("when I come on stage: from the beginning, called on, called on again, and made", () => {
  const vm = make([sprite("A", [onstage(add("n", 1)), onstage(add("m", 1))], { onStage: false }), sprite("B")], [shared("n"), shared("m")], [onstage(add("n", 100))], [onstage(add("n", 10))]);
  vm.greenFlag(); run(vm); assert.deepEqual([value(vm, "n"), value(vm, "m")], [110, 0], "the scene and the director have it as well; one in the box has not come");
  vm.comeOn("A"); run(vm); assert.deepEqual([value(vm, "n"), value(vm, "m")], [111, 1], "every such hat of it");
  vm.comeOn("A"); run(vm); assert.equal(value(vm, "n"), 112, "coming again begins again");
  vm.greenFlag(); run(vm); assert.equal(value(vm, "n"), 223);
  const spawn = make([sprite("A", [onstage(add("n", 1))]), sprite("B", [onstage(wait(0.1), clone("A"))])], [shared("n")]);
  spawn.greenFlag(); run(spawn, 2); assert.equal(value(spawn, "n"), 1); run(spawn, 5); assert.equal(value(spawn, "n"), 2, "only the new one, not the original once more");
});

test("the two hats from before mean what they did, next to the new one and without it", () => {
  const vm = make([sprite("A", [flag(add("n", 1), clone("_self_")), born(add("n", 10)), onstage(add("n", 100))])], [shared("n")]);
  vm.greenFlag(); run(vm, 5); assert.deepEqual([value(vm, "n"), clones(vm, "A").length], [211, 1], "making oneself under the flag does not go on for ever");
  vm.comeOn("A"); run(vm, 5); assert.equal(value(vm, "n"), 422);
});

test("what is given is there before any script of the new one, for all three blocks; the rest is as the original has it now", () => {
  const seen = (n) => onstage(add("sum", block("op_multiply", { A: n, B: plus(get("a"), get("b")) })));
  for (const [type, place] of [["control_clone", {}], ["control_clonerelative", { X: 5, Y: 6 }], ["control_cloneabsolute", { X: 5, Y: 6 }]]) {
    const vm = make([sprite("A", [seen(1), seen(1000)], { onStage: false }), sprite("B", [onstage(set("sum", 0), block(type, { ...place, ...give({ a: 7 }) }, { TARGET: "A" }))], { x: 1 })], [own("a", "A", 1), own("b", "A", 20), shared("sum")]);
    vm.greenFlag(); run(vm, 2); assert.equal(value(vm, "sum"), 27 * 1001, type);
    const [c] = clones(vm, "A"); assert.deepEqual([c.x, c.y], { control_clone: [1, 0], control_clonerelative: [6, 6], control_cloneabsolute: [5, 6] }[type]);
    assert.deepEqual([value(vm, "a"), c.own.get("a"), c.own.get("b")], [1, 7, 20], "the original keeps its own"); assert.deepEqual(vm.told, []);
  }
});

test("by value, worked out by the one that makes it; one generation says to the next how far to go", () => {
  const vm = make([sprite("A", [onstage(when(lt(get("k"), 3), clone("_self_", { k: plus(get("k"), 1) }), add("k", 100)))])], [own("k", "A", 0)]);
  vm.greenFlag(); run(vm, 10);
  assert.deepEqual(clones(vm, "A").map((c) => c.own.get("k")).sort((a, b) => a - b), [3, 101, 102]); assert.equal(value(vm, "k"), 100); assert.deepEqual(vm.told, []);
  // two values that go by each other: both are read before there is a new one
  const swap = make([sprite("A", [onstage(when(lt(get("a"), 2), clone("_self_", { a: get("b"), b: get("a") })))])], [own("a", "A", 1), own("b", "A", 2)]);
  swap.greenFlag(); run(swap, 5); assert.deepEqual(clones(swap, "A").map((c) => [c.own.get("a"), c.own.get("b")]), [[2, 1]]);
});

test("nothing typed is as the original; typed text is read like the text in data_setcell; an empty text can be given as a block", () => {
  const given = (v) => { const vm = make([sprite("A", [], { onStage: false }), sprite("B", [onstage(clone("A", { a: v }))])], [own("a", "A", "原来")]); vm.greenFlag(); run(vm, 2); assert.deepEqual(vm.told, []); return clones(vm, "A")[0].own.get("a"); };
  assert.equal(given(typed("")), "原来"); assert.equal(given(typed("7/7")), 1); assert.equal(given(typed("红")), "红"); assert.equal(given(text("")), "");
  const same = (() => { const vm = make([sprite("A", [onstage(set("a", text("12")))])], [own("a", "A")]); vm.greenFlag(); run(vm, 2); return value(vm, "a"); })();
  assert.equal(given(typed("12")), same);
  const inputs = { [`${GIVE}a`]: { shadow: typed("") }, [`${GIVE}b`]: { shadow: typed("0") }, [`${GIVE}c`]: { shadow: typed(""), block: text("") }, X: { shadow: num(1) } };
  assert.deepEqual(givenBy({ type: "control_clonerelative", inputs }), ["b", "c"]);
});

test("a variable that is not said at birth, is somebody else's or is gone gets nothing, and that is told", () => {
  const vm = make([sprite("A", [], { onStage: false }), sprite("B", [onstage(clone("A", { p: 5, x: 5, s: 5, gone: 5 }))])], [own("p", "A", 1, {}), own("x", "B", 1), shared("s")]);
  vm.greenFlag(); run(vm, 2);
  const [c] = clones(vm, "A"); assert.equal(c.own.get("p"), 1); assert.equal(c.own.has("x"), false); assert.deepEqual([value(vm, "x"), value(vm, "s")], [1, 0]);
  assert.equal(vm.told.length, 4); assert.match(vm.told[0], /名p/);
});

test("in the file: said at the variable, only of a sprite's own; what is given comes back as it was", () => {
  const p = newProject(), [a] = p.sprites, scene = p.sprites.find((s) => s.kind === "scene"), known = new Set(["event_onstage", "control_clone", "data_board", BIRTH_VALUE]);
  const v = { id: "v", name: "层", value: 1, shown: false, spriteId: a.id, atBirth: true }, hat = block("event_onstage");
  const make = { type: "control_clone", id: "c", fields: { TARGET: "_self_" }, inputs: { [`${GIVE}v`]: { shadow: { type: BIRTH_VALUE, id: "t", fields: { TEXT: "2" } } } } };
  p.variables = [v]; a.scripts.blocks = [stack(hat, make), { type: "data_board", id: "B", extraState: { cells: ["v"] } }];
  const back = parseProject(writeProject(p), known);
  assert.equal(back.formatVersion, FORMAT_VERSION); assert.deepEqual(back.variables, [v]); assert.deepEqual(back.sprites[0].scripts, a.scripts);
  assert.equal(new Vm(back, new Map(), () => 0.5, { play: () => ({ done: true, set() {}, stop() {} }) }).state().variables[0].atBirth, true, "it is saved from there");
  const refused = (more, why) => { p.variables = [{ ...v, ...more }]; assert.throws(() => parseProject(writeProject(p), known), why); };
  refused({ atBirth: false }, /atBirth is not true/); refused({ spriteId: null }, /not a sprite's own/); refused({ spriteId: scene.id }, /not a sprite's own/);
});

test("what a variable was said to hold is in the file, for any but a constant", () => {
  const p = newProject(), v = { id: "v", name: "名", value: 0, shown: false, spriteId: null }, read = (q) => { p.variables = [q]; return parseProject(writeProject(p), new Set()).variables; };
  assert.deepEqual(read({ ...v, holds: "text" }), [{ ...v, holds: "text" }]); assert.deepEqual(read(v), [v]);
  assert.throws(() => read({ ...v, holds: "list" }), /holds/); assert.throws(() => read({ ...v, spriteId: p.sprites[0].id, constant: true, holds: "number" }), /holds/);
});
