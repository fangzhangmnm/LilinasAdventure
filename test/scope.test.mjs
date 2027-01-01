// The oscilloscope (scope.ts) and the blocks that remember (timed.ts). created 2026-12-30 by Claude Code
import { withBorn } from "./born.mjs";
import { paced } from "./paced.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { keyed } from "./keyed.mjs";
import { makeMask } from "../src/geometry.ts";
import { FORMAT, FORMAT_VERSION, parseProject, writeProject } from "../src/project.ts";
import { Trace, marks, outline, rangeOf, readingsOf, spectrumOf } from "../src/scope.ts";
import { KEPT } from "../src/scope.ts";
import { Plot, Teller } from "../src/plot.ts";
import { SEVERAL } from "../src/outputs.ts";
import { SYSTEMS, SYSTEM_NAMES, TIMED } from "../src/timed.ts";
import { Vm } from "../src/vm.ts";
import { en } from "../src/words/en.ts";
import { zh } from "../src/words/zh.ts";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

const near = (got, want, by = 1e-9, what = "") => assert.ok(Math.abs(got - want) <= by, `${what}: ${got}, not ${want}`);
/** Goes on for so many seconds; `x`: the inputs at a time, or always the same. Every value it gave, the first at 0. Of a system: "system_rlc.current", one of its outputs. */
const go = (what, x, seconds, rate = 60, chance = Math.random) => {
  const [name, part] = what.split("."), one = part ? SEVERAL.get(name).outs.findIndex((q) => q.name === part) : -1, how = part ? SYSTEMS[name] : TIMED[name];
  let now = null; const all = [];
  for (let i = 0; i <= Math.round(seconds * rate); i++) { const r = how.go(now, (typeof x === "function" ? x(i / rate) : x).map(Number), now ? 1 / rate : 0, chance); now = r.now; all.push(part ? r.out[one] : r.out); }
  return all;
};
const last = (a) => a[a.length - 1];
/** A chance that is the same every time. */
const dice = () => { let s = 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

test("what remembers: against what can be worked out by hand", () => {
  near(last(go("accumulate", (t) => [t, 0], 2)), 2); near(last(go("accumulate", (t) => [1, t === 1], 2)), 1); near(last(go("rate", (t) => [t * 3], 1)), 3);
  assert.deepEqual(go("pid", [2, 3, 0, 0], 0.05), [6, 6, 6, 6]); near(last(go("pid", [2, 3, 0.5, 0], 2)), 6 + 2); near(last(go("pid", (t) => [t, 0, 0, 0.5], 1)), 0.5);
  { const a = go("slew", (t) => [t ? 100 : 0, 10], 1); near(a[0], 0); near(last(a), 10); }
  near(last(go("low_pass", (t) => [t ? 1 : 0, 1], 0.5)), 1 - Math.exp(-Math.PI)); near(last(go("high_pass", (t) => [t ? 1 : 0, 1], 0.5)), Math.exp(-Math.PI));
  near(last(go("moving_average", (t) => [t < 1 ? 0 : 6, 1], 1.5)), 6 * 31 / 60); near(last(go("moving_average", (t) => [t, 0], 1)), 1); near(last(go("delay", (t) => [t, 0.51], 2)), 1.49); near(last(go("delay", (t) => [t, 0], 1)), 1); near(go("delay", (t) => [t + 5, 1], 0.5).at(-1), 5);
  near(last(go("system_rlc.voltage", [1, 0, 1, 1], Math.PI, 1000)), 1 - Math.cos(3.142), 1e-6); // no resistance: 1 - cos t
  near(last(go("system_rlc.voltage", [1, 2, 1, 1], 1)), 1 - 2 * Math.exp(-1)); // exactly at the edge of swinging
  near(last(go("system_rlc.voltage", [1, 1000, 1, 1], 5)), 1 - Math.exp(-5 / 1000), 1e-5); // slow: RC
  { const a = go("system_spring.position", (t) => [t ? 1 : 0, 1, 0.5], 10); near(last(a), 1, 1e-9); near(Math.max(...a), 1 + Math.exp((-Math.PI * 0.5) / Math.sqrt(0.75)), 1e-3); }
  near(last(go("sine", [1], 0.25)), 1); near(last(go("sawtooth", [1], 0.25)), 0.5); near(last(go("triangle", [1], 0.25)), 1); near(last(go("triangle", [1], 0.5)), 0); near(last(go("triangle", [1], 0.75)), -1); assert.equal(last(go("square", [1], 0.75)), -1);
  near(last(go("kalman", (t) => [t ? 1 : 0, 0, 1], 9 / 60)), 0.9); // nothing wanders: the plain mean, the first one twice as it is where it begins
});
test("what remembers: switches, envelopes and the systems", () => {
  const h = go("hysteresis", (t) => [[0, 0.5, 1.2, 0.5, -0.1, 0.5][Math.round(t * 60)], 1, 0], 5 / 60); assert.deepEqual(h, [false, false, true, true, false, false]);
  assert.deepEqual(go("hysteresis", (t) => [[20, 17, 20, 23, 20][Math.round(t * 60)], 18, 22], 4 / 60), [false, true, true, false, false], "a heater");
  assert.deepEqual(go("debounce", (t) => [[0, 1, 0, 1, 1, 1, 1][Math.round(t * 10)], 0.3], 0.6, 10).map(Number), [0, 0, 0, 0, 0, 1, 1]); assert.deepEqual(go("debounce", (t) => [t > 0, 0], 0.1, 10), [false, true]);
  assert.deepEqual(go("sample_hold", (t) => [t * 10, t === 0.2], 0.4, 10), [0, 0, 2, 2, 2]); assert.deepEqual(go("peak_hold", (t) => [t === 0.1 ? 5 : 0, 10], 0.3, 10).map((v) => Math.round(v * 1e6) / 1e6), [0, 5, 4, 3]);
  const e = go("adsr", (t) => [t < 0.5, 0.1, 0.2, 0.6, 0.5], 1.2); near(e[6], 1); near(e[12], 0.8); near(e[20], 0.6); near(e[29], 0.6); near(e[29 + 15], 0.3); assert.equal(last(e), 0); assert.equal(go("adsr", [1, 0, 0, 0.6, 0], 0)[0], 0.6);
  const fired = go("system_neuron.spikes", [2, 20, 2], 10).reduce((a, b) => a + b); near(fired, 10000 / (2 + 20 * Math.LN2), 1); assert.equal(go("system_neuron.spikes", [1, 20, 2], 5).some(Boolean), false); assert.ok(go("system_neuron.voltage", [3, 200, 2], 5).every((v) => v >= 0 && v < 1));
  const v = go("system_vanderpol.x", [1, 0], 60); near(Math.max(...v.slice(-600)), 2.009, 0.01); near(readingsOf(v.slice(-2400), 60).hz, 1 / 6.663, 1e-3); assert.ok(go("system_vanderpol.x", [100, 0], 20).every(Number.isFinite));
  const p = [1, 0.5, 0.75, 0.25, 4, 2], kept = (x, y) => 0.25 * x - 0.75 * Math.log(x) + 0.5 * y - Math.log(y), a = go("system_predation.prey", p, 60), b = go("system_predation.predators", p, 60); near(kept(last(a), last(b)), kept(4, 2), 1e-6, "it comes round to where it was");
  assert.ok(last(go("system_epidemic.infected", [1, 0.25, 0.01], 100)) < 1e-3); near(Math.max(...go("system_epidemic.infected", [1, 0.25, 0.0001], 200)), 1 - (1 + Math.log(4)) / 4, 1e-3);
  const tone = (f, size) => (t) => size * Math.sin(2 * Math.PI * f * t + 1);
  for (const size of [0.01, 100]) near(last(go("system_pll.frequency", (t) => [tone(2, size)(t), 1.8, 0.3], 30)), 2, 0.02, `size ${size}`);
  near(last(go("system_lockin.amplitude", (t) => [tone(2, 3)(t) + tone(5, 7)(t), 2, 3], 40)), 3, 0.15);
});
test("what else a system gives goes with the first of it", () => {
  const dt = 1 / 240, slope = (all) => all.slice(2).map((v, i) => (v - all[i]) / (2 * dt)); // of the one next to it in time
  for (const [all, rate, x, by] of [["system_spring.position", "system_spring.velocity", [5, 1, 0.3], 0.01], ["system_vanderpol.x", "system_vanderpol.velocity", [1, 0.2], 0.01]]) { const a = slope(go(all, x, 3, 240)), v = go(rate, x, 3, 240).slice(1, -1); for (let i = 1; i < a.length; i++) near(a[i], v[i], by, rate); }
  const rlc = [2, 1, 0.5, 0.02], volts = slope(go("system_rlc.voltage", rlc, 2, 240)), amperes = go("system_rlc.current", rlc, 2, 240).slice(1, -1); for (let i = 1; i < volts.length; i++) near(amperes[i], 0.02 * volts[i], 1e-3, "i = C dV/dt"); near(last(go("system_rlc.current", rlc, 60)), 0, 1e-9);
  const share = ["susceptible", "infected", "recovered"].map((q) => go(`system_epidemic.${q}`, [1, 0.25, 0.01], 40)); for (const i of [0, 60, 2400]) near(share[0][i] + share[1][i] + share[2][i], 1); assert.deepEqual(share.map((q) => q[0]), [0.99, 0.01, 0]); near(last(share[2]), 1 - Math.exp(-4 * last(share[2]) + Math.log(0.99)), 0.01, "as many as the equation for the end says");
  near(last(go("system_lockin.phase", (t) => [3 * Math.sin(2 * Math.PI * 2 * t + 1), 2, 3], 40)), 1, 0.05); near(last(go("system_lockin.phase", (t) => [Math.sin(2 * Math.PI * 2 * t), 2, 3], 40)), 0, 0.05);
});
test("what remembers comes out the same at 30 frames a second as at 60", () => {
  const same = { low_pass: [1, 0.3], "system_spring.position": [1, 1, 0.2], accumulate: [3, 0], slew: [5, 1], "system_rlc.voltage": [1, 1, 0.5, 0.02], sine: [0.3], adsr: [1, 0.4, 2, 0.5, 1], "system_vanderpol.x": [1, 0], "system_predation.prey": [1, 0.5, 0.75, 0.25, 4, 2], "system_epidemic.infected": [1, 0.25, 0.01], "system_neuron.voltage": [2, 300, 20], pid: [1, 1, 1, 0] };
  for (const [k, x] of Object.entries(same)) near(last(go(k, x, 3.1, 30)), last(go(k, x, 3.1, 60)), 1e-6, k);
  for (const k of ["pink_noise", "wandering"]) for (const rate of [30, 60]) { const a = go(k, k === "wandering" ? [5, 2, 0.1] : [2], 2000, rate, dice()), m = a.reduce((q, r) => q + r) / a.length; near(m, k === "wandering" ? 5 : 0, 0.3, k); near(Math.sqrt(a.reduce((q, r) => q + (r - m) ** 2, 0) / a.length), 2, 0.2, k); }
});

// ---- as blocks --------------------------------------------------------------------------------------------

let made = 0;
const block = (type, inputs = {}, fields = {}, more = {}) => paced(keyed({ type, id: `t${made++}`, fields, ...more, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : v }])) }));
const timed = (FN, inputs) => block("op_timed", inputs, { FN }), read = (id) => block("data_get", {}, { VAR: { id } });
const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
const project = (blocks) => ({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, messagesShown: true, collisionCategories: [{ id: "k", name: "k" }], messages: [{ id: "m", name: "m" }], sounds: [], variables: [{ id: "v", name: "v", value: 1, shown: true, spriteId: null }],
  costumes: [{ id: "c", name: "c", image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 3, shapes: [] }],
  ...oneScene({ id: "A", name: "A", costumeIds: ["c"], costumeId: "c", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks: [{ type: "data_importboard", extraState: { cells: ["v"] } }, ...blocks] } }) });
