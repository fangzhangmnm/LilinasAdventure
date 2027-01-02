// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
import assert from "node:assert/strict";
import { test } from "node:test";
import { action, b, call, define, game, gap, param, press, stack, word } from "../experiments/hand-over/work.mjs";
import { can, commands, height, piece, receive, spawn, tell } from "../experiments/outputs/commands.mjs";
import { answer, implementation } from "../experiments/outputs/declarations.mjs";
import { makeMask } from "../src/geometry.ts";
import { checkWires, syncDeclarations } from "../src/procedure-links.ts";
import { callOutputId, renewProcedures } from "../src/procedures.ts";
import { parseProject, walkBlocks, writeProject } from "../src/project.ts";
import { Vm } from "../src/vm.ts";
import { listen } from "./told.mjs";

const me = () => b("actor_me"), x = () => b("motion_x"), myX = () => b("actor_x", { WHO: me() });
const up = (DY) => b("motion_changey", { DY }), move = (DX) => b("motion_changex", { DX });
const wait = () => b("control_waitframes", { FRAMES: 1 }), flag = (...body) => stack(b("event_onstage"), ...body);
const ask = (who = me()) => can("height", who), send = (who = me(), h = 24) => tell("height", who, { h });
const hat = (...body) => receive("height", height(), ...body);
const when = (COND, ...body) => b("control_if", { COND, DO: stack(...body) });
const mask = makeMask(8, 8, new Uint8Array(64).fill(1), 3);
const pair = () => {
  const p = game([]);
  p.sprites[0].y = -144;
  p.sprites[1].onStage = false;
  return p;
};
const run = (vm, n = 1) => { while (n-- > 0) vm.tick(); };
function play(project, random = () => 0.5) {
  const p = parseProject(writeProject(project)), vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, mask])), random);
  const warnings = [];
  listen(vm, warnings, (d) => d);
  vm.greenFlag(); run(vm);
  const [maker, spike] = p.sprites.map((s) => vm.sprite(s.id));
  const clones = vm.sprites.filter((s) => s.clone).sort((a, b) => a.x - b.x);
  return { vm, warnings, maker, spike, clones };
}

test("a number straight from spawn selects only eight, also after a rename and reopen", () => {
  for (const name of ["设置高度", "抬起来"]) {
    const p = commands();
    p.sprites[1].scripts.blocks[0].extraState.parts[0].text = name;
    const { maker, spike, clones, warnings } = play(p);
    assert.deepEqual(clones.map((s) => [s.x, s.y, s.bubble]), [[-96, -72, "7 号 · y = -72"], [96, 24, "8 号 · y = 24"]]);
    assert.deepEqual([maker.y, spike.y], [-144, 0]); assert.deepEqual(warnings, []);
  }
});

test("a returned number reaches exactly its instance. A missing return skips the command", () => {
  const p = pair(), [a, other] = p.sprites;
  const site = call("make"), result = () => piece(callOutputId(site.id, "sprite"));
  const make = implementation("make", [word("生成一只")], [gap("sprite", "新角色", "actor")],
    spawn(other.id, "seven", 7), spawn(other.id, "eight", 8), answer("make", { sprite: piece("eight") }));
  a.scripts.blocks = [flag(site, when(ask(result()), send(result())), move(1)), make];
  other.scripts.blocks = [hat(up(param("h")))];
  const { clones, maker, warnings } = play(p);
  assert.deepEqual(clones.map((s) => s.y), [-72, -48]);
  assert.equal(maker.x, 1); assert.deepEqual(warnings, []);
  delete make.next.block.next.block.next;
  const failed = play(p);
  assert.deepEqual(failed.clones.map((s) => s.y), [-72, -72]); assert.equal(failed.maker.x, 1);
  assert.ok(failed.warnings.some((d) => d.where === make.id));
});

test("evaluate target and arguments once in caller, wait as the receiver, restore the caller", () => {
  const p = pair(), [a, other] = p.sprites;
  let calls = 0;
  const die = () => b("op_randomint", { A: 1, B: 6 });
  const who = b("op_choose", { COND: b("op_gt", { A: die(), B: 3 }), A: piece("eight"), B: piece("seven") });
  a.x = 20;
  a.scripts.blocks = [flag(spawn(other.id, "seven", 7), spawn(other.id, "eight", 8),
    send(who, b("op_add", { A: x(), B: die() })), up(myX()))];
  other.scripts.blocks = [hat(wait(), b("motion_sety", { Y: param("h") }), move(myX()))];
  const { vm, maker, clones, warnings } = play(p, () => { calls++; return 0.5; });
  assert.equal(maker.y, -144); assert.equal(calls, 2);
  run(vm, 3);
  assert.deepEqual(clones.map((s) => [s.x, s.y]), [[7, -72], [16, 24]]);
  assert.equal(maker.y, -124); assert.equal(calls, 2); assert.deepEqual(warnings, []);
});

