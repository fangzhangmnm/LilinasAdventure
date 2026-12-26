// What the blocks do, without a browser. created 2026-12-25 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { bounds, hit, makeMask, overlaps, toStage } from "../src/geometry.ts";
import { FORMAT, FORMAT_VERSION, parseProject, writeProject } from "../src/project.ts";
import { Vm } from "../src/vm.ts";

let made = 0;
const block = (type, inputs = {}, fields = {}) => ({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : typeof v === "string" ? block("la_text", {}, { TEXT: v }) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const flag = (...bs) => stack(block("event_flag"), ...bs);
const full = makeMask(32, 32, new Uint8Array(1024).fill(1), "right"); // 96 x 96 stage units
const sprite = (id, x, blocks, more = {}) => ({ id, name: id, costumeIds: ["c1", "c2"], costumeId: "c1", x, y: 0, direction: 90, rotationStyle: "left-right", size: 100, visible: true, scripts: { languageVersion: 0, blocks }, ...more });
const make = (a, b = [], variables = [], random) => new Vm([sprite("A", 0, a), sprite("B", 150, b)], variables, new Map([["c1", full], ["c2", full]]), random);
const run = (vm, ticks) => { for (let i = 0; i < ticks; i++) vm.tick(); };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
const v1 = { id: "v1", name: "score", value: 0, shown: true };
const get = () => block("data_get", {}, { VAR: { id: "v1" } });
const change = (n) => block("data_change", { VALUE: n }, { VAR: { id: "v1" } });

test("directions: 90 is right, 0 is up, turning right is clockwise", () => {
  const vm = make([flag(block("motion_move", { STEPS: 10 }), block("motion_turnleft", { DEGREES: 90 }), block("motion_move", { STEPS: 20 }))]);
  vm.greenFlag(); vm.tick();
  const a = vm.sprite("A");
  near(a.x, 10); near(a.y, 20); assert.equal(a.direction, 0);
  assert.equal(vm.running, false);
});

test("a loop goes round once per tick and then the script goes on", () => {
  const vm = make([flag(block("control_repeat", { TIMES: 3, DO: block("motion_changex", { DX: 5 }) }), block("motion_sety", { Y: 7 }))]);
  vm.greenFlag();
  assert.equal(vm.tick(), true); assert.equal(vm.sprite("A").x, 5);
  run(vm, 1); assert.equal(vm.sprite("A").x, 10); assert.equal(vm.sprite("A").y, 0);
  run(vm, 2); assert.equal(vm.sprite("A").x, 15); assert.equal(vm.sprite("A").y, 7);
  assert.equal(vm.running, false); assert.equal(vm.tick(), false);
});

test("forever runs until stop; the flag restarts instead of doubling", () => {
  const vm = make([flag(block("control_forever", { DO: block("motion_changex", { DX: 1 }) }))]);
  vm.greenFlag(); run(vm, 5); vm.greenFlag(); run(vm, 5);
  assert.equal(vm.sprite("A").x, 10);
  vm.stopAll(); run(vm, 5);
  assert.equal(vm.sprite("A").x, 10);
});

test("editing a script changes what is already running", () => {
  const inner = block("motion_changex", { DX: 1 });
  const program = [flag(block("control_forever", { DO: inner }))];
  const vm = make(program);
  vm.greenFlag(); run(vm, 3);
  inner.inputs.DX.block.fields.NUM = 10;
  vm.setScripts("A", structuredClone(program)); run(vm, 2);
  assert.equal(vm.sprite("A").x, 23);
  vm.setScripts("A", []); run(vm, 2);
  assert.equal(vm.running, false, "taking the blocks away ends the script");
});

test("waiting and gliding take seconds", () => {
  const vm = make([flag(block("motion_glide", { SECS: 1, X: 30, Y: -60 }), block("control_wait", { SECS: 0.5 }), block("looks_hide"))]);
  vm.greenFlag(); run(vm, 16);
  near(vm.sprite("A").x, 15);
  run(vm, 15); near(vm.sprite("A").x, 30); near(vm.sprite("A").y, -60);
  run(vm, 13); assert.equal(vm.sprite("A").visible, true);
  run(vm, 2); assert.equal(vm.sprite("A").visible, false);
});

test("a held key repeats after a moment, and a running script is not restarted by its key", () => {
  const vm = make([stack(block("event_key", {}, { KEY: "right" }), block("motion_changex", { DX: 1 }))]);
  vm.keyDown("right"); vm.keyDown("right"); run(vm, 1);
  assert.equal(vm.sprite("A").x, 1);
  run(vm, 11); assert.equal(vm.sprite("A").x, 1);
  run(vm, 5); assert.equal(vm.sprite("A").x, 6);
  vm.keyUp("right"); run(vm, 5); assert.equal(vm.sprite("A").x, 6);
});

test("touching: the other sprite by pixels, the edge, and not when hidden", () => {
  const touch = (t) => block("sensing_touching", {}, { TARGET: t });
  const vm = make([]);
  assert.equal(vm.report("A", touch("B")), false);
  vm.sprite("A").x = 60;
  assert.equal(vm.report("A", touch("B")), true);
  vm.sprite("B").visible = false;
  assert.equal(vm.report("A", touch("B")), false);
  assert.equal(vm.report("A", touch("_edge_")), false);
  vm.sprite("A").x = 200;
  assert.equal(vm.report("A", touch("_edge_")), true);
  // two L shapes whose boxes overlap but whose pixels do not
  const corner = makeMask(4, 4, Uint8Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1]), "right");
  const pose = { x: 0, y: 0, direction: 90, size: 100, rotationStyle: "none" };
  const dot = makeMask(4, 4, Uint8Array.from([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]), "right");
  assert.equal(overlaps(pose, corner, pose, dot), false);
  assert.equal(overlaps(pose, corner, { ...pose, x: -6 }, dot), true);
});

