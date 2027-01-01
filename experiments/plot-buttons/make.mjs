// Writes draw-by-hand.json, a work to open in the editor: on the first screen the loss of every training step, four of them within one frame: (1, 16), (2, 4), (3, 1), (4, 0.25). On the second one a triangle, point by point.
// node experiments/plot-buttons/make.mjs. created 2026-12-31 by Claude Code
import { writeFile } from "node:fs/promises";
import { parseProject, writeProject } from "../../src/project.ts";
import { newProject } from "../../src/starter.ts";

let ids = 0;
const block = (type, inputs = {}, fields = {}, extraState) => ({ type, id: `w${ids++}`, fields, inputs, ...(extraState ? { extraState } : {}) });
const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), one = (b) => ({ block: b });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const w = () => block("data_get", {}, { VAR: { id: "w" } }), out = (index) => one(block("op_index", {}, {}, { index }));
/** (w − 0)², of a w that may be trained. */
const loss = () => one(block("op_squareloss", { A: one(block("op_weight", { CELL: one(w()) })), B: num(0) }));
const scope = (plot, number, inputs, x, y) => ({ ...block("signal_scope", inputs, { VIEW: "plot" }, { plot, number }), x, y });
const step = (plot, x, y) => block("plot_step", { STEP: x, CH_1: y }, {}, { plot }), clear = (plot) => block("plot_clear", {}, {}, { plot });

const p = newProject(), [lilina, ...others] = p.sprites;
const train = stack(block("ml_train", { LOSS: loss(), RATE: num(0.25) }, {}, { outs: { loss: "loss" } }), step("losses", out("i"), out("loss")));
const blocks = [
  { ...block("data_board", {}, { TITLE: "" }, { cells: ["w"] }), x: 60, y: 940 },
  scope("losses", 1, { CH_1: loss() }, 60, 40),
  { ...stack(block("event_onstage"), block("data_setcell", { CELL: one(w()), VALUE: num(4) }), clear("losses"),
    block("control_for", { FROM_i: num(1), TO_i: num(4), STEP_i: num(1), DO: one(train) }, { PACE: "none", NAME_i: "i" }, { axes: ["i"] })), x: 60, y: 480 },
  scope("triangle", 2, {}, 700, 40),
  { ...stack(block("event_onstage"), clear("triangle"), ...[[0, 0], [1, 0], [1, 1], [0, 0]].map(([x, y]) => step("triangle", num(x), num(y)))), x: 700, y: 480 },
];
const written = writeProject({ ...p, sprites: [{ ...lilina, scripts: { ...lilina.scripts, blocks } }, ...others.map((s) => ({ ...s, scripts: { ...s.scripts, blocks: [] } }))], variables: [{ id: "w", name: "w", value: 4, shown: true, spriteId: lilina.id }] });
parseProject(written, null);
await writeFile(new URL("draw-by-hand.json", import.meta.url), written);
