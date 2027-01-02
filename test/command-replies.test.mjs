// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
import assert from "node:assert/strict";
import { test } from "node:test";
import { b, game, gap, get, param, set, stack, word } from "../experiments/hand-over/work.mjs";
import { can, piece, spawn, tell } from "../experiments/outputs/commands.mjs";
import { answer } from "../experiments/outputs/declarations.mjs";
import { read, replies, reply } from "../experiments/outputs/replies.mjs";
import { Trial } from "../experiments/bindings-4/trial.mjs";
import { makeMask } from "../src/geometry.ts";
import { parseProject, walkBlocks, writeProject } from "../src/project.ts";
import { checkWires, syncDeclarations } from "../src/procedure-links.ts";
import { callOutputId, renewProcedures } from "../src/procedures.ts";
import { Vm } from "../src/vm.ts";

const flag = (...body) => stack(b("event_onstage"), ...body);
const wait = (FRAMES = 1) => b("control_waitframes", { FRAMES });
const move = (DX) => b("motion_changex", { DX }), up = (DY) => b("motion_changey", { DY });
const eq = (A, B) => b("op_equals", { A, B }), me = () => b("actor_me"), x = () => b("motion_x");
const when = (COND, ...body) => b("control_if", { COND, DO: stack(...body) });
const number = (id = "n") => gap(id, "编号", "number"), actor = (id) => gap(id, "角色", "actor");
const result = (n) => answer("ask", { n }), hat = (...body) => reply("ask", [word("报数")], [number()], ...body);
const tick = (vm, n = 1) => { while (n-- > 0) vm.tick(); };
const mask = makeMask(8, 8, new Uint8Array(64).fill(1), 3);
function play(p, Machine = Vm) {
  const vm = new Machine(parseProject(writeProject(p)), new Map(p.costumes.map((c) => [c.id, mask])));
  const warnings = [], ended = [];
  vm.onDiagnostic = (d) => warnings.push(d);
  vm.onEnd = (s) => ended.push(s);
  vm.clock = () => 0;
  vm.greenFlag(); vm.tick();
  const [a, z] = p.sprites.map((s) => vm.sprite(s.id));
  return { vm, a, z, warnings, ended, values: (...keys) => keys.map((k) => a.own.get(k)) };
}
function pair(initial = {}) {
  const cells = Object.keys(initial);
  const p = game([], cells.map((id) => ({ id, name: id, value: initial[id] }))), [a, z] = p.sprites;
  if (cells.length) a.scripts.blocks.push(b("data_board", {}, { TITLE: "" }, { cells }));
  z.onStage = false;
  return { p, a: a.scripts.blocks, z: z.scripts.blocks, id: z.id };
}

test("one declaration, different answers. The same damage body returns both fields by command and by local call", () => {
  const p = replies(), raw = JSON.parse(writeProject(p));
  assert.deepEqual(raw.sprites[2].scripts.blocks[0].extraState, { id: "step" });
  const { vm, a, values, warnings } = play(p);
  const spike = vm.whoIs(a.own.get("target"));
  assert.deepEqual(values("a", "b"), [false, true]);
  assert.equal(spike.y, 16);
  for (const [hp, down] of [[5, false], [0, true]]) {
    vm.clickSprite(a); vm.tick();
    assert.equal(spike.own.get("hp"), hp); assert.match(a.bubble, new RegExp(hp + ".*" + down, "s"));
  }
  vm.setValueIn(spike, vm.variables.get("hp"), 10);
  for (const [hp, down] of [[5, false], [0, true]]) {
    vm.clickSprite(spike); vm.tick();
    assert.equal(spike.own.get("hp"), hp); assert.match(spike.bubble, new RegExp(hp + ".*" + down, "s"));
  }
  assert.deepEqual(warnings, []);
});

test("a failed damage answer has the same error at its source and the same single deduction through either entrance", () => {
  const p = replies();
  const broken = [...walkBlocks(p.sprites[1].scripts.blocks)].find((q) => q.type === "procedures_return" && q.extraState.procedure === "take");
  broken.inputs.ARG_down = { block: x() };
  const run = (local) => {
    const { vm, a, warnings } = play(p);
    const spike = vm.whoIs(a.own.get("target"));
    vm.clickSprite(local ? spike : a); vm.tick();
    assert.equal(spike.own.get("hp"), 5);
    assert.equal(warnings[0].where, broken.id);
    assert.match(warnings[0].text, /倒下了吗.*真或假.*数/);
    assert.doesNotMatch((local ? spike : a).bubble ?? "", /倒下/);
    return warnings[0].text;
  };
  assert.equal(run(true), run(false));
});

