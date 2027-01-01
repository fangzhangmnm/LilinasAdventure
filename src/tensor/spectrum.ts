// What a matrix does to the directions it keeps: eigenvalues and eigenvectors, singular values and vectors. The matrix is the last two axes; those in front of them are so many matrices.
//   Of its own adjoint: Householder's reflections to three diagonals, then QL with implicit shifts, as imtql2 in EISPACK. The eigenvalues are real, the vectors at right angles.
//   Any other: balanced (Parlett and Reinsch 1969), reflections to one diagonal below the main one, then QR with shifts until it is a triangle: two at once in real numbers (Francis 1961, as in Golub
//   and Van Loan 7.5), so that complex eigenvalues of a real matrix are exact pairs and the real ones have nothing imaginary; one at a time in complex ones. The vectors by substitution in the triangle.
//   Singular values: the columns are turned in pairs until all are at right angles (one-sided Jacobi, Hestenes 1958, de Rijk 1989). Of a 2 × 2 the smaller is the determinant over the larger.
// In what order: as in Julia, eigenvalues from the smallest, by the real part and then the imaginary one, singular values from the largest. A vector is 1 long and its largest number is real and
// above 0; that is a choice, any other phase is as good. Written from the papers, no code was taken over. Only + - * / and the square root: the same bits on every machine.
// created 2026-12-31 by Claude Code
import { ShapeError } from "./layout.ts";
import { type Real, type Value, copied, fromParts, full, im, isComplex, packedReal, re, reshape, shapeOf, slice, stack } from "./tensor.ts";
import * as M from "../exact-math/exact.ts";
import { matmul } from "./contract.ts";
import { add, mul, sub } from "./elementwise.ts";
import { adjoint, det, side, evening } from "./linalg.ts";

const EPS = 2 ** -52, { abs, sqrt, max, min } = Math;
/** n × n, row after row. */
interface Square { readonly n: number; readonly x: Float64Array; readonly y: Float64Array }
const unit = (n: number): Square => { const x = new Float64Array(n * n); for (let i = 0; i < n; i++) x[i * (n + 1)] = 1; return { n, x, y: new Float64Array(n * n) }; };
const large = (a: Square, i: number, j: number): number => abs(a.x[i * a.n + j]!) + abs(a.y[i * a.n + j]!);

/** Columns j and k of `a`, down to a row, times a unitary 2 × 2 whose first column is (p + iq, r + is). */
function turnColumns({ n, x, y }: Square, j: number, k: number, rows: number, p: number, q: number, r: number, s: number): void {
  for (let i = 0; i < rows; i++) {
    const u = i * n + j, v = i * n + k, a = x[u]!, b = y[u]!, c = x[v]!, d = y[v]!;
    x[u] = a * p - b * q + c * r - d * s; y[u] = a * q + b * p + c * s + d * r;
    x[v] = c * p + d * q - a * r - b * s; y[v] = d * p - c * q - b * r + a * s;
  }
}
/** The same matrix seen from other axes: k and the next are turned so that the first goes along (p + iq, r + is). Of h only what is not known to be 0 is touched. */
function turn(h: Square, z: Square, k: number, from: number, rows: number, p: number, q: number, r: number, s: number): void {
  const size = sqrt(p * p + q * q + r * r + s * s);
  if (size === 0) return;
  p /= size; q /= size; r /= size; s /= size;
  const { n, x, y } = h;
  for (let j = from; j < n; j++) {
    const u = k * n + j, v = u + n, a = x[u]!, b = y[u]!, c = x[v]!, d = y[v]!;
    x[u] = a * p + b * q + c * r + d * s; y[u] = b * p - a * q + d * r - c * s;
    x[v] = c * p - d * q - a * r + b * s; y[v] = c * q + d * p - a * s - b * r;
  }
  turnColumns(h, k, k + 1, rows, p, q, r, s);
  turnColumns(z, k, k + 1, n, p, q, r, s);
}
/** Everything below the diagonal next to the main one becomes 0, by reflections, which z keeps. */
function reduce(h: Square, z: Square): void {
  const { n, x, y } = h, v = new Float64Array(n), w = new Float64Array(n);
  for (let k = 0; k + 2 < n; k++) {
    let below = 0, size = 0;
    for (let i = k + 1; i < n; i++) { v[i] = x[i * n + k]!; w[i] = y[i * n + k]!; const q = v[i]! ** 2 + w[i]! ** 2; size += q; if (i > k + 1) below += abs(v[i]!) + abs(w[i]!); }
    if (below === 0) continue;
    size = sqrt(size);
    const first = sqrt(v[k + 1]! ** 2 + w[k + 1]! ** 2), [p, q] = first === 0 ? [1, 0] : [v[k + 1]! / first, w[k + 1]! / first];
    v[k + 1] = p * (first + size); w[k + 1] = q * (first + size);
    const share = 1 / (size * (size + first)); // 2 over the square of the length of v
    for (let j = k; j < n; j++) {
      let a = 0, b = 0;
      for (let i = k + 1; i < n; i++) { const u = i * n + j; a += v[i]! * x[u]! + w[i]! * y[u]!; b += v[i]! * y[u]! - w[i]! * x[u]!; }
      a *= share; b *= share;
      for (let i = k + 1; i < n; i++) { const u = i * n + j; x[u] = x[u]! - (v[i]! * a - w[i]! * b); y[u] = y[u]! - (v[i]! * b + w[i]! * a); }
    }
    for (const m of [h, z]) for (let i = 0; i < n; i++) {
      let a = 0, b = 0;
      for (let j = k + 1; j < n; j++) { const u = i * n + j; a += m.x[u]! * v[j]! - m.y[u]! * w[j]!; b += m.x[u]! * w[j]! + m.y[u]! * v[j]!; }
      a *= share; b *= share;
      for (let j = k + 1; j < n; j++) { const u = i * n + j; m.x[u] = m.x[u]! - (a * v[j]! + b * w[j]!); m.y[u] = m.y[u]! - (b * v[j]! - a * w[j]!); }
    }
    x[(k + 1) * n + k] = -p * size; y[(k + 1) * n + k] = -q * size;
    for (let i = k + 2; i < n; i++) { x[i * n + k] = 0; y[i * n + k] = 0; }
  }
}

