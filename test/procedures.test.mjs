// Custom blocks, without a browser. The rules are those of scratch-vm (scratch3_procedures.js, sequencer.js). created 2026-12-26 by Claude Code
import { withBorn } from "./born.mjs";
import { paced } from "./paced.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { checkProcedures, renewProcedures } from "../src/procedures.ts";
import { walkBlocks } from "../src/project.ts";
import { Vm } from "../src/vm.ts";
import { doodleJump } from "./doodle-jump.mjs";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

let made = 0;
const block = (type, inputs = {}, fields = {}, extraState) => paced({ type, id: `b${made++}`, fields, ...(extraState ? { extraState } : {}), inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : typeof v === "string" ? block("la_text", {}, { TEXT: v }) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const flag = (...bs) => stack(block("event_onstage"), ...bs);
/** define("jump", { high: "value" }, ...body); parameters are called P_high */
const define = (id, params, ...body) => stack(block("procedures_definition", {}, {}, { id, parts: [{ text: id }, ...Object.entries(params).map(([name, kind]) => ({ param: `P_${name}`, name, kind }))] }), ...body);
const call = (procedure, args = {}) => block("procedures_call", Object.fromEntries(Object.entries(args).map(([k, v]) => [`ARG_P_${k}`, v])), {}, { procedure });
const tail = (procedure, args) => ({ ...call(procedure, args), type: "procedures_tailcall" });
const param = (name) => block("argument_reporter_string_number", {}, {}, { param: `P_${name}` });
const flagged = (name) => block("argument_reporter_boolean", {}, {}, { param: `P_${name}` });
const dx = (DX) => block("motion_changex", { DX }), dy = (DY) => block("motion_changey", { DY });
const stop = (WHAT = "this") => block("control_stop", {}, { WHAT });
const repeat = (TIMES, DO) => block("control_repeat", { TIMES, DO }), atOnce = (type, inputs) => block(type, inputs, { PACE: "none" });
const V = { VAR: { id: "v1" } }, get = () => block("data_get", {}, V), set = (VALUE) => block("data_setcell", { CELL: get(), VALUE }), change = (VALUE) => block("data_changecell", { CELL: get(), VALUE });

const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
const sprite = (id, blocks) => ({ id, name: id, costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks } });
function make(a, b = []) {
  const vm = new Vm(withBorn({ ...oneScene(sprite("A", a), sprite("B", b)), variables: [{ id: "v1", name: "v", value: 0, shown: true, spriteId: null }], messages: [{ id: "m1", name: "go" }], sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }), new Map([["c1", mask]]));
  vm.heard = []; listen(vm, vm.heard);
  vm.clock = () => 0;
  return vm;
}
const run = (vm, ticks = 1) => { for (let i = 0; i < ticks; i++) vm.tick(); };
const v = (vm) => vm.variables.get("v1").value;

test("a call runs what is under the definition, with what it was given, and then goes on, all in one frame", () => {
  const vm = make([flag(call("go", { a: 5, b: 7 }), dx(100)), define("go", { a: "value", b: "value" }, dx(param("a")), dy(param("b")))]);
  vm.greenFlag(); run(vm);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").y, vm.running], [105, 7, false]);
  assert.deepEqual(vm.heard, []);
});

test("arguments: words stay words, 7/7 typed in is 1, an empty round one is empty, an empty boolean one is false", () => {
  const say = (args, r) => { const vm = make([flag(call("f", args)), define("f", { a: "value", c: "boolean" }, set(r))]); vm.greenFlag(); run(vm); return v(vm); };
  assert.equal(say({ a: "高" }, param("a")), "高");
  assert.equal(say({ a: "7/7" }, param("a")), 1);
  assert.equal(say({}, param("a")), "");
  assert.equal(say({}, flagged("c")), false);
  assert.equal(say({ c: block("op_gt", { A: 2, B: 1 }) }, flagged("c")), true);
});

test("a parameter with a default: what the call does not say, and an action may leave out, last", () => {
  const usual = (b, all) => { for (const q of b.extraState.parts) if (q.name in all) q.default = all[q.name]; return b; };
  const say = (args, r) => { const vm = make([flag(call("f", args)), usual(define("f", { a: "value", c: "boolean" }, set(r)), { a: "7/7", c: true })]); vm.greenFlag(); run(vm); return v(vm); };
  assert.deepEqual([say({}, param("a")), say({ a: 5 }, param("a")), say({}, flagged("c"))], [1, 5, true]);
  assert.equal(say({ c: block("la_truth", {}, { IS: "false" }) }, flagged("c")), false);
  // handed over and called with values in order: those without a default first, wherever they are written
  const press = (...given) => {
    const act = block("procedures_callaction", { ACTION: block("procedures_action", {}, {}, { procedure: "f" }), ...Object.fromEntries(given.map((q, i) => [`WITH_${i + 1}`, q])) }, {}, { gives: given.length });
    const vm = make([flag(act), usual(define("f", { far: "value", high: "value" }, dx(param("far")), dy(param("high"))), { far: "3" })]); vm.greenFlag(); run(vm);
    return [vm.sprite("A").x, vm.sprite("A").y, vm.heard.length];
  };
  assert.deepEqual([press(8), press(8, 9), press(), press(1, 2, 3)], [[3, 8, 0], [9, 8, 0], [0, 0, 1], [0, 0, 1]]);
  for (const bad of ["", 5, true]) assert.throws(() => checkProcedures([usual(define("f", { a: "value" }), { a: bad })]), /default/);
  assert.throws(() => checkProcedures([usual(define("f", { a: "boolean" }), { a: "true" })]), /default/);
  checkProcedures([usual(define("f", { a: "boolean", b: "value" }), { a: false, b: "嘿" })]);
});

test("a parameter is that of the nearest call only; outside of one it is 0, and says so", () => {
  const vm = make([
    flag(call("outer", { a: 5 })),
    define("outer", { a: "value" }, call("inner"), dx(param("a"))), // still 5 after the inner one
    define("inner", {}, dy(param("a"))),
  ]);
  vm.greenFlag(); run(vm);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").y, vm.heard.length], [5, 0, 1]);
  const loose = make([flag(set(param("a")))]);
  loose.greenFlag(); run(loose);
  assert.deepEqual([v(loose), loose.heard.length], [0, 1]);
});

test("an argument is worked out in the caller, once, when the call begins", () => {
  const vm = make([flag(set(3), call("f", { a: get() })), define("f", { a: "value" }, set(50), dx(param("a")), call("g", { a: block("op_add", { A: param("a"), B: 1 }) }), dx(param("a"))), define("g", { a: "value" }, dy(param("a")))]);
  vm.greenFlag(); run(vm);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").y], [6, 4]);
});

test("without a definition in the same sprite a call does nothing and the script goes on", () => {
  const vm = make([flag(call("f"), dx(1))], [define("f", {}, dx(10))]);
  vm.greenFlag(); run(vm);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("B").x, vm.heard.length], [1, 0, 1]);
});

