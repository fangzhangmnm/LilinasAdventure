// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
import assert from "node:assert/strict";
import { test } from "node:test";
import { b, call, define, game, gap, get, param, set, stack, word } from "../experiments/hand-over/work.mjs";
import { answer, forward, implementation } from "../experiments/outputs/declarations.mjs";
import { returns } from "../experiments/outputs/returns.mjs";
import { callouts } from "../experiments/outputs/callouts.mjs";
import { height, receive, tell } from "../experiments/outputs/commands.mjs";
import { checkWires } from "../src/procedure-links.ts";
import { makeMask } from "../src/geometry.ts";
import { callOutputId } from "../src/procedures.ts";
import { Vm } from "../src/vm.ts";

const flag = (...body) => stack(b("event_onstage"), ...body);
const wait = (FRAMES = 1) => b("control_waitframes", { FRAMES });
const move = (DX) => b("motion_changex", { DX });
const changeY = (DY) => b("motion_changey", { DY });
const when = (COND, ...body) => b("control_if", { COND, DO: stack(...body) });
const inside = (...body) => b("control_interruptible", { DO: stack(...body) }, { MESSAGE: "cancel" });
const stop = (WHAT = "this") => b("control_stop", {}, { WHAT });
const jump = (...args) => ({ ...call(...args), type: "procedures_tailcall" });
const eq = (A, B) => b("op_equals", { A, B });
const minus = (A, B) => b("op_subtract", { A, B });
const index = (index) => b("op_index", {}, {}, { index });
const out = (site, field = "x") => index(callOutputId(site.id, field));
const number = (id = "x") => gap(id, "位置", "number");
const pair = () => [number(), gap("ok", "通过", "boolean")];
const board = (...cells) => b("data_board", {}, { TITLE: "" }, { cells });
const play = (blocks, initial = {}, draw = () => 0.5, other = []) => {
  const cells = Object.keys(initial);
  const project = game(cells.length ? [board(...cells), ...blocks] : blocks, cells.map((id) => ({ id, name: id, value: initial[id] })));
  project.sprites[1].id = "other";
  project.sprites[1].scripts.blocks = other;
  project.messages.push({ id: "cancel", name: "cancel" });
  const mask = makeMask(8, 8, new Uint8Array(64).fill(1), 3);
  const vm = new Vm(project, new Map(project.costumes.map((c) => [c.id, mask])), draw);
  const she = vm.sprite(project.sprites[0].id), warnings = [], ended = [];
  vm.onDiagnostic = (d) => warnings.push(d);
  vm.onEnd = (s) => ended.push(s);
  vm.clock = () => 0;
  vm.greenFlag();
  return { vm, she, warnings, ended, read: (...keys) => keys.map((k) => she.own.get(k)) };
};

test("no outputs: fall through, return or exit. Each resumes its caller", () => {
  const { vm, she, warnings } = play([flag(call("a"), call("b"), call("c"), move(1)),
    define("a", [word("末尾")], move(2)), define("b", [word("早退")], when(1, answer("b")), move(40)),
    define("c", [word("退出")], when(1, stop()), move(80))]);
  vm.tick();
  assert.deepEqual([she.x, vm.running, warnings], [3, false, []]);
});

test("return through nested mouths and a do: 0, false and empty text all arrive, with one draw and no later side effects", () => {
  const site = call("outer"), inner = call("inner"), die = b("op_randomint", { A: 1, B: 6 });
  const row = [...pair(), gap("label", "字", "text")];
  const early = answer("inner", { x: 0, ok: eq(0, 1), label: "" });
  const body = b("procedures_do", { DO: inside(inside(when(1, early), move(10)), move(20)) }, {}, { parts: [] });
  let draws = 0;
  const { vm, she, warnings, read } = play([
    flag(site, set("a", out(site)), set("b", out(site, "ok")), set("c", out(site, "label")), changeY(out(site, "die")), changeY(out(site, "die"))),
    implementation("inner", [word("内")], row, body, move(40)),
    implementation("outer", [word("外")], [...row, number("die")], inner, wait(), changeY(1),
      answer("outer", { x: out(inner), ok: out(inner, "ok"), label: out(inner, "label"), die })),
  ], { a: 8, b: true, c: "before" }, () => { draws++; return 0.5; });
  vm.tick(); assert.deepEqual(read("a", "b", "c"), [8, true, "before"]);
  vm.tick(); assert.deepEqual(read("a", "b", "c"), [0, false, ""]);
  assert.deepEqual([she.x, she.y, draws, vm.running, warnings], [0, 9, 1, false, []]);
});

