// GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）
// node experiments/plot-buttons/probe.test.mjs
// Only the experimental button and wiring below are JS. The loop, training, loss
// output, expression reads and frame boundary use the project's interpreter.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Vm } from "../../src/vm.ts";
import { Steps, outline } from "../../src/scope.ts";
import { oneScene } from "../../test/one-scene.mjs";

function plot() {
  const points = [], after = [];
  return {
    points, after,
    step(x, y) {
      points.push([x, y]);
      for (const send of after) send(x, y); // only acyclic examples in this probe
    },
    clear() { points.length = 0; },
  };
}

// One source of bound buttons per actor instance and instrument. The trial
// block's link stands in for dragging from a particular instrument in Blockly.
class Probe extends Vm {
  #panels = new WeakMap();
  panel(actor, id) {
    assert.equal(this.programs.get(actor.id).nodes.get(id)?.type, "signal_scope");
    if (!this.#panels.has(actor)) this.#panels.set(actor, new Map());
    const table = this.#panels.get(actor);
    if (!table.has(id)) table.set(id, plot());
    return table.get(id);
  }
  *statement(thread, id, node) {
    if (node.type !== "trial_press") return yield* super.statement(thread, id, node);
    const { step, clear } = this.panel(thread.sprite, node.fields.link);
    if (node.fields.action === "clear") return clear();
    return step(this.input(thread, id, "X"), this.input(thread, id, "Y"));
  }
}

let serial = 0;
function b(type, inputs = {}, fields = {}, extraState) {
  const sockets = Object.entries(inputs).map(([k, v]) =>
    [k, { block: typeof v === "number" ? b("la_number", {}, { NUM: v }) : v }]);
  return { id: "b" + ++serial, type, fields, inputs: Object.fromEntries(sockets), extraState };
}
const read = index => b("op_index", {}, {}, { index });
const w = () => b("data_get", {}, { VAR: { id: "w" } });
const square = () => b("op_squareloss", { A: b("op_weight", { CELL: w() }), B: 0 });

test("four training steps inside one frame", () => {
  const chart = b("signal_scope", { CH_1: square() });
  const train = b("ml_train", { LOSS: square(), RATE: 0.25 }, {}, { outs: { loss: "loss-id" } });
  train.next = { block: b("trial_press", { X: read("axis"), Y: read("loss-id") }, { link: chart.id, action: "step" }) };
  const loop = b("control_for", { FROM_axis: 1, TO_axis: 4, STEP_axis: 1, DO: train },
    { PACE: "none", NAME_axis: "i" }, { axes: ["axis"] });
  const reset = b("trial_press", {}, { link: chart.id, action: "clear" });
  reset.next = { block: loop };
  const actor = { id: "A", name: "A", x: 0, y: 0, direction: 90, size: 100, visible: true, volume: 100,
    rotationStyle: "none", costumeId: "c", costumeIds: ["c"], soundIds: [],
    scripts: { languageVersion: 0, blocks: [chart] } };
  const vm = new Probe({ ...oneScene(actor), sounds: [], messages: [], framesPerSecond: 30,
    variables: [{ id: "w", name: "w", value: 4, spriteId: null, shown: false }] }, new Map());
  const a = vm.sprite("A"), p = vm.panel(a, chart.id), endOfFrame = [];
  p.step(-1, -1); // reset must remove this point
  vm.onDiagnostic = d => assert.fail(d.why);
  vm.onTick = () => endOfFrame.push(vm.readSocket(a, chart.id, "CH_1"));
  vm.runLoose("A", reset);
  vm.tick();
  assert.equal(vm.running, false);
  assert.deepEqual(p.points, [[1, 16], [2, 4], [3, 1], [4, 0.25]]);
  assert.deepEqual(endOfFrame, [0.0625]);
  console.log({ steps: p.points, endOfFrame });
});

test("two independent senders, equal and decreasing x, then clear only the receiver", () => {
  const a = plot(), b = plot(), c = plot();
  a.after.push(c.step);
  b.after.push(c.step);
  a.step(0, 0);
  assert.equal(c.points.length, 1);
  b.step(1, 0);
  a.step(1, 1);
  b.step(0, 0);
  assert.deepEqual(c.points, [[0, 0], [1, 0], [1, 1], [0, 0]]);
  const path = outline(i => c.points[i][0], i => c.points[i][1], c.points.length, false);
  assert.equal(path, "M0 0h.01L1 0L1 1L0 0");
  const old = new Steps();
  for (const [x, y] of c.points) old.push(x, new Map([["1", y]]));
  assert.deepEqual(old.at, [0]); // the existing step counter starts over
  c.clear();
  assert.deepEqual([a.points.length, b.points.length, c.points.length], [2, 2, 0]);
});

test("which instrument, which sample, and when to read it are separate choices", () => {
  const a = plot(), b = plot();
  let p = a, y = 16;
  const draw = p.step;
  const saved = draw.bind(null, 1, y);
  const sample = () => draw(2, y);
  p = b;
  y = 4;
  saved();
  sample();
  assert.deepEqual(a.points, [[1, 16], [2, 4]]);
  assert.deepEqual(p.points, []);
});
