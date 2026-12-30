// Products that add up along axes. All of them are one thing, a tensor network: every axis has a name, axes with the same name are one leg, and a leg that is
// not among those of the answer is summed over. The products of vectors and matrices only say which axes these are.
// created 2026-12-30 by Claude Code
import { type AxisAt, type Shape, ShapeError, commonShape, isPacked, permuted, sizeOf, walk } from "./layout.ts";
import { type Real, type Value, copied, linear, packedReal, permute, real, reshape, shapeOf, slice, stack, stored } from "./tensor.ts";
import { conj, mul, product, sub, sum } from "./elementwise.ts";

/** The name of a leg: a text, a number, an object. Two are the same leg when they are the same as keys of a Map. */
export type Leg = unknown;
export interface Term { readonly value: Value; /** One for each axis of the value. */ readonly legs: readonly Leg[] }

/** The network as a whole: legs of the same name joined, and those of the answer in the order asked for. A leg twice on one tensor: only where both indices are
    equal. A leg on three tensors, or on two and in the answer as well: the same index in all of them. No terms: 1.
    Which two go together first changes how long it takes, and the last digits, and nothing else: here always the two that leave the least behind. */
export function contract(terms: readonly Term[], answer: readonly Leg[]): Value {
  const lengths = lengthsOf(terms);
  if (new Set(answer).size !== answer.length) throw new ShapeError("A leg is in the answer twice");
  for (const leg of answer) if (!lengths.has(leg)) throw new ShapeError(`The answer has a leg that is on no tensor: ${String(leg)}`);
  const size = (legs: readonly Leg[]): number => legs.reduce<number>((n, leg) => n * lengths.get(leg)!, 1);

  const left = terms.map(diagonal);
  /** Those of these legs that are asked for by the answer or by a term other than those two. */
  const needed = (legs: readonly Leg[], ...but: readonly Term[]): Leg[] => legs.filter((leg) => answer.includes(leg) || left.some((t) => !but.includes(t) && t.legs.includes(leg)));
  left.forEach((t, i) => { left[i] = summed(t, needed(t.legs, t)); });
  while (left.length > 1) {
    let best = { cost: Infinity, a: left[0]!, b: left[1]!, legs: [] as Leg[] };
    left.forEach((a, i) => left.slice(i + 1).forEach((b) => {
      const legs = needed([...new Set([...a.legs, ...b.legs])], a, b), cost = size(legs) - size(a.legs) - size(b.legs);
      if (cost < best.cost) best = { cost, a, b, legs };
    }));
    left.splice(left.indexOf(best.a), 1); left.splice(left.indexOf(best.b), 1);
    left.push(pair(best.a, best.b, best.legs));
  }
  const last = left[0];
  return last ? permute(last.value, answer.map((leg) => last.legs.indexOf(leg))) : 1;
}

function lengthsOf(terms: readonly Term[]): Map<Leg, number> {
  const seen = new Map<Leg, AxisAt>();
  terms.forEach(({ value, legs }, operand) => {
    const shape = shapeOf(value);
    if (shape.length !== legs.length) throw new ShapeError(`Tensor ${operand}, [${shape}], has ${shape.length} axes and ${legs.length} legs`);
    legs.forEach((leg, axis) => {
      const here = { operand, axis, length: shape[axis]! }, before = seen.get(leg);
      if (before && before.length !== here.length) throw new ShapeError(`Axis ${before.axis} of tensor ${before.operand} and axis ${axis} of tensor ${operand} are one leg, and are ${before.length} and ${here.length} long`, [before, here]);
      if (!before) seen.set(leg, here);
    });
  });
  return new Map([...seen].map(([leg, { length }]) => [leg, length]));
}
/** Every leg once: along two axes at a time is one step along both. */
function diagonal(t: Term): Term {
  const legs = [...new Set(t.legs)];
  if (legs.length === t.legs.length) return { value: t.value, legs };
  const value = linear((x) => {
    const s = stored(x);
    return real(s.data, { offset: s.offset, shape: legs.map((leg) => s.shape[t.legs.indexOf(leg)]!), strides: legs.map((leg) => s.strides.reduce((all, stride, d) => (t.legs[d] === leg ? all + stride : all), 0)) });
  })(t.value);
  return { value, legs };
}
function summed(t: Term, legs: readonly Leg[]): Term {
  const gone = t.legs.flatMap((leg, axis) => (legs.includes(leg) ? [] : [axis]));
  return gone.length ? { value: sum(t.value, gone), legs } : t;
}

