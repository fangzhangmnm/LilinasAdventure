// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
import assert from "node:assert/strict";
import { test } from "node:test";
import { b, get, me, same, set, stack, xOf } from "../experiments/actor-ref/work.mjs";
import { action, call, gap, param, word } from "../experiments/hand-over/work.mjs";
import { add, empty, item, join, letter } from "../experiments/lists/work.mjs";
import { count, del, dict, find, put, read, role, work } from "../experiments/lists/dictionary.mjs";
import { can, spawn, tell } from "../experiments/outputs/commands.mjs";
import { conditional, hit } from "../experiments/outputs/conditional.mjs";
import { reply, read as result } from "../experiments/outputs/replies.mjs";
import { answer, implementation } from "../experiments/outputs/declarations.mjs";
import { atKey } from "../src/dictionary.ts";
import { received } from "../src/game-talk.ts";
import { makeMask } from "../src/geometry.ts";
import { Holders } from "../src/holders.ts";
import { callOutputId } from "../src/procedures.ts";
import { knownNames, checkWires } from "../src/procedure-links.ts";
import { parseProject, walkBlocks, writeProject } from "../src/project.ts";
import { complex, nested } from "../src/tensor/index.ts";
import { ValueHolds } from "../src/value-holds.ts";
import { classify, eachIn, eachInAsync, glance, isEqual, order, visitIn } from "../src/values.ts";
import { Vm } from "../src/vm.ts";

const flag = (...body) => stack(b("event_onstage"), ...body), wait = (FRAMES = 1) => b("control_waitframes", { FRAMES });
const die = () => b("op_randomint", { A: 1, B: 2 }), plus = (A, B) => b("op_add", { A, B });
const mask = makeMask(8, 8, new Uint8Array(64).fill(1), 3);
function play(p = work()) {
  const [girl, slime] = p.sprites, warnings = [], ended = [];
  let draws = 0;
  const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, mask])), () => { draws++; return 0.9; });
  vm.onDiagnostic = (d) => warnings.push(d);
  vm.onEnd = (s) => ended.push(s);
  const tick = (n = 3) => { for (let i = 0; i < n; i++) vm.tick(); };
  vm.greenFlag(); tick();
  const value = (id) => vm.valueOf(vm.variables.get(id));
  const run = (...body) => { vm.runLoose(girl.id, stack(...body)); tick(); };
  const key = (k) => { vm.keyDown(k); vm.keyUp(k); tick(); return value("seen"); };
  return { vm, value, tick, run, key, girl, slime, warnings, ended, draws: () => draws };
}
const score = (key) => read(get("scores"), key), record = (k, v) => put("scores", k, v);
const reopen = (p) => parseProject(writeProject(p), null);

test("the two reopened games: a missing score, a zero, a replacement, removal, two 7s, two actors and a separate copy", () => {
  const { key, value, warnings } = play(reopen(work()));
  assert.equal(key("1"), "没找到"); assert.equal(key("2"), 0); assert.equal(key("3"), 12);
  assert.deepEqual(value("scores").pairs, [["小绿", 12]]);
  assert.equal(key("4"), "没找到"); assert.deepEqual(warnings, []);
  assert.equal(key("5"), "没找到"); assert.match(warnings[0].text, /没有键.*小绿/);
  assert.equal(key("6"), "文字 / 数字");
  const seven = value("kept"), eight = value("eight");
  assert.notEqual(seven.actor, eight.actor); assert.equal(seven.of, eight.of);
  assert.equal(key("7"), "32 / 5"); assert.deepEqual(value("team").items, [eight, seven]);
  assert.equal(key("8"), "32 / 77"); assert.equal(atKey(value("damage"), { ...eight }), 5);
  assert.equal(key("9"), "30 / -115"); assert.deepEqual(value("kept"), seven); assert.deepEqual(value("chosen"), eight);
  assert.equal(key("0"), "没认成史莱姆");
});

test("text, numbers and instances have separate key domains, and correspondence ignores insertion order", () => {
  const { run, value, warnings } = play();
  const seven = value("kept");
  run(record("7", "A"), record(7, "B"), record(" 7 ", "C"), record("", "empty"), record(0, 10), record(-0, 20),
    record(get("kept"), 30), record(seven.actor, 40), record("__proto__", 55), set("seen", count(get("scores"))));
  const d = value("scores"), copy = { pairs: d.pairs.slice().reverse() };
  assert.equal(value("seen"), 8);
  assert.deepEqual(["7", 7, " 7 ", "", 0, -0, { ...seven }, seven.actor, "__proto__"].map((k) => atKey(d, k)), ["A", "B", "C", "empty", 20, 20, 30, 40, 55]);
  assert.equal(classify(d).kind, "dict"); assert.ok(isEqual(d, copy)); assert.equal(order(d, copy), null);
  assert.ok(!isEqual(d, { pairs: [...copy.pairs.slice(1), ["different", 55]] }));
  assert.ok(!isEqual(d, { pairs: [...copy.pairs.slice(1), ["__proto__", 56]] }));
  run(del("scores", "7"), del("scores", "7"), set("seen", score(7)));
  assert.deepEqual([value("seen"), warnings], ["B", []]);
  assert.match(glance({ pairs: [["7", 1], [7, 2]] }), /"7" → 1.*7 → 2/);
});

