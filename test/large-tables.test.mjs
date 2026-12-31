// Tables that are worked out, one place of a table, and looking at a part of a large one: what comes out, how often something is worked out or drawn, and how much is read.
// By hand in the browser: the part "tensors" of smoke.mjs. created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { FORMAT, FORMAT_VERSION, parseProject, writeProject } from "../src/project.ts";
import { NO_NUMBER, colourOf, polarOf, scaled } from "../src/tensor-colours.ts";
import { DOTS, NUMBERS, frameAt, frameOf, framedRound, goTo, inFrame, moved, partIn, partOf, placeAt, rowAndColumn, turned, viewOf, withRole, wordsIn, wordsOf } from "../src/tensor-view.ts";
import { Tensor } from "../src/tensor/tensor.ts";
import { at, complex, flat, isEqual, nested, permute, shapeOf, tabulate } from "../src/tensor/index.ts";
import { takenFrom } from "../src/value-panel.ts";
import { readingOf } from "../src/value-sheet.ts";
import { shortText } from "../src/number-text.ts";
import { exactElement, shortElement, textOf } from "../src/values.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";

let made = 0;
const block = (type, inputs = {}, fields = {}, extraState) => ({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "object" ? v : n(v) }])), ...(extraState && { extraState }) });
const n = (NUM) => ({ type: "la_number", id: `b${made++}`, fields: { NUM }, inputs: {} });
const table = (shape, cells = {}) => block("op_table", cells, {}, { shape });
const sized = (type, sizes, inputs = {}, fields = {}) => block(type, { ...inputs, ...Object.fromEntries(sizes.map((s, d) => [`SIZE_${d}`, s])) }, { ...fields, ...(type === "op_tabulate" ? Object.fromEntries(sizes.map((_, d) => [`NAME_${d}`, "ijklmnpq"[d]])) : {}) }, { axes: sizes.map((_, d) => String(d)) });
const letter = (d) => block("op_index", {}, {}, { index: String(d) });
const pick = (A, ...index) => block("op_at", { A, ...Object.fromEntries(index.map((q, i) => [`I${i}`, q])) }, {}, { indices: index.length });
const put = (A, VALUE, ...index) => block("op_with", { A, VALUE, ...Object.fromEntries(index.map((q, i) => [`I${i}`, q])) }, {}, { indices: index.length });
const op = (type, A, B) => block(type, { A, B });
const names = ["M", "Trial", "i", "j"], get = (id) => block("data_get", {}, { VAR: { id } }), set = (id, VALUE) => block("data_setcell", { CELL: get(id), VALUE });
const row = ([first, ...rest]) => (rest.length ? { ...first, next: { block: row(rest) } } : first);
const imported = { type: "data_importboard", id: "I", extraState: { cells: names } };
const sprite = (blocks) => ({ id: "A", name: "A", kind: "sprite", costumeIds: ["c"], costumeId: "c", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, onStage: true, parentId: "S", scripts: { languageVersion: 0, blocks } });
function world(blocks = [], values = {}, random = () => 0.5) {
  const said = [], vm = new Vm({ ...oneScene(sprite(blocks)), variables: names.map((id) => ({ id, name: id, value: values[id] ?? 0, shown: false, spriteId: null })), messages: [], sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }, new Map(), random);
  vm.onDiagnostic = (d) => said.push(d.text);
  return { vm, said, value: (id) => vm.variables.get(id).value, ask: (b) => { said.length = 0; return vm.report("A", b); } };
}

// ---- one place --------------------------------------------------------------------------------------

test("a place is read by indices that are worked out, and put anew in a copy", () => {
  const M = nested([[1, 2, 3], [4, 5, 6]]), { ask, said, value } = world([], { M, i: 1, j: 0 });
  assert.equal(ask(pick(get("M"), get("i"), op("op_add", get("j"), 2))), 6);
  assert.equal(ask(pick(table([3], { C1: "2i" }), 1)).im, 2, "complex ones as well");
  assert.deepEqual(flat(ask(put(get("M"), op("op_negate", pick(get("M"), get("i"), 0)), get("i"), get("j")))), [1, 2, 3, -4, 5, 6]);
  assert.deepEqual([flat(value("M")), value("M") === M, said], [[1, 2, 3, 4, 5, 6], true, []]);
});

