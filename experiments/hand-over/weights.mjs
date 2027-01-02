// 变量第 7 刀。node experiments/hand-over/weights.mjs 写出 weights.json。
// GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { writeProject } from "../../src/project.ts";
import { newProject } from "../../src/starter.ts";
import { born } from "./heal.mjs";
import { action, onStage, copyParam, at, b, define, get, press, set, stack, word } from "./work.mjs";

const say = (...pieces) => b("looks_say", { TEXT: pieces.reduce((A, B) => b("op_join", { A, B })) });
const announce = () => say(get("number"), " 号　w = ", get("w"));
const status = () => say("共用 g = ", get("g"), "\n我的 w = ", get("mine"));
const board = (...cells) => b("data_board", {}, { TITLE: "" }, { cells });
const imports = () => b("data_importboard", {}, {}, { cells: ["next", "g"] });
const weight = id => b("op_weight", { CELL: get(id) });
export const loss = () => b("op_squareloss", { A: b("op_add", { A: weight("w"), B: weight("g") }), B: 2 });

export function weights() {
  const p = newProject(), [lilina, hammer] = p.sprites;
  Object.assign(lilina, { onStage: false, size: 78 });
  Object.assign(hammer, { x: -50, y: -100, size: 78 });
  p.messagesShown = false;
  p.messages = [{ id: "step", name: "请锤子训练" }];
  const variable = (id, name, spriteId, value = 5) => ({ id, name, spriteId, value, shown: false });
  p.variables = [variable("g", "共用 g", null), variable("next", "递给锤子", null, 0),
    variable("number", "编号", lilina.id, 0),
    variable("w", "w", lilina.id), variable("mine", "w", hammer.id)];
  lilina.scripts.blocks = [
    at(36, 32, imports()), at(390, 32, board("number", "w")),
    at(36, 240, stack(onStage({ number: "编号" }), copyParam("number"), set("w", 5), announce())),
    at(500, 240, stack(b("event_click"), set("next", action("learn")),
      b("event_broadcast", { MESSAGE: b("la_message", {}, { MESSAGE: "step" }) }))),
    at(36, 480, define("learn", [word("训练我")],
      b("ml_train", { LOSS: loss(), RATE: 0.125 }, {}, { outs: { loss: "before" } }), announce())),
  ];
  hammer.scripts.blocks = [
    at(36, 32, imports()), at(390, 32, board("mine")),
    at(36, 240, stack(b("event_onstage"), set("mine", 5), set("g", 5), set("next", 0),
      born(lilina.id, 7), born(lilina.id, 8), say("点七号或八号训练一次"))),
    at(480, 240, stack(b("event_received", {}, { MESSAGE: "step" }), press(get("next")), status())),
  ];
  return p;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) writeFileSync(new URL("weights.json", import.meta.url), writeProject(weights()));
