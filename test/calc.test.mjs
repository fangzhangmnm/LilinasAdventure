// The mathematics blocks, templates, and numbers typed as fractions. created 2026-12-26 by Claude Code
import { paced } from "./paced.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { CALCS, CURVES, FN1 } from "../src/calc.ts";
import { makeMask } from "../src/geometry.ts";
import { FORMAT, FORMAT_VERSION, parseProject, writeProject } from "../src/project.ts";
import { TemplateError, fill, readMarks, readTemplate, withHole } from "../src/template.ts";
import { readFraction } from "../src/values.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

test("templates: names, nameless holes, braces", () => {
  const say = (t, v = {}) => fill(readTemplate(t), (s) => v[s]);
  assert.equal(say("捡到 {} 枚金币，现有 {} 枚", { "#1": 3, "#2": 13 }), "捡到 3 枚金币，现有 13 枚");
  assert.deepEqual(readTemplate("{a}{ b }{a}{}").slots, ["a", "b", "#1"]);
  assert.equal(say("{{x}} {x}{x}", { x: true }), "{x} truetrue"); assert.equal(say("没有空"), "没有空"); assert.equal(say(""), "");
  for (const bad of ["{", "}", "{a", "a}", "{a{b}}", "{a.b}", "{a[0]}", "{a!r}", "{a:.2}", "{a:x}", "{a:.99f}"]) assert.throws(() => readTemplate(bad), TemplateError, bad);
});
test("templates: the format after the colon is Python's", () => {
  // each line was printed by Python 3
  for (const [spec, v, want] of [[".1f", 3.14159, "3.1"], ["02", 7, "07"], ["02", "7", "07"], ["05.1f", -2.5, "-02.5"], ["+.0f", 3, "+3"], [",", 1234567, "1,234,567"], [",.2f", 1234.5, "1,234.50"], [".0%", 0.25, "25%"], ["f", 1, "1.000000"], [">5", 42, "   42"], ["<5", 42, "42   "], ["^5", "ab", " ab  "], ["*^7", "ab", "**ab***"], ["5", "ab", "ab   "], ["5", 42, "   42"], ["3", 12345, "12345"], ["08.3f", 3.14159, "0003.142"]])
    assert.equal(fill(readTemplate(`{x:${spec}}`), () => v), want, spec);
  const not = []; assert.equal(fill(readTemplate("{x:.1f}"), () => "abc", (s, got) => not.push([s, got])), "0.0"); assert.deepEqual(not, [["x", "abc"]]);
});

// ---- the blocks ----------------------------------------------------------------------------------------

let made = 0;
const block = (type, inputs = {}, fields = {}) => paced({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : typeof v === "string" ? block("la_text", {}, { TEXT: v }) : v }])) });
const words = (t, slots = {}) => block("op_format", Object.fromEntries(Object.entries(slots).map(([k, v]) => [`SLOT_${k}`, v])), { TEMPLATE: t });
const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
const project = (blocks) => ({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, messagesShown: true, collisionCategories: [{ id: "k", name: "k" }], messages: [{ id: "m", name: "m" }], sounds: [], variables: [{ id: "v", name: "gold", value: 7, shown: true, spriteId: null }],
  costumes: [{ id: "c", name: "c", image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 3, shapes: [] }],
  ...oneScene({ id: "A", name: "A", costumeIds: ["c"], costumeId: "c", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks } }) });
const make = (blocks = [], random) => { const vm = new Vm(project(blocks), new Map([["c", mask]]), random); vm.said = []; vm.warnings = listen(vm, vm.said, (w) => w); return vm; };
const op = (type, x, FN) => block(`op_${type}`, Object.fromEntries(x.map((q, i) => ["ABC"[i], q])), FN ? { FN } : {});
const gold = () => block("data_get", {}, { VAR: { id: "v" } });