/** The eigenvalues of three diagonals that are their own adjoint. Null: no end was found. */
function threeDiagonals(h: Square, z: Square): Float64Array | null {
  const { n, x, y } = h, d = Float64Array.from({ length: n }, (_, i) => x[i * (n + 1)]!), e = new Float64Array(n);
  let p = 1, q = 0; // the columns of z take over the phases, so that the numbers beside the diagonal are real
  for (let k = 0; k + 1 < n; k++) {
    const a = x[(k + 1) * n + k]!, b = y[(k + 1) * n + k]!, size = sqrt(a * a + b * b);
    e[k] = size;
    if (size > 0) [p, q] = [(p * a - q * b) / size, (p * b + q * a) / size];
    if (p !== 1 || q !== 0) for (let i = 0; i < n; i++) { const u = i * n + k + 1, s = z.x[u]!, t = z.y[u]!; z.x[u] = s * p - t * q; z.y[u] = s * q + t * p; }
  }
  for (let l = 0; l < n; l++) for (let round = 0; ; round++) {
    let m = l;
    while (m + 1 < n && abs(e[m]!) > EPS * (abs(d[m]!) + abs(d[m + 1]!))) m++;
    if (m === l) break;
    if (round === 60) return null;
    if (m === l + 1) { // two are left: at once, so that ±1 comes out as that
      const b = e[l]!, zeta = (d[m]! - d[l]!) / (2 * b), t = (zeta < 0 ? -1 : 1) / (abs(zeta) + sqrt(1 + zeta * zeta)), c = 1 / sqrt(1 + t * t), s = c * t;
      d[l] = d[l]! - t * b; d[m] = d[m]! + t * b; e[l] = 0;
      for (const v of [z.x, z.y]) for (let k = l; k < n * n; k += n) { const f = v[k]!, g = v[k + 1]!; v[k] = c * f - s * g; v[k + 1] = s * f + c * g; }
      continue;
    }
    let g = (d[l + 1]! - d[l]!) / (2 * e[l]!), r = sqrt(g * g + 1), s = 1, c = 1, less = 0, i = m - 1;
    g = d[m]! - d[l]! + e[l]! / (g + (g < 0 ? -r : r));
    for (; i >= l; i--) {
      const f = s * e[i]!, b = c * e[i]!;
      r = sqrt(f * f + g * g); e[i + 1] = r;
      if (r === 0) { d[i + 1] = d[i + 1]! - less; e[m] = 0; break; }
      s = f / r; c = g / r; g = d[i + 1]! - less;
      r = (d[i]! - g) * s + 2 * c * b; less = s * r;
      d[i + 1] = g + less; g = c * r - b;
      for (const v of [z.x, z.y]) for (let k = i; k < n * n; k += n) { const f = v[k + 1]!; v[k + 1] = s * v[k]! + c * f; v[k] = c * v[k]! - s * f; }
    }
    if (i >= l) continue;
    d[l] = d[l]! - less; e[l] = g; e[m] = 0;
  }
  return d;
}

