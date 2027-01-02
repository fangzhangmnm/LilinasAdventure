// Lists: what is in them, who has one, going through one, and what a file and the page get of them. created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { b, get, me, same, set, stack, when, xOf } from "../experiments/actor-ref/work.mjs";
import { answer, implementation } from "../experiments/outputs/declarations.mjs";
import { callOutputId } from "../src/procedures.ts";
import { action, call as invoke, gap, press, word } from "../experiments/hand-over/work.mjs";
import { add, call, define, drop, each, empty, item, join, last, letter, lookup, param, put, size, swap, work } from "../experiments/lists/work.mjs";
import { contains, position, find, insert, read, work as chaseWork } from "../experiments/lists/chase.mjs";
import { role } from "../experiments/lists/dictionary.mjs";
import { otherNames } from "../src/strings.ts";
import { knownKind, knownNames } from "../src/procedure-links.ts";
import { makeMask } from "../src/geometry.ts";
import { draftOf, fromBlocks } from "../src/procedure-rewrite.ts";
import { FORMAT_VERSION, parseProject, walkBlocks, writeProject } from "../src/project.ts";
import { complex, isSame, nested } from "../src/tensor/index.ts";
import { glance, isEqual, isList, isMany, readNumber, textOf } from "../src/values.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

const mask = makeMask(16, 16, new Uint8Array(256).fill(1), 3);
const run = (vm, n = 2) => { for (let i = 0; i < n; i++) vm.tick(); };
function play(p = work(), draw = () => 0.5) {
  const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, mask])), draw);
  vm.told = []; listen(vm, vm.told); vm.ended = []; vm.onEnd = (s) => vm.ended.push(s);
  vm.slime = p.sprites.find((s) => s.name === "史莱姆").id; vm.lilina = p.sprites[0].id;
  vm.press = (keys) => { for (const k of keys) { vm.keyDown(k); vm.keyUp(k); run(vm); } };
  vm.of = (id) => vm.valueOf(vm.variables.get(id));
  /** What the custom block that goes through a list read. */
  vm.sees = (k) => { vm.press(k); return String(vm.of("seen")).trim(); };
  return vm;
}
function begun(p) { const vm = play(p); vm.greenFlag(); run(vm); const [one, two] = vm.sprites.filter((s) => s.clone).sort((q, r) => q.x - r.x); return { vm, one, two }; }

/** One sprite with variables a, b and c, and these scripts run once. */
const VARS = ["a", "b", "c"];
function made(...blocks) {
  const sprite = { id: "A", name: "A", costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks } };
  const vm = new Vm({ ...oneScene(sprite), variables: VARS.map((id) => ({ id, name: id, value: 0, shown: false, spriteId: null })), messages: [{ id: "hit", name: "hit" }], sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }, new Map([["c1", mask]]));
  vm.told = []; listen(vm, vm.told); vm.clock = () => 0;
  vm.of = (id) => vm.valueOf(vm.variables.get(id)); vm.list = (id) => vm.of(id).items;
  vm.greenFlag(); vm.tick();
  return vm;
}
const flag = (...bs) => stack(b("event_onstage"), ...bs), fill = (id, ...all) => [set(id, empty()), ...all.map((v) => add(id, v))], text = (TEXT) => b("la_text", {}, { TEXT });

test("numbers and words: add, how many, take one, replace, take out; a stack", () => {
  const vm = made(flag(...fill("a", 3, "x", 5), set("b", size(get("a"))), set("c", item(get("a"), 2)), put("a", 1, 7), drop("a", 0)));
  assert.deepEqual([vm.list("a"), vm.of("b"), vm.of("c")], [[7, 5], 3, 5]); assert.deepEqual(vm.told, []);
  // push 3, push 4, pop: 4 comes off and 3 is left
  const s = made(flag(...fill("a", 3, 4), set("b", item(get("a"), last("a"))), drop("a", last("a"))));
  assert.deepEqual([s.of("b"), s.list("a")], [4, [3]]); assert.deepEqual(s.told, []);
});
test("a place that is not there is said, and nothing else is read or written", () => {
  const ask = (INDEX, ...all) => { const vm = made(flag(...fill("a", ...all), put("a", INDEX, 9), drop("a", INDEX))); const before = vm.told.length, got = vm.report("A", item(get("a"), INDEX)); return [vm.list("a"), got, before, vm.told.length - before]; };
  for (const at of [-1, 2, 0.5, "x"]) assert.deepEqual(ask(at, 1, 2), [[1, 2], null, 2, 1], String(at));
  assert.deepEqual(ask(0), [[], null, 2, 1], "an empty one");
  assert.deepEqual(ask(0, 1, 2).slice(0, 2), [[2], 2], "the first is at 0");
});
test("where there is no list it is said and nothing is done; a list does not go into a list", () => {
  const vm = made(flag(add("a", 1), each(5, "q", set("b", 1)), set("c", size(7)))); assert.deepEqual([vm.of("a"), vm.of("b")], [0, 0]); assert.ok(Number.isNaN(vm.of("c"))); assert.equal(vm.told.length, 3);
  const two = made(flag(...fill("a", 1), ...fill("b"), add("b", get("a")))); assert.deepEqual(two.list("b"), []); assert.equal(two.told.length, 1);
  assert.equal(made(flag(set("a", b("list_length")))).told.length, 1, "an empty socket is said once");
});