test("false, empty text, zero, NaN, actors and bound actions are hits, even when read after replacement", () => {
  for (const [entry, expected] of [[same(0, 1), false], ["", ""], [0, 0], [b("op_divide", { A: 0, B: 0 }), NaN], [me(), "actor"], [action("something"), "action"]]) {
    const { run, value, warnings, girl } = play();
    run(record("x", entry), set("chosen", score("x")), find(get("scores"), "x", "v",
      stack(record("x", 3), wait(), set("seen", letter("v"))), set("seen", "missing")));
    const self = { actor: girl.id, of: girl.id };
    const want = expected === "actor" ? self : expected === "action" ? { action: "something", receiver: self } : expected;
    assert.deepEqual([value("chosen"), value("seen")], [want, want]);
    assert.deepEqual(warnings.map((d) => d.why), Number.isNaN(expected) ? ["result"] : []);
  }
});

test("missing direct reads skip consumers, invalid inputs blame the original socket and never enter either arm", () => {
  const { run, value, warnings, vm, girl } = play();
  run(set("seen", 42), set("seen", score("absent")), set("seen", plus(score("absent"), 1)),
    record("a", score("absent")), add("team", score("absent")), find(dict(), 10, "v", set("seen", 11)));
  assert.equal(value("seen"), 42); assert.equal(value("team").items.length, 2); assert.deepEqual(value("scores").pairs, []);
  assert.equal(vm.report(girl.id, score("absent")), null);
  for (const bad of [same(1, 1), empty(), dict(), b("op_divide", { A: 1, B: 0 }), b("op_divide", { A: 0, B: 0 }), action("x")]) {
    for (const op of [record(bad, 1), del("scores", bad), set("seen", score(bad)), find(get("scores"), bad, "x", set("seen", 2), set("seen", 3))]) {
      warnings.length = 0; run(op);
      assert.deepEqual(warnings.filter((d) => d.why === "key").map((d) => d.where), [bad.id]); assert.match(warnings.at(-1).text, /键.*有限数/);
    }
  }
  const bad = empty();
  run(find(bad, "x", "v", set("seen", 1), set("seen", 2)));
  assert.equal(warnings.at(-1).where, bad.id);
  run(record("x", dict()), record("y", empty()), add("team", dict()), put("team", "x", 0), set("chosen", 12));
  assert.deepEqual([value("scores").pairs, value("team").items.length, value("seen"), value("chosen")], [[], 2, 42, 12]);
});

test("both dictionary forms evaluate a computed dictionary and computed key once; a write also evaluates each side once", () => {
  const { run, value, draws, warnings } = play();
  const choose = () => b("op_choose", { COND: same(die(), 2), A: get("scores"), B: dict() });
  run(record(die(), die()), set("chosen", read(choose(), die())), find(choose(), die(), "x", set("seen", plus(letter("x"), letter("x")))));
  assert.deepEqual([draws(), value("chosen"), value("seen"), warnings], [6, 2, 4, []]);
});

test("typed and generic parameters and answers pass whole dictionaries; a dynamic item is checked on use", () => {
  for (const kind of ["dict", "value"]) {
    const p = work(), girl = p.sprites[0], site = call("echo", { d: get("scores") }), use = call("require", { d: score("x") });
    girl.scripts.blocks.push(implementation("echo", [word("传递"), gap("d", "字典", kind)], [gap("out", "原表", "dict")],
      wait(), answer("echo", { out: param("d") })), implementation("require", [word("只收字典"), gap("d", "表", "dict")], [], set("seen", "wrong")));
    girl.scripts.blocks.push(stack(b("event_key", {}, { KEY: "a" }), record("x", 42), site, set("copy", letter(callOutputId(site.id, "out"))),
      put("copy", "x", 55), set("seen", score("x")), use));
    const script = reopen(p), reports = [];
    checkWires(script.sprites[0].scripts.blocks, new Map(script.variables.map((v) => [v.id, v])), (b) => reports.push(b.id));
    assert.ok(!reports.includes(use.id));
    const { key, value, warnings } = play(script);
    assert.equal(key("a"), 42); assert.equal(atKey(value("copy"), "x"), 55);
    assert.equal(warnings.length, 1); assert.match(warnings[0].text, /字典.*数/);
  }
});

