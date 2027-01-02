// Sprites as values: which one it is, how long it is there, and what the page and a file get of it. created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { WHO, b, get, me, param, same, set, stack, when, work, xOf } from "../experiments/actor-ref/work.mjs";
import { makeMask } from "../src/geometry.ts";
import { Holders } from "../src/holders.ts";
import { newId } from "../src/ids.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { actors, isEqual, readNumber, textOf } from "../src/values.ts";
import { Vm } from "../src/vm.ts";
import { listen } from "./told.mjs";

const mask = makeMask(16, 16, new Uint8Array(256).fill(1), 3);
function play(p = work()) {
  const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, mask])), () => 0.5), ended = [];
  vm.told = []; listen(vm, vm.told); vm.ended = ended; vm.onEnd = (s) => ended.push(s);
  vm.slime = p.sprites.find((s) => s.name === "史莱姆")?.id;
  vm.lilina = p.sprites[0].id;
  vm.press = (k) => { vm.keyDown(k); vm.keyUp(k); run(vm); };
  vm.picked = () => vm.valueOf(vm.variables.get("picked"));
  /** What Lilina says when she looks at the one that is picked. */
  vm.reads = () => { vm.press("1"); return vm.sprite(vm.lilina).bubble; };
  vm.slimes = () => vm.sprites.filter((s) => s.clone && s.id === vm.slime);
  return vm;
}
const run = (vm, n = 2) => { for (let i = 0; i < n; i++) vm.tick(); };
function begun(p) { const vm = play(p); vm.greenFlag(); run(vm); const [one, two] = vm.slimes().sort((q, r) => q.x - r.x); return { vm, one, two }; }
/** Another game with these scripts on the slime, and variables. */
function slimeGame(blocks, variables = [], lilina) {
  const p = work(), slime = p.sprites[1];
  slime.scripts.blocks = [...slime.scripts.blocks, ...blocks]; if (lilina) p.sprites[0].scripts.blocks = [...p.sprites[0].scripts.blocks, ...lilina];
  p.variables.push(...variables);
  return p;
}
const received = (MESSAGE, ...bs) => stack(b("event_received", {}, { MESSAGE }), ...bs), send = (vm, name) => { vm.runLoose(vm.lilina, b("event_broadcast", { MESSAGE: name })); run(vm); };