test("set gives a list of its own, and so does a call; the things in it are not copied", () => {
  for (const change of [drop("a", 0), add("a", 9), put("a", 0, 9)]) {
    const vm = made(flag(...fill("a", 1, 2), set("b", get("a")), change)); assert.deepEqual(vm.list("b"), [1, 2], change.type); assert.notDeepEqual(vm.list("a"), [1, 2]);
  }
  const keep = define("f", "L", set("b", param("L")), add("b", 9), set("c", join(get("c"), size(param("L")))));
  const twice = made(flag(...fill("a", 1, 2), call("f", "L", get("a")), call("f", "L", get("a")), set("a", join(size(get("a")), ""))), keep);
  assert.deepEqual([twice.of("a"), twice.list("b"), twice.of("c")], ["2", [1, 2, 9], "022"]);
  // the same object is not seen from outside either
  const mine = { items: [1] }, vm = made(); vm.setValueIn(vm.sprite("A"), vm.variables.get("a"), mine); vm.runLoose("A", add("a", 2)); vm.tick(); assert.deepEqual([mine.items, vm.list("a")], [[1], [1, 2]]);
});
// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31
const offerList = () => b("looks_choose", { TEXT: "next", CASE_x: get("a") }, {}, { extraState: { cases: ["x"], outs: { choice: "picked" } } });
test("a player shown [1] gets [1] even if another script appends 2", () => {
  const vm = made(flag(...fill("a", 1), offerList(), set("b", letter("picked"))));
  assert.deepEqual(vm.question.items, ["[1]"]);
  vm.runLoose("A", add("a", 2)); vm.tick();
  vm.reply(vm.question.n, 0); vm.tick();
  assert.deepEqual([vm.list("a"), vm.list("b")], [[1, 2], [1]]);
});
test("a list offered as a choice keeps its contents, even in the queue behind another question", () => {
  const ask = b("looks_ask", { TEXT: "first" }, {}, { extraState: { outs: { answer: "first" } } });
  const vm = made(flag(...fill("a", 1, 2), ask), flag(offerList(), set("b", letter("picked"))));
  assert.equal(vm.question.text, "first");
  vm.runLoose("A", drop("a", 0)); vm.tick();
  vm.reply(vm.question.n, "ok"); vm.tick(); assert.deepEqual(vm.question.items, ["[1, 2]"]);
  vm.reply(vm.question.n, 0); vm.tick();
  assert.deepEqual([vm.list("a"), vm.list("b")], [[2], [1, 2]]);
  const before = vm.of("b"); vm.runLoose("A", add("b", 3)); vm.tick();
  assert.equal(vm.of("b"), before, "the question and its output have both let go");
  assert.deepEqual(vm.told, []);
});
test("one that only its variable has is changed where it is, however long", () => {
  const vm = made(flag(set("a", empty()))), a = vm.of("a"); vm.runLoose("A", b("control_repeat", { TIMES: 100_000, DO: add("a", 1) }, { PACE: "none" }));
  vm.tick(); assert.equal(vm.list("a").length, 100_000); assert.equal(vm.of("a"), a);
});

test("going through one: in order, as it was at the beginning; one in another reaches the outer one", () => {
  const log = (v) => set("c", join(get("c"), v));
  let vm = made(flag(set("c", text("")), ...fill("a", 1, 2, 3), each(get("a"), "q", log(letter("q")), add("a", 9), drop("a", 0)))); assert.equal(vm.of("c"), "123"); assert.deepEqual(vm.list("a"), [9, 9, 9]);
  vm = made(flag(set("c", text("")), ...fill("a", 1, 2), ...fill("b", "x", "y"), each(get("a"), "q", each(get("b"), "r", log(join(letter("q"), letter("r"))))))); assert.equal(vm.of("c"), "1x1y2x2y"); assert.deepEqual(vm.told, []);
  vm = made(flag(set("c", text("")), set("a", empty()), each(get("a"), "q", log("no")))); assert.equal(vm.of("c"), ""); assert.deepEqual(vm.told, []);
  vm = made(flag(...fill("a", 1, 2), each(get("a"), "q", set("b", letter("q")), b("control_break")))); assert.equal(vm.of("b"), 1);
  // outside of it there is none
  vm = made(flag(...fill("a", 1), each(get("a"), "q", set("b", 1)), set("b", letter("q")))); assert.equal(vm.of("b"), 0); assert.equal(vm.told.length, 1);
  // over several frames
  vm = made(flag(set("c", text("")), ...fill("a", 1, 2, 3), each(get("a"), "q", b("control_waitframes", { FRAMES: 1 }), log(letter("q"))))); vm.runLoose("A", set("a", 0)); run(vm, 5); assert.equal(vm.of("c"), "123"); assert.equal(vm.running, false);
});
// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET · ports-11
const remove = (index) => b("list_removecurrent", { ITEM: letter(index) });
const wait = () => b("control_waitframes", { FRAMES: 1 });
const stopLoop = () => b("control_break");
test("remove adjacent entries, visit the whole snapshot once, see new entries next time", () => {
  const vm = made(flag(...fill("a", "甲", "乙"), add("a", "笔"), set("b", ""), set("c", ""),
    each(get("a"), "q", set("b", join(get("b"), letter("q"))),
      when(same(letter("q"), "甲"), add("a", "丙"), remove("q")),
      when(same(letter("q"), "乙"), remove("q"))),
    each(get("a"), "r", set("c", join(get("c"), letter("r"))))));
  assert.deepEqual([vm.of("b"), vm.list("a"), vm.of("c")], ["甲乙笔", ["笔", "丙"], "笔丙"]);
  assert.deepEqual(vm.told, []);
});
test("only the second registration of the same actor leaves, another holder can still reach it", () => {
  const { vm, one, two } = begun();
  vm.press("3"); // the chase also has the first actor
  vm.runLoose(vm.lilina, stack(add("team", item(get("team"), 0)), set("spare", get("team")), set("seen", "x"),
    each(get("team"), "q", when(same(get("seen"), "x3080"), remove("q")), set("seen", join(get("seen"), xOf(letter("q")))))));
  run(vm);
  const actors = (id) => vm.of(id).items.map((v) => v.actor);
  assert.deepEqual(actors("team"), [one.actor, two.actor]);
  assert.deepEqual(actors("spare"), [one.actor, two.actor, one.actor]);
  assert.equal(vm.of("seen"), "x308030");
  vm.press("5"); // existing message handler addresses the first member of the chase
  assert.equal(one.x, 40); assert.equal(vm.report(vm.lilina, xOf(item(get("spare"), 2))), 40);
  assert.deepEqual(vm.ended, []); assert.deepEqual(vm.told, []);
});
test("while waiting, delete earlier entries, replace this entry, append an equal one or change the whole list", () => {
  // The earlier script wakes first in frame two, before the pending removal.
  const paused = (edit = wait()) => made(flag(wait(), edit), flag(...fill("a", 1, 2, 3), set("b", get("a")),
    each(get("a"), "q", when(same(letter("q"), 2), wait(), remove("q"), remove("q")))));
  for (const [edit, expected] of [
    [stack(drop("a", 0), add("a", 2)), [3, 2]],
    [stack(drop("a", 1), add("a", 2)), [1, 3, 2]],
    [put("a", 1, 2), [1, 2, 3]],
    [put("a", 1, 9), [1, 9, 3]],
    [set("a", get("b")), [1, 2, 3]], // same physical list, new assignment
    [stack(set("a", empty()), add("a", 7), add("a", 2)), [7, 2]],
    [drop("b", 0), [1, 3]],
  ]) {
    const vm = paused(edit); run(vm, 3);
    assert.deepEqual(vm.list("a"), expected, JSON.stringify(edit));
    assert.deepEqual(vm.told, []);
  }
  const vm = paused(), previous = vm.variables.get("a");
  vm.dropVariable("a"); vm.setVariable({ ...previous, value: vm.of("b") }); run(vm, 3);
  assert.deepEqual(vm.list("a"), [1, 2, 3]);
});
test("the piece selects the loop, even in another loop over the same cell or an interruptible mouth", () => {
  const vm = made(flag(...fill("a", 1, 2, 3), set("b", get("a")),
    each(get("a"), "outer", each(get("b"), "inner",
      when(same(letter("inner"), 2), remove("outer"), remove("inner"))), stopLoop())));
  assert.deepEqual([vm.list("a"), vm.list("b")], [[2, 3], [1, 3]]); assert.deepEqual(vm.told, []);
  const nested = made(flag(...fill("a", 1, 2, 3), each(get("a"), "outer",
    when(same(letter("outer"), 2), each(get("a"), "inner", remove("inner"),
      b("control_interruptible", { DO: remove("outer") }, { MESSAGE: "hit" }), stopLoop())),
    when(same(letter("outer"), 3), remove("outer")))));
  assert.deepEqual(nested.list("a"), []); assert.deepEqual(nested.told, []);
});
test("an ordinary list value allows reading, but does not grant removal, even if shared with a variable", () => {
  const vm = made(define("f", "L", each(param("L"), "q", set("b", letter("q")), remove("q"))),
    flag(...fill("a", 1, 2), call("f", "L", get("a")), remove("q")));
  assert.deepEqual([vm.list("a"), vm.of("b")], [[1, 2], 2]); assert.equal(vm.told.length, 2);
});
test("two simultaneous walks cannot remove the same actor twice or reach the new registration", () => {
  const vm = made(flag(...fill("a", 1, me(), 3), each(get("a"), "x", when(same(letter("x"), me()),
    wait(), drop("a", 0), add("a", me()), remove("x")))),
  flag(each(get("a"), "y", when(same(letter("y"), me()), wait(), remove("y")))));
  assert.equal(vm.cells.walks.get(vm.cells.at("a")).size, 2);
  run(vm);
  assert.deepEqual(vm.list("a"), [3, { actor: "A", of: "A" }]);
  assert.deepEqual(vm.told, []);
});
test("walking keeps only runtime positions and releases them on completion, break, exit and red stop", () => {
  for (const end of ["complete", "break", "exit", "stop"]) {
    const finish = end === "break" ? stopLoop() : end === "exit" ? b("control_stop", {}, { WHAT: "this" }) : remove("q");
    const vm = made(flag(...fill("a", 4, 4, 5), each(get("a"), "q", remove("q"), wait(), finish)));
    const cell = vm.cells.at("a");
    assert.equal(vm.cells.walks.get(cell).size, 1);
    assert.deepEqual(vm.of("a"), { items: [4, 5] });
    assert.ok(isEqual(vm.of("a"), { items: [4, 5] }));
    const p = work();
    p.variables.find((v) => v.id === "team").value = vm.of("a");
    const saved = writeProject(p);
    assert.deepEqual(JSON.parse(saved).variables.find((v) => v.id === "team").value, { list: [4, 5] });
    assert.deepEqual(parseProject(saved, null).variables.find((v) => v.id === "team").value, vm.of("a"));
    if (end === "stop") vm.stopAll();
    run(vm, 5);
    assert.equal(vm.cells.walks.has(cell), false, end);
    assert.equal(vm.ownership.collections.size, 1, end);
    assert.deepEqual(vm.list("a"), end === "complete" ? [] : [4, 5], end);
    assert.deepEqual(vm.told, []);
  }
});
test("made into a custom block, what is inside gets the one it is at as a parameter", () => {
  const body = set("b", letter("q")), draft = draftOf(fromBlocks(body), [{ param: "q", name: "它", kind: "value" }]);
  assert.match(JSON.stringify(draft), /"name":"它"/);
});