test("keys, values and action receivers count as separate holds. Sharing, overwriting, and removing release exactly once", () => {
  const ended = [], actors = new Holders((id) => ended.push(id)), h = new ValueHolds(actors);
  const a = { actor: "7", of: "slime" }, d = { pairs: [] };
  actors.add(a.actor, "seven"); h.hold(d);
  h.change(d, a, { action: "hit", receiver: a });
  assert.equal(actors.held.get("7").count, 3);
  actors.letGo("7"); h.hold(d);
  const copy = h.change(d, { ...a }, 40); h.hold(copy); h.release(d);
  assert.equal(actors.held.get("7").count, 3);
  h.change(d, a, 42); assert.equal(actors.held.get("7").count, 2);
  h.change(d, a); assert.deepEqual(ended, []);
  h.change(copy, a); assert.deepEqual(ended, ["seven"]);
  h.release(d); h.release(copy); assert.equal(h.collections.size, 0);
});

test("dictionary keys and items travel together across threads and a file, including pictures, tensors and lost actors", async () => {
  const p = work(), [girl, slime] = p.sprites;
  const actor = { actor: girl.id, of: girl.id }, clone = { actor: "old", of: slime.id }, image = p.costumes[0].image;
  const pairs = [[actor, nested([[1, 2]])], [1, complex(2, 3)], [clone, { action: "look", receiver: clone }], ["key", clone],
    ["p", { picture: "pic", dots: null, image, pixelated: true, unitsPerPixel: 1 }]];
  const d = { pairs }, order = [], visits = [];
  visitIn(d, (v) => visits.push(v)); assert.deepEqual(visits, pairs.flat());
  assert.deepEqual(eachIn(d, (v) => { order.push(v); return v; }), d); assert.deepEqual(order, visits);
  const decoded = await eachInAsync(d, async (v) => { if (v === actor) await new Promise((r) => setTimeout(r, 2)); return v; });
  let restored = 0;
  const copy = received(structuredClone(decoded), (v) => { restored++; return v; });
  assert.equal(restored, 1); assert.ok(isEqual(d, copy));
  p.variables.find((v) => v.id === "damage").value = copy;
  const file = reopen(p), saved = file.variables.find((v) => v.id === "damage").value;
  assert.ok(atKey(saved, "key").lost); assert.ok(atKey(saved, clone).receiver.lost); assert.ok(isEqual(saved, d));
  assert.deepEqual(JSON.parse(writeProject(file)), JSON.parse(writeProject(p)));
  file.variables.push({ id: "stored", name: "存档", spriteId: null, shown: false, value: saved });
  const { run, value, warnings } = play(file);
  run(set("damage", get("stored")), find(get("damage"), "key", "lost", set("seen", letter("lost")), set("seen", "absent")));
  assert.ok(value("seen").lost); assert.equal(atKey(value("damage"), value("kept")), undefined);
  run(role(get("seen"), slime.id, "bad", set("chosen", 0), set("chosen", 1)));
  assert.equal(value("chosen"), 1); assert.deepEqual(warnings, []);
});

test("bad pairs, duplicate keys, unrecognised targets and nested containers are refused", () => {
  const raw = JSON.parse(writeProject(work())), score = raw.variables.find((v) => v.id === "scores");
  for (const pairs of [[["a"]], [[true, 1]], [[{ number: "NaN" }, 1]], [[0, 1], [-0, 2]], [["x", 1], ["x", 2]], [[{ actor: "missing" }, 1]], [["x", { list: [] }]], [[2, { dict: [] }]]]) {
    score.value = { dict: pairs };
    assert.throws(() => parseProject(JSON.stringify(raw), null), /dictionary|sprite/);
  }
  const p = work(), q = [...walkBlocks(p.sprites[0].scripts.blocks)].find((b) => b.type === "control_ifrole");
  q.fields.TARGET = p.sprites.at(-1).id;
  assert.throws(() => reopen(p), /role condition/);
});

test("role uses the definition id, independent of names and receivers; two nested slimes keep their own references", () => {
  const p = conditional(), [maker, slime, crate] = p.sprites;
  slime.name = crate.name = "史莱姆";
  const move = (DX) => b("motion_changex", { DX });
  slime.scripts.blocks = slime.scripts.blocks.filter((q) => q.type === "data_board");
  crate.scripts.blocks = [hit(move(1))];
  const other = role(letter("box"), slime.id, "wrong", move(1000), move(1));
  const inner = role(letter("eight"), slime.id, "inside", stack(wait(), move(xOf(letter("outside"))), move(xOf(letter("inside")))));
  const outer = role(letter("seven"), slime.id, "outside", inner, move(1000));
  const boxCheck = b("control_if", { COND: can("hit", letter("box")), DO: move(2) });
  const slimeCheck = b("control_if", { COND: can("hit", letter("seven")), DO: move(1000) });
  maker.scripts.blocks = [flag(spawn(slime.id, "seven", 7), spawn(slime.id, "eight", 8), spawn(crate.id, "box", 40),
    wait(), other, boxCheck, slimeCheck, outer, role(me(), maker.id, "myself", move(4)))];
  const list = [...walkBlocks(maker.scripts.blocks)], names = knownNames(list);
  for (const branch of [other, inner, outer]) assert.equal(names.get(branch.extraState.index), "actor");
  for (const name of ["史莱姆", "新名字"]) {
    slime.name = name;
    const { vm, warnings, tick } = play(structuredClone(p)); tick(4);
    assert.deepEqual([vm.sprite(maker.id).x, warnings], [maker.x + 1 + 2 + 7 + 8 + 4, []]);
  }
});

