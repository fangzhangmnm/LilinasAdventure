// What one sprite or clone has, read and written by hand; the blocks that take a variable in a socket; boards in a file. created 2026-12-29 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { GIVE, parseProject, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { Vm } from "../src/vm.ts";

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

const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
const sprite = (id, blocks = [], more = {}) => ({ id, name: id, kind: "sprite", parentId: "S", onStage: true, costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks }, ...more });
const own = (id, spriteId, value = 0, more = {}) => ({ id, name: id, value, shown: false, spriteId, ...more });
function make(cast, variables) {
  const sprites = [...cast, sprite("S", [], { kind: "scene", parentId: null, visible: false, camera: { x: 0, y: 0 } }), sprite("Q", [], { kind: "app", parentId: null, visible: false })];
  const vm = new Vm({ sprites, variables, messages: [], messagesShown: true, sounds: [], framesPerSecond: 30 }, new Map([["c1", mask]]), () => 0.5, { play: () => ({ done: true, set() {}, stop() {} }) });
  vm.told = []; vm.onWarning = (w) => vm.told.push(w.text);
  return vm;
}
const run = (vm, ticks = 1) => { for (let i = 0; i < ticks; i++) vm.tick(); };
const clones = (vm, id) => vm.sprites.filter((s) => s.clone && s.id === id);

test("each has its own: the sprite 10, its clones 7 and 4; changed by hand one at a time, and only the sprite itself is saved", () => {
  const vm = make([sprite("A", [onstage(when(equals(name("hp"), text("10")), clone(7), clone(4)))])], [own("hp", "A", 10, { atBirth: true }), own("all", null, 1)]);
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
  assert.ok(vm.has(seven)); vm.stopAll(); assert.ok(!vm.has(seven) && vm.has(a), "a clone goes when everything stops");
  vm.greenFlag(); run(vm); assert.deepEqual(clones(vm, "A").map((c) => c.born).sort(), [], "at 12 it makes none");
  vm.setValueIn(a, hp, 10); vm.greenFlag(); run(vm); assert.deepEqual(clones(vm, "A").map((c) => c.born).sort(), [1, 2], "and they are counted from 1 again");
});

test("set, change, show and hide do it to the variable in their socket, each in whoever runs them", () => {
  const vm = make([sprite("A", [onstage(when(equals(name("hp"), text("10")), clone(7))), key("a", set("hp", text("3")), add("hp", 2), add("all", 1), show("hp")), key("b", hide("hp"))])], [own("hp", "A", 10, { atBirth: true }), own("all", null, 0)]);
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
