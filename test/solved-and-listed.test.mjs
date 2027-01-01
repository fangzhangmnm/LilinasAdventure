// The blocks for equations, tables of a function, sequences, statistics, and lists of words: what they give, and what they say when they cannot. Where it says so, compared with NumPy 2.5.1 and SciPy 1.18.1.
// created 2026-12-31 by Claude Code
import { keyed } from "./keyed.mjs";
import { withBorn } from "./born.mjs";
import { paced } from "./paced.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { polynomialRoots, rootsOf } from "../src/polynomials.ts";
import { complexHarmonic, spinHarmonic } from "../src/numeric.ts";
import { MODELS, fitted, summary } from "../src/statistics.ts";
import { SEVERAL } from "../src/outputs.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { flat, im, re, shapeOf } from "../src/tensor/index.ts";
import { textOf } from "../src/values.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

let made = 0;
const b = (type, inputs = {}, fields = {}, extraState) => paced(keyed({ type, id: `b${made++}`, fields, ...(extraState ? { extraState } : {}), inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? b("la_number", {}, { NUM: v }) : typeof v === "string" ? b("la_text", {}, { TEXT: v }) : v }])) }));
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const row = (...all) => b("op_table", Object.fromEntries(all.map((v, i) => [`C${i}`, v])), {}, { shape: [all.length] });
const letter = (index) => b("op_index", {}, {}, { index }), times = (A, B) => b("op_multiply", { A, B }), plus = (A, B) => b("op_add", { A, B });
const split = (TEXT, BY = ",") => b("text_split", { TEXT, BY });
const NAMES = ["p", "q", "r", "s", "t", "u"];
function world(blocks = []) {
  const sprite = { id: "A", name: "A", costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "none", size: 100, visible: true, scripts: { languageVersion: 0, blocks } };
  const vm = new Vm(withBorn({ ...oneScene(sprite), variables: NAMES.map((id) => ({ id, name: id, value: 0, shown: false, spriteId: null })), messages: [], sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }), new Map());
  vm.heard = []; listen(vm, vm.heard);
  return vm;
}
/** Everything a block with outputs gives, in order, and what was said. */
function run(type, inputs, fields = {}, state = {}) {
  const names = SEVERAL.get(type).outs.map((q) => q.name);
  const vm = world([stack(b("event_onstage"), b(type, inputs, fields, { ...state, outs: Object.fromEntries(names.map((q) => [q, `o.${q}`])) }), ...names.map((q, i) => b("data_setcell", { CELL: b("data_get", {}, { VAR: { id: NAMES[i] } }), VALUE: letter(`o.${q}`) })))]);
  vm.greenFlag(); vm.tick();
  return [names.map((_, i) => vm.variables.get(NAMES[i]).value), vm.heard];
}
const ask = (block) => { const vm = world(); return [vm.report("A", block), vm.heard]; };
const near = (a, c, by = 1e-12) => assert.ok(Math.abs(a - c) <= by * Math.max(1, Math.abs(c)), `${a} is not ${c}`);
const all = (x) => flat(x).map((v) => [re(v), im(v)]);
const from = (...roots) => roots.reduce((p, x) => { const q = [...p, 0]; p.forEach((v, i) => { q[i + 1] -= v * x; }); return q; }, [1]);

