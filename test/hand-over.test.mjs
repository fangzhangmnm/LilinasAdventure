// Custom blocks that are handed over and called later by whoever got them: experiments/hand-over/work.mjs. created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { LATER, RISE, WALK, action, b, call, define, game, gap, get, param, press, set, stack, word, work } from "../experiments/hand-over/work.mjs";
import { born, healing } from "../experiments/hand-over/heal.mjs";
import { loss, weights } from "../experiments/hand-over/weights.mjs";
import { makeMask } from "../src/geometry.ts";
import { renewProcedures } from "../src/procedures.ts";
import { parseProject, walkBlocks, writeProject } from "../src/project.ts";
import { actions, isEqual, order, textOf } from "../src/values.ts";
import { Vm } from "../src/vm.ts";
import { listen } from "./told.mjs";

const mask = makeMask(16, 16, new Uint8Array(256).fill(1), 3);
function play(p) {
  const vm = new Vm(parseProject(writeProject(p)), new Map(p.costumes.map((c) => [c.id, mask])), () => 0.5);
  vm.told = []; listen(vm, vm.told); vm.she = vm.sprite(p.sprites[0].id);
  vm.run = (block) => { vm.told.length = 0; vm.runLoose(vm.she.id, block); for (let i = 0; i < 4; i++) vm.tick(); return [...vm.told]; };
  actions.nameOf = (id) => vm.titleOf(id); // as in game-host.ts
  vm.at = () => [vm.she.x, vm.she.y]; vm.reads = (id) => vm.valueOf(vm.variables.get(id));
  return vm;
}
const v = { id: "v", name: "v", value: 0 }, log = { id: "order", name: "顺序", value: "" }, board = () => b("data_board", {}, { TITLE: "" }, { cells: ["v"] }), boards = () => b("data_board", {}, { TITLE: "" }, { cells: ["v", "order"] });

