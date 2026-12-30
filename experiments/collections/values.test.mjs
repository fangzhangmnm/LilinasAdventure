// Claude Opus 5.6 High · Claude Code · 2026-12-30（美东）
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  List, BagSet, Dict, tensor, broadcast, contract,
  shapeOf, elementsOf, reshape, permute, at, changed, windowOf, lendBlocks,
} from './values.mjs';

const same = (t, shape, flat) => {
  assert.deepEqual([...t.shape], shape);
  assert.deepEqual(t.flat(), flat);
};
const m23 = () => tensor([2, 3], [1, 2, 3, 4, 5, 6]);

test('List：从 1 开始、返回新值、保留引用', () => {
  const ref = {};
  const source = [ref, new List([1])];
  const a = new List(source);
  source.push('外部修改');
  assert.equal(a.length, 2);
  assert.equal(a.at(1), ref);
  assert.equal(a.at(2).at(1), 1);
  assert.deepEqual([...a.append(3)].length, 3);
  assert.deepEqual([...new List([1, 2, 3]).replace(2, 9)], [1, 9, 3]);
  assert.deepEqual([...new List([1, 2, 3]).remove(1)], [2, 3]);
  assert.equal(a.length, 2);
  for (const i of [0, 3, -1, 1.5, '1']) assert.throws(() => a.at(i), /List 下标/);
  assert.throws(() => new List().remove(1), /没有合法下标/);
  assert.throws(() => new List(5), /可迭代/);
});

test('BagSet：去重与身份比较', () => {
  const x = {}, y = {};
  const a = new BagSet([x, y, x, 1]);
  const b = new BagSet([1, y, 2]);
  assert.equal(a.size, 3);
  assert.ok(a.has(x) && !a.has({}));
  assert.deepEqual([...a.intersect(b)], [y, 1]);
  assert.equal(a.union(b).size, 4);
  const d = a.difference(b);
  assert.ok(d.size === 1 && d.has(x));
  assert.ok(new BagSet([x, y]).equals(new BagSet([y, x])));
  assert.ok(!new BagSet([x]).equals(new BagSet([y])));
  assert.throws(() => a.union([1]), /应为 BagSet/);
});

test('Dict：身份键、不可变、缺项报错', () => {
  const k = {}, k2 = {};
  const a = new Dict([[k, 1], [NaN, 2]]);
  const b = a.set(k, 5).set(k2, undefined);
  assert.equal(a.get(k), 1);
  assert.equal(b.get(k), 5);
  assert.equal(b.size, 3);
  assert.ok(b.has(k2));
  assert.equal(b.get(k2), undefined);
  assert.equal(a.remove(NaN).size, 1);
  assert.equal(new Dict([[0, 'z']]).remove(-0).size, 0);
  assert.equal(a.entries().at(1).at(1), k);
  assert.throws(() => a.get({}), /没有键/);
  assert.throws(() => a.remove(k2), /没有键/);
  assert.throws(() => new Dict([1]), /\[键, 值\]/);
});

test('tensor：第一轴最快、独立存储、零维为 number', () => {
  const source = [1, 2, 3, 4, 5, 6];
  const t = tensor([2, 3], source);
  source[0] = 99;
  assert.equal(t.get(1, 1), 1);
  assert.equal(t.get(2, 1), 2);
  assert.equal(t.get(1, 2), 3);
  assert.deepEqual([...t.strides], [1, 2]);
  assert.equal(t.offset, 0);
  t.flat()[0] = 99;
  assert.equal(t.get(1, 1), 1);
  assert.throws(() => { t.shape[0] = 9; }, TypeError);
  assert.equal(tensor([], [7]), 7);
  same(tensor([0, 2], []), [0, 2], []);
  assert.throws(() => t.get(0, 1), /第 1 轴下标/);
  assert.throws(() => t.get(1, 4), /第 2 轴下标/);
  assert.throws(() => t.get(1), /2 个轴/);
  assert.throws(() => tensor([2], [1]), /需要 2 个元素/);
  assert.throws(() => tensor([-1], []), /非负整数/);
  assert.throws(() => tensor([1], ['1']), /应为 number/);
});