test("equations of the second and third degree: each real root once and from the smallest, or all of them", () => {
  assert.deepEqual(run("math_quadratic", { A: 1, B: -3, C: 2 }), [[1, 2], []]);
  assert.deepEqual(run("math_cubic", { A: 1, B: -6, C: 11, D: -6 }), [[1, 2, 3], []]);
  const [once, says] = run("math_quadratic", { A: 1, B: -2, C: 1 }); assert.deepEqual(once, [1, NaN]); assert.equal(says.length, 1); assert.match(says[0], /重根只算一个/);
  assert.deepEqual(run("math_quadratic", { A: 1, B: -2, C: 1 }, { ROOTS: "complex" }), [[1, 1], []]);
  assert.ok(run("math_quadratic", { A: 1, B: 0, C: 1 })[0].every(Number.isNaN));
  const [pair, none] = run("math_quadratic", { A: 1, B: 0, C: 1 }, { ROOTS: "complex" }); assert.deepEqual(pair.map((x) => [re(x), im(x)]), [[0, -1], [0, 1]]); assert.deepEqual(none, []);
  assert.deepEqual(run("math_quadratic", { A: 0, B: 2, C: -4 })[0], [2, NaN], "of a lower degree");
  assert.match(run("math_quadratic", { A: row(1, 2), B: 1, C: 1 })[1][0], /一组数/);
  // next to each other, far apart, twice and three times; and where taking one number from another would lose everything
  for (const roots of [[1, 2], [1e-8, 1e8], [-3, 0]]) rootsOf(from(...roots)).real.forEach((x, i) => near(x, roots[i], 1e-15));
  assert.equal(rootsOf([1, 1e10, 1]).real[1], -1e-10); assert.deepEqual(rootsOf([1, -0.2, 0.01]).real, [0.1]);
  for (const roots of [[1, 2, 3], [1e-6, 1, 1e6], [-5, 0, 0.25], [-7, -7, 2], [-1, 4, 4], [0.3, 0.3, 0.7], [0.1, 0.1, 0.1], [0, 0, 5]]) {
    const { real, all: every } = rootsOf(from(...roots)), once = [...new Set(roots)];
    assert.equal(real.length, once.length, String(roots)); real.forEach((x, i) => near(x, once[i], 2e-15)); assert.equal(every.length, 3);
  }
  const one = rootsOf([1, 0, 0, -1]); assert.deepEqual(one.real, [1]); near(im(one.all[0]), -Math.sqrt(3) / 2); near(re(one.all[1]), -0.5);
});

test("all roots of a polynomial, as roots in NumPy", () => {
  const five = [[-0.5516854634589818, -1.253348860277205], [-0.5516854634589818, 1.253348860277205], [0.8057864693890324, -1.2229047133744106], [0.8057864693890324, 1.2229047133744106], [1.4917979881399017, 0]];
  const same = (got, want) => { assert.equal(got.length, want.length); got.forEach(([x, y], i) => { near(x, want[i][0], 1e-14); near(y, want[i][1], 1e-14); }); };
  same(all(ask(b("op_polyroots", { A: row(1, -2, 3, -4, 5, -6) }))[0]), five);
  same(all(ask(b("op_polyroots", { A: row(-6, 5, -4, 3, -2, 1) }, { COEFFICIENTS: "rising" }))[0]), five);
  same(all(ask(b("op_polyroots", { A: split("1,-2,3,-4,5,-6") }))[0]), five);
  same(all(ask(b("op_polyroots", { A: row(1, b("la_number", {}, { NUM: "2i" }), b("la_number", {}, { NUM: "-3+i" }), 4) }))[0]), [[-1.9963514258964716, -0.6094115488738077], [0.6528500966890144, 0.5043677122144599], [1.3435013292074587, -1.8949561633406509]]);
  assert.deepEqual(flat(polynomialRoots([0, 0, 1, -3, 2, 0])), [0, 1, 2], "a highest power that is not there, and a root at 0");
  assert.match(ask(b("op_polyroots", { A: row(0, 5) }))[1][0], /没有一个带 x/); assert.match(ask(b("op_polyroots", { A: 5 }))[1][0], /一排数/);
});