const make = (blocks = []) => { const vm = new Vm(withBorn(project(blocks)), new Map([["c", mask]])); vm.said = []; listen(vm, vm.said, (w) => w); return vm; };
const ticks = (vm, n) => { for (let i = 0; i < n; i++) vm.tick(); };

test("a step a frame, however often it is asked, and all the time that went by since", () => {
  const vm = make(), sum = timed("accumulate", { x: 3 });
  assert.equal(vm.report("A", sum), 0); ticks(vm, 1); near(vm.report("A", sum), 0.1); near(vm.report("A", sum), 0.1); ticks(vm, 29); near(vm.report("A", sum), 3); assert.deepEqual(vm.said, [], "an empty reset is no mistake");
  vm.stopAll(); assert.equal(vm.report("A", sum), 0); ticks(vm, 30); near(vm.report("A", sum), 3); vm.comeOn("A"); assert.equal(vm.report("A", sum), 0);
});
test("each clone remembers for itself, from when it was born", () => {
  const sum = timed("accumulate", { x: 30 }), vm = make([
    { ...block("event_onstage"), next: { block: block("control_forever", { DO: { ...block("motion_setx", { X: sum }) } }) } },
    { ...block("event_key", {}, { KEY: "a" }), next: { block: { ...block("control_clone", {}, { TARGET: "_self_" }) } } },
    { ...block("born"), next: { block: block("control_forever", { DO: { ...block("motion_setx", { X: sum }) } }) } },
  ]);
  vm.greenFlag(); ticks(vm, 11); vm.keyDown("a"); vm.keyUp("a"); ticks(vm, 6);
  const [clone, own] = [true, false].map((c) => vm.sprites.find((s) => s.id === "A" && s.clone === c)); near(own.x, 16); near(clone.x, 5);
});
test("a number that is none is let by, one out of its range is said, and one that runs away begins anew", () => {
  const vm = make(), smooth = timed("low_pass", { x: read("v"), cutoff: -1 });
  vm.report("A", smooth); assert.deepEqual(vm.said.map((w) => w.why), ["as cutoff"]); ticks(vm, 1);
  vm.variables.get("v").value = NaN; assert.ok(Number.isNaN(vm.report("A", smooth))); vm.variables.get("v").value = 9; ticks(vm, 1); assert.equal(vm.report("A", smooth), 1);
  const wild = timed("accumulate", { x: read("v") }); vm.variables.get("v").value = 1.7e308; vm.report("A", wild); ticks(vm, 300); assert.ok(Number.isNaN(vm.report("A", wild))); assert.equal(vm.report("A", wild), 0);
});
test("another one in the same block knows nothing of what the first one did", () => {
  const vm = make(), b = timed("accumulate", { x: 3 }); vm.report("A", b); ticks(vm, 30); near(vm.report("A", b), 3);
  b.fields.FN = "sample_hold"; b.inputs.when = { block: block("op_not", { A: block("op_not", {}) }) }; assert.equal(vm.report("A", b), 3);
});

