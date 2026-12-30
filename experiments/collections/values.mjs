// Claude Opus 5.6 High · Claude Code · 2026-12-30（美东）
// 不可变容器与小型稠密张量。对外下标、维度均从 1 开始；strides/offset 是从 0 计的存储位置。

const MAX_OPS = 2e7; // broadcast / contract 的运算量护栏

// ---------- 校验 ----------

function show(x) {
  if (typeof x === 'string') return JSON.stringify(x);
  if (typeof x === 'function') return '[函数]';
  if (typeof x === 'object' && x !== null) return Array.isArray(x) ? '[数组]' : '[对象]';
  return String(x);
}

function slot(i, n, what) {
  if (!Number.isInteger(i) || i < 1 || i > n) {
    const range = n ? `应为 1..${n} 的整数` : '长度为 0，没有合法下标';
    throw new RangeError(`${what} ${show(i)} 不合法：${range}`);
  }
  return i - 1;
}

function iterable(x, what) {
  if (typeof x?.[Symbol.iterator] !== 'function') throw new TypeError(`${what} 需要可迭代对象，收到 ${show(x)}`);
  return x;
}

// 所有有序参数的统一入口：List 或 JS Array，返回独立的 JS Array。
function array(x, what) {
  if (!(x instanceof List) && !Array.isArray(x)) throw new TypeError(`${what} 应为 List 或 JS Array，收到 ${show(x)}`);
  return Array.from(x);
}

function number(x, what) {
  if (typeof x !== 'number') throw new TypeError(`${what} 应为 number，收到 ${show(x)}`);
  return x;
}

function guard(n, what) {
  if (!(n <= MAX_OPS)) throw new RangeError(`${what} 的规模 ${n} 超过护栏 ${MAX_OPS}，请先拆小计算`);
}

// ---------- 容器 ----------

export class List {
  #items;

  constructor(source = []) {
    this.#items = [...iterable(source, 'List')];
    Object.freeze(this);
  }