test("handed over and called later, with what the one who got it gives", () => {
  const vm = play(work()), seen = []; vm.greenFlag();
  for (let i = 0; i < 6; i++) { vm.tick(); seen.push(vm.at()[0]); }
  assert.equal(seen[0], 0); assert.equal(seen[1], 0, "nothing while it waits"); assert.equal(seen.at(-1), 10);
  assert.equal(vm.reads("order"), " 走7 走3", "in this order, and no others"); assert.deepEqual(vm.told, []);
  // the other one in the same socket: who calls it is not changed by a letter
  const p = work(), all = [...walkBlocks(p.sprites[0].scripts.blocks)], later = JSON.stringify(p.sprites[0].scripts.blocks.find((q) => q.extraState?.id === "later"));
  all.find((q) => q.type === "procedures_action").extraState.procedure = "rise";
  const other = play(p); other.greenFlag(); for (let i = 0; i < 6; i++) other.tick();
  assert.deepEqual(other.at(), [0, 10]); assert.equal(other.reads("order"), " 升7 升3"); assert.equal(JSON.stringify(p.sprites[0].scripts.blocks.find((q) => q.extraState?.id === "later")), later);
});
test("whoever calls it goes on when it is over", () => {
  const wait = define("slow", [word("慢")], b("control_waitframes", { FRAMES: 2 }), set("v", 1)), vm = play(game([board(), wait], [v]));
  vm.runLoose(vm.she.id, stack(press(action("slow")), b("motion_setx", { X: 5 })));
  vm.tick(); assert.deepEqual([vm.reads("v"), vm.at()[0]], [0, 0]); for (let i = 0; i < 3; i++) vm.tick(); assert.deepEqual([vm.reads("v"), vm.at()[0]], [1, 5]);
});
test("called with as many as it takes, or not at all, and it says why", () => {
  const home = define("home", [word("回家")], set("v", 1)), both = define("both", [word("走"), gap("n", "多少"), gap("back", "回来", "boolean")], set("v", param("n")));
  const vm = play(game([boards(), home, both, WALK()], [v, log]));
  const says = (block, what) => { const was = [vm.reads("v"), ...vm.at()], told = vm.run(block); assert.equal(told.length, 1, String(told)); assert.match(told[0], what); assert.deepEqual([vm.reads("v"), ...vm.at()], was, "nothing was called"); };
  assert.deepEqual(vm.run(press(action("home"))), []); assert.equal(vm.reads("v"), 1);
  says(press(action("home"), 7), /回家.*要 0 个.*1 个/); says(press(action("walk")), /走〔多少〕步.*要 1 个.*0 个/);
  says(press(null, 7), /还没有放动作/); says(press(b("la_number", {}, { NUM: 5 }), 7), /接到的是「5」/); says(press(action("gone")), /已删除的动作.*没有调用/);
  says(press(action("both"), 7, 1), /〔回来〕要真或假/); assert.deepEqual(vm.run(press(action("both"), 7, b("sensing_mousedown"))), []); assert.equal(vm.reads("v"), 7);
  assert.match(vm.run(set("v", b("op_add", { A: action("home"), B: 1 })))[0], /动作「回家」，不是数/);
});
test("a value like others: kept, compared, written, and it is in the file", () => {
  const p = game([boards(), LATER(), WALK(), RISE()], [v, log]), vm = play(p);
  const receiver = { actor: vm.she.id, of: vm.she.id }, walk = { action: "walk", receiver };
  assert.deepEqual(vm.run(stack(set("v", action("walk")), press(get("v"), 4))), []); assert.equal(vm.at()[0], 4); assert.deepEqual(vm.reads("v"), walk);
  assert.equal(textOf(walk), "走〔多少〕步"); assert.equal(textOf({ ...walk, action: "gone" }), "已删除的动作");
  assert.ok(isEqual(walk, structuredClone(walk))); assert.ok(!isEqual(walk, { ...walk, action: "rise" })); assert.ok(!isEqual(walk, "walk")); assert.equal(order(walk, walk), null);
  const again = parseProject(writeProject({ ...p, ...vm.state() })); assert.deepEqual(again.variables[0].value, walk);
  const reopened = play(again); reopened.run(press(get("v"), 3)); assert.equal(reopened.at()[0], 3);
});
test("a copy of it alone is of the same definition, and one copied along with that goes with the copy", () => {
  const alone = [action("walk")]; renewProcedures(alone); assert.equal(alone[0].extraState.procedure, "walk");
  const both = [WALK(), action("walk"), action("rise")]; renewProcedures(both.flatMap((q) => [...walkBlocks([q])])); assert.notEqual(both[0].extraState.id, "walk"); assert.equal(both[1].extraState.procedure, both[0].extraState.id); assert.equal(both[2].extraState.procedure, "rise");
});
test("what is no action and no call of one does not open", () => {
  const open = (...bs) => parseProject(writeProject(game(bs))), odd = (more) => ({ ...press(action("a"), 1), ...more });
  open(press(action("nowhere"), 1, 2)); open(press(null)); assert.throws(() => open({ ...action("a"), extraState: {} }), /which custom block/);
  for (const gives of [undefined, -1, 0.5, "1"]) assert.throws(() => open(odd({ extraState: { gives } })), /how many values/); assert.throws(() => open(odd({ extraState: { gives: 0 } })), /WITH_1/);
});
test("the work on the disk opens; when the format has moved on, experiments/hand-over/work.mjs writes it anew", async () => {
  const { readFileSync } = await import("node:fs"), { parseProject } = await import("../src/project.ts");
  assert.equal(parseProject(readFileSync(new URL("../experiments/hand-over/later.json", import.meta.url), "utf8"), null).sprites[0].scripts.blocks.length > 0, true);
});