/** Of a real 3-vector, or a 2-vector, a reflection that leaves only its first number; put on the rows and columns from k on. */
function reflect({ n, x }: Square, z: Square, k: number, v: number[], from: number, rows: number): void {
  const size = sqrt(v.reduce((s, q) => s + q * q, 0));
  if (size === 0) return;
  const w = [v[0]! + (v[0]! < 0 ? -size : size), ...v.slice(1)], share = 1 / (size * (size + abs(v[0]!)));
  for (let j = from; j < n; j++) { let a = 0; w.forEach((q, i) => { a += q * x[(k + i) * n + j]!; }); a *= share; w.forEach((q, i) => { x[(k + i) * n + j] = x[(k + i) * n + j]! - q * a; }); }
  for (const [m, to] of [[x, rows], [z.x, n]] as const) for (let i = 0; i < to; i++) { let a = 0; w.forEach((q, j) => { a += m[i * n + k + j]! * q; }); a *= share; w.forEach((q, j) => { m[i * n + k + j] = m[i * n + k + j]! - a * q; }); }
}
/** Down to a triangle, which h is afterwards. Which eigenvalues of a real one are complex: the first of each pair. Null: no end was found. */
function triangle(h: Square, z: Square, real: boolean): Set<number> | null {
  const { n, x, y } = h, pairs = new Set<number>(), at = (i: number, j: number): number => x[i * n + j]!;
  let whole = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) whole = max(whole, large(h, i, j));
  for (let end = n - 1, round = 0; end >= 0; ) {
    let l = end;
    for (; l > 0; l--) if (large(h, l, l - 1) <= EPS * (large(h, l, l) + large(h, l - 1, l - 1) || whole)) { x[l * n + l - 1] = 0; y[l * n + l - 1] = 0; break; }
    if (l === end) { end--; round = 0; continue; }
    if (real && l === end - 1) {
      const [a, b, c, d] = [at(l, l), at(l, end), at(end, l), at(end, end)], half = (a - d) / 2, under = half * half + b * c;
      if (under >= 0) {
        const far = half + (half < 0 ? -sqrt(under) : sqrt(under));
        turn(h, z, l, l, end + 1, far, 0, c, 0);
        x[l * n + l] = d + far; x[end * n + end] = far === 0 ? d : d - (b * c) / far; x[end * n + l] = 0;
      } else pairs.add(l);
      end -= 2; round = 0; continue;
    }
    if (round === 60) return null;
    const odd = round % 10 === 9, push = large(h, end, end - 1) + (end - 2 >= l ? large(h, end - 1, end - 2) : 0); // now and then another shift, for those that go round in circles
    round++;
    if (real) {
      const [sum, product] = odd ? [1.5 * push, push * push] : [at(end - 1, end - 1) + at(end, end), at(end - 1, end - 1) * at(end, end) - at(end - 1, end) * at(end, end - 1)];
      let v = [at(l, l) ** 2 + at(l, l + 1) * at(l + 1, l) - sum * at(l, l) + product, at(l + 1, l) * (at(l, l) + at(l + 1, l + 1) - sum), at(l + 1, l) * at(l + 2, l + 1)];
      for (let k = l; k < end; k++) {
        reflect(h, z, k, v, max(l, k - 1), min(k + 4, end + 1));
        if (k > l) for (let i = k + 1; i < k + v.length; i++) x[i * n + k - 1] = 0;
        v = [at(k + 1, k), ...(k + 2 <= end ? [at(k + 2, k)] : []), ...(k + 3 <= end ? [at(k + 3, k)] : [])];
      }
      continue;
    }
    // the eigenvalue of the last 2 × 2 that is nearer to the last number
    const m = end - 1, [ax, ay, bx, by, cx, cy, dx, dy] = [at(m, m), y[m * n + m]!, at(m, end), y[m * n + end]!, at(end, m), y[end * n + m]!, at(end, end), y[end * n + end]!];
    const hx = (ax - dx) / 2, hy = (ay - dy) / 2, ux = hx * hx - hy * hy + bx * cx - by * cy, uy = 2 * hx * hy + bx * cy + by * cx, size = sqrt(ux * ux + uy * uy);
    let rx = sqrt((size + abs(ux)) / 2), ry = rx === 0 ? 0 : uy / (2 * rx);
    if (ux < 0) [rx, ry] = [abs(ry), uy < 0 ? -rx : rx];
    if (hx * rx + hy * ry < 0) { rx = -rx; ry = -ry; }
    const fx = hx + rx, fy = hy + ry, f = fx * fx + fy * fy, ex = bx * cx - by * cy, ey = bx * cy + by * cx;
    const sx = odd ? push : f === 0 ? dx : dx - (ex * fx + ey * fy) / f, sy = odd ? 0 : f === 0 ? dy : dy - (ey * fx - ex * fy) / f;
    turn(h, z, l, l, min(l + 3, end + 1), at(l, l) - sx, y[l * n + l]! - sy, at(l + 1, l), y[(l + 1) * n + l]!);
    for (let k = l + 1; k < end; k++) {
      turn(h, z, k, k - 1, min(k + 3, end + 1), at(k, k - 1), y[k * n + k - 1]!, at(k + 1, k - 1), y[(k + 1) * n + k - 1]!);
      x[(k + 1) * n + k - 1] = 0; y[(k + 1) * n + k - 1] = 0;
    }
  }
  for (const k of pairs) {
    const [a, b, c, d] = [at(k, k), at(k, k + 1), at(k + 1, k), at(k + 1, k + 1)], half = (a - d) / 2, turned = sqrt(-(half * half + b * c)), middle = d + half;
    turn(h, z, k, k, k + 2, half, turned, c, 0);
    x[k * n + k] = middle; y[k * n + k] = turned; x[(k + 1) * n + k + 1] = middle; y[(k + 1) * n + k + 1] = -turned; x[(k + 1) * n + k] = 0; y[(k + 1) * n + k] = 0;
  }
  return pairs;
}

