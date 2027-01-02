// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// 在莉莉娜仓根运行 node experiments/bindings-4/cheese.mjs
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { parseProject, writeProject } from "../../src/project.ts";
import { blankCostume, freshSprite } from "../../src/starter.ts";
import { actions, actors, isEqual, textOf } from "../../src/values.ts";
import { Vm } from "../../src/vm.ts";
import { me, same, work, xOf } from "../actor-ref/work.mjs";
import { action, b, call, define, gap, get, param, press, set, stack, word } from "../hand-over/work.mjs";
import { Trial, nil, reopen } from "./trial.mjs";
import { report } from "./report.mjs";

const wait = () => b("control_waitframes", { FRAMES: 6 });
const board = (...cells) => b("data_board", {}, { TITLE: "" }, { cells });
const imports = (...cells) => b("data_importboard", {}, {}, { cells });
const item = INDEX => b("list_item", { LIST: get("friends"), INDEX });

function setup() {
  const p = work(), [girl, slime] = p.sprites, art = blankCostume("奶酪");
  const cheese = freshSprite("奶酪", slime.parentId, [art.id], []);
  p.costumes.push(art);
  p.sprites.splice(2, 0, cheese);
  p.variables = [];
  function variable(id, name, value, owner) {
    p.variables.push({ id, name, value, spriteId: owner?.id ?? null, shown: true });
  }
  variable("coins", "金币", 10);
  variable("number", "编号", 7, slime);
  variable("bag", "背包", { items: [] }, slime);
  variable("hand", "手里", { items: [] }, girl);
  variable("owner", "主人", 0, cheese);
  variable("friends", "名单", { items: [] }, girl);
  variable("seen", "醒来时读到的参数", "未传入", girl);
  variable("next", "递来的动作", 0);
  variable("entered", "动作走到哪", 0);
  variable("continued", "发起者往下走", 0);
  cheese.scripts.blocks = [board("owner")];
  girl.scripts.blocks = [
    board("hand", "friends", "seen"), imports("next", "continued"),
    define("later", [word("等一等再读"), gap("who", "谁")], set("seen", "等待"), wait(),
      b("looks_say", { TEXT: param("who") }), set("seen", param("who"))),
  ];
  slime.scripts.blocks = [
    board("bag", "number"), imports("coins", "entered"),
    stack(b("event_click"), b("scene_leave", {}, { TARGET: "_self_" })),
    define("step", [word("走一步")], set("entered", 1), wait(), set("entered", 2)),
    stack(b("event_key", {}, { KEY: "2" }), b("motion_changex", { DX: 1 })),
  ];
  return writeProject(p);
}

const source = setup();
const other = new Vm(parseProject(source), new Map());
other.setValueIn(undefined, other.variables.get("coins"), 99);