test("the caller waits: loops, waiting, and broadcast and wait inside a definition", () => {
  const vm = make([flag(call("f"), set("done")), define("f", {}, repeat(3, dx(1)), block("control_wait", { SECS: 0.1 }), block("event_broadcastwait", { MESSAGE: block("la_message", {}, { MESSAGE: "m1" }) }))],
    [stack(block("event_received", {}, { MESSAGE: "m1" }), repeat(2, dx(1)))]);
  vm.greenFlag(); run(vm, 3); assert.equal(vm.sprite("A").x, 3);
  run(vm, 3); assert.equal(vm.sprite("B").x, 0);
  run(vm, 3); assert.equal(v(vm), 0);
  run(vm, 3); assert.equal(vm.sprite("B").x, 2); assert.equal(v(vm), "done"); assert.equal(vm.running, false);
});

test("stop this script inside a definition goes back to the call; stop all stops all", () => {
  const f = (what) => { const vm = make([flag(call("f"), dx(100)), define("f", {}, dx(1), block("control_forever", { DO: stack(dx(1), stop(what)) }))]); vm.greenFlag(); run(vm); return [vm.sprite("A").x, vm.running]; };
  assert.deepEqual(f("this"), [102, false]);
  assert.deepEqual(f("all"), [2, false]);
});

