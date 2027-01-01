// Tables of numbers, complex numbers and the products of them, as blocks: what comes out, what is said when it cannot be done, and what is in the file.
// The reckoning itself is tested in tensor.test.mjs.
// created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { FORMAT, FORMAT_VERSION, HABITS, parseProject, writeProject } from "../src/project.ts";
import { complex, flat, fromFlat, isApprox, isEqual, nested, revived, shapeOf } from "../src/tensor/index.ts";
import { takenFrom } from "../src/value-panel.ts";
import { elementText, glance, readComplex, readRows, textOf, typedElement } from "../src/values.ts";
import { Vm } from "../src/vm.ts";
import { en } from "../src/words/en.ts";
import { zh } from "../src/words/zh.ts";
import { keyed } from "./keyed.mjs";
import { oneScene } from "./one-scene.mjs";

let made = 0;
const block = (type, inputs = {}, fields = {}, extraState) => keyed({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: v }])), ...(extraState && { extraState }) });
const n = (NUM) => block("la_number", {}, { NUM });
const table = (shape, cells) => block("op_table", Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, typeof v === "object" ? v : n(v)])), {}, { shape });
const op = (type, A, B) => block(type, { A, ...(B && { B }) });
const M = { id: "M", name: "M", value: 0, shown: false, spriteId: null }, get = () => block("data_get", {}, { VAR: { id: "M" } });
const imported = { type: "data_importboard", id: "I", extraState: { cells: ["M"] } };
const sprite = (blocks) => ({ id: "A", name: "A", kind: "sprite", costumeIds: ["c"], costumeId: "c", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, onStage: true, parentId: "S", scripts: { languageVersion: 0, blocks } });
function world(blocks = [], variables = [M]) {
  const said = [], vm = new Vm({ ...oneScene(sprite(blocks)), variables: variables.map((v) => ({ ...v })), messages: [], sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }, new Map());
  vm.onDiagnostic = (d) => said.push(d);
  return { vm, said, ask: (b) => { said.length = 0; return vm.report("A", b); } };
}
const pauli = () => table([2, 2], { C0_1: "-i", C1_0: "i" });

test("a table: what is in a place is worked out, and an empty one is 0", () => {
  const { ask, said, vm } = world();
  vm.variables.get("M").value = 5;
  const got = ask(table([2, 2], { C0_0: op("op_add", n(1), n(2)), C0_1: get() }));
  assert.deepEqual([shapeOf(got), flat(got)], [[2, 2], [3, 5, 0, 0]]);
  assert.deepEqual(said, []);
  assert.deepEqual(shapeOf(ask(table([3], { C1: 4 }))), [3]);
  assert.equal(textOf(ask(table([2, 1], { C1_0: "7/7" }))), "[[0], [1]]");
});

test("complex numbers: typed in, reckoned with, and complex though the i is gone", () => {
  const { ask, said } = world();
  assert.equal(textOf(ask(n("-i"))), "-i");
  assert.equal(textOf(ask(op("op_multiply", n("i"), n("i")))), "-1+0i");
  assert.equal(textOf(ask(op("op_subtract", n("i"), n("i")))), "0+0i");
  assert.equal(textOf(ask(op("op_abs", n("3+4i")))), "5");
  assert.equal(ask(op("op_equals", op("op_multiply", n("i"), n("i")), n(-1))), true);
  assert.equal(ask(op("op_approx", op("op_multiply", n("i"), n("i")), n(-1))), true);
  assert.deepEqual(said, []);
  assert.equal(ask(op("op_gt", n("i"), n(0))), false);
  assert.match(said[0].text, /大小/);
});

test("Y times Y is the identity as matrices, and is something else place by place", () => {
  const { ask, said } = world();
  const one = nested([[1, 0], [0, 1]]);
  assert.ok(isEqual(ask(op("op_matmul", pauli(), pauli())), one));
  assert.ok(isEqual(ask(op("op_multiply", pauli(), pauli())), nested([[0, -1], [-1, 0]])));
  assert.deepEqual(said, []);
});

test("the dot product takes the conjugate of the left one; the cross products", () => {
  const { ask } = world();
  assert.equal(textOf(ask(op("op_dot", table([2], { C0: "i", C1: 1 }), table([2], { C0: 1, C1: 1 })))), "1-i");
  assert.deepEqual(flat(ask(op("op_cross", table([3], { C0: 1 }), table([3], { C1: 1 })))), [0, 0, 1]);
  assert.equal(ask(op("op_cross2", table([2], { C0: 1 }), table([2], { C1: 1 }))), 1);
});