function start(Machine = Vm) {
  const p = parseProject(source), [girl, slime, cheese] = p.sprites;
  const vm = new Machine(p, new Map()), ended = [];
  vm.onDiagnostic = d => assert.fail(d.text);
  vm.onEnd = s => ended.push(s);
  actors.nameOf = id => p.sprites.find(s => s.id === id)?.name;
  actions.nameOf = id => vm.titleOf(id);
  const tick = (n = 1) => { for (let i = 0; i < n; i++) vm.tick(); };
  const run = block => vm.runLoose(girl.id, block);
  const ref = s => vm.report(s.id, me(), s);
  const read = id => vm.valueOf(vm.variables.get(id));
  const put = (id, value, s) => vm.setValueIn(s, vm.variables.get(id), value);
  function spawn() {
    run(b("control_cloneabsolute", { X: 30, Y: 0 }, { TARGET: slime.id }));
    tick();
    const s = vm.sprites.find(q => q.clone && q.id === slime.id);
    assert.ok(s);
    return s;
  }
  vm.greenFlag();
  tick();
  const s = spawn(), l = vm.sprite(girl.id), c = vm.sprite(cheese.id);
  const direct = vm.captureCell(s, "coins"), number = vm.captureCell(s, "number");
  const once = direct.read(), serial = number.read();
  const owner = vm.captureCell(c, "owner"), bag = vm.captureCell(s, "bag");
  put("bag", { items: [ref(c)] }, s);
  put("owner", ref(s), c);
  put("friends", { items: [ref(s), ref(l), ref(s)] }, l);
  put("next", vm.report(slime.id, action("step"), s));
  const original = owner.read(), friends = read("friends"), step = read("next");
  assert.notEqual(original, friends.items[0]);
  assert.equal(vm.whoIs(step.receiver), s);
  assert.deepEqual(friends.items.map(x => vm.whoIs(x)), [s, l, s]);
  assert.equal(vm.whoIs(original), s);
  assert.deepEqual([once, serial], [10, 7]);
  assert.equal(vm.captureCell(l, "coins"), direct);
  assert.notEqual(other.captureCell(other.sprite(girl.id), "coins"), direct);
  const coins = who => {
    const target = who === nil || who === 0 ? undefined : vm.whoIs(who);
    return [once, direct.read(), target ? vm.captureCell(target, "coins").read() : nil,
      other.valueOf(other.variables.get("coins"))];
  };
  function take() {
    put("hand", bag.read(), l);
    put("bag", { items: [] }, s);
    assert.deepEqual(bag.read().items, []);
    assert.equal(vm.whoIs(read("hand").items[0]), c);
    assert.equal(owner.read(), original);
    run(call("later", { who: item(0) }));
    run(stack(press(get("next")), set("continued", 1)));
    tick();
    assert.deepEqual([read("seen"), read("entered"), read("continued")], ["等待", 1, 0]);
  }
  function drop() {
    put("owner", 0, c);
    put("friends", { items: [] }, l);
    put("next", 0);
  }
  // 每一步记下读数和当时的身份，不能把可变的名单留到最后才看。
  const rows = [];
  function record(operation) {
    const from = (who, id) => vm.report(who.id, get(id), who);
    const label = v => {
      if (v === nil) return "nil";
      if (typeof v === "string" || typeof v === "number") return v;
      if (vm.whoIs(v) === s) return "史";
      if (vm.whoIs(v) === l) return "莉";
      assert.fail("读到了别的身份");
    };
    const master = from(c, "owner"), roster = from(l, "friends").items.map(label);
    const [snapshot, now, via, local] = coins(master);
    assert.equal(local, 99);
    const place = read("hand").items.length ? "莉莉娜" : "背包";
    assert.equal(vm.whoIs((place === "背包" ? bag.read() : read("hand")).items[0]), c);
    rows.push([operation, place, label(master), "[" + roster.join(", ") + "]", label(from(l, "seen")),
      serial, snapshot, now, master === 0 ? "—" : label(via), ended.length]);
  }
  record("装入背包");
  take();
  record("拿走奶酪，剪掉背包的线");
  return { p, vm, s, l, c, ended, ref, read, put, tick, spawn, original, friends, step, direct,
    serial, once, number, owner, coins, record, rows, drop };
}

// 现版的存档重开另起 VM。克隆体没存下来，重复项和接收者仍认得原来的身份。
function currentFile({ p, vm, original, step, l }) {
  const file = writeProject({ ...p, ...vm.state() });
  const again = new Vm(parseProject(file), new Map());
  const read = id => again.valueOf(again.variables.get(id));
  const owner = read("owner"), friends = read("friends").items;
  assert.deepEqual(owner, { ...original, lost: true });
  assert.ok(isEqual(original, owner) && isEqual(step, read("next")));
  assert.ok(isEqual(friends[0], owner) && isEqual(friends[2], owner));
  assert.equal(again.whoIs(owner), undefined);
  assert.equal(again.whoIs(friends[1]), again.sprite(l.id));
  assert.equal(textOf(owner), "史莱姆的克隆体（没有存下来）");
  assert.match(textOf(read("next")), /没有存下来/);
  return textOf(owner);
}

