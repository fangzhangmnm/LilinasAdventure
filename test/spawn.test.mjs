// "When I come on stage", one hat for every way of coming; and what a new one is given at birth. created 2026-12-28 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { cloneCheck } from "../experiments/clone-check.mjs";
import { twoBirths } from "../experiments/outputs/spawn.mjs";
import { makeMask } from "../src/geometry.ts";
import { BIRTH_VALUE, FORMAT_VERSION, GIVE, givenBy, parseProject, walkBlocks, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { Vm } from "../src/vm.ts";
import { listen } from "./told.mjs";

let made = 0;
const num = (NUM) => block("la_number", {}, { NUM }), typed = (TEXT) => block(BIRTH_VALUE, {}, { TEXT }), text = (TEXT) => block("la_text", {}, { TEXT });
const block = (type, inputs = {}, fields = {}) => ({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? num(v) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const onstage = (...bs) => stack(block("event_onstage"), ...bs);
const VAR = (id) => ({ VAR: { id } }), get = (id) => block("data_get", {}, VAR(id)), set = (id, VALUE) => block("data_setcell", { CELL: get(id), VALUE }), add = (id, VALUE) => block("data_changecell", { CELL: get(id), VALUE });
const give = (values) => Object.fromEntries(Object.entries(values).map(([id, v]) => [GIVE + id, v]));
const clone = (TARGET, values = {}) => block("control_clone", give(values), { TARGET });
const when = (COND, ...DO) => block("control_if", { COND, DO: stack(...DO) }), lt = (A, B) => block("op_lt", { A, B }), plus = (A, B) => block("op_add", { A, B });
const wait = (SECS) => block("control_wait", { SECS });

const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
const sprite = (id, blocks = [], more = {}) => ({ id, name: id, kind: "sprite", parentId: "S", onStage: true, costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks }, ...more });
const own = (id, spriteId, value = 0, more = {}) => ({ id, name: `名${id}`, value, shown: false, spriteId, ...more }), shared = (id) => own(id, null, 0, {});
function make(cast, variables, app = [], scene = []) {
  const sprites = [...cast, sprite("S", scene, { kind: "scene", parentId: null, visible: false, camera: { x: 0, y: 0, zoom: 100, angle: 0 } }), sprite("Q", app, { kind: "app", parentId: null, visible: false })];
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

test("am I a clone? One on-stage script makes exactly one clone and tells the two apart", () => {
  const p = parseProject(writeProject(cloneCheck())), id = p.sprites[0].id;
  const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, mask])));
  for (let start = 0; start < 2; start++) {
    vm.greenFlag(); run(vm, 10);
    assert.equal(clones(vm, id).length, 1);
    const original = vm.sprite(id), [copy] = clones(vm, id);
    assert.deepEqual([original.bubble, copy.bubble, copy.x - original.x], ["本体", "克隆体", 160]);
    assert.equal(vm.report(id, block("actor_isclone"), original), false);
    assert.equal(vm.report(id, block("actor_isclone"), copy), true);
  }
});

// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01
const hat = (ids, ...body) => stack({ ...block("event_onstage", {}, Object.fromEntries(ids.map(id => ["BIRTH_" + id, id]))), extraState: { birth: ids } }, ...body);
const arg = (index) => ({ ...block("op_index"), extraState: { index } });
test("all three spawns bind only the chosen hat's arguments. A member changes only when the author copies", () => {
  for (const [type, place] of [["control_clone", {}], ["control_clonerelative", { X: 5, Y: 6 }], ["control_cloneabsolute", { X: 5, Y: 6 }]]) {
    const child = sprite("A", [hat(["a"], add("sum", plus(arg("a"), get("b"))), wait(.1), set("a", arg("a"))),
      hat(["other"], add("sum", block("op_multiply", { A: 1000, B: plus(arg("other"), get("b")) })))], { onStage: false });
    const vm = make([child, sprite("B", [onstage(block(type, { ...place, ...give({ a: 7, other: 8 }) }, { TARGET: "A" }))], { x: 1 })], [own("a", "A", 1), own("b", "A", 20), shared("sum")]);
    vm.greenFlag(); run(vm, 2); assert.equal(value(vm, "sum"), 28027, type);
    const [c] = clones(vm, "A"); assert.deepEqual([c.x, c.y], { control_clone: [1, 0], control_clonerelative: [6, 6], control_cloneabsolute: [5, 6] }[type]);
    assert.deepEqual([c.own.get("a"), c.own.get("b")], [1, 20]);
    run(vm, 5); assert.deepEqual([value(vm, "a"), c.own.get("a")], [1, 7]); assert.deepEqual(vm.told, []);
  }
});

