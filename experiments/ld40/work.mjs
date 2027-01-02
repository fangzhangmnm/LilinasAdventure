// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// node experiments/ld40/work.mjs tmp/两张名单.json [--dust]
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { onStage, copyParam, at, b, call, define, gap, get, param, set, stack, word } from "../hand-over/work.mjs";
import { height, piece, receive, tell } from "../outputs/commands.mjs";
import { answer } from "../outputs/declarations.mjs";
import { read, replies, reply } from "../outputs/replies.mjs";
import { parseProject, writeProject } from "../../src/project.ts";
import { freshSprite } from "../../src/starter.ts";

const board = (...cells) => b("data_board", {}, { TITLE: "" }, { cells });
const when = (COND, ...body) => b("control_if", { COND, DO: stack(...body) });
const each = (list, index, ...body) => b("control_foreach", { LIST: get(list), DO: stack(...body) }, { INDEX: "它", PACE: "none" }, { index });
const add = (list, id) => b("list_add", { CELL: get(list), VALUE: piece(id) });
const count = (list) => b("list_length", { LIST: get(list) });
const inc = (id) => b("data_changecell", { CELL: get(id), VALUE: 1 });
const pause = () => b("control_waitframes", { FRAMES: 48 });
const say = (TEMPLATE, inputs) => b("looks_say", { TEXT: b("op_format", inputs, { TEMPLATE }) });
const status = (caption) => call("status", { caption });
const report = () => define("status", [word("报数"), gap("caption", "进度", "text")],
  say("{进度}\n弹幕{数} · 队形{队} · 退{退}", {
    SLOT_进度: param("caption"), SLOT_数: count("active"), SLOT_队: count("line"), SLOT_退: get("gone") }), pause());
const down = () => b("motion_changey", { DY: -80 });
const step = (...body) => reply("step", [word("推进一帧")], [gap("exit", "是否退出本表", "boolean")], ...body);
const done = (exit) => answer("step", { exit });
const stay = () => done(b("op_equals", { A: 0, B: 1 }));
const born = (sprite, actor, X, n) => {
  const block = b("control_cloneabsolute", { X, Y: 120 }, { TARGET: sprite.id }, { outs: { actor } });
  if (n !== undefined) block.inputs.GIVE_serial = { shadow: b("la_birthvalue", {}, { TEXT: String(n) }) };
  return block;
};

function advance() {
  const q = tell("step", piece("current"));
  return define("advance", [word("推进整张弹幕表")],
    each("active", "current", q,
      when(read(q, "exit"), b("list_removecurrent", { ITEM: piece("current") })),
      when(read(q, "exit"), inc("gone"))));
}

export function ld40(withDust = false) {
  const p = replies(), [girl, spike, pen] = p.sprites;
  Object.assign(girl, { x: -200, y: -140, size: 80 });
  function prop(id, name, width, height, drawing, options = {}) {
    const s = freshSprite(name, girl.parentId, [id], [], { onStage: false, ...options });
    p.costumes.push({ id, name, pixelated: false, unitsPerPixel: 1, shapes: [],
      image: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${drawing}</svg>` });
    p.sprites.splice(3, 0, s);
    return s;
  }
  const rail = prop("rail", "靶带", 408, 24, `
    <rect x="1" y="1" width="406" height="22" rx="11" fill="#18324e"/>
    <rect x="5" y="5" width="398" height="14" rx="7" fill="#278d94"/>
    <path d="M14 8H394" stroke="#7ce4ca" stroke-width="2"/>
    ${[108, 212, 320].map(x => `<circle cx="${x}" cy="12" r="9" fill="#ffbe50" stroke="#18324e" stroke-width="3"/>`).join("")}`,
    { onStage: true, y: -40 });
  const ink = prop("ink", "墨点", 20, 20, '<circle cx="10" cy="10" r="8" fill="#da477d" stroke="#77235a" stroke-width="3"/>');
  const extra = [];
  if (withDust) {
    const dust = prop("dust", "尘粒", 26, 26, '<path d="M13 0L17 9L26 13L17 17L13 26L9 17L0 13L9 9Z" fill="#e8a31b"/>');
    dust.scripts.blocks = [at(24, 24, step(b("motion_changey", { DY: -36 }), stay()))];
    extra.push(born(dust, "particle", -174), add("active", "particle"));
  }
  const cell = (s, id, name, value = 0) => ({ id, name, value, spriteId: s.id, shown: false });
  p.variables = [cell(girl, "active", "弹幕", { items: [] }), cell(girl, "line", "我的地刺", { items: [] }),
    cell(girl, "gone", "已退出"), cell(spike, "serial", "出生编号"),
    cell(spike, "ready", "上场次数"), cell(pen, "hits", "命中次数")];
  const hit = () => b("sensing_touching", {}, { TARGET: rail.id });
  spike.scripts.blocks = [
    at(24, 24, step(down(), done(hit()))),
    at(24, 260, receive("height", height(), b("motion_sety", { Y: param("h") }))),
    at(24, 430, reply("birth", [word("报出生编号")], [gap("n", "编号", "number"), gap("starts", "上场次数", "number")],
      answer("birth", { n: get("serial"), starts: get("ready") }))),
    at(560, 24, board("serial", "ready")), at(560, 256, stack(onStage({ serial: "出生编号" }), copyParam("serial"), inc("ready"))),
  ];
  pen.scripts.blocks = [at(24, 24, step(down(), when(hit(), inc("hits")),
    b("control_clonerelative", { X: -21, Y: -18 }, { TARGET: ink.id }), stay())),
    at(520, 24, board("hits"))];
  const first = tell("birth", piece("seven")), second = tell("birth", piece("eight"));
  girl.scripts.blocks = [
    at(710, 324, board("active", "line", "gone")),
    at(710, 630, advance()), at(1320, 450, report()),
    at(24, 24, stack(b("event_onstage"),
      set("active", b("list_empty")), set("line", b("list_empty")), set("gone", 0),
      born(spike, "seven", -96, 7), add("active", "seven"), add("line", "seven"),
      born(spike, "eight", 8, 8), add("active", "eight"), add("line", "eight"),
      born(pen, "brush", 116), add("active", "brush"), ...extra,
      b("control_waitframes", { FRAMES: 1 }), first, second, say("出生编号 {甲}、{乙}\n已上场 {次} 次", {
        SLOT_甲: read(first, "n"), SLOT_乙: read(second, "n"), SLOT_次: read(first, "starts") }), pause(),
      call("advance"), status("第一轮 · 未命中"),
      call("advance"), status("第二轮 · 撞靶"),
      tell("height", piece("seven"), { h: "24" }), status("七号升到 24"),
      each("line", "member", tell("height", piece("member"), { h: "24" })),
      call("advance"), status("整队 · 画笔继续"))),
  ];
  return parseProject(writeProject(p));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  writeFileSync(process.argv[2], writeProject(ld40(process.argv.includes("--dust"))));
}