  get length() { return this.#items.length; }
  at(i) { return this.#items[slot(i, this.length, 'List 下标')]; }
  append(x) { return new List([...this.#items, x]); }
  replace(i, x) { return new List(this.#items.with(slot(i, this.length, 'List 下标'), x)); }
  remove(i) { return new List(this.#items.toSpliced(slot(i, this.length, 'List 下标'), 1)); }
  [Symbol.iterator]() { return this.#items.values(); }
}

// 去重集合：元素按数值或对象身份比较，迭代保持首次插入顺序。
export class BagSet {
  #items;

  constructor(source = []) {
    this.#items = new Set(iterable(source, 'BagSet'));
    Object.freeze(this);
  }

  static #check(x) {
    if (!(x instanceof BagSet)) throw new TypeError(`BagSet 运算的另一方应为 BagSet，收到 ${show(x)}`);
    return x;
  }

  get size() { return this.#items.size; }
  has(x) { return this.#items.has(x); }
  union(other) { return new BagSet([...this, ...BagSet.#check(other)]); }

  intersect(other) {
    BagSet.#check(other);
    return new BagSet([...this].filter(x => other.has(x)));
  }

  difference(other) {
    BagSet.#check(other);
    return new BagSet([...this].filter(x => !other.has(x)));
  }

  equals(other) {
    BagSet.#check(other);
    return this.size === other.size && [...this].every(x => other.has(x));
  }

  [Symbol.iterator]() { return this.#items.values(); }
}

// 键按数值或对象身份比较；构造时重复的键以后者为准。
// 自身不是 JS iterable：语言内遍历用 entries()，交给 JS 用 toMap()。
export class Dict {
  #map = new Map();

  constructor(entries = []) {
    for (const entry of entries instanceof Dict ? entries.#map : iterable(entries, 'Dict')) {
      const pair = array(entry, 'Dict 的每一项 [键, 值]');
      if (pair.length !== 2) throw new TypeError(`Dict 的每一项应为 [键, 值]，收到 ${pair.length} 个元素`);
      this.#map.set(pair[0], pair[1]);
    }
    Object.freeze(this);
  }

  #need(k) {
    if (!this.#map.has(k)) throw new RangeError(`Dict 中没有键 ${show(k)}`);
  }

  get size() { return this.#map.size; }
  has(k) { return this.#map.has(k); }
  get(k) { this.#need(k); return this.#map.get(k); }
  set(k, v) { return new Dict([...this.#map, [k, v]]); }
  remove(k) { this.#need(k); return new Dict([...this.#map].filter(([key]) => key !== k && !Object.is(key, k))); }
  entries() { return new List([...this.#map].map(pair => new List(pair))); }
  toMap() { return new Map(this.#map); }
}

// ---------- 借出积木 ----------

// 把 JSON 形状的积木图复制成深冻结的只读版本；图内共享的节点在副本里仍是同一份。
// 只经属性描述符取值，不会触发 getter。面向可信的内部数据，不是沙箱。
export function lendBlocks(tree) {
  const lent = new Map(); // 原节点 → 冻结副本
  const open = new Set(); // 当前路径上还没复制完的节点
  const reject = (path, why) => { throw new TypeError(`不能借出积木：${path} ${why}`); };

  const copy = (x, path) => {
    if (x === null || typeof x === 'string' || typeof x === 'boolean' || Number.isFinite(x)) return x;
    if (typeof x !== 'object') reject(path, `的值 ${show(x)} 不是 JSON 数据`);
    if (open.has(x)) reject(path, '指回了自己的上级，形成环');
    if (lent.has(x)) return lent.get(x);

    const isArray = Array.isArray(x);
    const proto = Object.getPrototypeOf(x);
    const plain = isArray ? proto === Array.prototype : proto === Object.prototype || proto === null;
    if (!plain) reject(path, '是类实例，不是普通对象或数组（张量等请作为参数另传）');
    const keys = Reflect.ownKeys(x).filter(k => !isArray || k !== 'length');
    if (isArray && (keys.length !== x.length || keys.some((k, n) => k !== String(n)))) {
      reject(path, '是带空位或附加属性的数组');
    }

    open.add(x);
    const entries = keys.map((k, n) => {
      const here = `${path} → ${isArray ? `第 ${n + 1} 项` : show(k)}`;
      const property = Object.getOwnPropertyDescriptor(x, k);
      if (!('value' in property)) reject(here, '是访问器（getter/setter）');
      if (typeof k === 'symbol' || !property.enumerable) reject(here, '是符号键或隐藏属性');
      return [k, copy(property.value, here)];
    });
    open.delete(x);

    // fromEntries 会把 "__proto__" 当作普通键，不会改动原型。
    const result = Object.freeze(isArray ? entries.map(e => e[1]) : Object.fromEntries(entries));
    lent.set(x, result);
    return result;
  };

  return copy(tree, '根');
}

// ---------- 张量 ----------

const sizeOf = shape => shape.reduce((a, b) => a * b, 1);

function columnStrides(shape) {
  let step = 1;
  return shape.map(n => { const s = step; step *= n; return s; });
}

function checkShape(shape, what = 'shape') {
  const dims = array(shape, what);
  dims.forEach((n, d) => {
    if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${what} 第 ${d + 1} 轴长度 ${show(n)} 不合法：应为非负整数`);
  });
  return dims;
}

// 按第一轴最快的顺序遍历 shape，同时推进多组存储位置。
function walk(shape, strides, offsets, visit) {
  const total = sizeOf(shape);
  const index = shape.map(() => 0);
  const pos = [...offsets];
  for (let n = 0; n < total; n++) {
    visit(pos, n);
    for (let d = 0; d < shape.length; d++) {
      const wrap = ++index[d] === shape[d];
      const step = wrap ? 1 - shape[d] : 1;
      for (let k = 0; k < pos.length; k++) pos[k] += step * strides[k][d];
      if (!wrap) break;
      index[d] = 0;
    }
  }
}

let rawData; // 仅供模块内部读取 Tensor 的私有缓冲区

// 缓冲区一旦交给 Tensor 就不再改写，因此视图可以放心共享。零维 Tensor 只在模块内部出现。
class Tensor {
  #data;
  static { rawData = t => t.#data; }

  constructor(data, shape, strides, offset) {
    this.#data = data;
    this.shape = Object.freeze([...shape]);
    this.strides = Object.freeze([...strides]);
    this.offset = offset;
    Object.freeze(this);
  }

  #locate(indices) {
    const rank = this.shape.length;
    if (indices.length !== rank) throw new RangeError(`张量有 ${rank} 个轴，却收到 ${indices.length} 个下标`);
    return indices.reduce(
      (p, i, d) => p + slot(i, this.shape[d], `第 ${d + 1} 轴下标`) * this.strides[d],
      this.offset,
    );
  }

  // 只复制本视图可见的元素，按第一轴最快紧凑排列。
  #pack() {
    const out = new Float64Array(sizeOf(this.shape));
    walk(this.shape, [this.strides], [this.offset], (pos, n) => { out[n] = this.#data[pos[0]]; });
    return out;
  }

  get(...indices) { return this.#data[this.#locate(indices)]; }

  with(indices, value) {
    const copy = new Tensor(this.#pack(), this.shape, columnStrides(this.shape), 0);
    copy.#data[copy.#locate(array(indices, '下标'))] = number(value, '新值');
    return copy;
  }

  flat() { return Array.from(this.#pack()); }

  reshape(newShape) {
    const shape = checkShape(newShape);
    const size = sizeOf(this.shape);
    if (sizeOf(shape) !== size) throw new RangeError(`不能把 ${size} 个元素 reshape 为 [${shape}]`);
    const packed = columnStrides(this.shape).every((s, d) => s === this.strides[d]);
    return packed ? build(this.#data, shape, this.offset) : build(this.#pack(), shape);
  }

  permute(order) {
    const rank = this.shape.length;
    const dims = array(order, 'permute 的 order').map(d => slot(d, rank, 'permute 维度'));
    if (dims.length !== rank || new Set(dims).size !== rank) {
      throw new RangeError(`permute 的 order 应为 1..${rank} 的一个排列`);
    }
    return new Tensor(this.#data, dims.map(d => this.shape[d]), dims.map(d => this.strides[d]), this.offset);
  }
}

// number 与零维 Tensor 的唯一一对转换：进入时 lift，返回时 lower。
function lift(x, what = '第一个参数') {
  if (typeof x === 'number') return new Tensor(Float64Array.of(x), [], [], 0);
  if (x instanceof Tensor) return x;
  throw new TypeError(`${what} 应为张量或 number，收到 ${show(x)}`);
}

const lower = t => (t.shape.length ? t : rawData(t)[t.offset]);

// 从 offset 起紧凑排列的缓冲区 → 张量或 number。
const build = (data, shape, offset = 0) => lower(new Tensor(data, shape, columnStrides(shape), offset));

// 函数式接口：number 就是 shape 为 [] 的单元素张量。
export const shapeOf = t => new List(lift(t).shape);
export const elementsOf = t => new List(lift(t).flat());
export const reshape = (t, shape) => lift(t).reshape(shape);
export const permute = (t, order) => lower(lift(t).permute(order));
export const at = (t, indices) => lift(t).get(...array(indices, '下标'));
export const changed = (t, indices, value) => lower(lift(t).with(indices, value));

// 只读窗口视图，保留轴数。每轴统一要求：起点 ≥ 1，长度 ≥ 0，起点 + 长度 - 1 ≤ 轴长。
// 所以空窗口合法，起点可取 1..轴长+1。
export function windowOf(t, starts, sizes) {
  const v = lift(t);
  const from = array(starts, 'starts');
  const shape = checkShape(sizes, 'sizes');
  const rank = v.shape.length;
  if (from.length !== rank || shape.length !== rank) {
    throw new RangeError(`张量有 ${rank} 个轴，却收到 ${from.length} 个起点、${shape.length} 个长度`);
  }
  let offset = v.offset;
  from.forEach((s, d) => {
    if (!Number.isSafeInteger(s) || s < 1 || s + shape[d] - 1 > v.shape[d]) {
      throw new RangeError(`第 ${d + 1} 轴窗口越界：起点 ${show(s)}、长度 ${shape[d]}，轴长 ${v.shape[d]}`);
    }
    offset += (s - 1) * v.strides[d];
  });
  return lower(new Tensor(rawData(v), shape, v.strides, offset));
}

export function tensor(shape, flat) {
  const dims = checkShape(shape);
  const values = ArrayBuffer.isView(flat) ? Array.from(flat) : array(flat, 'flat');
  if (values.length !== sizeOf(dims)) {
    throw new RangeError(`shape [${dims}] 需要 ${sizeOf(dims)} 个元素，收到 ${values.length} 个`);
  }
  values.forEach((x, n) => number(x, `flat 第 ${n + 1} 个元素`));
  return build(Float64Array.from(values), dims);
}

export function broadcast(fn, ...args) {
  if (typeof fn !== 'function') throw new TypeError(`broadcast 的 fn 应为函数，收到 ${show(fn)}`);
  const views = args.map((a, k) => lift(a, `broadcast 第 ${k + 1} 个操作数`));
  const data = views.map(v => rawData(v));
  const rank = Math.max(0, ...views.map(v => v.shape.length));
  const shape = Array.from({ length: rank }, (_, d) => {
    const dims = views.map(v => v.shape[d] ?? 1);
    const n = dims.find(m => m !== 1) ?? 1;
    if (dims.some(m => m !== 1 && m !== n)) throw new RangeError(`第 ${d + 1} 轴无法广播：长度分别为 ${dims.join('、')}`);
    return n;
  });
  guard(sizeOf(shape), 'broadcast');

  const out = new Float64Array(sizeOf(shape));
  const strides = views.map(v => shape.map((_, d) => (v.shape[d] > 1 ? v.strides[d] : 0)));
  walk(shape, strides, views.map(v => v.offset), (pos, n) => {
    out[n] = number(fn(...data.map((d, k) => d[pos[k]])), 'broadcast 中 fn 的返回值');
  });
  return build(out, shape);
}

// ---------- 缩并 ----------

function axisArray(x, what) {
  const axes = array(x, what);
  for (const a of axes) {
    if (typeof a !== 'object' || a === null) throw new TypeError(`${what} 中的指标应为对象引用，收到 ${show(a)}`);
  }
  return axes;
}

// 对全部指标的笛卡尔积直接求和，不挑选缩并顺序。
export function contract(terms, output) {
  const sizes = new Map(); // 指标对象 → 长度
  const views = array(terms, 'terms').map((term, k) => {
    const what = `第 ${k + 1} 项`;
    const v = lift(term?.value, `${what}的 value`);
    const axes = axisArray(term.axes, `${what}的 axes`);
    if (axes.length !== v.shape.length) {
      throw new RangeError(`${what}的张量有 ${v.shape.length} 个轴，却给了 ${axes.length} 个指标`);
    }
    const steps = new Map(); // 同一张量内重复的指标：步长相加即取对角线
    axes.forEach((a, d) => {
      const n = v.shape[d];
      if (sizes.has(a) && sizes.get(a) !== n) {
        throw new RangeError(`${what}第 ${d + 1} 轴长度为 ${n}，但同一指标此前长度为 ${sizes.get(a)}`);
      }
      sizes.set(a, n);
      steps.set(a, (steps.get(a) ?? 0) + v.strides[d]);
    });
    return { data: rawData(v), offset: v.offset, steps };
  });

  const kept = axisArray(output, 'output');
  const keptSet = new Set(kept);
  if (keptSet.size !== kept.length) throw new RangeError('output 中不能有重复指标');
  kept.forEach((a, d) => {
    if (!sizes.has(a)) throw new RangeError(`output 第 ${d + 1} 个指标没有出现在任何一项中`);
  });

  const all = [...kept, ...[...sizes.keys()].filter(a => !keptSet.has(a))];
  const grid = all.map(a => sizes.get(a));
  const shape = kept.map(a => sizes.get(a));
  guard(sizeOf(grid) * Math.max(1, views.length), 'contract');
  guard(sizeOf(shape), 'contract 输出');

  const out = new Float64Array(sizeOf(shape));
  const outStrides = columnStrides(shape);
  const strides = views.map(v => all.map(a => v.steps.get(a) ?? 0));
  strides.push(all.map((_, d) => outStrides[d] ?? 0)); // 被求和的指标不移动输出位置
  const last = views.length;
  walk(grid, strides, [...views.map(v => v.offset), 0], pos => {
    let product = 1;
    for (let k = 0; k < last; k++) product *= views[k].data[pos[k]];
    out[pos[last]] += product;
  });
  return build(out, shape);
}