// Cross-instance calls. GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 (ET)
const ticks = (vm, n = 1) => { for (let i = 0; i < n; i++) vm.tick(); };
const wait = (FRAMES) => b("control_waitframes", { FRAMES });
const dx = (DX) => b("motion_changex", { DX });
const me = () => b("actor_me");
const clones = (vm) => vm.sprites.filter((s) => s.clone).sort((a, b) => a.born - b.born);
test("training in a handed-over action updates the chosen clone and the shared weight together", () => {
  const p = weights(), vm = play(p);
  vm.greenFlag(); ticks(vm, 2);
  const [seven, eight] = clones(vm), hammer = vm.sprite(p.sprites[1].id);
  const gradient = (s, id) => vm.report(s.id, b("op_gradient", { LOSS: loss(), CELL: get(id) }), s);
  const values = () => [seven.own.get("w"), eight.own.get("w"), vm.reads("g"), vm.reads("w"), vm.reads("mine")];
  assert.deepEqual(values(), [5, 5, 5, 5, 5]);
  assert.equal(gradient(seven, "w"), 16);
  vm.clickSprite(seven); ticks(vm, 2);
  assert.deepEqual(values(), [3, 5, 3, 5, 5]);
  assert.equal(gradient(seven, "g"), 8);
  assert.equal(gradient(eight, "g"), 12);
  vm.clickSprite(eight); ticks(vm, 2);
  assert.deepEqual(values(), [3, 3.5, 1.5, 5, 5]);
  assert.equal(hammer.bubble, "共用 g = 1.5\n我的 w = 5");
  assert.deepEqual(vm.told, []);
  const again = play({ ...p, ...vm.state() });
  assert.deepEqual(["w", "mine", "g"].map(id => again.reads(id)), [5, 5, 1.5]);
});
// Keep the same two private boards and their shared slot, replace just the scripts.
function withScripts(heroBlocks, hammerBlocks = []) {
  const p = healing(), [hero, hammer] = p.sprites;
  hero.onStage = true;
  const boards = (s) => s.scripts.blocks.filter((q) => q.type === "data_board" || q.type === "data_importboard");
  hero.scripts.blocks = [...boards(hero), ...heroBlocks, stack(b("event_onstage", {}, { BIRTH_number: "编号" }, { birth: ["number"] }),
    set("number", b("op_index", {}, {}, { index: "number" })))];
  hammer.scripts.blocks = [...boards(hammer), ...hammerBlocks];
  return p;
}
test("seven hands it over, eight replaces it while the hammer waits, each gets exactly ten", () => {
  const vm = play(healing());
  vm.greenFlag(); vm.tick();
  const [seven, eight] = clones(vm), first = vm.reads("next");
  const hp = () => [seven.own.get("hp"), eight.own.get("hp"), vm.reads("mine")];
  assert.equal(vm.whoIs(first.receiver), seven);
  assert.ok(isEqual(first, vm.report(seven.id, action("heal"), seven)));
  ticks(vm, 2);
  assert.equal(vm.whoIs(vm.reads("next").receiver), eight);
  assert.ok(!isEqual(first, vm.reads("next")));
  assert.deepEqual(hp(), [0, 0, 0]);
  vm.tick(); assert.deepEqual(hp(), [10, 0, 0]);
  ticks(vm, 27); assert.deepEqual(hp(), [10, 10, 0]);
  assert.equal(vm.running, false); assert.deepEqual(vm.told, []);
});
test("the original invokes the clone's action, even from a list, with the original's argument", () => {
  const vm = play(withScripts([define("f", [word("走"), gap("d", "距离")], dx(param("d")), set("next", me()))]));
  vm.run(born(vm.she.id, 7));
  const [seven] = clones(vm), held = vm.report(vm.she.id, action("f"), seven);
  vm.setValueIn(vm.she, vm.variables.get("next"), { items: [held] });
  vm.she.x = 50; seven.x = 0;
  vm.run(press(b("list_item", { LIST: get("next"), INDEX: 0 }), b("motion_x")));
  assert.deepEqual([vm.she.x, seven.x], [50, 50]);
  assert.equal(vm.whoIs(vm.reads("next")), seven);
  assert.deepEqual(vm.told, []);
});
test("as a parameter an action keeps the departed clone alive, but cannot call its replacement", () => {
  const p = healing(), [hero, hammer] = p.sprites;
  hero.scripts.blocks.push(stack(b("event_click"), b("scene_leave", {}, { TARGET: "_self_" })));
  const vm = play(p), ended = []; vm.onEnd = (s) => ended.push(s);
  vm.greenFlag(); ticks(vm, 2);
  const [seven] = clones(vm), first = vm.reads("next");
  vm.clickSprite(seven);
  vm.runLoose(hammer.id, born(hero.id, 7)); vm.tick();
  const replacement = clones(vm)[1];
  assert.equal(replacement.own.get("number"), 7);
  assert.ok(!vm.has(seven)); assert.equal(vm.whoIs(first.receiver), undefined);
  assert.equal(vm.whoIs(vm.reads("next").receiver), replacement);
  vm.tick(); assert.deepEqual(ended, [seven]); assert.equal(vm.whoIs(first.receiver), undefined);
  assert.match(vm.told[0], /不在.*没有调用/);
  assert.equal(vm.sprite(hammer.id).bubble, "再取一次");
  assert.equal(replacement.own.get("hp"), 0);
  assert.ok(!isEqual(vm.reads("next"), first));
});
test("saved list retains both receivers, only the original is callable after opening", () => {
  const p = withScripts([define("f", [word("走")], dx(4))]), [hero, hammer] = p.sprites;
  const vm = play(p);
  vm.run(born(hero.id, 7));
  const [seven] = clones(vm), ref = (s) => vm.report(hero.id, action("f"), s);
  vm.setValueIn(vm.she, vm.variables.get("next"), { items: [ref(vm.she), ref(seven)] });
  const file = writeProject({ ...p, ...vm.state() }), again = parseProject(file);
  assert.deepEqual(JSON.parse(writeProject(again)).variables, JSON.parse(file).variables);
  const reopened = play(again);
  assert.equal(vm.whoIs(vm.reads("next").items[1].receiver), seven, "saving has no effect on the live game");
  const [original, lost] = reopened.reads("next").items;
  assert.deepEqual(original, ref(vm.she)); assert.deepEqual(lost.receiver, { actor: seven.actor, of: hero.id, lost: true });
  assert.match(textOf(lost), /没有存下来/);
  reopened.runLoose(hammer.id, born(hero.id, 7)); reopened.tick();
  const invoke = (INDEX) => press(b("list_item", { LIST: get("next"), INDEX }));
  reopened.runLoose(hammer.id, stack(invoke(1), invoke(0), dx(1))); reopened.tick();
  assert.deepEqual([reopened.she.x, clones(reopened)[0].x, reopened.sprite(hammer.id).x], [hero.x + 4, -134, hammer.x + 1]);
  assert.match(reopened.told[0], /不在这份作品里/);
});