test("only what says so takes time: loops that wait for nothing, calls, however deep, and waiting 0 seconds take none", () => {
  const vm = make([flag(call("f"), repeat(2, dy(1))), define("f", {}, atOnce("control_repeat", { TIMES: 50, DO: call("g") }), atOnce("control_while", { COND: block("op_not", { A: block("op_gt", { A: get(), B: 9 }) }), DO: change(1) }), block("control_wait", { SECS: 0 })), define("g", {}, atOnce("control_repeat", { TIMES: 2, DO: dx(1) }))]);
  vm.greenFlag(); run(vm);
  assert.deepEqual([vm.sprite("A").x, v(vm), vm.sprite("A").y], [100, 10, 1]);
  const down = make([flag(call("f", { a: 4 })), define("f", { a: "value" }, block("control_if", { COND: block("op_gt", { A: param("a"), B: 0 }), DO: stack(dx(1), call("f", { a: block("op_subtract", { A: param("a"), B: 1 }) }), dy(param("a"))) }))]);
  down.greenFlag(); run(down); assert.deepEqual([down.sprite("A").x, down.sprite("A").y, down.running], [4, 10, false], "every call has its own argument");
  const deep = make([flag(call("f", { a: 20000 })), define("f", { a: "value" }, block("control_if", { COND: block("op_gt", { A: param("a"), B: 0 }), DO: stack(dx(1), call("f", { a: block("op_subtract", { A: param("a"), B: 1 }) })) }))]);
  deep.clock = () => 0; deep.greenFlag(); run(deep);
  assert.deepEqual([deep.sprite("A").x, deep.running], [20000, false], "deep calls do not use up the JavaScript stack");
});

test("a frame that does not end: time stands still in it, it says where, and it can be gone on with or stopped", () => {
  for (const endless of [atOnce("control_forever", { DO: dx(1) }), tail("ring")]) {
    const vm = make([flag(endless), define("ring", {}, dx(1), tail("ring"))], [flag(dy(1), block("control_forever", { DO: dy(1) }))]);
    let now = 0, ends = 0; vm.clock = () => (now += 100); vm.onTick = () => ends++;
    vm.greenFlag(); run(vm);
    const x = vm.sprite("A").x, y = vm.sprite("B").y;
    assert.ok(x > 0); assert.deepEqual([vm.isHalfway, ends, vm.heard.length], [true, 0, 1]); assert.match(vm.heard[0], /圈/);
    run(vm, 3); assert.ok(vm.sprite("A").x > x, "right where it was"); assert.deepEqual([vm.sprite("B").y, ends], [y, 0], "nobody has a second turn");
    vm.stopAll(); assert.deepEqual([vm.isHalfway, vm.running], [false, false]);
    vm.runLoose("B", dy(5)); run(vm); assert.deepEqual([vm.sprite("B").y, ends], [y + 5, 1]);
  }
  const long = make([flag(atOnce("control_repeat", { TIMES: 1000, DO: dx(1) }), dy(1))], [flag(dy(1))]);
  let now = 0, frames = 1; long.clock = () => (now += 100);
  long.greenFlag(); run(long); while (long.isHalfway) { run(long); frames++; }
  assert.ok(frames > 3); assert.deepEqual([long.sprite("A").x, long.sprite("A").y, long.sprite("B").y, long.running], [1000, 1, 1, false], "the same as in one go");
});

test("a block that never stops calling itself is stopped, and says so; other scripts go on", () => {
  const vm = make([flag(call("f")), define("f", {}, call("f")), flag(repeat(5, dx(1)))]);
  vm.greenFlag(); run(vm, 8);
  assert.deepEqual([vm.sprite("A").x, vm.running, vm.heard.length], [5, false, 1]);
});

const when = (COND, ...bs) => block("control_if", { COND, DO: stack(...bs) });
const is = (B) => block("op_equals", { A: get(), B });

test("run and exit: what is after the call it stands in goes on, what is after it in its own block does not", () => {
  const vm = make([flag(call("f"), dx(100)), define("f", {}, when(block("op_not"), dx(1), tail("g", { a: 7 })), dx(50)), define("g", { a: "value" }, dy(param("a")))]);
  vm.greenFlag(); run(vm);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").y, vm.running], [101, 7, false]);
});

test("run and exit under a hat: the script is over with it; out of a loop too", () => {
  const vm = make([flag(block("control_forever", { DO: stack(dx(1), when(block("op_gt", { A: block("motion_x"), B: 2 }), tail("f"))) })), define("f", {}, dy(1))]);
  vm.greenFlag(); run(vm, 5);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").y, vm.running], [3, 1, false]);
});