test("an index that is not there is said, with the axis, and there is no result", () => {
  const { ask, said } = world([], { M: nested([[1, 2, 3], [4, 5, 6]]) });
  for (const [b, words] of [[pick(get("M"), 2, 0), /轴 0.*是 2.*0 到 1/], [pick(get("M"), 0, 0.5), /轴 1.*0\.5/], [pick(get("M"), 0, -1), /轴 1.*-1/], [pick(get("M"), 1), /2 × 3.*2 条轴.*1 个/], [pick(5, 0), /「5」/], [put(get("M"), 1, 0, 3), /轴 1.*是 3.*0 到 2/]]) {
    assert.ok(Number.isNaN(ask(b))); assert.equal(said.length, 1); assert.match(said[0], words);
  }
  assert.ok(Number.isNaN(flat(ask(put(get("M"), table([2]), 0, 0)))[0]), "a table does not go into a place"); assert.equal(said.length, 1);
});

test("one flip of a spin is tried on a copy, and the old configuration is there if it is not taken", () => {
  // Trial = M with one place turned over; M becomes Trial only if its energy is lower
  const energy = (id) => op("op_multiply", -1, op("op_add", op("op_multiply", pick(get(id), 0, 0), pick(get(id), 0, 1)), op("op_multiply", pick(get(id), 1, 0), pick(get(id), 1, 1))));
  const flip = (i, j) => [set("i", i), set("j", j), set("Trial", put(get("M"), op("op_negate", pick(get("M"), get("i"), get("j"))), get("i"), get("j"))),
    { ...block("control_if", { COND: op("op_lt", energy("Trial"), energy("M")) }), inputs: { COND: { block: op("op_lt", energy("Trial"), energy("M")) }, DO: { block: set("M", get("Trial")) } } }];
  const go = (steps) => { const w = world([imported, { ...block("event_onstage"), next: { block: row([set("M", table([2, 2], { C0_0: 1, C0_1: -1, C1_0: 1, C1_1: 1 })), ...steps]) } }]); w.vm.greenFlag(); w.vm.tick(); w.vm.tick(); assert.deepEqual(w.said, []); return w; };
  const taken = go(flip(0, 1)); assert.deepEqual([flat(taken.value("M")), flat(taken.value("Trial"))], [[1, 1, 1, 1], [1, 1, 1, 1]]);
  const refused = go(flip(1, 1)); assert.deepEqual([flat(refused.value("M")), flat(refused.value("Trial"))], [[1, -1, 1, 1], [1, -1, 1, -1]], "the old one is as it was");
});

// ---- made --------------------------------------------------------------------------------------------

test("by its indices, from 0; the sizes and what is in it are expressions, and the letters are those of this table", () => {
  const { ask, said } = world([], { i: 3 }), tens = () => op("op_add", op("op_multiply", 10, letter(0)), letter(1));
  const got = ask(sized("op_tabulate", [2, 3], { EACH: tens() }));
  assert.deepEqual([shapeOf(got), flat(got)], [[2, 3], [0, 1, 2, 10, 11, 12]]);
  assert.deepEqual(shapeOf(ask(sized("op_tabulate", [op("op_subtract", get("i"), 1), get("i")], { EACH: tens() }))), [2, 3]);
  assert.deepEqual(flat(ask(sized("op_tabulate", [2], { EACH: pick(sized("op_tabulate", [3], { EACH: op("op_multiply", letter(0), 5) }), 2) }))), [10, 10], "one in another");
  assert.deepEqual(shapeOf(ask(sized("op_tabulate", [2, 2, 2, 2], { EACH: 1 }))), [2, 2, 2, 2]);
  assert.deepEqual(said, []);
});