test("at direction 90 every costume looks right in every rotation style, whichever way it was drawn", () => {
  const nose = { left: Uint8Array.from([1, 0, 0, 0]), right: Uint8Array.from([0, 1, 0, 0]) }; // 2 x 2, one pixel in front, at the top
  for (const faces of ["left", "right"]) {
    const c = makeMask(2, 2, nose[faces], faces), px = faces === "left" ? 0.5 : 1.5;
    const at = (rotationStyle, direction) => {
      const p = { x: 0, y: 0, direction, size: 200, rotationStyle }, q = toStage(p, c, px, 0.5);
      assert.ok(hit(p, c, q.x, q.y), "drawn and touched in the same place");
      return [Math.round(q.x), Math.round(q.y)];
    };
    for (const style of ["left-right", "all", "none"]) assert.deepEqual(at(style, 90), [3, 3], `${faces} ${style}`);
    assert.deepEqual(at("left-right", -90), [-3, 3]);
    assert.deepEqual(at("all", 0), [-3, 3]);
    assert.deepEqual(at("none", -90), [3, 3]);
  }
});

test("bouncing turns round at the edge and stays on the stage", () => {
  const vm = make([flag(block("control_forever", { DO: stack(block("motion_move", { STEPS: 40 }), block("motion_bounce")) }))]);
  vm.greenFlag();
  for (let i = 0; i < 40; i++) { vm.tick(); const b = bounds(vm.sprite("A"), full); assert.ok(b.left >= -240.001 && b.right <= 240.001); }
  assert.ok([90, -90].includes(Math.round(vm.sprite("A").direction)));
});

test("a sprite cannot be lost off the stage", () => {
  const vm = make([flag(block("motion_goto", { X: 9999, Y: -9999 }))]);
  vm.greenFlag(); vm.tick();
  const b = bounds(vm.sprite("A"), full);
  near(b.left, 240 - 16); near(b.top, -180 + 16);
});

test("variables are shared, saying and comparing work, division by zero does not stop anything", () => {
  const vm = make(
    [flag(change(2), block("looks_say", { TEXT: block("op_join", { A: "score ", B: get() }) }))],
    [flag(block("control_waituntil", { COND: block("op_gt", { A: get(), B: 1 }) }), change(10))], [v1]);
  vm.greenFlag(); run(vm, 2);
  assert.equal(vm.variables.get("v1").value, 12);
  assert.equal(vm.sprite("A").bubble, "score 2");
  assert.equal(vm.report("A", block("op_divide", { A: 1, B: 0 })), Infinity);
  assert.equal(vm.report("A", block("op_equals", { A: "10", B: 10 })), true);
  assert.equal(vm.report("A", block("op_lt", { A: "9", B: "10" })), true);
  assert.equal(vm.report("A", block("op_mod", { A: -1, B: 5 })), 4);
});

