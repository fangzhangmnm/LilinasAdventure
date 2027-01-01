// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// bindings-6 · 在同一个 Trial 里反复读格、跑分支和重建本尊。
import assert from "node:assert/strict";
import { test } from "node:test";
import { actors } from "../../src/values.ts";
import { me, work, xOf } from "../actor-ref/work.mjs";
import { action, b, call, define, gap, get, param, press, set, stack, word } from "../hand-over/work.mjs";
import { Trial, nil, reopen } from "./trial.mjs";

const item = id => b("list_item", { LIST: get(id), INDEX: 1 });
function choose(VALUE, ...cases) {
  const inputs = { VALUE, ELSE: set("branch", "默认") };
  cases.forEach((value, i) => {
    inputs["CASE_" + i] = value;
    inputs["DO_" + i] = set("branch", i + 1);
  });
  return b("control_switch", inputs, {}, { cases: cases.map((_, i) => String(i)), default: true });
}

function start(random) {
  const p = work(), [girl, slime] = p.sprites;
  const cells = ["A", "B", "branch", "step", "seen"];
  p.variables = cells.map(id => ({ id, name: id, value: 0, spriteId: null, shown: true }));
  girl.scripts.blocks = [
    b("data_importboard", {}, {}, { cells }),
    define("later", [word("醒来再看"), gap("who", "谁")], b("control_waitframes", { FRAMES: 3 }),
      b("looks_say", { TEXT: param("who") }), set("seen", param("who"))),
  ];
  slime.scripts.blocks = [define("walk", [word("走一步")], b("motion_changex", { DX: 1 }))];
  const vm = new Trial(p, new Map(), random), ended = [];
  vm.onDiagnostic = d => assert.fail(d.text);
  vm.onEnd = s => ended.push(s);
  vm.greenFlag();
  vm.tick();
  const run = (...blocks) => { vm.runLoose(girl.id, stack(...blocks)); vm.tick(); };
  const read = block => vm.report(girl.id, block);
  const put = (id, v) => vm.setValueIn(undefined, vm.variables.get(id), v);
  const ref = s => vm.report(s.id, me(), s);
  function seven() {
    run(b("control_cloneabsolute", { X: 7, Y: 0 }, { TARGET: slime.id }));
    const s = vm.sprites.find(q => q.clone && q.id === slime.id);
    assert.equal(s.x, 7);
    return s;
  }
  // 三次各插独立的读块。每轮先擦掉分支结果，不能沿用上次的命中。
  function compare(left, right, expected) {
    const op = type => read(b(type, { A: left(), B: right() }));
    const eq = op("op_equals"), ne = op("op_ne");
    run(set("branch", 0), choose(left(), right()));
    assert.deepEqual([eq, ne, read(get("branch"))], [expected, !expected, expected ? 1 : "默认"]);
  }
  return { vm, girl, slime, ended, run, read, put, ref, seven, compare };
}

test("同一格从七号变成 nil 再写 0，等号、不等号和分支始终一致", () => {
  const { vm, put, ref, seven, read, compare } = start();
  const old = seven(), a = () => get("A");
  put("A", ref(old));
  assert.equal(vm.whoIs(read(a())), old);
  compare(a, a, true);
  vm.force(old);
  assert.equal(read(a()), nil);
  compare(a, a, true);
  for (const other of [0, "nil", ref(seven())]) {
    put("B", other);
    compare(a, () => get("B"), false);
    compare(() => get("B"), a, false);
  }
  put("A", 0);
  assert.equal(read(a()), 0);
  compare(a, a, true);
});

test("A 抄 B 后各自追加苹果。保留下标 1 的 nil，逐项和整表都能比较、分支", () => {
  const { vm, put, ref, seven, read, run, compare } = start();
  const old = seven(), apple = id => b("list_add", { CELL: get(id), VALUE: "苹果" });
  put("B", { items: [7, ref(old)] });
  run(set("A", get("B")), apple("B"));
  vm.force(old);
  assert.deepEqual(read(get("A")).items, [7, nil]);
  assert.deepEqual(read(get("B")).items, [7, nil, "苹果"]);
  compare(() => item("A"), () => item("B"), true);
  compare(() => get("A"), () => get("B"), false);
  run(apple("A"));
  assert.deepEqual(read(get("A")).items, [7, nil, "苹果"]);
  compare(() => get("A"), () => get("B"), true);
});

