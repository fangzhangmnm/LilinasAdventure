// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// 目标试案。只有低通的算式来自主程序。图的边界、历史和入口都在实验里。
import assert from "node:assert/strict";
import { TIMED } from "../../src/timed.ts";

// wires 是装配关系。已经交出去的读口和算出的值（包括名单里的句柄）不沿这张图重接。
function node(init = () => null, snapshot = value => value) {
  return { wires: {}, init, snapshot, value: null };
}
function original() {
  const slime = { name: "史莱姆" };
  const a = node();
  a.program = { cutoff: 1, step: TIMED.low_pass.go, entries: new Map([["金币", "coins"]]) };
  const filter = () => ({ ...node(), wires: { owner: a } });
  const x = filter(), coins = node(() => 0);
  const friends = node(self => [slime, self], list => list.slice());
  a.wires = { coins, x, y: filter(), monitor: { ...node(), wires: { input: x, machine: a } }, friends };
  coins.value = 10;
  friends.value = friends.init(a);
  a.once = coins.value;
  a.port = () => coins.value;
  return a;
}

function shadow(a, mode, sharedFriends = false) {
  const { coins, x, y, monitor, friends } = a.wires;
  // 先圈出这一批。每个旧身份只分配一次，回边也有落点。
  const inside = [a, coins, x, y, monitor];
  if (!sharedFriends) inside.push(friends);
  const twins = new Map(inside.map(old => [old, { ...old }]));
  const self = twins.get(a);
  for (const [old, next] of twins) {
    next.wires = {};
    for (const [key, target] of Object.entries(old.wires)) next.wires[key] = twins.get(target) ?? target;
    next.value = mode === "新生" ? old.init(self) : old.snapshot(old.value);
  }
  assert.equal(self.program, a.program);
  assert.equal(self.port, a.port);
  assert.equal(self.wires.monitor.wires.input, self.wires.x);
  assert.equal(self.wires.monitor.wires.machine, self);
  assert.equal(self.wires.x.wires.owner, self);
  assert.equal(self.wires.y.wires.owner, self);
  assert.notEqual(self.wires.x, self.wires.y);
  for (const [old, next] of twins) assert.notEqual(old, next);
  return self;
}

// 两个摆位用同一份低通程序。一次采样只推进所选的那一台。
function sample(unit, frame, input) {
  const prev = unit.value;
  if (prev?.frame === frame) return prev.out;
  const { cutoff, step } = unit.wires.owner.program;
  const dt = prev ? (frame - prev.frame) / 30 : 0;
  const { now, out } = step(prev?.now ?? null, [input(), cutoff], dt);
  unit.value = { frame, now, out }; // 整条更换，旧记录不会再写
  return out;
}

export function instruments() {
  const a = original(), b = shadow(a, "新生");
  const read = (s, n, frame) => {
    const { x, y, monitor } = s.wires;
    const first = sample(x, frame, () => n);
    const again = sample(monitor.wires.input, frame, () => assert.fail("第二根线又取了输入"));
    assert.equal(again, first);
    return [first, sample(y, frame, () => 0 - n)];
  };
  let warm;
  for (let t = 1; t <= 3; t++) {
    warm = [read(a, 7, t), read(b, 8, t)];
    assert.deepEqual(warm, [[7, -7], [8, -8]]);
  }
  const newborn = shadow(a, "新生"), copy = shadow(a, "续跑");
  a.program.cutoff = 2;
  const after = [read(a, 0, 4), read(b, 0, 4)];
  const resumed = read(copy, 0, 4), cold = read(newborn, 0, 4);
  assert.deepEqual(resumed, after[0]);
  assert.deepEqual(cold, [0, 0]);
  // 第四帧恰好相同。第五帧只让本尊继续收 7，检查两份历史真的能分开。
  const [parentX] = read(a, 7, 5), [copyX] = read(copy, 0, 5);
  assert.ok(parentX > resumed[0] && copyX < resumed[0]);
  return { warm, after, resumed, cold };
}

export function lists() {
  const a = original(), b = shadow(a, "新生"), c = shadow(a, "续跑"), d = shadow(a, "续跑", true);
  const list = s => s.wires.friends.value;
  const names = new Map([[list(a)[0], "史莱姆"], [a, "甲"], [b, "乙"], [c, "丙"], [d, "丁"]]);
  const row = () => [a, b, c, d].map(s => {
    assert.equal(list(s).length, 2);
    assert.equal(list(s)[0], list(a)[0]);
    return list(s).map(member => names.get(member));
  });
  const birth = row();
  assert.deepEqual(birth.map(m => m[1]), ["甲", "乙", "甲", "甲"]);
  assert.equal(d.wires.friends, a.wires.friends);
  assert.notEqual(list(c), list(a));
  list(c).pop();
  list(c).push(c);
  const own = row();
  assert.deepEqual(own.map(m => m[1]), ["甲", "乙", "丙", "甲"]);
  list(d).pop();
  list(d).push(d);
  const shared = row();
  assert.deepEqual(shared.map(m => m[1]), ["丁", "乙", "丙", "丁"]);
  return [birth, own, shared];
}

// 只对金币试第三种办法，首次写入前一直回读甲。先按声明找入口，再看覆盖项。
function find(s) {
  const id = s.program.entries.get("金币");
  if (id === undefined) return;
  return s.overrides?.get(id) ?? s.wires[id];
}
export function balances() {
  const a = original(), b = shadow(a, "新生"), c = shadow(a, "续跑");
  const d = { program: a.program, wires: { coins: a.wires.coins }, overrides: new Map() };
  // 仪器按「本机」回到这份装配，另两根线仍是当时的读数和甲的格。
  const local = s => find(s.wires.monitor.wires.machine);
  const row = () => [b.once, b.port(), ...[local(b), local(c), find(d)].map(cell => cell?.value ?? "无入口")];
  const rows = [row()];
  a.wires.coins.value = 21;
  rows.push(row());
  find(b).value = find(c).value = 99;
  d.overrides.set("coins", { value: 99 });
  const held = find(d);
  rows.push(row());
  a.program.entries.delete("金币");
  assert.equal(find(a), undefined);
  rows.push(row());
  // 同名新声明有自己的格。用旧格和独立读口证明剪掉的只是入口。
  a.program.entries.set("金币", "coins2");
  for (const s of [a, b, c, d]) s.wires.coins2 = { value: 0 };
  a.wires.coins.value = 31;
  rows.push(row());
  assert.equal(held.value, 99);
  assert.deepEqual(rows, [
    [10, 10, 0, 10, 10],
    [10, 21, 0, 10, 21],
    [10, 21, 99, 99, 99],
    [10, 21, "无入口", "无入口", "无入口"],
    [10, 31, 0, 0, 0],
  ]);
  return rows;
}
