// 列表第 2 刀的作品：两张名单，队伍和追击。报到、登记、换位、删项、遍历都由作品里的积木做。
//   node experiments/lists/work.mjs 文件.json   写出作品，用编辑器的「打开」打开
// 单元测试（test/lists.test.mjs）和界面测试（smoke 的 lists 段）用的是同一份。created 2026-12-31 by Claude Code
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { writeProject } from "../../src/project.ts";
import { STARTER_ART } from "../../src/starter-art.ts";
import { freshSound, freshSprite, newProject } from "../../src/starter.ts";
import { b, get, key, me, same, set, stack, when, xOf } from "../actor-ref/work.mjs";

export const empty = () => b("list_empty"), size = (LIST) => b("list_length", { LIST }), item = (LIST, INDEX) => b("list_item", { LIST, INDEX }), last = (id) => b("op_subtract", { A: size(get(id)), B: 1 });
export const add = (id, VALUE) => b("list_add", { VALUE, CELL: get(id) }), put = (id, INDEX, VALUE) => b("list_replace", { CELL: get(id), INDEX, VALUE }), drop = (id, INDEX) => b("list_delete", { CELL: get(id), INDEX });
export const letter = (index) => b("op_index", {}, {}, { extraState: { index } }), each = (LIST, index, ...DO) => b("control_foreach", { LIST, DO: stack(...DO) }, { INDEX: "它", PACE: "none" }, { extraState: { index } });
// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
export const lookup = (LIST, INDEX, index, DO, ELSE) => b("control_ifitem", { LIST, INDEX, DO, ...(ELSE ? { ELSE } : {}) }, {}, { extraState: { index, ...(ELSE ? { default: true } : {}) } });
export const param = (id) => b("argument_reporter_string_number", {}, {}, { extraState: { param: id } }), join = (A, B) => b("op_join", { A, B });
export const define = (id, name, ...bs) => stack(b("procedures_definition", {}, {}, { extraState: { id, parts: [{ text: id }, { param: name, name, kind: "value" }] } }), ...bs), call = (procedure, name, v) => b("procedures_call", { [`ARG_${name}`]: v }, {}, { extraState: { procedure } });
/** 交换队伍的首项和末项：首项先暂存，再替换两次。 */
export const swap = (id) => b("procedures_do", { ARG_kept: item(get(id), 0), DO: stack(put(id, 0, item(get(id), last(id))), put(id, last(id), param("kept"))) }, {}, { extraState: { parts: [{ param: "kept", name: "暂存", kind: "value" }] } });
const at = (x, y, block) => Object.assign(block, { x, y });

/** 1 查看队伍，2 查看追击，3 队伍的首项加到追击末尾，4 队伍首末换位，5 追击的首项走到 40，6 删掉队伍的末项，7 追击的首项再登记一次，8 删掉追击的首项，9 追击的首项让我下场，0 把备用设为队伍、再删掉队伍的首项。 */
export function work() {
  const p = newProject(), [lilina] = p.sprites, scene = p.sprites.find((s) => s.kind === "scene"), art = STARTER_ART.find((a) => a.name === "史莱姆"), sound = freshSound();
  const costumes = art.costumes.map((c) => ({ ...c, shapes: [] })), slime = freshSprite(art.name, scene.id, costumes.map((c) => c.id), [sound.id], { y: -110 });
  p.costumes.push(...costumes); p.sounds.push(sound);
  p.sprites = [lilina, slime, ...p.sprites.filter((s) => s.kind !== "sprite")];
  p.messages = [{ id: "walk", name: "走到 40" }, { id: "leave", name: "让我下场" }];
  const shared = [["team", "队伍"], ["chase", "追击"], ["spare", "备用"], ["seen", "读到"]];
  p.variables = [...shared.map(([id, name]) => ({ id, name, value: id === "seen" ? "" : { items: [] }, shown: true, spriteId: null })), { id: "born", name: "队员号", value: 0, shown: false, spriteId: slime.id }];
  const imports = (id, ...cells) => at(40, 40, b("data_importboard", {}, {}, { id, extraState: { cells } })), told = (MESSAGE) => stack(b("event_received", {}, { MESSAGE })), say = (MESSAGE) => b("event_broadcast", { MESSAGE: b("la_message", {}, { MESSAGE }) });
  const born = (x, y, number) => b("control_cloneabsolute", { X: x, Y: y, GIVE_born: number }, { TARGET: slime.id });
  // Q 查追击的首项，R 随机选队员读两次，X 逐项移除追击的第一笔登记。
  const show = (value) => stack(set("seen", value), b("looks_say", { TEXT: get("seen") }));
  const random = b("op_randomint", { A: 0, B: last("team") });
  Object.assign(lilina, { x: -150, y: -20 });
  lilina.scripts.blocks = [
    at(590, 40, imports("i1", ...shared.map(([id]) => id))),
    at(590, 335, key("q", lookup(get("chase"), 0, "first", show(xOf(letter("first"))), show("没找到")))),
    at(590, 750, key("r", lookup(get("team"), random, "picked", show(join(xOf(letter("picked")), join(" / ", xOf(letter("picked")))))))),
    at(40, 480, key("x", each(get("chase"), "entry", b("list_removecurrent", { ITEM: letter("entry") }), b("control_break")))),
    at(590, 1040, define("查看名单", "名单", set("seen", b("la_text", {}, { TEXT: "" })), each(param("名单"), "it", set("seen", join(get("seen"), join(xOf(letter("it")), b("la_text", {}, { TEXT: " " }))))), b("looks_say", { TEXT: get("seen") }))),
    at(40, 40, stack(b("event_onstage"), set("team", empty()), set("chase", empty()), born(30, 60, 7), born(80, -20, 8))),
    at(40, 760, key("1", call("查看名单", "名单", get("team")))), at(40, 900, key("2", call("查看名单", "名单", get("chase")))),
    at(1140, 40, key("3", add("chase", item(get("team"), 0)))), at(1140, 190, key("4", swap("team"))), at(40, 1050, key("5", say("walk"))), at(40, 1200, key("6", drop("team", last("team")))),
    at(1140, 460, key("7", add("chase", item(get("chase"), 0)))), at(1140, 600, key("8", drop("chase", 0))), at(1140, 1040, key("9", say("leave"))), at(1140, 1180, key("0", set("spare", get("team")), drop("team", 0))),
  ];
  slime.scripts.blocks = [
    imports("i2", "team", "chase"), at(40, 180, b("data_board", {}, { TITLE: "" }, { extraState: { cells: ["born"] } })),
    at(40, 300, stack(b("event_onstage", {}, { BIRTH_born: "队员号" }, { extraState: { birth: ["born"] } }), set("born", letter("born")), when(b("op_gt", { A: get("born"), B: 0 }), add("team", me())))),
    at(40, 500, stack(told("walk"), when(same(item(get("chase"), 0), me()), b("motion_setx", { X: 40 })))),
    at(40, 680, stack(told("leave"), when(same(item(get("chase"), 0), me()), b("scene_leave", {}, { TARGET: "_self_" })))),
  ];
  return p;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) { writeFileSync(process.argv[2], writeProject(work())); console.log(process.argv[2]); }