test("recursive self spawn reads the local, and callers work out both arguments before the new one begins", () => {
  const vm = make([sprite("A", [hat(["k"], set("k", arg("k")), when(lt(arg("k"), 3), clone("_self_", { k: plus(arg("k"), 1) }), add("k", 100)))])], [own("k", "A", 0)]);
  vm.greenFlag(); run(vm, 10);
  assert.deepEqual(clones(vm, "A").map((c) => c.own.get("k")).sort((a, b) => a - b), [3, 101, 102]); assert.equal(value(vm, "k"), 100); assert.deepEqual(vm.told, []);
  for (const c of clones(vm, "A")) assert.equal(vm.report("A", block("actor_isclone"), c), true, "every generation");
  const swap = make([sprite("A", [hat(["a", "b"], when(block("actor_isclone"), set("a", arg("a")), set("b", arg("b"))), when(lt(get("a"), 2), clone("_self_", { a: get("b"), b: get("a") })))])], [own("a", "A", 1), own("b", "A", 2)]);
  swap.greenFlag(); run(swap, 5); assert.deepEqual(clones(swap, "A").map((c) => [c.own.get("a"), c.own.get("b")]), [[2, 1]]);
});

test("blank means 0, typed values follow assignment and a text block can pass an empty string", () => {
  const given = (v) => { const vm = make([sprite("A", [hat(["a"], set("a", arg("a")))], { onStage: false }), sprite("B", [onstage(clone("A", { a: v }))])], [own("a", "A", "原来")]); vm.greenFlag(); run(vm, 2); assert.deepEqual(vm.told, []); return clones(vm, "A")[0].own.get("a"); };
  assert.equal(given(typed("")), 0); assert.equal(given(typed("7/7")), 1); assert.equal(given(typed("红")), "红"); assert.equal(given(text("")), "");
  const same = (() => { const vm = make([sprite("A", [onstage(set("a", text("12")))])], [own("a", "A")]); vm.greenFlag(); run(vm, 2); return value(vm, "a"); })();
  assert.equal(given(typed("12")), same);
  const inputs = { [GIVE+"a"]: { shadow: typed("") }, [GIVE+"b"]: { shadow: typed("0") }, [GIVE+"c"]: { shadow: typed(""), block: text("") }, X: { shadow: num(1) } };
  assert.deepEqual(givenBy({ type: "control_clonerelative", inputs }), ["b", "c"]);
});

test("a dangling slot cannot set a member, a shared value or another sprite's parameter", () => {
  const vm = make([sprite("A", [], { onStage: false }), sprite("B", [hat(["x"], clone("A", { p: 5, x: 5, s: 5, gone: 5 }))])], [own("p", "A", 1), own("x", "B", 1), shared("s")]);
  vm.greenFlag(); run(vm, 2);
  const [c] = clones(vm, "A"); assert.equal(c.own.get("p"), 1); assert.equal(c.own.has("x"), false); assert.deepEqual([value(vm, "x"), value(vm, "s")], [1, 0]);
  assert.equal(vm.told.length, 4);
});

test("a hat without a board declares inputs. Validate the id, name and uniqueness on reopen", () => {
  const p = newProject(), [a] = p.sprites;
  const make = { type: "control_clone", id: "c", extraState: { outs: { actor: "new" } }, fields: { TARGET: "_self_" }, inputs: { GIVE_v: { shadow: { type: BIRTH_VALUE, id: "t", fields: { TEXT: "2" } } } } };
  a.scripts.blocks = [hat(["v"], make)];
  const back = parseProject(writeProject(p));
  assert.equal(back.formatVersion, FORMAT_VERSION); assert.deepEqual(back.variables, []); assert.deepEqual(back.sprites[0].scripts, a.scripts);
  a.scripts.blocks.push(hat(["v"])); assert.throws(() => parseProject(writeProject(p)), /same id/);
  a.scripts.blocks = [hat([""])]; assert.throws(() => parseProject(writeProject(p)), /birth/);
  a.scripts.blocks = [hat(["v"])]; delete a.scripts.blocks[0].fields.BIRTH_v; assert.throws(() => parseProject(writeProject(p)), /birth/);
});

test("what a variable was said to hold is in the file, for any but a constant", () => {
  const p = newProject(), v = { id: "v", name: "名", value: 0, shown: false, spriteId: null }, read = (q) => { p.variables = [q]; return parseProject(writeProject(p), new Set()).variables; };
  assert.deepEqual(read({ ...v, holds: "text" }), [{ ...v, holds: "text" }]); assert.deepEqual(read(v), [v]);
  assert.throws(() => read({ ...v, holds: "list" }), /holds/); assert.throws(() => read({ ...v, spriteId: p.sprites[0].id, constant: true, holds: "number" }), /holds/);
});