test("two lists and the same ones in them: the team changes places, the chase does not", () => {
  const { vm, one, two } = begun();
  assert.equal(vm.sees("1"), "30 80"); assert.equal(vm.sees("2"), "");
  vm.press("34"); vm.press("5"); assert.equal(one.x, 40);
  assert.equal(vm.sees("1"), "80 40"); assert.equal(vm.sees("2"), "40");
  vm.press("6"); assert.equal(vm.sees("1"), "80"); assert.equal(vm.sees("2"), "40", "out of the team, still in the chase");
  vm.press("7"); assert.equal(vm.sees("2"), "40 40", "there twice"); vm.press("8"); assert.equal(vm.sees("2"), "40");
  vm.press("3"); vm.press("9"); assert.equal(vm.has(one), false); assert.equal(vm.sees("2"), "NaN 80"); assert.deepEqual(vm.ended, [one]);
  assert.deepEqual(vm.of("chase").items.map((v) => v.actor), [one.actor, two.actor]);
  vm.press("8"); assert.deepEqual(vm.ended, [one], "the last place it was at"); assert.equal(vm.sees("2"), "80"); assert.equal(vm.told.length,1);
});
test("the spare has the team as it was; who is in both is the same one", () => {
  const { vm, one } = begun(); vm.press("0");
  assert.deepEqual([vm.of("spare").items.length, vm.of("team").items.length], [2, 1]);
  vm.press("3"); assert.equal(vm.of("spare").items[1].actor, vm.of("chase").items[0].actor); assert.equal(vm.of("spare").items[0].actor, one.actor);
});