test("the same everywhere is worked out once; and an identity from one entry for each index", () => {
  let asked = 0;
  const { ask } = world([], {}, () => { asked++; return 0.25; }), drawn = () => block("op_randomreal", { A: 0, B: 1 });
  assert.deepEqual(flat(ask(sized("op_filled", [2, 3], { VALUE: drawn() }))), Array(6).fill(0.25)); assert.equal(asked, 1);
  ask(sized("op_tabulate", [2, 3], { EACH: drawn() })); assert.equal(asked, 1 + 6);
});

test("a size that is none, and one that is too large, are said", () => {
  const { ask, said } = world();
  for (const [b, words] of [[sized("op_filled", [2, 0], { VALUE: 1 }), /轴 1.*是 0/], [sized("op_filled", [2.5], { VALUE: 1 }), /轴 0.*2\.5/], [sized("op_filled", [1e4, 1e4], { VALUE: 1 }), /太大/], [sized("op_tabulate", [-1], { EACH: 1 }), /轴 0/]]) { assert.ok(Number.isNaN(ask(b))); assert.equal(said.length, 1, String(said)); assert.match(said[0], words); }
});

test("random: one of its own for each place, out of the random numbers of this game; the seed gives them again, and once they are given they stay", () => {
  let asked = 0;
  const counted = world([], {}, () => { asked++; return asked / 1000; });
  assert.deepEqual(flat(counted.ask(sized("op_randomtable", [2, 3], {}, { FN: "rand" }))), [1, 2, 3, 4, 5, 6].map((i) => i / 1000)); assert.equal(asked, 6);
  assert.equal(shapeOf(counted.ask(sized("op_randomtable", [2, 3], {}, { FN: "randn" }))).length, 2); assert.equal(asked, 6 + 12, "two for each that is normal");
  // M is drawn once and read by two; Trial is drawn after it
  const roll = () => sized("op_randomtable", [2, 3], {}, { FN: "rand" }), script = [imported, { ...block("event_onstage"), next: { block: row([block("game_seed", { A: 42 }), set("M", roll()), set("Trial", roll())]) } }];
  const go = () => { const w = world(script); w.vm.greenFlag(); w.vm.tick(); w.vm.tick(); return w; }, one = go(), two = go();
  assert.ok(isEqual(one.value("M"), two.value("M")) && isEqual(one.value("Trial"), two.value("Trial"))); assert.ok(!isEqual(one.value("M"), one.value("Trial")), "worked out again, it draws again");
  assert.deepEqual(flat(one.ask(get("M"))), flat(one.ask(get("M")))); assert.equal(one.ask(op("op_equals", get("M"), get("M"))), true);
  // enough of them to tell the two kinds apart
  const many = go().ask(sized("op_randomtable", [100, 100], {}, { FN: "randn" })), all = flat(many), mean = all.reduce((s, x) => s + x, 0) / 1e4, spread = Math.sqrt(all.reduce((s, x) => s + (x - mean) ** 2, 0) / 1e4);
  assert.ok(Math.abs(mean) < 0.05 && Math.abs(spread - 1) < 0.03, `${mean} ${spread}`);
});