/** 1 long, and the first of its largest numbers real and above 0. */
function straight(x: Float64Array, y: Float64Array, from: number, step: number, count: number): void {
  let most = 0, size = 0, k = 0;
  const each = (f: (u: number) => void): void => { for (let i = 0; i < count; i++) f(from + i * step); };
  each((u) => { most = max(most, abs(x[u]!), abs(y[u]!)); });
  if (!(most > 0)) return;
  each((u) => { x[u] = x[u]! / most; y[u] = y[u]! / most; size += x[u]! ** 2 + y[u]! ** 2; });
  size = sqrt(size);
  most = 0;
  each((u) => { most = max(most, x[u]! ** 2 + y[u]! ** 2); });
  for (k = from; x[k]! ** 2 + y[k]! ** 2 < most * (1 - 2 ** -26); k += step); // of two that are the same but for rounding, the first
  const long = sqrt(x[k]! ** 2 + y[k]! ** 2), p = x[k]! / long, q = -y[k]! / long;
  each((u) => { const a = x[u]!, b = y[u]!; x[u] = (a * p - b * q) / size; y[u] = (a * q + b * p) / size; });
  y[k] = 0;
}

export interface Eigen { readonly values: Value; /** One in each column. */ readonly vectors: Value }
export interface Singular { readonly values: Real; /** a = left · diagonal of the values · adjoint of right. As many columns as there are values. */ readonly left: Value; readonly right: Value }
const none = (shape: readonly number[]): Real => full(shape, NaN);