const spawn = (type, actor, inputs = {}, TARGET = "Lilina") => ({ ...block(type, inputs, { TARGET }), extraState: { outs: { actor } } });
const out = (index) => ({ ...block("op_index"), extraState: { index } });
const append = (id, VALUE) => block("list_add", { CELL: get(id), VALUE });
const item = (id, INDEX) => block("list_item", { LIST: get(id), INDEX });
const where = (WHO) => block("actor_x", { WHO });
const list = (id) => own(id, "Hammer", { items: [] }, {});
const repeat = (TIMES, ...body) => block("control_repeat", { TIMES, DO: stack(...body) }, { PACE: "none" });

test("spawn at me, relative or absolute: both wires read this one; its position stays live across a frame", () => {
  for (const [type, inputs, x, y] of [["control_clone", {}, 10, 20], ["control_clonerelative", { X: 5, Y: 6 }, 15, 26], ["control_cloneabsolute", { X: 5, Y: 6 }, 5, 6]]) {
    const maker = onstage(spawn(type, "new", inputs), append("all", out("new")),
      set("equal", block("op_equals", { A: out("new"), B: item("all", 0) })),
      set("before", where(item("all", 0))), block("control_waitframes", { FRAMES: 1 }), set("after", where(out("new"))));
    const vm = make([sprite("Hammer", [maker], { x: 10, y: 20 }),
      sprite("Lilina", [onstage(block("motion_changex", { DX: 3 }))], { onStage: false })], [list("all"), shared("equal"), shared("before"), shared("after")]);
    vm.greenFlag(); run(vm, 2);
    const made = clones(vm, "Lilina");
    assert.equal(made.length, 1, type);
    assert.deepEqual(value(vm, "all").items, [{ actor: made[0].actor, of: "Lilina" }]);
    assert.deepEqual([value(vm, "equal"), value(vm, "before"), value(vm, "after"), made[0].y], [true, x, x + 3, y], type);
    assert.deepEqual(vm.told, []);
  }
});

test("LD40: Hammer registers two births before the hats run, then uses the first output again in a second list", () => {
  const maker = onstage(spawn("control_clone", "a", give({ B: 7 })), spawn("control_clonerelative", "b", { X: 30, Y: 0, ...give({ B: 8 }) }),
    append("all", out("a")), append("all", out("b")), append("other", out("a")),
    set("count", block("list_length", { LIST: get("all") })), set("first", where(item("all", 0))), set("second", where(item("all", 1))), set("already", get("started")));
  const vm = make([sprite("Hammer", [maker], { x: 10 }), sprite("Lilina", [hat(["B"], set("B", arg("B")), add("started", 1))], { onStage: false })],
    [own("B", "Lilina"), list("all"), list("other"), ...["count", "first", "second", "started", "already"].map(shared)]);
  vm.greenFlag(); run(vm);
  assert.deepEqual(["count", "first", "second", "already", "started"].map((id) => value(vm, id)), [2, 10, 40, 0, 2]);
  const all = value(vm, "all").items, made = clones(vm, "Lilina");
  assert.equal(made.length, 2);
  assert.notEqual(all[0].actor, all[1].actor);
  assert.deepEqual(all.map((q) => made.find((c) => c.actor === q.actor).own.get("B")), [7, 8]);
  assert.deepEqual(value(vm, "other").items, [all[0]]);
  assert.deepEqual(vm.told, []);
});

test("each iteration gives its own actor; a failed spawn warns and gives NaN between two successes", () => {
  const X = block("op_divide", { A: 10, B: get("i") });
  const maker = onstage(set("i", -1), repeat(3, spawn("control_cloneabsolute", "one", { X, Y: 0 }), append("all", out("one")), add("i", 1)));
  const vm = make([sprite("Hammer", [maker]), sprite("Lilina", [], { onStage: false })], [shared("i"), list("all")]);
  vm.greenFlag(); run(vm, 4);
  const made = clones(vm, "Lilina"), all = value(vm, "all").items;
  assert.equal(made.length, 2);
  assert.deepEqual(all, [{ actor: made.find((c) => c.x === -10).actor, of: "Lilina" }, NaN, { actor: made.find((c) => c.x === 10).actor, of: "Lilina" }]);
  assert.ok(vm.told.some((line) => line.includes("∞")));
  const director = make([sprite("Lilina")], [shared("noPlace")], [onstage(spawn("control_clone", "one"), set("noPlace", out("one")))]);
  director.greenFlag(); run(director);
  assert.equal(value(director, "noPlace"), NaN); assert.equal(director.told.length, 1);
  for (const target of ["missing", "S"]) {
    const bad = make([sprite("Hammer", [onstage(spawn("control_clone", "one", {}, target), append("all", out("one")))])], [list("all")]);
    bad.greenFlag(); run(bad);
    assert.deepEqual(value(bad, "all").items, [NaN]); assert.equal(bad.told.length, 1);
  }
});

