// Custom blocks that are handed over and called later by whoever got them: experiments/hand-over/work.mjs. created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { LATER, RISE, WALK, action, b, define, game, gap, get, param, press, set, stack, word, work } from "../experiments/hand-over/work.mjs";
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
  assert.deepEqual(vm.run(stack(set("v", action("walk")), press(get("v"), 4))), []); assert.equal(vm.at()[0], 4); assert.deepEqual(vm.reads("v"), { action: "walk" });

  assert.equal(textOf({ action: "walk" }), "走〔多少〕步"); assert.equal(textOf({ action: "gone" }), "已删除的动作");
  assert.ok(isEqual({ action: "a" }, { action: "a" })); assert.ok(!isEqual({ action: "a" }, { action: "b" })); assert.ok(!isEqual({ action: "a" }, "a")); assert.equal(order({ action: "a" }, { action: "b" }), null);
  const again = parseProject(writeProject({ ...p, variables: p.variables.map((q) => (q.id === "v" ? { ...q, value: { action: "walk" } } : q)) })); assert.deepEqual(again.variables[0].value, { action: "walk" });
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
