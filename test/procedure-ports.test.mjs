// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
import assert from "node:assert/strict";
import { test } from "node:test";
import { action, b, call, define, game, gap, param, press, set, stack, word } from "../experiments/hand-over/work.mjs";
import { answer, declarations, forward, implementation } from "../experiments/outputs/declarations.mjs";
import { makeMask } from "../src/geometry.ts";
import { checkWires, syncDeclarations } from "../src/procedure-links.ts";
import { callOutputId, checkedRow, checkProcedures, readProcedure, renewProcedures } from "../src/procedures.ts";
import { parseProject, walkBlocks, writeProject } from "../src/project.ts";
import { Vm } from "../src/vm.ts";
import { listen } from "./told.mjs";

function play(project, random = () => 0.5) {
  const p = parseProject(writeProject(project)), mask = makeMask(8, 8, new Uint8Array(64).fill(1), 3);
  const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, mask])), random), warnings = [];
  listen(vm, warnings, (d) => d);
  vm.greenFlag(); vm.tick();
  return { she: vm.sprite(p.sprites[0].id), warnings };
}
const flag = (...body) => stack(b("event_onstage"), ...body);
const move = (DX) => b("motion_changex", { DX });
const item = () => b("list_item", { LIST: b("text_split", { TEXT: "7,8", BY: "," }), INDEX: 0 });
const inspect = (blocks, vars = new Map()) => {
  const issues = [];
  checkWires(blocks, vars, (at, key, text) => issues.push([at.id, key, text]));
  return issues;
};

test("the three declarations and two bodies round-trip, in either sprite order", () => {
  const p = declarations(), raw = JSON.parse(writeProject(p));
  assert.deepEqual(raw.sprites[1].scripts.blocks[0].extraState, { id: "frame" });
  [raw.sprites[1], raw.sprites[0]] = [raw.sprites[0], raw.sprites[1]];
  const [hammer, lilina] = parseProject(JSON.stringify(raw)).sprites;
  assert.equal(hammer.scripts.blocks[0].extraState, lilina.scripts.blocks[2].extraState);
  assert.notEqual(hammer.scripts.blocks[0].next.block.id, lilina.scripts.blocks[2].next.block.id);
  assert.equal(lilina.scripts.blocks[3].extraState.outputs, undefined);
  const { she, warnings } = play(p);
  assert.equal(she.x, 3); assert.deepEqual(warnings, []);
  raw.sprites[0].scripts.blocks[0].extraState.id = "gone";
  assert.throws(() => parseProject(JSON.stringify(raw)), /missing declaration/);
});

test("a declaration cannot have duplicate or broken fields, defaults on answers or sockets from the other side", () => {
  const d = forward(), state = d.extraState;
  for (const q of [gap("steps", "x", "number"), gap("after", "x", "number"), gap("n", "", "number"), gap("n", "x", "socket"), gap("n", "x"), { ...gap("n", "x", "boolean"), default: false }]) {
    assert.throws(() => readProcedure({ ...d, extraState: { ...state, outputs: [...state.outputs, q] } }), /custom block/);
  }
  for (const kind of ["actor", "list", "number"]) assert.throws(() => readProcedure(define("f", [{ ...gap("x", "x", kind), default: "七" }])), /default/);
  for (const bad of [call("forward", { edge: 1 }), answer("forward", { steps: 1 })]) assert.throws(() => checkProcedures([d, bad]), /socket/);
  assert.throws(() => checkProcedures([b("procedures_return")]), /which custom block/);
  const raw = JSON.parse(writeProject(declarations()));
  raw.sprites[1].scripts.blocks[0].extraState = raw.sprites[0].scripts.blocks[2].extraState;
  assert.throws(() => parseProject(JSON.stringify(raw)), /two declarations/);
});

