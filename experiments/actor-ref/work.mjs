// 角色引用第 1 刀的作品：点一只史莱姆选中它，莉莉娜过一会儿还能读到它的 x。登记、选人、读数都由作品里的积木做。
//   node experiments/actor-ref/work.mjs 文件.json   写出作品，用编辑器的「打开」打开
// 单元测试（test/actors.test.mjs）和界面测试（smoke 的 actors 段）用的是同一份。created 2026-12-31 by Claude Code
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { freshOuts } from "../../src/outputs.ts";
import { isSpawn, writeProject } from "../../src/project.ts";
import { STARTER_ART } from "../../src/starter-art.ts";
import { freshSound, freshSprite, newProject } from "../../src/starter.ts";

const socket = (v) => ({ block: typeof v === "number" ? b("la_number", {}, { NUM: v }) : typeof v === "string" ? b("la_text", {}, { TEXT: v }) : v });
let made = 0;
export function b(type, inputs = {}, fields = {}, more = {}) {
  const block = { type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, socket(v)])), ...more };
  if (isSpawn(type)) block.extraState = { outs: freshOuts(type), ...block.extraState };
  return block;
}
export const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const at = (x, y, block) => Object.assign(block, { x, y });
export const me = () => b("actor_me"), xOf = (WHO) => b("actor_x", { WHO }), get = (id) => b("data_get", {}, { VAR: { id } }), set = (id, VALUE) => b("data_setcell", { CELL: get(id), VALUE });
export const same = (A, B) => b("op_equals", { A, B }), when = (COND, ...DO) => b("control_if", { COND, DO: stack(...DO) }), key = (KEY, ...bs) => stack(b("event_key", {}, { KEY }), ...bs);
/** 查看（谁）：说〔谁〕的 x 坐标。 */
export const LOOK = "look", WHO = "who", look = (v) => b("procedures_call", { [`ARG_${WHO}`]: v }, {}, { extraState: { procedure: LOOK } });
const define = (...bs) => stack(b("procedures_definition", {}, {}, { extraState: { id: LOOK, parts: [{ text: "查看" }, { param: WHO, name: "谁", kind: "value" }] } }), ...bs);
export const param = () => b("argument_reporter_string_number", {}, {}, { extraState: { param: WHO } });

/** 1 查看（选中），2 让选中的那一只走到 40，3 让它让我下场，4 再生一只，5 场景重新上场，6 选莉莉娜自己。 */
export function work() {
  const p = newProject(), [lilina] = p.sprites, scene = p.sprites.find((s) => s.kind === "scene"), art = STARTER_ART.find((a) => a.name === "史莱姆"), sound = freshSound();
  const costumes = art.costumes.map((c) => ({ ...c, shapes: [] })), slime = freshSprite(art.name, scene.id, costumes.map((c) => c.id), [sound.id], { y: -110 });
  p.costumes.push(...costumes); p.sounds.push(sound);
  p.sprites = [lilina, slime, ...p.sprites.filter((s) => s.kind !== "sprite")];
  p.messages = [{ id: "walk", name: "走到 40" }, { id: "leave", name: "让我下场" }];
  p.variables = [{ id: "picked", name: "选中", value: 0, shown: true, spriteId: null }];
  const imports = (id) => at(40, 40, b("data_importboard", {}, {}, { id, extraState: { cells: ["picked"] } })), told = (MESSAGE) => stack(b("event_received", {}, { MESSAGE }));
  const born = (x, y) => b("control_cloneabsolute", { X: x, Y: y }, { TARGET: slime.id }), say = (MESSAGE) => b("event_broadcast", { MESSAGE: b("la_message", {}, { MESSAGE }) });
  Object.assign(lilina, { x: -150, y: -20 });
  lilina.scripts.blocks = [
    imports("i1"),
    at(40, 180, define(b("looks_say", { TEXT: xOf(param()) }))),
    at(40, 300, stack(b("event_onstage"), born(30, 60), born(80, -20))),
    at(40, 480, key("1", look(get("picked")))), at(40, 580, key("2", say("walk"))), at(40, 680, key("3", say("leave"))),
    at(420, 480, key("4", born(80, -20))), at(420, 580, key("5", b("scene_enter", {}, { TARGET: "_scene_" }))), at(420, 680, key("6", set("picked", me()))),
  ];
  slime.scripts.blocks = [
    imports("i2"),
    at(40, 180, stack(b("event_click"), set("picked", me()))),
    at(40, 320, stack(told("walk"), when(same(get("picked"), me()), b("motion_setx", { X: 40 })))),
    at(40, 480, stack(told("leave"), when(same(get("picked"), me()), b("scene_leave", {}, { TARGET: "_self_" })))),
  ];
  return p;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) { writeFileSync(process.argv[2], writeProject(work())); console.log(process.argv[2]); }