test("two roles choose different bodies, calls and actions remain private, broadcasting only notifies listeners", () => {
  const p = pair(), [a, other] = p.sprites;
  p.messages = [{ id: "height", name: "设置高度" }];
  const listener = () => stack(b("event_received", {}, { MESSAGE: "height" }), move(1000));
  const local = () => define("private", [word("设置高度"), gap("private-height", "高度", "number")], move(param("private-height")));
  a.scripts.blocks = [hat(up(param("h"))), local(), listener(), flag(spawn(other.id, "eight", 8),
    when(ask(piece("eight")), send(piece("eight"))), send(), call("private", { "private-height": 3 }), press(action("private"), 4))];
  other.scripts.blocks = [local(), listener(), receive("other", [word("设置高度"), gap("k", "高度", "number")], move(100)), hat(move(param("h")))];
  const raw = JSON.parse(writeProject(p));
  assert.deepEqual(raw.sprites[1].scripts.blocks.at(-1).extraState, { id: "height" });
  const { vm, maker, clones: [eight], warnings } = play(p);
  assert.deepEqual([maker.x, maker.y, eight.x, eight.y], [7, -120, 32, -72]);
  vm.runLoose(a.id, b("event_broadcast", { MESSAGE: "设置高度" })); run(vm, 3);
  assert.deepEqual([maker.x, maker.y, eight.x, eight.y], [1007, -120, 1032, -72]);
  assert.deepEqual(warnings, []);
});

test("two hats are ambiguous in both orders. Capability checks perform no commands and emit no diagnostics", () => {
  for (const order of [[1, 2], [2, 1]]) {
    const hats = order.map((n) => hat(move(n))), cmd = send();
    const p = game([...hats, flag(when(ask(), up(8)), cmd, up(1))]);
    const seen = [];
    checkWires(hats, new Map(), (b, _, why) => seen.push([b.id, why]));
    assert.deepEqual(new Set(seen.map(([id]) => id)), new Set(hats.map((h) => h.id)));
    const { vm, maker, warnings } = play(p);
    assert.deepEqual([maker.x, maker.y], [0, 1]); assert.equal(warnings.length, 1);
    assert.equal(warnings[0].where, cmd.id); assert.match(warnings[0].text, /多顶帽子/);
    vm.setScripts(maker.id, [hats[1]]);
    assert.equal(vm.report(maker.id, ask()), true); assert.equal(maker.x, 0);
    vm.runLoose(maker.id, cmd); run(vm); assert.equal(maker.x, order[1]);
  }
});

test("missing hat, same-name replacement and same-name private block cannot take an old call", () => {
  const cmd = send(), p = game([define("private", height(), up(10)), receive("replacement", height(), up(20)), flag(when(ask(), up(1)), cmd)]);
  const { maker, warnings } = play(p);
  assert.equal(maker.y, 0); assert.equal(warnings.length, 1);
  assert.equal(warnings[0].where, cmd.id); assert.match(warnings[0].text, /没有接/);
});

test("a positive answer cannot outlive a clone. No fallback to seven or the original", () => {
  const p = pair(), [a, other] = p.sprites, cmd = send(piece("eight"));
  a.scripts.blocks = [flag(spawn(other.id, "seven", 7), spawn(other.id, "eight", 8),
    when(ask(piece("eight")), up(1), wait(), wait(), when(ask(piece("eight")), up(100)), cmd, up(2)))];
  other.scripts.blocks = [hat(move(100)), flag(when(b("op_equals", { A: x(), B: 8 }), wait(), b("scene_leave", {}, { TARGET: "_self_" })))];
  const { vm, maker, spike, clones, warnings } = play(p);
  const eight = clones.find((s) => s.x === 8);
  run(vm, 5);
  assert.deepEqual(vm.sprites.filter((s) => s.clone).map((s) => s.x), [7]);
  assert.deepEqual([maker.y, spike.x], [-141, 110]); assert.equal(warnings.length, 1);
  assert.equal(warnings[0].where, cmd.id); assert.match(warnings[0].text, /不存在/);
  assert.equal(vm.whoIs({ actor: eight.actor, of: other.id }), undefined);
});

test("defaults, named arguments and private calls keep their own field identities", () => {
  const parts = [word("升高"), { ...gap("bonus", "额外", "number"), default: "3" }, gap("dy", "步长", "number")];
  const body = receive("rise", parts, call("local", { amount: param("dy") }), up(param("bonus")));
  const privateStep = define("local", [word("升高"), gap("amount", "高度", "number")], up(param("amount")));
  const p = game([flag(tell("rise", me(), { dy: 7 }), tell("rise", me(), { dy: 8, bonus: 6 })), body, privateStep]);
  const { maker, warnings } = play(p);
  assert.equal(maker.y, 24); assert.deepEqual(warnings, []);
});