test("a complex number by its modulus and its angle; the complex spherical harmonics as sph_harm_y in SciPy", () => {
  const [z] = ask(b("op_complexpolar", { A: 2, B: 90 }, { ANGLE: "degrees" })); assert.deepEqual([re(z), im(z)], [0, 2]);
  const [w] = ask(b("op_complexpolar", { A: 5, B: 1 })); near(re(w), 5 * Math.cos(1)); near(im(w), 5 * Math.sin(1));
  assert.deepEqual(shapeOf(ask(b("op_complexpolar", { A: 1, B: row(0, 1, 2) }))[0]), [3]);
  const SCIPY = [[1, 1, 0.7, 0.3, -0.2126325305827379, -0.06577494955546766], [2, -1, 1.1, 2, -0.12996319938623024, -0.28397477141591804], [3, 2, 0.4, -1.2, -0.10526048196681305, -0.0964201056195111], [3, 3, 2, 0.9, 0.28358945127474794, -0.1340605689397429], [5, -3, 1.3, 0.5, -0.007793569536843024, 0.10990039692650809], [4, 0, 0.2, 7, 0.6850401565207941, 0], [20, -7, 1, 1, -0.2725827962473474, 0.2375417279151049]];
  for (const [A, B, C, D, x, y] of SCIPY) for (const PHASE of ["signed", "plain"]) { const [v] = ask(b("op_complexharmonic", { A, B, C, D }, { PHASE })), by = PHASE === "plain" && B > 0 && B % 2 ? -1 : 1; near(re(v), by * x); near(im(v), by * y); }
  const [none, says] = ask(b("op_complexharmonic", { A: 1.5, B: 0, C: 0, D: 0 })); assert.ok(Number.isNaN(re(none))); assert.match(says[0], /第 1 个槽.*整数/); assert.equal(says.length, 1);
});

test("the spin-weighted ones, by ð from those without, worked out to 40 digits with mpmath", () => {
  const WANT = [[-2, 2, 2, 0.7, 0.3, 0.40538009345391074, 0.27733544330081544], [-2, 2, -2, 0.7, 0.3, 0.007197298070972845, -0.004923936530959181], [-2, 3, 1, 1.1, 2, -0.05738200794791483, 0.1253819748001832], [2, 4, -3, 2, 0.9, 0.2032365247685931, 0.09607552050099775], [1, 1, 0, 0.5, 0, 0.16563871869489602, 0], [1, 5, 4, 1.3, -0.5, -0.17081278081239556, -0.3732327352296366], [-1, 1, 1, 0.4, 1, -0.2535733888095139, -0.39491715449885795], [2, 7, 0, 0.2, 7, 0.24981393943384203, 0], [0, 3, -2, 1, 1, -0.16270707338254028, -0.35552144137546776], [-2, 12, 5, 2.5, 0.1, 0.39897479781704664, 0.2179609254323755]];
  for (const [A, B, C, D, E, x, y] of WANT) { const [v, says] = ask(b("op_spinharmonic", { A, B, C, D, E })); near(re(v), x, 1e-14); near(im(v), y, 1e-14); assert.deepEqual(says, []); }
  // without a spin they are the complex ones, in both signs; over the sphere the square of each is 1, for large l as well
  for (let l = 0; l <= 6; l++) for (let m = -l; m <= l; m++) for (const signed of [true, false]) for (const norm of ["one", "fourPi", "racah"]) spinHarmonic(0, l, m, 1.234, 0.5, { signed, norm }, true).forEach((v, i) => near(v, complexHarmonic(l, m, 1.234, 0.5, { signed, norm })[i], 1e-13));
  for (const [s, l, m] of [[-2, 2, -1], [2, 9, 9], [1, 300, -299], [-2, 1500, 700]]) { let sum = 0; const n = 8000; for (let i = 0; i < n; i++) { const t = (Math.PI * (i + 0.5)) / n; sum += spinHarmonic(s, l, m, t, 0, { signed: true, norm: "one" }, true)[0] ** 2 * Math.sin(t); } near((sum * 2 * Math.PI * Math.PI) / n, 1, 1e-6); }
  assert.ok(Number.isNaN(re(ask(b("op_spinharmonic", { A: -2, B: 1, C: 0, D: 1, E: 0 }))[0])), "no less than 2 with a spin of 2"); assert.match(ask(b("op_spinharmonic", { A: 0.5, B: 1, C: 0, D: 1, E: 0 }))[1][0], /整数/);
});

