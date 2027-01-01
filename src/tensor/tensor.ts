// What a value is here, and everything that puts elements together, reads them or looks at them another way without reckoning.
//
// A real value is a number, or a Tensor when it has axes: there is no tensor with no axes, so what is left when all axes are gone is a plain number and nothing
// besides. A complex value is a pair of real ones of the same shape. When it is newly made, the two lie in one piece of memory, each number as re and im next to
// each other, as an array of ComplexF64 lies in Julia (`pair`): each part is every second number of it. Two parts that were there before go together as they are. So whatever is linear is written once, for real values, and done to both parts; what is
// linear in each of two values is written once as well (`bilinear`). Real or complex goes by what kind of value it is, never by what happens to stand in it.
//
// Every function gives a new value and leaves the ones it was given as they are. Values may lie in the same memory, and nobody can tell. How a variable holds a
// value, and what assigning does, is not decided here; whoever wants to remember which came from which (derivatives) can do so from outside.
// created 2026-12-30 by Claude Code
import * as M from "../exact-math/exact.ts";
import { type Cut, type Layout, type Shape, ShapeError, checkAxis, checkShape, commonShape, cut, permuted, rowMajor, sizeOf, spacing, stretched, walk } from "./layout.ts";

/** Real numbers along one axis or more. Never written into once it is made. From outside: `fromFlat`, `nested` and the rest make one, `at` and `flat` read it. */
export class Tensor implements Layout {
  readonly data: Float64Array; readonly shape: Shape; readonly strides: readonly number[]; readonly offset: number;
  constructor(data: Float64Array, { shape, strides, offset }: Layout) {
    this.data = data; this.shape = Object.freeze([...shape]); this.strides = Object.freeze([...strides]); this.offset = offset;
    Object.freeze(this);
  }
}
export type Real = number | Tensor;
/** re + i im, both of the same shape. `complex` makes one. */
export class Complex<R extends Real = Real> {
  readonly re: R; readonly im: R;
  constructor(re: R, im: R) { this.re = re; this.im = im; Object.freeze(this); }
}
export type Value = Real | Complex;
/** One number. */
export type Scalar = number | Complex<number>;

// ---- for the other files of this folder --------------------------------------------------------------

type Stored = Layout & { readonly data: Float64Array };
export const stored = (x: Real): Stored => (typeof x === "number" ? { data: Float64Array.of(x), shape: [], strides: [], offset: 0 } : x);
/** With no axes left it is the number itself. */
export const real = (data: Float64Array, layout: Layout): Real => (layout.shape.length ? new Tensor(data, layout) : data[layout.offset]!);
export const packedReal = (data: Float64Array, shape: Shape): Real => real(data, { shape, strides: rowMajor(shape), offset: 0 });
/** Room for the elements of a new tensor, to be written into before anybody sees it. `made` is what it is then. */
export type Make = (shape: Shape) => Stored;
export const made = (room: Stored): Real => real(room.data, room);
/** In memory of its own. */
export const alone: Make = (shape) => ({ data: new Float64Array(sizeOf(shape)), shape, strides: rowMajor(shape), offset: 0 });
/** For the two parts of one complex value: in the same memory, re im re im … Whoever asks first makes it. */
export function pair(): readonly [re: Make, im: Make] {
  let data: Float64Array | undefined;
  const half = (offset: number): Make => (shape) => ({ data: data ??= new Float64Array(2 * sizeOf(shape)), shape, strides: rowMajor(shape).map((s) => 2 * s), offset });
  return [half(0), half(1)];
}
/** That memory, once it is full. */
export const paired = (data: Float64Array, shape: Shape): Complex => { const strides = rowMajor(shape).map((s) => 2 * s); return new Complex(real(data, { shape, strides, offset: 0 }), real(data, { shape, strides, offset: 1 })); };
/** The elements in order, last axis fastest, in memory of their own. */
export function copied(x: Real): Float64Array {
  const s = stored(x), size = sizeOf(s.shape);
  if (spacing(s) === 1) return s.data.slice(s.offset, s.offset + size);
  const out = new Float64Array(size), { data } = s;
  let n = 0;
  walk(s.shape, [s], ([from], [step], count) => { for (let i = from!, k = count; k > 0; k--, i += step!) out[n++] = data[i]!; });
  return out;
}
const look = (x: Real, change: (l: Layout) => Layout): Real => { const s = stored(x); return real(s.data, change(s)); };