// ---- the scope --------------------------------------------------------------------------------------------

const fill = (f, n, setting = { frames: 100, trigger: "none", level: 0 }) => { const t = new Trace(); for (let i = 0; i < n; i++) t.push(new Map([["1", f(i)]]), setting, "1"); return t; };
test("by steps: the last value of a step counts, a smaller step begins anew, what was not there is a hole", () => {
  const t = new Trace(), free = { frames: 100, trigger: "none", level: 0 }, push = (step, v) => t.push(new Map(Object.entries(v)), free, "1", step);
  push(0, { 1: 9 }); push(0, { 1: 8 }); push(10, { 1: 4, 2: 1 }); push(NaN, { 1: 7 }); assert.deepEqual([t.steps.at, t.steps.values("1"), t.steps.values("2")], [[0, 10], [8, 4], [NaN, 1]]);
  push(3, { 1: 5 }); assert.deepEqual([t.steps.at, t.steps.values("1")], [[3], [5]]);
  for (let i = 4; i < 9000; i++) push(i, { 1: i }); assert.ok(t.steps.at.length < 7200); assert.equal(t.steps.at.at(0), 3); assert.equal(t.steps.at.at(-1), 8999); assert.equal(t.steps.values("1").length, t.steps.at.length);
  t.hold(); push(9999, { 1: 0 }); assert.equal(t.steps.at.at(-1), 8999); t.run(); assert.deepEqual(t.steps.at, []);
});
test("which stretch is on the screen", () => {
  const free = { frames: 100, trigger: "none", level: 0 }, up = { ...free, trigger: "rise", level: 0.5 }, square = (i) => (i % 50 < 25 ? 0 : 1);
  assert.deepEqual(fill((i) => i, 30).stretch(free, "1"), { from: -70, to: 30, at: null });
  const t = fill(square, 990), s = t.stretch(up, "1"); assert.equal(s.at % 50, 25); assert.equal(s.at - s.from, 20); assert.ok(s.to <= 990 && s.to > 940); assert.equal(t.stretch({ ...up, trigger: "fall" }, "1").at % 50, 0); assert.equal(t.stretch({ ...up, level: 3 }, "1").at, null);
  const long = fill((i) => i, 9000); assert.ok(Number.isNaN(long.at("1", 1799))); assert.equal(long.at("1", 1800), 1800); assert.ok(Number.isNaN(long.at("2", 8000)));
});
test("held, and one screen only", () => {
  const free = { frames: 10, trigger: "none", level: 0 }, t = fill((i) => i, 5, free), more = (n, s, f = (i) => i) => { for (let i = 0; i < n; i++) t.push(new Map([["1", f(i)]]), s, "1"); };
  t.hold(); more(5, free); assert.equal(t.count, 5); t.run(true); assert.equal(t.waiting, true); more(50, free); assert.deepEqual([t.count, t.held, t.waiting], [10, true, false]);
  const up = { ...free, trigger: "rise", level: 0.5 }; t.run(true); more(30, up, () => 0); assert.equal(t.held, false); more(30, up, () => 1); assert.equal(t.held, true); assert.equal(t.stretch(up, "1").at, 30);
});
test("what is read off, spectra, round numbers and outlines", () => {
  const wave = Array.from({ length: 600 }, (_, i) => 2 + 3 * Math.sin((2 * Math.PI * 5 * i) / 60)), r = readingsOf(wave, 60); near(r.hz, 5, 1e-6); near(r.span, 6, 1e-2); near(r.mean, 2, 1e-9);
  assert.ok(Number.isNaN(readingsOf([], 60).now) && Number.isNaN(readingsOf([1, 1, 1], 60).hz));
  const s = spectrumOf(wave, 60), top = s.size.indexOf(Math.max(...s.size)); near(top * s.step, 5, s.step); near(s.size[top], 3, 0.3); assert.deepEqual(spectrumOf([1], 60).size, []);
  assert.deepEqual(marks(0, 10, 5), [0, 2, 4, 6, 8, 10]); assert.deepEqual(marks(0.13, 0.41, 3, false), [0.2, 0.3, 0.4]); assert.deepEqual(marks(1, 1, 4), []); assert.deepEqual(rangeOf([]), [-1, 1]); assert.deepEqual(rangeOf([5]), [4.5, 5.5]); assert.deepEqual(rangeOf([-0.97, 0.9]), [-1, 1]);
  assert.equal(outline((i) => i, (i) => [1, 2, NaN, 3][i], 4), "M0 1h.01L1 2M3 3h.01"); assert.equal(outline((i) => i / 10, (i) => (i === 5 ? 99 : 0), 10), "M0 0h.01V0V99V0");
});
test("a socket is read for whoever is asked, and an empty one is nothing", () => {
  const b = block("signal_scope", { CH_1: read("v") }, {}, { extraState: { plot: "p", number: 1 } }), vm = make([b]), one = vm.sprite("A"); let asked = 0; vm.onTick = () => asked++;
  assert.equal(vm.readSocket(one, b.id, "CH_1"), 1); assert.equal(vm.readSocket(one, b.id, "CH_3"), null); assert.equal(vm.readSocket(one, "gone", "CH_1"), null); ticks(vm, 3); assert.equal(asked, 3); assert.deepEqual(vm.said, []);
});
test("a scope or a block that remembers which this version cannot read is refused", () => {
  const open = (b) => parseProject(writeProject(project([b]))), scope = (extraState, fields = {}, inputs = {}) => block("signal_scope", inputs, fields, { extraState: { plot: "p", number: 1, ...extraState } }), ok = { width: 400, height: 99.5, advanced: true };
  open(scope(undefined, {}, { CH_1: 1, CH_6: 2 }));
  open(scope(ok, { VIEW: "xy", SECONDS: "1/2", LOW: -3 }, { CH_4: 5 }));
  for (const [bad, why] of [[block("signal_scope"), /no id/], [scope({ number: 0 }), /number/], [scope({ advanced: false }), /advanced/], [scope({ ...ok, height: 0 }), /screen/], [scope(ok, {}, { CH_7: 1 }), /CH_7/], [scope(ok, { VIEW: "3d" }), /VIEW/], [scope(ok, { SECONDS: 61 }), /SECONDS/], [scope(ok, { LEVEL: "x" }), /LEVEL/]]) assert.throws(() => open(bad), why);
  for (const [k, t] of Object.entries(TIMED)) open(timed(k, Object.fromEntries(t.inputs.map((q) => [q.name, typeof q.start === "number" ? q.start : block("op_not", {})]))));
  assert.throws(() => open(timed("nothing", {})), /function/); assert.throws(() => open(timed("sine", { x: 1 })), /does not take: x/);
});
test("a system as a block: a step in each frame, all of it from the same one, and its phase the way the menu says", () => {
  const start = (type) => Object.fromEntries(SYSTEMS[type].inputs.map((q) => [q.name, q.start]));
  assert.deepEqual(SYSTEM_NAMES.filter((type) => SYSTEMS[type].go(null, SYSTEMS[type].inputs.map((q) => q.start), 0).out.length !== SEVERAL.get(type).outs.length), []);
  for (const type of SYSTEM_NAMES) {
    const outs = Object.fromEntries(SEVERAL.get(type).outs.map((q) => [q.name, `o.${q.name}`])), b = block(type, start(type), {}, { extraState: { outs } }); parseProject(writeProject(project([b])));
    const vm = make(); let got; const give = vm.give.bind(vm); vm.give = (t, n, values) => { got = values; give(t, n, values); };
    vm.runLoose("A", b); ticks(vm, 1); const first = got; assert.deepEqual(first.map(Number.isFinite), first.map(() => true), type); assert.deepEqual(vm.said, []);
  }
  const outs = { prey: "p", predators: "q" }, step = block("system_predation", start("system_predation"), {}, { extraState: { outs } }), put = block("data_setcell", { CELL: read("v"), VALUE: block("op_divide", { A: block("op_index", {}, {}, { extraState: { index: "p" } }), B: block("op_index", {}, {}, { extraState: { index: "q" } }) }) }); step.next = { block: put };
  const vm = make([{ ...block("event_onstage"), next: { block: block("control_forever", { EVERY: 1, DO: step }, { PACE: "frame" }) } }]); vm.greenFlag(); ticks(vm, 31);
  const all = ["prey", "predators"].map((q) => go(`system_predation.${q}`, Object.values(start("system_predation")), 1, 30)); near(vm.variables.get("v").value, all[0][30] / all[1][30], 1e-12);
  const phase = (RANGE) => { const m = make(); let got; m.give = (_, __, v) => { got = v[1]; }; const b = block("system_lockin", { x: 1, frequency: 0, timeConstant: 0 }, { RANGE }, { extraState: { outs: { amplitude: "a", phase: "b" } } }); for (const _ of [1, 2]) { m.runLoose("A", b); ticks(m, 1); } return got; };
  assert.deepEqual([phase("radians"), phase("degrees")], [Math.PI / 2, 90]);
});
test("each of them has a name, and words in front of each of its inputs", () => {
  for (const w of [zh, en]) assert.deepEqual(Object.entries(w.timed).map(([k, c]) => [k, c.inputs.length]), Object.entries(TIMED).map(([k, c]) => [k, c.inputs.length]));
});