test('permute / reshape / with', () => {
  const t = m23();
  const p = t.permute([2, 1]);
  same(p, [3, 2], [1, 3, 5, 2, 4, 6]);
  same(p.reshape([2, 3]), [2, 3], [1, 3, 5, 2, 4, 6]);
  same(t.reshape([3, 2]), [3, 2], [1, 2, 3, 4, 5, 6]);
  assert.equal(tensor([1, 1], [8]).reshape([]), 8);

  same(p.with([3, 1], 50), [3, 2], [1, 3, 50, 2, 4, 6]);
  same(t, [2, 3], [1, 2, 3, 4, 5, 6]);

  const c = tensor([2, 3, 4], Array.from({ length: 24 }, (_, n) => n));
  const q = c.permute([3, 1, 2]);
  assert.deepEqual([...q.shape], [4, 2, 3]);
  assert.equal(q.get(4, 1, 2), c.get(1, 2, 4));

  assert.throws(() => t.permute([1, 1]), /排列/);
  assert.throws(() => t.permute([0, 1]), /permute 维度/);
  assert.throws(() => t.reshape([4]), /reshape/);
  assert.throws(() => t.with([1, 1], '2'), /应为 number/);
});

test('broadcast：从第一轴对齐', () => {
  const add = (a, b) => a + b;
  const t = m23();
  same(broadcast(add, t, tensor([2], [10, 20])), [2, 3], [11, 22, 13, 24, 15, 26]);
  same(broadcast(add, tensor([1, 3], [100, 200, 300]), t), [2, 3], [101, 102, 203, 204, 305, 306]);
  same(broadcast(add, tensor([2], [1, 2]), tensor([1, 2], [10, 20])), [2, 2], [11, 12, 21, 22]);
  same(broadcast((a, b, c) => a * b + c, t.permute([2, 1]), 2, 1), [3, 2], [3, 7, 11, 5, 9, 13]);
  assert.equal(broadcast(add, 1, 2), 3);
  same(broadcast(add, tensor([0], []), tensor([1], [1])), [0], []);
  assert.throws(() => broadcast(add, t, tensor([3], [1, 2, 3])), /第 1 轴无法广播/);
  assert.throws(() => broadcast(() => true, t), /返回值/);
});

test('contract：三项共享同一指标', () => {
  const i = {};
  const terms = [[1, 2], [5, 6], [3, 4]].map(v => ({ value: tensor([2], v), axes: [i] }));
  assert.equal(contract(terms, []), 63);
  same(contract(terms, [i]), [2], [15, 48]);
});

test('contract：矩阵乘、输出排列、视图、外积', () => {
  const i = {}, j = {}, k = {};
  const A = { value: m23(), axes: [i, j] };
  const B = { value: tensor([3, 2], [1, 2, 3, 4, 5, 6]), axes: [j, k] };
  same(contract([A, B], [i, k]), [2, 2], [22, 28, 49, 64]);
  same(contract([A, B], [k, i]), [2, 2], [22, 49, 28, 64]);
  const At = { value: A.value.permute([2, 1]), axes: [j, i] };
  same(contract([At, B], [i, k]), [2, 2], [22, 28, 49, 64]);
  const u = { value: tensor([2], [1, 2]), axes: [i] };
  const v = { value: tensor([3], [3, 4, 5]), axes: [j] };
  same(contract([u, v], [i, j]), [2, 3], [3, 6, 4, 8, 5, 10]);
});

