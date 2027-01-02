// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
import assert from "node:assert/strict";
import { test } from "node:test";
import { b, call, define, game, gap, get, param, set, stack, word } from "../experiments/hand-over/work.mjs";
import { piece, spawn, tell } from "../experiments/outputs/commands.mjs";
import { attempt, conditional, hit } from "../experiments/outputs/conditional.mjs";
import { answer, implementation } from "../experiments/outputs/declarations.mjs";
import { makeMask } from "../src/geometry.ts";
import { callOutputId, renewProcedures } from "../src/procedures.ts";
import { parseProject, walkBlocks, writeProject } from "../src/project.ts";
import { Vm } from "../src/vm.ts";
import { listen } from "./told.mjs";

const mask = makeMask(8, 8, new Uint8Array(64).fill(1), 3);
const move = (DX) => b("motion_changex", { DX }), up = (DY) => b("motion_changey", { DY });
const flag = (...body) => stack(b("event_onstage"), ...body), wait = () => b("control_waitframes", { FRAMES: 1 });
const me = () => b("actor_me"), myX = () => b("actor_x", { WHO: me() }), die = () => b("op_randomint", { A: 1, B: 6 });
const tick = (vm, n) => { for (let i = 0; i < n; i++) vm.tick(); };
const modes = ["is", "try"];
function play(p, frames = 1) {
  const project = parseProject(writeProject(p)), warnings = [];
  let draws = 0;
  const vm = new Vm(project, new Map(project.costumes.map((c) => [c.id, mask])), () => { draws++; return .5; });
  listen(vm, warnings, (d) => d);
  vm.greenFlag(); tick(vm, frames);
  return { vm, warnings, draws: () => draws, maker: vm.sprite(p.sprites[0].id), clones: vm.sprites.filter((s) => s.clone) };
}
const cast = () => {
  const p = game([]), [a, s] = p.sprites;
  s.onStage = false;
  return { p, a, s };
};

test("the editor example: seven is untouched, eight and the crate each take one hit", () => {
  const { clones, maker, warnings } = play(conditional(), 6);
  assert.deepEqual(clones.sort((a, b) => a.x - b.x).map((c) => [c.bubble, c.y]), [["七号", 36], ["八号  −10", 46], ["木箱  −10", -26]]);
  assert.equal(maker.bubble, "木箱不是史莱姆"); assert.deepEqual(warnings, []);
});

for (const mode of modes) {
  test(mode + ": one draw for the recipient, one for the argument, neither the same named private block nor a broadcast", () => {
    const { p, a, s } = cast();
    const who = b("op_choose", { COND: b("op_gt", { A: die(), B: 3 }), A: piece("eight"), B: piece("seven") });
    p.messages = [{ id: "hit", name: "挨打" }];
    a.x = 20;
    a.scripts.blocks = [flag(spawn(s.id, "seven", 7), spawn(s.id, "eight", 8),
      attempt(mode, who, b("op_add", { A: die(), B: myX() }), move(100), s.id), up(myX()))];
    s.scripts.blocks = [hit(wait(), move(myX()), up(param("damage"))),
      define("private", [word("挨打")], move(100)), stack(b("event_received", {}, { MESSAGE: "hit" }), move(200))];
    const { vm, maker, clones, warnings, draws } = play(p);
    assert.equal(draws(), 2); assert.equal(maker.y, 0);
    tick(vm, 5);
    assert.deepEqual(clones.map((q) => [q.x, q.y]).sort((x, y) => x[0] - y[0]), [[7, -72], [16, -48]]);
    assert.equal(maker.y, 20); assert.equal(draws(), 2); assert.deepEqual(warnings, []);
  });

  test(mode + ": a miss skips arguments, the optional branch runs once in the sender and rejoins once", () => {
    for (const open of [false, true]) {
      const { p, a, s } = cast();
      a.x = 5;
      a.scripts.blocks = [hit(move(100)), flag(spawn(s.id, "eight", 8),
        attempt(mode, piece("eight"), die(), open ? stack(wait(), up(myX())) : undefined, a.id), move(1))];
      const { draws, maker, warnings } = play(p, 6);
      assert.equal(draws(), 0); assert.deepEqual([maker.x, maker.y], [6, open ? 5 : 0]); assert.deepEqual(warnings, []);
    }
  });

  test(mode + ": a wait holds the chosen instance. Stopping cannot run the miss path or the continuation", () => {
    for (const stop of [false, true]) {
      const p = game([], [{ id: "choice", name: "选中", value: "" }]), [a, s] = p.sprites;
      s.onStage = false;
      a.scripts.blocks = [b("data_board", {}, { TITLE: "" }, { cells: ["choice"] }), flag(spawn(s.id, "eight", 8), set("choice", piece("eight")),
        attempt(mode, get("choice"), 10, up(100), s.id), move(1))];
      s.scripts.blocks = [hit(wait(), move(param("damage")))];
      const { vm, maker, clones: [eight], warnings } = play(p);
      vm.setVariable({ ...p.variables[0], value: { actor: a.id, of: a.id } });
      if (stop) vm.stopAll();
      tick(vm, 4);
      assert.deepEqual([maker.x, maker.y, eight.x], stop ? [0, 0, 8] : [1, 0, 18]);
      if (stop) assert.equal(vm.whoIs({ actor: eight.actor, of: s.id }), undefined);
      assert.deepEqual(warnings, []);
    }
  });

  test(mode + ": invincible still received it. Failure or exit after entry is not a miss", () => {
    for (const how of ["invincible", "error", "exit"]) {
      const { p, a } = cast(), error = tell("hit", 0, { damage: 1 });
      a.scripts.blocks = [hit(move(1), how === "invincible" ? up(0) : how === "error" ? error : b("control_stop", {}, { WHAT: "this" })),
        flag(attempt(mode, me(), 10, up(100), a.id), up(1))];
      const { maker, warnings } = play(p, 4);
      assert.deepEqual([maker.x, maker.y], [1, 1]); assert.deepEqual(warnings.map((d) => d.where), how === "error" ? [error.id] : []);
    }
  });

  test(mode + ": wrong input kinds, unplugged recipient, lost declaration and ambiguity never run the branch", () => {
    for (const how of ["type", "argument", "empty", "unwired", "ambiguous"]) {
      const { p, a } = cast(), site = attempt(mode, how === "type" ? 8 : me(), how === "argument" ? me() : 1, up(100), a.id);
      if (how === "empty") delete site.inputs.WHO;
      a.scripts.blocks = [flag(site, up(1))];
      if (how !== "unwired") a.scripts.blocks.push(hit(move(9)));
      if (how === "ambiguous") a.scripts.blocks.push(hit(move(10)));
      const { maker, warnings } = play(p);
      assert.deepEqual([maker.x, maker.y], [0, 1], how);
      assert.deepEqual(warnings.map((w) => w.where), [site.id], how);
    }
  });
}

