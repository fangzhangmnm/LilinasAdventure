// What is said of one row of numbers, and the line or curve that goes best with two of them.
//   A straight line by least squares, and what becomes one when x, y or both are put another way: y against ln x or 1/x; and for the two exponentials and the power ln y against x or ln x, which is what
//   Excel and the school calculators do. That one makes the error of ln y small and not that of y; the other way, for those three, looks for the curve itself that y is nearest to, as curve_fit in SciPy does.
// created 2026-12-31 by Claude Code
import * as M from "./exact-math/exact.ts";
import { type Real, copied, leastSquares, fromFlat, tabulate } from "./tensor/index.ts";

const { abs, sqrt, max, min } = Math;
/** With what was lost on the way added at the end (Neumaier 1974). */
function total(all: ArrayLike<number>): number {
  let sum = 0, rest = 0;
  for (let i = 0; i < all.length; i++) { const x = all[i]!, next = sum + x; rest += abs(sum) >= abs(x) ? sum - next + x : x - next + sum; sum = next; }
  return Number.isFinite(rest) ? sum + rest : sum;
}
const meanOf = (all: ArrayLike<number>): number => total(all) / all.length;
/** The sum of what the two are away from their means, multiplied. */
const spread = (x: readonly number[], y: readonly number[]): number => { const p = meanOf(x), q = meanOf(y); return total(x.map((v, i) => (v - p) * (y[i]! - q))); };

/** `less`: 0 divides by how many there are, 1 by one less. */
export function summary(all: readonly number[], less: 0 | 1): { mean: number; std: number; count: number; sum: number; max: number; min: number } {
  const sum = total(all);
  return { mean: sum / all.length, std: all.length > less ? sqrt(spread(all, all) / (all.length - less)) : NaN, count: all.length, sum, max: all.reduce((a, b) => max(a, b)), min: all.reduce((a, b) => min(a, b)) };
}