test("two sites keep the two positions, simultaneous invocations of the same site keep their parameters", () => {
  const first = call("forward", { steps: 3 }), second = call("forward", { steps: 4 });
  const common = call("f", { n: param("k") }), a = call("g", { k: 1 }), z = call("g", { k: 2 });
  const { vm, read, she, warnings } = play([forward(),
    flag(first, second, wait(), set("first", out(first, "after")), set("second", out(second, "after")), set("again", out(first, "after"))),
    implementation("f", [word("等"), number("n")], [number()], wait(param("n")), answer("f", { x: param("n") })),
    implementation("g", [word("转交"), number("k")], [number("y")], common, wait(), answer("g", { y: out(common) })),
    flag(a, set("a", out(a, "y"))), flag(z, set("z", out(z, "y"))),
  ], { first: -1, second: -1, again: -1, a: -1, z: -1 });
  vm.tick(); vm.tick(); vm.tick();
  assert.deepEqual(read("first", "second", "again", "a", "z"), [3, 7, 3, 1, -1]);
  vm.tick(); assert.deepEqual(read("a", "z"), [1, 2]);
  assert.deepEqual([she.x, vm.running, warnings], [7, false, []]);
});

test("a missing or ill-typed field, an exit and a fall-through identify the source. No partial assignments", () => {
  for (const [body, problem] of [[answer("f", { x: 3 }), /通过.*空槽/], [answer("f", { x: 3, ok: 1 }), /通过.*真或假.*数/],
    [answer("f", { x: "", ok: eq(1, 1) }), /位置.*数.*空槽/], [stop(), /位置.*没有返回/], [null, /位置.*没有返回/]]) {
    const site = call("f"), def = implementation("f", [word("检查")], pair(), move(1), ...(body ? [body] : []));
    const { vm, warnings, she, read } = play([def, flag(site, set("a", out(site)), set("b", out(site, "ok")), move(2))], { a: 9, b: true });
    vm.tick();
    assert.equal(warnings[0]?.where, (body ?? def).id);
    assert.match(warnings[0].text, /检查/); assert.match(warnings[0].text, problem);
    assert.deepEqual(read("a", "b"), [9, true]); assert.equal(she.x, 3);
  }
});

test("on the next round a failed call cannot borrow either field, and can succeed again", () => {
  const site = call("f"), bad = answer("f", { x: 12 });
  const def = implementation("f", [word("取")], pair(), move(1), when(eq(b("motion_x"), 2), bad),
    answer("f", { x: b("motion_x"), ok: eq(b("motion_x"), 1) }));
  const loop = b("control_repeat", { TIMES: 3, DO: stack(site, set("a", out(site)), set("b", out(site, "ok"))) }, { PACE: "frame" });
  const { vm, warnings, read } = play([def, flag(loop)], { a: -1, b: false });
  vm.tick(); assert.deepEqual(read("a", "b"), [1, true]);
  vm.tick(); assert.deepEqual(read("a", "b"), [1, true]); assert.equal(warnings[0]?.where, bad.id);
  vm.tick(); assert.deepEqual(read("a", "b"), [3, false]);
});

test("a tail jump keeps the original destination without growing the stack, even from a mouth", () => {
  const site = call("f", { n: 1200 });
  const def = implementation("f", [word("倒数"), number("n")], [number()], when(eq(param("n"), 0), wait(), answer("f", { x: 7 })),
    inside(jump("f", { n: minus(param("n"), 1) })), move(20));
  const { vm, she, warnings } = play([def, flag(site, move(out(site)))]);
  vm.tick(); assert.equal(vm.threads[0].calls.length, 2);
  vm.tick(); assert.deepEqual([she.x, vm.running, warnings], [7, false, []]);
});

test("a tail jump that cannot supply the promised field still runs once, without borrowing a namesake", () => {
  for (const fields of [[], [number("other")], [gap("x", "位置", "text")]]) {
    const site = call("f"), tail = jump("g");
    const def = implementation("f", [word("外")], [number()], tail);
    const g = implementation("g", [word("内")], fields, move(1), answer("g", fields.length ? { [fields[0].param]: "88" } : {}));
    const { vm, she, warnings, read } = play([def, g, flag(site, set("a", out(site)), move(2))], { a: 9 });
    vm.tick();
    assert.equal(warnings[0]?.where, tail.id); assert.match(warnings[0].text, /外.*位置.*没有返回/);
    assert.deepEqual([she.x, ...read("a")], [3, 9]);
  }
});

const actor = (id) => gap(id, id, "actor"), list = (id) => gap(id, id, "list");
const spawn = (x) => b("control_cloneabsolute", { X: x, Y: 0 }, { TARGET: "other" });
const born = (site) => index(site.extraState.outs.actor);
const xOf = (WHO) => b("actor_x", { WHO });
const append = (cell, VALUE) => b("list_add", { CELL: get(cell), VALUE });
const drop = () => flag(b("scene_leave", {}, { TARGET: "_self_" }));