test("random is inclusive; stop this script; stop all from inside a script", () => {
  const roll = block("op_random", { A: 1, B: 6 });
  assert.equal(make([], [], [], () => 0).report("A", roll), 1);
  assert.equal(make([], [], [], () => 0.999).report("A", roll), 6);
  const one = make([flag(block("control_stop", {}, { WHAT: "this" }), block("motion_changex", { DX: 5 }))], [flag(block("control_wait", { SECS: 1 }), block("motion_changex", { DX: 5 }))]);
  one.greenFlag(); run(one, 40);
  assert.equal(one.sprite("A").x, 0); assert.equal(one.sprite("B").x, 155);
  const all = make([flag(block("control_stop", {}, { WHAT: "all" }))], [flag(block("control_wait", { SECS: 1 }), block("motion_changex", { DX: 5 }))]);
  all.greenFlag(); run(all, 40);
  assert.equal(all.sprite("B").x, 150); assert.equal(all.running, false);
});

test("costumes and clicks", () => {
  const vm = make([stack(block("event_click"), block("looks_nextcostume"))]);
  vm.clickSprite("A"); vm.tick(); assert.equal(vm.sprite("A").costumeId, "c2");
  vm.clickSprite("A"); vm.tick(); assert.equal(vm.sprite("A").costumeId, "c1");
  vm.clickSprite("B"); vm.tick(); assert.equal(vm.sprite("A").costumeId, "c1");
});

test("project files: round trip, and a clear refusal for what cannot be read", () => {
  const png = "data:image/png;base64,AAAA";
  const p = {
    format: FORMAT, formatVersion: FORMAT_VERSION,
    costumes: [{ id: "c1", name: "one", png, faces: "left" }, { id: "c2", name: "two", png, faces: "right" }],
    sprites: [sprite("A", 0, [flag(change(1))])], variables: [v1],
  };
  const known = new Set(["event_flag", "data_change", "la_number"]);
  const text = writeProject(p);
  assert.deepEqual(parseProject(text, known), JSON.parse(text));
  const refused = (edit, why) => { const q = structuredClone(p); edit(q); assert.throws(() => parseProject(JSON.stringify(q), known), why); };
  refused((q) => { q.formatVersion = "2.0.0"; }, /format 2\.0\.0/);
  refused((q) => { q.sprites[0].costumeId = "gone"; }, /not in the file/);
  refused((q) => { q.sprites[0].scripts.blocks[0].type = "future_block"; }, /future_block/);
  refused((q) => { q.sprites[0].x = null; }, /x is not a number/);
  assert.throws(() => parseProject("{", known), /JSON/);
  assert.throws(() => parseProject('{"a":1}', known), /not a Lilina/);
});

test("infinite and undefined numbers do not spoil a sprite or a file", () => {
  const endless = () => block("op_divide", { A: 1, B: 0 }), nothing = () => block("op_divide", { A: 0, B: 0 });
  const vm = make([flag(
    block("motion_point", { DIRECTION: 0 }), block("motion_move", { STEPS: endless() }), block("motion_turnright", { DEGREES: endless() }),
    block("motion_goto", { X: nothing(), Y: endless() }), block("looks_setsize", { SIZE: endless() }), block("data_set", { VALUE: endless() }, { VAR: { id: "v1" } }))], [], [v1]);
  vm.greenFlag(); vm.tick();
  const { x, y, direction, size } = vm.sprite("A");
  for (const n of [x, y, direction, size]) assert.ok(Number.isFinite(n));
  const back = JSON.parse(writeProject({ costumes: [], sprites: [], variables: [...vm.variables.values()] }));
  assert.equal(back.variables[0].value, "Infinity");
  assert.equal(make([], [], back.variables).report("A", block("op_gt", { A: get(), B: 5 })), true);
});