test("what is asked of one matrix or vector, and the two products that keep every pair", () => {
  const { ask, said } = world(), A = () => table([2, 2], { C0_0: 1, C0_1: "2i", C1_0: 3, C1_1: 4 }), says = (type, a, b) => textOf(ask(op(type, a, b)));
  assert.equal(says("op_transpose", A()), "[[1, 3], [2i, 4]]"); assert.equal(says("op_adjoint", A()), "[[1, 3], [-2i, 4]]");
  assert.equal(says("op_det", A()), "4-6i"); assert.equal(says("op_trace", A()), "5+0i");
  assert.ok(isApprox(ask(op("op_matmul", A(), op("op_inverse", A()))), nested([[1, 0], [0, 1]])));
  const v = () => table([2], { C0: 3, C1: 4 }), u = () => table([2], { C0: 1, C1: 10 });
  assert.equal(says("op_norm", v()), "5"); assert.equal(says("op_normalize", v()), "[0.6, 0.8]"); assert.equal(ask(op("op_norm", n("3+4i"))), 5); assert.equal(says("op_norm", table([2, 2], { C0_0: 1, C0_1: 1, C1_0: 1, C1_1: 1 })), "2");
  assert.equal(says("op_normalize", table([2, 2], { C0_0: 1, C0_1: 1, C1_0: 1, C1_1: 1 })), "[[0.5, 0.5], [0.5, 0.5]]", "all of it, as its norm is of all of it");
  assert.equal(says("op_kron", v(), u()), "[3, 30, 4, 40]"); assert.equal(says("op_outer", v(), u()), "[[3, 30], [4, 40]]"); assert.deepEqual(shapeOf(ask(op("op_kron", A(), A()))), [4, 4]); assert.deepEqual(shapeOf(ask(op("op_outer", A(), A()))), [2, 2, 2, 2]);
  assert.equal(says("op_linearsolve", table([2, 2], { C0_0: 2, C1_1: 4 }), v()), "[1.5, 1]");
  const turn = ask(op("op_expm", op("op_multiply", n("-3i"), pauli()))); assert.ok(isApprox(turn, nested([[Math.cos(3), -Math.sin(3)], [Math.sin(3), Math.cos(3)]])));
  assert.deepEqual(said, []);
});

test("of one matrix: what is wrong with it is said, and when the answer hangs on the last digit", () => {
  const { ask, said } = world(), none = (b, text) => { assert.ok(Number.isNaN(ask(b)) || flat(ask(b)).every(Number.isNaN)); assert.equal(said.length, 1); assert.match(said[0].text, text); };
  none(op("op_det", table([2, 3], {})), /行数和列数一样.*2 × 3/); none(op("op_transpose", table([3], {})), /有行有列/); none(op("op_normalize", n(3)), /单个数/); none(op("op_inverse", n(3)), /行数和列数一样/);
  none(op("op_inverse", table([2, 2], { C0_0: 1, C0_1: 2, C1_0: 2, C1_1: 4 })), /行列式是 0/); none(op("op_linearsolve", table([2, 2], {}), table([2], {})), /行列式是 0/); none(op("op_normalize", table([2], {})), /没有方向/);
  none(op("op_linearsolve", table([2, 2], { C0_0: 1, C1_1: 1 }), table([3], {})), /第一个的 2 行和第二个的 3 个数/);
  const big = 2 ** 27, near = () => table([2, 2], { C0_0: big, C0_1: big - 1, C1_0: big + 1, C1_1: big });
  assert.equal(textOf(ask(op("op_inverse", near()))), `[[${big}, ${1 - big}], [${-1 - big}, ${big}]]`); assert.equal(said.length, 1); assert.match(said[0].text, /很近/);
  assert.equal(textOf(ask(op("op_linearsolve", near(), table([2], { C0: 1 })))), `[${big}, ${-1 - big}]`); assert.match(said[0].text, /很近/);
});