test("a sum feeds a template, and follows the variable", () => {
  const vm = make(), b = words("现有 {钱} 枚", { 钱: op("add", [gold(), 3]) });
  assert.equal(vm.report("A", b), "现有 10 枚");
  vm.variables.get("v").value = 20;
  assert.equal(vm.report("A", b), "现有 23 枚"); assert.deepEqual(vm.said, []);
});
test("what is no number counts as 0, the script goes on, and it is said once", () => {
  const bad = op("abs", ["abc"]);
  const vm = make([{ ...block("event_onstage"), next: { block: block("control_forever", { DO: block("motion_changex", { DX: op("add", [bad, 1]) }) }) } }]);
  vm.greenFlag(); for (let i = 0; i < 5; i++) vm.tick();
  assert.equal(vm.sprite("A").x, 5); assert.equal(vm.running, true);
  assert.equal(vm.said.length, 1); assert.equal(vm.said[0].where, bad.id); assert.match(vm.said[0].text, /接到的是文字“abc”/);
  vm.warnings.clear(); vm.greenFlag(); vm.tick(); assert.equal(vm.said.length, 2);
  vm.said.length = 0; vm.report("A", words("{x:.1f}", { x: "abc" })); assert.equal(vm.said.length, 1); assert.match(vm.said[0].text, /x 接到/);
});
test("the mathematics blocks work out what they say", () => {
  const vm = make(), is = (b, want) => { const got = vm.report("A", b); assert.ok(Object.is(got, want) || Math.abs(got - want) < 1e-12, `${b.type} ${b.fields.FN ?? ""}: ${got}, not ${want}`); };
  is(op("power", [2, 0.5]), Math.SQRT2); is(op("power", [-2, 3]), -8); is(op("sqrt", [2]), Math.SQRT2); is(op("root", [-8, 3]), -2); is(op("root", [-32, 5]), -2); is(op("abs", [-3]), 3); is(op("floor", [-1.5]), -2); is(op("ceil", [1.2]), 2); is(op("negate", [3]), -3); is(op("degrees", [180]), Math.PI);
  for (const f of ["sin", "cos", "tan", "sinh", "cosh", "tanh", "asinh", "atanh", "exp"]) is(op("fn1", [0.7], f), Math[f](0.7));
  for (const f of ["sin", "cos", "tan"]) is(op("fn1", [0.7], `arc${f}`), Math[`a${f}`](0.7));
  is(op("fn1", [2], "acosh"), Math.acosh(2)); is(op("fn1", [0.7], "ln"), Math.log(0.7)); is(op("fn1", [1000], "log"), 3);
  is(op("fn1", [-3], "sign"), -1); is(op("fn1", [-1.25], "fract"), 0.75); is(op("fn1", [2.5], "round"), 3); is(op("fn1", [-1.5], "trunc"), -1);
  is(op("fn2", [3, 4], "min"), 3); is(op("fn2", [3, 4], "max"), 4); is(op("fn2", [1, 1], "atan2"), Math.PI / 4); is(op("fn2", [3, 4], "hypot"), 5); is(op("fn2", [2, 1], "step"), 0); is(op("fn2", [2, 2], "step"), 1);
  is(op("fn3", [120, 0, 100], "clamp"), 100); is(op("fn3", [-5, 0, 100], "clamp"), 0); is(op("fn3", [10, 20, 0.25], "lerp"), 12.5); is(op("fn3", [0, 10, 5], "smoothstep"), 0.5);
  assert.ok(Math.abs(vm.report("A", op("fn1", [op("degrees", [30])], "sin")) - 0.5) < 1e-15); assert.deepEqual(vm.said, []);
});
test("constants, logarithms of any base, three numbers", () => {
  const vm = make(), is = (b, want) => assert.ok(Object.is(vm.report("A", b), want) || Math.abs(vm.report("A", b) - want) < 1e-12, `${b.type} ${want}`);
  is(op("constant", [], "pi"), Math.PI); is(op("constant", [], "e"), Math.E); is(op("log", [2, 8]), 3); is(op("log", [10, 1000]), 3); is(op("log", [3, 81]), 4);
  is(op("fn1", [Math.PI / 4], "cot"), 1); is(op("fn1", [0], "sec"), 1); is(op("fn1", [Math.PI / 2], "csc"), 1); is(op("fn3", [3, 1, 2], "min"), 1); is(op("fn3", [3, 1, 2], "max"), 3); is(op("fn3", [2, 3, 6], "hypot"), 7);
  assert.deepEqual(vm.said, []); is(op("log", [2, -1]), NaN); assert.equal(vm.said.length, 1);
});
test("they say so when something is no number, once, and go on", () => {
  const vm = make(), said = (b, value, ...texts) => { vm.said.length = 0; assert.ok(Object.is(vm.report("A", b), value)); assert.deepEqual(vm.said.map((w) => w.where), texts.map(() => b.id)); texts.forEach((t, i) => assert.match(vm.said[i].text, t)); };
  said(op("abs", ["abc"]), 0, /第 1 个槽 接到的是文字“abc”/); said(op("fn2", [3, ""], "max"), 3, /第 2 个槽 接到的是空的/); said(op("sqrt", [-1]), NaN, /算不出数/); said(op("fn1", [-1], "ln"), NaN, /算不出数/);
  said(op("abs", [" -3 "]), 3); said(op("abs", [block("op_gt", { A: 2, B: 1 })]), 1); said(op("fn1", [0], "ln"), -Infinity);
});
test("at least, at most, not equal; words by code point, as in Julia", () => {
  const vm = make(), all = (A, B) => ["ge", "le", "ne"].map((t) => vm.report("A", op(t, [A, B])));
  assert.deepEqual(all(1, 2), [false, true, true]); assert.deepEqual(all("7/7", 1), [true, true, false]); assert.deepEqual(all("b", "A"), [true, false, true]); assert.deepEqual(all("Go", "go"), [false, true, true]);
  const words = (s) => op("join", [s, ""]), before = (A, B) => { vm.said.length = 0; return [vm.report("A", op("lt", [A, B])), vm.report("A", op("gt", [A, B])), vm.said.length]; };
  assert.deepEqual(before(words("10"), words("9")), [true, false, 0]); assert.deepEqual(before(9, 10), [true, false, 0]); assert.deepEqual(before("Banana", "apple"), [true, false, 0]);
  assert.deepEqual(before("ab", "abc"), [true, false, 0]); assert.deepEqual(before("", "a"), [true, false, 0]); assert.deepEqual(before("\uffee", "😀"), [true, false, 0]);
  assert.deepEqual(before(words("50"), 60), [false, false, 2]); assert.match(vm.said[0].text, /比不出大小/); assert.deepEqual(before("", 0), [false, false, 2]);
  assert.deepEqual(all(words("50"), 50), [false, false, true]); vm.said.length = 0; assert.deepEqual(all(op("divide", [0, 0]), 5), [false, false, true]);
});
test("an empty slot is work not done yet: it runs as no, and says so where it is read", () => {
  const vm = make(), yes = block("op_gt", { A: 2, B: 1 }), said = (b) => { vm.said.length = 0; return [vm.report("A", b), ...vm.said.map((w) => w.why)]; };
  assert.deepEqual(said(block("op_not")), [true, "sorry"]); assert.deepEqual(said(block("op_and", { A: yes })), [false, "sorry"]);
  assert.deepEqual(said(block("op_or", { A: yes })), [true]); assert.deepEqual(said(op("join", ["", "a"])), ["a"]);
});
test("if - then - otherwise hands over whatever is there, and works out one side only", () => {
  let calls = 0; const vm = make([], () => { calls++; return 0; }), pick = (COND, A, B) => vm.report("A", block("op_choose", { COND, A, B })), chance = () => block("op_randomint", { A: 1, B: 2 });
  const yes = block("op_gt", { A: 2, B: 1 }), no = block("op_lt", { A: 2, B: 1 });
  assert.equal(pick(yes, 5, chance()), 5); assert.equal(calls, 0); assert.equal(pick(no, 5, chance()), 1); assert.equal(calls, 1); assert.equal(pick(yes, "左", 1), "左");
  assert.equal(vm.report("A", block("op_choose", { A: 5, B: 6 })), 6); assert.deepEqual(vm.said.map((w) => w.why), ["sorry"]);
});
test("a file with a function that is not there is refused", () => {
  const known = new Set([...Object.keys(CALCS), "la_number"]), open = (b) => parseProject(writeProject(project([b])), known);
  assert.deepEqual(open(op("fn1", [1], "sin")).sprites[0].scripts.blocks[0].fields, { FN: "sin" }); open(op("power", [1, 2]));
  for (const f of ["foo", "constructor", undefined]) assert.throws(() => open(op("fn1", [1], f)), /function/);
  assert.throws(() => open(op("fn2", [1, 2], "sin")), /sin/);
  const eased = (FN, WAY) => block("op_ease", { A: 0.5 }, { FN, WAY }); open(eased("bounce", "inout"));
  for (const bad of [eased("bounce", "sideways"), eased("bouncy", "in"), eased("bounce"), op("remap", [1, 2, 3, 4], "foo")]) assert.throws(() => open(bad), /function/);
});
test("the blocks of graphics hand over what the functions give", () => {
  const vm = make(), is = (b, want) => assert.equal(vm.report("A", b), want);
  is(op("fn2", [7, 3], "pingpong"), 1); is(block("op_ease", { A: 0.5 }, { FN: "quad", WAY: "out" }), 0.75);
  const five = (FN) => block("op_remap", { A: 15, B: 0, C: 10, D: 100, E: 200 }, { FN }); is(five("remap"), 250); is(five("clamped"), 200);
  const layers = (C) => block("op_noise", { A: 0.5, B: 0.25, C, D: 1 }); is(layers(1), -0.07763671875); assert.deepEqual(vm.said, []);
  is(block("op_noise1", { A: 0.5, B: 1, C: 1 }), 0.329); is(block("op_noise3", { A: 0.5, B: 0.25, C: 0.75, D: 1, E: 1 }), -0.4098787307739258); is(block("op_noise4", { A: 0.5, B: 0.25, C: 0.75, D: 0.1, E: 1, F: 1 }), -0.10588694773864749);
  is(layers(1.5), NaN); assert.ok(vm.said.length > 0);
});
const curve = (FN, inputs) => block("op_curve", inputs, { FN });
test("response curves: worked out by the names of the inputs, whatever their order", () => {
  const vm = make(), is = (FN, inputs, want) => { const got = vm.report("A", curve(FN, inputs)); assert.ok(Object.is(got, want) || Math.abs(got - want) < 1e-12, `${FN}: ${got}, not ${want}`); };
  is("relu", { x: -2, slope: 0 }, 0); is("relu", { slope: 0.1, x: -2 }, -0.2); is("relu", { x: 3, slope: 0.1 }, 3);
  is("step", { x: 2, threshold: 2 }, 1); is("sigmoid", { x: 0, steepness: 4 }, 0.5); is("tanh", { x: 0.7 }, Math.tanh(0.7)); is("softplus", { x: 0, sharpness: 1 }, Math.LN2); is("silu", { x: 0, steepness: 1 }, 0);
  assert.ok(Math.abs(vm.report("A", curve("gelu_tanh", { x: 1 })) - 0.8411919906) < 1e-9); // what PyTorch has for approximate="tanh"
  is("lif_rate", { current: 1, timeConstant: 20, refractory: 2 }, 0); is("lif_rate", { current: 2, timeConstant: 20, refractory: 2 }, 1000 / (2 + 20 * Math.LN2));
  is("hill", { concentration: 0, halfResponse: 2, hillCoefficient: 2 }, 0); is("hill", { concentration: 2, halfResponse: 2, hillCoefficient: 5 }, 0.5); is("michaelis_menten", { substrate: 2, maxRate: 6, halfRate: 2 }, 3);
  is("call_payoff", { price: 7, strike: 4 }, 3); is("discount", { years: 2, rate: 0 }, 1); is("spring", { displacement: 0, stiffness: 2 }, 0); is("spring", { displacement: 3, stiffness: 2 }, -6);
  is("resonance", { frequencyRatio: 1, dampingRatio: 0.2 }, 2.5); is("maxwell", { time: 0, relaxationTime: 2 }, 1); is("weibull", { stress: 4, scale: 4, shape: 7 }, 1 - Math.exp(-1)); is("weibull", { stress: -1, scale: 4, shape: 1.5 }, 0);
  is("holling2", { prey: 2, searchRate: 1, handlingTime: 0.5 }, 1); is("holling2", { prey: 2, searchRate: 3, handlingTime: 0 }, 6); is("logistic_growth", { population: 8, growthRate: 1, capacity: 8 }, 0);
  assert.deepEqual(vm.said, []);
});
test("a file with a curve that is not there, or with an input the curve does not take, is refused", () => {
  const known = new Set([...Object.keys(CALCS), "la_number"]), open = (b) => parseProject(writeProject(project([b])), known);
  for (const [k, c] of Object.entries(CURVES)) open(curve(k, Object.fromEntries(c.inputs)));
  assert.throws(() => open(curve("nothing", {})), /function/); assert.throws(() => open(curve("relu", { x: 1, steepness: 1 })), /steepness/);
});
test("a number typed as a fraction", () => {
  const vm = make(), n = (NUM) => vm.report("A", block("la_number", {}, { NUM }));
  assert.deepEqual(["7/7", "-1/10", "0/5", "1.5/3", 4, "4"].map(n), [1, -0.1, 0, 0.5, 4, 4]);
  assert.equal(readFraction(" 7 ／ 14 ").text, "7/14");
  for (const bad of ["1/0", "1/", "/2", "1/2/3", "1/-2", "a/b", "1"]) assert.equal(readFraction(bad), null, bad);
});
test("a number or a fraction typed where numbers and words both fit is a number; words stay words", () => {
  const set = (v) => { const vm = make([{ ...block("event_onstage"), next: { block: block("data_setcell", { CELL: block("data_get", {}, { VAR: { id: "v" } }), VALUE: v }) } }]); vm.greenFlag(); vm.tick(); return vm.report("A", gold()); };
  assert.equal(set("7/7"), 1); assert.equal(set("-1/10"), -0.1); assert.equal(set("0/5"), 0);
  assert.equal(set("3"), 3); assert.equal(set("-.5e3"), -500); for (const w of ["007", "0x10", "1e999", "Infinity", "NaN", "true", "3 只", "1.", ""]) assert.equal(set(w), w); assert.equal(set(block("op_join", { A: "3", B: "" })), "3"); assert.equal(set("1/0"), "1/0"); assert.equal(set(block("op_join", { A: "7/", B: "7" })), "7/7");
  const vm = make();
  assert.equal(vm.report("A", block("op_gt", { A: 1, B: "1/2" })), true); assert.equal(vm.report("A", block("op_lt", { A: "1/3", B: "1/2" })), true);
  assert.equal(vm.report("A", block("op_equals", { A: "7/7", B: 1 })), true);
  assert.equal(vm.report("A", block("op_join", { A: "7/7", B: "" })), "7/7");
});
test("templates are saved as they are written; a file with one that cannot be read is refused", () => {
  const known = new Set(["op_format", "la_number", "la_text", "data_get", "data_importboard"]);
  const p = project([words("{a}{}", { a: gold(), "#1": "x" }), { type: "data_importboard", id: "I", extraState: { cells: ["v"] } }]);
  assert.deepEqual(parseProject(writeProject(p), known).sprites[0].scripts, p.sprites[0].scripts);
  assert.throws(() => parseProject(writeProject(project([words("{a")])), known), /\{a/);
  assert.throws(() => parseProject(writeProject(project([block("op_format")])), known));
});
test("the math is the copy from CatsUp, and nothing that moves things uses the browser's own", async () => {
  const dir = new URL("../src/", import.meta.url), text = await readFile(new URL("exact-math/exact.ts", dir), "utf8");
  assert.equal(createHash("sha256").update(text.slice(text.indexOf("\n") + 1)).digest("hex"), (await readFile(new URL("exact-math/SHA256", dir), "utf8")).trim());
  for (const f of await readdir(dir)) if (["vm.ts", "geometry.ts", "calc.ts", "graphics.ts"].includes(f)) assert.doesNotMatch(await readFile(new URL(f, dir), "utf8"), /Math\.(a?(sin|cos|tan)h?|atan2|exp|expm1|log\w*|pow|hypot|cbrt)\b|[\w)] \*\* /, f);
});