test("written into a file and read again: what works a table out, and the numbers themselves", () => {
  const file = (blocks, value = 0) => ({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, costumes: [{ id: "c", name: "c", image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 1, shapes: [] }], sounds: [], variables: names.map((id) => ({ id, name: id, value: id === "M" ? value : 0, shown: false, spriteId: null })), messages: [], messagesShown: false, collisionCategories: [{ id: "k", name: "k" }], ...oneScene(sprite([imported, ...blocks])) });
  const again = (p) => parseProject(writeProject(p), null), result = world().ask(sized("op_randomtable", [2, 3], {}, { FN: "rand" }));
  const blocks = [sized("op_randomtable", [2, 3], {}, { FN: "rand" }), sized("op_tabulate", [2, 3], { EACH: letter(0) }), sized("op_filled", [1], { VALUE: 0 }), pick(table([2]), 1), put(table([64, 64], { C63_0: 1, FILL: "i" }), 2, 0, 0)], back = again(file(blocks, result));
  assert.deepEqual(back.sprites[0].scripts.blocks.slice(1), JSON.parse(JSON.stringify(blocks))); assert.ok(isEqual(back.variables[0].value, result));
  const refuse = (why, b) => assert.throws(() => again(file([b])), why);
  refuse(/axes/, block("op_filled")); refuse(/axes/, sized("op_filled", Array(9).fill(1))); refuse(/name/, block("op_tabulate", {}, {}, { axes: ["a"] })); refuse(/drawn/, sized("op_randomtable", [2]));
  refuse(/does not take: SIZE_z/, block("op_filled", { SIZE_z: 1 }, {}, { axes: ["a"] })); refuse(/indices/, block("op_at")); refuse(/does not take: I2/, block("op_at", { I2: 1 }, {}, { indices: 2 })); refuse(/no place/, table([64, 64], { C64_0: 1 }));
});

test("a large table with something in a few places has all of them; larger, each stays at its index", () => {
  const { ask } = world(), big = ask(table([64, 64], { C0_0: 1, C1_1: 1 })), all = flat(big);
  assert.deepEqual([all.length, all.filter(Boolean).length, at(big, [0, 0]), at(big, [1, 1])], [4096, 2, 1, 1]);
  assert.deepEqual(flat(ask(table([2, 2], { FILL: 7, C0_1: 1 }))), [7, 1, 7, 7]);
  assert.ok(Number.isNaN(at(ask(table([2, 2], { FILL: table([2]) })), [0, 0])));
});

// ---- looked at ----------------------------------------------------------------------------------------

/** A table that counts how many of its numbers are read. */
function counting(shape) {
  const reads = { n: 0 }, size = shape.reduce((a, b) => a * b, 1);
  let step = size; const strides = shape.map((n) => (step /= n));
  const data = new Proxy({}, { get: (_, k) => { if (typeof k === "string" && /^\d+$/.test(k)) { reads.n++; return Number(k); } return k === "length" ? size : k === "slice" ? (a, b) => { reads.n += b - a; return Float64Array.from({ length: b - a }, (_, i) => a + i); } : undefined; } });
  return { x: new Tensor(data, { shape, strides, offset: 0 }), reads };
}

test("32 × 64 × 8 × 8: from one page to the next, the last index first, and only what is seen is read", () => {
  const shape = [32, 64, 8, 8], { x, reads } = counting(shape);
  let v = goTo(viewOf(shape), shape, [3, 12, 2, 5]);
  const number = (i) => i.reduce((s, k, d) => s * shape[d] + k, 0);
  assert.deepEqual(frameOf(v, shape, NUMBERS), { top: 0, left: 0, rows: 8, columns: 8 });
  const first = partOf(x, v, NUMBERS); assert.equal(reads.n, 0); flat(first); assert.equal(reads.n, 64); assert.equal(at(first, [2, 5]), number([3, 12, 2, 5]));
  v = turned(v, shape, 1, NUMBERS); assert.deepEqual(v.at, [3, 13, 2, 5]); assert.equal(at(partOf(x, v, NUMBERS), [2, 5]), number([3, 13, 2, 5])); assert.equal(reads.n, 64 + 2, "one number was asked for on each page");
  // rows and columns the other way round, and back: the same place all the time
  const over = withRole(v, "row", v.column); assert.deepEqual([over.row, over.column, over.at], [3, 2, [3, 13, 2, 5]]); assert.deepEqual(rowAndColumn(over, over.at), [5, 2]);
  assert.deepEqual(flat(partOf(x, over, NUMBERS)), flat(permute(partOf(x, v, NUMBERS), [1, 0]))); assert.deepEqual(withRole(over, "row", over.column), v);
  // another two axes, as a picture
  const wide = withRole(withRole(v, "row", 0), "column", 1); reads.n = 0;
  assert.equal(flat(partOf(x, wide, DOTS)).length, 2048); assert.equal(reads.n, 2048); assert.deepEqual(wide.at, v.at); assert.equal(at(partOf(x, wide, DOTS), [3, 13]), number([3, 13, 2, 5]));
});

