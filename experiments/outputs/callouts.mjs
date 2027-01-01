// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// node experiments/outputs/callouts.mjs tmp/callouts.json
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { at, b, call, game, gap, get, param, set, stack, word } from "../hand-over/work.mjs";
import { answer, implementation } from "./declarations.mjs";
import { callOutputId } from "../../src/procedures.ts";
import { parseProject, writeProject } from "../../src/project.ts";

const site = (id, procedure, args) => {
  const q = call(procedure, args);
  q.extraState.site = id;
  return q;
};
const read = (q, field) => b("op_index", {}, {}, { index: callOutputId(q.extraState.site, field) });
const say = (TEMPLATE, inputs) => b("looks_say", { TEXT: b("op_format", inputs, { TEMPLATE }) });
const add = (id, VALUE) => b("data_changecell", { CELL: get(id), VALUE });

export function callouts() {
  const a = site("first", "walk", { steps: "3" }), z = site("second", "walk", { steps: "4" }), pay = site("paid", "pay");
  const walk = implementation("walk", [word("向前"), gap("steps", "步数", "number")],
    [gap("x", "位置", "number"), gap("ok", "过了原点", "boolean")],
    b("motion_changex", { DX: param("steps") }), add("moves", 1),
    answer("walk", { x: b("motion_x"), ok: b("op_gt", { A: b("motion_x"), B: 0 }) }));
  const debit = implementation("pay", [word("扣掉 3 枚")], [gap("left", "返回的余额", "number")],
    add("coins", -3), answer("pay", { left: get("coins") }));
  const p = game([
    at(28, 24, stack(b("event_onstage"), b("motion_setx", { X: 0 }), set("moves", 0), a, z, b("control_waitframes", { FRAMES: 1 }),
      set("one", read(a, "x")), set("two", read(z, "x")), set("again", read(a, "x")),
      b("control_if", { COND: read(z, "ok"), DO: say("{甲}、{乙}、{丙}，走了{次}次。", {
        SLOT_甲: get("one"), SLOT_乙: get("two"), SLOT_丙: get("again"), SLOT_次: get("moves") }) }))),
    at(28, 886, walk),
    at(327, 28, debit),
    at(327, 232, stack(b("event_click"), set("coins", 10), pay,
      say("余额{甲}，再读{乙}", { SLOT_甲: read(pay, "left"), SLOT_乙: read(pay, "left") }))),
    at(28, 675, b("data_board", {}, { TITLE: "" }, { cells: ["moves", "coins"] })),
    at(230, 675, b("data_board", {}, { TITLE: "" }, { cells: ["one", "two", "again"] })),
  ], [{ id: "moves", name: "移动次数", value: 0 }, { id: "coins", name: "余额", value: 10 },
    { id: "one", name: "第一块", value: 0 }, { id: "two", name: "第二块", value: 0 }, { id: "again", name: "再读第一块", value: 0 }]);
  p.sprites[1].x = 170;
  return parseProject(writeProject(p));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) writeFileSync(process.argv[2], writeProject(callouts()));