const reshaped = (A, ...sizes) => block("op_reshape", { A, ...Object.fromEntries(sizes.map((k, d) => [`SIZE_${d}`, typeof k === "number" ? n(k) : k])) }, {}, { axes: sizes.map((_, d) => String(d)) });
test("parts of a complex number or a table of them, and a table in another shape", () => {
  const { ask, said } = world(), says = (b) => textOf(ask(b)), z = () => table([2], { C0: "3+4i", C1: -2 });
  assert.equal(says(op("op_real", z())), "[3, -2]"); assert.equal(says(op("op_imag", z())), "[4, 0]"); assert.equal(says(op("op_modulus", z())), "[5, 2]"); assert.equal(says(op("op_conj", z())), "[3-4i, -2]");
  assert.deepEqual(flat(ask(op("op_angle", z()))), [Math.atan2(4, 3), Math.PI]);
  assert.equal(ask(op("op_real", n("3+4i"))), 3); assert.equal(ask(op("op_imag", n(5))), 0); assert.equal(ask(op("op_conj", n(5))), 5);
  const six = () => table([2, 3], Object.fromEntries([1, 2, 3, 4, 5, 6].map((v, k) => [`C${Math.floor(k / 3)}_${k % 3}`, v])));
  assert.equal(says(reshaped(six(), 3, 2)), "[[1, 2], [3, 4], [5, 6]]", "the last axis goes the fastest"); assert.equal(says(reshaped(six(), 6)), "[1, 2, 3, 4, 5, 6]"); assert.equal(says(reshaped(n(7), 1, 1)), "[[7]]");
  assert.equal(said.length, 0);
  assert.ok(Number.isNaN(ask(reshaped(six(), 4, 2)))); assert.match(said[0].text, /2 × 3 一共 6 个数，4 × 2 要 8 个/); ask(reshaped(n(7), 2)); assert.match(said[0].text, /单个数 一共 1 个数/);
  ask(reshaped(six(), 6, 0)); assert.match(said[0].text, /轴 1.*是 0/);
});
test("what there is more than one habit for is picked on the block, and the first of them is meant where nothing is said", () => {
  const { ask, said } = world(), says = (type, inputs, fields, extra) => textOf(ask(block(type, inputs, fields, extra))), v = () => table([2], { C0: "i", C1: 1 }), u = () => table([2], { C0: 1, C1: 1 });
  assert.equal(says("op_dot", { A: v(), B: u() }), "1-i"); assert.equal(says("op_dot", { A: v(), B: u() }, { LEFT: "plain" }), "1+i");
  assert.equal(says("op_outer", { A: u(), B: v() }), "[[i, 1], [i, 1]]"); assert.equal(says("op_outer", { A: u(), B: v() }, { RIGHT: "conjugate" }), "[[-i, 1], [-i, 1]]");
  const down = () => n("-i"); assert.deepEqual(["radians", "radians0", "degrees", "degrees0"].map((RANGE) => ask(block("op_angle", { A: down() }, { RANGE }))), [-Math.PI / 2, 1.5 * Math.PI, -90, 270]);
  assert.deepEqual(["radians0", "degrees0"].map((RANGE) => ask(block("op_angle", { A: n(2) }, { RANGE }))), [0, 0]);
  const six = () => table([2, 3], Object.fromEntries([1, 2, 3, 4, 5, 6].map((q, k) => [`C${Math.floor(k / 3)}_${k % 3}`, q]))), size = { SIZE_0: n(3), SIZE_1: n(2) };
  assert.equal(says("op_reshape", { A: six(), ...size }, { FILL: "columns" }, { axes: ["0", "1"] }), "[[1, 5], [4, 3], [2, 6]]", "as reshape does in Julia, and NumPy with order F");
  const D = () => table([3, 3], { C0_0: 1, C1_1: -3, C2_2: 2 }), of = (type, fields, A = D()) => says(type, { A }, fields);
  assert.deepEqual(["ascending", "descending", "magnitude"].map((ORDER) => of("op_eigenvalues", { ORDER })), ["[-3, 1, 2]", "[2, 1, -3]", "[-3, 2, 1]"]); assert.equal(of("op_eigenvectors", { ORDER: "magnitude" }), "[[0, 0, 1], [1, 0, 0], [0, 1, 0]]");
  assert.deepEqual(["ascending", "descending"].map((SORT) => of("op_singularvalues", { SORT })), ["[1, 2, 3]", "[3, 2, 1]"]); assert.equal(of("op_rightsingular", { SORT: "ascending" }), "[[1, 0, 0], [0, 0, -1], [0, 1, 0]]");
  assert.equal(of("op_eigenvectors", { ORDER: "descending", SCALE: "largest" }, table([2, 2], { C0_0: 2, C0_1: 1, C1_1: 1 })), "[[1, 1], [0, -1]]");
  assert.equal(said.length, 0);
  assert.doesNotThrow(() => again(file([block("op_dot", { A: v(), B: u() })]))); assert.throws(() => again(file([block("op_dot", { A: v(), B: u() }, { LEFT: "both" })])), /key_LEFT with a choice this version does not know: both/);
  for (const [type, fields] of Object.entries(HABITS)) for (const [f, all] of Object.entries(fields)) for (const w of [zh, en]) for (const k of all) assert.ok(w.habits[f][k], `${type} ${f} ${k}`);
});
test("a keyword is a socket: a text that says one of its words does, whatever else is said and gives nothing", () => {
  const { ask, said } = world(), D = () => table([2, 2], { C0_0: 1, C1_1: 3 }), by = (what) => { const b = block("op_eigenvalues", { A: D() }); b.inputs.ORDER = { ...b.inputs.ORDER, block: what }; return textOf(ask(b)); }, text = (TEXT) => block("la_text", {}, { TEXT });
  assert.equal(by(text("descending")), "[3, 1]"); assert.equal(by(block("op_join", { A: text("ascen"), B: text("ding") })), "[1, 3]"); assert.equal(said.length, 0);
  assert.equal(by(text("downwards")), "NaN"); assert.match(JSON.stringify(said), /downwards.*ascending, descending, magnitude/);
});
test("eigenvalues and singular values as blocks: their order, the matrix put together again, and too few directions", () => {
  const { ask, said } = world(), says = (b) => textOf(ask(b)), A = () => table([2, 3], { C0_0: 1, C0_1: "2i", C1_0: 3, C1_2: 4 });
  assert.equal(says(op("op_eigenvalues", pauli())), "[-1, 1]"); assert.equal(says(op("op_eigenvalues", table([2, 2], { C0_0: 2, C0_1: 1, C1_1: 1 }))), "[1, 2]"); assert.equal(says(op("op_singularvalues", table([2, 2], { C0_0: 3, C1_1: -4 }))), "[4, 3]");
  assert.equal(says(op("op_diagonal", table([2], { C0: 1, C1: "i" }))), "[[1, 0], [0, i]]");
  assert.ok(isApprox(ask(op("op_matmul", op("op_matmul", op("op_leftsingular", A()), op("op_diagonal", op("op_singularvalues", A()))), op("op_adjoint", op("op_rightsingular", A())))), ask(A())));
  assert.ok(isApprox(ask(op("op_matmul", pauli(), op("op_eigenvectors", pauli()))), ask(op("op_matmul", op("op_eigenvectors", pauli()), op("op_diagonal", op("op_eigenvalues", pauli()))))));
  assert.equal(said.length, 0);
  ask(op("op_eigenvectors", table([2, 2], { C0_0: 1, C0_1: 1, C1_1: 1 }))); assert.equal(said.length, 1); assert.match(said[0].text, /不够数/);
  ask(op("op_eigenvalues", A())); assert.match(said[0].text, /行数和列数一样.*2 × 3/); ask(op("op_diagonal", n(1))); assert.equal(said.length, 1);
});

