// Formulas, templates, and the two blocks that use them. created 2026-12-26 by Claude Code
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { CALCS } from "../src/calc.ts";
import { FormulaError, calculate, readFormula } from "../src/formula.ts";
import { makeMask } from "../src/geometry.ts";
import { FORMAT, FORMAT_VERSION, parseProject, writeProject } from "../src/project.ts";
import { TemplateError, fill, readTemplate } from "../src/template.ts";
import { readFraction } from "../src/values.ts";
import { Vm } from "../src/vm.ts";

const R = String.raw;
const calc = (tex, values = {}, trouble) => { const f = readFormula(tex); for (const s of f.slots) assert.ok(s in values, `${tex}: slot ${s} is not expected`); return calculate(f, f.slots.map((s) => values[s]), trouble); };
const is = (tex, want, values) => { const got = calc(tex, values); assert.ok(Object.is(got, want) || Math.abs(got - want) < 1e-12 * Math.max(1, Math.abs(want)), `${tex} = ${got}, not ${want}`); };
const refused = (...list) => { for (const tex of list) assert.throws(() => readFormula(tex), FormulaError, `${tex} was not refused`); };

test("the four operations, brackets, fractions, powers, roots", () => {
  is(R`\frac{A+B}{C}`, 5, { A: 7, B: 3, C: 2 });
  is("1+2*3", 7); is(R`2 \times 3 \div 4`, 1.5); is("8/4/2", 1); is("-x^2", -9, { x: 3 }); is("2^{-1}", 0.5); is("(a+b)^2", 25, { a: 2, b: 3 });
  is(R`\frac{1}{2} g t^2`, 20, { g: 10, t: 2 }); is("2(x+1)", 8, { x: 3 }); is("(x+1)(x-1)", 8, { x: 3 }); is("ab", 6, { a: 2, b: 3 });
  is(R`\sqrt{2}`, Math.SQRT2); is(R`\sqrt[3]{-8}`, -2); is(R`\sqrt[5]{-32}`, -2); is(R`\left( 1 + 2 \right) 3x`.replace("3x", "x"), 9, { x: 3 }); is(".5", 0.5); is("[1+2]a", 6, { a: 2 });
  is(R`\{1+2\}a`, 6, { a: 2 }); is("1/0", Infinity); is("a-(-b)", 3, { a: 1, b: 2 });
});
test("each letter is one socket, in the order they come up, and is read once", () => {
  assert.deepEqual(readFormula(R`B-A+\alpha B`).slots, ["B", "A", "α"]);
  assert.deepEqual(readFormula(R`\text{速度} t + e^{\pi}`).slots, ["速度", "t"]);
  assert.deepEqual(readFormula(R`\sum_{k=1}^{n} k x`).slots, ["n", "x"]);
});
test("functions", () => {
  is(R`\sin(90^\circ)`, 1); is(R`\sin(A^{\circ})`, 0.5, { A: 30 }); is(R`\cos \pi`, -1); is(R`\sin 2x`, Math.sin(6), { x: 3 }); is(R`\sin^2 x + \cos^2 x`, 1, { x: 0.7 });
  is(R`\sin x \cos y`, Math.sin(1) * Math.cos(2), { x: 1, y: 2 }); is(R`2\sin(x)y`, 2 * Math.sin(1) * 5, { x: 1, y: 5 }); is(R`\ln e`, 1); is(R`\log 1000`, 3); is(R`\log_2 8`, 3); is(R`\log_{3} 81`, 4);
  is(R`\max(a, b, 3)`, 3, { a: 1, b: 2 }); is(R`\min(a,b)`, 1, { a: 1, b: 2 }); is(R`\exp(0)`, 1); is(R`\arctan 1`, Math.PI / 4); is(R`\sin \cos 0`, Math.sin(1)); is(R`\sin\frac{\pi}{2}`, 1);
  const op = (n, args, want) => is(`\\operatorname{${n}}(${args})`, want);
  op("clamp", "120, 0, 100", 100); op("clamp", "-5, 0, 100", 0); op("lerp", "10, 20, 0.25", 12.5); op("step", "2, 1", 0); op("step", "2, 2", 1); op("smoothstep", "0, 10, 5", 0.5);
  op("sign", "-3", -1); op("fract", "-1.25", 0.75); op("mod", "-1, 3", 2); op("floor", "-1.5", -2); op("ceil", "1.2", 2); op("round", "2.5", 3); op("trunc", "-1.5", -1); op("atan2", "1, 1", Math.PI / 4); op("hypot", "3, 4", 5); op("hypot", "2, 3, 6", 7);
  is(R`|x|`, 3, { x: -3 }); is(R`|a||b|`, 6, { a: -2, b: 3 }); is(R`2|x-1|`, 8, { x: -3 }); is(R`\left|a|b|c\right|`, 6, { a: 1, b: -2, c: -3 }); is(R`\lfloor x \rfloor + \lceil x \rceil`, 3, { x: 1.5 }); is(R`-7 + (a \bmod 3)`, -5, { a: -1 }); is(R`x \bmod 3`, 2, { x: -1 });
});
test("cases go from the top; sums and products", () => {
  const f = R`\begin{cases} 0 & x < 0 \\ x & 0 \le x \le 100 \\ 100 & \text{否则} \end{cases}`;
  is(f, 0, { x: -4 }); is(f, 40, { x: 40 }); is(f, 100, { x: 400 });
  is(R`1 + \begin{cases} 1 & a = 1 \land b > 2 \\ 2 & \lnot(a = 1) \text{或} b = 0 \\ 3 & \text{otherwise} \\ \end{cases}`, 2, { a: 1, b: 3 });
  is(R`\begin{cases} 1 & (a+1) > 2 \\ 2 & (a > 0 \lor a < -5) \end{cases}`, 2, { a: 1 });
  const said = []; assert.ok(Number.isNaN(calc(R`\begin{cases} 1 & x > 0 \end{cases}`, { x: 0 }, (t) => said.push(t)))); assert.deepEqual(said, ["no-case"]);
  is(R`\sum_{k=1}^{n} k`, 5050, { n: 100 }); is(R`\sum^{3}_{i=1} \sum_{j=1}^{i} i j`, 25); is(R`\prod_{k=1}^{5} k`, 120); is(R`\sum_{k=1}^{0} k`, 0); is(R`\prod_{k=1}^{0} k`, 1);
  is(R`\sum_{k=1}^{3} (k+1) + 1`, 10); is(R`1 + 2\sum_{k=1}^{3} k^2`, 29); is(R`(\sum_{k=1}^{3} k) + 1`, 7); is(R`\sum_{k=1}^{4} \frac{(-1)^k}{k}`, -1 + 1 / 2 - 1 / 3 + 1 / 4);
  const b = []; calc(R`\sum_{k=1}^{n} k`, { n: 2.5 }, (t) => b.push(t)); calc(R`\sum_{k=1}^{n} k`, { n: Infinity }, (t) => b.push(t)); assert.deepEqual(b, ["bounds", "bounds"]);
});
test("what can be read in two ways is refused", () => {
  refused("1/2x", "a/bc", "2 3", "x2", "(a)2", "x^2^3", "x^10", R`\frac12`, R`a + b \bmod c`, R`2a \bmod 3`, R`a \bmod b \bmod c`, R`-a \bmod b`, "|a|b|c|", R`\sin(x)^2`, R`\sin^{-1} x`, R`\sin x / 2`, R`\sin x(y+1)`, R`\sin -x`,
    R`\sum_{k=1}^{3} k + 1`, R`\prod_{k=1}^{3} k / 2`, R`\prod_{k=1}^{3} k \cdot 2`, R`k + (\sum_{k=1}^{3} k)`, R`\sum_{k=1}^{3} \sum_{k=1}^{3} k`, R`\begin{cases} 1 & a<1 \land b<1 \lor c<1 \end{cases}`, "max(a,b)", "sin x", "a--b");
});
test("what it cannot calculate, or is not finished, is refused", () => {
  refused("", " ", "1+", R`\frac{1}{`, R`\frac{1}`, "(1", "1)", "}", "x_1", "x_{max}", R`\int x`, R`\begin{matrix} 1 \end{matrix}`, "f = x", "x < 1", "a, b", "x!", "x'", "速度", R`\mathrm{ab}`, R`\text{}`, R`\text{a{b}`, R`\operatorname{foo}(x)`, R`\operatorname{clamp}(1,2)`, R`\operatorname{clamp} x`, R`\max x`,
    "5%", R`\left( 1 \right.`, R`\sum k`, R`\sum_{k}^{3} k`, R`\begin{cases} 1 & 2 \end{cases}`, R`\begin{cases} x < 1 & 2 \end{cases}`, R`\begin{cases} 1 & \text{否则} \\ 2 & x<1 \end{cases}`, R`\begin{cases} 1 & x<1`, R`a \pm b`, R`\infty`, "|x", R`\constructor`, R`\text{否则}`, "a & b", "+");
  for (const tex of ["", "1/2x", "x_1", R`\int x`]) assert.throws(() => readFormula(tex), (e) => /[一-鿿]/.test(e.message));
});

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
const block = (type, inputs = {}, fields = {}) => ({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : typeof v === "string" ? block("la_text", {}, { TEXT: v }) : v }])) });
const formula = (tex, slots = {}) => block("op_formula", Object.fromEntries(Object.entries(slots).map(([k, v]) => [`SLOT_${k}`, v])), { TEX: tex });
const words = (t, slots = {}) => block("op_format", Object.fromEntries(Object.entries(slots).map(([k, v]) => [`SLOT_${k}`, v])), { TEMPLATE: t });
const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
const project = (blocks) => ({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, camera: { x: 0, y: 0 }, messages: [{ id: "m", name: "m" }], sounds: [], variables: [{ id: "v", name: "gold", value: 7, shown: true, spriteId: null }],
  costumes: [{ id: "c", name: "c", png: "data:image/png;base64,AAAA", unitsPerPixel: 3 }],
  sprites: [{ id: "A", name: "A", costumeIds: ["c"], costumeId: "c", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks } }] });