/** Two of them, each with a leg once. The legs that only one has are all in the answer: `summed` was there before. */
function pair(a: Term, b: Term, answer: readonly Leg[]): Term {
  const shared = a.legs.filter((leg) => b.legs.includes(leg));
  const kept = shared.filter((leg) => answer.includes(leg)), joined = shared.filter((leg) => !answer.includes(leg));
  const ofA = a.legs.filter((leg) => !shared.includes(leg)), ofB = b.legs.filter((leg) => !shared.includes(leg));
  const order = (legs: readonly Leg[], t: Term): number[] => legs.map((leg) => t.legs.indexOf(leg));
  const value = multiplied(permute(a.value, order([...kept, ...ofA, ...joined], a)), permute(b.value, order([...kept, ...joined, ...ofB], b)), kept.length, joined.length);
  return { value, legs: [...kept, ...ofA, ...ofB] };
}
/** The one loop under all of these. a: [kept, own, joined], b: [kept, joined, own], what comes out: [kept, own of a, own of b]. The innermost run is along b's own
    axes, or along the joined ones when it has none, and there b lies without gaps. */
const multiplied = product((a: Real, b: Real, kept: number, joined: number): Real => {
  const p = stored(a), other = stored(b), q = isPacked(other) ? other : stored(packedReal(copied(b), other.shape));
  const keep = p.shape.slice(0, kept), ownA = p.shape.slice(kept, p.shape.length - joined), join = q.shape.slice(kept, kept + joined), ownB = q.shape.slice(kept + joined);
  const none = (axes: Shape): number[] => axes.map(() => 0), out = new Float64Array(sizeOf([...keep, ...ownA, ...ownB]));
  const own = stored(packedReal(out, [...keep, ...ownA, ...ownB])).strides, [x, y] = [p.data, q.data];
  walk([...keep, ...ownA, ...join, ...ownB], [
    { offset: p.offset, strides: [...p.strides, ...none(ownB)] },
    { offset: q.offset, strides: [...q.strides.slice(0, kept), ...none(ownA), ...q.strides.slice(kept)] },
    { offset: 0, strides: [...own.slice(0, kept + ownA.length), ...none(join), ...own.slice(kept + ownA.length)] },
  ], ([i0, j0, o0], [di, dj, d], count) => {
    let i = i0!, j = j0!, o = o0!;
    if (d === 0) { let all = out[o]!; for (let n = count; n > 0; n--, i += di!, j += dj!) all += x[i]! * y[j]!; out[o] = all; }
    else for (let n = count; n > 0; n--, i += di!, j += dj!, o += d!) out[o]! += x[i]! * y[j]!;
  });
  return packedReal(out, [...keep, ...ownA, ...ownB]);
});

// ---- vectors and matrices --------------------------------------------------------------------------------

/** The last axes of x are these legs; those in front are lined up with `front`, and one of length 1 is the same for all, so it takes no part. */
function legged(x: Value, front: Shape, last: readonly Leg[]): Term {
  const shape = shapeOf(x), own = shape.length - last.length, alone = (d: number): boolean => shape[d] === 1 && front[front.length - own + d] !== 1;
  const legs = Array.from({ length: own }, (_, d) => d).filter((d) => !alone(d)).map((d): Leg => front.length - own + d);
  return { value: slice(x, Array.from({ length: own }, (_, d) => (alone(d) ? 0 : null))), legs: [...legs, ...last] };
}
const legsOf = (front: Shape): Leg[] => front.map((_, d) => d);
function sameLength(a: Value, axisA: number, b: Value, axisB: number): void {
  const [p, q] = [shapeOf(a), shapeOf(b)], [m, n] = [p[axisA]!, q[axisB]!];
  if (m !== n) throw new ShapeError(`[${p}] and [${q}] do not go together: ${m} against ${n}`, [{ operand: 0, axis: axisA, length: m }, { operand: 1, axis: axisB, length: n }]);
}
function atLeast(axes: number, what: string, ...xs: readonly Value[]): void {
  for (const x of xs) if (shapeOf(x).length < axes) throw new ShapeError(`${what} takes ${axes} axes or more, and [${shapeOf(x)}] has ${shapeOf(x).length}`);
}

