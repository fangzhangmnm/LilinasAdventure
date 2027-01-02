// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// 现行作品经写出、重开后交给 VM。宿主按键、点角色、改板上的数和替换脚本。
import assert from "node:assert/strict";
import { parseProject, walkBlocks, writeProject } from "../../src/project.ts";
import { newProject } from "../../src/starter.ts";
import { Vm } from "../../src/vm.ts";
import { b, get, key, me, set, stack, work as withSlime } from "../actor-ref/work.mjs";
import { born } from "../hand-over/heal.mjs";
import { add, call, define, drop, empty, param } from "../lists/work.mjs";

const board = (...cells) => b("data_board", {}, { TITLE: "" }, { extraState: { cells } });
const imports = (...cells) => b("data_importboard", {}, {}, { extraState: { cells } });
const variable = (spriteId, id, value = 0) => ({ id, name: id, spriteId, value, shown: false });
const low = x => b("op_timed", { x, cutoff: 1 }, { FN: "low_pass" });
function start(project) {
  const game = parseProject(writeProject(project));
  const vm = new Vm(game, new Map());
  vm.onDiagnostic = d => assert.fail(d.text);
  vm.clock = () => 0;
  vm.greenFlag();
  vm.tick();
  const press = k => { vm.keyDown(k); vm.keyUp(k); vm.tick(); };
  return { vm, press, scripts: game.sprites[0].scripts.blocks };
}

// 两只各算 X 和 Y。X 和 Y 的输入互为相反数。
export function filters(hz, { custom = false, replaceX = false, reverse = false } = {}) {
  const game = newProject(), [lilina, hammer] = game.sprites;
  lilina.onStage = false;
  game.variables = ["number", "X", "Y", "out"].map(id => variable(lilina.id, id));
  hammer.scripts.blocks = [stack(b("event_onstage"), born(lilina.id, 7), born(lilina.id, 8))];
  const blocks = [board("number", "X", "Y", "out"),
    stack(b("event_onstage", {}, { BIRTH_number: "编号" }, { extraState: { birth: ["number"] } }), set("number", b("op_index", {}, {}, { extraState: { index: "number" } })))];
  if (custom) blocks.push(define("滤波", "信号", set("out", low(param("信号")))));
  const route = (axis, x) => custom
    ? [call("滤波", "信号", x), set(axis, get("out"))]
    : [set(axis, { ...low(x), id: "low-" + axis })];
  const axes = [route("X", get("number")), route("Y", b("op_subtract", { A: 0, B: get("number") }))];
  if (reverse) axes.reverse();
  blocks.push(key("a", ...axes.flat()));
  lilina.scripts.blocks = blocks;
  const { vm, press, scripts } = start(game);
  const pair = vm.sprites.filter(s => s.clone).sort((a, b) => a.born - b.born);
  const read = () => pair.map(s => [s.own.get("X"), s.own.get("Y")]);
  assert.equal(pair.length, 2);
  assert.notEqual(pair[0].actor, pair[1].actor);
  assert.notEqual(pair[0].memory, pair[1].memory);
  for (let frame = 0; frame < 3; frame++) press("a");
  const warm = read();
  const sign = reverse ? -1 : 1;
  assert.deepEqual(warm, [7, 8].map(n => custom ? [sign * n, sign * n] : [n, -n]));
  for (const s of pair) {
    assert.equal(s.memory.size, custom ? 1 : 2);
    vm.setValueIn(s, vm.variables.get("number"), 0);
  }
  const units = [...walkBlocks(scripts)].filter(block => block.type === "op_timed");
  assert.equal(units.length, custom ? 1 : 2);
  for (const f of units) {
    f.inputs.cutoff.block.fields.NUM = hz;
    if (replaceX && f.id === "low-X") f.id = "replacement";
  }
  vm.setScripts(lilina.id, scripts);
  press("a");
  const after = read();
  for (const [i, row] of after.entries()) for (const [j, y] of row.entries()) {
    const expected = replaceX && j === 0 ? 0 : warm[i][j] * Math.exp(-2 * Math.PI * hz / 30);
    assert.ok(Math.abs(y - expected) < 1e-12, `${y} ≠ ${expected}`);
  }
  return { warm, after };
}

// 让甲先存「我」，再生成乙。另有一张上场时才填的名单和一格共用的名单。
export function friends() {
  const p = withSlime(), [a, slime] = p.sprites;
  p.variables = [variable(a.id, "coins"), variable(a.id, "friends", { items: [] }),
    variable(a.id, "roll"), variable(null, "slime"), variable(null, "team", { items: [] })];
  slime.scripts.blocks = [imports("slime"), stack(b("event_onstage"), set("slime", me()))];
  a.scripts.blocks = [
    board("coins", "friends", "roll"), imports("slime", "team"),
    stack(b("event_onstage"), set("roll", empty()), add("roll", me())),
    key("a", set("coins", 10), add("friends", get("slime")), add("friends", me()), add("team", get("slime"))),
    key("b", b("control_clone", {}, { TARGET: "_self_" })),
    stack(b("event_click"), drop("friends", 1), add("friends", me()), add("team", me())),
    key("c", set("coins", 0)),
    b("signal_scope", { CH_1: low(get("coins")) }, {}, { id: "scope", extraState: { plot: "plot", number: 1 } }),
  ];
  const { vm, press } = start(p), original = vm.sprite(a.id), outside = vm.sprite(slime.id);
  const output = s => vm.readSocket(s, "scope", "CH_1");
  press("a");
  const port = vm.captureCell(original, "coins");
  assert.equal(output(original), 10);
  press("b");
  const copy = vm.sprites.find(s => s.clone);
  const cell = (s, name) => vm.captureCell(s, name);
  const members = (s, name) => cell(s, name).read().items.map(ref => vm.whoIs(ref));
  assert.notEqual(cell(copy, "friends"), cell(original, "friends"));
  assert.equal(cell(copy, "team"), cell(original, "team"));
  assert.equal(copy.memory.size, 0);
  assert.equal(original.memory.size, 1);
  vm.setValueIn(original, vm.variables.get("coins"), 21);
  const coins = [port.read(), cell(copy, "coins").read()];
  assert.deepEqual(coins, [21, 10]);
  const saved = members(copy, "friends")[1];
  assert.equal(saved, original);
  for (const s of [original, copy]) assert.equal(members(s, "roll")[0], s);
  vm.clickSprite(copy);
  vm.tick();
  for (const s of [original, copy]) {
    const own = members(s, "friends"), team = members(s, "team");
    assert.deepEqual(own.map(x => x.actor), [outside.actor, s.actor]);
    assert.deepEqual(team.map(x => x.actor), [outside.actor, copy.actor]);
    assert.equal(own[0], outside);
  }
  press("c");
  const history = [output(original), output(copy)];
  assert.ok(Math.abs(history[0] - 10 * Math.exp(-2 * Math.PI * 3 / 30)) < 1e-12);
  assert.equal(history[1], 0);
  const names = new Map([[original, "甲"], [copy, "乙"], [outside, "史莱姆"]]);
  const label = s => names.get(s);
  return { coins, history, saved: label(saved), self: label(members(copy, "roll")[0]),
    own: [original, copy].map(s => members(s, "friends").map(label)), team: members(original, "team").map(label) };
}