test("counting holders: over once, when the last one lets go, and what it held comes after it", () => {
  const over = [], h = new Holders((w) => { over.push(w.name); w.has.forEach((id) => h.letGo(id)); });
  h.add("a", { name: "a", has: [] }); h.add("b", { name: "b", has: ["a"] });
  assert.ok(h.hold("a")); h.letGo("a"); assert.deepEqual(over, [], "b has it still");
  h.letGo("b"); assert.deepEqual(over, ["b", "a"]); h.letGo("a"); assert.deepEqual(over, ["b", "a"]);
  assert.equal(h.hold("a"), false); assert.equal(h.get("a"), undefined);
  // a long chain takes no JavaScript stack
  const n = 200_000; for (let i = 0; i < n; i++) h.add(`c${i}`, { name: i, has: [`c${i + 1}`] });
  h.letGo("c0"); assert.equal(over.length, n + 2);
});
test("an id is one that randomUUID could have made, also where that is not there", () => {
  for (let i = 0; i < 50; i++) assert.match(newId(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test("the one that was picked: read later, where it is by then; a number that was read stays", () => {
  const { vm, one, two } = begun();
  assert.deepEqual([vm.sprite(vm.slime).x, one.x, two.x], [0, 30, 80]);
  vm.clickSprite(one); run(vm);
  assert.equal(vm.reads(), "30");
  vm.press("2"); assert.deepEqual([one.x, two.x], [40, 80], "only the one that is picked walks");
  assert.equal(vm.sprite(vm.lilina).bubble, "30"); assert.equal(vm.reads(), "40");
  two.x = 40; const picked = vm.picked();
  const asked = (who, block) => vm.report(vm.slime, block, who);
  assert.deepEqual([one, two, vm.sprite(vm.slime)].map((s) => asked(s, same(get("picked"), me()))), [true, false, false], "in the same place, and still another one");
  one.visible = false; one.visible = true; assert.ok(isEqual(picked, asked(one, me())));
  vm.clickSprite(two); run(vm); assert.equal(asked(two, same(get("picked"), me())), true);
  assert.deepEqual(vm.told, []); assert.deepEqual(vm.ended, []);
});

test("it leaves the stage and can be read as long as somebody has it; a new one of the same sprite is another one", () => {
  for (const [how, leave] of Object.entries({ delete: (vm) => vm.press("3"), scene: (vm) => vm.press("5"), stop: (vm) => vm.stopAll() })) {
    const { vm, one } = begun();
    vm.clickSprite(one); run(vm); vm.press("2");
    leave(vm); assert.equal(vm.has(one), false, how); assert.ok(!vm.ended.includes(one), how);
    vm.press("4"); assert.equal(vm.reads(), "40", how); assert.equal(one.x, 40);
    for (const s of vm.slimes()) assert.equal(vm.report(vm.slime, same(get("picked"), me()), s), false, how);
    assert.equal(vm.spriteAt(one.x, one.y, (s) => s === one), null, "nothing touches it");
    vm.press("2"); assert.equal(one.x, 40, "it hears nothing");
    const was = vm.ended.length;
    vm.press("6"); assert.deepEqual(vm.ended.slice(was), [one], `${how}: Lilina is picked, and nobody has it any more`);
    vm.press("6"); vm.stopAll(); assert.equal(vm.ended.filter((s) => s === one).length, 1);
    assert.deepEqual(vm.told, []);
  }
});
test("nothing after the clone leaves the stage is done, and what was on its way through its scripts is let go of", () => {
  const p = slimeGame([received("go", when(same(get("picked"), me()), b("scene_leave", {}, { TARGET: "_self_" }), b("motion_changex", { DX: 100 })))]);
  p.messages.push({ id: "go", name: "go" });
  const { vm, one } = begun(p); vm.clickSprite(one); run(vm); send(vm, "go");
  assert.equal(one.x, 30); assert.equal(vm.reads(), "30");
});

/** A script of the slime that hands over what is picked and stays in there. */
const waits = () => b("control_wait", { SECS: 1 });
const definition = (...bs) => stack(b("procedures_definition", {}, {}, { extraState: { id: "stay", parts: [{ text: "stay" }, { param: WHO, name: "谁", kind: "value" }] } }), ...bs), stay = (type, v) => b(type, { [`ARG_${WHO}`]: v }, {}, { extraState: { procedure: "stay" } });
const held = (body, ...definitions) => { const p = slimeGame([], [], [...definitions, received("hold", ...body)]); p.messages.push({ id: "hold", name: "hold" }); return p; };

// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31
const choice = () => b("looks_choose", { TEXT: "?", CASE_a: get("picked"), CASE_b: get("picked"), CASE_c: "other", DO_a: waits(), DO_c: waits() }, {},
  { extraState: { cases: ["a", "b", "c"], outs: { choice: "answer" } } });
const answer = () => b("op_index", {}, {}, { extraState: { index: "answer" } });
function waitingForChoice(p) {
  const { vm, one } = begun(p);
  vm.clickSprite(one); run(vm); send(vm, "hold");
  vm.press("2"); vm.press("3"); vm.press("6"); // the clone moved, left the stage, then lost its variable
  assert.equal(vm.has(one), false);
  assert.deepEqual(vm.ended, [], "the choices are the last holders");
  return { vm, one };
}
test("choices hold a clone across frames, then only the output holds it during the branch", () => {
  for (const picked of [0, 2]) {
    const { vm, one } = waitingForChoice(held([choice(), b("looks_say", { TEXT: xOf(answer()) })]));
    vm.reply(vm.question.n, picked); vm.tick();
    assert.deepEqual(vm.ended, picked === 0 ? [] : [one], "unused choices go before the branch waits");
    if (picked === 0) {
      run(vm, 40);
      assert.equal(vm.sprite(vm.lilina).bubble, "40"); assert.deepEqual(vm.told, []);
      assert.deepEqual(vm.ended, [one], "the output ends with the stack");
    }
    vm.stopAll(); assert.equal(vm.ended.filter((s) => s === one).length, 1);
  }
});
test("stopping, editing away or interrupting the question releases its choices even without an answer", () => {
  for (const end of [(vm) => vm.stopAll(), (vm) => { vm.setScripts(vm.lilina, []); vm.tick(); }, (vm) => send(vm, "stop")]) {
    const p = held([b("control_interruptible", { DO: choice() }, { MESSAGE: "stop" }), waits()]);
    p.messages.push({ id: "stop", name: "stop" });
    const { vm, one } = waitingForChoice(p), id = vm.question.n;
    end(vm); assert.equal(vm.question, undefined); assert.equal(vm.ended.filter((s) => s === one).length, 1);
    vm.reply(id, 0); vm.stopAll(); assert.equal(vm.ended.filter((s) => s === one).length, 1);
  }
});
test("a replacement question releases the old choices and ignores its late reply", () => {
  const { vm, one } = waitingForChoice(held([choice()])), old = vm.question.n;
  send(vm, "hold");
  assert.deepEqual(vm.ended, [one]); assert.notEqual(vm.question.n, old);
  vm.reply(old, 0); vm.tick(); assert.notEqual(vm.question, undefined);
  vm.stopAll();
});
test("break and early return release the chosen output while the enclosing script is still waiting", () => {
  for (const action of ["control_break", "control_stop"]) {
    const ask = choice();
    ask.inputs.DO_a.block = b(action, {}, { WHAT: "this" });
    const p = action === "control_break"
      ? held([b("control_forever", { DO: ask }, { PACE: "none" }), waits()])
      : held([stay("procedures_call", 0), waits()], definition(ask));
    const { vm, one } = waitingForChoice(p);
    vm.reply(vm.question.n, 0); vm.tick();
    assert.deepEqual(vm.ended, [one], action); assert.equal(vm.running, true);
    run(vm, 40); assert.equal(vm.running, false); assert.deepEqual(vm.told, []);
  }
});
test("an interrupt releases the pending choices but leaves the outer parameter alive", () => {
  const p = held([stay("procedures_call", get("picked"))], definition(
    b("control_interruptible", { DO: choice() }, { MESSAGE: "stop" }),
    b("looks_say", { TEXT: xOf(param()) }), waits()));
  p.messages.push({ id: "stop", name: "stop" });
  const { vm, one } = waitingForChoice(p);
  send(vm, "stop");
  assert.equal(vm.question, undefined); assert.deepEqual(vm.ended, []);
  assert.equal(vm.sprite(vm.lilina).bubble, "40");
  run(vm, 40); assert.deepEqual(vm.ended, [one]); assert.deepEqual(vm.told, []);
});
test("a tail call takes the last reference out of an interruptible mouth before that mouth closes", () => {
  const inner = stack(choice(), stay("procedures_tailcall", answer()));
  const p = held([b("control_interruptible", { DO: inner }, { MESSAGE: "stop" })],
    definition(waits(), b("looks_say", { TEXT: xOf(param()) })));
  const { vm, one } = waitingForChoice(p);
  vm.reply(vm.question.n, 1); vm.tick(); assert.deepEqual(vm.ended, []);
  run(vm, 40); assert.equal(vm.sprite(vm.lilina).bubble, "40");
  assert.deepEqual(vm.ended, [one]); assert.deepEqual(vm.told, []);
});

test("a call holds what it was called with until it is over, however that comes", () => {
  const ways = {
    call: [[stay("procedures_call", get("picked"))], definition(waits(), b("looks_say", { TEXT: xOf(param()) }))],
    tail: [[stay("procedures_tailcall", get("picked"))], definition(waits(), b("looks_say", { TEXT: xOf(param()) }))],
    twice: [[stay("procedures_call", get("picked"))], definition(b("procedures_do", { ARG_q: param(), DO: stack(waits(), b("looks_say", { TEXT: xOf(param()) })) }, {}, { extraState: { parts: [{ param: "q", name: "q", kind: "value" }] } }))],
  };
  const ends = { over: (vm) => run(vm, 40), stack: (vm) => { for (const top of vm.runningTops(vm.lilina)) vm.toggleStack(vm.lilina, top); }, stopAll: (vm) => vm.stopAll(), again: (vm) => { vm.press("6"); send(vm, "hold"); }, offstage: (vm) => vm.goOff(vm.lilina) };
  for (const [way, [body, ...definitions]] of Object.entries(ways)) for (const [name, end] of Object.entries(ends)) {
    const { vm, one } = begun(held(body, ...definitions)), at = `${way}, ${name}`;
    vm.clickSprite(one); run(vm); vm.press("2"); send(vm, "hold");
    vm.press("3"); vm.press("6"); assert.deepEqual(vm.ended, [], `${at}: only the parameter has it`);
    end(vm); assert.equal(vm.ended.filter((s) => s === one).length, 1, at);
    if (name === "over") assert.equal(vm.sprite(vm.lilina).bubble, "40", at);
    vm.stopAll(); assert.equal(vm.ended.filter((s) => s === one).length, 1, at); assert.deepEqual(vm.told, [], at);
  }
});
test("a mouth that is given up lets go of what came in there, and not of what the block around it has", () => {
  const inner = b("procedures_do", { ARG_q: get("picked"), DO: b("control_forever", { DO: b("looks_say", { TEXT: "x" }) }, { PACE: "frame" }) }, {}, { extraState: { parts: [{ param: "q", name: "q", kind: "value" }] } });
  const p = held([b("control_interruptible", { DO: inner }, { MESSAGE: "stop" }), waits()]); p.messages.push({ id: "stop", name: "stop" });
  const { vm, one } = begun(p); vm.clickSprite(one); run(vm); send(vm, "hold"); vm.press("3"); vm.press("6");
  assert.deepEqual(vm.ended, []); send(vm, "stop"); assert.deepEqual(vm.ended, [one]);
});

test("variables of its own go with it, and a chain of them one after the other; two that have each other stay", () => {
  const p = slimeGame([], [{ id: "mate", name: "mate", value: 0, shown: false, spriteId: null }]), slime = p.sprites[1];
  p.variables.at(-1).spriteId = slime.id;
  slime.scripts.blocks.push(b("data_board", {}, { TITLE: "" }, { extraState: { cells: ["mate"] } }));
  const { vm, one, two } = begun(p), mate = vm.variables.get("mate"), of = (s) => vm.report(vm.slime, me(), s);
  vm.setValueIn(one, mate, of(two)); vm.clickSprite(one); run(vm); vm.press("5"); // both are gone, and only the first is picked
  assert.deepEqual(vm.ended, []); vm.press("6"); assert.deepEqual(vm.ended, [one, two]);
  const [c, d] = vm.slimes(); vm.setValueIn(c, mate, of(d)); vm.setValueIn(d, mate, of(c)); vm.stopAll();
  assert.deepEqual(vm.ended, [one, two], "a ring: counting does not find it");
  vm.dropVariable("mate"); assert.equal(vm.ended.length, 4, "the variable was deleted in the editor");
});
test("a sprite deleted in the editor is one that left the stage", () => {
  const { vm } = begun(), slime = vm.sprite(vm.slime); slime.x = 7;
  vm.setValueIn(slime, vm.variables.get("picked"), vm.report(vm.slime, me()));
  vm.removeSprite(vm.slime); assert.equal(vm.reads(), "7"); vm.press("6"); assert.ok(vm.ended.includes(slime));
});

test("where a sprite does not belong it is said, and it counts as no number", () => {
  const { vm } = begun(), ask = (block) => { vm.told.length = 0; const y = vm.report(vm.lilina, block); return [y, vm.told.length]; };
  assert.deepEqual(ask(b("op_add", { A: me(), B: 1 })), [1, 1]); assert.deepEqual(ask(b("op_lt", { A: me(), B: me() })), [false, 1]); assert.deepEqual(ask(b("op_not", { A: me() })), [true, 1]);
  assert.deepEqual(ask(xOf(3)), [NaN, 1]); assert.deepEqual(ask(xOf("史莱姆")), [NaN, 1], "a name is not the sprite"); assert.deepEqual(ask(b("actor_x")), [NaN, 1]);
  assert.deepEqual(ask(same(me(), "莉莉娜")), [false, 0]); assert.deepEqual(ask(same(me(), me())), [true, 0]);
  const app = vm.sprites.at(-1).id; vm.told.length = 0; assert.ok(Number.isNaN(vm.report(app, xOf(me())))); assert.equal(vm.told.length, 1);
  assert.equal(readNumber(vm.report(vm.lilina, me())), null);
});

test("a project written and read: a sprite of it is itself, a clone is lost and said to be, each apart; again the same; the game goes on", () => {
  const p = work(); p.variables.push(...["v1", "v2", "v3"].map((id) => ({ id, name: id, value: 0, shown: false, spriteId: null })));
  const { vm, one, two } = begun(p), of = (s) => vm.report(s.id, me(), s), put = (id, v) => vm.setValueIn(one, vm.variables.get(id), v);
  put("picked", of(vm.sprite(vm.lilina))); put("v1", of(one)); put("v2", of(two)); put("v3", of(one));
  const text = writeProject({ ...p, variables: vm.state().variables }), q = parseProject(text, null), value = (id, of = q) => of.variables.find((v) => v.id === id).value;
  assert.deepEqual(JSON.parse(text).variables.map((v) => v.value), [{ actor: vm.lilina }, { lost: one.actor, of: vm.slime }, { lost: two.actor, of: vm.slime }, { lost: one.actor, of: vm.slime }]);
  assert.deepEqual([isEqual(value("v1"), value("v3")), isEqual(value("v1"), value("v2"))], [true, false]);
  const { savedWith: _, ...first } = JSON.parse(text), { savedWith: __, ...second } = JSON.parse(writeProject(q)); assert.deepEqual(second, first);
  assert.deepEqual(vm.ended, []); vm.press("1"); assert.equal(vm.reads(), "-150", "nothing happened to the game");
  const again = play(q); again.greenFlag(); run(again); assert.equal(again.reads(), "-150"); assert.deepEqual(again.ended, []);
  assert.ok(Number.isNaN(again.report(again.lilina, xOf(get("v1"))))); assert.equal(again.told.length, 1);
  for (const s of again.slimes()) assert.equal(again.report(again.slime, same(get("v1"), me()), s), false);
  // one that no file said to be lost, but is of another game
  again.setValueIn(again.sprites[0], again.variables.get("v2"), of(two)); assert.equal(value("v2", { variables: again.state().variables }).lost, true);
  const odd = (v) => { const r = JSON.parse(text); r.variables[0].value = v; return () => parseProject(JSON.stringify(r), null); };
  assert.throws(odd({ actor: "nobody" }), /not in the file/); assert.throws(odd({ lost: vm.lilina, of: vm.lilina }), /is in the file/); assert.throws(odd({ lost: "x" }), /of is not text/);
});
test("what it is called is looked up each time it is written down", () => {
  const { nameOf } = actors, one = { actor: "1", of: "A" };
  try {
    actors.nameOf = (id) => ({ A: "甲" })[id];
    assert.deepEqual([{ actor: "A", of: "A" }, one, { ...one, lost: true }, { actor: "B", of: "B", lost: true }].map(textOf), ["甲", "甲的克隆体", "甲的克隆体（没有存下来）", "已删除的角色"]);
  } finally { actors.nameOf = nameOf; }
});