test("identity follows renaming, not spelling. A crate can accept a hit, a real slime may lack a hat", () => {
  for (const mode of modes) for (const crate of [true, false]) {
    const { p, a, s } = cast();
    a.name = s.name = "史莱姆";
    const site = attempt(mode, me(), 10, up(100), crate ? s.id : a.id);
    a.scripts.blocks = [flag(site, up(1))];
    (crate ? a : s).scripts.blocks.push(hit(move(10)));
    if (!crate) a.name = "改名的史莱姆";
    const { maker, warnings } = play(p);
    assert.deepEqual([maker.x, maker.y], crate ? mode === "is" ? [0, 101] : [10, 1] : mode === "is" ? [0, 1] : [0, 101]);
    assert.equal(warnings.length, !crate && mode === "is" ? 1 : 0);
    if (warnings.length) assert.match(warnings[0].text, /没有接/);
  }
});

test("lost references miss both. A retained, departed clone is still recognisable but cannot act", () => {
  for (const mode of modes) for (const lost of [true, false]) {
    const p = game([], [{ id: "gone", name: "旧号码", value: { actor: "old", of: "former", lost: true } }]), [a, s] = p.sprites;
    s.onStage = false; p.variables[0].value.of = s.id;
    const site = attempt(mode, lost ? get("gone") : piece("eight"), die(), up(100), s.id);
    a.scripts.blocks = [b("data_board", {}, { TITLE: "" }, { cells: ["gone"] }), flag(spawn(s.id, "eight", 8), wait(), wait(), site, move(1))];
    s.scripts.blocks = [hit(move(10)), flag(b("scene_leave", {}, { TARGET: "_self_" }))];
    const { vm, maker, draws, warnings } = play(p, 7), error = !lost && mode === "is";
    assert.equal(draws(), 0); assert.deepEqual([maker.x, maker.y], [1, error ? 0 : 100]);
    assert.equal(warnings.length, error ? 1 : 0);
    if (error) assert.match(warnings[0].text, /离场/);
    assert.equal(vm.sprites.some((q) => q.clone), false);
  }
});

test("a local call supplies the actor once. A return in the miss branch can only be read there", () => {
  const { p, a, s } = cast();
  const select = call("select"), count = call("count");
  select.extraState.site = "source"; count.extraState.site = "in-miss";
  const selected = () => piece(callOutputId("source", "who")), amount = () => piece(callOutputId("in-miss", "amount"));
  const outside = up(amount());
  a.scripts.blocks = [
    implementation("select", [word("选中")], [gap("who", "角色", "actor")], move(1), answer("select", { who: me() })),
    implementation("count", [word("计数")], [gap("amount", "次数", "number")], answer("count", { amount: 3 })),
    flag(select, attempt("try", selected(), die(), stack(count, up(amount()))), outside, move(1)),
  ];
  s.scripts.blocks = [hit(move(100))];
  const { maker, draws, warnings } = play(p, 4);
  assert.deepEqual([maker.x, maker.y, draws()], [2, 3, 0]);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].where, outside.inputs.DY.block.id);
});

test("copy keeps the role, declaration and branch. Invalid conditions cannot silently become direct commands", () => {
  const p = conditional(), all = [...walkBlocks(p.sprites[0].scripts.blocks)], site = all.find((q) => q.extraState?.condition === "is" && q.inputs.ELSE);
  const copy = structuredClone(site);
  renewProcedures([...walkBlocks([copy])]); assert.deepEqual(copy, site);
  for (const change of [
    (s) => s.extraState.condition = "maybe", (s) => delete s.fields.TARGET, (s) => s.fields.TARGET = "unknown",
    (s) => s.extraState.condition = "try", (s) => delete s.extraState.otherwise,
    (s) => s.extraState.otherwise = false, (s) => { delete s.extraState.condition; delete s.fields.TARGET; },
  ]) {
    const before = structuredClone(site);
    change(site); assert.throws(() => parseProject(writeProject(p)), /condition|command|socket/);
    Object.assign(site, before);
  }
});