/** Rows of a times columns of b, over the last two axes; the axes in front of these stretch as everywhere. A single axis is a vector: a row on the left, a
    column on the right, and gone from the answer. As @ in NumPy. */
export function matmul(a: Value, b: Value): Value {
  atLeast(1, "A product of matrices", a, b);
  const [p, q] = [shapeOf(a), shapeOf(b)], row = p.length === 1, column = q.length === 1;
  sameLength(a, p.length - 1, b, column ? 0 : q.length - 2);
  const front = commonShape([p.slice(0, -2), q.slice(0, -2)]);
  return contract([legged(a, front, row ? ["sum"] : ["row", "sum"]), legged(b, front, column ? ["sum"] : ["sum", "column"])], [...legsOf(front), ...(row ? [] : ["row"]), ...(column ? [] : ["column"])]);
}
/** a₀b₀ + a₁b₁ + … along the last axis, with nothing conjugated. The name is that of BLAS. */
export function dotu(a: Value, b: Value): Value {
  atLeast(1, "A dot product", a, b);
  const [p, q] = [shapeOf(a), shapeOf(b)], front = commonShape([p.slice(0, -1), q.slice(0, -1)]);
  sameLength(a, p.length - 1, b, q.length - 1);
  return contract([legged(a, front, ["sum"]), legged(b, front, ["sum"])], legsOf(front));
}
/** ⟨a|b⟩ along the last axis: the left one is conjugated, as in Julia, so that a with itself is its length squared. Of real ones the same as `dotu`. */
export const dot = (a: Value, b: Value): Value => dotu(conj(a), b);
const component = (x: Value, i: number): Value => slice(x, [...Array<null>(shapeOf(x).length - 1).fill(null), i]);
function components(count: number, ...xs: readonly Value[]): void {
  xs.forEach((x, operand) => { const shape = shapeOf(x), axis = shape.length - 1, length = shape[axis]!; if (length !== count) throw new ShapeError(`This cross product is of vectors with ${count} components, and [${shape}] has ${length}`, [{ operand, axis, length }]); });
}
/** At right angles to both, by the right-hand rule: x × y = z. Along the last axis, which is 3 long; those in front stretch, so a whole field of vectors goes
    with one. */
export function cross(a: Value, b: Value): Value {
  atLeast(1, "A cross product", a, b);
  components(3, a, b);
  const parts = [0, 1, 2].map((i) => sub(mul(component(a, (i + 1) % 3), component(b, (i + 2) % 3)), mul(component(a, (i + 2) % 3), component(b, (i + 1) % 3))));
  return stack(parts, shapeOf(parts[0]!).length);
}
/** In the plane: a₀b₁ - a₁b₀, one number for each pair of vectors, the z of the cross product in space. With x to the right and y up it is above 0 when b lies to
    the left of a, below 0 to the right, 0 when they are on one line; its size is the area between them. */
export function cross2(a: Value, b: Value): Value {
  atLeast(1, "A cross product", a, b);
  components(2, a, b);
  return sub(mul(component(a, 0), component(b, 1)), mul(component(a, 1), component(b, 0)));
}
/** Every element of a with every element of b: the axes of a, then those of b. */
export function outer(a: Value, b: Value): Value {
  const p = shapeOf(a).map((_, d) => `a${d}`), q = shapeOf(b).map((_, d) => `b${d}`);
  return contract([{ value: a, legs: p }, { value: b, legs: q }], [...p, ...q]);
}
/** The same of two matrices, as one matrix: b written out in the place of each element of a, times that element. */
export function kron(a: Value, b: Value): Value {
  const [p, q] = [shapeOf(a), shapeOf(b)];
  if (p.length !== 2 || q.length !== 2) throw new ShapeError(`A Kronecker product is of two matrices, not [${p}] and [${q}]`);
  return reshape(permute(outer(a, b), [0, 2, 1, 3]), [p[0]! * q[0]!, p[1]! * q[1]!]);
}
/** The sum down the diagonal of the last two axes. */
export function trace(x: Value): Value {
  atLeast(2, "A trace", x);
  const shape = shapeOf(x), rank = shape.length, front = shape.slice(0, -2);
  if (shape[rank - 1] !== shape[rank - 2]) throw new ShapeError(`[${shape}] is not square`, [rank - 2, rank - 1].map((axis) => ({ operand: 0, axis, length: shape[axis]! })));
  return contract([{ value: x, legs: [...legsOf(front), "sum", "sum"] }], legsOf(front));
}