test("what cannot be done is said, with the sizes, and has no result", () => {
  const { ask, said } = world();
  const wide = () => table([2, 3], {}), square = () => table([2, 2], {});
  assert.ok(Number.isNaN(ask(op("op_matmul", wide(), square()))));
  assert.equal(said.length, 1);
  assert.match(said[0].text, /第一个是 2 × 3，第二个是 2 × 2.*第一个的 3 列和第二个的 2 行/);
  assert.ok(Number.isNaN(ask(op("op_add", wide(), square()))));
  assert.match(said[0].text, /对不上/);
  assert.ok(Number.isNaN(ask(block("op_tobase", { A: square() }, { FN: "2" }))), "it writes words");
  assert.match(said[0].text, /要一个数，接到的是 2 × 2/);
  assert.ok(Number.isNaN(ask(block("op_mod", { A: n("i"), B: n(2) }))));
  assert.match(said[0].text, /实数.*复数 i/);
});

const four = (...x) => table([2, 2], Object.fromEntries(x.map((v, k) => [`C${k >> 1}_${k & 1}`, v]))), few = (...x) => table([x.length], Object.fromEntries(x.map((v, k) => [`C${k}`, v])));
const deep = (x) => block("op_reshape", { A: x, SIZE_a: n(1), SIZE_b: n(2), SIZE_c: n(2) }, {}, { axes: ["a", "b", "c"] });
test("a power of a matrix is that of the matrix, as ^ in Julia, and that of each number is another block, as .^", () => {
  const { ask, said } = world(), says = (type, A, B, fields) => textOf(ask(block(type, { A, ...(B && { B }) }, fields))), flip = () => four(0, 1, 1, 0), M4 = () => four(1, 2, 3, 4);
  assert.equal(says("op_power", flip(), n(2)), "[[1, 0], [0, 1]]"); assert.equal(says("op_power", M4(), n(2)), "[[7, 10], [15, 22]]"); assert.equal(says("op_powereach", M4(), n(2)), "[[1, 4], [9, 16]]");
  assert.equal(says("op_power", M4(), n(0)), "[[1, 0], [0, 1]]"); assert.equal(says("op_power", four(2, 1, 1, 1), n(-1)), "[[1, -1], [-1, 2]]"); assert.equal(says("op_power", four(4, 0, 0, 9), n(0.5)), "[[2, 0], [0, 3]]");
  assert.equal(says("op_power", n(2), four(1, 0, 0, 3)), "[[2, 0], [0, 8]]"); assert.equal(says("op_powereach", n(2), M4()), "[[2, 4], [8, 16]]"); assert.equal(says("op_powereach", M4(), M4()), "[[1, 4], [27, 256]]");
  assert.equal(says("op_power", deep(M4()), n(2)), "[[[7, 10], [15, 22]]]", "each of the matrices on the last two axes"); assert.equal(says("op_powereach", few(1, 2, 3), n(2)), "[1, 4, 9]"); assert.equal(ask(op("op_power", n(3), n(2))), ask(op("op_powereach", n(3), n(2))));
  assert.equal(said.length, 0);
  const none = (A, B, text) => { const y = ask(op("op_power", A, B)); assert.ok(flat(y).every(Number.isNaN)); assert.equal(said.length, 1); assert.match(said[0].text, text); };
  none(few(1, 2, 3), n(2), /接到的是 3，.*每格的/); none(table([2, 3], {}), n(2), /2 × 3/); none(n(2), few(1, 2), /接到的是 2，/); none(M4(), M4(), /底数和指数都是张量/); none(four(1, 2, 2, 4), n(-1), /行列式是 0，没有逆/); none(four(0, 1, 0, 0), n(0.5), /没有这样的根/);
});
test("functions of each number take tables, and those of the matrix as a whole are blocks of their own", () => {
  const { ask, said } = world(), fn = (FN, A, B, type = `op_fn${B ? 2 : 1}`) => ask(block(type, { A, ...(B && { B }) }, { FN })), says = (b) => textOf(ask(b));
  assert.deepEqual(flat(fn("exp", four(0, 1, 1, 0))), [1, Math.E, Math.E, 1]); assert.equal(says(op("op_sqrt", four(1, 4, 9, 16))), "[[1, 2], [3, 4]]"); assert.equal(says(op("op_abs", few(-1, "3+4i"))), "[1, 5]");
  assert.equal(says(op("op_round", few(1.2, 2.7))), "[1, 3]"); assert.equal(says(op("op_mod", few(5, 7), n(3))), "[2, 1]"); assert.equal(textOf(fn("max", few(1, 5), n(3))), "[3, 5]"); assert.equal(textOf(fn("gcd", few(12, 9), few(18, 6))), "[6, 3]");
  assert.equal(says(block("op_curve", { x: few(-1, 2), slope: n(0) }, { FN: "relu" })), "[0, 2]"); assert.deepEqual(shapeOf(fn("sin", deep(four(1, 2, 3, 4)))), [1, 2, 2]);
  assert.equal(said.length, 0);
  assert.ok(isApprox(fn("sqrtm", four(7, 10, 15, 22), undefined, "op_matrixfn"), nested([[1.5666989036012806, 1.7407765595569784], [2.6111648393354674, 4.177863742936748]])), "as sqrt in Julia"); assert.equal(textOf(fn("sqrtm", four(4, 0, 0, 9), undefined, "op_matrixfn")), "[[2, 0], [0, 3]]");
  assert.ok(isApprox(ask(op("op_expm", block("op_matrixfn", { A: four(2, 1, 1, 3) }, { FN: "logm" }))), nested([[2, 1], [1, 3]]))); assert.equal(said.length, 0);
  const none = (y, text) => { assert.ok(flat(y).some(Number.isNaN)); assert.equal(said.length, 1); assert.match(said[0].text, text); };
  none(fn("gcd", few(6.5, 4), n(2)), /要整数/); none(ask(op("op_floor", few("i", 1))), /要实数，接到的 2 的张量里有复数/); none(fn("logm", four(1, 2, 2, 4), undefined, "op_matrixfn"), /没有对数/); none(fn("sinm", few(1, 2), undefined, "op_matrixfn"), /行数和列数一样/); none(ask(op("op_sqrt", few(-1, 4))), /负数开平方/);
  assert.throws(() => again(file([block("op_matrixfn", { A: four(1, 2, 3, 4) }, { FN: "funm" })])), /funm/);
});
test("sums of tables place by place, and products of them as matrices, the first on the left", () => {
  const { ask, said } = world(), k = () => block("op_index", {}, {}, { index: "k" }), over = (type, TO, EACH) => ask(block(type, { FROM: n(1), TO: n(TO), EACH }, { INDEX: "k" }, { index: "k" }));
  assert.equal(textOf(over("op_sum", 3, few(k(), 1))), "[6, 3]"); assert.equal(textOf(over("op_product", 3, four(1, k(), 0, 1))), "[[1, 6], [0, 1]]"); assert.equal(textOf(over("op_sum", 2, n("i"))), "2i"); assert.equal(over("op_sum", 0, four(1, 1, 1, 1)), 0); assert.equal(said.length, 0);
  assert.ok(Number.isNaN(over("op_product", 2, table([2, 3], {})))); assert.match(said[0].text, /到 2 这一项.*2 × 3/);
});

