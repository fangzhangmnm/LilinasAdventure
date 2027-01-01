// Tables as pictures and back, and the blocks for it, without a browser. created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { newProject } from "../src/starter.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { LONGEST_SIDE, decadesOf, dotsOf, pictureSize, pictured, scaled, tableOf } from "../src/table-picture.ts";
import { complex, copied, flat, fromFlat, shapeOf } from "../src/tensor/index.ts";
import { hasAxes, isMany, isPicture, readNumber, textOf } from "../src/values.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

const phase = { colours: "phase", decades: 0, most: null }, gray = { ...phase, colours: "gray" };
const dots = (table, how = phase) => { const { data } = dotsOf(table, how); return Array.from({ length: data.length / 4 }, (_, i) => [...data.slice(4 * i, 4 * i + 4)]); };

test("what is a picture: rows and columns, or colours in 3 or 4 parts; a vector stands upright", () => {
  assert.deepEqual([[2, 3], [5], [2, 3, 3], [2, 3, 4]].map(pictureSize), [{ width: 3, height: 2, parts: 0 }, { width: 1, height: 5, parts: 0 }, { width: 3, height: 2, parts: 3 }, { width: 3, height: 2, parts: 4 }]);
  assert.deepEqual([[2, 3, 2], [2, 3, 5], [1, 2, 3, 4]].map(pictureSize), [null, null, null]);
});

test("by phase: 0 is white, positive red, negative cyan, i a quarter round; the first row is on top", () => {
  assert.deepEqual(dots(fromFlat([2, 2], [0, 1, -1, 0.5])), [[255, 255, 255, 255], [255, 0, 0, 255], [0, 255, 255, 255], [255, 128, 128, 255]]);
  assert.deepEqual(dots(complex(fromFlat([1, 2], [0, 0]), fromFlat([1, 2], [1, -1]))), [[128, 255, 0, 255], [128, 0, 255, 255]]);
  assert.deepEqual(dots(fromFlat([1, 3], [1, 2, 9]), { ...phase, most: 2 }), [[255, 128, 128, 255], [255, 0, 0, 255], [255, 0, 0, 255]], "above the limit is as deep as it gets");
  assert.deepEqual(dots(fromFlat([1, 2], [0, 0])), [[255, 255, 255, 255], [255, 255, 255, 255]]);
  assert.deepEqual(dots(fromFlat([1, 2], [NaN, 1]))[0], [0, 0, 0, 0], "no number, nothing to see");
});

test("a logarithmic scale", () => {
  assert.equal(scaled(0, 4), 0); assert.equal(scaled(1, 4), 1); assert.ok(Math.abs(scaled(0.01, 4) - 0.501) < 1e-3); assert.equal(scaled(0.25, 0), 0.25);
  assert.deepEqual(["linear", "log4", "log5", undefined].map(decadesOf), [0, 4, 0, 0]);
  const [weak, strong] = dots(fromFlat([1, 2], [-0.01, 1]), { ...phase, decades: 4 });
  assert.deepEqual(weak, [127, 255, 255, 255]); assert.deepEqual(strong, [255, 0, 0, 255]);
});

test("in gray: least to largest, or 0 to the limit", () => {
  const level = (values, how) => dots(fromFlat([1, values.length], values), how).map((d) => d[0]);
  assert.deepEqual(level([-1, 0, 1], gray), [0, 128, 255]);
  assert.deepEqual(level([-1, 0.2, 1, 5], { ...gray, most: 1 }), [0, 51, 255, 255]);
  assert.deepEqual(level([3, 3], gray), [0, 0]); assert.deepEqual(level([-Infinity, 0, 1, Infinity], gray), [0, 0, 255, 255]);
});

test("colours are taken as they are, whatever the scale", () => {
  const table = fromFlat([1, 2, 4], [1, 0.5, 0, 1, 2, -1, 0.2, 0.5]);
  for (const how of [phase, { ...gray, decades: 4, most: 9 }]) assert.deepEqual(dots(table, how), [[255, 128, 0, 255], [255, 0, 51, 128]]);
  assert.deepEqual(dots(fromFlat([1, 1, 3], [0, 0, 1])), [[0, 0, 255, 255]]);
});

test("a picture as a table and back is the same picture", () => {
  const data = Uint8ClampedArray.from({ length: 256 * 4 }, (_, i) => (i % 4 === 3 ? 255 : (i * 37) % 256)), all = tableOf({ width: 64, height: 4, data }, false);
  assert.deepEqual(shapeOf(all), [4, 64, 4]); assert.deepEqual(dotsOf(all, phase).data, data);
  const bright = tableOf({ width: 2, height: 1, data: Uint8ClampedArray.of(255, 255, 255, 255, 0, 255, 0, 255) }, true);
  assert.deepEqual(shapeOf(bright), [1, 2]); assert.ok(Math.abs(copied(bright)[0] - 1) < 1e-12); assert.ok(Math.abs(copied(bright)[1] - 0.7152) < 1e-12);
});

