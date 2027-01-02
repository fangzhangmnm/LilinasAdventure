// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
import assert from "node:assert/strict";
import { test } from "node:test";
import { b, game, get, set, stack } from "../experiments/hand-over/work.mjs";
import { NY, SH, dateRow, summer, twoCities, winter } from "../experiments/datetime/work.mjs";
import { DATE_PARTS } from "../src/datetime.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { otherNames } from "../src/strings.ts";
import { Vm } from "../src/vm.ts";

function setup() {
  const p = parseProject(writeProject(twoCities())), vm = new Vm(p, new Map()), warnings = [];
  vm.onDiagnostic = (d) => warnings.push(d);
  const value = (id) => vm.valueOf(vm.variables.get(id));
  const report = (block) => vm.report(p.sprites[0].id, block);
  return { p, vm, value, report, warnings };
}

test("Gregorian readings use the named zone and midnight is hour zero", () => {
  const { report, warnings } = setup();
  for (const [INSTANT, ZONE, text, numbers] of [
    [winter, NY, "2027-01-01 09:00:00", [2027, 1, 1, 9, 0, 0]],
    [winter, SH, "2027-01-01 22:00:00", [2027, 1, 1, 22, 0, 0]],
    [summer, NY, "2027-07-01 09:00:00", [2027, 7, 1, 9, 0, 0]],
    [summer, SH, "2027-07-01 21:00:00", [2027, 7, 1, 21, 0, 0]],
    [0, NY, "1969-12-31 19:00:00", [1969, 12, 31, 19, 0, 0]],
    [-0.001, "UTC", "1969-12-31 23:59:59", [1969, 12, 31, 23, 59, 59]],
    [0, "Asia/Kolkata", "1970-01-01 05:30:00", [1970, 1, 1, 5, 30, 0]],
    [Date.UTC(2024, 1, 28, 16, 7, 8) / 1000, SH, "2024-02-29 00:07:08", [2024, 2, 29, 0, 7, 8]],
    [-62167219200, "UTC", "0000-01-01 00:00:00", [0, 1, 1, 0, 0, 0]],
  ]) {
    assert.equal(report(b("datetime_format", { INSTANT, ZONE })), text);
    assert.deepEqual(DATE_PARTS.map((PART) => report(b("datetime_part", { INSTANT, ZONE }, { PART }))), numbers);
  }
  assert.deepEqual(warnings, []);
});

test("bad seconds, a bad expression and an unknown or missing zone point to the input", () => {
  const { report, warnings } = setup();
  for (const INSTANT of [8640000000001, -8640000000001, "Infinity", "oops", b("op_divide", { A: 0, B: 0 })]) {
    const block = b("datetime_format", { INSTANT, ZONE: NY });
    assert.equal(report(block), "");
    assert.equal(warnings.at(-1).why, "instant");
    assert.equal(warnings.at(-1).where, (block.inputs.INSTANT.shadow ?? block.inputs.INSTANT.block).id);
  }
  const block = b("datetime_part", { INSTANT: 0, ZONE: b("op_join", { A: "Asia/", B: "Shanghi" }) }, { PART: "year" });
  assert.ok(Number.isNaN(report(block)));
  assert.equal(warnings.at(-1).where, block.inputs.ZONE.block.id);
  assert.match(warnings.at(-1).text, /Asia\/Shanghi/);
  delete block.inputs.ZONE;
  assert.ok(Number.isNaN(report(block)));
  assert.equal(warnings.at(-1).where, block.id);
  assert.equal(warnings.at(-1).why, "zone");
});