function eigenOf(a: Value): Eigen {
  const n = side(a), [x, y] = [copied(re(a)), copied(im(a))], even = evening(x, y), complex = isComplex(a), h: Square = { n, x, y }, z = unit(n);
  if (![...x, ...y].every(Number.isFinite)) return { values: none([n]), vectors: none([n, n]) };
  for (let i = 0; i < n * n; i++) { x[i] = x[i]! * even; y[i] = y[i]! * even; }
  const own = x.every((v, k) => { const i = Math.floor(k / n), j = k % n; return v === x[j * n + i] && y[k] === -y[j * n + i]!; }), scale = new Float64Array(n).fill(1);
  let [p, q] = [new Float64Array(n), new Float64Array(n)], pairs: Set<number> | null = new Set();
  if (own) {
    reduce(h, z);
    const found = threeDiagonals(h, z);
    if (!found) return { values: none([n]), vectors: none([n, n]) };
    p = Float64Array.from(found);
  } else {
    // powers of two that make each row as large as its column
    for (let again = true; again; ) {
      again = false;
      for (let i = 0; i < n; i++) {
        let c = 0, r = 0, f = 1;
        for (let j = 0; j < n; j++) if (j !== i) { c += large(h, j, i); r += large(h, i, j); }
        if (c === 0 || r === 0) continue;
        const all = c + r;
        while (c < r / 2) { f *= 2; c *= 4; }
        while (c >= r * 2) { f /= 2; c /= 4; }
        if ((c + r) / f >= 0.95 * all) continue;
        again = true; scale[i] = scale[i]! * f;
        for (let j = 0; j < n; j++) { x[i * n + j] = x[i * n + j]! / f; y[i * n + j] = y[i * n + j]! / f; x[j * n + i] = x[j * n + i]! * f; y[j * n + i] = y[j * n + i]! * f; }
      }
    }
    reduce(h, z);
    pairs = triangle(h, z, !complex);
    if (!pairs) return { values: none([n]), vectors: none([n, n]) };
    for (let k = 0; k < n; k++) { p[k] = x[k * (n + 1)]!; q[k] = y[k * (n + 1)]!; }
  }
  const real = !complex || own ? pairs.size === 0 : false, sorted = [...p.keys()].sort((i, j) => p[i]! - p[j]! || q[i]! - q[j]!), [vx, vy] = [new Float64Array(n * n), new Float64Array(n * n)];
  let whole = 0;
  if (!own) for (let i = 0; i < n; i++) for (let j = i; j < n; j++) whole = max(whole, large(h, i, j));
  sorted.forEach((k, column) => {
    if (own) for (let i = 0; i < n; i++) { vx[i * n + column] = z.x[i * n + k]!; vy[i * n + column] = z.y[i * n + k]!; }
    else {
      // (T - λ) v = 0 from below, the k-th number of v being 1
      const [u, v] = [new Float64Array(n), new Float64Array(n)];
      u[k] = 1;
      for (let i = k - 1; i >= 0; i--) {
        let a = 0, b = 0;
        for (let j = i + 1; j <= k; j++) { const s = x[i * n + j]!, t = y[i * n + j]!; a -= s * u[j]! - t * v[j]!; b -= s * v[j]! + t * u[j]!; }
        let c = p[i]! - p[k]!, d = q[i]! - q[k]!;
        if (abs(c) + abs(d) < EPS * whole) { c = EPS * whole; d = 0; } // the same eigenvalue once more
        const by = c * c + d * d;
        u[i] = (a * c + b * d) / by; v[i] = (b * c - a * d) / by;
        const size = abs(u[i]!) + abs(v[i]!);
        if (size > 2 ** 300) for (let j = i; j <= k; j++) { u[j] = u[j]! / size; v[j] = v[j]! / size; }
      }
      for (let i = 0; i < n; i++) {
        let a = 0, b = 0;
        for (let j = 0; j <= k; j++) { const s = z.x[i * n + j]!, t = z.y[i * n + j]!; a += s * u[j]! - t * v[j]!; b += s * v[j]! + t * u[j]!; }
        vx[i * n + column] = a * scale[i]!; vy[i * n + column] = b * scale[i]!;
      }
    }
    straight(vx, vy, column, n, n);
    if (!complex && q[k] === 0) for (let i = 0; i < n; i++) vy[i * n + column] = 0;
  });
  // of a real matrix the second of a pair is the conjugate of the first, to the last digit
  if (!complex) sorted.forEach((k, column) => { if (q[k]! > 0) for (let i = 0; i < n; i++) { vx[i * n + column] = vx[i * n + column - 1]!; vy[i * n + column] = -vy[i * n + column - 1]!; } });
  const [s, t] = [Float64Array.from(sorted, (k) => p[k]! / even), Float64Array.from(sorted, (k) => q[k]! / even)];
  return { values: real ? packedReal(s, [n]) : fromParts([n], s, t), vectors: !complex && real ? packedReal(vx, [n, n]) : fromParts([n, n], vx, vy) };
}

/** a = u t u†, t being a triangle, zeros below the diagonal, and u unitary; in complex numbers also where a is real. Not balanced, or u would not be unitary. Null: no end was found, or something
    in it is no number. A single matrix. */
export function schur(a: Value): { readonly t: Value; readonly u: Value } | null {
  const n = side(a), [x, y] = [copied(re(a)), copied(im(a))], even = evening(x, y), h: Square = { n, x, y }, z = unit(n);
  if (![...x, ...y].every(Number.isFinite)) return null;
  const clear = x.every((v, k) => k % n >= Math.floor(k / n) || (v === 0 && y[k] === 0));
  if (!clear) {
    for (let i = 0; i < n * n; i++) { x[i] = x[i]! * even; y[i] = y[i]! * even; }
    reduce(h, z);
    if (!triangle(h, z, false)) return null;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = i * n + j; x[k] = j < i ? 0 : x[k]! / even; y[k] = j < i ? 0 : y[k]! / even; }
  }
  return { t: fromParts([n, n], x, y), u: fromParts([n, n], z.x, z.y) };
}