// ---- drawn on by hand -------------------------------------------------------------------------------------

const scopeOf = (plot, inputs = {}) => block("signal_scope", inputs, { VIEW: "plot" }, { extraState: { plot, number: 1 } });
const press = (plot, inputs) => block(inputs ? "plot_step" : "plot_clear", inputs ?? {}, {}, { extraState: { plot } });
const chain = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const index = (id) => block("op_index", {}, {}, { extraState: { index: id } });
const counted = (axis, to, body) => ({ ...block("control_for", { [`FROM_${axis}`]: 1, [`TO_${axis}`]: to, [`STEP_${axis}`]: 1, DO: body }, { PACE: "none", [`NAME_${axis}`]: "i" }, { extraState: { axes: [axis] } }) });
const drawn = (vm, plot, s = vm.sprite("A")) => vm.plotIn(s, plot)?.last().map((r) => r.slice(0, 2)) ?? [];
const run = (vm, b) => { vm.runLoose("A", b); vm.tick(); };

test("four steps of training in one frame: each is drawn as it was then, and none is made for the drawing", () => {
  const set = (VALUE) => block("data_setcell", { CELL: read("v"), VALUE }), square = () => block("op_squareloss", { A: block("op_weight", { CELL: read("v") }), B: 0 });
  const train = block("ml_train", { LOSS: square(), RATE: 0.25 }, {}, { extraState: { outs: { loss: "l" } } });
  const all = [scopeOf("p", { CH_1: square() }), { ...block("event_onstage"), next: { block: chain(press("p"), set(4), counted("i", 4, chain(train, press("p", { STEP: index("i"), CH_1: index("l") })))) } }];
  const vm = make(all), seen = []; vm.onTick = () => seen.push(vm.readSocket(vm.sprite("A"), all[0].id, "CH_1"));
  vm.greenFlag(); ticks(vm, 1); assert.equal(vm.running, false);
  assert.deepEqual(drawn(vm, "p"), [[1, 16], [2, 4], [3, 1], [4, 0.25]]); assert.equal(vm.variables.get("v").value, 0.25); assert.deepEqual(seen, [0.0625]); assert.deepEqual(vm.said, []);
  vm.variables.get("v").value = 7; ticks(vm, 3); assert.deepEqual(drawn(vm, "p").at(-1), [4, 0.25], "what is drawn stays"); vm.stopAll(); assert.equal(drawn(vm, "p").length, 4); vm.greenFlag(); assert.deepEqual(drawn(vm, "p"), []);
});
test("a closed triangle, whatever way it goes", () => {
  const vm = make([scopeOf("p")]), corners = [[0, 0], [1, 0], [1, 1], [0, 0]];
  run(vm, chain(...corners.map(([STEP, CH_1]) => press("p", { STEP, CH_1 })))); const rows = drawn(vm, "p"); assert.deepEqual(rows, corners);
  assert.equal(outline((i) => rows[i][0], (i) => rows[i][1], rows.length, false), "M0 0h.01L1 0L1 1L0 0");
});
test("clearing is of one scope, in its turn, and what counts begins anew with it", () => {
  const vm = make([scopeOf("p"), scopeOf("q")]), at = (plot, v) => press(plot, { CH_1: v });
  run(vm, chain(at("p", 5), at("q", 6), press("p"), at("p", 7))); assert.deepEqual([drawn(vm, "p"), drawn(vm, "q")], [[[0, 7]], [[0, 6]]]);
  run(vm, chain(at("p", 8), at("q", 9))); assert.deepEqual([drawn(vm, "p"), drawn(vm, "q")], [[[0, 7], [1, 8]], [[0, 6], [1, 9]]]);
});
test("several lines at once: what has nothing in it is a hole, each socket is asked once, and words are said", () => {
  const vm = make([scopeOf("p")]); vm.variables.get("v").value = "abc";
  run(vm, chain(press("p", { CH_1: 1, CH_3: 3 }), press("p", { CH_3: read("v") }))); assert.deepEqual(vm.plotIn(vm.sprite("A"), "p").last(), [[0, 1, NaN, 3, NaN, NaN, NaN], [1, NaN, NaN, NaN, NaN, NaN, NaN]]);
  assert.equal(vm.said.length, 1); run(vm, press("p", { STEP: 4 })); assert.deepEqual(vm.said.at(-1).why, "plot"); assert.equal(vm.plotIn(vm.sprite("A"), "p").count, 2, "nothing to draw is no step");
  let asked = 0; vm.pixelsOf = () => null; const noisy = make([scopeOf("p")]), was = noisy.value.bind(noisy); noisy.value = (s, p, id) => { if (p.nodes.get(id).type === "data_get") asked++; return was(s, p, id); }; run(noisy, press("p", { STEP: read("v"), CH_2: read("v") })); assert.equal(asked, 2);
});
test("by hand it is what the scope itself has in it, right now", () => {
  const vm = make([scopeOf("p", { CH_1: read("v") }), scopeOf("empty")]), s = vm.sprite("A"); for (const v of [3, 1, 2]) { vm.variables.get("v").value = v; vm.pressPlot(s, "p", "step"); ticks(vm, 20); }
  assert.deepEqual(drawn(vm, "p"), [[0, 3], [1, 1], [2, 2]]); vm.pressPlot(s, "p", "clear"); assert.deepEqual(drawn(vm, "p"), []); assert.deepEqual(vm.said, []);
  vm.pressPlot(s, "empty", "step"); assert.deepEqual(vm.said.map((w) => w.why), ["plot"]); vm.pressPlot(s, "gone", "step");
});
test("a button whose scope is gone draws nowhere else, and finds it again when it is back", () => {
  const b = scopeOf("p"), vm = make([b, scopeOf("q")]), at = press("p", { CH_1: 1 }); run(vm, at); vm.setScripts("A", [scopeOf("q")]); run(vm, at); run(vm, press("p"));
  assert.deepEqual(vm.said.map((w) => w.why), ["scope", "scope"]); assert.deepEqual(drawn(vm, "q"), []); vm.setScripts("A", [b]); run(vm, at); assert.deepEqual(drawn(vm, "p"), [[0, 1], [1, 1]]);
});
test("two hats press the same one, each clone draws on its own", () => {
  const hat = (type, v, fields = {}) => ({ ...block(type, {}, fields), next: { block: press("p", { CH_1: v }) } });
  const vm = make([scopeOf("p"), { ...block("event_onstage"), next: { block: press("p", { CH_1: 1 }) } }, hat("event_key", 2, { KEY: "a" }), hat("born", 3), { ...block("event_key", {}, { KEY: "b" }), next: { block: block("control_clone", {}, { TARGET: "_self_" }) } }]);
  vm.greenFlag(); ticks(vm, 1); vm.keyDown("a"); ticks(vm, 1); assert.deepEqual(drawn(vm, "p"), [[0, 1], [1, 2]]); vm.keyUp("a"); vm.keyDown("b"); ticks(vm, 2);
  const clone = vm.sprites.find((s) => s.clone); assert.deepEqual([drawn(vm, "p"), drawn(vm, "p", clone)], [[[0, 1], [1, 2]], [[0, 3]]]);
});
test("whoever looks is told what is new, and all of it when it is another one", () => {
  const t = new Teller(), who = {}, other = {}; let p; const hear = (of = who) => t.news(of, ["p"], () => p), row = (v) => [v, v, NaN, NaN, NaN, NaN, NaN], copy = new Plot();
  assert.deepEqual(hear(), [{ plot: "p", anew: true, cleared: false, count: 0, rows: [] }]); assert.deepEqual(hear(), []);
  p = new Plot(); p.add(row(1), row(2)); let [n] = hear(); assert.deepEqual([n.anew, n.cleared, n.rows.length], [true, true, 2]); copy.hear(n); p.add(row(3)); [n] = hear(); assert.deepEqual([n.anew, n.count, n.rows], [false, 3, [row(3)]]); copy.hear(n); assert.deepEqual(copy.last(), p.last());
  p = new Plot(); p.add(row(9)); [n] = hear(); assert.deepEqual([n.cleared, n.rows], [true, [row(9)]], "cleared and drawn on in one frame"); [n] = hear(other); assert.deepEqual([n.anew, n.cleared], [true, false]); t.forget(); assert.equal(hear(other)[0].anew, true);
  for (let i = 0; i < 3 * KEPT; i++) p.add(row(i)); assert.deepEqual([p.count, p.last().length, p.last()[0][0], p.values("1").at(-1), p.has("1"), p.has("2")], [3 * KEPT + 1, KEPT, 2 * KEPT, 3 * KEPT - 1, true, false]); assert.equal(hear(other)[0].rows.length, KEPT);
});
test("buttons in a file: whose they are has to be said, that scope may be gone, and two scopes are not the same one", () => {
  const open = (...bs) => parseProject(writeProject(project(bs))), b = (extraState, inputs = {}) => ({ ...block("plot_step", inputs), extraState });
  open(scopeOf("p"), press("p", { STEP: 1, CH_6: 2 }), press("p"), press("gone")); assert.throws(() => open(b({})), /which scope/); assert.throws(() => open(b({ plot: "p" }, { CH_7: 1 })), /CH_7/); assert.throws(() => open({ ...press("p"), inputs: { CH_1: { block: block("la_number", {}, { NUM: 1 }) } } }), /CH_1/); assert.throws(() => open(scopeOf("p"), scopeOf("p")), /scopes/);
});