test("switch 只求一次待匹配值，逐项到首次命中为止，保留输入框的数字读法", () => {
  let draws = 0;
  const { vm, seven, ref, put, run, read, compare } = start(() => { draws++; return 0; });
  const old = seven();
  put("A", ref(old));
  vm.force(old);
  const draw = () => b("op_randomint", { A: 1, B: 3 });
  draws = 0;
  run(choose(draw(), get("A"), "1", 1, draw()));
  assert.deepEqual([read(get("branch")), draws], [2, 1]);
  run(choose(get("A"), draw(), get("A"), get("A"), draw()));
  assert.deepEqual([read(get("branch")), draws], [2, 2]);
  compare(() => "1/2", () => 0.5, true);
});

test("强删后照原声明重建。旧句柄、动作、名单和挂起的参数都接不到新人", t => {
  const { vm, girl, slime, ended, put, run, read, ref } = start();
  const nameOf = actors.nameOf;
  t.after(() => { actors.nameOf = nameOf; });
  actors.nameOf = id => id === slime.id ? slime.name : girl.name;
  const old = vm.sprite(slime.id), handle = ref(old), walk = vm.report(slime.id, action("walk"));
  const l = vm.sprite(girl.id);
  put("A", handle);
  put("step", walk);
  put("B", { items: [ref(l), ref(old), walk] });
  assert.equal(vm.whoIs(walk.receiver), old);
  run(call("later", { who: get("A") }));
  assert.equal(read(get("seen")), 0);
  vm.force(old);
  vm.removeSprite(slime.id);
  vm.addSprite(slime);
  const fresh = vm.sprite(slime.id), self = ref(fresh);
  assert.equal(fresh.id, old.id);
  assert.deepEqual({ oldFindsNew: vm.whoIs(handle) === fresh, newIsNil: self === nil },
    { oldFindsNew: false, newIsNil: false });
  assert.equal(vm.whoIs(handle), undefined);
  assert.equal(vm.whoIs(walk.receiver), undefined);
  assert.equal(vm.whoIs(self), fresh);
  assert.equal(self.of, slime.id);
  assert.equal(vm.show(self), slime.name);
  assert.equal(vm.show(handle), "nil");
  assert.equal(vm.show(walk), "nil");
  assert.equal(read(get("A")), nil);
  assert.equal(read(get("step")), nil);
  assert.deepEqual(read(get("B")).items, [ref(l), nil, nil]);
  for (let i = 0; i < 4; i++) vm.tick();
  assert.equal(vm.valueOf(vm.variables.get("seen")), nil);
  assert.equal(l.bubble, "nil");
  const kept = reopen(vm.save({ handle, walk, list: vm.valueOf(vm.variables.get("B")), self }));
  assert.deepEqual(kept, { handle: nil, walk: nil, list: { items: [ref(l), nil, nil] }, self });
  assert.equal(vm.whoIs(kept.self), fresh);

  put("A", 0);
  put("B", 0);
  put("step", 0);
  vm.force(old);
  assert.deepEqual(ended, [old]);
  assert.equal(vm.whoIs(self), fresh);
  // 本尊的私有格按声明找。显示名字也不能凭实例号不同就说是克隆。
  vm.setVariable({ id: "coins", name: "金币", value: 21, spriteId: slime.id, shown: true });
  assert.equal(vm.valueOf(vm.variables.get("coins")), 21);
  put("A", self);
  run(b("looks_say", { TEXT: get("A") }));
  assert.equal(l.bubble, slime.name);
  const x = fresh.x;
  put("step", vm.report(slime.id, action("walk")));
  run(press(get("step")));
  assert.equal(fresh.x, x + 1);
  assert.equal(vm.read(walk), nil);
  vm.force(fresh);
  vm.removeSprite(slime.id);
  vm.addSprite(slime);
  assert.equal(read(get("A")), nil);
  assert.equal(read(get("step")), nil);
  assert.equal(vm.whoIs(self), undefined);
  const third = vm.sprite(slime.id);
  assert.equal(vm.whoIs(ref(third)), third);
  assert.deepEqual(ended, [old, fresh]);
});

test("普通退场不抹去持有中的旧数据，最后一份放手才析构", () => {
  const { vm, put, ref, seven, read, ended } = start();
  const old = seven();
  put("A", ref(old));
  vm.stopAll();
  assert.equal(vm.has(old), false);
  assert.equal(vm.whoIs(read(get("A"))), old);
  assert.equal(read(xOf(get("A"))), 7);
  assert.deepEqual(ended, []);
  put("A", 0);
  assert.deepEqual(ended, [old]);
});