test("an on-stage local holds a departed sibling through a wait, then lets go even on stop", () => {
  for (const stop of [false, true]) {
    const maker = onstage(spawn("control_clone", "one"), clone("Reader", { who: out("one") }));
    const vm = make([sprite("Hammer", [maker], { x: 30 }),
      sprite("Lilina", [onstage(block("scene_leave", {}, { TARGET: "_self_" }))], { onStage: false }),
      sprite("Reader", [hat(["who"], block("control_waitframes", { FRAMES: 2 }), set("x", where(arg("who"))))], { onStage: false })], [shared("x")]);
    const ended = [];
    vm.onEnd = (s) => ended.push(s.id);
    vm.greenFlag(); run(vm);
    assert.equal(clones(vm, "Lilina").length, 0);
    assert.deepEqual(ended, ["Lilina"]);
    if (stop) vm.stopAll(); else run(vm, 4);
    assert.equal(value(vm, "x"), stop ? 0 : NaN);
    assert.equal(ended.filter(id => id === "Lilina").length, 1);
    assert.equal(vm.told.length,+!stop);
  }
});

test("only a wired output holds a departed actor across a wait; the scope or a stop releases it", () => {
  for (const mode of ["unused", "read", "stop"]) {
    const after = set("x", where(out("one")));
    const maker = onstage(spawn("control_clone", "one"), block("control_waitframes", { FRAMES: 2 }), ...(mode === "unused" ? [] : [after]));
    const vm = make([sprite("Hammer", mode === "unused" ? [maker, after] : [maker], { x: 30 }),
      sprite("Lilina", [onstage(block("scene_leave", {}, { TARGET: "_self_" }))], { onStage: false })], [shared("x")]);
    const ended = [];
    vm.onEnd = (s) => ended.push(s.id);
    vm.greenFlag(); run(vm);
    assert.equal(clones(vm, "Lilina").length, 0);
    assert.deepEqual(ended, ["Lilina"]);
    if (mode === "stop") vm.stopAll(); else run(vm, 3);
    assert.equal(value(vm, "x"), mode === "read" ? NaN : 0);
    assert.deepEqual(ended, ["Lilina"]); assert.equal(vm.told.length,+(mode==="read"));
  }
});

test("two births reopen with three wires; a missing or shared output id cannot silently rewire them", () => {
  const p = parseProject(writeProject(twoBirths())), [hammer, lilina] = p.sprites;
  const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, mask])));
  vm.greenFlag(); run(vm);
  const all = value(vm, "all").items;
  assert.deepEqual(all.map((a) => [vm.whoIs(a).x, vm.whoIs(a).own.get("B")]), [[-96, 7], [96, 8]]);
  assert.deepEqual(value(vm, "team").items, [all[0]]);
  assert.equal(clones(vm, lilina.id).length, 2);
  const [first, second] = [...walkBlocks(hammer.scripts.blocks)].filter((b) => b.type.startsWith("control_clone"));
  second.extraState = first.extraState;
  assert.throws(() => parseProject(writeProject(p)), /same id/);
  delete second.extraState;
  assert.throws(() => parseProject(writeProject(p)), /outputs have no ids/);
});

test("two births: removing a registration from the first list keeps the other wire and both actors", () => {
  const p = twoBirths(), [hammer, lilina] = p.sprites;
  let last = hammer.scripts.blocks.find((b) => b.type === "event_onstage");
  while (last.next) last = last.next.block;
  const removeFirst = when(block("op_equals", { A: out("entry"), B: out("first") }), block("list_removecurrent", { ITEM: out("entry") }));
  last.next = { block: { ...block("control_foreach", { LIST: get("all"), DO: removeFirst }, { INDEX: "它", PACE: "none" }), extraState: { index: "entry" } } };
  const vm = new Vm(parseProject(writeProject(p)), new Map(p.costumes.map((c) => [c.id, mask])));
  vm.greenFlag(); run(vm);
  assert.equal(clones(vm, lilina.id).length, 2);
  assert.deepEqual(value(vm, "all").items.map((a) => vm.whoIs(a).own.get("B")), [8]);
  assert.deepEqual(value(vm, "team").items.map((a) => vm.whoIs(a).own.get("B")), [7]);
});