function ordinary() {
  const a = start(), { vm, s, l, original, read, put, tick, coins, ended } = a;
  vm.clickSprite(s);
  tick();
  assert.equal(vm.has(s), false);
  assert.equal(vm.whoIs(original), s);
  assert.deepEqual(ended, []);
  put("coins", 21);
  vm.keyDown("2"); vm.keyUp("2");
  tick();
  assert.equal(vm.sprite(s.id).x, 1); // 同一顶帽子的本体还听得见
  assert.equal(s.x, 30);
  assert.equal(vm.report(l.id, xOf(item(2))), 30);
  assert.deepEqual(coins(read("owner")), [10, 21, 21, 99]);
  assert.equal(a.number.read(), 7);
  a.record("普通退场，甲改为 21");
  tick(7);
  assert.deepEqual([read("entered"), read("continued")], [1, 1]);
  assert.equal(vm.whoIs(read("seen")), s);
  assert.equal(l.bubble, "史莱姆的克隆体");
  assert.equal(vm.report(l.id, same(get("seen"), item(2))), true);
  assert.equal(vm.whoIs(read("next").receiver), s);
  assert.equal(textOf(read("owner")), "史莱姆的克隆体");
  a.record("莉莉娜醒来，记下参数");
  const lost = currentFile(a);
  a.drop();
  assert.deepEqual(ended, []); // 醒来后写下的参数还在
  a.record("清掉主人、名单和动作");
  put("seen", 0, l);
  assert.deepEqual(ended, [s]);
  a.record("再清掉记下的参数");
  assert.equal(a.number.read(), undefined);
  put("seen", 0, l);
  vm.stopAll();
  assert.deepEqual(ended, [s]);
  return { lost, rows: a.rows };
}

function controls() {
  // 去掉其他持有者，只让等候中的参数保活。
  {
    const a = start(), { vm, s, l, tick, ended } = a;
    vm.clickSprite(s); tick();
    a.drop();
    assert.deepEqual(ended, []);
    tick(7);
    assert.equal(vm.whoIs(a.read("seen")), s);
    a.put("seen", 0, l);
    assert.deepEqual(ended, [s]);
  }
  // 红停结束所有脚本。再删「主人」声明，名单和动作仍保留原目标。
  {
    const a = start(), { vm, s, tick, read } = a;
    vm.stopAll(); tick(8);
    assert.equal(vm.has(s), false);
    assert.deepEqual([read("entered"), read("continued"), read("seen")], [1, 0, "等待"]);
    assert.equal(vm.whoIs(read("owner")), s);
    vm.dropVariable("owner");
    assert.equal(a.owner.read(), undefined);
    assert.equal(vm.whoIs(read("friends").items[2]), s);
    assert.equal(vm.whoIs(read("next").receiver), s);
    assert.deepEqual(a.ended, []);
  }
  // 宿主模拟编辑器摘掉一个输入，只测摘掉后的结构，不推断编辑器能自动完成。
  {
    const { vm, s, direct, original, put } = start();
    const add = b("op_add", { A: get("coins"), B: 1 });
    const install = block => vm.setScripts(s.id, [imports("coins"), block]);
    const sockets = () => ["A", "B"].map(name => vm.readSocket(s, add.id, name));
    install(add);
    assert.deepEqual(sockets(), [10, 1]);
    install({ ...add, inputs: { B: add.inputs.B } });
    put("coins", 21);
    assert.deepEqual(sockets(), [null, 1]);
    assert.equal(direct.read(), 21);
    assert.equal(vm.whoIs(original), s);
  }
}