/** y = A + B x, A + B x + C x², A + B ln x, A e^(B x), A Bˣ, A xᴮ, A + B / x. The names are written in files. */
export const MODELS = ["line", "quadratic", "logarithmic", "exponential", "power_of_b", "power", "inverse"] as const;
export type Model = (typeof MODELS)[number];
const BY_LOG_X = new Set<Model>(["logarithmic", "power"]), BY_LOG_Y = new Set<Model>(["exponential", "power_of_b", "power"]);
export interface Fit { a: number; b: number; c: number; r2: number }
/** Why there is none. */
export type Unfit = "fewPoints" | "logOfThese" | "zeroBelow";
export function unfitOf(x: readonly number[], y: readonly number[], model: Model, direct: boolean): Unfit | null {
  if (model === "inverse" && x.some((v) => v === 0)) return "zeroBelow";
  if (BY_LOG_X.has(model) && x.some((v) => v <= 0) || BY_LOG_Y.has(model) && !direct && y.some((v) => v <= 0)) return "logOfThese";
  return new Set(x).size < (model === "quadratic" ? 3 : 2) ? "fewPoints" : null;
}
/** How much of the ups and downs of y the curve has. All the same y, and the curve through them: all of it. */
function share(y: readonly number[], on: readonly number[]): number {
  const off = total(y.map((v, i) => (v - on[i]!) ** 2)), all = spread(y, y);
  return all > 0 ? 1 - off / all : 1;
}
function line(u: readonly number[], v: readonly number[]): Fit {
  const across = spread(u, u), both = spread(u, v), all = spread(v, v), b = both / across;
  return { a: meanOf(v) - b * meanOf(u), b, c: 0, r2: all > 0 ? min(1, (both * both) / (across * all)) : 1 };
}
function parabola(x: readonly number[], y: readonly number[]): Fit {
  // around their middle and on their own scale: far from 0 the three columns would be nearly the same
  const m = meanOf(x), s = max(...x.map((v) => abs(v - m))), u = x.map((v) => (v - m) / s);
  const [p, q, r] = copied(leastSquares(tabulate([x.length, 3], (i, k) => (k ? (k === 1 ? u[i]! : u[i]! * u[i]!) : 1)), fromFlat([y.length], y)) as Real) as unknown as [number, number, number];
  const b = q / s, c = r / (s * s);
  return { a: p - b * m + c * m * m, b: b - 2 * c * m, c, r2: share(y, u.map((t) => p + (q + r * t) * t)) };
}
/** A e^(B t), where y itself is nearest to it. For every B the best A is known, so it is looked for along B: on a coarse scale, closer, and at the end with Newton's steps for both. Null: the best is beyond all of them. */
function exponential(t: readonly number[], y: readonly number[]): { a: number; b: number } | null {
  if (y.every((v) => v === 0)) return { a: 0, b: 0 };
  const m = (max(...t) + min(...t)) / 2, s = (max(...t) - min(...t)) / 2, u = t.map((v) => (v - m) / s);
  const best = (b: number): { a: number; off: number } => {
    const e = u.map((v) => M.exp(b * v - abs(b))), a = total(e.map((v, i) => v * y[i]!)) / total(e.map((v) => v * v));
    return { a, off: total(e.map((v, i) => (y[i]! - a * v) ** 2)) };
  };
  const scale = [0]; for (let b = 0.05; b < 300; b *= 1.15) scale.push(b, -b);
  scale.sort((p, q) => p - q);
  const offs = scale.map((b) => best(b).off), k = offs.indexOf(min(...offs));
  if (k <= 0 || k === scale.length - 1) return null;
  let low = scale[k - 1]!, high = scale[k + 1]!;
  for (let i = 0; i < 60; i++) { const p = low + (high - low) * 0.381966011250105, q = low + (high - low) * 0.618033988749895; if (best(p).off <= best(q).off) high = q; else low = p; }
  let b = (low + high) / 2, a = best(b).a * M.exp(-abs(b)), moved = Infinity;
  for (let i = 0; i < 30; i++) {
    const e = u.map((v) => M.exp(b * v)), off = e.map((v, j) => a * v - y[j]!);
    const ga = total(e.map((v, j) => off[j]! * v)), gb = total(e.map((v, j) => off[j]! * a * u[j]! * v)), aa = total(e.map((v) => v * v)), ab = total(e.map((v, j) => u[j]! * v * (a * v + off[j]!))), bb = total(e.map((v, j) => a * u[j]! * u[j]! * v * (a * v + off[j]!)));
    const d = aa * bb - ab * ab, da = (ga * bb - gb * ab) / d, db = (gb * aa - ga * ab) / d, far = abs(db) + abs(da / a);
    if (!(far < moved)) break; // no nearer than the last digits let it
    a -= da; b -= db; moved = far;
  }
  return { a: a * M.exp((-b * m) / s), b: b / s };
}
/** `direct`: for the three with a power in them, the curve that y itself is nearest to, and R² is of y; otherwise of ln y, and so is R². */
export function fitted(x: readonly number[], y: readonly number[], model: Model, direct: boolean): Fit | null {
  if (model === "quadratic") return parabola(x, y);
  const u = BY_LOG_X.has(model) ? x.map(M.log) : model === "inverse" ? x.map((v) => 1 / v) : x;
  if (!BY_LOG_Y.has(model)) return line(u, y);
  const base = (b: number): number => (model === "power_of_b" ? M.exp(b) : b);
  if (!direct) { const { a, b, r2 } = line(u, y.map(M.log)); return { a: M.exp(a), b: base(b), c: 0, r2 }; }
  const found = exponential(u, y);
  return found && { a: found.a, b: base(found.b), c: 0, r2: share(y, u.map((v) => found.a * M.exp(found.b * v))) };
}
export function estimate({ a, b, c }: Fit, model: Model, x: number): number {
  switch (model) {
    case "line": return a + b * x;
    case "quadratic": return a + (b + c * x) * x;
    case "logarithmic": return a + b * M.log(x);
    case "exponential": return a * M.exp(b * x);
    case "power_of_b": return a * M.pow(b, x);
    case "power": return a * M.pow(x, b);
    case "inverse": return a + b / x;
  }
}
