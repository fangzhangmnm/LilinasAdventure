// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// node experiments/datetime/work.mjs 两地同一刻.json
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { freshOuts } from "../../src/outputs.ts";
import { parseProject, writeProject } from "../../src/project.ts";
import { at, b, game, gap, get, param, set, stack, word } from "../hand-over/work.mjs";
import { receive, tell } from "../outputs/commands.mjs";

export const NY = "America/New_York", SH = "Asia/Shanghai";
export const winter = 1798812000, summer = 1814446800;
// Ordinary output tiles plugged into an ordinary format string. The template belongs to the project.
export function dateRow(INSTANT, zone) {
  const outs = freshOuts("datetime_parts");
  const row = b("datetime_parts", { INSTANT }, {}, { outs });
  row.inputs.ZONE = typeof zone === "string" ? { shadow: b("la_zone", {}, { ZONE: zone }) } : { block: zone };
  const tile = (part) => b("op_index", {}, {}, { index: outs[part] });
  const text = (seconds = false) => b("op_format", {
    SLOT_年: tile("year"), SLOT_月: tile("month"), SLOT_日: tile("day"),
    SLOT_时: tile("hour"), SLOT_分: tile("minute"), ...(seconds ? { SLOT_秒: tile("second") } : {}),
  }, { TEMPLATE: "{年}年{月}月{日}日 {时:02}时{分:02}分" + (seconds ? "{秒:02}秒" : "") });
  return { row, text, tile };
}
const display = (t) => tell("display", b("actor_me"), { t });
const sample = (t) => [set("instant", t), display(get("instant"))];
const key = (KEY, t) => stack(b("event_key", {}, { KEY }), ...sample(t));

export function twoCities() {
  const ny = dateRow(param("t"), NY), sh = dateRow(param("t"), SH);
  const cells = [
    { id: "instant", name: "时刻（秒）", value: winter },
    { id: "ny", name: "纽约", value: "" }, { id: "sh", name: "上海", value: "" },
    { id: "hour", name: "上海几点", value: 0 },
    { id: "book", name: "记录", value: { items: [] }, shown: false },
  ];
  const p = game([
    at(40, 640, stack(b("event_onstage"), ...sample(b("datetime_now")),
      set("book", b("list_empty")), b("list_add", { CELL: get("book"), VALUE: get("instant") }),
      b("control_wait", { SECS: 1 }),
      b("control_if", { COND: b("op_equals", { A: get("instant"), B: b("list_item", { LIST: get("book"), INDEX: 0 }) }),
        DO: display(b("list_item", { LIST: get("book"), INDEX: 0 })) }))),
    at(40, 40, receive("display", [word("报时"), gap("t", "Unix 秒", "number")],
      ny.row, set("ny", ny.text(true)), sh.row, set("sh", sh.text(true)),
      set("hour", sh.tile("hour")),
      b("looks_speechway", {}, { WAY: "box" }),
      b("looks_say", { TEXT: b("op_format", { SLOT_纽约: get("ny"), SLOT_上海: get("sh") }, { TEMPLATE: "纽约  {纽约}\n上海  {上海}\n1 元旦    2 七月    空格 现在" }) }))),
    at(613, 427, b("data_board", {}, { TITLE: "两地同一刻" }, { cells: cells.map((c) => c.id) })),
    at(613, 755, key("1", winter)), at(613, 970, key("2", summer)), at(40, 1100, key("space", b("datetime_now"))),
  ], cells);
  p.sprites[0].y = 52;
  p.sprites[1].onStage = false;
  return p;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const text = writeProject(twoCities());
  parseProject(text);
  writeFileSync(process.argv[2], text);
}
