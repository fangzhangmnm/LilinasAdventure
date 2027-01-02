// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// node experiments/outputs/spawn.mjs 文件.json  锤子连生两只，第一只同时进两张表。
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseProject, writeProject } from "../../src/project.ts";
import { newProject } from "../../src/starter.ts";
import { onStage, copyParam, at, b, get, set, stack } from "../hand-over/work.mjs";

const board = (...cells) => b("data_board", {}, { TITLE: "" }, { cells });
const say = (TEXT) => b("looks_say", { TEXT });
const length = (id) => b("list_length", { LIST: get(id) });
const join = (A, B) => b("op_join", { A, B });
const enter = (id, index) => {
  const add = b("list_add", { CELL: get(id), VALUE: "" });
  add.inputs.VALUE.block = b("op_index", {}, {}, { index });
  return add;
};

export function twoBirths() {
  const p = newProject(), [lilina, hammer, scene, app] = p.sprites;
  p.sprites = [hammer, lilina, scene, app];
  Object.assign(hammer, { x: 0, y: -95, size: 76 });
  Object.assign(lilina, { onStage: false, size: 76 });
  const cell = (spriteId, id, name) => ({ spriteId, id, name, shown: false, value: 0 });
  p.variables = [cell(hammer.id, "all", "全体"), cell(hammer.id, "team", "小队"), cell(lilina.id, "B", "B")];
  const spawn = (type, X, Y, n, actor) => {
    const make = b(type, { X, Y }, { TARGET: lilina.id }, { outs: { actor } });
    make.inputs.GIVE_B = { shadow: b("la_birthvalue", {}, { TEXT: String(n) }) };
    return make;
  };
  hammer.scripts.blocks = [
    at(36, 32, stack(b("event_onstage"), set("all", b("list_empty")), set("team", b("list_empty")),
      spawn("control_clonerelative", -96, 135, 7, "first"), spawn("control_cloneabsolute", 96, 40, 8, "second"),
      enter("all", "first"), enter("all", "second"), enter("team", "first"),
      say(join(join("全体 ", length("all")), join("，小队 ", length("team")))))),
    at(36, 640, board("all", "team")),
  ];
  lilina.scripts.blocks = [at(36, 32, board("B")), at(36, 200, stack(onStage({ B: "B" }), copyParam("B"), say(join("B = ", get("B")))))];
  return p;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const text = writeProject(twoBirths());
  parseProject(text);
  writeFileSync(process.argv[2], text);
}
