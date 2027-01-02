// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
import assert from "node:assert/strict";
import { test } from "node:test";
import { meeting } from "../experiments/datetime/meeting.mjs";
import { NY, winter, summer } from "../experiments/datetime/work.mjs";
import { parseProject, writeProject } from "../src/project.ts";
import { Vm } from "../src/vm.ts";

function open() {
  const p = parseProject(writeProject(meeting())), vm = new Vm(p, new Map()), warnings = [];
  vm.onDiagnostic = (d) => warnings.push(d.why);
  vm.greenFlag(); vm.tick();
  const reply = (input) => {
    const q = vm.question;
    vm.reply(q.n, input);
    for (let i = 0; i < 150 && (!vm.question || vm.question.n === q.n); i++) vm.tick();
    assert.ok(vm.question && vm.question.n !== q.n);
    return vm.question;
  };
  const type = (time, zone = NY) => {
    reply(4); reply(time);
    if (zone === NY) return reply(0);
    reply(1); return reply(zone);
  };
  return { type, reply, warnings, value: (id) => vm.valueOf(vm.variables.get(id)) };
}

test("make the appointment twice. The two choices go back to the same New York minute", () => {
  const { type, reply, value, warnings } = open();
  for (const i of [0, 1]) {
    const offered = type("2027-11-07 01:30");
    assert.deepEqual(value("options").items, [1825565400, 1825569000]);
    assert.equal(value("chosen"), "");
    assert.deepEqual(offered.items, ["上海  2027-11-07 13:30:00\nUTC  2027-11-07 05:30:00", "上海  2027-11-07 14:30:00\nUTC  2027-11-07 06:30:00"]);
    const result = reply(i);
    assert.equal(value("chosen"), 1825565400 + 3600 * i);
    assert.ok(result.text.includes("上海  2027-11-07 " + (13 + i) + ":30:00"));
    assert.match(result.text, /America\/New_York  2027-11-07 01:30:00/);
    reply(0);
  }
  assert.match(type("2027-03-14 02:30").text, /跳过/);
  assert.deepEqual(value("options").items, []);
  assert.equal(value("chosen"), "");
  assert.deepEqual(warnings, []);
});

test("one result in winter and summer, a leap day, a half-hour fold and a misspelled zone", () => {
  const { reply, type, value, warnings } = open();
  for (const [i, instant, hour] of [[0, winter, 22], [1, summer, 21]]) {
    const result = reply(i);
    assert.deepEqual(value("options").items, [instant]);
    assert.equal(value("chosen"), instant);
    assert.ok(result.text.includes(hour + ":00:00"));
    reply(0);
  }
  assert.match(type("2024-02-29 23:59").text, /上海  2024-03-01 12:59:00/); reply(0);
  assert.match(type("2027-02-30 01:30").text, /公历/); reply(0);
  assert.match(type("2027-11-07 24:00").text, /公历/); reply(0);
  assert.match(type("2027-04-04 01:40", "Australia/Lord_Howe").text, /哪一次/);
  const [a, b] = value("options").items;
  assert.equal(b - a, 1800);
  reply(1); reply(0);
  assert.deepEqual(warnings, []);
  assert.match(type("2027-11-07 01:30", "America/New_Yrok").text, /认不出时区名.*New_Yrok/);
  assert.deepEqual(warnings, ["zone"]);
  assert.deepEqual(value("options").items, []);
});