test("the flag samples once, a list and a named command keep fractional seconds across a wait and save", () => {
  const { p, vm, value, report, warnings } = setup();
  let reads = 0, now = winter + .125;
  vm.unixSeconds = () => { reads++; return now; };
  vm.clock = () => 7;
  vm.greenFlag(); vm.tick();
  assert.equal(value("instant"), now);
  assert.deepEqual(value("book").items, [now]);
  const old = [value("ny"), value("sh")];
  now += 1;
  vm.setValueIn(vm.sprites[0], vm.variables.get("ny"), ""); // make the second call observable
  for (let i = 0; i <= p.framesPerSecond; i++) vm.tick();
  assert.deepEqual([value("ny"), value("sh")], old);
  assert.equal(reads, 1);
  const saved = parseProject(writeProject({ ...p, ...vm.state() }));
  const again = new Vm(saved, new Map());
  assert.equal(again.report(p.sprites[0].id, get("instant")), winter + .125);
  assert.deepEqual(again.report(p.sprites[0].id, get("book")).items, [winter + .125]);
  assert.equal(report(b("datetime_now")), now);
  vm.keyDown("2"); vm.tick();
  assert.deepEqual([value("instant"), value("ny"), value("hour")], [summer, "2027年7月1日 09时00分00秒", 21]);
  vm.keyDown("space"); vm.tick();
  assert.equal(value("ny"), "2027年1月1日 09时00分01秒");
  assert.equal(reads, 3);
  assert.deepEqual(warnings, []);
});

test("one reading supplies six numeric tiles, with order, words and padding chosen by the author", () => {
  const { row, text } = dateRow(b("datetime_now"), NY);
  const date = text(true);
  const p = game([stack(b("event_onstage"), row, b("looks_say", { TEXT: date }))]);
  for (const [template, expected] of [
    [date.fields.TEMPLATE, "2027年7月1日 09时02分03秒"],
    ["{日}/{月}/{年} {时:02}:{分:02}:{秒:02}", "1/7/2027 09:02:03"],
  ]) {
    date.fields.TEMPLATE = template;
    const vm = new Vm(parseProject(writeProject(p)), new Map());
    let reads = 0;
    vm.unixSeconds = () => summer + 123 + reads++;
    vm.greenFlag(); vm.tick();
    assert.equal(reads, 1);
    assert.equal(vm.sprites[0].bubble, expected);
  }
});

test("an invalid zone marks its socket once and invalidates every output", () => {
  const { row, tile } = dateRow(winter, "America/New_Yrok");
  const script = stack(b("event_onstage"), row, ...DATE_PARTS.map((key) => set(key, tile(key))));
  const p = game([script, b("data_board", {}, { TITLE: "" }, { cells: DATE_PARTS })], DATE_PARTS.map((id) => ({ id, name: id, value: 0 })));
  const vm = new Vm(parseProject(writeProject(p)), new Map()), warnings = [];
  vm.onDiagnostic = ({ why, where }) => warnings.push([why, where]);
  vm.greenFlag(); vm.tick();
  assert.deepEqual(warnings, [["zone", row.inputs.ZONE.shadow.id]]);
  for (const key of DATE_PARTS) assert.ok(Number.isNaN(vm.valueOf(vm.variables.get(key))));
});

test("the same program reads the zone of the device running it, including summer time", () => {
  const { report } = setup(), zone = b("datetime_zone");
  const old = process.env.TZ;
  try {
    for (const [tz, hours] of [["America/New_York", [9, 9]], ["Asia/Shanghai", [22, 21]]]) {
      process.env.TZ = tz;
      assert.equal(report(zone), tz);
      assert.deepEqual([winter, summer].map((INSTANT) => report(b("datetime_part", { INSTANT, ZONE: zone }, { PART: "hour" }))), hours);
    }
  } finally {
    if (old === undefined) delete process.env.TZ;
    else process.env.TZ = old;
  }
});

test("the finder knows both languages", () => {
  for (const [type, words] of [["datetime_now", ["时间戳", "timestamp"]], ["datetime_zone", ["时区", "device"]], ["datetime_format", ["时区", "time zone"]], ["datetime_parts", ["插排", "format string"]], ["datetime_part", ["分钟", "minute"]]]) {
    for (const word of words) assert.ok(otherNames(type).all.includes(word));
  }
});
