// Tables of numbers, complex numbers and the products of them, as blocks: what comes out, what is said when it cannot be done, and what is in the file.
// The reckoning itself is tested in tensor.test.mjs.
// created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { FORMAT, FORMAT_VERSION, parseProject, writeProject } from "../src/project.ts";
import { complex, flat, fromFlat, isApprox, isEqual, nested, revived, shapeOf } from "../src/tensor/index.ts";
import { takenFrom } from "../src/value-panel.ts";
import { elementText, glance, readComplex, readRows, textOf, typedElement } from "../src/values.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";

let made = 0;
const block = (type, inputs = {}, fields = {}, extraState) => ({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: v }])), ...(extraState && { extraState }) });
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

test("what cannot be done is said, with the sizes, and has no result", () => {
  const { ask, said } = world();
  const wide = () => table([2, 3], {}), square = () => table([2, 2], {});
  assert.ok(Number.isNaN(ask(op("op_matmul", wide(), square()))));
  assert.equal(said.length, 1);
  assert.match(said[0].text, /第一个是 2 × 3，第二个是 2 × 2.*第一个的 3 列和第二个的 2 行/);
  assert.ok(Number.isNaN(ask(op("op_add", wide(), square()))));
  assert.match(said[0].text, /对不上/);
  assert.ok(Number.isNaN(ask(block("op_fn1", { A: square() }, { FN: "exp" }))), "not guessed: neither place by place nor as a matrix");
  assert.match(said[0].text, /要一个数，接到的是 2 × 2/);
  assert.ok(Number.isNaN(ask(block("op_sqrt", { A: square() }))));
  assert.ok(Number.isNaN(ask(block("op_mod", { A: n("i"), B: n(2) }))));
  assert.match(said[0].text, /实数.*复数 i/);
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
  const { vm, ask, said } = world([imported, { ...block("event_flag"), next: { block: first } }]);
  vm.greenFlag(); vm.tick();
  const sum = () => op("op_add", get(), table([2], { C0: 1, C1: 2 }));
  assert.deepEqual(flat(ask(sum())), [2, 4]);
  vm.variables.get("M").value = nested([10, 10]);
  assert.deepEqual(flat(ask(sum())), [11, 12]);
  assert.deepEqual(said, []);
});

test("changing a variable by a table, and by something of another size", () => {
  const more = block("data_changecell", { CELL: get(), VALUE: table([2], { C0: 1, C1: 1 }) });
  const { vm, said } = world([imported, { ...block("event_flag"), next: { block: more } }], [{ ...M, value: nested([1, 2]) }]);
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