test("the harmonics by their menus: each says another habit, and what the file leaves out is the first", () => {
  const one = (type, inputs, fields) => ask(b(type, inputs, fields))[0], at = { A: 3, B: 1, C: 0.7, D: 0.4 }, by = (fields, type = "op_realharmonic") => re(one(type, at, fields)) / re(one(type, at));
  near(by({ NORM: "fourPi" }), Math.sqrt(4 * Math.PI)); near(by({ NORM: "racah" }), Math.sqrt((4 * Math.PI) / 7)); near(by({ PHASE: "signed" }), -1); near(by({ PHASE: "plain" }, "op_complexharmonic"), -1);
  near(one("op_realharmonic", { A: 3, B: 1, C: 60, D: 30 }, { ANGLE: "degrees" }), one("op_realharmonic", { A: 3, B: 1, C: Math.PI / 3, D: Math.PI / 6 }));
  // the real ones are √2 times the real part, or the imaginary one, whichever the sign is
  for (const PHASE of ["plain", "signed"]) { near(one("op_realharmonic", at, { PHASE }), Math.SQRT2 * re(one("op_complexharmonic", at, { PHASE }))); near(one("op_realharmonic", { ...at, B: -1 }, { PHASE }), Math.SQRT2 * im(one("op_complexharmonic", at, { PHASE }))); }
  for (const [A, sign] of [[-1, -1], [2, 1]]) { const spin = { A, B: 3, C: 1, D: 0.7, E: 0.4 }; near(re(one("op_spinharmonic", spin, { EDTH: "plus" })), sign * re(one("op_spinharmonic", spin))); }
  assert.deepEqual(flat(one("op_polyroots", { A: row(1, -6, 11, -6) }, { ORDER: "descending" })), [3, 2, 1]);
});

test("a table of a function: what it went through, what came of it, and both side by side", () => {
  const table = (FROM, TO, STEP, EACH) => run("math_table", { FROM, TO, STEP, EACH }, { INDEX: "x" }, { index: "x" });
  const [[whole, x, y], says] = table(1, 3, 1, times(letter("x"), letter("x"))); assert.deepEqual(says, []);
  assert.equal(textOf(whole), "[[1, 1], [2, 4], [3, 9]]"); assert.deepEqual([flat(x), flat(y)], [[1, 2, 3], [1, 4, 9]]);
  assert.equal(shapeOf(table(0, 0.3, 0.1, 1)[0][1])[0], 4, "the end is in it"); assert.deepEqual(flat(table(3, 0, -2, 1)[0][1]), [3, 1]);
  const [[wide, , two]] = table(1, 2, 1, row(letter("x"), times(letter("x"), 10))); assert.equal(textOf(wide), "[[1, 1, 10], [2, 2, 20]]"); assert.deepEqual(shapeOf(two), [2, 2]);
  for (const [inputs, why] of [[[1, 3, 0, 1], /步长是 0/], [[1, 3, -1, 1], /一行也没有/], [[1, 3, 1, b("op_filled", { VALUE: 1, SIZE_i: 2, SIZE_j: 2 }, {}, { axes: ["i", "j"] })], /2 × 2/], [[1, 1e9, 1, 1], /太大/], [[1, 3, 1, b("op_filled", { VALUE: 1, SIZE_i: letter("x") }, {}, { axes: ["i"] })], /前后不一样/]]) { const [none, heard] = table(...inputs); assert.ok(none.every(Number.isNaN)); assert.equal(heard.length, 1); assert.match(heard[0], why); }
});