/** Two columns turned towards each other, the second one times `by` before. */
function turnReal(f: Float64Array, g: Float64Array, by: number, c: number, s: number): void {
  for (let i = 0; i < f.length; i++) { const a = f[i]!, b = g[i]! * by; f[i] = c * a - s * b; g[i] = s * a + c * b; }
}
/** The same of complex ones, the second one times p + iq. */
function turnPair(fx: Float64Array, fy: Float64Array, gx: Float64Array, gy: Float64Array, p: number, q: number, c: number, s: number): void {
  for (let i = 0; i < fx.length; i++) {
    const a = fx[i]!, b = fy[i]!, d = gx[i]! * p - gy[i]! * q, e = gx[i]! * q + gy[i]! * p;
    fx[i] = c * a - s * d; fy[i] = c * b - s * e; gx[i] = s * a + c * d; gy[i] = s * b + c * e;
  }
}
function singularOf(a: Value): Singular {
  const [rows, columns] = shapeOf(a) as [number, number], few = min(rows, columns), wide = columns > rows, m = max(rows, columns), complex = isComplex(a), [x, y] = [copied(re(a)), copied(im(a))], even = evening(x, y);
  const failed = { values: none([few]), left: none([rows, few]), right: none([columns, few]) };
  if (![...x, ...y].every(Number.isFinite)) return failed;
  // the columns of a, or of its adjoint when those are longer, and what was done to them
  const parts = Array.from({ length: few }, (_, k) => ({
    x: Float64Array.from({ length: m }, (_, i) => even * (wide ? x[k * columns + i]! : x[i * columns + k]!)), y: Float64Array.from({ length: m }, (_, i) => even * (wide ? -y[k * columns + i]! : y[i * columns + k]!)),
    u: Float64Array.from({ length: few }, (_, i) => Number(i === k)), v: new Float64Array(few), size: 0,
  }));
  const square = (q: { x: Float64Array; y: Float64Array }): number => { let s = 0; for (let i = 0; i < m; i++) s += q.x[i]! ** 2 + q.y[i]! ** 2; return s; };
  const enough = EPS * sqrt(m), size = new Float64Array(few);
  for (let sweep = 0, busy = true; busy; sweep++) {
    if (sweep === 60) return failed;
    busy = false;
    parts.forEach((q) => { q.size = square(q); });
    parts.sort((f, g) => g.size - f.size); // the longest first: fewer rounds
    parts.forEach((q, k) => { size[k] = q.size; });
    for (let j = 0; j < few; j++) for (let k = j + 1; k < few; k++) {
      const f = parts[j]!, g = parts[k]!, fx = f.x, fy = f.y, gx = g.x, gy = g.y, alpha = size[j]!, beta = size[k]!;
      let a = 0, b = 0;
      if (complex) for (let i = 0; i < m; i++) { a += fx[i]! * gx[i]! + fy[i]! * gy[i]!; b += fx[i]! * gy[i]! - fy[i]! * gx[i]!; }
      else for (let i = 0; i < m; i++) a += fx[i]! * gx[i]!;
      const both = sqrt(a * a + b * b);
      if (!(both > enough * sqrt(max(0, alpha)) * sqrt(max(0, beta)))) continue;
      busy = true;
      const zeta = (beta - alpha) / (2 * both), t = (zeta < 0 ? -1 : 1) / (abs(zeta) + sqrt(1 + zeta * zeta)), c = 1 / sqrt(1 + t * t), s = c * t;
      size[j] = alpha - t * both; size[k] = beta + t * both;
      if (complex) { turnPair(fx, fy, gx, gy, a / both, -b / both, c, s); turnPair(f.u, f.v, g.u, g.v, a / both, -b / both, c, s); }
      else { const by = a < 0 ? -1 : 1; turnReal(fx, gx, by, c, s); turnReal(f.u, g.u, by, c, s); }
    }
  }
  const long = parts.map((q) => { const most = q.x.reduce((s, v, i) => max(s, abs(v), abs(q.y[i]!)), 0); return most === 0 ? 0 : most * sqrt(square({ x: q.x.map((v) => v / most), y: q.y.map((v) => v / most) })); });
  const sorted = [...parts.keys()].sort((j, k) => long[k]! - long[j]!), done: { x: Float64Array; y: Float64Array }[] = [];
  for (const k of sorted) {
    const q = parts[k]!, size = long[k]!;
    if (size > 0) { done.push({ x: q.x.map((v) => v / size), y: q.y.map((v) => v / size) }); continue; }
    // nothing is sent there: any direction at right angles to the others, the one of an axis that has most left
    let best: { x: Float64Array; y: Float64Array } | null = null, most = -1;
    for (let axis = 0; axis < m; axis++) {
      const e = { x: new Float64Array(m), y: new Float64Array(m) };
      e.x[axis] = 1;
      for (let twice = 0; twice < 2; twice++) for (const d of done) {
        let a = 0, b = 0;
        for (let i = 0; i < m; i++) { a += d.x[i]! * e.x[i]! + d.y[i]! * e.y[i]!; b += d.x[i]! * e.y[i]! - d.y[i]! * e.x[i]!; }
        for (let i = 0; i < m; i++) { e.x[i] = e.x[i]! - (d.x[i]! * a - d.y[i]! * b); e.y[i] = e.y[i]! - (d.x[i]! * b + d.y[i]! * a); }
      }
      const left = square(e);
      if (left > most * (1 + 2 ** -26)) { most = left; best = e; }
    }
    const by = sqrt(most);
    done.push({ x: best!.x.map((v) => v / by), y: best!.y.map((v) => v / by) });
  }
  // of two rows and two columns the smaller is what the determinant leaves, which is known with twice the digits: 0 when there is no inverse, and right when it is lost beside the larger one
  if (rows === 2 && columns === 2 && long[sorted[0]!]! > 0) { const d = det(complex ? fromParts([2, 2], x.map((v) => v * even), y.map((v) => v * even)) : packedReal(x.map((v) => v * even), [2, 2])); long[sorted[1]!] = min(long[sorted[0]!]!, sqrt((re(d) as number) ** 2 + (im(d) as number) ** 2) / long[sorted[0]!]!); }
  const long1 = new Float64Array(m * few), long2 = new Float64Array(m * few), short1 = new Float64Array(few * few), short2 = new Float64Array(few * few);
  sorted.forEach((k, column) => {
    const d = done[column]!, q = parts[k]!, first = wide ? { x: q.u, y: q.v, count: few } : { x: d.x, y: d.y, count: m };
    // the phase is that of the left one, and the right one goes along
    let most = 0, at = 0;
    for (let i = 0; i < first.count; i++) most = max(most, first.x[i]! ** 2 + first.y[i]! ** 2);
    while (first.x[at]! ** 2 + first.y[at]! ** 2 < most * (1 - 2 ** -26)) at++;
    const size = sqrt(first.x[at]! ** 2 + first.y[at]! ** 2), p = first.x[at]! / size, r = -first.y[at]! / size;
    for (let i = 0; i < m; i++) { long1[i * few + column] = d.x[i]! * p - d.y[i]! * r; long2[i * few + column] = d.x[i]! * r + d.y[i]! * p; }
    for (let i = 0; i < few; i++) { short1[i * few + column] = q.u[i]! * p - q.v[i]! * r; short2[i * few + column] = q.u[i]! * r + q.v[i]! * p; }
  });
  const made = (x: Float64Array, y: Float64Array, count: number): Value => (complex ? fromParts([count, few], x, y) : packedReal(x, [count, few])), [far, near] = [made(long1, long2, m), made(short1, short2, few)];
  return { values: packedReal(Float64Array.from(sorted, (k) => long[k]! / even), [few]), left: wide ? near : far, right: wide ? far : near };
}

