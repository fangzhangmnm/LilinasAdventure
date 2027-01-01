// A function of a square matrix as a whole, which is not that of each number in it: for a = v · diagonal of λ · v⁻¹ it is v · diagonal of f(λ) · v⁻¹. Roots, logarithms and powers are the principal ones.
// The names are those of SciPy; that of exp is `expm` in linalg.ts. The matrix is the last two axes; those in front of them are so many matrices.
//   Of its own adjoint: by its eigenvalues and vectors, each number the function of a real one.
//   Square root: Schur's triangle, and in there Björck and Hammarling's recurrence (1983).
//   Logarithm: square roots of the triangle until it is next to 1, a quotient [7/7] there as Gauss's sum of 7 points (Higham 2008, 11.4), the diagonal and the line above it by what they are for two numbers
//   (11.28), and what is left of each number of the diagonal beside 1 without taking 1 off it (Al-Mohy 2012).
//   Powers: whole ones by squaring; the rest by half powers, or exp(p log a) in the triangle. sin, cos, sinh, cosh and the two tangents by `expm`, as in SciPy, and the odd ones of a small matrix by their series.
// A real matrix has a real answer unless an eigenvalue is below 0 where that matters. What there is none of is NaN everywhere.
// created 2026-12-31 by Claude Code
import * as M from "../exact-math/exact.ts";
import * as C from "./complex.ts";
import { matmul } from "./contract.ts";
import { abs, add, cos as cosOf, cosh as coshOf, log as logOf, max, mul, neg, pow, sin as sinOf, sinh as sinhOf, sqrt as sqrtOf, sub, sum, tan as tanOf, tanh as tanhOf } from "./elementwise.ts";
import { adjoint, condition, expm, inverse, side, solve } from "./linalg.ts";
import { eigen, schur } from "./spectrum.ts";
import { type Real, type Scalar, type Value, Complex, complex, copied, flat, fromParts, full, identity, im, isComplex, re, shapeOf, slice, stack } from "./tensor.ts";

const EPS = 2 ** -52;
const nothing = (n: number): Value => full([n, n], NaN);
const finite = (x: Value): boolean => [re(x), im(x)].every((part) => copied(part).every(Number.isFinite));
/** Of each of several. */
function each(a: Value, f: (one: Value) => Value): Value {
  side(a);
  const shape = shapeOf(a);
  return shape.length === 2 ? f(a) : shape[0] === 0 ? a : stack(Array.from({ length: shape[0]! }, (_, i) => each(slice(a, [i]), f)), 0);
}
const isOwn = (a: Value): boolean => { const n = side(a), [x, y] = [copied(re(a)), copied(im(a))]; return x.every((v, k) => { const t = (k % n) * n + Math.floor(k / n); return v === x[t] && y[k] === -y[t]!; }); };
/** v · diagonal of f(λ) · v†. `f`: of all eigenvalues at once, which are real. */
function byOwn(a: Value, f: (values: Real) => Value): Value {
  const { values, vectors } = eigen(a), found = f(values as Real), y = matmul(mul(vectors, found), adjoint(vectors));
  if (isComplex(found)) return y;
  const even = mul(add(y, adjoint(y)), 0.5);
  return isComplex(a) ? even : re(even);
}
/** An eigenvalue that is 0 and came out below it in the last digits is 0. */
const noLess = (values: Real): Real => { const all = flat(values) as number[], least = -all.length * EPS * all.reduce((m, v) => Math.max(m, Math.abs(v)), 0), made = copied(values); made.forEach((v, k) => { if (v < 0 && v >= least) made[k] = 0; }); return re(fromParts(shapeOf(values), made, new Float64Array(made.length))); };
/** Real for real ones none of which is below 0, and complex otherwise. */
const principal = (f: (x: Value) => Value) => (values: Real): Value => ((flat(values) as number[]).some((v) => v < 0) ? f(complex(values, full(shapeOf(values), 0) as Real)) : f(values));