test("a role picks once, survives a change of selection, reads live positions and never changes the author", () => {
  const { value, run, vm, girl, slime, warnings, draws } = play();
  const chosen = item(get("team"), b("op_subtract", { A: die(), B: 1 }));
  const match = role(chosen, slime.id, "actor", stack(set("team", empty()), set("eight", ""), wait(), set("chosen", letter("actor")),
    set("seen", join(xOf(letter("actor")), join("/", xOf(me()))))));
  const who = vm.whoIs(value("eight"));
  vm.runLoose(girl.id, match); vm.tick(); who.x = 93; vm.tick(); vm.tick();
  assert.deepEqual([draws(), value("seen"), value("chosen").actor, warnings], [1, "93/-115", who.actor, []]);
  const wrong = b("la_text", {}, { TEXT: "史莱姆" });
  run(role(wrong, slime.id, "bad", set("seen", 1), set("seen", 2)));
  assert.equal(value("seen"), "93/-115"); assert.equal(warnings[0].where, wrong.id);
});

test("a retained departed actor matches a role but cannot receive a command after waiting. Releasing the binding ends it", () => {
  const p = conditional(), [maker, slime] = p.sprites;
  const move = (DX) => b("motion_changex", { DX });
  slime.scripts.blocks = [hit(move(100)), ...slime.scripts.blocks.filter((q) => q.type === "data_board"), flag(b("scene_leave", {}, { TARGET: "_self_" }))];
  maker.scripts.blocks = [flag(spawn(slime.id, "seven", 7), wait(2), role(letter("seven"), slime.id, "picked",
    stack(wait(), move(xOf(letter("picked"))), tell("hit", letter("picked"), { damage: 4 })), move(1000)))];
  const { vm, tick, ended, warnings } = play(reopen(p)); tick(5);
  assert.equal(vm.sprite(maker.id).x, maker.x + 7);
  assert.equal(warnings.length, 1); assert.match(warnings[0].text, /离场/);
  assert.equal(ended.filter((s) => s.clone && s.id === slime.id).length, 1);
});

test("dictionary and role bindings release on red stop after clearing every cell carrying the actor", () => {
  const { vm, girl, slime, value, warnings, ended, tick } = play();
  const actor = value("kept"), seven = vm.whoIs(actor);
  vm.runLoose(girl.id, stack(record(get("kept"), get("kept")), find(get("scores"), get("kept"), "entry",
    role(letter("entry"), slime.id, "bound", stack(set("scores", dict()), set("kept", ""), set("team", empty()), set("chosen", ""),
      wait(40), set("seen", join(xOf(letter("bound")), xOf(letter("entry")))))))));
  vm.tick();
  assert.equal(vm.holders.held.get(actor.actor).count, 3);
  vm.stopAll(); tick();
  assert.deepEqual(warnings, []); assert.equal(ended.filter((s) => s === seven).length, 1);
});

test("a directed reply can return a dictionary and a sprite. The sender looks up and recognises that same instance", () => {
  const p = work(), [maker, slime] = p.sprites;
  const request = tell("describe", get("kept"), { table: get("damage") });
  slime.scripts.blocks.push(reply("describe", [word("报告"), gap("table", "伤害表", "dict")],
    [gap("copy", "抄件", "dict"), gap("self", "应答者", "actor")],
    wait(), answer("describe", { copy: param("table"), self: me() })));
  maker.scripts.blocks.push(stack(b("event_key", {}, { KEY: "a" }), put("damage", get("kept"), 32), request,
    set("copy", result(request, "copy")), put("damage", get("kept"), 55),
    role(result(request, "self"), slime.id, "matched",
      find(get("copy"), letter("matched"), "amount", set("seen", plus(letter("amount"), xOf(letter("matched"))))))));
  const { key, value, warnings, tick } = play(reopen(p));
  key("a"); tick(6);
  assert.deepEqual([value("seen"), atKey(value("damage"), value("kept")), warnings], [62, 55, []]);
});