/** Asked for the values and then for the vectors of the same one, it is worked out once. A value never changes. */
function remembered<R extends Record<string, Value>>(work: (a: Value) => R): (a: Value) => R {
  const known = new WeakMap<object, R>();
  const all = (a: Value): R => {
    const was = typeof a === "object" ? known.get(a) : undefined;
    if (was) return was;
    let y: R;
    if (shapeOf(a).length <= 2) y = work(a);
    else {
      const each = Array.from({ length: shapeOf(a)[0]! }, (_, i) => all(slice(a, [i])));
      if (!each.length) throw new ShapeError(`[${shapeOf(a)}] has no matrix in it`);
      y = Object.fromEntries(Object.keys(each[0]!).map((k) => [k, stack(each.map((q) => q[k]!), 0)])) as R;
    }
    if (typeof a === "object") known.set(a, y);
    return y;
  };
  return all;
}
const eigenKnown = remembered(eigenOf as (a: Value) => Eigen & Record<string, Value>), singularKnown = remembered(singularOf as (a: Value) => Singular & Record<string, Value>);
export function eigen(a: Value): Eigen { side(a); return eigenKnown(a); }
export function svd(a: Value): Singular {
  if (shapeOf(a).length < 2) throw new ShapeError(`Rows and columns are two axes, and [${shapeOf(a)}] has ${shapeOf(a).length}`);
  return singularKnown(a);
}