function forced() {
  const a = start(Trial), { vm, s, l, c, original, friends, step, read, put, tick, coins, ended } = a;
  const copy = structuredClone(original);
  assert.ok(vm.equal(copy, friends.items[2]));
  assert.ok(!vm.equal(original, nil));
  assert.equal(vm.show(step), "走一步");
  assert.equal(vm.whoIs(vm.report(l.id, item(0))), s);
  vm.force(s);
  assert.deepEqual(ended, [s]);
  assert.equal(vm.has(s), false);
  assert.equal(vm.whoIs(original), undefined);
  assert.equal(a.number.read(), undefined);
  put("coins", 21);
  assert.equal(vm.whoIs(read("hand").items[0]), c);
  assert.equal(vm.report(c.id, get("owner")), nil);
  assert.deepEqual([0, 1, 2].map(i => vm.report(l.id, item(i))), [nil, a.ref(l), nil]);
  assert.equal(vm.report(l.id, get("next")), nil);
  assert.deepEqual(coins(vm.read(a.owner.read())), [10, 21, nil, 99]);
  a.record("强删史莱姆，甲改为 21");

  // 反例：只让 whoIs 找不到仍会留下能比较、显示、写进作品的身份。
  assert.ok(isEqual(copy, original));
  assert.equal(textOf(original), "史莱姆的克隆体");
  currentFile(a);
  assert.equal(vm.read(copy), nil);
  assert.ok(vm.equal(copy, nil) && vm.equal(original, nil) && vm.equal(step, nil));
  assert.ok(!vm.equal(copy, "nil") && !vm.equal(copy, 0));
  assert.equal(vm.show(original), "nil");
  assert.equal(vm.show(friends), "[nil, 莉莉娜, nil]");
  assert.ok(vm.equal(friends, { items: [nil, a.ref(l), nil] }));

  const next = a.spawn();
  assert.equal(next.id, s.id);
  assert.notEqual(next.actor, s.actor);
  assert.equal(vm.captureCell(next, "number").read(), a.serial);
  assert.ok(!vm.equal(a.ref(next), copy));
  assert.equal(vm.whoIs(a.ref(next)), next);
  assert.equal(vm.read(a.owner.read()), nil);
  assert.equal(read("seen"), "等待");
  a.record("新生一只同名的 7 号");
  tick(7);
  assert.equal(read("seen"), nil); // 直接查赋值结果，不能靠显示时再补一次转换
  assert.equal(l.bubble, "nil");
  assert.equal(vm.report(l.id, same(get("seen"), item(2))), true);
  assert.equal(vm.report(l.id, same(get("seen"), item(1))), false);
  assert.deepEqual([read("entered"), read("continued")], [1, 1]);
  assert.equal(vm.running, false);
  assert.equal(vm.show(read("next")), "nil");
  assert.deepEqual(coins(vm.read(read("owner"))), [10, 21, nil, 99]);
  a.record("莉莉娜醒来，记下参数");

  const values = { owner: read("owner"), friends: read("friends"), seen: read("seen"),
    step: read("next"), serial: a.serial, once: a.once };
  const file = vm.save(values);
  assert.ok(!file.includes(s.actor));
  const kept = reopen(file);
  assert.deepEqual(kept, { owner: nil, friends: { items: [nil, a.ref(l), nil] },
    seen: nil, step: nil, serial: 7, once: 10 });
  assert.equal(vm.whoIs(kept.friends.items[1]), l);
  const alt = reopen(vm.save(values, { compact: true, keepAction: true }));
  assert.deepEqual(alt.friends.items, [a.ref(l)]);
  assert.deepEqual(alt.step, { action: step.action, receiver: nil });
  assert.equal(vm.whoIs(alt.step.receiver), undefined);
  assert.equal(vm.show(alt.step), "走一步（接收者 nil）");
  assert.ok(!vm.equal(alt.step, vm.report(next.id, action("step"), next)));
  for (const compact of [false, true]) for (const keepAction of [false, true]) {
    const result = reopen(vm.save(values, { compact, keepAction }));
    assert.deepEqual(result.friends, (compact ? alt : kept).friends);
    assert.deepEqual(result.step, (keepAction ? alt : kept).step);
  }
  const options = [kept, alt].map(x => [vm.show(x.friends), vm.show(x.step)]);

  vm.force(s);
  a.drop(); put("seen", 0, l);
  assert.deepEqual(ended, [s]);
  assert.equal(vm.whoIs(a.ref(next)), next);
  return { options, rows: a.rows };
}

const current = ordinary();
controls();
const trial = forced();
assert.deepEqual(current.rows.slice(0, 2), trial.rows.slice(0, 2));
const headers = ["操作", "奶酪在", "主人", "名单", "参数", "编号", "抄下金币", "直读甲", "经主人", "释放次数"];
const rows = [...current.rows, ...trial.rows.slice(2)];
console.table(rows.map(row => Object.fromEntries(headers.map((h, i) => [h, row[i]]))));
console.log("现版存档重开", current.lost, "强删后实验 JSON 重读", trial.options);
const path = new URL("./奶酪还在，主人呢.html", import.meta.url);
const html = report(headers, current, trial);
if (process.argv.includes("--write")) writeFileSync(path, html);
if (process.argv.includes("--check")) {
  assert.ok(html === readFileSync(path, "utf8"), "结果表变了，请核对后用 --write 重生成");
  console.log("顺序表与实验结果一致。");
}