test("exchange the two actor numbers twice. A returned roster can be edited independently and still holds the same actors", () => {
  const one = spawn(7), two = spawn(8);
  const first = call("swap", { a: born(one), b: born(two), roster: get("original") });
  const second = call("swap", { a: out(first, "left"), b: out(first, "right"), roster: out(first, "copy") });
  const def = implementation("swap", [word("交换"), actor("a"), actor("b"), list("roster")], [actor("left"), actor("right"), list("copy")],
    wait(), answer("swap", { left: param("b"), right: param("a"), copy: param("roster") }));
  const { vm, she, warnings, ended, read } = play([def, flag(one, two, append("original", born(one)), first, second,
    set("copy", out(second, "copy")), append("copy", out(first, "left")),
    set("l", out(second, "left")), set("r", out(second, "right")))],
    { original: { items: [] }, copy: { items: [] }, l: 0, r: 0 }, undefined, [drop()]);
  vm.tick(); vm.tick(); vm.tick();
  const [original, copy, left, right] = read("original", "copy", "l", "r");
  assert.deepEqual([vm.whoIs(left),vm.whoIs(right)],[undefined,undefined]); assert.deepEqual([left.actor,right.actor],ended.map(s=>s.actor));
  assert.deepEqual(original.items.map(a=>a.actor), [left.actor]); assert.deepEqual(copy.items.map(a=>a.actor), [left.actor,right.actor]);
  assert.deepEqual([warnings, vm.running], [[],false]);
  const clear = (key) => vm.setValueIn(she, vm.variables.get(key), 0);
  clear("l"); clear("r"); assert.equal(ended.length,2);
  clear("copy"); assert.equal(ended.length,2);
  clear("original"); assert.deepEqual(ended.map((s) => s.x), [7, 8]);
});

test("the only hold crosses a return from an inner scope. An unused output, a stop and a normal end release it", () => {
  for (const how of ["read", "unused", "stop", "bad"]) {
    const make = spawn(24), site = call("new");
    const def = implementation("new", [word("生成")], [actor("who"), number()],
      inside(make, wait(), answer("new", { who: born(make), x: how === "bad" ? "wrong" : 2 })));
    const use = move(xOf(out(site, "who")));
    const { vm, she, ended, warnings } = play([def, flag(site, wait(), ...(how === "unused" ? [] : [use])), ...(how === "unused" ? [use] : [])],
      {}, undefined, [drop()]);
    vm.tick(); assert.equal(ended.length,1);
    vm.tick(); assert.equal(ended.length,1);
    if (how === "stop") vm.stopAll(); else vm.tick();
    assert.deepEqual([she.x, ended.map((s) => s.x)], [0, [24]]);
    if (how === "bad") assert.match(warnings[0].text, /位置.*数.*文字/); else if(how==="read") assert.match(warnings[0].text,/读不出来/); else assert.deepEqual(warnings, []);
  }
});

test("interrupting the caller's mouth discards an in-flight call or an already delivered row. Reentry gets a new instance", () => {
  for (const beforeReturn of [true, false]) {
    const make = spawn(12), site = call("new");
    const def = implementation("new", [word("生成")], [actor("who")], make, wait(beforeReturn ? 4 : 1), answer("new", { who: born(make) }));
    const body = inside(site, wait(4), move(xOf(out(site, "who"))));
    const top = flag(body, changeY(1));
    const { vm, she, warnings, ended } = play([def, top], {}, undefined, [drop()]);
    vm.tick(); vm.tick(); assert.equal(ended.length,1);
    vm.runLoose(she.id, b("event_broadcast", { MESSAGE: "cancel" })); vm.tick(); vm.tick();
    assert.deepEqual([she.x, she.y, ended.length, vm.running], [0, 1, 1, false]);
    vm.toggleStack(she.id, top.id);
    for (let i = 0; i < 10; i++) vm.tick();
    assert.deepEqual([she.x,she.y,ended.length,vm.running],[0,2,2,false]); assert.match(warnings[0].text,/读不出来/);
    assert.notEqual(ended[0].actor, ended[1].actor);
  }
});

test("a missing result in an expression cannot become a valid number on the next return", () => {
  const first = call("f"), second = call("g");
  const ret = answer("g", { x: 42, y: minus(1, out(first)) });
  const { vm, warnings, read } = play([
    flag(second, set("a", out(second)), set("b", out(second, "y"))),
    implementation("f", [word("内")], [number()], stop()),
    implementation("g", [word("外")], [number(), gap("y", "余量", "number")], first, ret),
  ], { a: 10, b: 20 });
  vm.tick();
  assert.deepEqual(read("a", "b"), [10, 20]);
  assert.match(warnings.find((d) => d.where === ret.id).text, /余量.*空槽/);
});

