// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// node experiments/copy-values/work.mjs 生成作品。点绿旗看换人后的读数，再点莉莉娜调用丙。
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { BIRTH_VALUE, GIVE, writeProject } from "../../src/project.ts";
import { newProject } from "../../src/starter.ts";
import { action, onStage, copyParam, at, b, call, define, gap, get, param, press, set, stack, word } from "../hand-over/work.mjs";

const imports = (...cells) => b("data_importboard", {}, {}, { cells });
const board = (...cells) => b("data_board", {}, { TITLE: "" }, { cells });
const nextFrame = () => b("control_waitframes", { FRAMES: 1 });
const x = (id) => b("actor_x", { WHO: get(id) });
const move = (DX) => b("motion_changex", { DX });
const add = (VALUE) => b("list_add", { VALUE, CELL: get("original") });
const size = (LIST) => b("list_length", { LIST });
const say = (TEMPLATE, slots) => b("looks_say", { TEXT: b("op_format", slots, { TEMPLATE }) });
const announce = () => say("{编号} 号 · x = {位置}", { SLOT_编号: get("number"), SLOT_位置: b("motion_x") });
const report = () => call("report", { list: get("copy") });

export function work() {
  const p = newProject(), [lilina, hammer] = p.sprites;
  Object.assign(lilina, { x: -142, y: -86, size: 78 });
  Object.assign(hammer, { onStage: false, size: 78 });
  p.messagesShown = false;
  p.messages = [{ id: "move", name: "向右走两步" }];
  const cell = (id, name, spriteId = null) => ({ id, name, spriteId, value: 0, shown: false });
  p.variables = [
    cell("selected", "选中"), cell("offered", "递来的动作"), cell("original", "原名单"),
    cell("who", "甲", lilina.id), cell("then", "乙", lilina.id), cell("step", "丙", lilina.id),
    cell("copy", "甲的名单", lilina.id), cell("now", "甲的 x", lilina.id),
    cell("current", "选中的 x", lilina.id), cell("count", "副本项数", lilina.id), cell("total", "原表项数", lilina.id),
    cell("number", "编号", hammer.id),
    cell("received", "出生时的名单", hammer.id),
  ];

  // 只靠上场帽交出角色和动作，不依赖生成积木的新输出。
  function born(n, X, Y) {
    const clone = b("control_cloneabsolute", { X, Y, [GIVE + "received"]: get("original") }, { TARGET: hammer.id },
      { breaks: ["X", GIVE + "number"] });
    clone.inputs[GIVE + "number"] = { shadow: b(BIRTH_VALUE, {}, { TEXT: String(n) }) };
    return clone;
  }
  lilina.scripts.blocks = [
    at(32, 32, stack(b("event_onstage"),
      set("original", b("list_empty")), born(7, 10, 64), nextFrame(),
      set("who", get("selected")), set("then", x("selected")), set("step", get("offered")),
      add(get("who")), set("copy", get("original")), b("list_delete", { CELL: get("copy"), INDEX: 0 }),
      b("event_broadcastwait", { MESSAGE: b("la_message", {}, { MESSAGE: "move" }) }),
      born(8, 140, 25), nextFrame(), report())),
    at(408, 32, board("who", "then", "step", "copy", "now", "current", "count", "total")),
    at(408, 474, imports("selected", "offered", "original")),
    at(408, 752, stack(b("event_click"), press(get("step")), report())),
    at(32, 966, define("report", [word("看读数"), gap("list", "副本")],
      set("now", x("who")), set("current", x("selected")),
      set("count", size(param("list"))), set("total", size(get("original"))),
      say("甲的 x = {甲}，乙 = {乙}\n选中的 x = {现在}\n副本 {副本} 项，原表 {原表} 项\n点我调用丙", {
        SLOT_甲: get("now"), SLOT_乙: get("then"), SLOT_现在: get("current"),
        SLOT_副本: get("count"), SLOT_原表: get("total"),
      }))),
  ];
  hammer.scripts.blocks = [
    at(32, 32, imports("selected", "offered", "original")), at(520, 280, board("number", "received")),
    at(32, 280, stack(onStage({ number: "编号", received: "名单" }), copyParam("number"), copyParam("received"), set("selected", b("actor_me")), set("offered", action("walk")),
      add(b("actor_me")), announce())),
    at(32, 600, define("walk", [word("走一步")], move(1), announce())),
    at(32, 820, stack(b("event_received", {}, { MESSAGE: "move" }), move(2), announce())),
  ];
  return p;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  writeFileSync(new URL("seven.json", import.meta.url), writeProject(work()));
}
