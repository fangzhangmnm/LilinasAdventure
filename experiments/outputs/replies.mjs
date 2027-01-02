// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// node experiments/outputs/replies.mjs tmp/点名取回答.json
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { at, b, call, gap, get, param, set, stack, word } from "../hand-over/work.mjs";
import { commands, piece, receive, spawn, tell } from "./commands.mjs";
import { answer, implementation } from "./declarations.mjs";
import { callOutputId, callSiteOf } from "../../src/procedures.ts";
import { parseProject, writeProject } from "../../src/project.ts";
import { freshSprite } from "../../src/starter.ts";

export const reply = (id, parts, outputs, ...body) => {
  const hat = receive(id, parts, ...body);
  hat.extraState.outputs = outputs;
  return hat;
};
export const read = (q, field) => piece(callOutputId(callSiteOf(q), field));
const say = (TEXT) => b("looks_say", { TEXT });
const report = (TEMPLATE, inputs) => say(b("op_format", inputs, { TEMPLATE }));
const board = (...cells) => b("data_board", {}, { TITLE: "" }, { cells });
const step = (dy) => reply("step", [word("推进一帧")], [gap("exit", "是否退出本表", "boolean")],
  b("motion_changey", { DY: dy }), answer("step", { exit: b("op_gt", { A: b("motion_y"), B: 60 }) }));
const row = () => [gap("left", "剩余血量", "number"), gap("down", "倒下了吗", "boolean")];
const brush = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <g stroke="#2e2044" stroke-width="3" stroke-linejoin="round">
    <path fill="#f2b436" d="M22 34 49 6Q55 0 60 6T57 17L31 42Z"/>
    <path fill="#fff2af" stroke="none" d="m28 31 23-24 4 1-25 26Z"/>
    <path fill="#abb5ed" d="m16 36 10-10 13 13-10 10Z"/>
    <path fill="#8853ca" d="M29 47Q26 62 3 59C11 55 5 35 19 36Z"/>
    <path fill="#ff6581" d="M4 59Q9 54 9 49L23 56Q16 61 4 59Z"/>
  </g>
</svg>`;

export function replies() {
  const p = commands(), [girl, spike] = p.sprites;
  const pen = freshSprite("画笔", spike.parentId, ["brush"], [], { onStage: false });
  p.costumes.push({ id: "brush", name: pen.name, pixelated: false, unitsPerPixel: 1, shapes: [], image: brush });
  p.sprites.splice(2, 0, pen);
  Object.assign(girl, { y: -100, size: 100 });
  p.variables = [
    { id: "hp", name: "血量", spriteId: spike.id, value: 10, shown: true },
    ...[["target", "这根地刺"], ["a", "地刺退出"], ["b", "画笔退出"]].map(([id, name]) =>
      ({ id, name, spriteId: girl.id, value: 0, shown: true })),
  ];
  const make = (s, id, x) => {
    const q = spawn(s.id, id, x);
    q.inputs.Y.shadow.fields.NUM = 36;
    return q;
  };
  const a = tell("step", piece("spike")), z = tell("step", piece("pen")), hit = tell("hit", get("target"), { damage: "5" });
  girl.scripts.blocks = [
    at(24, 24, stack(b("event_onstage"), make(spike, "spike", -116), set("target", piece("spike")), make(pen, "pen", 116),
      a, set("a", read(a, "exit")), z, set("b", read(z, "exit")), say("点我，让地刺受击 5 点。"))),
    at(24, 735, stack(b("event_click"), hit,
      report("剩余血量 {血}\n倒下了吗？{倒}", { SLOT_血: read(hit, "left"), SLOT_倒: read(hit, "down") }))),
    at(492, 340, board("target", "a", "b")),
  ];
  const take = call("take", { amount: param("damage") }), local = call("take", { amount: "5" });
  spike.scripts.blocks = [
    at(24, 24, step(-20)),
    at(24, 205, reply("hit", [word("受击"), gap("damage", "伤害", "number")], row(), take,
      answer("hit", { left: read(take, "left"), down: read(take, "down") }))),
    at(24, 464, implementation("take", [word("扣血"), gap("amount", "点数", "number")], row(),
      set("hp", b("op_subtract", { A: get("hp"), B: param("amount") })),
      answer("take", { left: get("hp"), down: b("op_le", { A: get("hp"), B: 0 }) }))),
    at(24, 660, stack(b("event_click"), local,
      report("自己扣血后还剩 {血}\n倒下了吗？{倒}", { SLOT_血: read(local, "left"), SLOT_倒: read(local, "down") }))),
    at(510, 24, board("hp")),
  ];
  pen.scripts.blocks = [at(24, 24, step(48))];
  return parseProject(writeProject(p));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) writeFileSync(process.argv[2], writeProject(replies()));
