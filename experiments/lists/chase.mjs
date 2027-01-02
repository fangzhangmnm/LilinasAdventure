// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// node experiments/lists/chase.mjs tmp/追击名单.json
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseProject, writeProject } from "../../src/project.ts";
import { b, get, key, me, same, set, stack, when } from "../actor-ref/work.mjs";
import { add, empty, item, join, letter, size, work as team } from "./work.mjs";

export const contains = (LIST, VALUE) => b("list_contains", { LIST, VALUE });
export const position = (LIST, VALUE) => b("list_position", { LIST, VALUE });
export const find = (LIST, VALUE, index, DO, ELSE) => b("control_ifposition", { LIST, VALUE, DO, ...(ELSE ? { ELSE } : {}) },
  {}, { extraState: { index, ...(ELSE ? { default: true } : {}) } });
export const insert = (id, INDEX, VALUE) => b("list_insert", { CELL: get(id), INDEX, VALUE });
const at = (x, y, block) => Object.assign(block, { x, y });
const show = (value) => stack(set("seen", value), b("looks_say", { TEXT: get("seen") }));
const chase = () => get("chase");
const unlessMember = (id, insert) => when(b("op_not", { A: contains(chase(), get(id)) }), insert);

export const read = (what, WHO) => b("actor_" + what, { WHO });
const pair = (a, b) => join(a, join(" / ", b));
const report = (index, left, right) => {
  const fromList = (what) => read(what, item(chase(), letter(index)));
  return find(chase(), get("seven"), index, show(pair(fromList(left), fromList(right))), show("没找到"));
};

/** 1 七号入队，2 八号插队，3 查七号的位置，4 读坐标，5 移动换装再读，6 查没入队的莉莉娜。
    7 读方向和大小，8 读造型编号和名称，9 试直读缺项，0 清空名单。 */
export function work() {
  const p = team(), [girl, slime] = p.sprites;
  const ids = ["chase", "seven", "eight", "seen"];
  p.variables = ids.map((id, i) => ({ id, name: ["追击", "七号", "八号", "读到"][i],
    value: i === 0 ? { items: [] } : "", shown: i === 0 || id === "seen", spriteId: null }));
  const MESSAGE = "jump";
  p.messages = [{ id: MESSAGE, name: "七号跳起来" }];
  Object.assign(slime, { onStage: false, rotationStyle: "all" });
  slime.scripts.blocks = [
    at(40, 40, b("data_importboard", {}, {}, { extraState: { cells: ["seven"] } })),
    at(40, 190, stack(b("event_onstage"), b("looks_say", {
      TEXT: b("op_choose", { COND: same(me(), get("seven")), A: "七号", B: "八号" }),
    }))),
    at(40, 380, stack(b("event_received", {}, { MESSAGE }), when(same(me(), get("seven")),
      b("motion_goto", { X: 55, Y: 85 }), b("motion_point", { DIRECTION: 75 }), b("looks_setsize", { SIZE: 120 }),
      b("looks_costumeby", { COSTUME: 2 })))),
  ];
  const spawn = (id, X, Y) => {
    const born = b("control_cloneabsolute", { X, Y }, { TARGET: slime.id });
    return [born, set(id, letter(born.extraState.outs.actor))];
  };
  Object.assign(girl, { x: -155, y: -65 });
  girl.scripts.blocks = [
    at(2960, 40, b("data_importboard", {}, {}, { extraState: { cells: ids } })),
    at(2960, 340, stack(b("event_onstage"), set("chase", empty()), ...spawn("seven", 30, 60), ...spawn("eight", 80, -40),
      show("1 入队 · 2 插队 · 3–5 查七号 · 6 查我"))),
    at(1250, 40, key("1", unlessMember("seven", add("chase", get("seven"))), show(size(chase())))),
    at(1250, 320, key("2", unlessMember("eight", insert("chase", 0, get("eight"))), show(size(chase())))),
    at(1250, 610, key("3", show(position(chase(), get("seven"))))),
    at(1250, 790, key("4", report("before", "x", "y"))),
    at(1250, 1250, key("5", b("event_broadcastwait", { MESSAGE: b("la_message", {}, { MESSAGE }) }), report("after", "x", "y"))),
    at(40, 970, key("6", find(chase(), me(), "mine", show(letter("mine")), show("没找到")))),
    at(40, 40, key("7", report("look", "direction", "size"))),
    at(40, 500, key("8", report("costume", "costumenumber", "costumename"))),
    at(2960, 1030, key("9", set("seen", 42), set("seen", b("op_add", { A: position(chase(), me()), B: 1 })),
      b("looks_say", { TEXT: get("seen") }))),
    at(40, 1440, key("0", set("chase", empty()), show(size(chase())))),
  ];
  return p;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const text = writeProject(work());
  parseProject(text, null);
  writeFileSync(process.argv[2], text);
}