test("a variable put into a text: a hole with its name, where it was let go", () => {
  const put = (text, at, name, ...fits) => withHole(text, at, name, (q) => fits.includes(q));
  assert.deepEqual(put("有枚", 1, "金币"), { text: "有{金币}枚", slot: "金币" });
  assert.deepEqual(put("{金币}{金币2}", 0, "金币"), { text: "{金币3}{金币}{金币2}", slot: "金币3" });
  assert.deepEqual(put("{金币}", 4, "金币", "金币"), { text: "{金币}{金币}", slot: "金币" });
  assert.equal(put("", 0, "a.b{c}:!").slot, "a_b_c___");
  for (const name of ["金币", "a.b", "#1", "{}", " "]) assert.doesNotThrow(() => readTemplate(put("x{}y", 1, name).text), name);
});
test("a text on several lines, and where its characters stand in what was written", () => {
  assert.equal(make().report("A", words("第一行\n{a}\n", { a: 3 })), "第一行\n3\n");
  assert.deepEqual(readMarks("{{a{b:.1f}\n").map((m) => [m.from, m.to, m.char ?? m.slot]), [[0, 2, "{"], [2, 3, "a"], [3, 10, "b"], [10, 11, "\n"]]);
});

test("the sine of degrees: 0 at every half turn, 1 at a quarter", () => {
  assert.deepEqual([0, 90, 180, 270, 360, -90, 720].map((d) => FN1.sind(d) + 0), [0, 1, 0, -1, 0, -1, 0]);
  assert.ok(Math.abs(FN1.sind(30) - 0.5) < 1e-15);
});