test("compatible tail jumps match fields by id. Changing the awaited declaration cannot deliver half a row", () => {
  for (const edit of [false, true]) {
    const site = call("f"), g = implementation("g", [word("内")], pair().reverse(), wait(), answer("g", { ok: eq(1, 2), x: 3 }));
    const blocks = [flag(site, set("a", out(site)), set("b", out(site, "ok"))), implementation("f", [word("外")], pair(), jump("g")), g];
    const { vm, she, warnings, read } = play(blocks, { a: 10, b: true });
    vm.tick();
    if (edit) {
      g.extraState.outputs.shift();
      delete g.next.block.next.block.inputs.ARG_ok;
      vm.setScripts(she.id, blocks);
    }
    vm.tick();
    assert.deepEqual(read("a", "b"), edit ? [10, true] : [3, false]);
    if (edit) assert.match(warnings[0].text, /通过.*没有返回/); else assert.deepEqual(warnings, []);
  }
});

test("the reopened editor example: flag returns early, clicking the sprite runs out of blocks", () => {
  const p = returns(), [girl] = p.sprites, warnings = [];
  const mask = makeMask(8, 8, new Uint8Array(64).fill(1), 3);
  const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, mask]))), she = vm.sprite(girl.id);
  vm.onDiagnostic = (d) => warnings.push(d);
  vm.greenFlag(); vm.tick();
  assert.deepEqual([she.x, she.bubble, warnings], [7, "x = 7", []]);
  vm.clickSprite(she); vm.tick();
  assert.equal(she.bubble, "走到末尾，漏答了。");
  assert.deepEqual(warnings.map((d) => [d.where, d.why]), [[girl.scripts.blocks[0].id, "ARG_x"]]);
});

test("the saved call rows: 3, 7, 3 and a boolean after one frame. Reading a balance twice debits only once", () => {
  const p = callouts(), warnings = [], mask = makeMask(8, 8, new Uint8Array(64).fill(1), 3);
  const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, mask]))), she = vm.sprite(p.sprites[0].id);
  vm.onDiagnostic = (d) => warnings.push(d);
  vm.greenFlag(); vm.tick();
  assert.deepEqual([she.x, she.own.get("moves"), she.bubble], [7, 2, null]);
  vm.tick();
  assert.match(she.bubble, /3、7、3.*2次/);
  assert.deepEqual([she.x, she.own.get("moves")], [7, 2]);
  vm.clickSprite(she); vm.tick();
  assert.match(she.bubble, /余额7，再读7/);
  assert.deepEqual([she.own.get("coins"), warnings], [7, []]);
});

test("a call inside an if cannot feed the rest of the stack, nor can a downstream block started on its own borrow the last answer", () => {
  const a = call("forward", { steps: "3" }), use = set("inside", out(a, "after")), leak = out(a, "after");
  const loop = b("control_repeat", { TIMES: 2, DO: stack(when(eq(b("motion_x"), 0), a, use), set("outside", leak)) }, { PACE: "frame" });
  const { vm, she, warnings, read } = play([flag(loop), forward()], { inside: 0, outside: 99 });
  vm.tick(); vm.tick(); vm.tick();
  assert.deepEqual([she.x, ...read("inside", "outside")], [3, 3, 99]);
  assert.equal(warnings[0].where, leak.id); assert.match(warnings[0].text, /没有可用的回答/);
  she.own.set("inside", 42);
  vm.toggleStack(she.id, use.id); vm.tick();
  assert.deepEqual([she.x, ...read("inside", "outside")], [3, 42, 99]);
  assert.equal(warnings.at(-1).where, use.inputs.VALUE.block.id);
});

test("a returned actor goes straight to a command. A returned number does not fit that socket", () => {
  const a = call("who"), actor = () => out(a, "me");
  const who = implementation("who", [word("谁")], [gap("me", "我", "actor"), number()], answer("who", { me: b("actor_me"), x: 17 }));
  const hat = receive("height", height(), b("motion_sety", { Y: param("h") }));
  const blocks = [flag(a, tell("height", actor(), { h: out(a) })), who, hat];
  const { vm, she, warnings } = play(blocks);
  vm.tick(); vm.tick();
  assert.deepEqual([she.y, warnings], [17, []]);
  const bad = tell("height", out(a), { h: actor() }), errors = [];
  checkWires([...blocks, bad], new Map(), (b, key, msg) => errors.push([b.id, key, msg]));
  assert.deepEqual(errors.map(([id, key]) => [id, key]), [[bad.id, "WHO"], [bad.id, "ARG_h"]]);
});