const make = (blocks = [], random) => { const vm = new Vm(project(blocks), new Map([["c", mask]]), random); vm.said = []; vm.onWarning = (w) => vm.said.push(w); return vm; };
const gold = () => block("data_get", {}, { VAR: { id: "v" } });

test("a formula feeds a template, and follows the variable", () => {
  const vm = make(), b = words("现有 {钱} 枚", { 钱: formula("A+B", { A: gold(), B: 3 }) });
  assert.equal(vm.report("A", b), "现有 10 枚");
  vm.variables.get("v").value = 20;
  assert.equal(vm.report("A", b), "现有 23 枚"); assert.deepEqual(vm.said, []);
});
test("a letter that is written twice is read once: A - A is 0 even for a random number", () => {
  let calls = 0;
  const vm = make([], () => { calls++; return calls / 10; });
  assert.equal(vm.report("A", formula("A-A", { A: block("op_random", { A: 1, B: 100 }) })), 0); assert.equal(calls, 1);
});
test("text that reads as a number is one; yes and no are 1 and 0", () => {
  const vm = make();
  assert.equal(vm.report("A", formula("A+B", { A: " 3 ", B: block("op_gt", { A: 2, B: 1 }) })), 4); assert.deepEqual(vm.said, []);
});
test("what is no number counts as 0, the script goes on, and it is said once", () => {
  const bad = formula("A+1", { A: "abc" });
  const vm = make([{ ...block("event_flag"), next: { block: block("control_forever", { DO: block("motion_changex", { DX: bad }) }) } }]);
  vm.greenFlag(); for (let i = 0; i < 5; i++) vm.tick();
  assert.equal(vm.sprite("A").x, 5); assert.equal(vm.running, true);
  assert.equal(vm.said.length, 1); assert.equal(vm.said[0].blockId, bad.id); assert.match(vm.said[0].text, /A 接到的是文字“abc”/);
  vm.greenFlag(); vm.tick(); assert.equal(vm.said.length, 2);
  for (const [b, say] of [[formula("A", { A: "" }), /空的/], [formula("A"), /空的/], [formula(R`\sqrt{A}`, { A: -1 }), /算不出数/], [formula(R`\begin{cases} 1 & A>0 \end{cases}`, { A: 0 }), /没有一段/], [words("{x:.1f}", { x: "abc" }), /x 接到/]]) {
    vm.said.length = 0; vm.report("A", b); assert.equal(vm.said.length, 1); assert.match(vm.said[0].text, say);
  }
});
const op = (type, x, FN) => block(`op_${type}`, Object.fromEntries(x.map((q, i) => ["ABC"[i], q])), FN ? { FN } : {});
test("the mathematics blocks work out what a formula says", () => {
  const vm = make(), same = (b, tex) => { const got = vm.report("A", b), want = calc(tex); assert.ok(Object.is(got, want), `${tex}: ${got}, not ${want}`); };
  same(op("power", [2, 0.5]), "2^{0.5}"); same(op("power", [-2, 3]), "(-2)^3"); same(op("sqrt", [2]), R`\sqrt{2}`); same(op("root", [-8, 3]), R`\sqrt[3]{-8}`); same(op("root", [-32, 5]), R`\sqrt[5]{-32}`); same(op("abs", [-3]), "|-3|"); same(op("floor", [-1.5]), R`\lfloor -1.5 \rfloor`); same(op("ceil", [1.2]), R`\lceil 1.2 \rceil`); same(op("negate", [3]), "-3"); same(op("degrees", [30]), R`30^\circ`);
  for (const f of ["sin", "cos", "tan", "arcsin", "arccos", "arctan", "sinh", "cosh", "tanh", "ln", "log", "exp"]) same(op("fn1", [0.7], f), `\\${f}(0.7)`);
  for (const f of ["asinh", "atanh", "sign", "fract", "round", "trunc"]) same(op("fn1", [-0.7], f), `\\operatorname{${f}}(-0.7)`);
  same(op("fn1", [2], "acosh"), R`\operatorname{acosh}(2)`); same(op("fn2", [3, 4], "min"), R`\min(3, 4)`); same(op("fn2", [3, 4], "max"), R`\max(3, 4)`);
  for (const f of ["atan2", "hypot", "step"]) same(op("fn2", [3, 4], f), `\\operatorname{${f}}(3, 4)`);
  for (const f of ["clamp", "lerp", "smoothstep"]) same(op("fn3", [3, 7, 4], f), `\\operatorname{${f}}(3, 7, 4)`);
  assert.ok(Math.abs(vm.report("A", op("fn1", [op("degrees", [30])], "sin")) - 0.5) < 1e-15); assert.deepEqual(vm.said, []);
});
test("constants, logarithms of any base, three numbers", () => {
  const vm = make(), is = (b, want) => assert.ok(Object.is(vm.report("A", b), want) || Math.abs(vm.report("A", b) - want) < 1e-12, `${b.type} ${want}`);
  is(op("constant", [], "pi"), Math.PI); is(op("constant", [], "e"), Math.E); is(op("log", [2, 8]), 3); is(op("log", [10, 1000]), 3); is(op("log", [3, 81]), 4);
  is(op("fn1", [Math.PI / 4], "cot"), 1); is(op("fn1", [0], "sec"), 1); is(op("fn1", [Math.PI / 2], "csc"), 1); is(op("fn3", [3, 1, 2], "min"), 1); is(op("fn3", [3, 1, 2], "max"), 3); is(op("fn3", [2, 3, 6], "hypot"), 7);
  assert.deepEqual(vm.said, []); is(op("log", [2, -1]), NaN); assert.equal(vm.said.length, 1);
});
test("they say so when something is no number, once, and go on", () => {
  const vm = make(), said = (b, value, ...texts) => { vm.said.length = 0; assert.ok(Object.is(vm.report("A", b), value)); assert.deepEqual(vm.said.map((w) => w.blockId), texts.map(() => b.id)); texts.forEach((t, i) => assert.match(vm.said[i].text, t)); };
  said(op("abs", ["abc"]), 0, /第 1 个槽 接到的是文字“abc”/); said(op("fn2", [3], "max"), 3, /第 2 个槽 接到的是空的/); said(op("sqrt", [-1]), NaN, /算不出数/); said(op("fn1", [-1], "ln"), NaN, /算不出数/);
  said(op("abs", [" -3 "]), 3); said(op("abs", [block("op_gt", { A: 2, B: 1 })]), 1); said(op("fn1", [0], "ln"), -Infinity);
});
test("at least, at most, not equal; words too, as with > < =", () => {
  const vm = make(), all = (A, B) => ["ge", "le", "ne"].map((t) => vm.report("A", op(t, [A, B])));
  assert.deepEqual(all(1, 2), [false, true, true]); assert.deepEqual(all("7/7", 1), [true, true, false]); assert.deepEqual(all("b", "A"), [true, false, true]); assert.deepEqual(all("Go", "go"), [true, true, false]);
});
test("if - then - otherwise hands over whatever is there, and works out one side only", () => {
  let calls = 0; const vm = make([], () => { calls++; return 0; }), pick = (COND, A, B) => vm.report("A", block("op_choose", { COND, A, B })), chance = () => block("op_random", { A: 1, B: 2 });
  const yes = block("op_gt", { A: 2, B: 1 }), no = block("op_lt", { A: 2, B: 1 });
  assert.equal(pick(yes, 5, chance()), 5); assert.equal(calls, 0); assert.equal(pick(no, 5, chance()), 1); assert.equal(calls, 1); assert.equal(pick(yes, "左", 1), "左");
  assert.equal(vm.report("A", block("op_choose", { A: 5, B: 6 })), 6); assert.deepEqual(vm.said, []);
});
test("a file with a function that is not there is refused", () => {
  const known = new Set([...Object.keys(CALCS), "la_number"]), open = (b) => parseProject(writeProject(project([b])), known);
  assert.deepEqual(open(op("fn1", [1], "sin")).sprites[0].scripts.blocks[0].fields, { FN: "sin" }); open(op("power", [1, 2]));
  for (const f of ["foo", "constructor", undefined]) assert.throws(() => open(op("fn1", [1], f)), /function/);
  assert.throws(() => open(op("fn2", [1, 2], "sin")), /sin/);
});
test("a number typed as a fraction", () => {
  const vm = make(), n = (NUM) => vm.report("A", block("la_number", {}, { NUM }));
  assert.deepEqual(["7/7", "-1/10", "0/5", "1.5/3", 4, "4"].map(n), [1, -0.1, 0, 0.5, 4, 4]);
  assert.equal(readFraction(" 7 ／ 14 ").text, "7/14");
  for (const bad of ["1/0", "1/", "/2", "1/2/3", "1/-2", "a/b", "1"]) assert.equal(readFraction(bad), null, bad);
});
test("a fraction typed where numbers and words both fit is a number; words stay words", () => {
  const set = (v) => { const vm = make([{ ...block("event_flag"), next: { block: block("data_set", { VALUE: v }, { VAR: { id: "v" } }) } }]); vm.greenFlag(); vm.tick(); return vm.report("A", gold()); };
  assert.equal(set("7/7"), 1); assert.equal(set("-1/10"), -0.1); assert.equal(set("0/5"), 0);
  assert.equal(set("3"), "3"); assert.equal(set("1/0"), "1/0"); assert.equal(set(block("op_join", { A: "7/", B: "7" })), "7/7");
  const vm = make();
  assert.equal(vm.report("A", block("op_gt", { A: 1, B: "1/2" })), true); assert.equal(vm.report("A", block("op_lt", { A: "1/3", B: "1/2" })), true);
  assert.equal(vm.report("A", block("op_equals", { A: "7/7", B: 1 })), true);
  assert.equal(vm.report("A", block("op_join", { A: "7/7", B: "" })), "7/7");
});
test("they are saved as they are written; a file with a formula that cannot be read is refused", () => {
  const known = new Set(["op_formula", "op_format", "la_number", "la_text", "data_get"]);
  const p = project([formula("A+B", { A: gold(), B: 3 }), words("{a}{}", { a: 1, "#1": "x" })]);
  const back = parseProject(writeProject(p), known);
  assert.deepEqual(back.sprites[0].scripts, p.sprites[0].scripts);
  assert.throws(() => parseProject(writeProject(project([formula("1/2x")])), known), /1\/2x/);
  assert.throws(() => parseProject(writeProject(project([block("op_format")])), known));
});
test("the math is the copy from CatsUp, and nothing that moves things uses the browser's own", async () => {
  const dir = new URL("../src/", import.meta.url), text = await readFile(new URL("exact-math/exact.ts", dir), "utf8");
  assert.equal(createHash("sha256").update(text.slice(text.indexOf("\n") + 1)).digest("hex"), (await readFile(new URL("exact-math/SHA256", dir), "utf8")).trim());
  for (const f of await readdir(dir)) if (["vm.ts", "geometry.ts", "formula.ts", "calc.ts"].includes(f)) assert.doesNotMatch(await readFile(new URL(f, dir), "utf8"), /Math\.(a?(sin|cos|tan)h?|atan2|exp|expm1|log\w*|pow|hypot|cbrt)\b|[\w)] \*\* /, f);
});