/** Eigenvalues come by the real part and then the imaginary one: from the smallest, from the largest; or from the one that is furthest from 0. */
export type Order = "ascending" | "descending" | "magnitude";
/** Columns that belong to `values`, or the values themselves (x and values the same), in another order than from the smallest. Two just as far from 0: the larger real part first, then the imaginary one. */
export function sortedBy(order: Order, x: Value, values: Value): Value {
  if (order === "ascending") return x;
  const shape = shapeOf(values), n = shape[shape.length - 1]!, [p, q] = [copied(re(values)), copied(im(values))], [a, b] = [copied(re(x)), copied(im(x))], c = a.map((_) => 0), d = b.map((_) => 0), count = n ? p.length / n : 0, each = count ? a.length / count : 0;
  for (let i = 0; i < count; i++) {
    const far = (j: number): number => M.hypot(p[i * n + j]!, q[i * n + j]!), down = (j: number, k: number): number => p[i * n + k]! - p[i * n + j]! || q[i * n + k]! - q[i * n + j]!;
    const from = [...Array(n).keys()].sort((j, k) => (order === "magnitude" && far(k) - far(j)) || down(j, k));
    for (let row = i * each; row < (i + 1) * each; row += n) from.forEach((k, j) => { c[row + j] = a[row + k]!; d[row + j] = b[row + k]!; });
  }
  return isComplex(x) ? fromParts(shapeOf(x), c, d) : packedReal(c, shapeOf(x));
}
/** Columns 1 long, each times what makes its largest number 1. Which of several just as large that is was settled when its phase was: it is real already. */
export function byLargest(vectors: Value): Value {
  const shape = shapeOf(vectors), [m, n] = [shape[shape.length - 2]!, shape[shape.length - 1]!], [x, y] = [copied(re(vectors)), copied(im(vectors))];
  for (let from = 0; from < x.length; from += m * n) for (let k = 0; k < n; k++) {
    let at = -1;
    for (let i = 0; i < m; i++) { const u = from + i * n + k; if (y[u] === 0 && x[u]! > 0 && (at < 0 || x[u]! > x[at]!)) at = u; }
    if (at < 0) continue;
    const by = x[at]!;
    for (let i = 0; i < m; i++) { const u = from + i * n + k; x[u] = x[u]! / by; y[u] = y[u]! / by; }
  }
  return isComplex(vectors) ? fromParts(shape, x, y) : packedReal(x, shape);
}

/** The x for which a x comes nearest to b, by the sum of the squares of what is left; of several the one that is shortest. b as in solve(). What a does not reach, as far as its digits tell, is left alone: a singular value
    below the largest one times the longer side times 2^-52, as in NumPy. */
export function leastSquares(a: Value, b: Value): Value {
  const { values, left, right } = svd(a), [p, q] = [shapeOf(a), shapeOf(b)], column = q.length === 1, given = column ? 0 : q.length - 2, rows = p[p.length - 2]!, n = p[p.length - 1]!;
  if (!q.length) throw new ShapeError("A number is no right-hand side: it has no axis to go along");
  if (q[given] !== rows) throw new ShapeError(`[${p}] and [${q}] do not go together: ${rows} against ${q[given]}`, [{ operand: 0, axis: p.length - 2, length: rows }, { operand: 1, axis: given, length: q[given]! }]);
  const s = copied(values), few = min(rows, n), over = packedReal(s.map((v, k) => { const most = s[k - (k % few)]!; return Number.isNaN(most) ? NaN : v > max(rows, n) * EPS * most ? 1 / v : 0; }), [...shapeOf(values), 1]);
  const back = adjoint(left), from = (y: Value): Value => matmul(right, mul(over, matmul(back, y))), y = column ? reshape(b, [rows, 1]) : b, first = from(y);
  const x = add(first, from(sub(y, matmul(a, first)))), found = shapeOf(x); // once more with what rounding left
  return column ? reshape(x, [...found.slice(0, -2), n]) : x;
}
