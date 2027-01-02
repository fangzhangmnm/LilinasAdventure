// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// node experiments/datetime/meeting.mjs 纽约约上海.json
// Build only the blocks. All calendar arithmetic, lookup and selection run in Lilina.
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseProject, writeProject } from "../../src/project.ts";
import { at, b, call, define, game, get, set, stack, word } from "../hand-over/work.mjs";
import { NY, SH, dateRow } from "./work.mjs";

const op = (type, A, B) => b("op_" + type, { A, B });
const eq = (a, b) => op("equals", a, b), plus = (a, b) => op("add", a, b);
const minus = (a, b) => op("subtract", a, b), times = (a, b) => op("multiply", a, b);
const all = (...tests) => tests.reduceRight((B, A) => b("op_and", { A, B }));
const when = (COND, ...body) => b("control_if", { COND, DO: stack(...body) });
const stop = () => b("control_stop", {}, { WHAT: "this" });
const unless = (ok, message) => when(b("op_not", { A: ok }), set("result", message), stop());
const value = (index) => b("op_index", {}, {}, { index });
const fmt = (TEMPLATE, slots) => b("op_format", Object.fromEntries(Object.entries(slots).map(([k, v]) => ["SLOT_" + k, v])), { TEMPLATE });
const part = (INSTANT, ZONE, PART) => b("datetime_part", { INSTANT, ZONE }, { PART });
const show = (INSTANT, ZONE) => b("datetime_format", { INSTANT, ZONE });
const size = (id) => b("list_length", { LIST: get(id) });
const item = (id, INDEX) => b("list_item", { LIST: get(id), INDEX });
const split = (TEXT) => b("text_split", { TEXT, BY: " " });
const ask = (TEXT, answer) => b("looks_ask", { TEXT }, {}, { outs: { answer } });
const pick = (TEXT, choice, rows) => {
  const inputs = { TEXT }, cases = [];
  rows.forEach(([label, ...body], i) => {
    cases.push(String(i));
    inputs["CASE_" + i] = label;
    if (body.length) inputs["DO_" + i] = stack(...body);
  });
  return b("looks_choose", inputs, {}, { cases, outs: { choice } });
};
const board = (TITLE, vars) => b("data_board", {}, { TITLE }, { cells: Object.keys(vars) });
const appointment = { local: "当地时间", zone: "出发时区", city: "地名", options: "候选时刻", chosen: "选中的秒数", result: "核对" };
const calendar = { fields: "输入的五项", year: "年", month: "月", day: "日", hour: "时", minute: "分",
  before: "三月起算的年份", days: "累计天数", utc: "同字面的 UTC 秒", probe: "试哪一刻", candidate: "当地整分" };
const keys = ["year", "month", "day", "hour", "minute"];
const read = (text) => set("local", text);
const start = () => pick("纽约约上海  ·  2027\n想试哪一天？", "start", [
  ["元旦　　1 月 1 日　09:00", read("2027-01-01 09:00")],
  ["盛夏　　7 月 1 日　09:00", read("2027-07-01 09:00")],
  ["拨快　　3 月 14 日　02:30", read("2027-03-14 02:30")],
  ["拨回　　11 月 7 日　01:30", read("2027-11-07 01:30")],
  ["自己填日期、时间和地区", ask("填当地年月日时分，用 24 小时制。\n例如 2027-11-07 01:30", "typed"), read(value("typed")),
    pick("这是哪里的当地时间？", "place", [
      ["纽约"], ["输入时区名", ask("填时区名，例如 America/New_York", "name"), set("zone", value("name")), set("city", get("zone"))],
    ])],
]);

// Use March as the first month so the leap day comes last. Jan/Feb belong to the preceding year.
// 719468 days from 0000-03-01 to 1970-01-01. Re-read the result in UTC to reject e.g. February 30.
const floorDiv = (a, b) => op("quotient", a, b);
const choose = (COND, A, B) => b("op_choose", { COND, A, B });
const early = () => op("lt", get("month"), 3);
const utc = () => define("calendar", [word("按公历数到这一天")],
  set("before", minus(get("year"), choose(early(), 1, 0))),
  set("days", plus(times(365, get("before")), floorDiv(get("before"), 4))),
  set("days", plus(minus(get("days"), floorDiv(get("before"), 100)), floorDiv(get("before"), 400))),
  set("days", plus(get("days"), floorDiv(plus(times(153, plus(get("month"), choose(early(), 9, -3))), 2), 5))),
  set("days", minus(plus(get("days"), get("day")), 719469)),
  set("utc", plus(times(86400, get("days")), times(60, plus(times(60, get("hour")), get("minute"))))));

