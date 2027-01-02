// 自制积木第 10 刀的作品：把「走」交给「过两帧再做」，它等两帧再调用两次，给的数由它定。同一块换接「升高」，它一个字不用改。
//   node experiments/hand-over/work.mjs        写出 later.json，用编辑器的「打开」打开
// 单元测试（test/hand-over.test.mjs）和界面测试（smoke 的 handover 段）用的是同一份。created 2026-12-31 by Claude Code
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { freshOuts } from "../../src/outputs.ts";
import { isSpawn, writeProject } from "../../src/project.ts";
import { newProject } from "../../src/starter.ts";

const socket = (v) => (typeof v === "number" ? { shadow: b("la_number", {}, { NUM: v }) } : typeof v === "string" ? { shadow: b("la_text", {}, { TEXT: v }) } : { block: v });
let made = 0;
export function b(type, inputs = {}, fields = {}, extraState) {
  if (isSpawn(type)) extraState = { outs: freshOuts(type), ...extraState };
  return { type, id: `h${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, socket(v)])), ...(extraState ? { extraState } : {}) };
}
export const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
// A name on the hat is local to its own stack. Copying it is an ordinary, visible step.
export const onStage = (labels) => b("event_onstage", {}, Object.fromEntries(Object.entries(labels).map(([id, name]) => ["BIRTH_" + id, name])), { birth: Object.keys(labels) });
export const copyParam = (index, cell = index) => set(cell, b("op_index", {}, {}, { index }));
export const at = (x, y, block) => Object.assign(block, { x, y });
export const word = (text) => ({ text }), gap = (param, name, kind = "value") => ({ param, name, kind });
export const define = (id, parts, ...bs) => stack(b("procedures_definition", {}, {}, { id, parts }), ...bs), param = (id, kind = "string_number") => b(`argument_reporter_${kind}`, {}, {}, { param: id });
/** The custom block itself, and a call of whatever is in its socket. */
export const action = (procedure) => b("procedures_action", {}, {}, { procedure }), press = (ACTION, ...given) => b("procedures_callaction", { ...(ACTION ? { ACTION } : {}), ...Object.fromEntries(given.map((v, i) => [`WITH_${i + 1}`, v])) }, {}, { gives: given.length });
export const call = (procedure, inputs = {}) => b("procedures_call", Object.fromEntries(Object.entries(inputs).map(([k, v]) => [`ARG_${k}`, v])), {}, { procedure });
export const get = (id) => b("data_get", {}, { VAR: { id } }), set = (id, VALUE) => b("data_setcell", { CELL: get(id), VALUE });
/** Writes down that it came in, and with what. */
const note = (word, id) => set("order", b("op_join", { A: get("order"), B: b("op_join", { A: word, B: param(id) }) }));

export const LATER = () => define("later", [word("过两帧再做"), gap("what", "动作")], b("control_waitframes", { FRAMES: 2 }), press(param("what"), 7), press(param("what"), 3));
export const WALK = () => define("walk", [word("走"), gap("steps", "多少"), word("步")], note(" 走", "steps"), b("motion_changex", { DX: param("steps") }));
export const RISE = () => define("rise", [word("升高"), gap("high", "多少")], note(" 升", "high"), b("motion_changey", { DY: param("high") }));
/** `blocks`: of Lilina. */
export function game(blocks, variables = []) {
  const p = newProject(), [lilina, ...others] = p.sprites;
  return { ...p, sprites: [{ ...lilina, x: 0, y: 0, scripts: { ...lilina.scripts, blocks } }, ...others.map((s) => ({ ...s, scripts: { ...s.scripts, blocks: [] } }))], variables: variables.map((v) => ({ shown: true, spriteId: lilina.id, ...v })) };
}
export const work = () => game([
  at(60, 40, b("data_board", {}, { TITLE: "" }, { cells: ["order"] })),
  at(60, 190, LATER()), at(60, 470, WALK()), at(560, 470, RISE()),
  at(560, 40, stack(b("event_onstage"), b("motion_goto", { X: 0, Y: 0 }), set("order", ""), call("later", { what: action("walk") }))),
], [{ id: "order", name: "顺序", value: "" }]);
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) writeFileSync(new URL("later.json", import.meta.url), writeProject(work()));
