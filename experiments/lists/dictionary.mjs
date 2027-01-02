// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// node experiments/lists/dictionary.mjs tmp/积分与追击.json tmp/打地鼠积分.json
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseProject, writeProject } from "../../src/project.ts";
import { newProject } from "../../src/starter.ts";
import { b, get, key, me, set, stack, xOf } from "../actor-ref/work.mjs";
import { add, empty, item, join, letter, swap, work as team } from "./work.mjs";

export const dict = () => b("dict_empty"), count = (DICT) => b("dict_length", { DICT });
export const put = (id, KEY, VALUE) => b("dict_set", { CELL: get(id), KEY, VALUE });
export const del = (id, KEY) => b("dict_delete", { CELL: get(id), KEY });
export const read = (DICT, KEY) => b("dict_item", { DICT, KEY });
const branch = (type, inputs, fields, index, DO, ELSE) => b(type, { ...inputs, DO, ...(ELSE ? { ELSE } : {}) }, fields, { extraState: { index, ...(ELSE ? { default: true } : {}) } });
export const find = (DICT, KEY, index, DO, ELSE) => branch("control_ifkey", { DICT, KEY }, {}, index, DO, ELSE);
export const role = (WHO, TARGET, index, DO, ELSE) => branch("control_ifrole", { WHO }, { TARGET }, index, DO, ELSE);
const at = (x, y, block) => Object.assign(block, { x, y });
const show = (value) => stack(set("seen", value), b("looks_say", { TEXT: get("seen") }));
const pair = (a, b) => join(a, join(" / ", b));
const variable = (id, name, value, shown = false) => ({ id, name, value, shown, spriteId: null });
const board = (p) => at(40, 40, b("data_importboard", {}, {}, { id: "imports", extraState: { cells: p.variables.filter((v) => !v.spriteId).map((v) => v.id) } }));

/** 1 查小绿，2 记 0 后查，3 更新为 12 后直读，4 删后查，5 直读，6 查两种 7。 */
export function scores(p = newProject()) {
  const girl = p.sprites[0];
  girl.x = -115;
  p.variables = [variable("scores", "积分表", { pairs: [] }, true), variable("seen", "读到", "", true)];
  const ask = (name) => find(get("scores"), "小绿", name, show(letter(name)), show("没找到"));
  girl.scripts.blocks = [
    board(p), at(40, 440, stack(b("event_onstage"), set("scores", dict()), set("seen", "按 1 查小绿"))),
    at(490, 40, key("1", ask("first"))),
    at(490, 440, key("2", put("scores", "小绿", 0), ask("zero"))),
    at(40, 700, key("3", put("scores", "小绿", 12), show(read(get("scores"), "小绿")))),
    at(1020, 40, key("4", del("scores", "小绿"), ask("gone"))),
    at(1020, 490, key("5", show(read(get("scores"), "小绿")))),
    at(1020, 750, key("6", put("scores", "7", "文字"), put("scores", 7, "数字"),
      show(pair(read(get("scores"), "7"), read(get("scores"), 7))))),
  ];
  return p;
}

/** 7 换位后用七号的号码追加伤害，8 改副本，9 换掉选择后仍读原角色，0 用作者试未命中。 */
export function work() {
  const p = team(), [girl, slime] = p.sprites;
  slime.scripts.blocks = slime.scripts.blocks.filter((q) => q.type === "data_board");
  slime.scripts.blocks.push(at(40, 300, stack(b("event_onstage", {}, { BIRTH_born: "队员号" }, { extraState: { birth: ["born"] } }), set("born", letter("born")))));
  const bornCell = p.variables.find((v) => v.id === "born");
  scores(p);
  p.variables.push(bornCell, variable("eight", "八号", ""), variable("team", "队伍", { items: [] }), variable("damage", "伤害表", { pairs: [] }),
    variable("copy", "副本", { pairs: [] }), variable("chosen", "选中", ""), variable("kept", "带出", ""));
  const scripts = girl.scripts.blocks;
  // Put the two nested conditions in the middle of the workspace when opened.
  const positions = { 1: [560, 40], 2: [560, 480], 3: [40, 1410], 4: [560, 990], 5: [560, 1480], 6: [1060, 40] };
  for (const q of scripts) if (q.type === "event_key") at(...positions[q.fields.KEY], q);
  scripts[0] = board(p);
  const born = (x, n) => b("control_cloneabsolute", { X: x, Y: n === 7 ? 60 : -40, GIVE_born: n }, { TARGET: slime.id });
  const seven = born(30, 7), eight = born(80, 8);
  const actor = (spawn) => letter(spawn.extraState.outs.actor);
  scripts[1] = at(40, 560, stack(b("event_onstage"), set("scores", dict()), set("team", empty()), set("damage", dict()), set("copy", dict()),
    seven, add("team", actor(seven)), eight, add("team", actor(eight)), set("eight", actor(eight)),
    set("chosen", item(get("team"), 0)), set("kept", get("chosen")), set("seen", "1 查积分 · 7 算伤害 · 9 认七号")));
  const damage = (who) => read(get("damage"), who);
  const first = () => item(get("team"), 0), kept = () => get("kept");
  scripts.push(
    at(1920, 40, key("7", set("team", empty()), add("team", kept()), add("team", get("eight")),
      put("damage", kept(), 30), put("damage", item(get("team"), 1), 5), swap("team"), put("damage", kept(), b("op_add", { A: damage(kept()), B: 2 })),
      show(pair(damage(kept()), damage(first()))))),
    at(1920, 800, key("8", set("copy", get("damage")), put("copy", kept(), 77),
      show(pair(damage(kept()), read(get("copy"), kept()))))),
    at(1060, 460, key("9", put("damage", "出手人", kept()), find(get("damage"), "出手人", "saved",
      stack(set("chosen", letter("saved")), role(get("chosen"), slime.id, "matched",
        stack(set("chosen", get("eight")), b("control_waitframes", { FRAMES: 1 }), set("kept", letter("matched")),
          show(pair(xOf(letter("matched")), xOf(me())))), show("认错了")))))),
    at(1060, 1260, key("0", role(me(), slime.id, "other", show("命中"), show("没认成史莱姆")))),
  );
  return p;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  for (const [i, make] of [work, scores].entries()) {
    const file = process.argv[2 + i];
    if (!file) continue;
    const text = writeProject(make());
    parseProject(text, null);
    writeFileSync(file, text);
  }
}