test("run and exit in a chain of ifs: the first one that fits is the only one that runs", () => {
  const vm = make([
    flag(block("control_forever", { DO: call("choose") })),
    define("choose", {}, when(is(2), tail("chase", { fast: 10 })), when(is(1), tail("eat")), dx(1)),
    define("chase", { fast: "value" }, dx(param("fast")), block("control_wait", { SECS: 0.1 }), dx(param("fast"))), define("eat", {}, dy(1)),
  ]);
  const see = (n) => { vm.variables.get("v1").value = n; }, at = () => [vm.sprite("A").x, vm.sprite("A").y];
  vm.greenFlag(); run(vm, 3); assert.deepEqual(at(), [3, 0], "one round of the loop each frame, none lost on the way");
  see(1); run(vm, 2); assert.deepEqual(at(), [3, 2]);
  see(2); run(vm); see(0); run(vm, 2); assert.deepEqual(at(), [13, 2], "a branch is seen through to its end");
  run(vm); assert.deepEqual(at(), [24, 2], "and then the loop chooses again, in the same frame: the round has taken its time");
});

test("run and exit: states that hand over to each other for as long as you like, without getting any deeper", () => {
  const vm = make([flag(call("a")), define("a", {}, change(1), when(block("op_gt", { A: get(), B: 300000 }), stop()), tail("b")), define("b", {}, dx(1), tail("a"))]);
  vm.greenFlag(); run(vm);
  assert.deepEqual([v(vm), vm.sprite("A").x, vm.running, vm.heard], [300001, 300000, false, []]);
});

test("run and exit: states that wait take their frames, and handing over takes none", () => {
  for (const n of [1, 2, 9]) {
    const vm = make([flag(tail("s0")), ...Array.from({ length: n }, (_, i) => define(`s${i}`, {}, dx(1), block("control_waitframes", { FRAMES: 1 }), tail(`s${(i + 1) % n}`)))]);
    vm.greenFlag(); run(vm, 6); assert.deepEqual([vm.sprite("A").x, vm.running, vm.heard], [6, true, []]);
  }
});

test("run and exit without a definition says so, and exits all the same", () => {
  const vm = make([flag(call("f"), dy(1)), define("f", {}, when(block("op_not"), tail("gone")), dx(1))]);
  vm.greenFlag(); run(vm);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").y, vm.heard.length], [0, 1, 2]); // the other one: nothing in the slot of "not"
});

test("a clone uses the definitions of the sprite it comes from, on itself", () => {
  const vm = make([flag(block("control_clone", {}, { TARGET: "_self_" })), stack(block("born"), call("f", { a: 9 })), define("f", { a: "value" }, dx(param("a")))]);
  vm.greenFlag(); run(vm, 2);
  assert.deepEqual(vm.sprites.filter((s) => s.kind === "sprite").map((s) => [s.clone, s.x]), [[true, 9], [false, 0], [false, 0]]);
});

test("a call tapped in the palette finds the definition; a definition can be run by itself", () => {
  const d = define("f", { a: "value" }, dx(param("a")), dy(1)), vm = make([d]);
  vm.runLoose("A", call("f", { a: 6 })); run(vm);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").y], [6, 1]);
  vm.toggleStack("A", d.id); run(vm);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").y], [6, 2]);
});

test("a definition can be changed while it runs", () => {
  const step = dx(1), blocks = [flag(block("control_forever", { DO: call("f") })), define("f", {}, step)], vm = make(blocks);
  vm.greenFlag(); run(vm, 2);
  step.inputs.DX.block.fields.NUM = 10;
  vm.setScripts("A", structuredClone(blocks)); run(vm, 2);
  assert.equal(vm.sprite("A").x, 22);
  vm.setScripts("A", structuredClone(blocks.slice(0, 1))); run(vm, 2);
  assert.deepEqual([vm.sprite("A").x, vm.running, vm.heard.length], [22, true, 1]);
});