test("a page is asked for as it is seen, whatever is not seen", () => {
  const shape = [1000, 1000], { x, reads } = counting(shape), v = goTo(viewOf(shape), shape, [500, 999]);
  assert.deepEqual(frameOf(v, shape, NUMBERS), { top: 496, left: 992, rows: 8, columns: 8 }); flat(partOf(x, v, NUMBERS)); assert.equal(reads.n, 64);
  assert.equal(wordsOf(v, shape, NUMBERS), "[496–503, 992–999]"); reads.n = 0; assert.equal(flat(partOf(x, v, DOTS)).length, 256 * 256); assert.equal(reads.n, 256 * 256);
});

test("4096 × 4096 through a window: it stands anywhere, with the place that was picked in it or not, and what is in it is all that is read", () => {
  const shape = [4096, 4096], { x, reads } = counting(shape), size = { rows: 17, columns: 18 }, v = goTo(viewOf(shape), shape, [4095, 4094]), there = framedRound(v, shape, size);
  assert.deepEqual(there, { top: 4079, left: 4078, ...size }); assert.ok(inFrame(v, there)); assert.equal(reads.n, 0); assert.equal(at(partIn(x, v, there), [16, 16]), 4095 * 4096 + 4094); assert.equal(reads.n, 1); flat(partIn(x, v, there)); assert.equal(reads.n, 1 + 17 * 18);
  assert.equal(wordsIn(v, shape, there), "[4079–4095, 4078–4095]");
  const away = frameAt(v, shape, size, 100.4, -30); assert.deepEqual(away, { top: 100, left: 0, ...size }); assert.ok(!inFrame(v, away)); assert.deepEqual(v.at, [4095, 4094]); assert.deepEqual(framedRound(v, shape, size), there);
  // smaller than the window: all of it, and it cannot be slid
  const four = [4, 4]; assert.deepEqual(frameAt(viewOf(four), four, size, 9, 9), { top: 0, left: 0, rows: 4, columns: 4 }); assert.equal(wordsIn(viewOf(four), four, frameAt(viewOf(four), four, size, 9, 9)), "[:, :]");
  const long = [100]; assert.deepEqual(framedRound(goTo(viewOf(long), long, [50]), long, size), { top: 42, left: 0, rows: 17, columns: 1 });
});

test("where there is little room a number has four digits, and never fewer than in front of its point", () => {
  assert.deepEqual([0, 5, -7, 131071, 777777.125, 1234567, -0.123456789, 0.5, 7.676940394683165e-14, 98765.4321, 1e300, NaN, -Infinity].map(shortText), ["0", "5", "-7", "131071", "777777", "1234567", "-0.1235", "0.5", "7.677×10⁻¹⁴", "98765", "1×10³⁰⁰", "NaN", "-Infinity"]);
  assert.equal(shortElement(complex(1 / 3, -2 / 3)), "0.3333-0.6667i"); assert.equal(exactElement(complex(3, 0)), "3"); assert.equal(exactElement(complex(0, -1)), "-i");
});

test("2 × 2 × 2 × 2, page by page, is all of it once", () => {
  const shape = [2, 2, 2, 2], x = tabulate(shape, (...i) => Number(i.join(""))), seen = [];
  let v = viewOf(shape);
  for (let k = 0; k < 4; k++) { const { rows, columns } = frameOf(v, shape, NUMBERS); for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) { const q = placeAt(v, i, j); assert.equal(at(partOf(x, v, NUMBERS), [i, j]), Number(q.join(""))); seen.push(q.join("")); } v = k === 1 ? moved(turned(v, shape, -1, NUMBERS), shape, 0, 1) : turned(v, shape, 1, NUMBERS); }
  assert.equal(new Set(seen).size, 16); assert.deepEqual([...seen].sort(), seen, "in the order they are written");
});