/** What is done to a real value, done to a complex one part by part. This is for another look at the same elements; what makes new ones is `making`. */
export interface OfOne<A extends unknown[] = []> { (x: Real, ...rest: A): Real; (x: Value, ...rest: A): Value }
export const linear = <A extends unknown[]>(f: (x: Real, ...rest: A) => Real): OfOne<A> =>
  ((x: Value, ...rest: A): Value => (x instanceof Complex ? new Complex(f(x.re, ...rest), f(x.im, ...rest)) : f(x, ...rest))) as OfOne<A>;
export const making = <A extends unknown[]>(f: (make: Make, x: Real, ...rest: A) => Real): OfOne<A> =>
  ((x: Value, ...rest: A): Value => { if (!(x instanceof Complex)) return f(alone, x, ...rest); const [p, q] = pair(); return new Complex(f(p, x.re, ...rest), f(q, x.im, ...rest)); }) as OfOne<A>;
/** The same for several at once: complex as soon as one of them is. */
export const makingOfAll = <A extends unknown[]>(f: (make: Make, xs: readonly Real[], ...rest: A) => Real) => (xs: readonly Value[], ...rest: A): Value => {
  if (!xs.some(isComplex)) return f(alone, xs as readonly Real[], ...rest);
  const [p, q] = pair();
  return new Complex(f(p, xs.map(re), ...rest), f(q, xs.map(im), ...rest));
};
/** For what is linear in each of two values, such as every kind of product: (a + ib)(c + id), with the parts that are not there left out. */
export interface OfTwo<A extends unknown[] = []> { (a: Real, b: Real, ...rest: A): Real; (a: Value, b: Value, ...rest: A): Value }
export function bilinear<A extends unknown[]>(f: (make: Make, a: Real, b: Real, ...rest: A) => Real, minus: (make: Make, a: Real, b: Real) => Real, plus: (make: Make, a: Real, b: Real) => Real): OfTwo<A> {
  return ((a: Value, b: Value, ...rest: A): Value => {
    if (!isComplex(a)) return making((make, y) => f(make, a, y, ...rest))(b);
    if (!isComplex(b)) return making((make, x) => f(make, x, b, ...rest))(a);
    const [p, q] = pair(), of = (x: Real, y: Real): Real => f(alone, x, y, ...rest);
    return new Complex(minus(p, of(a.re, b.re), of(a.im, b.im)), plus(q, of(a.re, b.im), of(a.im, b.re)));
  }) as OfTwo<A>;
}

// ---- making ------------------------------------------------------------------------------------------

export const isTensor = (x: unknown): x is Tensor => x instanceof Tensor;
export const isComplex = (x: unknown): x is Complex => x instanceof Complex;
export const re = (x: Value): Real => (x instanceof Complex ? x.re : x);
/** Of a real value: 0 everywhere. */
export const im = (x: Value): Real => (x instanceof Complex ? x.im : full(shapeOf(x), 0));
/** re + i im. They stretch to one shape, and stay where they lie: nothing is copied. */
export function complex(re: number, im: number): Complex<number>;
export function complex(re: Real, im: Real): Complex;
export function complex(re: Real, im: Real): Complex { const shape = commonShape([shapeOf(re), shapeOf(im)]); return new Complex(stretch(re, shape), stretch(im, shape)); }