test("a loop has all of them until it is over, a list each as often as it is in there", () => {
  const p = work(), lilina = p.sprites[0]; p.messages.push({ id: "go", name: "go" });
  lilina.scripts.blocks.push(stack(b("event_received", {}, { MESSAGE: "go" }), each(get("chase"), "w", b("control_waitframes", { FRAMES: 10 }), set("seen", xOf(letter("w"))))));
  const send = (vm) => { vm.runLoose(vm.lilina, b("event_broadcast", { MESSAGE: "go" })); run(vm); };
  const ends = { over: (vm) => run(vm, 30), stop: (vm) => vm.stopAll(), again: (vm) => send(vm), offstage: (vm) => vm.goOff(vm.lilina) };
  for (const [name, end] of Object.entries(ends)) {
    const { vm, one } = begun(p); vm.press("3775"); send(vm);
    vm.press("9"); vm.runLoose(vm.lilina, drop("team", 0)); run(vm); vm.press("888"); assert.deepEqual([vm.of("chase").items.length, vm.ended.length], [0, 1], `${name}: only the loop has it`);
    end(vm); assert.deepEqual(vm.ended, [one], name); if (name === "over") assert.equal(vm.of("seen"), NaN);
  }
  // given something else, and the variable deleted
  for (const leave of [(vm) => { vm.runLoose(vm.lilina, set("chase", empty())); run(vm); }, (vm) => vm.dropVariable("chase")]) {
    const { vm, one } = begun(); vm.press("37"); vm.press("9"); vm.runLoose(vm.lilina, drop("team", 0)); run(vm); assert.deepEqual(vm.ended, [one]); leave(vm); assert.deepEqual(vm.ended, [one]);
  }
});
test("a clone has a list of its own from the start", () => {
  const p = work(), slime = p.sprites[1]; p.variables.push({ id: "bag", name: "包", value: { items: [1] }, shown: false, spriteId: slime.id }); slime.scripts.blocks[1].extraState.cells.push("bag");
  const { vm, one, two } = begun(p); vm.runLoose(vm.slime, add("bag", 2)); run(vm);
  assert.deepEqual([vm.sprite(vm.slime), one, two].map((s) => s.own.get("bag").items), [[1, 2], [1], [1]]);
});

test("written and read: the order, one that is there twice, who is lost; again the same; other values are as they were", () => {
  const p = work(), { vm, one, two } = begun(p); vm.press("373");
  vm.setValueIn(vm.sprites[0], vm.variables.get("spare"), { items: [vm.report(vm.lilina, me()), vm.report(vm.slime, me(), one), 1.5, "1.5", true, NaN, complex(0, 1), nested([[1, 2], [3, 4]])] });
  const text = writeProject({ ...p, variables: vm.state().variables }), q = parseProject(text, null), value = (id) => q.variables.find((v) => v.id === id).value.items;
  const lost = (s) => ({ lost: s.actor, of: vm.slime }), file = JSON.parse(text); assert.equal(file.formatVersion, FORMAT_VERSION);
  assert.deepEqual(file.variables.find((v) => v.id === "chase").value, { list: [lost(one), lost(one), lost(one)] }); assert.deepEqual(file.variables.find((v) => v.id === "team").value, { list: [lost(one), lost(two)] });
  const mixed = value("spare"); assert.deepEqual(mixed.slice(2, 6), [1.5, "1.5", true, NaN]); assert.deepEqual(mixed[0], { actor: vm.lilina, of: vm.lilina }); assert.ok(isEqual(mixed[6], complex(0, 1)) && isSame(mixed[7], nested([[1, 2], [3, 4]])));
  assert.ok(isEqual(value("chase")[0], value("team")[0]) && !isEqual(value("team")[0], value("team")[1]));
  const { savedWith: _, ...first } = file, { savedWith: __, ...second } = JSON.parse(writeProject(q)); assert.deepEqual(second, first);
  const again = play(q); assert.equal(again.report(again.lilina, size(get("chase"))), 3); assert.ok(Number.isNaN(again.report(again.lilina, xOf(item(get("chase"), 0))))); assert.equal(again.report(again.lilina, xOf(item(get("spare"), 0))), -150);
  const odd = (v) => { const r = JSON.parse(text); r.variables[0].value = v; return () => parseProject(JSON.stringify(r), null); };
  assert.throws(odd({ list: [{ list: [] }] }), /a list in a list/); assert.throws(odd({ list: [{ actor: "nobody" }] }), /not in the file/); assert.throws(odd({ list: 3 }), /not a list/);
});

test("what it is and is not: no vector, no number, no order; written down, and at a glance", () => {
  const l = { items: [1, "a"] }; assert.deepEqual([isList(l), isMany(l), readNumber(l), textOf(l), glance(l)], [true, false, null, "[1, a]", "[1, a]"]); assert.match(glance({ items: [1, 2, 3, 4, 5] }), /5/);
  assert.ok(isEqual(l, { items: [1, "a"] }) && !isEqual(l, { items: ["a", 1] }) && !isEqual({ items: [1] }, 1) && !isEqual({ items: [1, 2] }, nested([1, 2])));
  const vm = made(flag(...fill("a", 1, 2))), ask = (block) => { vm.told.length = 0; return [vm.report("A", block), vm.told.length]; };
  assert.deepEqual(ask(b("op_add", { A: get("a"), B: 1 })), [1, 1]); assert.deepEqual(ask(b("op_lt", { A: get("a"), B: get("a") })), [false, 1]); assert.deepEqual(ask(b("op_approx", { A: get("a"), B: get("a") })), [false, 1]); assert.deepEqual(ask(same(get("a"), get("a"))), [true, 0]);
});
test("first and last change places, with one kept aside", () => {
  const vm = made(flag(...fill("a", 1, 2, 3), swap("a"))); assert.deepEqual(vm.list("a"), [3, 2, 1]); assert.deepEqual(vm.told, []);
});
test("custom blocks to be called later can be in one, and are called one after the other", () => {
  const note = (word) => define(word, "n", set("b", join(get("b"), word)), set("b", join(get("b"), param("n"))));
  const vm = made(note("x"), note("y"), flag(set("b", ""), ...fill("a", action("x"), action("y")), swap("a"), each(get("a"), "q", press(letter("q"), 7)))); run(vm);
  const receiver = { actor: "A", of: "A" };
  assert.deepEqual([vm.of("b"), vm.list("a")], ["y7x7", [{ action: "y", receiver }, { action: "x", receiver }]]); assert.deepEqual(vm.told, []);
});

// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET · lists-3
test("a failed lookup skips its consumer, including arithmetic, append and calls, then continues", () => {
  const missing = () => item(get("a"), 0), plus = () => b("op_add", { A: missing(), B: 1 });
  const use = set("b", plus());
  const vm = made(flag(...fill("a"), set("b", 42), set("b", missing()), use, add("a", missing()),
    call("use", "value", plus()), set("c", 5)), define("use", "value", set("b", 77)));
  assert.deepEqual([vm.of("b"), vm.list("a"), vm.of("c")], [42, [], 5]);
  assert.match(vm.told[0], /第 0 项.*空/);
  assert.equal(vm.report("A", plus()), null);
  assert.equal(vm.readSocket(vm.sprite("A"), use.id, "VALUE"), null);
  const full = made(flag(...fill("a", 8), set("b", item(get("a"), 0)), set("b", item(get("a"), -1))));
  assert.equal(full.of("b"), 8); assert.match(full.told[0], /-1.*1 项/);
});
test("both forms distinguish a present 0, false, empty text or NaN from a missing position", () => {
  for (const [given, expected] of [[0, 0], [same(1, 2), false], [text(""), ""], [b("op_divide", { A: 0, B: 0 }), NaN]]) {
    const vm = made(flag(...fill("a", given), set("b", 42), set("c", 43), set("b", item(get("a"), "0")),
      lookup(get("a"), "0", "one", set("c", letter("one")), set("c", 44))));
    assert.deepEqual([vm.of("b"), vm.of("c")], [expected, expected]);
  }
  for (const i of [0, -1, 2]) {
    const vm = made(flag(...fill("a", ...(i ? [7] : [])), lookup(get("a"), i, "x", set("b", 1), set("b", 2)),
      lookup(get("a"), i, "y", set("b", 3)), set("c", 4)));
    assert.deepEqual([vm.of("b"), vm.of("c"), vm.told], [2, 4, []]);
  }
});
test("bad list or position is marked at its input and cannot run either arm", () => {
  for (const [list, at, key] of [[7, 0, "LIST"], [empty(), 0.5, "INDEX"], [empty(), "x", "INDEX"], [empty(), "", "INDEX"]]) {
    for (const direct of [true, false]) {
      const q = direct ? item(list, at) : lookup(list, at, "q", set("b", 1), set("b", 2));
      const vm = made(flag(set("b", 42))), warnings = [];
      vm.onDiagnostic = (d) => warnings.push(d);
      vm.runLoose("A", stack(direct ? set("b", q) : q, set("c", 3))); vm.tick();
      assert.deepEqual([vm.of("b"), vm.of("c"), warnings.map((d) => d.where)], [42, 3, [q.inputs[key].block.id]]);
    }
  }
  const unfilled = made(flag(...fill("a", 7), b("control_ifitem", { LIST: get("a"), DO: set("b", 1), ELSE: set("b", 2) }, {}, { extraState: { index: "q", default: true } })));
  assert.equal(unfilled.of("b"), 0); assert.equal(unfilled.told.length, 1);
});
test("nested hits bind once, keep the original item after a replacement and cannot remove an entry", () => {
  const vm = made(flag(...fill("a", 7), lookup(get("a"), 0, "x", stack(put("a", 0, 8), wait(),
    lookup(get("a"), 0, "y", set("b", join(letter("x"), letter("y")))), set("c", letter("x")), remove("x")))));
  run(vm); assert.deepEqual([vm.of("b"), vm.of("c"), vm.list("a"), vm.told.length], ["78", 7, [8], 1]);
  const loop = made(flag(...fill("a", 1, 2), each(get("a"), "row", lookup(get("a"), 0, "q", stack(remove("row"), stopLoop())), set("b", 10)), set("c", 8)));
  assert.deepEqual([loop.list("a"), loop.of("b"), loop.of("c"), loop.told], [[2], 0, 8, []]);
});
test("one draw for the list, one for the index, regardless of reads of the result", () => {
  for (const direct of [true, false]) {
    let draws = 0;
    const vm = play(work(), () => { draws++; return 0.75; });
    const die = () => b("op_randomint", { A: 0, B: 1 });
    const list = b("op_choose", { COND: same(die(), 1), A: get("team"), B: empty() });
    vm.runLoose(vm.lilina, stack(...fill("team", 7, 8), direct ? set("seen", item(list, die())) :
      lookup(list, die(), "q", set("seen", join(letter("q"), letter("q"))))));
    run(vm);
    assert.deepEqual([vm.of("seen"), draws, vm.told], [direct ? 8 : "88", 2, []]);
  }
});
test("overlapping calls to one query keep separate values and resume their own callers", () => {
  const vm = made(define("read", "i", lookup(get("a"), param("i"), "q", stack(wait(), set("b", join(get("b"), letter("q")))))),
    flag(...fill("a", 7, 8), set("b", ""), call("read", "i", 0)), flag(call("read", "i", 1)));
  run(vm); assert.deepEqual([vm.of("b"), vm.told], ["78", []]);
});
test("the reopened chase: Q misses, 3 adds number seven, Q shows only its x. R draws once. X removes just the first entry", () => {
  let draws = 0;
  const p = parseProject(writeProject(work()), null), vm = play(p, () => { draws++; return 0.1; });
  vm.greenFlag(); run(vm);
  assert.equal(vm.sees("q"), "没找到");
  vm.press("3"); assert.equal(vm.sees("q"), "30");
  vm.press("4"); assert.equal(vm.sees("q"), "30");
  assert.equal(vm.sees("r"), "80 / 80"); assert.equal(draws, 1);
  vm.press("3x"); assert.equal(vm.sees("2"), "80"); assert.deepEqual(vm.told, []);
  const q = [...walkBlocks(p.sprites[0].scripts.blocks)].find((b) => b.type === "control_ifitem" && b.extraState.default);
  for (const extra of [{}, { index: "" }, { index: "a" }, { index: "a", default: true, cases: ["b"] }]) {
    q.extraState = extra;
    assert.throws(() => parseProject(writeProject(p), null), /index|ELSE|cases/);
  }
});
test("only the found actor is held through a wait, until completion, early return, interruption or stop", () => {
  for (const end of ["done", "return", "cancel", "stop", "scripts"]) {
    const p = work(), [girl] = p.sprites;
    p.messages.push({ id: "cancel", name: "打断" });
    const early = b("procedures_return", {}, {}, { extraState: { procedure: "read" } });
    const found = lookup(get("team"), 0, "chosen", stack(set("team", empty()), b("control_waitframes", { FRAMES: 15 }),
      set("seen", xOf(letter("chosen"))), ...(end === "return" ? [early] : [])));
    const guarded = b("control_interruptible", { DO: found }, { MESSAGE: "cancel" });
    girl.scripts.blocks.push(define("read", "arg", guarded, ...(end === "return" ? [set("seen", 999)] : [])));
    const { vm, one, two } = begun(p);
    vm.press("3"); vm.runLoose(vm.lilina, call("read", "arg", 0)); vm.tick();
    vm.press("59"); vm.press("8");
    assert.equal(vm.has(one), false); assert.deepEqual(vm.ended, [one]);
    assert.equal(vm.holders.get(one.actor), undefined);
    assert.equal(vm.holders.held.get(two.actor).count, 1);
    if (end === "cancel") vm.runLoose(vm.lilina, b("event_broadcast", { MESSAGE: "打断" }));
    if (end === "stop") vm.stopAll();
    if (end === "scripts") vm.runLoose(vm.lilina, b("control_stopscripts", {}, { WHO: "self" }));
    run(vm, 20);
    assert.equal(vm.ended.filter((who) => who === one).length, 1);
    assert.equal(vm.of("seen"), end === "done" || end === "return" ? NaN : "", end);
    assert.equal(vm.told.length,+(end==="done"||end==="return"));
  }
});

