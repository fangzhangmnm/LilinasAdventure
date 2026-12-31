// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
import assert from "node:assert/strict";
import { test } from "node:test";
import { example } from "../tools/learning-example.mjs";
import { parseProject, writeProject } from "../src/project.ts";
import { Vm } from "../src/vm.ts";
import { CURVES } from "../src/calc.ts";
import { beta, gamma, besselJ, BITS, fromBase, NORMAL, erfc } from "../src/numeric.ts";

const near = (x, y, tol = 1e-12) => assert.ok(Math.abs(x - y) < tol, x + " vs " + y);
const b = (type, inputs = {}, fields = {}) => ({ type, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k,
  { block: typeof v === "number" ? b("la_number", {}, { NUM: v }) : v }])) });
function setup(p = example()) {
  const vm = new Vm(p, new Map()), id = p.sprites[0].id;
  const variable = name => [...vm.variables.values()].find(v => v.name === name);
  const get = name => b("data_get", {}, { VAR: { id: variable(name).id } });
  const weight = name => b("op_weight", { CELL: get(name) });
  const report = node => vm.report(id, node);
  const train = (LOSS, RATE) => { vm.runLoose(id, b("ml_train", { LOSS, RATE })); vm.tick(); };
  const gradient = (LOSS, name) => report(b("op_gradient", { LOSS, CELL: get(name) }));
  return { vm, get, weight, report, train, gradient, set: (name, x) => vm.setValueIn(vm.sprite(id), variable(name), x), read: name => report(get(name)) };
}

test("nested network: uninterrupted and saved/reopened runs give exactly the same values", () => {
  const p = example();
  // Run only the learner here. The second sprite exercises Web Crypto separately.
  p.sprites[1].scripts.blocks = p.sprites[1].scripts.blocks.slice(0, 2);
  const a = setup(p);
  a.vm.greenFlag();
  for (let i = 0; i < 13; i++) a.vm.tick();
  const snapshot = writeProject({ ...p, ...a.vm.state() }), resumed = setup(parseProject(snapshot));
  assert.ok(a.read("误差²") > 0.05);
  resumed.vm.greenFlag();
  for (let i = 13; i < 150; i++) { a.vm.tick(); resumed.vm.tick(); }
  assert.deepEqual(resumed.vm.state(), a.vm.state());
  assert.ok(a.read("误差²") < 3e-9);
  a.vm.mouse.x = -130; a.vm.mouseDown(); a.vm.tick(); a.vm.mouseUp();
  for (let i = 0; i < 200; i++) a.vm.tick();
  near(a.read("预测"), -0.5, 0.0001);
});

test("one reverse pass accumulates tied weights, never updates sample reads and commits all or none", () => {
  const { vm, train, set, read, get, weight, gradient } = setup();
  const w = () => weight("w"), v = () => weight("v");
  const expr = b("op_add", { A: b("op_multiply", { A: w(), B: v() }), B: w() });
  const loss = b("op_squareloss", { A: expr, B: get("目标") });
  set("w", 2); set("v", 3); set("目标", 7);
  assert.equal(gradient(loss, "w"), 8); assert.equal(gradient(loss, "v"), 4);
  let lost; const give = vm.give.bind(vm); vm.give = (th, n, values) => { [lost] = values; give(th, n, values); };
  train(loss, 0.25); assert.deepEqual([read("w"), read("v"), read("目标")], [0, 2, 7]); assert.equal(lost, 1, "what it was before the step: (2 · 3 + 2 - 7)²");
  const messages = []; vm.onDiagnostic = d => messages.push(d.why);
  train(b("op_add", { A: b("op_sqrt", { A: w() }), B: v() }), 1);
  train(b("op_curve", { x: v(), threshold: 0 }, { FN: "step" }), 1);
  assert.deepEqual(messages, ["gradient", "gradient"]); assert.ok(Number.isNaN(lost));
  assert.deepEqual([read("w"), read("v")], [0, 2]);
});

test("all trainable activation inputs and parameters against central differences, including negative sharpness", () => {
  const { set, weight, gradient, report } = setup();
  for (const [FN, c] of Object.entries(CURVES)) {
    if (c.field !== "neuron" || FN === "step") continue;
    for (const x of [-2, 0.7]) for (const [i] of c.inputs.entries()) {
      const inputs = Object.fromEntries(c.inputs.map(([key], k) => [key, k === i ? weight("w") : k ? -0.8 : x]));
      const loss = b("op_binaryloss", { A: b("op_curve", inputs, { FN }), B: 0.3 });
      const at = i ? -0.8 : x, h = 1e-5;
      set("w", at + h); const hi = report(loss);
      set("w", at - h); const lo = report(loss);
      set("w", at); near(gradient(loss, "w"), (hi - lo) / (2 * h), 1e-8);
    }
  }
  assert.equal(report(b("op_binaryloss", { A: -1000, B: 1 })), 1000);
  assert.equal(report(b("op_binaryloss", { A: 1000, B: 1 })), 0);
});

test("independent scalar references, tails, integer precision and exact zeros", () => {
  near(CURVES.softplus.run(2, -1), -Math.log1p(Math.exp(-2)));
  assert.ok(Number.isNaN(CURVES.softplus.run(2, 0)));
  near(CURVES.gelu.run(1), 0.8413447460685429);
  near(gamma(-170.5) / -3.312739521538607e-308, 1);
  let expected = 4;
  for (let i = 1; i < 200; i++) expected *= i / (i + 0.25);
  near(beta(0.25, 200), expected); near(beta(200, 0.25), expected);
  near(erfc(5) / 1.537459794428035e-12, 1);
  assert.equal(besselJ(-3, 0), 0);
  for (const x of [-8, -1, 0, 1, 8]) {
    near(NORMAL.P(x) + NORMAL.R(x), 1); near(NORMAL.Q(x), Math.abs(NORMAL.P(x) - 0.5));
  }
  assert.equal(BITS.xor(2 ** 45 + 5, 6), 2 ** 45 + 3);
  assert.ok(Number.isNaN(fromBase("20000000000001", 16)));
});