/** A triangle in two parts, to be worked on. */
interface Corner { readonly n: number; readonly x: Float64Array; readonly y: Float64Array }
const corner = (t: Value): Corner => ({ n: side(t), x: copied(re(t)), y: copied(im(t)) });
const closed = ({ n, x, y }: Corner): Value => fromParts([n, n], x, y);
function rootOf(t: Value): Value {
  const { n, x, y } = corner(t), [u, v] = [new Float64Array(n * n), new Float64Array(n * n)];
  for (let j = 0; j < n; j++) {
    const d = j * (n + 1);
    [u[d], v[d]] = C.sqrt(x[d]!, y[d]!) as [number, number];
    for (let i = j - 1; i >= 0; i--) {
      const at = i * n + j, e = i * (n + 1);
      let [p, q] = [x[at]!, y[at]!];
      for (let k = i + 1; k < j; k++) { const [r, s] = C.times(u[i * n + k]!, v[i * n + k]!, u[k * n + j]!, v[k * n + j]!); p -= r; q -= s; }
      // two zeros on the diagonal: there is a root only where nothing is left beside them
      if (p !== 0 || q !== 0) [u[at], v[at]] = C.over(p, q, u[d]! + u[e]!, v[d]! + v[e]!) as [number, number];
    }
  }
  return fromParts([n, n], u, v);
}
/** The square root of a so many times, minus 1, without the digits that taking off the 1 costs (Al-Mohy 2012). */
function besideOne(a: number, b: number, roots: number): C.Parts {
  if (roots === 0) return [a - 1, b];
  let [p, q] = [a, b] as C.Parts, left = roots;
  if (p <= 0) { [p, q] = C.sqrt(p, q); left--; }
  const top: C.Parts = [p - 1, q];
  if (left === 0) return top;
  [p, q] = C.sqrt(p, q);
  let under: C.Parts = [1 + p, q];
  for (let k = 1; k < left; k++) { [p, q] = C.sqrt(p, q); under = C.times(...under, 1 + p, q); }
  return C.over(...top, ...under);
}
/** Gauss's points from 0 to 1 and their weights. Up to this size of what is beside the 1 the sum is right to the last digit (Higham 2008, table 11.1). */
const POINTS = [[0.02544604382862074, 0.06474248308443485], [0.12923440720030278, 0.13985269574463834], [0.2970774243113014, 0.19091502525255947], [0.5, 0.20897959183673470],
  [0.7029225756886985, 0.19091502525255947], [0.8707655927996972, 0.13985269574463834], [0.9745539561713793, 0.06474248308443485]] as const, NEAR = 0.264;
const columnNorm = (x: Value): number => (shapeOf(x)[0] ? (max(sum(abs(x), 0) as Real) as number) : 0);
function logarithm(t: Value): Value {
  const n = side(t), was = corner(t), one = identity(n), diagonal = Array.from({ length: n }, (_, k): C.Parts => [was.x[k * (n + 1)]!, was.y[k * (n + 1)]!]);
  if (diagonal.some(([p, q]) => p === 0 && q === 0)) return nothing(n);
  let root = t, roots = 0;
  for (; columnNorm(sub(root, one)) > NEAR; roots++) { if (roots === 1100 || !finite(root)) return nothing(n); root = rootOf(root); }
  const beside = corner(sub(root, one));
  diagonal.forEach((d, k) => { [beside.x[k * (n + 1)], beside.y[k * (n + 1)]] = besideOne(...d, roots) as [number, number]; });
  const x = closed(beside), made = corner(mul(POINTS.map(([at, weight]) => solve(add(one, mul(x, at)), mul(x, weight))).reduce((p, q) => add(p, q)), 2 ** roots));
  const logs = diagonal.map((d) => C.log(...d));
  logs.forEach((d, k) => { [made.x[k * (n + 1)], made.y[k * (n + 1)]] = d as [number, number]; });
  for (let k = 0; k + 1 < n; k++) { const at = k * (n + 1) + 1; [made.x[at], made.y[at]] = C.times(was.x[at]!, was.y[at]!, ...slope(diagonal[k]!, diagonal[k + 1]!, logs[k]!, logs[k + 1]!)) as [number, number]; }
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) made.x[i * n + j] = made.y[i * n + j] = 0;
  return closed(made);
}
/** (ln q - ln p) / (q - p) */
function slope(p: C.Parts, q: C.Parts, logP: C.Parts, logQ: C.Parts): C.Parts {
  const apart: C.Parts = [q[0] - p[0], q[1] - p[1]];
  if (apart[0] === 0 && apart[1] === 0) return C.over(1, 0, ...p);
  if (M.hypot(...apart) >= M.hypot(q[0] + p[0], q[1] + p[1]) / 2) return C.over(logQ[0] - logP[0], logQ[1] - logP[1], ...apart);
  const half = C.atanh(...C.over(...apart, q[0] + p[0], q[1] + p[1])), turns = Math.ceil((logQ[1] - logP[1] - Math.PI) / (2 * Math.PI)); // how often the difference of the two goes past the cut
  return C.over(2 * half[0], 2 * (half[1] + Math.PI * turns), ...apart);
}

/** Back from the triangle. Of a real matrix without an eigenvalue below 0 what is imaginary is only what was lost on the way. */
function inTriangle(a: Value, f: (t: Value) => Value): Value {
  const n = side(a), found = finite(a) ? schur(a) : null;
  if (!found) return nothing(n);
  const made = f(isComplex(a) ? found.t : onAxis(a, found.t));
  if (!finite(made)) return nothing(n);
  const y = matmul(matmul(found.u, made), adjoint(found.u));
  return isComplex(a) || below(a) ? y : re(y);
}
/** The eigenvalues of a real matrix that are real are so in its triangle as well: the last digits must not say on which side of the cut one below 0 is. */
function onAxis(a: Value, t: Value): Value {
  const { values } = eigen(a), [p, q] = [copied(re(values)), copied(im(values))], { n, x, y } = corner(t), left = new Set(Array(n).keys());
  p.forEach((v, k) => {
    if (q[k] !== 0) return;
    const far = (i: number): number => M.hypot(x[i * (n + 1)]! - v, y[i * (n + 1)]!), near = [...left].reduce((i, j) => (far(j) < far(i) ? j : i));
    left.delete(near); y[near * (n + 1)] = 0;
  });
  return closed({ n, x, y });
}
function below(a: Value): boolean {
  const { values } = eigen(a), [x, y] = [copied(re(values)), copied(im(values))], least = -x.length * EPS * x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return x.some((v, k) => v < least && y[k] === 0);
}

