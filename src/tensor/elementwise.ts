// Element by element, and adding up along axes. Two values of unequal shape stretch to one (`commonShape`): a number goes along with anything.
// Where the numbers have no answer it is NaN in that place, or Infinity, as with plain numbers; only shapes that do not fit are an error.
// created 2026-12-30 by Claude Code
import * as M from "../exact-math/exact.ts";
import * as C from "./complex.ts";
import { type Shape, ShapeError, checkAxis, commonShape, rowMajor, sizeOf, stretched, walk } from "./layout.ts";
import { Complex, type OfOne, type OfTwo, type Real, type Value, bilinear, im, isComplex, isEqual, linear, packedReal, re, reshape, shapeOf, stored } from "./tensor.ts";

// ---- any function of numbers ---------------------------------------------------------------------------

/** f of the elements that stand in the same place. */
export function map(f: (...x: number[]) => number, ...xs: readonly Real[]): Real {
  if (xs.every((x) => typeof x === "number")) return f(...(xs as readonly number[]));
  const shape = commonShape(xs.map(shapeOf)), out = new Float64Array(sizeOf(shape)), from = xs.map((x) => { const s = stored(x); return { data: s.data, ...stretched(s, shape) }; });
  const [a, b] = from.map((s) => s.data) as [Float64Array, Float64Array];
  let n = 0;
  walk(shape, from, (at, steps, count) => {
    let i = at[0]!, j = at[1]!;
    const di = steps[0]!, dj = steps[1]!;
    if (from.length === 1) for (let k = 0; k < count; k++, i += di) out[n++] = f(a[i]!);
    else if (from.length === 2) for (let k = 0; k < count; k++, i += di, j += dj) out[n++] = f(a[i]!, b[j]!);
    else for (let k = 0; k < count; k++) out[n++] = f(...from.map((s, o) => s.data[at[o]! + k * steps[o]!]!));
  });
  return packedReal(out, shape);
}
/** The same for a function with a complex answer, given the parts of what it is of. */
function mapParts(f: (...x: number[]) => C.Parts, ...xs: readonly Real[]): Complex {
  const other = new Float64Array(sizeOf(commonShape(xs.map(shapeOf))));
  let n = 0;
  const first = map((...x) => { const [p, q] = f(...x); other[n++] = q; return p; }, ...xs);
  return new Complex(first, packedReal(other, shapeOf(first)));
}
const either = (a: Value, b: Value): boolean => isComplex(a) || isComplex(b);
const unary = (onReal: (x: number) => number, onComplex: (x: number, y: number) => C.Parts): OfOne =>
  ((x: Value): Value => (isComplex(x) ? mapParts(onComplex, x.re, x.im) : map(onReal, x))) as OfOne;

// ---- reckoning -----------------------------------------------------------------------------------------

const plus = (a: Real, b: Real): Real => map((x, y) => x + y, a, b), minus = (a: Real, b: Real): Real => map((x, y) => x - y, a, b);
const both = (f: typeof plus): OfTwo => ((a: Value, b: Value): Value => (either(a, b) ? new Complex(f(re(a), re(b)), f(im(a), im(b))) : f(re(a), re(b)))) as OfTwo;
export const add = both(plus), sub = both(minus);
/** For every kind of product: written for real values, with this it is for complex ones as well. */
export const product = <A extends unknown[]>(f: (a: Real, b: Real, ...rest: A) => Real): OfTwo<A> => bilinear(f, minus, plus);
/** Element by element. The product of matrices is `matmul`. */
export const mul = product((a, b) => map((x, y) => x * y, a, b));
export const div = ((a: Value, b: Value): Value => (isComplex(b) ? mapParts(C.over, re(a), im(a), b.re, b.im) : linear((x) => map((p, q) => p / q, x, b))(a))) as OfTwo;
/** Real to the power of real stays real, and is NaN where only a complex number would do. */
export const pow = ((a: Value, b: Value): Value => (either(a, b) ? mapParts(C.pow, re(a), im(a), re(b), im(b)) : map(M.pow, re(a), re(b)))) as OfTwo;
export const neg = linear((x) => map((v) => -v, x));

export const conj = ((x: Value): Value => (isComplex(x) ? new Complex(x.re, neg(x.im)) : x)) as OfOne;
export const abs = (x: Value): Real => (isComplex(x) ? map((p, q) => M.hypot(p, q), x.re, x.im) : map(Math.abs, x));
/** The angle, from -π to π. */
export const arg = (x: Value): Real => (isComplex(x) ? map((p, q) => M.atan2(q, p), x.re, x.im) : map((v) => M.atan2(0, v), x));