test("an integral, a slope and a root of what is complex or a table, each number by itself", () => {
  const { ask, said } = world(), t = () => block("op_index", {}, {}, { index: "t" }), times = (A, B) => op("op_multiply", A, B), less = (A, B) => op("op_subtract", A, B), square = () => times(t(), t());
  const on = (type, inputs) => ask(block(type, Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, typeof v === "object" ? v : n(v)])), { INDEX: "t" }, { index: "t" }));
  const area = (FROM, TO, EACH) => on("op_integral", { FROM, TO, EACH }), slope = (AT, EACH) => on("op_derivative", { AT, EACH }), root = (AT, EACH) => on("op_solve", { AT, EACH });
  const near = (x, y) => { assert.ok(isApprox(x, y, 1e-10), textOf(x)); assert.equal(said.length, 0); };
  near(area(0, 1, few(t(), square(), 0)), nested([1 / 2, 1 / 3, 0])); near(area(0, 2, times(t(), n("i"))), complex(0, 2)); near(area(0, n("i"), square()), complex(0, -1 / 3)); assert.equal(textOf(area(1, 1, few(t(), 1))), "[0, 0]");
  near(slope(3, four(square(), t(), 1, 0)), nested([[6, 1], [0, 0]])); near(slope(n("1+i"), square()), complex(2, 2)); near(slope(0, op("op_expm", times(t(), four(0, 1, 1, 0)))), nested([[0, 1], [1, 0]]));
  near(root(n("1+i"), op("op_add", square(), n(1))), complex(0, 1)); near(root(four(1, 0, 0, 1), less(op("op_matmul", t(), t()), four(7, 10, 15, 22))), nested([[1.5666989036012806, 1.7407765595569784], [2.6111648393354674, 4.177863742936748]]));
  const at = (i) => block("op_at", { A: t(), I0: n(i) }, {}, { indices: 1 }), x = () => at(0), y = () => at(1);
  near(root(few(5, 1), few(less(op("op_add", times(x(), x()), times(y(), y())), n(25)), less(less(x(), y()), n(1)))), nested([4, 3]));
  const none = (v, text) => { assert.ok(flat(v).some(Number.isNaN)); assert.equal(said.length, 1); assert.match(said[0].text, text); };
  none(root(few(1, 1), x()), /要解的有 2 个数，式子给出 1 个/); none(slope(n("1+i"), op("op_abs", t())), /没有导数/); none(area(few(0, 1), 1, t()), /要一个数，接到的是 2/); none(area(-1, 1, few(t(), op("op_divide", n(1), t()))), /算不出数/);
});
test("slopes by a vector or a matrix: the gradient, the Jacobian, and both once more", () => {
  const { ask, said } = world(), letter = (index) => () => block("op_index", {}, {}, { index }), t = letter("t"), u = letter("u"), by = (AT, EACH, index = "t") => block("op_derivative", { AT, EACH }, { INDEX: index }, { index });
  const near = (b, y) => { const x = ask(b); assert.ok(isApprox(x, y, 1e-8), textOf(x)); assert.equal(said.length, 0); };
  near(by(few(1, 2, 3), op("op_dot", t(), t())), nested([2, 4, 6])); near(by(four(1, 2, 3, 4), op("op_det", t())), nested([[4, -3], [-2, 1]]));
  near(by(few(5, 7), op("op_matmul", table([3, 2], { C0_0: 1, C1_1: 2, C2_0: 3, C2_1: 4 }), t())), nested([[1, 0], [0, 2], [3, 4]])); near(by(few(0, 0), by(t(), op("op_dot", u(), op("op_matmul", four(1, 2, 2, 5), u())), "u")), nested([[2, 4], [4, 10]]));
  near(by(few("1+i", 2), op("op_multiply", t(), t())), nested([[complex(2, 2), 0], [0, 4]])); near(by(n(0), by(t(), block("op_fn1", { A: u() }, { FN: "exp" }), "u")), 1);
  assert.deepEqual(shapeOf(ask(by(four(1, 2, 3, 4), few(1, 2, 3)))), [3, 2, 2], "those of the expression first");
});
test("equations that are too many or too few: what comes nearest, and the shortest", () => {
  const { ask, said } = world(), x = (A, b) => { const y = ask(op("op_linearsolve", A, b)); assert.equal(said.length, 0); return y; };
  assert.ok(isApprox(x(table([3, 2], { C0_0: 1, C1_0: 1, C1_1: 1, C2_0: 1, C2_1: 2 }), few(6, 0, 0)), nested([5, -3]))); assert.ok(isApprox(x(table([1, 3], { C0_0: 1, C0_1: 1, C0_2: 1 }), few(3)), nested([1, 1, 1])));
  assert.ok(isApprox(x(table([3, 2], { C0_0: 1, C0_1: 2, C1_0: 2, C1_1: 4, C2_0: 3, C2_1: 6 }), few(1, 2, 3)), nested([0.2, 0.4])), "the columns go the same way"); assert.deepEqual(shapeOf(x(table([3, 2], { C0_0: 1, C1_1: 1 }), table([3, 4], {}))), [2, 4]);
  ask(op("op_linearsolve", table([3, 2], { C0_0: 1 }), few(1, 2))); assert.match(said[0].text, /第一个的 3 行和第二个的 2 个数/);
});

