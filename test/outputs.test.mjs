// Blocks that give several things at once (outputs.ts): a ray, and a decomposition that stands in for any block that only goes by its numbers. created 2026-12-31 by Claude Code
import { withBorn } from "./born.mjs";
import { paced } from "./paced.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { SEVERAL, outsOf } from "../src/outputs.ts";
import { draftOf, fromBlocks, toProcedure } from "../src/procedure-rewrite.ts";
import { parseProject, walkBlocks, writeProject } from "../src/project.ts";
import { TOGETHER } from "../src/many.ts";
import { diagonal, flat, fromFlat, fromParts, isComplex, largest, matmul, mul, norm, sub } from "../src/tensor/index.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

let made = 0;
const block = (type, inputs = {}, fields = {}, extraState) => paced({ type, id: `b${made++}`, fields, ...(extraState ? { extraState } : {}), inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const flag = (...bs) => stack(block("event_onstage"), ...bs), op = (type, A, B) => block(type, { A, B });
/** Its outputs go by `${name}.hit` and so on. */
const ray = (name, LENGTH = 200, DIRECTION = 90) => block("sensing_raycast", { DIRECTION, LENGTH }, { TARGET: "any", THEIRS: "any" }, { outs: Object.fromEntries(["hit", "distance", "x", "y"].map((q) => [q, `${name}.${q}`])) });
const out = (index) => block("op_index", {}, {}, { index });
const named = (id) => block("data_get", {}, { VAR: { id } }), set = (id, VALUE) => block("data_setcell", { CELL: named(id), VALUE });
const text = (TEXT) => block("la_text", {}, { TEXT }), log = (VALUE) => set("log", op("op_join", op("op_join", named("log"), text(" ")), VALUE));
const wait = (FRAMES) => block("control_waitframes", { FRAMES }), when = (COND, DO) => block("control_if", { COND, DO }), repeat = (TIMES, DO, PACE = "none") => block("control_repeat", { TIMES, DO }, { PACE });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

function make(a, b = []) {
  const sprite = (id, x, blocks) => ({ id, name: id, costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x, y: 0, direction: 90, rotationStyle: "none", size: 100, visible: true, scripts: { languageVersion: 0, blocks } });
  const variable = (id, value = "") => ({ id, name: id, value, shown: false, spriteId: null });
  const vm = new Vm(withBorn({ ...oneScene(sprite("A", 0, a), sprite("B", 150, b)), variables: ["log", "p", "q", "r", "s"].map((id) => variable(id)), messages: [{ id: "go", name: "go" }], sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }), new Map([["c1", makeMask(32, 32, new Uint8Array(1024).fill(1), 3)]]));
  vm.heard = []; listen(vm, vm.heard); vm.clock = () => 0;
  vm.casted = 0; const cast = vm.cast.bind(vm); vm.cast = (...x) => { vm.casted++; return cast(...x); };
  return vm;
}
const of = (vm, id) => vm.variables.get(id).value, logged = (vm) => String(of(vm, "log")).split(" ").slice(1), run = (vm, n = 1) => { for (let i = 0; i < n; i++) vm.tick(); };

test("one ray, however many ask it, and it stays as it was", () => {
  const vm = make([flag(ray("one"), when(out("one.hit"), log(out("one.distance"))), wait(2), log(out("one.distance")), log(out("one.x")), log(out("one.y")), ray("two"), log(out("two.x")), log(out("one.x")))]);
  vm.greenFlag(); vm.tick(); assert.equal(vm.casted, 1); vm.sprite("B").x = 125; run(vm, 3);
  assert.equal(vm.casted, 2); const [d, again, x, y, second, first] = logged(vm).map(Number);
  near(d, 102); assert.equal(again, d); near(x, 102); near(y, 0); near(second, 77); assert.equal(first, x); assert.deepEqual(vm.heard, []); assert.equal(vm.running, false);
});
test("two that end in the same place: only one of them met something", () => {
  const far = make([flag(ray("first"), set("p", out("first.distance")))]); far.greenFlag(); far.tick();
  const exact = of(far, "p"), vm = make([flag(ray("one", exact), wait(1), ray("two", exact), set("p", op("op_equals", out("one.distance"), out("two.distance"))), set("q", op("op_equals", out("one.x"), out("two.x"))), set("r", op("op_and", out("one.hit"), block("op_not", { A: out("two.hit") }))), set("s", out("two.hit")))]);
  vm.greenFlag(); vm.tick(); vm.sprite("B").x = 200; run(vm, 2);
  assert.deepEqual(["p", "q", "r", "s"].map((id) => of(vm, id)), [true, true, true, false]);
});
test("cast outside of a loop, ten rounds ask the same one; inside of it, every round has its own", () => {
  let vm = make([flag(ray("one"), repeat(10, log(out("one.x"))))]); vm.greenFlag(); vm.tick(); assert.equal(vm.casted, 1); assert.equal(new Set(logged(vm)).size, 1); assert.equal(logged(vm).length, 10);
  vm = make([flag(repeat(3, stack(ray("one"), log(out("one.x"))), "frame"))]); vm.greenFlag();
  for (const x of [150, 160, 170]) { vm.sprite("B").x = x; vm.tick(); }
  assert.equal(vm.casted, 3); logged(vm).forEach((x, i) => near(Number(x), 102 + 10 * i));
});
test("a branch that was not taken, a round before this one and a block that has not run yet have nothing to give, and no ray is cast for it", () => {
  // the second round does not cast; what the first one had is not there any more
  const vm = make([flag(set("p", block("la_number", {}, { NUM: 0 })), repeat(2, stack(when(op("op_equals", named("p"), block("la_number", {}, { NUM: 0 })), ray("one")), log(out("one.x")), block("data_changecell", { CELL: named("p"), VALUE: 1 }))))]);
  vm.greenFlag(); vm.tick(); assert.equal(vm.casted, 1); assert.deepEqual(logged(vm), ["0", "0"]); assert.equal(vm.heard.length, 1); assert.match(String(vm.heard[0]), /还没有执行/);
  const loose = make([flag(ray("one"), log(out("one.x")))]); assert.equal(loose.report("A", out("one.x")), 0); assert.equal(loose.casted, 0); assert.equal(loose.heard.length, 1);
  const early = make([flag(log(out("one.hit")), ray("one"))]); early.greenFlag(); early.tick(); assert.deepEqual(logged(early), ["0"]); assert.equal(early.casted, 1);
  // connected to another one while it runs: that one is not run for it
  const live = make([flag(ray("one"), wait(1), log(out("one.x")))]); live.greenFlag(); live.tick(); const scripts = [flag(ray("one"), wait(1), log(out("two.x")))]; scripts[0].id = live.programs.get("A").tops[0];
  const ids = [...live.programs.get("A").nodes.keys()]; for (let b = scripts[0], i = 0; b; b = b.next?.block) { b.id = [...ids].filter((k) => ["event_onstage", "sensing_raycast", "control_waitframes", "data_setcell"].includes(live.programs.get("A").nodes.get(k).type))[i++]; }
  live.setScripts("A", scripts); run(live, 2); assert.deepEqual(logged(live), ["0"]); assert.equal(live.casted, 1);
});
test("two clones, two scripts and a custom block inside itself each keep their own", () => {
  const vm = make([stack(block("born"), ray("one"), wait(2), log(out("one.x"))), flag(block("control_clone", {}, { TARGET: "_self_" }), wait(1), block("motion_changex", { DX: 10 }), block("control_clone", {}, { TARGET: "_self_" }))], []);
  vm.greenFlag(); run(vm, 2); vm.sprite("B").x = 500; run(vm, 5);
  assert.equal(vm.casted, 2); assert.equal(logged(vm).length, 2);
  const two = make([flag(ray("one"), wait(2), set("p", out("one.x"))), stack(block("event_onstage"), wait(1), ray("one", 50), wait(2), set("q", out("one.x")))]);
  two.greenFlag(); run(two, 5); near(of(two, "p"), 102); near(of(two, "q"), 50);
  // it casts at 90, calls itself once, which casts a shorter one, and then asks its own again
  const n = () => block("argument_reporter_string_number", {}, {}, { param: "n" }), call = (v) => block("procedures_call", { ARG_n: v }, {}, { procedure: "f" });
  const f = stack(block("procedures_definition", {}, {}, { id: "f", parts: [{ text: "f" }, { param: "n", name: "n", kind: "value" }] }), ray("one", op("op_multiply", n(), block("la_number", {}, { NUM: 30 }))), when(op("op_gt", n(), block("la_number", {}, { NUM: 1 })), call(op("op_subtract", n(), block("la_number", {}, { NUM: 1 })))), log(out("one.x")));
  const deep = make([f, flag(call(3))]); deep.greenFlag(); deep.tick(); assert.deepEqual(logged(deep).map((x) => Math.round(x)), [30, 60, 90]); assert.equal(deep.casted, 3);
});
test("what is interrupted, or gone out of, takes its rays with it; what was cast before is still there", () => {
  const vm = make([flag(ray("one"), block("control_interruptible", { DO: stack(ray("two", 40), log(out("one.x")), log(out("two.x")), wait(100)) }, { MESSAGE: "go" }), log(out("one.x")), log(out("two.x")))]);
  vm.greenFlag(); vm.tick(); vm.runLoose("A", block("event_broadcast", { MESSAGE: text("go") })); run(vm, 2);
  assert.deepEqual(logged(vm).map((x) => Math.round(x)), [102, 40, 102, 0]); assert.equal(vm.casted, 2); assert.equal(vm.heard.length, 1);
  const c = make([flag(block("control_for", { FROM_i: 1, TO_i: 3, STEP_i: 1, DO: stack(ray("one", op("op_multiply", out("i"), block("la_number", {}, { NUM: 10 }))), when(op("op_equals", out("i"), block("la_number", {}, { NUM: 2 })), block("control_break")), log(out("one.x"))) }, { PACE: "none", NAME_i: "i" }, { axes: ["i"] }), log(out("one.x")))]);
  c.greenFlag(); c.tick(); assert.deepEqual(logged(c).map((x) => Math.round(x)), [10, 0]);
});
test("one that hangs under a hat of the director casts nothing, and says so", () => {
  const vm = make([]), app = vm.sprites.find((s) => s.kind === "app"); vm.setScripts(app.id, [flag(ray("one"), log(out("one.hit")))]);
  vm.greenFlag(); vm.tick(); assert.equal(vm.casted, 0); assert.equal(vm.heard.length, 2);
});

test("a decomposition: three outputs of the one that was worked out, whatever is asked first", (t) => {
  // for tests alone, by the way every block takes that goes by its numbers only: A = [3i 0; 0 1; 0 0] in two ways that are as good, taken in turns, so that two that were not worked out together do not go together
  const c = (shape, re, im = re.map(() => 0)) => fromParts(shape, re, im), A = c([3, 2], [0, 0, 0, 1, 0, 0], [3, 0, 0, 0, 0, 0]), U = [0, 0, 0, 1, 0, 0], s = fromFlat([2], [3, 1]);
  const both = [[c([3, 2], U, [1, 0, 0, 0, 0, 0]), s, c([2, 2], [1, 0, 0, 1])], [c([3, 2], U, [-1, 0, 0, 0, 0, 0]), s, c([2, 2], [-1, 0, 0, 1])]];
  let times = 0; SEVERAL.set("test_svd", { outs: [{ name: "U" }, { name: "s" }, { name: "Vh" }] }); TOGETHER.set("test_svd", { takes: ["A"], asks: "matrix", run: () => both[times++ % 2] }); t.after(() => { SEVERAL.delete("test_svd"); TOGETHER.delete("test_svd"); });
  const svd = (name) => block("test_svd", { A: named("log") }, {}, { outs: Object.fromEntries(["U", "s", "Vh"].map((q) => [q, `${name}.${q}`])) });
  const off = (u, sv, v) => norm(sub(matmul(mul(u, sv), v), A)), go = (...bs) => { times = 0; const vm = make([flag(...bs)]); vm.variables.get("log").value = A; vm.greenFlag(); vm.tick(); assert.deepEqual(vm.heard, []); return vm; };
  assert.equal(norm(sub(A, A)), 0); assert.ok(isComplex(flat(A)[0]));
  let vm = go(svd("one"), set("p", out("one.U")), set("q", out("one.s")), set("r", out("one.Vh")), set("s", out("one.s"))); assert.equal(times, 1);
  near(off(of(vm, "p"), of(vm, "q"), of(vm, "r")), 0); assert.equal(largest(of(vm, "s")), 3);
  vm = go(svd("one"), set("r", out("one.Vh")), set("p", out("one.U"))); assert.equal(times, 1, "one that nobody asks for"); near(off(of(vm, "p"), s, of(vm, "r")), 0);
  vm = go(svd("one"), svd("two"), set("r", out("two.Vh")), set("p", out("one.U")), set("q", out("two.U"))); assert.equal(times, 2);
  near(off(of(vm, "q"), s, of(vm, "r")), 0); near(off(of(vm, "p"), s, of(vm, "r")), 6);
  // what it cannot take is said once, and there is no result
  vm = make([flag(svd("one"), set("p", out("one.U")))]); vm.variables.get("log").value = "abc"; times = 0; TOGETHER.get("test_svd").run = () => { times++; return both[0]; }; vm.greenFlag(); vm.tick(); assert.ok(vm.heard.length >= 1);
});

test("the decompositions, by the kernels there are: what comes out of one goes together, whichever order its one menu says", () => {
  const c = (shape, re, im) => fromParts(shape, re, im), A = c([3, 2], [0, 0, 0, 1, 0, 0], [3, 0, 0, 0, 0, 0]), H = c([2, 2], [2, 0, 0, -3], [0, -1, 1, 0]);
  const made = (type, names, fields, x) => { const vm = make([flag(block(type, { A: named("log") }, fields, { outs: Object.fromEntries(names.map((q) => [q, `o.${q}`])) }), ...names.map((q, i) => set("pqr"[i], out(`o.${q}`))))]); vm.variables.get("log").value = x; vm.greenFlag(); vm.tick(); return [...names.map((_, i) => of(vm, "pqr"[i])), vm]; };
  for (const SORT of ["descending", "ascending"]) { const [u, s, vh, vm] = made("linear_svd", ["u", "s", "vh"], { SORT }, A); assert.deepEqual(vm.heard, []); near(norm(sub(matmul(mul(u, s), vh), A)), 0); const [a, b] = flat(s); near(a, SORT === "ascending" ? 1 : 3); near(b, SORT === "ascending" ? 3 : 1); }
  for (const ORDER of ["ascending", "descending", "magnitude"]) for (const SCALE of ["unit", "largest"]) { const [d, v, vm] = made("linear_eigen", ["values", "vectors"], { ORDER, SCALE }, H); assert.deepEqual(vm.heard, []); near(norm(sub(matmul(H, v), matmul(v, diagonal(d)))), 0); }
  const [, , twice] = made("linear_eigen", ["values", "vectors"], {}, fromFlat([2, 2], [1, 1, 0, 1])); assert.equal(twice.heard.length, 1); assert.match(twice.heard[0], /不够数/);
  const [none, , long] = made("linear_eigen", ["values", "vectors"], {}, A); assert.ok(Number.isNaN(none)); assert.equal(long.heard.length, 1); assert.match(long.heard[0], /行数和列数一样/);
  assert.match(made("linear_eigen", ["values", "vectors"], {}, 5)[2].heard[0], /接到的是 单个数/);
  assert.deepEqual(flat(made("linear_svd", ["u", "s", "vh"], {}, A)[1]).map(Math.round), [3, 1], "where the file says nothing, from the largest");
});

test("what a function gives one at a time, a block with outputs gives at once, and to the last bit the same", () => {
  const made = (type, names, inputs, fields = {}) => { const vm = make([flag(block(type, inputs, fields, { outs: Object.fromEntries(names.map((q) => [q, `o.${q}`])) }), ...names.map((q, i) => set("pqrs"[i], out(`o.${q}`))))]); vm.greenFlag(); vm.tick(); return [names.map((_, i) => of(vm, "pqrs"[i])), vm]; };
  const asked = (type, inputs, fields = {}) => make([]).report("A", block(type, inputs, fields)), four = ["distance", "direction", "dx", "dy"];
  assert.deepEqual(made("sensing_offset", four, {}, { TARGET: "B" })[0], four.map((READ) => asked("motion_distance", {}, { TARGET: "B", READ })));
  assert.deepEqual(made("sensing_offsetxy", four, { X: -7, Y: 3 })[0], four.map((READ) => asked("motion_distancexy", { X: -7, Y: 3 }, { READ })));
  const [gone, lost] = made("sensing_offset", four, {}, { TARGET: "nobody" }); assert.ok(gone.every(Number.isNaN)); assert.equal(lost.heard.length, 1);
  assert.deepEqual(made("math_topolar", ["r", "theta"], { A: -3, B: -4 })[0], [asked("op_fn2", { A: -3, B: -4 }, { FN: "hypot" }), asked("op_fn2", { A: -4, B: -3 }, { FN: "atan2" })]);
  assert.deepEqual(["radians0", "degrees", "degrees0"].map((RANGE) => made("math_topolar", ["r", "theta"], { A: 0, B: -4 }, { RANGE })[0][1]), [1.5 * Math.PI, -90, 270]);
  assert.deepEqual(made("math_frompolar", ["x", "y"], { A: 5, B: 1 })[0], ["x", "y"].map((FN) => asked("op_polar", { A: 5, B: 1 }, { FN }))); assert.deepEqual(made("math_frompolar", ["x", "y"], { A: 5, B: 90 }, { ANGLE: "degrees" })[0], [0, 5]);
  const v = () => block("op_table", { C0: 3, C1: 4 }, {}, { shape: [2] }), [[unit, length]] = made("linear_unit", ["unit", "length"], { A: v() }); assert.equal(length, 5); assert.deepEqual(flat(unit), flat(asked("op_normalize", { A: v() }))); assert.equal(length, asked("op_norm", { A: v() }));
  const [zero, says] = made("linear_unit", ["unit", "length"], { A: block("op_table", {}, {}, { shape: [2] }) }); assert.equal(zero[1], 0); assert.ok(flat(zero[0]).every(Number.isNaN)); assert.equal(says.heard.length, 1); assert.match(says.heard[0], /没有方向/);
  assert.match(made("math_topolar", ["r", "theta"], { A: v(), B: 1 })[1].heard[0], /./);
});

test("the file: every output has an id of its own; the piece in a custom block that is made of the rest is a parameter", async () => {
  const known = null, source = await readFile(new URL("../experiments/outputs/two-rays.json", import.meta.url), "utf8"), p = parseProject(source, known), blocks = () => p.sprites.flatMap((s) => [...walkBlocks(s.scripts.blocks)]);
  assert.deepEqual(parseProject(writeProject(p), known).sprites, p.sprites);
  const [one, two] = blocks().filter((b) => b.type === "sensing_raycast"); assert.equal(new Set([...Object.values(outsOf(one)), ...Object.values(outsOf(two))]).size, 8);
  const refused = (change, why) => { const q = JSON.parse(source); change(q.sprites.flatMap((s) => [...walkBlocks(s.scripts.blocks)]).filter((b) => b.type === "sensing_raycast")); assert.throws(() => parseProject(JSON.stringify(q), known), why); };
  refused(([b]) => { delete b.extraState; }, /outputs have no ids/); refused(([b]) => { b.extraState.outs = {}; }, /outputs are not those it has: hit/); { const q = JSON.parse(source), b = q.sprites.flatMap((s) => [...walkBlocks(s.scripts.blocks)]).find((b) => b.type === "sensing_raycast"); delete b.extraState.outs.y; assert.equal(Object.keys(outsOf([...parseProject(JSON.stringify(q), known).sprites.flatMap((s) => [...walkBlocks(s.scripts.blocks)])].find((c) => c.id === b.id))).length, 3, "one is put away"); } refused(([b]) => { b.extraState.outs.z = "z"; }, /not those it has: z/);
  refused(([b]) => { b.extraState.outs.x = b.extraState.outs.y; }, /an id each/); refused(([b, c]) => { c.extraState = b.extraState; }, /same id/); refused(([b]) => { b.fields.THEIRS = "gone"; }, /collision category/);
  const s = fromBlocks(stack(when(out("one.hit"), log(out("one.x"))))), scope = [{ param: "one.hit", name: "hit", kind: "boolean" }, { param: "one.distance", name: "distance", kind: "value" }, { param: "one.x", name: "x", kind: "value" }], { procedure, from } = draftOf(s, scope, "f"), { definition, call } = toProcedure(s, procedure, from);
  assert.deepEqual(procedure.parts.slice(1).map((q) => [q.name, q.kind]), [["hit", "boolean"], ["x", "value"]]);
  const vm = make([definition, flag(ray("one"), call)]); vm.greenFlag(); vm.tick(); near(Number(logged(vm)[0]), 102); assert.deepEqual(vm.heard, []);
});
test("the two rays, opened and run: each keeps its own", async () => {
  const p = parseProject(await readFile(new URL("../experiments/outputs/two-rays.json", import.meta.url), "utf8"), null), masks = new Map(p.costumes.map((c) => [c.id, makeMask(32, 32, new Uint8Array(1024).fill(1), 3)])), vm = new Vm(p, masks), told = []; listen(vm, told);
  vm.greenFlag(); run(vm, 90); const by = Object.fromEntries(p.variables.map((v) => [v.name, vm.variables.get(v.id).value]));
  near(by["第一发 x"], 102); near(by["第二发 x"], 77); near(by["再读第一发 x"], 102); assert.deepEqual(told, []);
});