let made = 0;
const block = (type, inputs = {}, fields = {}, extraState) => ({ type, id: `b${made++}`, fields, ...(extraState ? { extraState } : {}), inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const filled = (x, ...size) => block("op_filled", { VALUE: x, ...Object.fromEntries(size.map((n, d) => [`SIZE_${d}`, n])) }, {}, { axes: size.map((_, d) => String(d)) });
const oftable = (TABLE, more = {}, fields = {}) => block("MOST" in more ? "picture_oftableupto" : "picture_oftable", { TABLE, ...more }, { COLOURS: "phase", SCALE: "linear", ...fields });
const wear = (...given) => block("looks_wear", { PICTURE: oftable(...given) });
const photo = pictured({ width: 2, height: 1, data: Uint8ClampedArray.of(255, 255, 255, 255, 0, 0, 0, 255) }, false, 0.5);
const masks = new Map(["c1", "c2"].map((id) => [id, makeMask(32, 32, new Uint8Array(1024).fill(1), 3)]));
const sprite = (id, x, blocks) => ({ id, name: id, costumeIds: ["c1", "c2"], costumeId: "c1", soundIds: [], volume: 100, x, y: 0, direction: 90, rotationStyle: "left-right", size: 100, visible: true, scripts: { languageVersion: 0, blocks } });
const make = (...bs) => new Vm({ ...oneScene(sprite("A", 0, [stack(block("event_onstage"), ...bs)]), sprite("B", 150, [])), variables: [], messages: [], sounds: [], costumes: [{ id: "c1", name: "one" }, { id: "c2", name: "two" }], framesPerSecond: 30, beatsPerMinute: 120 }, masks);

test("a picture of a table is worn until another costume or the end, and it is what can be touched", () => {
  const vm = make(wear(filled(1, 2, 4)), block("control_wait", { SECS: 0.1 }), block("looks_nextcostume"));
  vm.greenFlag(); vm.tick();
  const a = vm.sprite("A"), m = vm.mask(a);
  assert.deepEqual([m.w, m.h, m.unitsPerPixel, a.costumeId], [4, 2, 1, "c1"]);
  assert.deepEqual(vm.boundsOf(a), { left: -2, right: 2, bottom: -1, top: 1 });
  for (let i = 0; i < 10; i++) vm.tick();
  assert.equal(a.painted, null); assert.equal(a.costumeId, "c2"); assert.equal(vm.mask(a).w, 32);
  vm.greenFlag(); vm.tick(); assert.ok(a.painted); vm.stopAll(); assert.equal(a.painted, null);
});

test("whether it is pixelated or smooth is said on the block", () => {
  const as = (fields) => { const p = make().report("A", oftable(filled(1, 2, 2), {}, fields)); return [p.pixelated, p.unitsPerPixel]; };
  assert.deepEqual([as({}), as({ GRAIN: "pixelated" }), as({ GRAIN: "smooth" })], [[true, 1], [true, 1], [false, 1]]);
});

test("what it is to be written as is said by a block, and it is the same picture to look at", () => {
  const vm = make(), told = [], clear = pictured({ width: 1, height: 1, data: Uint8ClampedArray.of(9, 9, 9, 100) }); listen(vm, told);
  const as = (type, more = {}, fields = {}, of = photo) => { vm.pictureOf = () => of; return vm.report("A", block(type, { PICTURE: block("looks_costumepicture", {}, { COSTUME: "c1" }), ...more }, fields)); };
  const p = as("picture_aslossy", { QUALITY: 60 }, { FORMAT: "jpeg" }); assert.deepEqual([p.as, p.dots, p.pixelated, p.unitsPerPixel], [{ format: "jpeg", quality: 60 }, photo.dots, false, 0.5]); assert.notEqual(p.picture, photo.picture);
  assert.deepEqual(as("picture_aspng").as, { format: "png" }); assert.equal(as("picture_aspng", {}, {}, { ...photo, image: "data:image/webp;base64,AAAA" }).image, undefined, "how it was written before is over"); assert.equal(told.length, 0);
  assert.equal(as("picture_aslossy", { QUALITY: 200 }, { FORMAT: "webp" }).as.quality, 100); assert.match(told[0], /200/);
  as("picture_aslossy", { QUALITY: 50 }, { FORMAT: "webp" }, clear); assert.equal(told.length, 1); as("picture_aslossy", { QUALITY: 50 }, { FORMAT: "jpeg" }, clear); assert.match(told[1], /JPEG/);
  assert.ok(Number.isNaN(vm.report("A", block("picture_aspng", { PICTURE: 5 }))));
});

test("each clone has its own", () => {
  const vm = make(wear(filled(1, 2, 2)), block("control_clone", {}, { TARGET: "_self_" }), wear(filled(1, 3, 3)));
  vm.greenFlag(); vm.tick(); vm.tick();
  const [a, c] = [false, true].map((clone) => vm.sprites.find((s) => s.id === "A" && s.clone === clone));
  assert.deepEqual([vm.mask(a).w, vm.mask(c).w], [3, 2]);
});

const wrong = (b) => { const vm = make(b), told = []; listen(vm, told); vm.greenFlag(); vm.tick(); assert.equal(vm.sprite("A").painted, null); return told; };
test("a table that is no picture is said, and there is none; what takes a picture says what it got", () => {
  for (const [b, words] of [[oftable(5), /5/], [oftable(filled(1, 2, 2, 2)), /2 × 2 × 2/], [oftable(filled(1, 2, LONGEST_SIDE + 1)), /4096/], [oftable(filled(1, 2, 2), { MOST: 0 }), /0/]]) {
    const vm = make(), told = []; listen(vm, told); assert.ok(Number.isNaN(vm.report("A", b))); assert.equal(told.length, 1); assert.match(told[0], words);
  }
  assert.match(wrong(block("looks_wear", { PICTURE: 5 }))[0], /5/); assert.match(wrong(block("looks_wear", { PICTURE: filled(1, 2, 3) }))[0], /2 × 3/, "a table is not taken for one by itself");
});

test("a costume as a picture comes from whoever has the pictures, and is worn as large as it is there", () => {
  const vm = make(block("looks_wear", { PICTURE: block("looks_costumepicture", {}, { COSTUME: "c2" }) })), told = [];
  vm.pictureOf = (id) => (id === "c2" ? photo : null);
  vm.greenFlag(); vm.tick(); const m = vm.mask(vm.sprite("A")); assert.deepEqual([m.w, m.h, m.unitsPerPixel, m.pixelated], [2, 1, 0.5, false]);
  listen(vm, told); assert.ok(Number.isNaN(vm.report("A", block("looks_costumepicture", {}, { COSTUME: "gone" })))); assert.equal(told.length, 1);
  const of = (type, fields) => vm.report("A", block(type, { PICTURE: block("looks_costumepicture", {}, { COSTUME: "c2" }) }, fields));
  assert.deepEqual([of("picture_size", { SIDE: "width" }), of("picture_size", { SIDE: "height" })], [2, 1]);
  const bright = of("picture_pixels", { AS: "gray" }); assert.deepEqual(shapeOf(bright), [1, 2]); assert.ok(Math.abs(flat(bright)[0] - 1) < 1e-12); assert.deepEqual(shapeOf(of("picture_pixels", { AS: "colour" })), [1, 2, 4]);
});

test("a picture is a value: it says what it is, is equal to what looks the same, and is no number", () => {
  const vm = make(), told = [], same = (a, b) => vm.report("A", block("op_equals", { A: a, B: b })); listen(vm, told);
  assert.match(textOf(photo), /2 × 1$/); assert.equal(isMany(photo), false); assert.equal(hasAxes(photo), false); assert.equal(readNumber(photo), null);
  assert.equal(same(oftable(filled(1, 2, 2)), oftable(filled(1, 2, 2))), true); assert.equal(same(oftable(filled(1, 2, 2)), oftable(filled(0, 2, 2))), false); assert.equal(same(oftable(filled(1, 2, 2)), 1), false); assert.equal(told.length, 0);
  assert.equal(vm.report("A", block("op_gt", { A: oftable(filled(1, 2, 2)), B: 1 })), false); assert.equal(told.length, 1);
  assert.equal(vm.report("A", block("op_add", { A: oftable(filled(1, 2, 2)), B: 1 })), 1); assert.match(told[1], /2 × 2/);
});

test("in a file it is what it was in the file it came from; otherwise whoever can write one is asked", () => {
  const p = newProject(), kept = (value, ...more) => { p.variables = [{ id: "v", name: "图", value, shown: false, spriteId: null }]; return JSON.parse(writeProject(p, ...more)); };
  const image = "data:image/webp;base64,AAAA", first = kept(photo, () => image); assert.deepEqual(first.variables[0].value, { image, pixelated: false, unitsPerPixel: 0.5 });
  const back = parseProject(JSON.stringify(first), null).variables[0].value; assert.equal(isPicture(back), true); assert.equal(back.dots, null);
  assert.deepEqual(kept({ ...back, dots: photo.dots }).variables, first.variables, "not written anew"); assert.throws(() => kept(photo));
  for (const [change, why] of [[{ image: "data:image/gif;base64,AAAA" }, /picture/], [{ image: "<svg xmlns='http://www.w3.org/2000/svg'/>" }, /picture/], [{ unitsPerPixel: 0 }, /unitsPerPixel/], [{ pixelated: 1 }, /pixelated/]]) {
    const q = structuredClone(first); Object.assign(q.variables[0].value, change); assert.throws(() => parseProject(JSON.stringify(q), null), why);
  }
});