test("a place takes one number: a table in there is refused, and that place alone has no value", () => {
  const { ask, said, vm } = world();
  vm.variables.get("M").value = nested([[1, 2], [3, 4]]);
  const outer = table([2, 2], { C0_1: get(), C1_1: 7 }), got = flat(ask(outer));
  assert.deepEqual(got, [0, NaN, 0, 7]);
  assert.equal(said.length, 1);
  assert.equal(said[0].where, outer.id);
  assert.match(said[0].text, /第 \[0, 1\] 格/);
});

test("a variable holds a table; a copy in the formula stays when the variable is given another one", () => {
  const give = (v) => block("data_setcell", { CELL: get(), VALUE: v }), first = give(table([2], { C0: 1, C1: 2 }));
  const { vm, ask, said } = world([imported, { ...block("event_onstage"), next: { block: first } }]);
  vm.greenFlag(); vm.tick();
  const sum = () => op("op_add", get(), table([2], { C0: 1, C1: 2 }));
  assert.deepEqual(flat(ask(sum())), [2, 4]);
  vm.variables.get("M").value = nested([10, 10]);
  assert.deepEqual(flat(ask(sum())), [11, 12]);
  assert.deepEqual(said, []);
});

test("changing a variable by a table, and by something of another size", () => {
  const more = block("data_changecell", { CELL: get(), VALUE: table([2], { C0: 1, C1: 1 }) });
  const { vm, said } = world([imported, { ...block("event_onstage"), next: { block: more } }], [{ ...M, value: nested([1, 2]) }]);
  vm.greenFlag(); vm.tick();
  assert.deepEqual(flat(vm.variables.get("M").value), [2, 3]);
  assert.deepEqual(said, []);
});