/** The elements one after the other, the last axis fastest. Complex as soon as one of them is. */
export function fromFlat(shape: Shape, elements: ArrayLike<Scalar>): Value {
  checkShape(shape);
  if (elements.length !== sizeOf(shape)) throw new ShapeError(`[${shape}] takes ${sizeOf(shape)} elements, not ${elements.length}`);
  const all = Array.from(elements);
  if (!all.some(isComplex)) return packedReal(Float64Array.from(all as number[]), shape);
  const out = new Float64Array(2 * all.length);
  all.forEach((x, i) => { out[2 * i] = re(x) as number; out[2 * i + 1] = im(x) as number; });
  return paired(out, shape);
}
/** A complex one, from two lists of numbers in that order. */
export function fromParts(shape: Shape, re: ArrayLike<number>, im: ArrayLike<number>): Complex {
  checkShape(shape);
  if (re.length !== sizeOf(shape) || im.length !== re.length) throw new ShapeError(`[${shape}] takes ${sizeOf(shape)} elements of each kind, not ${re.length} and ${im.length}`);
  const out = new Float64Array(2 * re.length);
  for (let i = 0; i < re.length; i++) { out[2 * i] = re[i]!; out[2 * i + 1] = im[i]!; }
  return paired(out, shape);
}
/** One that went to another thread arrives as plain data; this is it again. Anything else stays what it is. */
export function revived<V>(x: V): V {
  if (typeof x !== "object" || x === null || x instanceof Tensor || x instanceof Complex) return x;
  if ("re" in x && "im" in x) return new Complex(revived(x.re as Real), revived(x.im as Real)) as V;
  return "data" in x && "shape" in x && "strides" in x ? new Tensor(x.data as Float64Array, x as unknown as Layout) as V : x;
}
export type Nested = Scalar | readonly Nested[];
/** As it is written in rows: [[1, 2], [3, 4]]. */
export function nested(rows: Nested): Value {
  const shape: number[] = [], all: Scalar[] = [];
  for (let r = rows; Array.isArray(r); r = r[0] as Nested) { shape.push(r.length); if (!r.length) break; }
  const put = (r: Nested, axis: number): void => {
    if (!Array.isArray(r)) { if (axis !== shape.length) throw new ShapeError("The rows are not all equally deep"); all.push(r as Scalar); return; }
    if (axis >= shape.length) throw new ShapeError("The rows are not all equally deep");
    if (r.length !== shape[axis]) throw new ShapeError(`The rows are not all equally long: ${shape[axis]} and ${r.length} on axis ${axis}`, [{ operand: 0, axis, length: r.length }]);
    for (const x of r) put(x, axis + 1);
  };
  put(rows, 0);
  return fromFlat(shape, all);
}
/** What f says for each index. */
export function tabulate(shape: Shape, f: (...index: number[]) => Scalar): Value {
  checkShape(shape);
  const index = shape.map(() => 0);
  return fromFlat(shape, Array.from({ length: sizeOf(shape) }, () => {
    const x = f(...index);
    for (let d = shape.length - 1; d >= 0 && ++index[d]! === shape[d]; d--) index[d] = 0;
    return x;
  }));
}
/** The same everywhere, and it takes the room of one. */
export function full(shape: Shape, x: number): Real;
export function full(shape: Shape, x: Scalar): Value;
export function full(shape: Shape, x: Scalar): Value { checkShape(shape); return stretch(x, shape); }
/** A number of its own for every place, asked for one after the other, the last axis fastest. */
export function generated(shape: Shape, next: () => number): Real {
  checkShape(shape);
  const out = new Float64Array(sizeOf(shape));
  for (let i = 0; i < out.length; i++) out[i] = next();
  return packedReal(out, shape);
}
/** The same everywhere but in some places. A place that is named twice has what was said last. */
export function scattered(shape: Shape, elsewhere: Scalar, places: readonly (readonly [index: readonly number[], x: Scalar])[]): Value {
  checkShape(shape);
  if (!places.length) return full(shape, elsewhere);
  const strides = rowMajor(shape), at = places.map(([index]) => cut({ shape, strides, offset: 0 }, index).offset);
  for (const [index] of places) if (index.length !== shape.length) throw new ShapeError(`${index.length} indices for ${shape.length} axes`);
  const part = (make: Make, of: (x: Scalar) => Real): Real => {
    const room = make(shape), step = spacing(room)!, everywhere = of(elsewhere) as number, size = sizeOf(shape);
    if (everywhere !== 0) for (let i = 0, o = room.offset; i < size; i++, o += step) room.data[o] = everywhere;
    places.forEach(([, x], i) => { room.data[room.offset + step * at[i]!] = of(x) as number; });
    return made(room);
  };
  if (!isComplex(elsewhere) && !places.some(([, x]) => isComplex(x))) return part(alone, re);
  const [p, q] = pair();
  return new Complex(part(p, re), part(q, im));
}
export const identity = (n: number): Real => tabulate([n, n], (i, j) => (i === j ? 1 : 0)) as Real;