// The hammer owns the click script. Lilina supplies the action, and both can wait or be interrupted.
function pair(definitions, ...script) {
  const click = stack(b("event_click"), ...script);
  const p = withScripts(definitions, [click]), [hero, hammer] = p.sprites;
  hero.x = hammer.x = 0;
  p.messages = [{ id: "stop", name: "停" }];
  const vm = play(p), caller = vm.sprite(hammer.id);
  vm.run(set("next", action("f")));
  const start = () => { vm.clickSprite(caller); vm.tick(); };
  return { vm, caller, start, click, xy: () => [vm.she.x, caller.x] };
}
const tail = (procedure) => b("procedures_tailcall", {}, {}, { procedure });
const until = (...blocks) => b("control_interruptible", { DO: stack(...blocks) }, { MESSAGE: "stop" });
const sendSelf = () => b("event_broadcastself", { MESSAGE: b("la_message", {}, { MESSAGE: "stop" }) });
test("a waiting action calls and jumps on the receiver, restart and double-click belong to the caller", () => {
  const { vm, caller, start, click, xy } = pair([
    define("f", [word("开始")], call("inner"), dx(2)),
    define("inner", [word("跳")], tail("end")),
    define("end", [word("完")], dx(1), wait(2), dx(10)),
  ], press(get("next")), dx(100));
  start(); assert.deepEqual(xy(), [1, 0]);
  assert.deepEqual([...vm.runningTops(caller.id)], [click.id]);
  assert.equal(vm.runningTops(vm.she.id).size, 0);
  start(); ticks(vm, 2);
  assert.deepEqual(xy(), [14, 100]);
  start(); vm.toggleStack(caller.id, click.id); ticks(vm, 3);
  assert.deepEqual(xy(), [15, 100]);
  assert.deepEqual(vm.told, []);
});
test("each interruptible mouth listens on its own instance while a different instance runs", () => {
  const { vm, caller, start, xy } = pair([
    define("f", [word("自己喊停")], until(sendSelf(), dx(100)), dx(1), wait(4), dx(10)),
  ], until(press(get("next")), dx(100)), dx(2));
  start(); assert.deepEqual(xy(), [1, 0]);
  vm.tick(); assert.deepEqual(xy(), [1, 0]);
  vm.runLoose(caller.id, sendSelf()); ticks(vm, 6);
  assert.deepEqual(xy(), [1, 2]); assert.deepEqual(vm.told, []);
});
test("the receiver can leave from inside its own nested call without stopping the caller", () => {
  const { vm, start, xy } = pair([
    define("f", [word("下场")], call("bye"), dx(100)),
    define("bye", [word("再见")], b("scene_leave", {}, { TARGET: "_self_" }), dx(10)),
  ], press(get("next")), dx(1), press(get("next")), dx(2));
  start(); assert.deepEqual(xy(), [0, 3]);
  assert.match(vm.told[0], /离场/);
  vm.comeOn(vm.she.id); start(); assert.deepEqual(xy(), [0, 6]);
});
test("losing the receiver cancels its question, losing the owner ends the entire script", () => {
  for (const owner of [false, true]) {
    const { vm, caller, start, xy } = pair([
      define("f", [word("问")], b("looks_ask", { TEXT: "?" }, {}, { outs: { answer: "reply" } }), dx(10)),
    ], press(get("next")), dx(1));
    start(); const pending = vm.question;
    assert.equal(pending.who, vm.she);
    const leaving = owner ? caller : vm.she;
    vm.goOff(leaving.id); assert.equal(vm.question, undefined);
    vm.comeOn(leaving.id); vm.reply(pending.n, "太晚"); vm.tick();
    assert.deepEqual(xy(), [0, owner ? 0 : 1]); assert.equal(vm.running, false);
  }
});
test("a held action sees edits of its definition and never guesses by name after deletion", () => {
  const { vm, start, xy } = pair([define("f", [word("旧名")], dx(1))], press(get("next")), dx(10));
  vm.setScripts(vm.she.id, [define("f", [word("新名")], dx(2))]);
  start(); assert.deepEqual(xy(), [2, 10]);
  vm.setScripts(vm.she.id, [define("other", [word("新名")], dx(3))]);
  start(); assert.deepEqual(xy(), [2, 20]); assert.match(vm.told[0], /没有调用/);
});
test("a callback returns through both instances and each level has its own me", () => {
  const { vm, caller, start, xy, click } = pair([
    define("f", [word("接住"), gap("back", "回调")], press(param("back"), me()), dx(1), set("next", me())),
  ], press(get("next"), action("backToMe")), dx(2));
  vm.setScripts(caller.id, [
    click,
    define("backToMe", [word("回去"), gap("who", "谁")], wait(1), dx(10), set("mine", param("who"))),
  ]);
  start(); assert.deepEqual(xy(), [0, 0]);
  vm.tick(); assert.deepEqual(xy(), [1, 12]);
  assert.equal(vm.whoIs(vm.reads("mine")), vm.she);
  assert.equal(vm.whoIs(vm.reads("next")), vm.she);
  assert.deepEqual(vm.told, []);
});