test("seven takes two frames, eight takes one. Selection changes in flight. Capability and repeated reads do no work", () => {
  const { p, a, z, id } = pair({ chosen: 0, eight: 0, slow: 0, fast: 0 });
  const slow = tell("ask", get("chosen")), fast = tell("ask", get("eight"));
  a.push(flag(spawn(id, "s", 7), spawn(id, "e", 8), set("chosen", piece("s")), set("eight", piece("e")),
    when(can("ask", get("chosen")), slow, set("slow", read(slow, "n")), move(read(slow, "n")))),
    flag(set("chosen", get("eight")), fast, set("fast", read(fast, "n"))), flag(wait(), up(1)));
  z.push(hat(up(1), wait(b("op_subtract", { A: 9, B: x() })), result(x())));
  const { vm, a: root, values, warnings } = play(p);
  assert.deepEqual(values("fast", "slow"), [0, 0]); assert.equal(vm.whoIs(root.own.get("chosen")).x, 8);
  vm.tick(); assert.deepEqual([...values("fast", "slow"), root.y], [8, 0, 1]);
  vm.tick(); assert.deepEqual([...values("fast", "slow"), root.x], [8, 7, 7]);
  assert.deepEqual(vm.sprites.filter((s) => s.clone).map((s) => s.y), [-71, -71]);
  assert.deepEqual([vm.running, warnings], [false, []]);
});

test("two callers enter one instance, which calls back into the first sprite and waits on its two separate arguments", () => {
  const { p, a, z, id } = pair({ target: 0 });
  const ask = (n) => tell("compute", get("target"), { who: me(), v: n });
  const one = ask(1), two = ask(2), inner = tell("double", param("who"), { i: param("v") });
  a.push(flag(spawn(id, "s", 7), set("target", piece("s")), one, move(read(one, "n"))), flag(two, up(read(two, "n"))),
    reply("double", [word("两倍"), number("i")], [number("out")], wait(param("i")),
      answer("double", { out: b("op_add", { A: param("i"), B: param("i") }) })));
  z.push(reply("compute", [word("问回去"), actor("who"), number("v")], [number()], inner,
    answer("compute", { n: b("op_add", { A: x(), B: read(inner, "out") }) })));
  const { vm, a: root, warnings } = play(p);
  vm.tick(); assert.deepEqual([root.x, root.y], [9, 0]);
  vm.tick(); assert.deepEqual([root.x, root.y, vm.running, warnings], [9, 11, false, []]);
});

test("waiting through an edit: changed body on next call, names and order are harmless, incompatible edits interrupt even a long wait", () => {
  for (const how of ["rename", "replace", "remove", "type", "wire", "wait", "move"]) {
    const { p, a, z, id } = pair({ n: -1 });
    const site = tell("ask", piece("s")), ask = hat(up(1), wait(how === "rename" ? 1 : 100), result(7));
    a.push(flag(spawn(id, "s", 7), site, set("n", read(site, "n")), move(1)));
    z.push(ask);
    const { vm, a: root, warnings, values } = play(p), guest = vm.sprites.find((s) => s.clone);
    const changed = structuredClone(ask);
    if (how === "rename") changed.extraState.outputs[0].name = "新编号";
    if (how === "type") changed.extraState.outputs[0].kind = "text";
    if (how === "wire") changed.extraState.outputs[0].param = "new";
    if (how === "wait") changed.next.block.next.block = result(99);
    if (how === "move") {
      const action = changed.next.block, pause = action.next.block;
      stack(changed, pause, action, pause.next.block);
    }
    if (how === "replace") changed.extraState.id = "new";
    vm.setScripts(id, how === "remove" ? [] : [changed]);
    vm.tick();
    assert.deepEqual([guest.y, root.x, vm.running], [-71, 1, false], how);
    if (how === "rename") {
      assert.deepEqual(values("n"), [7]); assert.deepEqual(warnings, []);
      vm.setScripts(id, [hat(result(8))]);
      vm.toggleStack(root.id, a.at(-1).id); vm.tick(); assert.deepEqual(values("n"), [8]);
    } else {
      assert.deepEqual(values("n"), [-1]); assert.equal(warnings[0].where, site.id); assert.match(warnings[0].text, /点名中断/);
      if (how === "replace") {
        vm.toggleStack(root.id, a.at(-1).id); vm.tick();
        assert.deepEqual(values("n"), [-1]); assert.ok(warnings.some((q) => /没有接/.test(q.text)));
      }
    }
  }
});