// ---- reading -----------------------------------------------------------------------------------------

export const shapeOf = (x: Value): Shape => { const r = re(x); return typeof r === "number" ? [] : r.shape; };
/** One element, with an index for every axis. */
export function at(x: Value, index: readonly number[]): Scalar {
  if (index.length !== shapeOf(x).length) throw new ShapeError(`${index.length} indices for ${shapeOf(x).length} axes`);
  return slice(x, index) as Scalar;
}
/** All elements in order, the last axis fastest. */
export function flat(x: Value): Scalar[] {
  if (!(x instanceof Complex)) return Array.from(copied(x));
  const y = copied(x.im);
  return Array.from(copied(x.re), (v, i) => new Complex(v, y[i]!));
}
export function rows(x: Value): Nested {
  const [length] = shapeOf(x);
  return length === undefined ? (x as Scalar) : Array.from({ length }, (_, i) => rows(slice(x, [i])));
}
/** The same shape, and the same number in every place: 1 is 1 + 0i, and nothing is stretched. NaN is not even itself. */
export function isEqual(a: Value, b: Value): boolean {
  const [p, q] = [shapeOf(a), shapeOf(b)];
  if (p.length !== q.length || p.some((n, d) => n !== q[d])) return false;
  const same = (x: Real, y: Real): boolean => { const v = copied(y); return copied(x).every((u, i) => u === v[i]); };
  return same(re(a), re(b)) && ((!isComplex(a) && !isComplex(b)) || same(im(a), im(b)));
}

/** Whether anybody could tell them apart: the kind, the shape and every number, NaN being itself. */
export function isSame(a: Value, b: Value): boolean {
  const [p, q] = [shapeOf(a), shapeOf(b)];
  if (a === b) return true;
  if (isComplex(a) !== isComplex(b) || p.length !== q.length || p.some((n, d) => n !== q[d])) return false;
  const alike = (x: Real, y: Real): boolean => {
    const s = stored(x), t = stored(y);
    let yes = true;
    walk(p, [s, t], ([i, j], [di, dj], count) => { for (let k = 0; yes && k < count; k++) yes = Object.is(s.data[i! + k * di!], t.data[j! + k * dj!]); });
    return yes;
  };
  return alike(re(a), re(b)) && (!isComplex(a) || alike(im(a), im(b)));
}
/** The largest absolute value among those that are finite; 0 when there is none. It goes over everything once and copies nothing. */
export function largest(x: Value): number {
  const a = stored(re(x)), b = isComplex(x) ? stored(x.im) : null;
  let most = 0;
  walk(a.shape, b ? [a, b] : [a], ([i, j], [di, dj], count) => {
    for (let k = 0; k < count; k++) { const u = a.data[i! + k * di!]!, size = b ? M.hypot(u, b.data[j! + k * dj!]!) : Math.abs(u); if (size > most && size < Infinity) most = size; }
  });
  return most;
}

// ---- another shape, the same elements ----------------------------------------------------------------