test('contract：重复指标、标量、单独求和、空情形', () => {
  const i = {}, j = {};
  const M = tensor([2, 2], [1, 2, 3, 4]);
  assert.equal(contract([{ value: M, axes: [i, i] }], []), 5);
  same(contract([{ value: M, axes: [i, i] }], [i]), [2], [1, 4]);
  const cube = tensor([2, 2, 2], [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(contract([{ value: cube, axes: [i, i, i] }], []), 9);
  assert.equal(contract([{ value: m23(), axes: [i, j] }, { value: 2, axes: [] }], []), 42);
  assert.equal(contract([], []), 1);
  assert.equal(contract([{ value: tensor([0], []), axes: [i] }], []), 0);
});

// ---------- 第二轮回归 ----------

const L = (...xs) => new List(xs);
const items = list => {
  assert.ok(list instanceof List);
  return [...list];
};

test('Dict 的 entry 是从 1 开始的 List', () => {
  const opaque = {};
  const entries = new Dict().set(opaque, 42).entries();
  assert.ok(entries instanceof List);
  assert.equal(entries.length, 1);
  assert.equal(new Dict().entries().length, 0);
  const entry = entries.at(1);
  assert.ok(entry instanceof List);
  assert.equal(entry.at(1), opaque);
  assert.equal(entry.at(2), 42);
  assert.throws(() => entry.at(0), /List 下标/);

  const d = new Dict(L(L(opaque, 1), L('b', 2)));
  assert.equal(d.get(opaque), 1);
  assert.equal(new Dict(d).get('b'), 2);
  assert.equal(new Dict(new Map([[opaque, 3]])).get(opaque), 3);
  assert.equal(new Dict(new Map([[opaque, 3]]).entries()).get(opaque), 3);
  assert.throws(() => new Dict(L(L(1))), /\[键, 值\]/);
  assert.throws(() => new Dict(['ab']), /\[键, 值\]/);
});

test('所有有序参数都接受 List', () => {
  const i = {}, j = {};
  const t = tensor(L(2, 3), L(1, 2, 3, 4, 5, 6));
  same(t, [2, 3], [1, 2, 3, 4, 5, 6]);
  same(t.permute(L(2, 1)), [3, 2], [1, 3, 5, 2, 4, 6]);
  same(t.reshape(L(6)), [6], [1, 2, 3, 4, 5, 6]);
  same(t.with(L(1, 2), 30), [2, 3], [1, 2, 30, 4, 5, 6]);
  assert.equal(tensor(L(), L(7)), 7);
  same(contract(L({ value: t, axes: L(i, j) }), L(j, i)), [3, 2], [1, 3, 5, 2, 4, 6]);
  assert.equal(contract(L({ value: t, axes: L(i, j) }), L()), 21);
  assert.throws(() => tensor(2, L(1, 2)), /List 或 JS Array/);
});

test('函数式接口：number 是 shape 为 [] 的单元素', () => {
  assert.deepEqual(items(shapeOf(5)), []);
  assert.deepEqual(items(elementsOf(5)), [5]);
  assert.equal(at(5, L()), 5);
  assert.equal(changed(5, L(), 7), 7);
  assert.equal(permute(5, L()), 5);
  assert.equal(reshape(5, L()), 5);
  assert.equal(windowOf(5, L(), L()), 5);
  assert.throws(() => at(5, L(1)), /0 个轴/);
  assert.throws(() => permute(5, L(1)), /permute 维度/);
  assert.throws(() => shapeOf('5'), /张量或 number/);

  const one = reshape(5, L(1)); // 一维单元素与零维不同
  assert.deepEqual(items(shapeOf(one)), [1]);
  assert.equal(at(one, L(1)), 5);
  assert.throws(() => at(one, L()), /1 个轴/);
  assert.equal(reshape(one, L()), 5);

  const t = m23();
  assert.deepEqual(items(shapeOf(t)), [2, 3]);
  assert.deepEqual(items(elementsOf(permute(t, L(2, 1)))), [1, 3, 5, 2, 4, 6]);
  assert.equal(at(changed(t, L(2, 3), 60), L(2, 3)), 60);
  assert.equal(at(t, L(2, 3)), 6);
});

test('已知风险（反例）：内容相同的容器不是同一个键', () => {
  const a = new BagSet([1, 2]), b = new BagSet([2, 1]);
  assert.ok(a.equals(b)); // 显式内容比较
  const d = new Dict().set(a, '甲');
  assert.equal(d.get(a), '甲');
  assert.equal(d.has(b), false); // 键仍看身份
  assert.equal(d.set(b, '乙').size, 2);
  assert.equal(new BagSet([L(1), L(1)]).size, 2);
  assert.equal(new BagSet([L(1)]).equals(new BagSet([L(1)])), false); // equals 只比一层
});

const m34 = () => tensor(L(3, 4), L(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12));

test('windowOf：非零 offset 下的 reshape 与改值', () => {
  const t = m34();
  const w = windowOf(t, L(2, 2), L(2, 3)); // 不连续
  assert.equal(w.offset, 4);
  same(w, [2, 3], [5, 6, 8, 9, 11, 12]);
  same(reshape(w, L(3, 2)), [3, 2], [5, 6, 8, 9, 11, 12]);

  const c = windowOf(t, L(1, 3), L(3, 2)); // 连续：reshape 共享缓冲区
  const r = reshape(c, L(2, 3));
  assert.equal(r.offset, 6);
  same(r, [2, 3], [7, 8, 9, 10, 11, 12]);
  assert.equal(reshape(windowOf(t, L(2, 3), L(1, 1)), L()), 8);

  same(changed(w, L(2, 1), 60), [2, 3], [5, 60, 8, 9, 11, 12]);
  same(changed(r, L(1, 1), 70), [2, 3], [70, 8, 9, 10, 11, 12]);
  same(w, [2, 3], [5, 6, 8, 9, 11, 12]);
  same(t, [3, 4], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
});

test('windowOf：嵌套、置换、广播、缩并', () => {
  const i = {}, j = {};
  const add = (a, b) => a + b;
  const t = m34();
  const w = windowOf(t, L(2, 2), L(2, 3));
  same(windowOf(w, L(2, 2), L(1, 2)), [1, 2], [9, 12]);
  same(permute(w, L(2, 1)), [3, 2], [5, 8, 11, 6, 9, 12]);
  same(windowOf(permute(t, L(2, 1)), L(2, 2), L(3, 2)), [3, 2], [5, 8, 11, 6, 9, 12]);

  same(broadcast(add, w, tensor(L(2), L(100, 200))), [2, 3], [105, 206, 108, 209, 111, 212]);
  const row = windowOf(t, L(2, 3), L(1, 2)); // 长度 1 的轴参与广播
  same(broadcast(add, row, windowOf(t, L(1, 3), L(3, 2))), [3, 2], [15, 16, 17, 21, 22, 23]);

  same(contract(L({ value: w, axes: L(i, j) }), L(i)), [2], [24, 27]);
  const square = windowOf(t, L(2, 2), L(2, 2));
  assert.equal(contract(L({ value: square, axes: L(i, i) }), L()), 14);

  const v = tensor(L(6), L(1, 2, 3, 4, 5, 6));
  const term = start => ({ value: windowOf(v, L(start), L(2)), axes: L(i) });
  assert.equal(contract(L(term(1), term(5), term(3)), L()), 63);
});

test('windowOf：空窗口与越界', () => {
  const i = {}, j = {};
  const t = m34();
  const e = windowOf(t, L(4, 1), L(0, 2)); // 起点可到 轴长 + 1
  same(e, [0, 2], []);
  same(reshape(e, L(0)), [0], []);
  same(broadcast(x => x + 1, e), [0, 2], []);
  assert.equal(contract(L({ value: e, axes: L(i, j) }), L()), 0);
  same(contract(L({ value: e, axes: L(i, j) }), L(j)), [2], [0, 0]);
  assert.throws(() => changed(e, L(1, 1), 0), /没有合法下标/);
  assert.throws(() => windowOf(t, L(5, 1), L(0, 2)), /第 1 轴窗口越界/);
  assert.throws(() => windowOf(t, L(0, 1), L(0, 2)), /第 1 轴窗口越界/);
  assert.throws(() => windowOf(t, L(1, 3), L(3, 3)), /第 2 轴窗口越界/);
  assert.throws(() => windowOf(t, L(1, 1), L(-1, 1)), /sizes 第 1 轴/);
  assert.throws(() => windowOf(t, L(1), L(1)), /2 个轴/);
});

// ---------- 第三轮回归 ----------

test('Dict 不是 JS iterable，toMap 是隔离的 JS 边界', () => {
  const x = {}, y = {};
  const d = new Dict().set(x, 42);
  assert.throws(() => new Map(d), TypeError);
  assert.throws(() => [...d], TypeError);
  assert.throws(() => new List(d), /可迭代/);

  const m = d.toMap();
  assert.ok(m instanceof Map);
  assert.equal(m.get(x), 42);
  m.set(x, 0).set(y, 1);
  assert.equal(d.get(x), 42);
  assert.equal(d.size, 1);

  assert.equal(new Dict(d).get(x), 42);
  assert.equal(new Dict(d.entries()).get(x), 42);
  assert.equal(new Dict(d.toMap()).get(x), 42);

  // 已知风险：绕过 toMap，把 entries() 直接交给 Map，仍会静默得到 undefined 键。
  assert.ok(new Map(d.entries()).has(undefined));
});

// ---------- 第四轮回归 ----------

const script = () => ({
  type: 'repeat',
  inputs: { DO: { block: { type: 'move', fields: { STEP: 1 } } } },
  steps: [1, [2, { n: 3 }]],
});

test('lendBlocks：浅冻结会污染原件，深借出不会', () => {
  const victim = script();
  const shallow = Object.freeze({ ...victim });
  shallow.inputs.DO.block.fields.STEP = 99;
  shallow.steps[1][1].n = 99;
  assert.equal(victim.inputs.DO.block.fields.STEP, 99);
  assert.equal(victim.steps[1][1].n, 99);

  const original = script();
  const lent = lendBlocks(original);
  assert.deepEqual(lent, script());
  const attacks = [
    () => { lent.type = 'x'; },
    () => { lent.extra = 1; },
    () => { delete lent.inputs; },
    () => { lent.inputs.DO.block.fields.STEP = 99; },
    () => { lent.steps[0] = 99; },
    () => { lent.steps.push(4); },
    () => { lent.steps[1].length = 0; },
    () => { lent.steps[1].reverse(); },
    () => { lent.steps[1][1].n = 99; },
  ];
  for (const attack of attacks) assert.throws(attack, TypeError);
  assert.equal(Reflect.set(lent.steps[1], 0, 99), false); // 不抛错的写法同样无效
  assert.deepEqual(lent, script());
  assert.deepEqual(original, script());

  original.steps[1][1].n = 7; // 原稿仍可编辑，且不影响已借出的版本
  original.steps.push('新');
  original.inputs.DO.block.fields.STEP = 5;
  assert.deepEqual(lent, script());
});

test('lendBlocks：保留图内的共享引用', () => {
  const shared = { type: 'jump', args: [1] };
  const twin = { type: 'jump', args: [1] };
  const lent = lendBlocks([{ a: shared, b: twin }, { c: [shared, shared.args] }]); // 数棵树一次借出
  const first = lent[0].a;
  assert.equal(lent[0].a, first);
  assert.equal(lent[1].c[0], first);
  assert.equal(lent[1].c[1], first.args);
  assert.notEqual(lent[0].b, first); // 内容相同的两个节点不会被合并
  assert.notEqual(first, shared); // 副本脱离原件
});

test('lendBlocks：拒绝环、访问器和非数据对象', () => {
  const ring = { next: [{}] };
  ring.next[0].back = ring;
  assert.throws(() => lendBlocks(ring), /根 → "next" → 第 1 项 → "back" .*环/);
  ring.next[0].back = null; // 失败后原件没有被冻结
  assert.deepEqual(lendBlocks(ring), { next: [{ back: null }] });

  let calls = 0;
  const trap = { get x() { calls += 1; return 1; } };
  assert.throws(() => lendBlocks([trap]), /访问器/);
  assert.equal(calls, 0);

  class Block {}
  for (const x of [new Block(), new Date(0), new Map(), L(1), tensor(L(1), L(1))]) {
    assert.throws(() => lendBlocks({ x }), /类实例/);
  }
  for (const x of [() => 1, undefined, NaN, Infinity, 1n, Symbol('s')]) {
    assert.throws(() => lendBlocks({ x }), /不是 JSON 数据/);
  }
  assert.throws(() => lendBlocks({ [Symbol('s')]: 1 }), /符号键/);
  assert.throws(() => lendBlocks(Object.defineProperty({}, 'x', { value: 1 })), /隐藏属性/);
  assert.throws(() => lendBlocks([1, , 3]), /空位/);
  assert.throws(() => lendBlocks(Object.assign([1], { x: 1 })), /附加属性/);

  const odd = lendBlocks(JSON.parse('{"__proto__":{"x":1}}'));
  assert.ok(Object.hasOwn(odd, '__proto__'));
  assert.equal(Object.getPrototypeOf(odd), Object.prototype);
});

test('contract：非法输入与护栏', () => {
  const i = {}, j = {};
  const v = n => tensor([n], Array(n).fill(1));
  assert.throws(() => contract([{ value: v(2), axes: ['i'] }], []), /对象引用/);
  assert.throws(() => contract([{ value: v(2), axes: [i, j] }], []), /2 个指标/);
  assert.throws(() => contract([{ value: v(2), axes: [i] }, { value: v(1), axes: [i] }], []), /同一指标/);
  assert.throws(() => contract([{ value: v(2), axes: [i] }], [j]), /没有出现/);
  assert.throws(() => contract([{ value: v(2), axes: [i] }], [i, i]), /重复指标/);
  assert.throws(() => contract([{ value: [1, 2], axes: [i] }], []), /张量或 number/);
  const many = Array.from({ length: 10 }, () => ({ value: v(10), axes: [{}] }));
  assert.throws(() => contract(many, []), /护栏/);
});