test("a wait in the private implementation cannot strand a command when that implementation is removed", () => {
  const p = replies(), blocks = p.sprites[1].scripts.blocks;
  const take = blocks.find((q) => q.extraState?.id === "take");
  const first = take.next.block;
  stack(first, wait(100), first.next.block);
  const { vm, a, warnings } = play(p), spike = vm.whoIs(a.own.get("target"));
  vm.clickSprite(a); vm.tick();
  assert.deepEqual([spike.own.get("hp"), vm.running], [5, true]);
  vm.setScripts(spike.id, blocks.filter((q) => q !== take));
  vm.tick();
  assert.deepEqual([spike.own.get("hp"), vm.running], [5, false]);
  assert.match(warnings[0].text, /点名中断/);
  assert.doesNotMatch(a.bubble ?? "", /倒下/);
});

test("false is an answer. A missed condition, lost hat, bad field or departing clone on the second round cannot remove a second entry", () => {
  for (const how of ["try", "is", "hat", "type", "off", "halt"]) {
    const { p, a, z, id } = pair({ list: { items: [1, 2] }, ok: true });
    const site = tell("step", piece("s")), value = () => read(site, "exit");
    if (how === "try" || how === "is") {
      site.extraState.condition = how;
      site.extraState.otherwise = true;
      site.inputs.ELSE = { block: up(1) };
      if (how === "is") site.fields.TARGET = id;
      site.inputs.WHO.block = b("op_choose", { COND: eq(piece("i"), 1), A: piece("s"), B: me() });
    }
    const end = answer("step", { exit: eq(1, 2) });
    const step = reply("step", [word("推进一帧")], [gap("exit", "是否退出本表", "boolean")],
      ...(["off", "halt"].includes(how) ? [when(eq(x(), 8), how === "off" ? b("scene_leave", {}, { TARGET: "_self_" }) : b("control_stopscripts", {}, { WHO: "self" })), move(1)] : []), end);
    z.push(step);
    const each = b("control_foreach", { LIST: get("list"), DO: stack(site, set("ok", value()),
      when(b("op_not", { A: value() }), b("list_removecurrent", { ITEM: piece("i") })), wait()) },
      { INDEX: "序号", PACE: "none" }, { index: "i" });
    a.push(flag(spawn(id, "s", 7), each, move(1)));
    const { vm, a: root, values, warnings } = play(p);
    assert.deepEqual(values("ok", "list"), [false, { items: [2] }], how);
    assert.deepEqual(warnings, []);
    vm.setValueIn(root, vm.variables.get("ok"), true);
    if (how === "hat") vm.setScripts(id, []);
    if (how === "type") { end.inputs.ARG_exit.block = x(); vm.setScripts(id, z); }
    tick(vm, 2);
    assert.deepEqual(values("ok", "list"), [true, { items: [2] }], how);
    assert.deepEqual([root.x, root.y, vm.running], [1, ["try", "is"].includes(how) ? 1 : 0, false]);
    assert.ok(warnings.some((q) => /没有可用的回答/.test(q.text)), how);
  }
});

test("argument, roster and answer holds survive only until the last use. Interrupt and red stop never deliver late", () => {
  for (const how of ["normal", "interrupt", "stop", "off"]) {
    const { p, a, z, id } = pair({ roster: { items: [] } });
    p.messages.push({ id: "cancel", name: "cancel" });
    const list = (key) => gap(key, "名单", "list");
    const site = tell("echo", piece("s"), { who: piece("other"), all: get("roster") });
    const body = stack(site, wait(), move(b("actor_x", { WHO: read(site, "out") })), up(b("list_length", { LIST: read(site, "copy") })));
    const call = how === "interrupt" ? b("control_interruptible", { DO: body }, { MESSAGE: "cancel" }) : body;
    a.push(flag(spawn(id, "s", 7), spawn(id, "other", 8), b("list_add", { CELL: get("roster"), VALUE: piece("other") }), call),
      flag(set("roster", b("list_empty"))));
    z.push(reply("echo", [word("照抄"), actor("who"), list("all")], [actor("out"), list("copy")],
      wait(3), answer("echo", { out: param("who"), copy: param("all") })),
      flag(wait(), when(eq(x(), how === "off" ? 7 : 8), b("scene_leave", {}, { TARGET: "_self_" }))));
    const { vm, a: root, warnings, ended } = play(p);
    vm.tick();
    if (how === "interrupt") vm.runLoose(root.id, b("event_broadcast", { MESSAGE: "cancel" }));
    if (how === "stop") vm.stopAll();
    tick(vm, 7);
    assert.deepEqual([root.x, root.y, vm.running], how === "normal" ? [0, 1, false] : [0, 0, false], how);
    if (how === "off") assert.match(warnings[0].text, /中断/);
    else if(how==="normal") assert.match(warnings[0].text,/读不出来/); else assert.deepEqual(warnings,[]);
    if (how !== "stop") assert.deepEqual(ended.map((s) => s.x), [how === "off" ? 7 : 8]);
    vm.stopAll(); vm.stopAll(); vm.goOff(root.parent.id);
    assert.deepEqual(ended.map((s) => s.x).sort(), [7, 8], how);
  }
});