const sqrtOne = (a: Value): Value => (isOwn(a) ? byOwn(a, (v) => principal(sqrtOf)(noLess(v))) : inTriangle(a, rootOf));
/** Its square is a. */
export const sqrtm = (a: Value): Value => each(a, sqrtOne);
/** Its exponential is a. Where the determinant is 0 there is none. */
export const logm = (a: Value): Value => each(a, (one) => { if (!isOwn(one)) return inTriangle(one, logarithm); const y = byOwn(one, principal(logOf)); return finite(y) ? y : nothing(side(one)); });

function whole(a: Value, n: number): Value {
  let all: Value = identity(side(a)), square = a;
  for (let k = n; k > 0; k = Math.floor(k / 2)) { if (k % 2) all = k === n && n % 2 ? square : matmul(all, square); if (k > 1) square = matmul(square, square); }
  return isComplex(a) && !isComplex(all) ? complex(all as Real, full(shapeOf(all), 0) as Real) : all;
}
function powOne(a: Value, p: Scalar): Value {
  const n = side(a);
  if (isComplex(p) && p.im !== 0) { const l = logm(a); return finite(l) ? expm(mul(l, p)) : nothing(n); }
  const by = isComplex(p) ? (p.re as number) : p;
  if (Number.isInteger(by)) return whole(by < 0 ? inverse(a) : a, Math.abs(by));
  if (!Number.isFinite(by)) return nothing(n);
  if (by < 0) return inverse(powOne(a, -by));
  if (isOwn(a)) return byOwn(a, (v) => principal((x) => pow(x, by))(noLess(v)));
  if (Number.isInteger(2 * by)) return whole(sqrtOne(a), 2 * by);
  const rest = by % 1, y = matmul(whole(a, by - rest), inTriangle(a, (t) => expm(mul(logarithm(t), rest))));
  if (finite(y)) return y;
  // the determinant is 0: as long as there are enough directions, each has its power
  const { values, vectors } = eigen(a), back = finite(vectors) ? inverse(vectors) : nothing(n);
  if (!finite(back) || condition(vectors, back) >= 2 ** 26) return nothing(n);
  const made = matmul(mul(vectors, pow(values, by)), back);
  return isComplex(a) || below(a) ? made : re(made);
}
/** The product of p of them where p is whole and above 0; below it, of the inverse; 1 for 0. In between, the one that fits: a to the half is the square root. */
export const powm = (a: Value, p: Scalar): Value => each(a, (one) => powOne(one, p));
/** A number to the power of a matrix: exp(ln c · a). */
export function powerOf(c: Scalar, a: Value): Value {
  const base = isComplex(c) || c >= 0 ? c : new Complex(c, 0), l = logOf(base);
  return each(a, (one) => (finite(one) && isOwn(one) ? byOwn(one, (values) => pow(base, values)) : expm(mul(one, l))));
}

const times = (a: Value, y: number): Value => mul(a, new Complex(0, y)), halved = (a: Value, b: Value): Value => mul(add(a, b), 0.5);
/** By the eigenvalues where it is its own adjoint, and otherwise in another way. */
const either = (f: (x: Value) => Value, other: (a: Value) => Value) => (a: Value): Value => each(a, (one) => (!finite(one) ? nothing(side(one)) : isOwn(one) ? byOwn(one, f) : other(one)));
/** x - aax/3! + … or with plus: where a is small, the difference of two exponentials next to 1 has lost what it is about. */
function odd(a: Value, sign: number): Value { const square = matmul(a, a); let term = a, all = a; for (let k = 3; k <= 19; k += 2) { term = mul(matmul(term, square), sign / (k * (k - 1))); all = add(all, term); } return all; }
const sinOne = (a: Value): Value => (isComplex(a) ? columnNorm(a) <= 1 ? odd(a, -1) : mul(sub(expm(times(a, 1)), expm(times(a, -1))), new Complex(0, -0.5)) : im(expm(times(a, 1))));
const cosOne = (a: Value): Value => (isComplex(a) ? halved(expm(times(a, 1)), expm(times(a, -1))) : re(expm(times(a, 1))));
const sinhOne = (a: Value): Value => columnNorm(a) <= 1 ? odd(a, 1) : halved(expm(a), neg(expm(neg(a)))), coshOne = (a: Value): Value => halved(expm(a), expm(neg(a)));
export const sinm = either(sinOf, sinOne), cosm = either(cosOf, cosOne), tanm = either(tanOf, (a) => solve(cosOne(a), sinOne(a)));
export const sinhm = either(sinhOf, sinhOne), coshm = either(coshOf, coshOne), tanhm = either(tanhOf, (a) => solve(coshOne(a), sinhOne(a)));