test("colours: 0 is white, the largest is full, the hue is the phase, and what is no number is grey", () => {
  assert.deepEqual([colourOf(1, 0, 1), colourOf(-1, 0, 1), colourOf(0, 0, 1), colourOf(0, 0, 0)], [[255, 0, 0], [0, 255, 255], [255, 255, 255], [255, 255, 255]]);
  assert.deepEqual(colourOf(NaN, 0, 1), NO_NUMBER); assert.deepEqual(colourOf(2, 0, 4), [255, 128, 128]);
});

/** Hue in degrees and saturation, with full value, as every textbook has it: by sixths of a turn. */
function hsv(h, s) {
  const c = s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = 1 - c, [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60) % 6];
  return [r, g, b].map((v) => 255 * (v + m));
}
test("colours: the angle is the hue and the size the saturation, linear or by powers of ten, as HSV has it", () => {
  for (const decades of [0, 1, 4, 8]) for (const size of [1, 0.5, 0.01, 1e-4, 3]) for (let h = 0; h < 360; h += 7) {
    const [x, y] = [size * Math.cos((h * Math.PI) / 180), size * Math.sin((h * Math.PI) / 180)], r = Math.min(1, size), want = hsv(h, decades ? Math.log10(1 + (10 ** decades - 1) * r) / decades : r);
    colourOf(x, y, 1, decades).forEach((v, k) => assert.ok(Math.abs(v - want[k]) <= 0.5 + 1e-6, `${decades} ${size} ${h}: ${v} ${want[k]}`));
  }
  assert.ok(Math.abs(scaled(0.01, 4) - 0.501) < 5e-4); assert.deepEqual([scaled(0, 4), scaled(1, 4), scaled(0.3, 0)], [0, 1, 0.3]);
  assert.deepEqual(colourOf(0, 0, 0, 4), [255, 255, 255]); assert.deepEqual(colourOf(100, 0, 1, 4), [255, 0, 0]);
});

test("the size and the angle: a quarter each, and 0 has none", () => {
  assert.deepEqual([[2, 0], [0, 2], [-2, 0], [0, -2], [-2, -0]].map(([x, y]) => polarOf(x, y)), [0, 90, 180, 270, 180].map((angle) => ({ size: 2, angle })));
  assert.deepEqual(polarOf(0, 0), { size: 0, angle: null }); assert.equal(polarOf(NaN, 0), null);
  assert.equal(readingOf([0, 1], complex(1, -1e-20), true).endsWith("0°"), true); assert.equal(readingOf([0, 1], -2, false), "[0, 1] = −2");
});

test("the values by themselves: all of a small one, and of a large one what is different from most of it", () => {
  const big = takenFrom(tabulate([64, 64], (i, j) => (i === j && i < 3 ? 1 : 0)));
  assert.deepEqual([big.shape, big.fill, Object.fromEntries(big.cells)], [[64, 64], 0, { C0_0: 1, C1_1: 1, C2_2: 1 }]);
  assert.equal(takenFrom(tabulate([64, 64], (i, j) => i + 100 * j)), null, "too many that are different");
  assert.deepEqual(shapeOf(tabulate([2, 2, 2], () => 1)), takenFrom(tabulate([2, 2, 2], () => 1)).shape); assert.equal(textOf(nested([1, 2])), "[1, 2]");
});

test("the examples open in the version they come with", () => {
  const all = new URL("../experiments/tables/", import.meta.url);
  for (const name of readdirSync(all).filter((f) => f.endsWith(".json"))) assert.ok(parseProject(readFileSync(new URL(name, all), "utf8")).sprites.length, name);
});