test("a table where words go is written out, and a condition does not take one", () => {
  const { ask, said } = world();
  assert.equal(ask(op("op_join", pauli(), block("la_text", {}, { TEXT: "!" }))), "[[0, -i], [i, 0]]!");
  assert.equal(ask(block("op_not", { A: pauli() })), true);
  assert.equal(said.length, 1);
});

test("writing numbers down and reading them again", () => {
  for (const [typed, text] of [["i", "i"], ["-i", "-i"], ["2i", "2i"], ["1 + 2i", "1+2i"], ["1-i", "1-i"], ["-.5e2-3i", "-50-3i"], ["1+0i", "1+0i"]]) assert.equal(textOf(readComplex(typed).value), text);
  for (const odd of ["", "1", "1i2", "ii", "1+2", "i+1", "a"]) assert.equal(readComplex(odd), null);
  const z = complex(0.1 + 0.2, -1 / 3);
  assert.ok(isEqual(readComplex(typedElement(z)).value, z), "to the last digit");
  assert.equal(elementText(complex(3, 0)), "3");
  assert.equal(glance(fromFlat([3, 3], Array(9).fill(1))), "[3 × 3]");
  assert.equal(glance(fromFlat([2], [1, 2])), "[1, 2]");
});

test("what came from another thread is a table again", () => {
  for (const v of [nested([[1, 2], [3, 4]]), complex(1, 2), complex(nested([1, 2]), nested([0, 1])), 3, "x", true]) {
    const back = revived(structuredClone(v));
    assert.equal(textOf(back), textOf(v));
    if (typeof v === "object") assert.ok(isEqual(back, v));
  }
});