test("copying a definition renews both sides exactly once, leaving the original unchanged", () => {
  const copy = [forward(), call("forward", { steps: 7 })], [d, c] = copy;
  const read = b("op_index", {}, {}, { index: callOutputId(c.id, "after") }), alone = structuredClone(read);
  const original = read.extraState.index;
  renewProcedures([alone]);
  assert.equal(alone.extraState.index, original);
  stack(c, b("looks_say", { TEXT: read }));
  renewProcedures([...walkBlocks(copy)]);
  const p = d.extraState, out = d.next.block.next.block;
  assert.notEqual(p.id, "forward"); assert.equal(c.extraState.procedure, p.id); assert.equal(out.extraState.procedure, p.id);
  assert.notEqual(p.parts[1].param, "steps"); assert.equal(d.next.block.inputs.DX.block.extraState.param, p.parts[1].param);
  assert.equal(c.inputs["ARG_" + p.parts[1].param].shadow.fields.NUM, 7);
  assert.notEqual(p.outputs[0].param, "after"); assert.equal(out.inputs["ARG_" + p.outputs[0].param].block.type, "motion_x");
  assert.notEqual(c.extraState.site, c.id);
  assert.equal(read.extraState.index, callOutputId(c.extraState.site, p.outputs[0].param));
  checkProcedures([...walkBlocks(copy)]);
  assert.throws(() => checkProcedures([c, { ...c, id: "another" }]), /distinct site/);
});

test("edits in one sprite update calls and answers in the other by id, including undo and defaults", () => {
  const p = game([forward()]), [a, other] = p.sprites;
  other.scripts.blocks = [forward(), call("forward", { steps: "3" }), call("forward", { steps: "9" })];
  const d = a.scripts.blocks[0], [there, c, explicit] = other.scripts.blocks, ret = there.next.block.next.block, x = ret.inputs.ARG_after.block;
  const piece = b("op_index", {}, {}, { index: callOutputId(c.id, "after") }), sum = b("op_add", { A: 0, B: 1 });
  sum.inputs.A.block = piece;
  stack(c, b("looks_say", { TEXT: sum }));
  delete d.next; // The open sprite has just the declaration. All wires under test are in the other sprite.
  for (const def of [there, d]) def.extraState.parts[1].default = "3";
  const sync = () => { const changed = []; syncDeclarations(a, p.sprites, (s) => changed.push(s.id)); assert.deepEqual(changed, [other.id]); parseProject(writeProject(p)); };
  d.extraState.parts[1].default = "5"; d.extraState.outputs[0].name = "新位置"; d.extraState.outputs.reverse();
  sync(); assert.equal(c.inputs.ARG_steps.shadow.fields.TEXT, "5"); assert.equal(explicit.inputs.ARG_steps.shadow.fields.TEXT, "9");
  assert.equal(ret.inputs.ARG_after.block, x);
  const before = d.extraState;
  d.extraState = { ...before, parts: [before.parts[0], gap("steps", "步数", "actor")] };
  sync(); assert.equal(explicit.inputs.ARG_steps.shadow, undefined);
  d.extraState = before;
  sync(); assert.equal(explicit.inputs.ARG_steps.shadow.fields.TEXT, "9");
  d.extraState = { ...before, outputs: [before.outputs[0], gap("new", "新位置", "number")] };
  sync(); assert.equal(ret.inputs.ARG_after, undefined); assert.equal(ret.inputs.ARG_new, undefined); assert.ok(other.scripts.blocks.includes(x));
  assert.equal(sum.inputs.A.block, undefined); assert.equal(sum.inputs.A.shadow.fields.NUM, 0);
  d.extraState = before;
  sync(); assert.equal(sum.inputs.A.block, piece); assert.equal(ret.inputs.ARG_after.block, x); assert.ok(!other.scripts.blocks.includes(x));
});

test("static errors name both ends, gaps and untyped list items are allowed", () => {
  const d = forward(), ret = d.next.block.next.block, bad = call("forward", { steps: b("actor_me") });
  ret.inputs.ARG_edge = { block: param("steps") };
  const problems = inspect([d, bad, call("forward"), call("forward", { steps: item() })]);
  assert.equal(problems.length, 2); assert.deepEqual(problems[0].slice(0, 2), [ret.id, "ARG_edge"]); assert.match(problems[0][2], /碰到边界.*真或假.*数/);
  assert.match(problems[1][2], /向前.*步数.*数.*角色号码/);
  const sink = set("z", param("steps"));
  assert.equal(inspect([forward(), sink], new Map([["z", { name: "z", value: 0 }]])).length, 0);
  assert.equal(inspect([forward(), sink], new Map([["z", { name: "z", holds: "text" }]])).length, 1);
  assert.match(inspect([forward(), answer("forward")])[0][2], /向前.*定义/);
});

