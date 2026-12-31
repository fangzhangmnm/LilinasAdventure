// What is asked of a square matrix as a whole: its determinant, its inverse, systems of equations, its exponential. The matrix is the last two axes; those in
// front of them are so many matrices, each reckoned for itself.
// created 2026-12-30 by Claude Code
import * as M from "../exact-math/exact.ts";
import * as C from "./complex.ts";
import { type Pair, minus, plus, product, times } from "./doubled.ts";
import { type Shape, ShapeError, commonShape, sizeOf } from "./layout.ts";
import { Complex, type Real, type Value, copied, full, identity, im, isComplex, fromParts, packedReal, re, reshape, shapeOf, slice, stack, stretch, transpose } from "./tensor.ts";
import { abs, add, conj, max, mul, sub, sum } from "./elementwise.ts";
import { matmul } from "./contract.ts";

/** How many rows and columns it has. */
export function side(x: Value): number {
  const shape = shapeOf(x), rank = shape.length, [n, m] = [shape[rank - 2], shape[rank - 1]];
  if (n === undefined || m === undefined) throw new ShapeError(`A square matrix has two axes, and [${shape}] has ${rank}`);
  if (n !== m) throw new ShapeError(`[${shape}] is not square: ${n} rows and ${m} columns`, [{ operand: 0, axis: rank - 2, length: n }, { operand: 0, axis: rank - 1, length: m }]);
  return n;
}
/** The numbers of a vector down the diagonal, and 0 beside it. The vector is the last axis. */
export function diagonal(v: Value): Value {
  const shape = shapeOf(v), n = shape.at(-1);
  if (n === undefined) throw new ShapeError("A number is no vector: it has no axis to go along");
  const spread = (from: Float64Array): Float64Array => { const to = new Float64Array(from.length * n); from.forEach((x, k) => { to[k * n + (k % n)] = x; }); return to; };
  return value(spread(copied(re(v))), spread(copied(im(v))), [...shape, n], isComplex(v));
}
/** Transposed and conjugated: the inverse of a unitary one. */
export const adjoint = (x: Value): Value => conj(transpose(x));

/** Gauss's elimination with the largest number of each column on the diagonal, on copies: a, n × n from `p` on, and with it b, n × m from `q` on, which is the
    solution afterwards. The determinant comes back; 0: one of the columns had nothing left, and b is worth nothing. */