/** A part of it: see `Cut`. A number takes the axis away, from and count leave it there. */
export const slice = linear((x, cuts: readonly Cut[]) => look(x, (l) => cut(l, cuts)));
/** Axis d of the answer is axis order[d] of x. */
export const permute = linear((x, order: readonly number[]) => look(x, (l) => permuted(l, order)));
/** The last two axes change places. A complex one is not conjugated: that is `adjoint`. */
export const transpose = linear((x) => {
  const rank = shapeOf(x).length;
  if (rank < 2) throw new ShapeError(`Rows and columns are two axes, and [${shapeOf(x)}] has ${rank}`);
  return permute(x, [...Array(rank - 2).keys(), rank - 1, rank - 2]);
});
/** The elements in order, the last axis fastest, put into another shape of the same size. */
export const reshape = making((make, x, shape: Shape) => {
  checkShape(shape);
  const s = stored(x), step = spacing(s);
  if (sizeOf(shape) !== sizeOf(s.shape)) throw new ShapeError(`[${s.shape}] has ${sizeOf(s.shape)} elements and [${shape}] has ${sizeOf(shape)}`);
  if (step !== null) return real(s.data, { shape, strides: rowMajor(shape).map((q) => step * q), offset: s.offset });
  const room = make(s.shape);
  write(room, x);
  return real(room.data, { shape, strides: rowMajor(shape).map((q) => spacing(room)! * q), offset: room.offset });
});
/** Repeated along new axes in front, and along those of length 1. */
export const stretch = linear((x, shape: Shape) => look(x, (l) => stretched(l, shape)));

/** One after the other along an axis they all have. The other axes are equally long. */
export const concat = makingOfAll((make, xs, axis: number) => {
  const shapes = xs.map(shapeOf), first = shapes[0];
  if (!first) throw new ShapeError("Nothing to put together");
  checkAxis(axis, first.length);
  shapes.forEach((s, operand) => {
    if (s.length !== first.length) throw new ShapeError(`[${first}] and [${s}] have not as many axes`);
    const d = s.findIndex((n, i) => i !== axis && n !== first[i]);
    if (d >= 0) throw new ShapeError(`[${first}] and [${s}] differ on axis ${d}`, [{ operand: 0, axis: d, length: first[d]! }, { operand, axis: d, length: s[d]! }]);
  });
  const shape = first.map((n, d) => (d === axis ? shapes.reduce((all, s) => all + s[axis]!, 0) : n));
  const room = make(shape);
  let from = 0;
  for (const x of xs) { const count = shapeOf(x)[axis]!; write(room, x, [...Array<null>(axis).fill(null), { from, count }]); from += count; }
  return made(room);
});
/** Equal shapes, side by side along a new axis. */
export function stack(xs: readonly Value[], axis: number): Value {
  if (!xs.length) throw new ShapeError("Nothing to put together");
  checkAxis(axis, shapeOf(xs[0]!).length + 1);
  return concat(xs.map((x) => { const shape = [...shapeOf(x)]; shape.splice(axis, 0, 1); return reshape(x, shape); }), axis);
}
/** x, but with y in the part that the cuts leave. y stretches to that part. x stays what it was. */
export const replaced = (x: Value, cuts: readonly Cut[], y: Value): Value => replacedIn([x, y], cuts);
const replacedIn = makingOfAll((make, [x, y], cuts: readonly Cut[]) => {
  const room = make(shapeOf(x!));
  write(room, x!);
  write(room, stretch(y!, cut(room, cuts).shape), cuts);
  return made(room);
});
/** The elements of x into room, or into the part of it that the cuts leave. */
function write(room: Stored, x: Real, cuts: readonly Cut[] = []): void {
  const s = stored(x), to = cut(room, cuts), { data } = s, out = room.data;
  walk(to.shape, [s, to], ([from, into], [step, stride], count) => { for (let i = from!, o = into!, n = count; n > 0; n--, i += step!, o += stride!) out[o] = data[i]!; });
}