/** exp of each element. That of a matrix is `expm`: which one is meant is never guessed from the shape. */
export const exp = unary(M.exp, C.exp);
export const log = unary(M.log, C.log), sqrt = unary(Math.sqrt, C.sqrt);
export const sin = unary(M.sin, C.sin), cos = unary(M.cos, C.cos), tan = unary(M.tan, C.tan);
export const sinh = unary(M.sinh, C.sinh), cosh = unary(M.cosh, C.cosh), tanh = unary(M.tanh, C.tanh);

// ---- along axes ----------------------------------------------------------------------------------------

/** One axis or several; nothing said: all of them. */
export type Axes = number | readonly number[];
const listed = (x: Value, axes?: Axes): readonly number[] => {
  const rank = shapeOf(x).length, list = axes === undefined ? [...Array(rank).keys()] : typeof axes === "number" ? [axes] : axes;
  list.forEach((a) => checkAxis(a, rank));
  return [...new Set(list)];
};
/** From `start` on, f takes in one element after the other. The axes it goes along are gone afterwards. */
export function reduce(f: (all: number, x: number) => number, start: number, x: Real, axes?: Axes): Real {
  const s = stored(x), gone = new Set(listed(x, axes)), shape = s.shape.filter((_, d) => !gone.has(d)), left = rowMajor(shape);
  const out = new Float64Array(sizeOf(shape)).fill(start), { data } = s;
  let d = 0;
  const into = { offset: 0, strides: s.shape.map((_, axis) => (gone.has(axis) ? 0 : left[d++]!)) };
  walk(s.shape, [s, into], ([from, to], [step, stride], count) => { for (let i = from!, o = to!, n = count; n > 0; n--, i += step!, o += stride!) out[o] = f(out[o]!, data[i]!); });
  return packedReal(out, shape);
}
export const sum = linear((x, axes?: Axes) => reduce((all, v) => all + v, 0, x, axes));
export const mean = linear((x, axes?: Axes) => map((v) => v / listed(x, axes).reduce((n, a) => n * shapeOf(x)[a]!, 1), sum(x, axes)));
/** Of nothing at all: -Infinity and Infinity. */
export const max = (x: Real, axes?: Axes): Real => reduce(Math.max, -Infinity, x, axes), min = (x: Real, axes?: Axes): Real => reduce(Math.min, Infinity, x, axes);
/** Frobenius length. Scale each slice separately before squaring, including both halves of a complex value.
    Keep the scale separate for normalization: even when the final norm overflows, direction can be finite. */
function scaledLength(x: Value, axes?: Axes) {
  const along = listed(x, axes), keep = shapeOf(x).map((n, i) => along.includes(i) ? 1 : n);
  const magnitude = isComplex(x) ? map((p, q) => Math.max(Math.abs(p), Math.abs(q)), x.re, x.im) : abs(x);
  const scale = reduce(Math.max, 0, magnitude, along);
  const divisor = reshape(map(v => v === 0 || v === Infinity ? 1 : v, scale), keep);
  const scaled = div(x, divisor);
  const square = (r: Real): Real => map(v => v * v, r);
  const squares = isComplex(scaled) ? plus(square(scaled.re), square(scaled.im)) : square(scaled);
  return { scaled, scale, length: map(Math.sqrt, sum(squares, along)), keep };
}
export function norm(x: Value, axes?: Axes): Real {
  const { scale, length } = scaledLength(x, axes);
  return map((v, size) => v * size, length, scale);
}
/** Each vector, along the last axis, made 1 long. One that is 0 has no direction: NaN. */
export function normalize(x: Value): Value {
  const last = shapeOf(x).length - 1;
  if (last < 0) throw new ShapeError("A number is no vector: it has no axis to go along");
  const { scaled, length, keep } = scaledLength(x, last);
  return div(scaled, reshape(length, keep));
}

/** Whether they have one shape and are the same but for the last half of their digits, taken together: Julia's isapprox, with what it starts from. */
export function isApprox(a: Value, b: Value, relative: number = 2 ** -26): boolean {
  if (isEqual(a, b)) return true;
  const p = shapeOf(a), q = shapeOf(b);
  if (p.length !== q.length || p.some((n, d) => n !== q[d])) return false;
  const size = Math.max(norm(a) as number, norm(b) as number);
  return Number.isFinite(size) && (norm(sub(a, b)) as number) <= relative * size;
}
