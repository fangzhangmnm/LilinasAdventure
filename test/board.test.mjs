// What one sprite or clone has, read and written by hand; the blocks that take a variable in a socket; boards in a file. created 2026-12-29 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { GIVE, importsOf, parseProject, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { Vm } from "../src/vm.ts";
import { listen } from "./told.mjs";

let made = 0;
const num = (NUM) => block("la_number", {}, { NUM }), text = (TEXT) => block("la_text", {}, { TEXT }), typed = (TEXT) => block("la_birthvalue", {}, { TEXT });
const block = (type, inputs = {}, fields = {}) => ({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? num(v) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const onstage = (...bs) => stack(block("event_onstage"), ...bs), key = (KEY, ...bs) => stack(block("event_key", {}, { KEY }), ...bs);
const name = (id) => block("data_get", {}, { VAR: { id } });
const set = (id, VALUE) => block("data_setcell", { ...(id ? { CELL: name(id) } : {}), VALUE }), add = (id, VALUE) => block("data_changecell", { ...(id ? { CELL: name(id) } : {}), VALUE });
const show = (id) => block("data_showcell", { CELL: name(id) }), hide = (id) => block("data_hidecell", { CELL: name(id) });
const clone = (hp) => block("control_clone", { [GIVE + "hp"]: typed(String(hp)) }, { TARGET: "_self_" });
const when = (COND, ...DO) => block("control_if", { COND, DO: stack(...DO) }), equals = (A, B) => block("op_equals", { A, B });

const hpHat = (...spawn) => stack({ ...block("event_onstage", {}, { BIRTH_hp: "初始血量" }), extraState: { birth: ["hp"] } },
  when(block("actor_isclone"), set("hp", { ...block("op_index"), extraState: { index: "hp" } })),
  when(equals(name("hp"), text("10")), ...spawn));

const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
const sprite = (id, blocks = [], more = {}) => ({ id, name: id, kind: "sprite", parentId: "S", onStage: true, costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks }, ...more });
const own = (id, spriteId, value = 0, more = {}) => ({ id, name: id, value, shown: false, spriteId, ...more });
function make(cast, variables) {
  const sprites = [...cast, sprite("S", [], { kind: "scene", parentId: null, visible: false, camera: { x: 0, y: 0, zoom: 100, angle: 0 } }), sprite("Q", [], { kind: "app", parentId: null, visible: false })];
  const vm = new Vm({ sprites, variables, messages: [], messagesShown: true, sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }, new Map([["c1", mask]]), () => 0.5, { play: () => ({ done: true, set() {}, stop() {} }) });
  vm.told = []; listen(vm, vm.told);
  return vm;
}
const run = (vm, ticks = 1) => { for (let i = 0; i < ticks; i++) vm.tick(); };
const clones = (vm, id) => vm.sprites.filter((s) => s.clone && s.id === id);

// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
test("a captured read follows its cell through edits, never another owner, declaration or game", () => {
  const scene = () => make([sprite("A"), sprite("B")], [
    own("hp", "A", 5), own("other", "B", 5, { name: "hp" }), own("score", null, 5), own("base", "A", 5, { constant: true }),
  ]);
  const vm = scene(), a = vm.sprite("A"), b = vm.sprite("B"), other = scene();
  const spawn = () => { vm.runLoose("A", block("control_clone", {}, { TARGET: "_self_" })); run(vm); return clones(vm, "A").at(-1); };
  const seven = spawn(), eight = spawn(), hp = vm.variables.get("hp"), base = vm.variables.get("base");
  const read = vm.captureCell(seven, "hp"), shared = vm.captureCell(seven, "score"), fixed = vm.captureCell(seven, "base");
  assert.equal(vm.captureCell(b, "hp"), undefined);
  assert.equal(vm.captureCell(b, "base"), undefined);
  assert.equal(vm.captureCell(a, "gone"), undefined);
  assert.equal(vm.captureCell(other.sprite("A"), "hp"), undefined);
  assert.notEqual(other.captureCell(other.sprite("A"), "score"), shared);
  assert.equal(vm.captureCell(b, "score"), shared);
  assert.equal(vm.captureCell(eight, "base"), fixed);
  assert.notEqual(vm.captureCell(eight, "hp"), read);
  assert.notEqual(vm.captureCell(a, "hp"), read);
  hp.name = "renamed";
  vm.setValueIn(seven, hp, 3); vm.setValueIn(a, base, 9);
  assert.equal(vm.captureCell(seven, "hp"), read);
  assert.deepEqual([read.read(), fixed.read(), vm.valueIn(eight, hp)], [3, 9, 5]);
  vm.stopAll(); assert.equal(read.read(),3); vm.remove(seven);
  assert.equal(read.read(), undefined);
  assert.equal(vm.captureCell(seven, "hp"), undefined);
  assert.notEqual(spawn().born, seven.born);
  assert.equal(read.read(), undefined);
  assert.equal(shared.read(), 5); assert.equal(fixed.read(), 9);
  vm.dropVariable("score"); vm.setVariable(own("score", null, 42));
  assert.equal(shared.read(), undefined);
  assert.equal(vm.captureCell(b, "score").read(), 42);
});

test("using another sprite's private declaration as my own never creates a spurious cell", () => {
  const vm = make([sprite("A"), sprite("B")], [own("hp", "A", 5)]);
  vm.runLoose("B", set("hp", 99)); run(vm);
  assert.equal(vm.sprite("B").own.has("hp"), false);
  assert.equal(vm.told.length, 1);
  assert.equal(vm.valueOf(vm.variables.get("hp")), 5);
});

test("a borrowed cell follows the existing actor holds, including replacement of the last holder", () => {
  const vm = make([sprite("A")], [own("hp", "A", 5), own("keep", null, 0)]), a = vm.sprite("A");
  vm.runLoose("A", block("control_clone", {}, { TARGET: "_self_" })); run(vm);
  const [s] = clones(vm, "A"), hp = vm.captureCell(s, "hp"), ended = [];
  vm.onEnd = actor => ended.push(actor);
  const actor = vm.report("A", block("actor_me"), s);
  vm.setValueIn(a, vm.variables.get("keep"), actor);
  vm.stopAll();
  vm.setVariable(own("keep", null, actor));
  assert.equal(hp.read(), 5); assert.deepEqual(ended, []);
  vm.dropVariable("keep"); assert.equal(hp.read(),5); vm.remove(s);
  assert.equal(hp.read(), undefined); assert.deepEqual(ended, [s]);
});

test("each has its own: the sprite 10, its clones 7 and 4; changed by hand one at a time, and only the sprite itself is saved", () => {
  const vm = make([sprite("A", [hpHat(clone(7), clone(4))])], [own("hp", "A", 10), own("all", null, 1)]);
  vm.greenFlag(); run(vm);
  const hp = vm.variables.get("hp"), a = vm.sprite("A"), [seven, four] = clones(vm, "A").sort((p, q) => p.born - q.born);
  assert.deepEqual([vm.valueIn(a, hp), vm.valueIn(seven, hp), vm.valueIn(four, hp)].map(Number), [10, 7, 4]);
  assert.deepEqual([a.born, seven.born, four.born], [undefined, 1, 2], "clones are counted as they are made");
  vm.setValueIn(seven, hp, 6);
  assert.deepEqual([vm.valueIn(a, hp), vm.valueIn(seven, hp), vm.valueIn(four, hp)].map(Number), [10, 6, 4], "the other two are as they were");
  vm.setValueIn(a, hp, 12);
  assert.deepEqual([vm.valueIn(a, hp), vm.valueIn(seven, hp), vm.valueIn(four, hp)].map(Number), [12, 6, 4], "those that are born do not follow the sprite");
  assert.equal(vm.valueOf(hp), 12); assert.deepEqual(vm.state().variables.map((v) => v.value), [12, 1], "nothing of a clone is saved");
  const all = vm.variables.get("all");
  vm.setValueIn(seven, all, 5); assert.equal(vm.valueIn(a, all), 5, "a shared one is the same for everybody");
  assert.ok(vm.has(seven)); vm.stopAll(); assert.ok(vm.has(seven) && vm.has(a));
  vm.greenFlag(); run(vm); assert.deepEqual(clones(vm, "A").map((c) => c.born).sort(), [], "at 12 it makes none");
  vm.setValueIn(a, hp, 10); vm.greenFlag(); run(vm); assert.deepEqual(clones(vm, "A").map((c) => c.born).sort(), [3, 4], "display numbers continue from 1 again");
});

test("set, change, show and hide do it to the variable in their socket, each in whoever runs them", () => {
  const vm = make([sprite("A", [hpHat(clone(7)), key("a", set("hp", text("3")), add("hp", 2), add("all", 1), show("hp")), key("b", hide("hp"))])], [own("hp", "A", 10), own("all", null, 0)]);
  vm.greenFlag(); run(vm);
  const hp = vm.variables.get("hp"), all = vm.variables.get("all"), a = vm.sprite("A"), [c] = clones(vm, "A");
  vm.setValueIn(c, hp, 100);
  vm.keyDown("a"); run(vm); vm.keyUp("a");
  assert.deepEqual([vm.valueIn(a, hp), vm.valueIn(c, hp), all.value, hp.shown], [5, 5, 2, true], "both ran it, each on its own; the shared one was added to twice");
  vm.keyDown("b"); run(vm); assert.equal(hp.shown, false);
  assert.deepEqual(vm.told, []);
});

test("nothing in the socket: nothing is done, and it is said once", () => {
  const vm = make([sprite("A", [key("a", set(null, text("3")), add(null, 1))])], [own("hp", "A", 10)]);
  vm.keyDown("a"); run(vm); vm.keyUp("a"); vm.keyDown("a"); run(vm);
  assert.equal(vm.valueOf(vm.variables.get("hp")), 10); assert.equal(vm.told.length, 2, "once for each block"); assert.match(vm.told[0], /槽里没有变量/);
});

test("a board on its own runs nothing", () => {
  const vm = make([sprite("A", [{ type: "data_board", id: "B", fields: { TITLE: "x" }, extraState: { cells: ["hp"] } }])], [own("hp", "A", 10)]);
  vm.greenFlag(); vm.toggleStack("A", "B"); run(vm, 3);
  assert.equal(vm.valueOf(vm.variables.get("hp")), 10); assert.deepEqual(vm.told, []);
});

test("boards and sockets in a file: kept as written, and what is not a sprite's own, on two boards, or on none, no name in a socket, and the name of a variable that is not there, is refused", () => {
  const p = newProject(), [a, b] = p.sprites, file = (change) => { const q = structuredClone(p); change(q, q.sprites[0].scripts.blocks); return writeProject(q); };
  p.variables = [own("hp", a.id, 10), own("mp", a.id, 2), own("theirs", b.id), own("all", null)];
  a.scripts.blocks = [
    { type: "data_board", id: "B", x: 10, y: 10, fields: { TITLE: "战斗" }, extraState: { cells: ["hp", "mp"] } }, { type: "data_board", id: "E", x: 10, y: 200, fields: { TITLE: "战斗" } },
    { type: "data_setcell", id: "s", x: 300, y: 10, inputs: { CELL: { block: { type: "data_get", id: "n", fields: { VAR: { id: "hp" } } } }, VALUE: { shadow: { type: "la_text", id: "t", fields: { TEXT: "1" } } } } },
    { type: "data_changecell", id: "c", x: 300, y: 100, inputs: { VALUE: { shadow: { type: "la_number", id: "u", fields: { NUM: 1 } } } } },
  ];
  b.scripts.blocks = [{ type: "data_board", id: "T", extraState: { cells: ["theirs"] } }];
  const back = parseProject(writeProject(p), new Set(["data_board", "data_setcell", "data_changecell", "data_get", "la_text", "la_number"]));
  assert.deepEqual(back.sprites[0].scripts.blocks, a.scripts.blocks, "two boards may be called the same, one may be empty, and a socket too");
  const known = new Set(["data_board", "data_setcell", "data_changecell", "data_get", "la_text", "la_number", "motion_x"]), refused = (change, why) => assert.throws(() => parseProject(file(change), known), why);
  refused((q, blocks) => { blocks[0].extraState.cells = ["hp", "theirs"]; }, /not its own/);
  refused((q, blocks) => { blocks[0].extraState.cells = ["hp", "all"]; }, /not its own/);
  refused((q, blocks) => { blocks[0].extraState.cells = ["hp", "gone"]; }, /not its own/);
  refused((q, blocks) => { blocks[1].extraState = { cells: ["mp"] }; }, /on two boards/);
  refused((q, blocks) => { blocks[0].extraState.cells = ["hp"]; }, /on no board: mp/);
  for (const id of ["gone", "theirs"]) refused((q, blocks) => { blocks[2].inputs.CELL.block.fields.VAR.id = id; }, /names a variable it does not have/);
  refused((q, blocks) => { blocks.push({ type: "data_set", id: "o", fields: { VAR: { id: "hp" } } }); }, /data_set/);
  refused((q, blocks) => { blocks[0].extraState = { cells: "hp" }; }, /cells/);
  refused((q, blocks) => { blocks[0].extraState.width = 0; }, /width/);
  refused((q, blocks) => { blocks[0].inputs = { ADD: { block: { type: "data_get", id: "z", fields: { VAR: { id: "mp" } } } } }; }, /plugged into/);
  refused((q, blocks) => { blocks[2].inputs.CELL = { block: { type: "motion_x", id: "z" } }; }, /does not name a variable/);
  refused((q, blocks) => { blocks[2].inputs.CELL = { shadow: { type: "data_get", id: "z", fields: { VAR: { id: "hp" } } } }; }, /does not name a variable/);
});

// ---- constants (2026-12-29, Claude Code) ----
const constant = (id, spriteId, value) => ({ id, name: id, value, shown: false, spriteId, constant: true });
const reads = (id) => block("data_constant", {}, { VAR: { id } });

test("a constant is one number for the sprite and its clones, read anew each time; what was set from it stays as it was set", () => {
  const vm = make([sprite("A", [hpHat(clone(7), clone(4)), key("a", when(equals(name("hp"), text("7")), set("hp", reads("base"))))])], [own("hp", "A", 10), constant("base", "A", 10)]);
  vm.greenFlag(); run(vm);
  const hp = vm.variables.get("hp"), base = vm.variables.get("base"), a = vm.sprite("A"), [seven, four] = clones(vm, "A").sort((p, q) => p.born - q.born);
  const now = () => [[seven, base], [four, base], [seven, hp], [four, hp]].map(([s, v]) => Number(vm.valueIn(s, v)));
  vm.setValueIn(four, base, 12); assert.deepEqual(now(), [12, 12, 7, 4]); assert.equal(vm.valueIn(a, base), 12);
  vm.keyDown("a"); run(vm); vm.keyUp("a"); assert.deepEqual(now(), [12, 12, 12, 4]);
  vm.setValueIn(a, base, 15); assert.deepEqual(now(), [15, 15, 12, 4]);
  assert.equal(vm.state().variables.find((v) => v.id === "base").value, 15, "and that is what is saved");
  vm.stopAll(); vm.greenFlag(); run(vm); assert.equal(vm.valueOf(base), 15, "a new game does not put it back");
  assert.deepEqual(vm.told, []);
});

test("no script changes a constant, whatever names it", () => {
  const vm = make([sprite("A", [key("a", set("base", text("3")), add("base", 2), show("base"))])], [constant("base", "A", 10)]), base = vm.variables.get("base");
  vm.keyDown("a"); run(vm);
  assert.deepEqual([base.value, base.shown], [10, false]); assert.equal(vm.told.length, 3); assert.match(vm.told[0], /常量/);
});

test("constants in a file: kept as written; not a number, shared, shown, on a board of variables, on none, or named by the wrong block, is refused", () => {
  const p = newProject(), [a, b] = p.sprites, known = new Set(["data_board", "data_constantboard", "data_get", "data_constant", "data_setcell"]);
  p.variables = [own("hp", a.id, 7), constant("base", a.id, 10), { ...constant("theirs", b.id, 3), name: "base" }];
  a.scripts.blocks = [
    { type: "data_board", id: "B", extraState: { cells: ["hp"] } }, { type: "data_constantboard", id: "C", fields: { TITLE: "" }, extraState: { cells: ["base"] } },
    { type: "data_setcell", id: "s", inputs: { CELL: { block: { type: "data_get", id: "n", fields: { VAR: { id: "hp" } } } }, VALUE: { block: { type: "data_constant", id: "r", fields: { VAR: { id: "base" } } } } } },
  ];
  b.scripts.blocks = [{ type: "data_constantboard", id: "T", extraState: { cells: ["theirs"] } }];
  const back = parseProject(writeProject(p), known);
  assert.deepEqual([back.variables, back.sprites[0].scripts.blocks], [p.variables, a.scripts.blocks]);
  const refused = (change, why) => { const q = structuredClone(p); change(q, q.sprites[0].scripts.blocks); assert.throws(() => parseProject(writeProject(q), known), why); };
  refused((q) => { q.variables[1].value = "10"; }, /not a number/);
  refused((q) => { q.variables[1].shown = true; }, /shared, shown/);
  refused((q) => { q.variables[1].spriteId = null; }, /shared, shown/);
  refused((q) => { q.variables[1].constant = "yes"; }, /constant is not true/);
  refused((q, blocks) => { blocks[0].extraState.cells = ["hp", "base"]; delete blocks[1].extraState; }, /constant on a board of variables/);
  refused((q, blocks) => { delete blocks[1].extraState; }, /on no board: base/);
  refused((q, blocks) => { blocks[2].inputs.CELL.block.fields.VAR.id = "base"; }, /names a variable it does not have/);
  refused((q, blocks) => { blocks[2].inputs.CELL.block = blocks[2].inputs.VALUE.block; }, /does not name a variable/);
  refused((q, blocks) => { blocks[2].inputs.VALUE.block.fields.VAR.id = "theirs"; }, /names a variable it does not have/);
});

// ---- shared variables are imported (2026-12-29, Claude Code) ----
test("imports in a file: kept with nothing wired to them; a shared variable that is used and not imported, one imported twice, one that is not there or not shared, is refused", () => {
  const p = newProject(), [a, b] = p.sprites, director = p.sprites.find((s) => s.kind === "app"), known = new Set(["data_board", "data_importboard", "data_get", "data_setcell", "la_number"]);
  const board = (id, ...cells) => ({ type: "data_importboard", id, fields: { TITLE: "" }, extraState: { cells } });
  p.variables = [own("combo", null), own("score", null, 3), own("volume", null), own("hp", a.id, 7)];
  a.scripts.blocks = [board("I", "score", "combo"), { type: "data_board", id: "B", extraState: { cells: ["hp"] } }, { type: "data_get", id: "n", fields: { VAR: { id: "score" } } }];
  b.scripts.blocks = [board("J", "combo")]; director.scripts.blocks = [board("K", "volume")];
  const back = parseProject(writeProject(p), known);
  assert.deepEqual(back.sprites.map((s) => s.scripts.blocks), p.sprites.map((s) => s.scripts.blocks));
  assert.deepEqual(back.sprites.filter((s) => importsOf(s.scripts.blocks).has("combo")).map((s) => s.id), [a.id, b.id], "who depends on it is read off the boards, and no block uses it");
  const refused = (change, why) => { const q = structuredClone(p); change(q, q.sprites[0].scripts.blocks); assert.throws(() => parseProject(writeProject(q), known), why); };
  refused((q, blocks) => { blocks[2].fields.VAR.id = "volume"; }, /volume.*没有导入/);
  refused((q, blocks) => { blocks.splice(0, 1); }, /score.*没有导入/);
  refused((q, blocks) => { blocks.push(board("L", "combo")); }, /twice/);
  refused((q, blocks) => { blocks[0].extraState.cells.push("gone"); }, /not a shared one/);
  refused((q, blocks) => { blocks[0].extraState.cells.push("hp"); }, /not a shared one/);
  refused((q) => { q.variables.shift(); }, /not a shared one/);
  refused((q, blocks) => { blocks[1].extraState.cells.push("score"); }, /not its own/);
});

test("an import runs nothing, and all who import a variable have the same one", () => {
  const board = { type: "data_importboard", id: "I", extraState: { cells: ["n"] } };
  const vm = make([sprite("A", [board, key("a", add("n", 2))]), sprite("B", [board, key("b", add("n", 5))])], [own("n", null, 1)]);
  vm.toggleStack("A", "I"); vm.keyDown("a"); vm.keyDown("b"); run(vm);
  assert.equal(vm.valueOf(vm.variables.get("n")), 8); assert.deepEqual(vm.told, []);
});
