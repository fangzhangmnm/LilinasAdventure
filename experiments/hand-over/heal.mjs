// 自制积木第 11 刀。node experiments/hand-over/heal.mjs 写出 heal.json。
// GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { BIRTH_VALUE, GIVE, writeProject } from "../../src/project.ts";
import { newProject } from "../../src/starter.ts";
import { LATER, action, onStage, copyParam, at, b, call, define, gap, get, param, set, stack, word } from "./work.mjs";

const wait = (FRAMES) => b("control_waitframes", { FRAMES });
const join = (A, B) => b("op_join", { A, B });
const say = (TEXT) => b("looks_say", { TEXT });
const board = (...cells) => b("data_board", {}, { TITLE: "" }, { cells });
const shared = () => b("data_importboard", {}, {}, { cells: ["next"] });
const heal = (id, hp, ...then) => define(id, [word("回血"), gap(id + "By", "多少")],
  b("data_changecell", { CELL: get(hp), VALUE: param(id + "By") }), ...then);
const announce = () => say(join(join(get("number"), " 号 · 血量 "), get("hp")));
export function born(target, n) {
  const clone = b("control_cloneabsolute", { X: n === 7 ? -134 : 82, Y: 48 }, { TARGET: target });
  clone.inputs[GIVE + "number"] = { shadow: b(BIRTH_VALUE, {}, { TEXT: String(n) }) };
  return clone;
}
export function healing() {
  const p = newProject(), [lilina, hammer] = p.sprites;
  Object.assign(lilina, { onStage: false, size: 78 });
  Object.assign(hammer, { x: -12, y: -98, size: 78 });
  const cell = (id, name, spriteId) => ({ id, name, spriteId, value: 0, shown: false });
  p.variables = [cell("next", "递给锤子", null), cell("number", "编号", lilina.id),
    cell("hp", "血量", lilina.id), cell("mine", "血量", hammer.id)];
  lilina.scripts.blocks = [
    at(36, 32, shared()), at(376, 32, board("number", "hp")),
    at(36, 210, heal("heal", "hp", announce())),
    at(36, 430, stack(onStage({ number: "编号" }), copyParam("number"), set("hp", 0), announce(),
      b("control_if", { COND: b("op_equals", { A: get("number"), B: 8 }), DO: wait(2) }),
      set("next", action("heal")))),
  ];
  const later = () => call("later", { what: get("next") });
  hammer.scripts.blocks = [
    at(36, 32, shared()), at(376, 32, board("mine")),
    at(36, 200, stack(b("event_onstage"), set("mine", 0), born(lilina.id, 7), born(lilina.id, 8),
      say("先接七号的动作"), wait(1), later(), say("再取一次"), wait(24), later(), say(join("锤子 · 血量 ", get("mine"))))),
    at(510, 200, LATER()), at(510, 490, heal("mineHeal", "mine")),
  ];
  return p;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) writeFileSync(new URL("heal.json", import.meta.url), writeProject(healing()));
