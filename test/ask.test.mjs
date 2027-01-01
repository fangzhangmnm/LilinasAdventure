// What a script asks the player (looks_ask, looks_choose), without a page: who is asked when, what is given back, and what stays on a page. How it looks and the real field are in test/smoke.mjs, part "ask".
// created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseProject, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { readAnswer } from "../src/values.ts";
import { Vm } from "../src/vm.ts";

const text = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } }), out = (index) => ({ block: { type: "op_index", extraState: { index } } });
const ask = (TEXT, o) => ({ type: "looks_ask", id: `ask ${o}`, extraState: { outs: { answer: o } }, inputs: { TEXT: text(TEXT) } });
const set = (id, VALUE) => ({ type: "data_setcell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id } } } }, VALUE } }), way = (WAY) => ({ type: "looks_speechway", fields: { WAY } });
const sum = (a, b) => ({ block: { type: "op_add", inputs: { A: out(a), B: out(b) } } });
const chain = ([first, ...rest]) => (rest.length ? { ...first, next: { block: chain(rest) } } : first), flag = (...blocks) => chain([{ type: "event_onstage", x: 0, y: 0 }, ...blocks]);
function setUp(...scripts) {
  const p = newProject(), s = p.sprites.find((q) => q.kind === "sprite");
  p.variables = ["v", "w"].map((id) => ({ id, name: id, value: "before", shown: false, spriteId: s.id }));
  s.scripts.blocks = [...scripts, { type: "data_board", x: 0, y: 400, fields: { TITLE: "" }, extraState: { cells: ["v", "w"] } }];
  const vm = new Vm(parseProject(writeProject(p)), new Map()), me = vm.sprites.find((q) => q.kind === "sprite");
  vm.greenFlag(); vm.tick();
  return { vm, me, scene: me.parent, value: (id = "v") => me.own.get(id), reply: (a) => { vm.reply(vm.question.n, a); vm.tick(); } };
}

test("A + B: each question waits, and has an answer of its own", () => {
  const { vm, value, reply } = setUp(flag(ask("A?", "a"), ask("B?", "b"), set("v", sum("a", "b"))));
  for (let i = 0; i < 5; i++) vm.tick();
  assert.deepEqual([vm.question.text, vm.question.items, value(), vm.running], ["A?", null, "before", true]);
  reply("3"); assert.equal(vm.question.text, "B?"); reply("4");
  assert.equal(value(), 7); assert.equal(vm.question, undefined); assert.equal(vm.running, false);
});
test("what is typed is a number when it is one, and otherwise what was typed", () => {
  assert.deepEqual(["7", " -1.5 ", "1e3", "007", "1/2", "", "12345678901234567890", "莉莉娜"].map(readAnswer), [7, -1.5, 1000, "007", "1/2", "", "12345678901234567890", "莉莉娜"]);
});
test("two scripts that ask take turns, in the order they came", () => {
  const { vm, value, reply } = setUp(flag(ask("one", "a"), set("v", out("a"))), flag(ask("two", "b"), set("w", out("b"))));
  const first = vm.question; vm.reply(first.n, "x"); vm.reply(first.n, "late"); vm.tick();
  vm.reply(first.n, "later"); vm.tick(); assert.equal(vm.question.text, "two"); reply("y");
  assert.deepEqual([value("v"), value("w")], ["x", "y"]);
});
test("when everything stops, or only that script, nobody is asked any more", () => {
  const { vm, me } = setUp(flag(ask("one", "a")), flag(ask("two", "b")));
  vm.toggleStack(me.id, [...vm.runningTops(me.id)][0]); vm.tick(); assert.equal(vm.question.text, "two");
  vm.stopAll(); assert.equal(vm.question, undefined);
});
test("on a page the question and the answer stay, the answer as nobody's; an empty one leaves nothing", () => {
  const { vm, scene, reply } = setUp(flag(way("page"), ask("名字？", "a"), ask("", "b"), ask("还有？", "c")));
  reply("莉莉娜"); reply(""); vm.draft(vm.question.n, "在打"); assert.equal(vm.question.draft, "在打"); reply("没有");
  assert.deepEqual(vm.pageOf(scene).map((l) => [l.text, !!l.reply]), [["名字？", false], ["莉莉娜", true], ["还有？", false], ["没有", true]]);
});
test("it asks where it says things, as that was when it asked", () => {
  const { vm } = setUp(flag({ type: "looks_say", inputs: { TEXT: text("hi") } }, way("box"), ask("?", "a")), flag({ type: "control_waitframes", inputs: { FRAMES: { shadow: { type: "la_number", fields: { NUM: 2 } } } } }, way("bubble")));
  for (let i = 0; i < 4; i++) vm.tick();
  assert.equal(vm.question.speech.way, "box"); assert.equal(vm.question.who.bubble, null);
});

const choose = (TEXT, o, ...cases) => ({ type: "looks_choose", id: `choose ${o}`, extraState: { ...(cases.length ? { cases: cases.map((_, i) => `k${i}`) } : {}), outs: { choice: o } }, inputs: { TEXT: text(TEXT), ...Object.fromEntries(cases.flatMap(([says, does], i) => [[`CASE_k${i}`, text(says)], ...(does ? [[`DO_k${i}`, { block: does }]] : [])])) } });
test("the branch under what is picked runs, then what comes after, which knows what it was", () => {
  const { vm, value, reply } = setUp(flag(choose("哪里？", "a", ["森林", set("v", text("树"))], ["海边", set("v", text("浪"))]), set("w", out("a"))));
  assert.deepEqual(vm.question.items, ["森林", "海边"]); vm.reply(vm.question.n, "海边"); vm.tick(); assert.equal(value("v"), "before", "that is how something typed is answered");
  reply(1); assert.deepEqual([value("v"), value("w"), vm.running], ["浪", "海边", false]);
});
test("a number that is picked is one, a branch may be empty, and without anything to pick nothing is asked", () => {
  const { vm, value, reply } = setUp(flag(choose("几个？", "a", ["3"], ["4"]), choose("?", "b"), set("v", sum("a", "a")), set("w", out("b"))));
  reply(0); assert.deepEqual([value("v"), value("w"), vm.question], [6, "", undefined]);
});
test("in a loop it is asked every round, and a branch can leave the loop", () => {
  const again = { type: "control_forever", fields: { PACE: "frame" }, inputs: { EVERY: { shadow: { type: "la_number", fields: { NUM: 1 } } }, DO: { block: choose("还来？", "a", ["来", { type: "data_changecell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id: "v" } } } }, VALUE: { shadow: { type: "la_number", fields: { NUM: 1 } } } } }], ["不", { type: "control_break" }]) } } };
  const { vm, value, reply } = setUp(flag(set("v", { block: { type: "la_number", fields: { NUM: 0 } } }), again));
  for (let i = 0; i < 3; i++) { reply(0); vm.tick(); }
  reply(1); vm.tick(); assert.deepEqual([value(), vm.running], [3, false]);
});
test("on a page what was picked stays", () => {
  const { vm, scene, reply } = setUp(flag(way("page"), choose("哪里？", "a", ["森林"], ["海边"])));
  reply(1); assert.deepEqual(vm.pageOf(scene).map((l) => l.text), ["哪里？", "海边"]);
});
test("a file with an else, or with something in a branch it does not have, is refused", () => {
  const file = (b) => { const p = newProject(); p.sprites.find((q) => q.kind === "sprite").scripts.blocks = [flag(b)]; return writeProject(p); }, good = choose("?", "a", ["x"]);
  parseProject(file(good));
  assert.throws(() => parseProject(file({ ...good, extraState: { ...good.extraState, default: true } })), /default/);
  assert.throws(() => parseProject(file({ ...good, inputs: { ...good.inputs, CASE_z: text("y") } })), /branch it does not have/);
});
