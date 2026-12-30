// The switch, without a browser. created 2026-12-29 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { FORMAT, FORMAT_VERSION, parseProject } from "../src/project.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";

const num = (n) => ({ block: { type: "la_number", fields: { NUM: n } } }), text = (t) => ({ shadow: { type: "la_text", fields: { TEXT: t } } });
const up = (n) => ({ block: { type: "motion_changey", inputs: { DY: num(n) } } });
const pick = (value, cases, otherwise) => ({
  type: "control_switch", extraState: { cases: cases.map((_, i) => `k${i}`), ...(otherwise === undefined ? {} : { default: true }) },
  inputs: { VALUE: value, ...Object.fromEntries(cases.flatMap(([is, dy], i) => [[`CASE_k${i}`, is], [`DO_k${i}`, up(dy)]])), ...(otherwise === undefined ? {} : { ELSE: up(otherwise) }) },
});
const sprite = (blocks) => ({ id: "A", name: "A", costumeIds: ["c"], costumeId: "c", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks } });
const make = (b) => new Vm({ ...oneScene(sprite([{ type: "event_onstage", next: { block: b } }])), variables: [], messages: [], sounds: [], framesPerSecond: 30 }, new Map());
const y = (b) => { const vm = make(b); vm.greenFlag(); vm.tick(); vm.tick(); return vm.sprite("A").y; };

test("the first case that is the same runs, and no other", () => {
  assert.equal(y(pick(num(2), [[text("1"), 10], [text("2"), 20], [text("2"), 40]], 80)), 20);
  assert.equal(y(pick(text("Left"), [[text("left"), 10], [text("right"), 20]])), 10, "as = has it: capitals do not matter");
  assert.equal(y(pick(num(0.5), [[text("1/2"), 10]])), 10, "a typed fraction is a number");
});
test("none is the same: the default, if there is one", () => {
  assert.equal(y(pick(num(9), [[text("1"), 10]], 80)), 80);
  assert.equal(y(pick(num(9), [[text("1"), 10]])), 0);
});
test("the value is worked out once, however many cases there are", () => {
  let asked = 0;
  const b = pick({ block: { type: "op_randomint", inputs: { A: num(1), B: num(3) } } }, [[text("7"), 1], [text("8"), 1], [text("9"), 1]], 5);
  const vm = new Vm({ ...oneScene(sprite([{ type: "event_onstage", next: { block: b } }])), variables: [], messages: [], sounds: [], framesPerSecond: 30 }, new Map(), () => { asked++; return 0; });
  vm.greenFlag(); vm.tick();
  assert.deepEqual([asked, vm.sprite("A").y], [1, 5]);
});
test("a file with a switch that does not hold together is refused", () => {
  const costumes = [{ id: "c", name: "c", png: "data:image/png;base64,AAAA", unitsPerPixel: 3, shapes: [] }];
  const read = (b) => parseProject(JSON.stringify({ format: FORMAT, formatVersion: FORMAT_VERSION, savedWith: "x", framesPerSecond: 30, costumes, sounds: [], variables: [], messages: [], messagesShown: false, collisionCategories: [{ id: "k", name: "k" }], ...oneScene(sprite([b])) }), new Set(["control_switch", "la_text", "la_number", "motion_changey"]));
  const good = pick(num(1), [[text("1"), 1]], 2);
  read(good);
  assert.throws(() => read({ ...good, extraState: { cases: [] } }), /cases/);
  assert.throws(() => read({ ...good, extraState: { cases: ["k0", "k0"] } }), /cases/);
  assert.throws(() => read({ ...good, extraState: { cases: ["k0"] } }), /ELSE/);
  assert.throws(() => read({ ...good, extraState: { cases: ["other"], default: true } }), /k0/);
});