test("a successful lookup without a wire releases the actor while its branch is still waiting", () => {
  const { vm, one } = begun();
  vm.press("3");
  vm.runLoose(vm.lilina, lookup(get("team"), 0, "unused", stack(set("team", empty()), b("control_waitframes", { FRAMES: 30 }), set("seen", 1))));
  vm.tick(); vm.press("98");
  assert.deepEqual(vm.ended, [one]); assert.equal(vm.of("seen"), "");
  run(vm, 30); assert.equal(vm.of("seen"), 1); assert.deepEqual(vm.told, []);
});

test("a query can return its bound value across a wait, a failed direct read cannot supply even one field", () => {
  const hit = invoke("query"), miss = invoke("direct");
  const out = (site, name) => letter(callOutputId(site.id, name));
  const fields = [gap("x", "位置", "number"), gap("ok", "有效", "boolean")];
  const vm = made(flag(...fill("a", 7), set("b", 42), set("c", 43), hit, set("b", out(hit, "x")),
    miss, set("b", out(miss, "x")), set("c", out(miss, "ok"))),
    implementation("query", [word("找首项")], fields, lookup(get("a"), 0, "hit",
      stack(set("a", empty()), wait(), answer("query", { x: letter("hit"), ok: same(1, 1) }))),
      answer("query", { x: 0, ok: same(0, 1) })),
    implementation("direct", [word("读首项")], fields, answer("direct", { x: item(get("a"), 0), ok: same(1, 1) })));
  assert.equal(vm.of("b"), 42);
  run(vm);
  assert.deepEqual([vm.of("b"), vm.of("c")], [7, 43]);
  assert.match(vm.told[0], /第 0 项.*空/);
});

// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET · lists-6
test("membership uses language equality, including zero, false, empty text and text that looks like a number", () => {
  const vm = made();
  for (const target of [0, false, "", "7", 7, NaN, complex(1, 2)]) {
    vm.setValueIn(vm.sprite("A"), vm.variables.get("b"), target);
    for (const items of [[], [0], [false], [""], ["7"], [7], [NaN], [complex(1, 2)], [0, false, ""]]) {
      vm.setValueIn(vm.sprite("A"), vm.variables.get("a"), { items });
      const actual = vm.report("A", contains(get("a"), get("b")));
      assert.equal(actual, items.some((item) => isEqual(item, target)));
    }
  }
  assert.deepEqual(vm.told, []);
});
test("membership recognizes the same clone through a copy, leaves the team and its holds alone", () => {
  const { vm, one, two } = begun(), team = vm.of("team");
  const check = () => vm.report(vm.lilina, contains(get("chase"), get("spare")));
  vm.runLoose(vm.lilina, set("spare", item(get("team"), 0))); run(vm);
  assert.equal(check(), false);
  vm.runLoose(vm.lilina, stack(add("chase", item(get("team"), 0)), add("chase", item(get("team"), 1)),
    b("control_cloneabsolute", { X: 123, Y: 0 }, { TARGET: vm.slime }))); run(vm);
  const third = vm.sprites.find((s) => s.clone && s.x === 123);
  assert.ok(third);
  const chase = vm.of("chase"), before = new Map(vm.ownership.collections);
  assert.equal(check(), true);
  assert.equal(vm.report(vm.slime, contains(get("chase"), me()), third), false);
  assert.equal(vm.of("team"), team); assert.equal(vm.of("chase"), chase);
  assert.deepEqual(chase.items.map((v) => v.actor), [one.actor, two.actor]);
  assert.deepEqual(vm.ownership.collections, before);
  vm.press("9");
  vm.runLoose(vm.lilina, stack(set("team", empty()), set("chase", empty()), set("spare", 0))); run(vm);
  assert.deepEqual(vm.ended, [one]); assert.deepEqual(vm.told, []);
});
test("membership evaluates both expressions once on an empty list and reports invalid input at its source", () => {
  let draws = 0;
  const vm = play(work(), () => { draws++; return 0.75; }), die = () => b("op_randomint", { A: 0, B: 1 });
  const list = b("op_choose", { COND: same(die(), 1), A: empty(), B: 0 });
  assert.equal(vm.report(vm.lilina, contains(list, die())), false);
  assert.equal(draws, 2);
  const bad = b("la_number", {}, { NUM: 7 }), missing = item(empty(), 0), warnings = [];
  vm.onDiagnostic = (d) => warnings.push(d.where);
  assert.equal(vm.report(vm.lilina, contains(bad, 7)), null);
  assert.equal(vm.report(vm.lilina, contains(empty(), missing)), null);
  assert.deepEqual(warnings, [bad.id, missing.id]);
});

// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET · lists-7, lists-8
test("find returns the first position, including 0, and both reads in a waiting branch retain that position", () => {
  const { vm, one, two } = begun();
  const seven = () => get("spare"), first = () => position(get("team"), seven());
  vm.runLoose(vm.lilina, stack(set("spare", item(get("team"), 0)), add("team", seven()),
    find(get("team"), seven(), "hit", stack(set("seen", first()), drop("team", 0), wait(),
      set("seen", join(get("seen"), join(letter("hit"), letter("hit"))))), set("seen", "miss")),
    find(get("team"), seven(), "next", set("seen", join(get("seen"), letter("next"))), set("seen", "miss"))));
  run(vm, 4);
  assert.equal(vm.of("seen"), "0001");
  assert.equal(vm.report(vm.lilina, first()), 1);
  assert.deepEqual(vm.of("team").items.map((v) => v.actor), [two.actor, one.actor]);
  assert.deepEqual(vm.told, []);
});
test("inserting before a match moves the next search, not the two positions read after waiting", () => {
  const vm = made(flag(...fill("a", 7, 8, 7), set("b", "waiting"),
    find(get("a"), 7, "hit", stack(insert("a", 0, 6), wait(),
      set("b", join(letter("hit"), letter("hit"))), set("c", position(get("a"), 7))))));
  assert.deepEqual([vm.list("a"), vm.of("b")], [[6, 7, 8, 7], "waiting"]);
  run(vm);
  assert.deepEqual([vm.of("b"), vm.of("c"), vm.told], ["00", 1, []]);
});
test("a miss branches or skips the consumer, invalid inputs do neither, a position grants no removal", () => {
  const vm = made(flag(set("b", 42), ...fill("a"))), warnings = [], missing = position(get("a"), 7);
  vm.onDiagnostic = (d) => warnings.push(d);
  const bad = b("la_number", {}, { NUM: 7 }), badTarget = item(empty(), 0);
  vm.runLoose("A", stack(set("b", b("op_add", { A: missing, B: 1 })),
    find(get("a"), 7, "a0", set("b", 1), set("c", "miss")),
    find(empty(), 7, "a1", set("b", 2)),
    find(bad, 7, "a2", set("b", 3), set("b", 4)),
    find(empty(), badTarget, "a3", set("b", 5), set("b", 6)),
    add("a", 7), find(get("a"), 7, "a4", remove("a4"))));
  vm.tick();
  assert.deepEqual([vm.of("b"), vm.of("c"), vm.list("a")], [42, "miss", [7]]);
  assert.equal(warnings.length, 4);
  assert.deepEqual(warnings.slice(0, 3).map((w) => w.where), [missing.id, bad.id, badTarget.id]);
  assert.match(warnings[0].text, /找不到.*7/); assert.match(warnings[3].text, /逐项/);
});
test("insert and search each evaluate their two inputs once and agree on literal values", () => {
  let draws = 0;
  const vm = play(work(), () => { draws++; return 0.75; }), die = () => b("op_randomint", { A: 0, B: 1 });
  const list = () => b("op_choose", { COND: same(die(), 1), A: get("team"), B: empty() });
  vm.runLoose(vm.lilina, stack(...fill("team", 9), insert("team", die(), die()), set("seen", position(list(), die())),
    find(list(), die(), "hit", set("seen", join(get("seen"), join(letter("hit"), letter("hit")))))));
  run(vm);
  assert.deepEqual([draws, vm.of("seen"), vm.told], [6, "111", []]);
  const x = made(flag(...fill("a", join("", "7"), "7"), set("b", position(get("a"), "7")),
    find(get("a"), join("", "7"), "text", set("c", letter("text")), set("c", -1))));
  assert.deepEqual([x.list("a"), x.of("b"), x.of("c")], [["7", 7], 1, 0]);
});
test("insertion accepts both ends and the empty list, only changes one copy and rejects bad inputs", () => {
  const vm = made(flag(...fill("a"), insert("a", 0, 1), insert("a", 1, 3), set("b", get("a")),
    insert("a", 1, 2), insert("a", 0, 0)));
  assert.deepEqual([vm.list("a"), vm.list("b"), vm.told], [[0, 1, 2, 3], [1, 3], []]);
  for (const invalid of [...[-1, 0.5, 5, "x"].map((i) => insert("a", i, 8)), insert("a", 0, empty()),
    insert("a", 0, b("dict_empty")), insert("a", 0, item(empty(), 0)), b("list_insert", { CELL: get("a"), VALUE: 1 }),
    b("list_insert", { CELL: get("a"), INDEX: 1 }), b("list_insert", { CELL: empty(), VALUE: 3, INDEX: 0 })]) {
    const count = vm.told.length;
    vm.runLoose("A", invalid); vm.tick();
    assert.deepEqual(vm.list("a"), [0, 1, 2, 3]); assert.equal(vm.told.length, count + 1, JSON.stringify(invalid));
  }
});
test("inserting before a waiting removal moves the registration, never the snapshot", () => {
  const vm = made(flag(...fill("a", "甲", "乙", "甲"), set("b", ""), each(get("a"), "it",
    set("b", join(get("b"), letter("it"))), when(same(letter("it"), "乙"), insert("a", 0, "丙"), wait(), remove("it")))));
  run(vm);
  assert.deepEqual([vm.list("a"), vm.of("b"), vm.told], [["丙", "甲", "甲"], "甲乙甲", []]);
});
test("insertions track separate cursors, including a nested walk, replacement and whole-list assignment", () => {
  const walk = (...edits) => made(flag(...fill("a", 1, 2, 3), each(get("a"), "outer",
    when(same(letter("outer"), 1), remove("outer")),
    when(same(letter("outer"), 2), each(get("a"), "inner",
      when(same(letter("inner"), 3), insert("a", 0, 9), ...edits, remove("outer"), remove("inner")))))));
  assert.deepEqual(walk().list("a"), [9]);
  assert.deepEqual(walk(put("a", 1, 2)).list("a"), [9, 2]);
  assert.deepEqual(walk(set("a", get("a"))).list("a"), [9, 2, 3]);
  const after = made(flag(...fill("a", 1, 2, 3, 4), each(get("a"), "e",
    when(same(letter("e"), 3), remove("e"), insert("a", 0, 8), remove("e")),
    when(same(letter("e"), 4), remove("e")))));
  assert.deepEqual(after.list("a"), [8, 1, 2]);
});
test("a newly inserted copy of the same actor survives removal and is released exactly once", () => {
  const { vm, one, two } = begun();
  vm.runLoose(vm.lilina, stack(set("spare", get("team")), each(get("team"), "q",
    insert("team", 0, letter("q")), wait(), remove("q"), remove("q")))); run(vm, 5);
  assert.deepEqual(vm.of("team").items.map((v) => v.actor), [two.actor, one.actor]);
  assert.deepEqual(vm.of("spare").items.map((v) => v.actor), [one.actor, two.actor]);
  vm.press("39"); assert.deepEqual(vm.ended, [two]);
  vm.runLoose(vm.lilina, stack(set("spare", empty()), set("chase", empty()))); run(vm);
  assert.deepEqual(vm.ended, [two]);
  vm.runLoose(vm.lilina, drop("team", 0)); run(vm);
  assert.deepEqual(vm.ended, [two]); assert.deepEqual(vm.told, []);
});

// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET · stage-blocks-14
const properties = ["x", "y", "direction", "size", "costumenumber", "costumename"];
test("chase reopened: prevent duplicate registrations, insert eight, locate seven, move and read seven, miss the author", () => {
  const p = parseProject(writeProject(chaseWork()), null), { vm, one, two } = begun(p);
  assert.equal(vm.sees("4"), "没找到");
  assert.equal(vm.sees("11"), "1"); assert.equal(vm.sees("3"), "0");
  assert.equal(vm.sees("22"), "2"); assert.equal(vm.sees("3"), "1");
  assert.deepEqual(vm.of("chase").items.map((v) => v.actor), [two.actor, one.actor]);
  assert.equal(vm.sees("4"), "30 / 60");
  assert.equal(vm.sees("7"), "90 / 100"); assert.equal(vm.sees("8"), "1 / 史莱姆 落地");
  vm.press("5"); run(vm, 2);
  assert.equal(vm.of("seen"), "55 / 85");
  assert.equal(vm.sees("7"), "75 / 120"); assert.equal(vm.sees("8"), "2 / 史莱姆 跳起");
  assert.equal(vm.sees("6"), "没找到"); assert.deepEqual(vm.told, []);
  assert.equal(vm.sees("9"), "42"); assert.match(vm.told[0], /找不到/);
  assert.equal(vm.sees("0"), "0");
});
test("the same six values via a computed reference, a role and the screen sprite itself, even after leaving", () => {
  let draws = 0;
  const p = chaseWork();
  p.sprites[1].scripts.blocks.push(stack(b("event_click"), b("scene_leave", {}, { TARGET: "_self_" })));
  const vm = play(p, () => { draws++; return 0.75; });
  vm.greenFlag(); run(vm); vm.press("12");
  const one = vm.whoIs(vm.of("seven")), two = vm.whoIs(vm.of("eight"));
  two.y = -120; p.sprites[1].name = "同名"; p.sprites[0].name = "同名";
  one.goesWith = "screen";
  Object.assign(vm.cameraOf(one), { x: 600, y: 200, zoom: 200, angle: 90 });
  vm.runLoose(vm.lilina, swap("chase")); run(vm);
  vm.wear(one, one.costumeIds[1]);
  p.costumes.find((c) => c.id === one.costumeId).name = "07";
  const from = () => b("op_choose", { COND: same(b("op_randomint", { A: 0, B: 1 }), 1), A: item(get("chase"), 0), B: get("eight") });
  const expected = [30, 60, 90, 100, 2, "07"];
  assert.deepEqual(properties.map((name) => vm.report(vm.lilina, read(name, from()))), expected);
  assert.equal(draws, 6);
  assert.deepEqual(properties.map((name) => vm.report(one.id, b((["x", "y", "direction"].includes(name) ? "motion_" : "looks_") + name), one)), expected);
  vm.runLoose(vm.lilina, role(get("seven"), vm.slime, "it", set("seen", read("costumename", letter("it"))))); run(vm);
  assert.equal(vm.of("seen"), "07");
  vm.clickSprite(one); run(vm);
  assert.equal(vm.has(one), false); assert.equal(vm.whoIs(vm.of("seven")), undefined);
  assert.deepEqual(properties.map((name) => vm.report(vm.lilina, read(name, get("seven")))), [NaN,NaN,NaN,NaN,NaN,null]);
  assert.ok(vm.told.length>0);
});
test("a spawn output works immediately, and every missing or unsuitable target is diagnosed at that input", () => {
  const p = chaseWork(), { vm } = begun(p), born = b("control_cloneabsolute", { X: 7, Y: 17 }, { TARGET: vm.slime });
  vm.runLoose(vm.lilina, stack(born, set("seen", read("y", letter(born.extraState.outs.actor))))); run(vm);
  assert.equal(vm.of("seen"), 17);
  const reopened = play(parseProject(writeProject({ ...p, variables: vm.state().variables }), null)), warnings = [];
  reopened.onDiagnostic = (d) => warnings.push(d);
  for (const name of properties) for (const [id, input] of [[vm.lilina, get("seven")], [vm.lilina, b("la_text", {}, { TEXT: "史莱姆" })],
    [p.sprites.find((s) => s.kind === "scene").id, me()], [p.sprites.find((s) => s.kind === "app").id, me()]]) {
    const result = reopened.report(id, read(name, input));
    assert.ok(result === null || Number.isNaN(result));
    assert.equal(warnings.at(-1).where, input.id);
  }
  assert.equal(warnings.length, 24);
});
test("the position tile is numeric, containment is boolean and costume names are text", () => {
  const blocks = [...walkBlocks(chaseWork().sprites[0].scripts.blocks)], names = knownNames(blocks);
  const type = (q) => knownKind(q, { kind: "value" }, names);
  assert.equal(type(letter("before")), "number");
  assert.equal(type(position(empty(), 0)), "number");
  assert.equal(type(contains(empty(), 0)), "boolean");
  assert.deepEqual(properties.map((name) => type(read(name, me()))), ["number", "number", "number", "number", "number", "text"]);
});
test("find the new blocks in either language and reject a saved position binding without a source id", () => {
  for (const [type, zh, en] of [["list_contains", "包含", "contains"], ["list_position", "第一次", "first index of"],
    ["control_ifposition", "没找到", "not found"], ["list_insert", "插队", "insert"], ["actor_costumename", "造型名", "costume title"],
    ["actor_y", "位置", "coordinate"], ["actor_direction", "朝向", "heading"], ["actor_size", "缩放", "scale"],
    ["actor_costumenumber", "造型号", "costume index"]]) {
    const aliases = otherNames(type).all;
    assert.ok(aliases.includes(zh) && aliases.includes(en), type);
  }
  const p = JSON.parse(writeProject(chaseWork()));
  const q = [...walkBlocks(p.sprites[0].scripts.blocks)].find((b) => b.type === "control_ifposition");
  delete q.extraState.index;
  assert.throws(() => parseProject(JSON.stringify(p), null), /control_ifposition.*index/);
});