test("recipient and argument types are checked on the same sockets in the editor and VM", () => {
  for (const [bad, key, why] of [[send("8"), "WHO", /角色/], [send(8), "WHO", /角色/], [send(me(), me()), "ARG_h", /高度.*数.*角色号码/]]) {
    const p = game([hat(move(30)), flag(bad, up(2))]), issues = [];
    checkWires(p.sprites[0].scripts.blocks, new Map(), (b, slot, text) => issues.push([b.id, slot, text]));
    assert.equal(issues.length, 1); assert.deepEqual(issues[0].slice(0, 2), [bad.id, key]); assert.match(issues[0][2], why);
    const { maker, warnings } = play(p);
    assert.deepEqual([maker.x, maker.y], [0, 2]); assert.equal(warnings.length, 1);
    assert.equal(warnings[0].where, bad.id); assert.match(warnings[0].text, why);
  }
});

test("a sender without a hat follows the field across edits, defaults and undo. Its target stays wired", () => {
  const p = commands(), [a, other] = p.sprites, hat = other.scripts.blocks[0], cmd = [...walkBlocks(a.scripts.blocks)].find((b) => b.type === "procedures_tell");
  const old = hat.extraState, who = cmd.inputs.WHO, h = cmd.inputs.ARG_h;
  a.scripts.blocks.push(send(me(), "12"));
  const edit = (parts) => {
    const previous = structuredClone(other.scripts.blocks), changed = [];
    hat.extraState = { id: old.id, parts };
    syncDeclarations(other, p.sprites, (s) => changed.push(s.id), previous);
    assert.deepEqual(changed, [a.id]); assert.equal(cmd.inputs.WHO, who);
    parseProject(writeProject(p));
  };
  edit([word("改名"), { ...old.parts[1], default: "24" }]); assert.equal(cmd.inputs.ARG_h, h);
  edit([word("改名"), { ...old.parts[1], default: "30" }]); assert.equal(h.shadow.fields.TEXT, "30");
  assert.equal(a.scripts.blocks[1].inputs.ARG_h.shadow.fields.TEXT, "12");
  edit([word("换口"), gap("new", "高度", "number")]); assert.deepEqual(Object.keys(cmd.inputs), ["WHO"]);
  edit(old.parts); assert.equal(cmd.inputs.ARG_h, h);
  const copy = structuredClone([hat, cmd]);
  renewProcedures([...walkBlocks(copy)]);
  assert.deepEqual(copy, [hat, cmd]);
});

test("the file rejects mixed declarations, missing IDs, extra sockets and an invalid output on a command", () => {
  for (const damage of [
    (h, c) => { delete c.extraState.procedure; },
    (h, c) => { c.inputs.ARG_oops = c.inputs.ARG_h; },
    (h) => { h.extraState.outputs = [gap("more", "更多", "value")]; },
    (h, c, asks) => { asks.inputs.ARG_h = c.inputs.ARG_h; },
    (h, c, asks, p) => { p.sprites[0].scripts.blocks.push({ ...define("height", height()), extraState: { id: "height" } }); },
  ]) {
    const p = JSON.parse(writeProject(commands())), all = [...walkBlocks(p.sprites[0].scripts.blocks)];
    damage(p.sprites[1].scripts.blocks[0], all.find((q) => q.type === "procedures_tell"), all.find((q) => q.type === "procedures_can"), p);
    assert.throws(() => parseProject(JSON.stringify(p)), /command|declaration|socket|broken output/);
  }
});

test("a recursive command can stop its own instance from inside a handed action without cutting its caller", () => {
  const p = pair(), [a, other] = p.sprites;
  a.scripts.blocks = [flag(spawn(other.id, "seven", 7), send(piece("seven"), 2), move(5))];
  other.scripts.blocks = [hat(when(b("op_gt", { A: param("h"), B: 0 }),
    send(me(), b("op_subtract", { A: param("h"), B: 1 }))), wait(), press(action("stop"), 8), move(900)),
    define("stop", [word("停"), gap("n", "数", "number")], up(param("n")), b("control_stopscripts", {}, { WHO: "self" }))];
  const { vm, maker, clones: [seven], warnings } = play(p);
  run(vm, 5);
  assert.deepEqual([vm.running, maker.x, seven.x, seven.y, vm.has(seven)], [false, 5, 7, -64, true]);
  assert.deepEqual(warnings, [], "a command with no reply has no answer to lose");
});
