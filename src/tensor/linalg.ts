// What is asked of a square matrix as a whole: its determinant, its inverse, systems of equations, its exponential. The matrix is the last two axes; those in
// front of them are so many matrices, each reckoned for itself.
// created 2026-12-30 by Claude Code
import * as M from "../exact-math/exact.ts";
import * as C from "./complex.ts";
import { type Shape, ShapeError, commonShape, sizeOf } from "./layout.ts";
import { Complex, type Real, type Value, copied, full, identity, im, isComplex, fromParts, packedReal, re, reshape, shapeOf, slice, stack, stretch, transpose } from "./tensor.ts";
import { abs, add, conj, max, mul, sub, sum } from "./elementwise.ts";
import { cross, dotu, matmul } from "./contract.ts";

/** How many rows and columns it has. */
function side(x: Value): number {
  const shape = shapeOf(x), rank = shape.length, [n, m] = [shape[rank - 2], shape[rank - 1]];
  if (n === undefined || m === undefined) throw new ShapeError(`A square matrix has two axes, and [${shape}] has ${rank}`);
  if (n !== m) throw new ShapeError(`[${shape}] is not square: ${n} rows and ${m} columns`, [{ operand: 0, axis: rank - 2, length: n }, { operand: 0, axis: rank - 1, length: m }]);
  return n;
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

/** Up to 3 × 3 it is written out, so that whole numbers have a whole number for an answer, and 0 is 0. */
export function det(a: Value): Value {
  const n = side(a), front = shapeOf(a).slice(0, -2), row = (i: number): Value => slice(a, [...Array<null>(front.length).fill(null), i]), of = (i: number, j: number): Value => slice(row(i), [...Array<null>(front.length).fill(null), j]);
  if (n === 1) return of(0, 0);
  if (n === 2) return sub(mul(of(0, 0), of(1, 1)), mul(of(0, 1), of(1, 0)));
  if (n === 3) return dotu(row(0), cross(row(1), row(2)));
  const [x, y] = [copied(re(a)), copied(im(a))], count = sizeOf(front), none = new Float64Array(0), out = [new Float64Array(count), new Float64Array(count)] as const;
  for (let i = 0; i < count; i++) [out[0][i], out[1][i]] = eliminate(x, y, i * n * n, n, none, none, 0, 0) as [number, number];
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
  // Up to 3 × 3 by the exact determinant: with rounding, elimination can find a large and wrong inverse where there is none.
  const exact = n <= 3 ? copied(abs(det(whole))) : undefined;
  for (let i = 0; i < sizeOf(front); i++) {
    const from = i * n * m, [d, e] = eliminate(x, xi, i * n * n, n, y, yi, from, m);
    if (exact?.[i] === 0 || (d === 0 && e === 0)) for (const out of [y, yi]) out.fill(NaN, from, from + n * m);
  }
  return value(y, yi, column ? [...front, n] : [...front, n, m], complex);
}
export const inverse = (a: Value): Value => solve(a, identity(side(a)));

/** What stands before each power of x in the quotient of degree 13; below the line the odd ones have a minus. */
const PADE = Array.from({ length: 13 }, (_, i) => i + 1).reduce((all, j) => [...all, (all[j - 1]! * (14 - j)) / (j * (27 - j))], [1]);
/** As large as a may be, by its largest column, for that quotient to be right to the last digit. */
const REACH = 5.371920351148152;
/** 1 + a + aa/2 + aaa/6 + …, with products of matrices. `exp` is the other one, of each element. Halved until it is small, a quotient of two polynomials of
    degree 13, and squared as often as it was halved (Higham 2005), as in SciPy and Julia. */
export function expm(a: Value): Value {
  const n = side(a), shape = shapeOf(a);
  if (shape.length > 2) return shape[0] === 0 ? a : stack(Array.from({ length: shape[0]! }, (_, i) => expm(slice(a, [i]))), 0);
  const size = n ? (max(sum(abs(a), 0) as Real) as number) : 0;
  if (!Number.isFinite(size)) return isComplex(a) ? new Complex(full(shape, NaN), full(shape, NaN)) : full(shape, NaN);
  const halvings = Math.max(0, Math.ceil(M.log2(size / REACH))), x = mul(a, 2 ** -halvings), one = identity(n);
  const x2 = matmul(x, x), x4 = matmul(x2, x2), x6 = matmul(x4, x2);
  /** The terms from x^k on in steps of two, without the odd x. */
  const terms = (k: number): Value => {
    const part = (from: number, ...of: readonly Value[]): Value => of.map((y, i) => mul(y, PADE[from + 2 * i]!)).reduce(add);
    return add(matmul(x6, part(k + 8, x2, x4, x6)), part(k, one, x2, x4, x6));
  };
  const odd = matmul(x, terms(1)), even = terms(0);
  let y = solve(sub(even, odd), add(even, odd));
  for (let i = 0; i < halvings; i++) y = matmul(y, y);
  return y;
}