function eliminate(a: Float64Array, ai: Float64Array, p: number, n: number, b: Float64Array, bi: Float64Array, q: number, m: number): C.Parts {
  /** Row `to` minus (f + ig) times row `from`. */
  const subtract = (x: Float64Array, y: Float64Array, from: number, to: number, count: number, f: number, g: number): void => {
    for (let k = 0; k < count; k++) { const u = x[from + k]!, v = y[from + k]!; x[to + k]! -= f * u - g * v; y[to + k]! -= f * v + g * u; }
  };
  const swap = (x: Float64Array, i: number, j: number, count: number): void => { for (let k = 0; k < count; k++) { const u = x[i + k]!; x[i + k] = x[j + k]!; x[j + k] = u; } };
  let det: C.Parts = [1, 0];
  for (let c = 0; c < n; c++) {
    const size = (r: number): number => M.hypot(a[p + r * n + c]!, ai[p + r * n + c]!);
    let top = c;
    for (let r = c + 1; r < n; r++) if (size(r) > size(top)) top = r;
    if (top !== c) {
      for (const x of [a, ai]) swap(x, p + top * n, p + c * n, n);
      for (const x of [b, bi]) swap(x, q + top * m, q + c * m, m);
      det = [-det[0], -det[1]];
    }
    const d = p + c * n + c;
    det = C.times(...det, a[d]!, ai[d]!);
    if (a[d] === 0 && ai[d] === 0) return [0, 0];
    for (let r = c + 1; r < n; r++) {
      const [f, g] = C.over(a[p + r * n + c]!, ai[p + r * n + c]!, a[d]!, ai[d]!);
      subtract(a, ai, d, p + r * n + c, n - c, f, g);
      subtract(b, bi, q + c * m, q + r * m, m, f, g);
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    const row = q + r * m, d = p + r * n + r;
    for (let c = r + 1; c < n; c++) subtract(b, bi, q + c * m, row, m, a[p + r * n + c]!, ai[p + r * n + c]!);
    for (let k = row; k < row + m; k++) [b[k], bi[k]] = C.over(b[k]!, bi[k]!, a[d]!, ai[d]!) as [number, number];
  }
  return det;
}
/** Reckoned with the two parts apart, and put together when it is done. */
const value = (x: Float64Array, y: Float64Array, shape: Shape, complex: boolean): Value => (complex ? fromParts(shape, x, y) : packedReal(x, shape));

/** The most rows of a matrix whose determinant and inverse are written out. With rounding, elimination finds a large and wrong inverse where there is none, and none where there is one. */
const WRITTEN_OUT = 3;
/** A complex number, each of its parts with twice the digits. */
type Fine = readonly [Pair, Pair];
const NONE: Fine = [[0, 0], [0, 0]], ONE: Fine = [[1, 0], [0, 0]];
const joined = (a: Fine, b: Fine): Fine => [plus(a[0], b[0]), plus(a[1], b[1])], apart = (a: Fine, b: Fine): Fine => [minus(a[0], b[0]), minus(a[1], b[1])];
/** By x + iy. */
const by = (a: Fine, x: number, y: number): Fine => (y === 0 ? [times(a[0], x), times(a[1], x)] : [minus(times(a[0], x), times(a[1], y)), plus(times(a[0], y), times(a[1], x))]);
/** Two raised to this brings the largest of them to about 1. */
export function evening(...parts: readonly Float64Array[]): number {
  const most = parts.reduce((m, x) => x.reduce((q, v) => Math.max(q, Math.abs(v)), m), 0);
  return most > 0 && most < Infinity ? 2 ** -Math.max(-1000, Math.floor(M.log2(most))) : 1;
}
/** Times that, none of them comes out so small that its products with others lose digits. */
const within = (x: Float64Array, even: number): boolean => x.every((v) => v === 0 || Math.abs(v * even) > 2 ** -280);

/** The determinant of n × n numbers, 1 to 3, and the adjugate, which is the inverse times that; both of the matrix times `even`. Null: they are too far apart for it. */
function written(x: Float64Array, y: Float64Array, n: number): { det: Fine; adjugate: readonly Fine[]; even: number } | null {
  const even = evening(x, y), [a, b] = [x.map((v) => v * even), y.map((v) => v * even)];
  if (!within(x, even) || !within(y, even)) return null;
  const two = (p: number, q: number): Fine => (b[p] === 0 && b[q] === 0 ? [product(a[p]!, a[q]!), [0, 0]] : by([[a[p]!, 0], [b[p]!, 0]], a[q]!, b[q]!)), size = (p: number): number => Math.abs(a[p]!) + Math.abs(b[p]!);
  const at = (i: number, j: number): number => (i % n) * n + (j % n), one = (p: number, sign: number): Fine => [[sign * a[p]!, 0], [sign * b[p]!, 0]];
  // row j, column i: what is left without row i and column j, those after them going round, which is where the signs come from
  const adjugate = n === 1 ? [ONE] : n === 2 ? [one(3, 1), one(1, -1), one(2, -1), one(0, 1)]
    : Array.from({ length: 9 }, (_, k) => { const j = Math.floor(k / 3), i = k % 3; return apart(two(at(i + 1, j + 1), at(i + 2, j + 2)), two(at(i + 1, j + 2), at(i + 2, j + 1))); });
  const det = Array.from({ length: n }, (_, j) => by(adjugate[j * n]!, a[j]!, b[j]!)).reduce(joined, NONE);
  // the difference of two products comes out right to its last digit; of more than two, nothing in it is right when it is that small beside them
  const made = n < 3 ? size(0) * size(at(1, 1)) + size(at(0, 1)) * size(at(1, 0)) : [0, 1, 2].reduce((all, j) => all + size(j) * (size(at(1, j + 1)) * size(at(2, j + 2)) + size(at(1, j + 2)) * size(at(2, j + 1))), 0);
  const lost = (n === 3 || b.some((v) => v !== 0)) && Math.abs(det[0][0]) + Math.abs(det[1][0]) <= made * 2 ** -98;
  return { det: lost ? NONE : det, adjugate, even };
}

/** Up to 3 × 3 it is written out, so that whole numbers have a whole number for an answer, and 0 is 0. */
export function det(a: Value): Value {
  const n = side(a), front = shapeOf(a).slice(0, -2), [x, y] = [copied(re(a)), copied(im(a))], count = sizeOf(front), none = new Float64Array(0), out = [new Float64Array(count), new Float64Array(count)] as const;
  for (let i = 0; i < count; i++) {
    const from = i * n * n, found = n >= 1 && n <= WRITTEN_OUT ? written(x.subarray(from, from + n * n), y.subarray(from, from + n * n), n) : null;
    let d: C.Parts = found ? [found.det[0][0], found.det[1][0]] : eliminate(x, y, from, n, none, none, 0, 0);
    if (found) for (let k = 0; k < n; k++) d = [d[0] / found.even, d[1] / found.even];
    [out[0][i], out[1][i]] = d as [number, number];
  }
  return value(...out, front, isComplex(a));
}
/** The x for which a x = b. b is a matrix, of which each column is solved for, or a single axis: one column. NaN everywhere when the determinant is 0. */
export function solve(a: Value, b: Value): Value {
  const n = side(a), [p, q] = [shapeOf(a), shapeOf(b)], column = q.length === 1, given = column ? 0 : q.length - 2;
  if (!q.length) throw new ShapeError("A number is no right-hand side: it has no axis to go along");
  if (q[given] !== n) throw new ShapeError(`[${p}] and [${q}] do not go together: ${n} against ${q[given]}`, [{ operand: 0, axis: p.length - 2, length: n }, { operand: 1, axis: given, length: q[given]! }]);
  const m = column ? 1 : q[q.length - 1]!, front = commonShape([p.slice(0, -2), q.slice(0, -2)]), complex = isComplex(a) || isComplex(b);
  const whole = stretch(a, [...front, n, n]), right = stretch(column ? reshape(b, [n, 1]) : b, [...front, n, m]);
  const [x, xi, y, yi] = [copied(re(whole)), copied(im(whole)), copied(re(right)), copied(im(right))] as const;
  for (let i = 0; i < sizeOf(front); i++) {
    const at = i * n * n, from = i * n * m, [u, v] = [y.subarray(from, from + n * m), yi.subarray(from, from + n * m)];
    const found = n >= 1 && n <= WRITTEN_OUT ? written(x.subarray(at, at + n * n), xi.subarray(at, at + n * n), n) : null, even = evening(u, v), [s, t] = [u.map((w) => w * even), v.map((w) => w * even)];
    if (found && within(u, even) && within(v, even)) {
      const d = [found.det[0][0], found.det[1][0]] as const;
      if (d[0] === 0 && d[1] === 0) { u.fill(NaN); v.fill(NaN); continue; }
      for (let r = 0; r < n; r++) for (let k = 0; k < m; k++) {
        const sum = Array.from({ length: n }, (_, c) => by(found.adjugate[r * n + c]!, s[c * m + k]!, t[c * m + k]!)).reduce(joined, NONE), [e, f] = C.over(sum[0][0], sum[1][0], ...d);
        u[r * m + k] = (e * found.even) / even; v[r * m + k] = (f * found.even) / even;
      }
      continue;
    }
    const [d, e] = eliminate(x, xi, at, n, y, yi, from, m);
    if (d === 0 && e === 0) { u.fill(NaN); v.fill(NaN); }
  }
  return value(y, yi, column ? [...front, n] : [...front, n, m], complex);
}
export const inverse = (a: Value): Value => solve(a, identity(side(a)));
/** solve(a, b) and inverse(a), each to the last bit what it is alone. A single matrix is taken apart once for both. */
export function solveBoth(a: Value, b: Value): readonly [Value, Value] {
  const n = side(a), shape = shapeOf(b), m = shape[1] ?? 1, wide = m + n;
  if (n <= WRITTEN_OUT || shapeOf(a).length > 2 || shape.length > 2 || shape[0] !== n) return [solve(a, b), inverse(a)];
  const beside = (from: Float64Array, one: number): Float64Array => { const to = new Float64Array(n * wide); for (let r = 0; r < n; r++) { for (let k = 0; k < m; k++) to[r * wide + k] = from[r * m + k]!; to[r * wide + m + r] = one; } return to; };
  const both = solve(a, fromParts([n, wide], beside(copied(re(b)), 1), beside(copied(im(b)), 0))), [x, y] = [copied(re(both)), copied(im(both))];
  const part = (from: Float64Array, at: number, count: number): Float64Array => Float64Array.from({ length: n * count }, (_, k) => from[Math.floor(k / count) * wide + at + (k % count)]!);
  return [value(part(x, 0, m), part(y, 0, m), shape, isComplex(a) || isComplex(b)), value(part(x, m, n), part(y, m, n), [n, n], isComplex(a))];
}

/** The largest sum down a column of absolute values: how much a matrix can make of a vector. */
const columnNorm = (x: Value): number => (shapeOf(x)[0] ? (max(sum(abs(x), 0) as Real) as number) : 0);
/** How many times what is wrong in the numbers given can be made larger in the answer, by the inverse that was found: 1 at best; from 2^52 on not one digit has to be right. */
export function condition(a: Value, inverted: Value): number {
  const shape = shapeOf(a);
  if (shape.length > 2) return Math.max(1, ...Array.from({ length: shape[0]! }, (_, i) => condition(slice(a, [i]), slice(inverted, [i]))));
  return Math.max(1, columnNorm(a) * columnNorm(inverted));
}

/** What stands before each power of x in the quotient of degree 13; below the line the odd ones have a minus. */
const PADE = Array.from({ length: 13 }, (_, i) => i + 1).reduce((all, j) => [...all, (all[j - 1]! * (14 - j)) / (j * (27 - j))], [1]);
/** How far that quotient reaches; and what stands before the first power that is wrong in it, 13!² / (26! 27!), as a power of two. */
const REACH = 4.25, WRONG = -[...Array(27).keys()].reduce((all, k) => all + M.log2(k + 1), 0) - [...Array(13).keys()].reduce((all, k) => all + M.log2(14 + k) - M.log2(k + 1), 0);
/** How often a square matrix is halved before. By its powers and not by its size alone (Al-Mohy and Higham 2009): a large number off the diagonal of a triangle makes it large and its powers
    not, and what is halved for nothing loses the small ones beside the 1. */
export function halvings(a: Value): number {
  const size = columnNorm(a);
  if (!(size > 0 && size < Infinity)) return 0;
  /** About 1 in size, times two to a power, so that none goes out of range on the way. */
  const kept = (x: Value, power: number): { x: Value; power: number } => { const s = columnNorm(x), up = s > 0 ? Math.floor(M.log2(s)) : 0; return { x: mul(x, 2 ** -up), power: power + up }; };
  type Kept = ReturnType<typeof kept>;
  const even = evening(copied(re(a)), copied(im(a))), first = kept(mul(a, even), -M.log2(even)), of = (p: Kept, q: Kept): Kept => kept(matmul(p.x, q.x), p.power + q.power);
  const second = of(first, first), fourth = of(second, second), sixth = of(fourth, second), eighth = of(fourth, fourth), tenth = of(fourth, sixth);
  const root = (p: Kept, k: number): number => { const s = columnNorm(p.x); return s > 0 ? (M.log2(s) + p.power) / k : -Infinity; };
  const reach = Math.min(Math.max(root(sixth, 6), root(eighth, 8)), Math.max(root(eighth, 8), root(tenth, 10))), times = Math.max(0, Math.ceil(reach - M.log2(REACH)));
  // what the quotient leaves out, by the 27th power of the absolute values: more halvings where that is above the last digit
  let row: Kept = { x: full([1, shapeOf(a)[0]!], 1), power: 0 };
  const sizes: Kept = { x: abs(first.x), power: first.power };
  for (let k = 0; k < 27; k++) { const y = matmul(row.x, sizes.x), s = max(y as Real) as number; if (!(s > 0)) return times; const up = Math.floor(M.log2(s)); row = { x: mul(y, 2 ** -up), power: row.power + sizes.power + up }; }
  const left = WRONG + M.log2(max(row.x as Real) as number) + row.power - M.log2(size) - 26 * times;
  return times + Math.max(0, Math.ceil((left + 53) / 26));
}
/** The exponential of a triangle, zeros below the diagonal, has the exponentials of its diagonal there, and beside it a formula of two of them (Higham 2008, 10.42). They are put in their
    places after each squaring, so that what is large beside them costs them no digits. `x`: what `y` is the exponential of. */
function sharpened(y: Value, x: Value): Value {
  const n = side(x), [a, b, u, v] = [copied(re(x)), copied(im(x)), copied(re(y)), copied(im(y))] as const;
  for (let i = 0; i < n; i++) {
    const p = i * (n + 1);
    [u[p], v[p]] = C.exp(a[p]!, b[p]!) as [number, number];
    if (i + 1 === n) break;
    const q = p + n + 1, half = [(a[p]! - a[q]!) / 2, (b[p]! - b[q]!) / 2] as const, middle = C.exp((a[p]! + a[q]!) / 2, (b[p]! + b[q]!) / 2);
    // (exp(λ) - exp(μ)) / (λ - μ)
    const slope = half[0] === 0 && half[1] === 0 ? middle : Math.abs(half[0]) < 1 ? C.times(...middle, ...C.over(...C.sinh(...half), ...half))
      : C.over(...((e: C.Parts, f: C.Parts): C.Parts => [e[0] - f[0], e[1] - f[1]])(C.exp(a[p]!, b[p]!), C.exp(a[q]!, b[q]!)), a[p]! - a[q]!, b[p]! - b[q]!);
    [u[p + 1], v[p + 1]] = C.times(...slope, a[p + 1]!, b[p + 1]!) as [number, number];
  }
  return value(u, v, [n, n], isComplex(y));
}
/** 1 + a + aa/2 + aaa/6 + …, with products of matrices. `exp` is the other one, of each element. Halved until it is small, a quotient of two polynomials of
    degree 13, and squared as often as it was halved, as in SciPy. */
export function expm(a: Value): Value {
  const n = side(a), shape = shapeOf(a);
  if (shape.length > 2) return shape[0] === 0 ? a : stack(Array.from({ length: shape[0]! }, (_, i) => expm(slice(a, [i]))), 0);
  if (!Number.isFinite(columnNorm(a))) return isComplex(a) ? new Complex(full(shape, NaN), full(shape, NaN)) : full(shape, NaN);
  const [p, q] = [copied(re(a)), copied(im(a))], clear = (below: boolean): boolean => [p, q].every((all) => all.every((v, k) => v === 0 || (below ? k % n >= Math.floor(k / n) : k % n <= Math.floor(k / n)))), upper = clear(true);
  if (!upper && clear(false)) return transpose(expm(transpose(a)));
  const half = halvings(a), x = mul(a, 2 ** -half), one = identity(n);
  const x2 = matmul(x, x), x4 = matmul(x2, x2), x6 = matmul(x4, x2);
  /** The terms from x^k on in steps of two, without the odd x. */
  const terms = (k: number): Value => {
    const part = (from: number, ...of: readonly Value[]): Value => of.map((y, i) => mul(y, PADE[from + 2 * i]!)).reduce(add);
    return add(matmul(x6, part(k + 8, x2, x4, x6)), part(k, one, x2, x4, x6));
  };
  const odd = matmul(x, terms(1)), even = terms(0);
  let y = solve(sub(even, odd), add(even, odd));
  if (upper) y = sharpened(y, x);
  for (let i = half - 1; i >= 0; i--) { y = matmul(y, y); if (upper) y = sharpened(y, mul(a, 2 ** -i)); }
  return y;
}