test("a sequence: each out of the one before it", () => {
  const sequence = (FIRST, EACH, COUNT) => ask(b("op_sequence", { FIRST, EACH, COUNT }, { NAME_a: "a", NAME_n: "n" }, { axes: ["a", "n"] }));
  assert.deepEqual(flat(sequence(1, times(letter("a"), 2), 6)[0]), [1, 2, 4, 8, 16, 32]); assert.deepEqual(flat(sequence(1, times(letter("a"), letter("n")), 5)[0]), [1, 2, 6, 24, 120], "the second one is number 2");
  assert.deepEqual(flat(sequence(7, 1, 1)[0]), [7]);
  const at = (i) => b("op_at", { A: letter("a"), I0: i }, {}, { indices: 1 }), [pairs] = sequence(row(0, 1), row(at(1), plus(at(0), at(1))), 8);
  assert.deepEqual(shapeOf(pairs), [8, 2]); assert.deepEqual(flat(pairs).filter((_, i) => i % 2 === 0), [0, 1, 1, 2, 3, 5, 8, 13], "Fibonacci");
  for (const [inputs, why] of [[[1, 1, 0], /从 1 起的整数/], [[1, 1, 2.5], /2\.5/], [[1, row(1, 2), 3], /前后不一样/], [[1, 1, 1e9], /太大/]]) { const [none, heard] = sequence(...inputs); assert.ok(Number.isNaN(none)); assert.equal(heard.length, 1); assert.match(heard[0], why); }
});

const X = [1, 2, 3, 5, 8, 13], Y = [2.1, 3.9, 6.5, 9.1, 17, 24];
test("one row of numbers, as mean and std in NumPy", () => {
  const [got, says] = run("math_summary", { A: row(...Y) }); [10.433333333333334, 7.70879728333516, 6, 62.6, 24, 2.1].forEach((v, i) => near(got[i], v)); assert.deepEqual(says, []);
  near(run("math_summary", { A: row(...Y) }, { DIVISOR: "less" })[0][1], 8.444564326634422);
  assert.deepEqual(run("math_summary", { A: split("2 4 4 4 5 5 7 9", " ") })[0], [5, 2, 8, 40, 9, 2], "a list of words that are numbers");
  assert.equal(summary([1e16, 1, -1e16], 0).sum, 1); assert.equal(run("math_summary", { A: b("op_filled", { VALUE: 3, SIZE_i: 2, SIZE_j: 2 }, {}, { axes: ["i", "j"] }) })[0][2], 4);
  const [one, few] = run("math_summary", { A: row(3) }, { DIVISOR: "less" }); assert.equal(one[0], 3); assert.ok(Number.isNaN(one[1])); assert.match(few[0], /至少要两个数/);
  assert.match(run("math_summary", { A: 3 })[1][0], /单个数/); assert.match(run("math_summary", { A: b("list_empty") })[1][0], /空的/); assert.match(run("math_summary", { A: row(b("la_number", {}, { NUM: "i" })) })[1][0], /复数/);
});
test("two rows: the seven curves, as linregress, polyfit and curve_fit", () => {
  const WANT = { line: [0.4842105263157901, 1.8654605263157895, 0, 0.9890083432807473], quadratic: [-0.4670931370894267, 2.3191624751038074, -0.03239206022347511, 0.9924493802812763], logarithmic: [-1.002387553574362, 8.528192461097891, 0, 0.8959152629359856], inverse: [17.577817803779844, -19.17762392984782, 0, 0.6085015663985773],
    exponential: [2.798135763428805, 0.18814179008480467, 0, 0.8692107324357332], power_of_b: [2.798135763428805, 1.207004644508014, 0, 0.8692107324357332], power: [2.0882101120275625, 0.9665438537673416, 0, 0.9943122390867064] };
  const DIRECT = { exponential: [4.394851132714174, 0.13446822793723584, 0, 0.9138766696663206], power: [2.2439731144337975, 0.9318862583156536, 0, 0.990461200964698] };
  for (const MODEL of MODELS) { const [got, says] = run("math_fit", { X: row(...X), Y: row(...Y), AT: 4 }, { MODEL }); WANT[MODEL].forEach((v, i) => near(got[i], v, 1e-11)); assert.ok(Number.isFinite(got[4])); assert.deepEqual(says, []); }
  for (const [MODEL, want] of Object.entries(DIRECT)) want.forEach((v, i) => near(run("math_fit", { X: row(...X), Y: row(...Y), AT: 4 }, { MODEL, WAY: "direct" })[0][i], v, 1e-7)); // curve_fit itself is no closer
  const exact = fitted(X, X.map((x) => 3 * Math.exp(-0.7 * x)), "exponential", true); near(exact.a, 3); near(exact.b, -0.7); near(exact.r2, 1);
  const below = fitted(X, X.map((x) => -2 * Math.exp(0.2 * x)), "exponential", true); near(below.a, -2); near(below.b, 0.2);
  assert.deepEqual(flat(run("math_fit", { X: split("1,2,3"), Y: split("3,5,7"), AT: row(10, 20) })[0][4]), [21, 41], "lists, and several to estimate");
  const far = fitted([2020, 2021, 2022, 2023], [1, 4, 9, 16], "quadratic", false); near(far.c, 1, 1e-9); near(far.r2, 1);
  for (const [inputs, MODEL, why] of [[[row(1, 2), row(1, 2, 3)], "line", /一样多/], [[row(1, 1), row(1, 2)], "line", /点不够/], [[row(1, 2), row(1, 2)], "quadratic", /点不够/], [[row(0, 1, 2), row(1, 2, 3)], "power", /取对数/], [[row(0, 1, 2), row(1, 2, 3)], "inverse", /x 里有 0/], [[row(1, 2, 3), row(1, -2, 3)], "exponential", /取对数/]]) {
    const [none, says] = run("math_fit", { X: inputs[0], Y: inputs[1], AT: 1 }, { MODEL }); assert.ok(none.every((v) => Number.isNaN(v))); assert.equal(says.length, 1, MODEL); assert.match(says[0], why);
  }
});