test("forced deletion and re-creation of the same original cannot redirect the pending reply or its old recipient", () => {
  const { p, a, z, id } = pair({ target: 0, got: -1 });
  p.variables[0].value = { actor: id, of: id };
  p.sprites[1].onStage = true;
  const site = tell("ask", get("target"));
  a.push(flag(site, set("got", read(site, "n")), move(1)));
  z.push(hat(up(1), wait(3), result(7)));
  const { vm, a: root, z: old, warnings, ended, values } = play(p, Trial);
  vm.force(old);
  vm.addSprite(p.sprites[1]);
  const fresh = vm.sprite(id);
  assert.notEqual(fresh.actor, old.actor);
  tick(vm, 5);
  assert.deepEqual([root.x, fresh.y, ...values("got")], [1, 0, -1]);
  assert.equal(ended.filter((s) => s === old).length, 1);
  assert.match(warnings[0].text, /点名中断/);
  vm.toggleStack(root.id, a.at(-1).id); tick(vm, 5);
  assert.equal(fresh.y, 0);
  vm.setValueIn(root, vm.variables.get("target"), { actor: fresh.actor, of: id });
  vm.toggleStack(root.id, a.at(-1).id); tick(vm, 5);
  assert.deepEqual([fresh.y, ...values("got"), vm.running], [1, 7, false]);
});

test("remote fields follow their ids through copy, edits and undo. Sender-only scripts have type information", () => {
  const p = replies(), [s, other, brush] = p.sprites, hats = other.scripts.blocks;
  const sender = s.scripts.blocks, step = hats[0], previous = structuredClone(hats);
  const issue = () => {
    const found = [];
    checkWires(sender, new Map(), (b, input, why) => found.push([b.id, input, why]), p.sprites);
    return found;
  };
  assert.deepEqual(issue(), []);
  const all = [...walkBlocks(sender)], site = all.find((q) => q.type === "procedures_tell" && q.extraState.procedure === "step");
  const socket = all.find((q) => q.type === "data_setcell" && q.inputs.CELL.block.fields.VAR.id === "a").inputs.VALUE;
  const old = socket.block;
  const copy = structuredClone(sender);
  renewProcedures([...walkBlocks(copy)]);
  const entries = [...walkBlocks(copy)], cloned = entries.find((q) => q.id === site.id);
  assert.notEqual(cloned.extraState.site, site.id);
  assert.equal(entries.find((q) => q.id === old.id).extraState.index, callOutputId(cloned.extraState.site, "exit"));
  const damage = all.find((q) => q.type === "procedures_tell" && q.extraState.procedure === "hit");
  damage.inputs.ARG_damage.block = structuredClone(old);
  assert.match(issue()[0][2], /伤害.*数.*真假/);
  delete damage.inputs.ARG_damage.block;
  const p2 = { ...step.extraState, outputs: [gap("fresh", "是否退出本表", "boolean")] };
  step.extraState = p2;
  syncDeclarations(other, p.sprites, () => {}, previous);
  assert.equal(socket.block, undefined);
  assert.equal(brush.scripts.blocks[0].extraState.outputs[0].param, "fresh");
  const changed = structuredClone(hats);
  step.extraState = previous[0].extraState;
  syncDeclarations(other, p.sprites, () => {}, changed);
  assert.equal(socket.block, old);
  parseProject(writeProject(p));
});