// Walk UTC minutes in chronological order. Recover local :00 before testing a match,
// even if a historical zone offset included seconds.
// Compare the minute first to short-circuit almost all probes.
const match = (name, zone, fields) => all(...fields.map((k) => eq(part(get(name), zone(), k), get(k))));
const scan = () => define("scan", [word("找出所有对应的时刻")],
  set("probe", minus(get("utc"), 86400)),
  b("control_repeat", { TIMES: 2881, DO: stack(
    when(match("probe", () => get("zone"), ["minute", "hour", "day", "month", "year"]),
      set("candidate", minus(get("probe"), part(get("probe"), get("zone"), "second"))),
      when(all(match("candidate", () => get("zone"), keys), eq(part(get("candidate"), get("zone"), "second"), 0)),
        b("list_add", { CELL: get("options"), VALUE: get("candidate") }))),
    set("probe", plus(get("probe"), 60))) }, { PACE: "none" }));

const hit = (i, DO, ELSE) => b("control_ifitem", { LIST: get("options"), INDEX: i, DO, ELSE }, {}, { index: "option" + i, default: true });
function resolve() {
  const first = dateRow(value("option0"), SH), second = dateRow(value("option1"), SH);
  const there = dateRow(get("chosen"), SH), here = dateRow(get("chosen"), get("zone"));
  const chooseTime = pick(fmt("{城市}的钟两次走到 {输入}。\n你约的是哪一次？", { 城市: get("city"), 输入: get("local") }), "which", [
    [fmt("第一次　上海 {时间}", { 时间: first.text() }), set("chosen", value("option0"))],
    [fmt("第二次　上海 {时间}", { 时间: second.text() }), set("chosen", value("option1"))],
  ]);
  return define("resolve", [word("看看上海几点")],
    hit(0, hit(1, stack(first.row, second.row, chooseTime), set("chosen", value("option0"))),
      stack(set("result", fmt("{地区}没有 {当地}。\n时钟跳过了这一分钟，请换个时间。", { 当地: get("local"), 地区: get("city") })), stop())),
    there.row, here.row,
    set("result", fmt("上海  {上海}\n{地区}  {当地}\n时间戳  {时刻} 秒", {
      上海: there.text(), 地区: get("city"), 当地: here.text(), 时刻: get("chosen"),
    })));
}

const spaces = (A, B) => b("op_replace", { A, B, C: " " });
const check = () => define("check", [word("检查输入，再约时间")],
  set("fields", split(spaces(spaces(b("op_recase", { A: get("local") }, { HOW: "strip" }), "-"), ":"))),
  unless(eq(size("fields"), 5), "请填年、月、日、时、分，例如 2027-11-07 01:30。"),
  ...keys.map((k, i) => set(k, plus(item("fields", i), 0))),
  unless(all(op("ge", get("year"), 1), op("le", get("year"), 9999)), "请用 1 到 9999 年。"),
  call("calendar"),
  unless(match("utc", () => "UTC", keys), fmt("公历里没有这个日期或时间。\n{输入}", { 输入: get("local") })),
  unless(op("ne", show(get("utc"), get("zone")), ""), fmt("认不出时区名「{地区}」。\n请核对拼写和设备的时区支持。", { 地区: get("zone") })),
  call("scan"), call("resolve"));

export function meeting() {
  const p = game([
    at(3060, 640, stack(b("event_onstage"), b("looks_speechway", {}, { WAY: "box" }),
      b("control_forever", { DO: stack(set("zone", NY), set("city", "纽约"), set("chosen", ""), set("options", b("list_empty")), set("result", ""),
        call("start"), call("check"), pick(get("result"), "again", [["再约一次"]])) }, { PACE: "frame" }))),
    at(3500, 640, board("纽约约上海", appointment)),
    at(3900, 40, define("start", [word("先选一天")], start())),
    at(40, 40, check()), at(3900, 1250, board("计算过程", calendar)),
    at(4780, 1580, utc()), at(40, 1320, scan()), at(4780, 40, resolve()),
  ], Object.entries({ ...appointment, ...calendar }).map(([id, name]) => ({ id, name, shown: false, value: "" })));
  p.sprites[0].visible = false;
  p.sprites[1].onStage = false;
  return p;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const text = writeProject(meeting());
  parseProject(text);
  writeFileSync(process.argv[2], text);
}