test("unknown list items are checked on use. Strings and numbers cannot stand for an actor or a boolean", () => {
  for (const [kind, bad, expected] of [["actor", "7", /角色号码.*文字/], ["actor", item(), /角色号码.*文字/], ["boolean", 1, /真或假.*数/], ["text", 7, /文字.*数/], ["number", item(), /数.*文字/], ["list", b("actor_me"), /名单.*角色号码/]]) {
    for (const site of [call("go", { a: bad }), press(action("go"), bad)]) {
      const { she, warnings } = play(game([flag(site, move(2)), define("go", [word("设置"), gap("a", "参数甲", kind)], move(30))]));
      assert.equal(she.x, 2); assert.equal(warnings.length, 1); assert.equal(warnings[0].where, site.id);
      assert.match(warnings[0].text, /设置.*参数甲/); assert.match(warnings[0].text, expected);
    }
  }
});

test("all five types, a text default that looks numeric, keyed and positional, one evaluation each", () => {
  const kinds = ["text", "number", "boolean", "actor", "list"], parts = kinds.map((kind) => gap(kind, kind, kind));
  parts[0].default = "7";
  const def = () => implementation("go", [word("检查"), ...parts], kinds.map((kind) => gap("out-" + kind, kind, kind)), move(param("number")),
    answer("go", Object.fromEntries(kinds.map((kind) => ["out-" + kind, param(kind, kind === "boolean" ? "boolean" : "string_number")]))));
  const die = b("op_randomint", { A: 1, B: 6 }), yes = b("op_equals", { A: 1, B: 1 }), me = b("actor_me"), list = b("list_empty");
  for (const site of [call("go", { actor: me, list, number: die, boolean: yes }), press(action("go"), die, yes, me, list)]) {
    let times = 0;
    const { she, warnings } = play(game([def(), flag(site)]), () => { times++; return 0.5; });
    assert.equal(she.x, 4); assert.equal(times, 1); assert.deepEqual(warnings, []);
  }
});

test("a bad answer discards the whole row, with no repeated actions or evaluation", () => {
  const d = forward(), ret = d.next.block.next.block, p = d.extraState;
  ret.inputs.ARG_edge = { block: item() };
  const { she, warnings } = play(game([d, flag(call("forward", { steps: "3" }))]));
  assert.equal(she.x, 3); assert.equal(warnings.length, 1); assert.equal(warnings[0].where, ret.id);
  assert.match(warnings[0].text, /向前.*碰到边界.*真或假.*文字/);
  const seen = [], errors = [];
  const read = (q) => { seen.push(q.param); return 1; };
  assert.equal(checkedRow(p, p.outputs, read, (q) => errors.push(q.param)), undefined);
  assert.deepEqual(seen, ["after", "edge"]); assert.deepEqual(errors, ["edge"]);
  const valid = checkedRow(p, p.outputs, (q) => q.param === "edge" ? false : 0, assert.fail);
  assert.deepEqual([...valid.values()], [0, false]);
});

test("only a declared receiver constrains the value handed on by a parameter", () => {
  for (const holds of [undefined, "text", "number"]) {
    const board = b("data_board", {}, { TITLE: "" }, { cells: ["v"] }), assign = set("v", param("p"));
    const d = define("f", [word("抄"), gap("p", "字", "text")], assign, move(1));
    const p = game([board, d, flag(call("f", { p: "7" }))], [{ id: "v", name: "接收", value: 0, holds }]);
    const { she, warnings } = play(p);
    assert.equal(she.x, 1); assert.equal(she.own.get("v"), holds === "number" ? 0 : "7");
    if (holds === "number") { assert.equal(warnings[0].where, assign.id); assert.match(warnings[0].text, /接收.*数.*文字/); }
    else assert.deepEqual(warnings, []);
  }
});