test("words into a list and back", () => {
  assert.deepEqual(ask(split("a,b,,c"))[0], { items: ["a", "b", "", "c"] }); assert.deepEqual(ask(split("你好🐱", ""))[0], { items: ["你", "好", "🐱"] }); assert.deepEqual(ask(split(""))[0], { items: [""] });
  assert.deepEqual(ask(b("text_joinlist", { LIST: split("1,2,3"), BY: " + " })), ["1 + 2 + 3", []]); assert.match(ask(b("text_joinlist", { LIST: 5, BY: "," }))[1][0], /要接一张列表/);
});

test("the file: a letter with outputs, and the two names of a sequence", () => {
  const outs = (type, state = {}) => ({ ...state, outs: Object.fromEntries(SEVERAL.get(type).outs.map((q) => [q.name, `${type}.${q.name}`])) });
  const again = (...blocks) => { const text = readFileSync(new URL("../experiments/outputs/two-rays.json", import.meta.url), "utf8"), p = parseProject(text, null); p.sprites.find((q) => q.kind === "sprite").scripts.blocks = blocks; return parseProject(writeProject(p), null).sprites.find((q) => q.kind === "sprite").scripts.blocks; };
  const table = b("math_table", { FROM: 1, TO: 2, STEP: 1, EACH: letter("x") }, { INDEX: "" }, outs("math_table", { index: "x", number: 3 })), fit = b("math_fit", { AT: 1 }, { MODEL: "power", WAY: "direct" }, outs("math_fit")), one = (state, fields = { NAME_a: "a", NAME_n: "n" }) => b("op_sequence", { FIRST: 1, EACH: letter("a"), COUNT: 2 }, fields, state);
  assert.deepEqual(again(table, fit, one({ axes: ["a", "n"] })).map((q) => q.extraState), [table, fit, { extraState: { axes: ["a", "n"] } }].map((q) => q.extraState));
  for (const [block, why] of [[one({ axes: ["a"] }), /two/], [one({ axes: ["a", "n"] }, { NAME_a: "a" }), /name/], [b("math_fit", {}, { MODEL: "wiggle" }, outs("math_fit")), /wiggle/], [b("math_table", {}, { INDEX: "" }, outs("math_table", { index: "x" })), /number/], [b("math_table", {}, { INDEX: "x" }, { index: "x" }), /outputs/]]) assert.throws(() => again(block), why);
});