test("a copied definition is another block, together with the calls and pieces copied along", () => {
  const d = define("f", { a: "value" }, dx(param("a")), call("f", { a: param("a") }), call("g", { a: 1 })), copy = structuredClone(d), all = [...walkBlocks([copy])];
  renewProcedures(all);
  const now = copy.extraState, id = now.parts[1].param;
  assert.notEqual(now.id, "f"); assert.notEqual(id, "P_a");
  assert.deepEqual([...new Set(all.filter((b) => b.type.startsWith("argument_")).map((b) => b.extraState.param))], [id]);
  const [self, other] = ["next", "x"].map((_, i) => all.filter((b) => b.type === "procedures_call").find((b) => (b.extraState.procedure === "g") === (i === 1)));
  assert.equal(self.extraState.procedure, now.id); assert.deepEqual(Object.keys(self.inputs), [`ARG_${id}`]);
  assert.deepEqual(Object.keys(other.inputs), ["ARG_P_a"]);
  checkProcedures([...walkBlocks([d, copy])]);
});

test("a file: broken definitions and calls are refused with a reason; a call without a definition is let in", () => {
  const check = (...bs) => () => checkProcedures([...walkBlocks(bs)]);
  const d = define("f", { a: "value" });
  check(d, flag(call("f", { a: 1 })), flag(call("gone", { b: 1 })))();
  assert.throws(check(d, structuredClone(d)), /same id/);
  assert.throws(check(d, flag(call("f", { z: 1 }))), /does not have: ARG_P_z/);
  assert.throws(check(flag(block("procedures_call"))), /which custom block/);
  assert.throws(check(flag(block("procedures_tailcall"))), /which custom block/);
  assert.throws(check(flag(dx(block("argument_reporter_boolean")))), /which parameter/);
  for (const s of [undefined, { id: "x", parts: [] }, { id: "x", parts: [{ param: "p", name: "n", kind: "unknown" }] }, { id: "x", parts: [{ param: "p", name: "n", kind: "value" }, { param: "p", name: "m", kind: "value" }] }])
    assert.throws(check({ type: "procedures_definition", extraState: s }), /custom block/);
});

test("Doodle Jump taken apart into custom blocks plays the same, frame by frame", () => {
  const play = (p) => {
    let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, c.name === "平台" ? makeMask(22, 7, new Uint8Array(154).fill(1), 3) : c.name === "空" ? makeMask(1, 1, new Uint8Array(1), 1) : makeMask(16, 16, new Uint8Array(256).fill(1), 3)])), random);
    const warnings = [], trace = [], lilina = p.sprites[1].id;
    listen(vm, warnings);
    vm.greenFlag();
    for (let i = 0; i < 1200 && vm.running; i++) {
      const me = vm.sprite(lilina), up = vm.sprites.filter((q) => q.clone && q.y < me.y - 10 && q.y > vm.cameraOf(me).y - 190).sort((a, b) => b.y - a.y)[0];
      vm.releaseKeys();
      if (i < 900 && up && Math.abs(up.x - me.x) > 6) vm.keyDown(up.x > me.x ? "right" : "left"); // then she lets go, and falls
      vm.tick();
      trace.push([me.x, me.y, me.direction, vm.cameraOf(me).y, vm.sprites.length, vm.variables.get("v-score").value].join(" "));
    }
    assert.deepEqual(warnings, []);
    return trace;
  };
  const whole = doodleJump(), apart = doodleJump(), scripts = apart.sprites[1].scripts.blocks;
  const loop = [...walkBlocks(scripts)].find((b) => b.type === "control_forever"), body = [];
  for (let b = loop.inputs.DO.block; b; b = b.next?.block) body.push(b);
  assert.equal(body.length, 9);
  for (const b of body) delete b.next;
  const parts = { fall: body.slice(0, 2), walk: body.slice(2, 6), land: body.slice(6, 7), look: body.slice(7, 8), lose: body.slice(8) };
  for (const b of walkBlocks(parts.walk)) if (b.type === "motion_changex") { // how fast is handed in
    const left = b.inputs.DX.shadow.fields.NUM < 0;
    b.inputs.DX = { block: left ? block("op_subtract", { A: 0, B: param("fast") }) : param("fast") };
  }
  loop.inputs.DO.block = stack(...Object.keys(parts).map((name) => call(name, name === "walk" ? { fast: 6 } : {})));
  for (const [name, bs] of Object.entries(parts)) scripts.push(define(name, name === "walk" ? { fast: "value" } : {}, ...bs));
  const a = play(whole), b = play(apart);
  assert.ok(Number(a.at(-1).split(" ").at(-1)) > 2000 && a.length < 1200, "she climbed, and the fall ended the game");
  assert.deepEqual(b, a);
});