// ---- the file ----------------------------------------------------------------------------------------

const file = (blocks, value = 0) => ({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, costumes: [{ id: "c", name: "c", image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 1, shapes: [] }], sounds: [], variables: [{ ...M, value }], messages: [], messagesShown: false, collisionCategories: [{ id: "k", name: "k" }], ...oneScene(sprite([imported, ...blocks])) });
const again = (p) => parseProject(writeProject(p), null);

test("a variable with a table or a complex number in it is saved and opened as what it was", () => {
  for (const v of [nested([[1, 2], [3, 4]]), nested([complex(0, 1), 2]), complex(1, -2), fromFlat([2], [NaN, Infinity]), 5, "5", NaN]) {
    const back = again(file([], v)).variables[0].value;
    assert.equal(typeof back, typeof v);
    assert.equal(textOf(back), textOf(v));
    if (typeof v === "object") assert.deepEqual(shapeOf(back), shapeOf(v));
    if (back.re?.data) assert.deepEqual([...back.re.data], flat(back).flatMap((q) => [q.re, q.im]), "opened, they lie as they do when they are made");
  }
});

test("what a table in the file has to be", () => {
  const t = table([2, 2], { C0_0: op("op_add", n(1), n(2)), C0_1: "-i" });
  assert.deepEqual(again(file([t])).sprites[0].scripts.blocks[1], JSON.parse(JSON.stringify(t)));
  const refuse = (why, blocks, value) => assert.throws(() => again(file(blocks, value)), why);
  refuse(/shape/, [table([2 ** 13, 2 ** 13], {})]);
  refuse(/shape/, [table([0], {})]);
  refuse(/shape/, [table(Array(9).fill(1), {})]);
  refuse(/shape/, [block("op_table")]);
  refuse(/no place/, [table([2, 2], { C2_0: 1 })]);
  const raw = (value) => { const p = JSON.parse(writeProject(file([]))); p.variables[0].value = value; return () => parseProject(JSON.stringify(p), null); };
  assert.throws(raw({ shape: [2], re: [1] }), /as many/);
  assert.throws(raw({ shape: [2], re: [1, "2"] }), /none/);
  assert.throws(raw({ shape: [], re: [1] }), /shape/);
  assert.throws(raw({ shape: [2], re: [1, 2], im: [1] }), /as many/);
});

test("rows of numbers as others write them, and the first thing that is none", () => {
  assert.deepEqual(readRows("[[1, 2], [3, -i]]"), { rows: [[1, 2], [3, "-i"]] });
  assert.deepEqual(readRows("1 2; 3 4"), { rows: [[1, 2], [3, 4]] }, "as in Julia and MATLAB");
  assert.deepEqual(readRows("[1 2\n 3 4]\n"), { rows: [[1, 2], [3, 4]] }, "as NumPy prints it, nearly");
  assert.deepEqual(readRows("1\t2\r\n\t0.5\r\n"), { rows: [[1, 2], ["", 0.5]] }, "from a spreadsheet, with an empty place");
  assert.deepEqual(readRows("[3, 5, 7]"), { rows: [[3, 5, 7]] });
  assert.deepEqual(readRows("1, two, 3"), { odd: "two" });
});

test("the values by themselves: as they would be typed, all the digits, and complex though there is no i to see", () => {
  const cells = (v) => { const got = takenFrom(v); return got && Object.fromEntries(got.cells); };
  assert.deepEqual(cells(nested([[1, 0.1], [0, -3]])), { C0_0: 1, C0_1: 0.1, C1_0: 0, C1_1: -3 });
  assert.deepEqual(cells(nested([complex(0, -1), complex(2, 0)])), { C0: "-i", C1: 2 });
  assert.deepEqual(cells(nested([complex(1, 0), complex(0, 0)])), { C0: "1+0i", C1: 0 });
  assert.equal(cells(nested([1, NaN])), null, "there is no typing that");
});
