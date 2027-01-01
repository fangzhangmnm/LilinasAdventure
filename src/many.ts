// What blocks that are known for ordinary numbers do with a complex number, and with many numbers at once; and the products there are of those. A block is here by what it is called in
// files, "op_fn1:exp" where a menu on it says which one. One that is not here takes ordinary numbers only.
// What a block does never depends on the shape of what it is given. × and every function of numbers, exp as well as the whole part, are of each number by itself; what has one place only goes along with all
// of them. Of the matrix as a whole are the product, the power ("op_power", as ^ in Julia; that of each number is "op_powereach", as .^), the exponential and the functions in MATRIX_FNS, each a block of its own.
// created 2026-12-31 by Claude Code
import { DEGREE, FN1, FN2, calcOf, mod, runOf } from "./calc.ts";
import { type Real, type Scalar, ShapeError, type Value as Numeric, abs, acos, acosh, add, adjoint, arg, asin, asinh, atan, atanh, complex, condition, conj, cos, cosh, coshm, cosm, cross, cross2, det, diagonal, div, dot, dotu, byLargest, eigen, exp, expm, flat, im, inverse, isComplex, kron, leastSquares, log, log10, logm, map, matmul, mul, neg, norm, normalize, outer, permute, pow, powerOf, powm, re, reshape, shapeOf, sin, sinh, sinhm, sinm, solveBoth, sortedBy, type Order, sqrt, sqrtm, sub, svd, tan, tanh, tanhm, tanm, trace, transpose } from "./tensor/index.ts";
import { type HarmonicHabits, complexHarmonic, realHarmonic, spinHarmonic } from "./numeric.ts";
import { polynomialRoots, rootsOf } from "./polynomials.ts";
import { type Model, type Unfit, estimate, fitted, summary, unfitOf } from "./statistics.ts";

/** What a block that takes one thing asks it to be, said when it is not: rows and columns; as many rows as columns; anything but a single number; for a power,
    one matrix, above or below, and one number; numbers in a row; two rows, one as long as the other. */
export type Asked = "matrix" | "square" | "axes" | "power" | "onePower" | "row" | "twoRows";
/** Why one of them has no result although the shapes are right: its determinant is 0; it is 0 long; there is no such root of it; there is no logarithm of it.
    Or of numbers: there are fewer roots than asked for; nothing in it has an x; no curve of that kind goes with these. */
export type Lost = "singular" | "directionless" | "rootless" | "logless" | "fewRoots" | "noUnknown" | Unfit;
/** What is to be known of an answer that stands: the least change in what was given would make another one of it; there are fewer directions than columns. */
export type Unsure = "nearlySingular" | "defective";
/** `axes`: what has axes is welcome as well. `real`: nothing complex is. */
interface How { run: (...x: Numeric[]) => Numeric; axes: boolean; real?: true; asks?: Asked | ((x: readonly Numeric[]) => Asked); lost?: Lost | ((x: readonly Numeric[]) => Lost | undefined); unsure?: (x: readonly Numeric[], y: Numeric) => Unsure | null }
const all = (run: (...x: Numeric[]) => Numeric): How => ({ run, axes: true });
const two = (f: (a: Numeric, b: Numeric) => Numeric) => (...x: Numeric[]): Numeric => f(x[0]!, x[1]!);
/** The products of vectors and matrices. */
export const PRODUCTS: Readonly<Record<string, How>> = { op_matmul: all(two(matmul)), op_dot: all(two(dot)), op_cross: all(two(cross)), op_cross2: all(two(cross2)), op_kron: all(two(kron)), op_outer: all(two(outer)) };
/** From here on not one digit of an inverse has to be right: 1 over the distance from 1 to the next number. */
const UNSURE = 2 ** 52;
/** The inverse that came with a solution, by the solution: how far that is right is asked of it once it is seen to be one. */
const INVERSES = new WeakMap<object, Numeric>();
const isOblong = (a: Numeric): boolean => { const shape = shapeOf(a); return shape.length > 1 && shape.at(-1) !== shape.at(-2); };
/** What is asked of a matrix, or a vector, as a whole. */
export const LINEAR: Readonly<Record<string, How>> = {
  op_transpose: { ...all((x) => transpose(x!)), asks: "matrix" }, op_adjoint: { ...all((x) => adjoint(x!)), asks: "matrix" },
  op_inverse: { ...all((x) => inverse(x!)), asks: "square", lost: "singular", unsure: ([a], y) => (condition(a!, y) >= UNSURE ? "nearlySingular" : null) },
  op_expm: { ...all((x) => expm(x!)), asks: "square" }, op_det: { ...all((x) => det(x!)), asks: "square" }, op_trace: { ...all((x) => trace(x!)), asks: "square" },
  // of all that is in it, as in Julia: of a matrix the Frobenius norm
  op_norm: all((x) => norm(x!)), op_normalize: { ...all((x) => normalize(x!, [...shapeOf(x!).keys()])), asks: "axes", lost: "directionless" },
  // of more equations than unknowns, or fewer, as \ in Julia: the one that comes nearest, and the shortest of several
  op_linearsolve: { ...all((a, b) => { if (isOblong(a!)) return leastSquares(a!, b!); const [x, inverted] = solveBoth(a!, b!); INVERSES.set(x as object, inverted); return x; }), lost: "singular", unsure: ([a], x) => { const inverted = INVERSES.get(x as object); return inverted && condition(a!, inverted) >= UNSURE ? "nearlySingular" : null; } },
  op_diagonal: { ...all((x) => diagonal(x!)), asks: "axes" },
  op_eigenvalues: { ...all((x) => eigen(x!).values), asks: "square" }, op_singularvalues: { ...all((x) => svd(x!).values), asks: "matrix" },
  op_eigenvectors: { ...all((x) => eigen(x!).vectors), asks: "square", unsure: (_, y) => { const back = inverse(y); return hasNaN(back) || condition(y, back) >= UNSURE ? "defective" : null; } },
  op_leftsingular: { ...all((x) => svd(x!).left), asks: "matrix" }, op_rightsingular: { ...all((x) => svd(x!).right), asks: "matrix" },
};
/** Of each number by itself. */
export const PARTS: Readonly<Record<string, How>> = { op_real: all((x) => re(x!)), op_imag: all((x) => im(x!)), op_modulus: all((x) => abs(x!)), op_angle: all((x) => arg(x!)), op_conj: all((x) => conj(x!)) };
/** The angle in radians, or as the menu on it says. */
const turned = (degrees: boolean) => all((r, a) => { const [c, s] = (degrees ? [FN1.cosd, FN1.sind] : [FN1.cos, FN1.sin]) as [(x: number) => number, (x: number) => number]; return complex(map((x, y) => x * c(y), r as Real, a as Real), map((x, y) => x * s(y), r as Real, a as Real)); });
/** The spherical harmonics, by the menus on them. `kind`: the real ones, the complex ones, or those with a spin, which comes first. */
const harmonic = (kind: "real" | "complex" | "spin", is: (field: string) => string) => (...x: Numeric[]): Numeric => {
  const how: HarmonicHabits = { signed: is("PHASE") === "signed", norm: is("NORM") as HarmonicHabits["norm"] }, minus = kind === "spin" && is("EDTH") === "minus", by = is("ANGLE") === "degrees" ? DEGREE : 1, all = x as Real[];
  if (kind === "real") return map((l: number, m: number, a: number, b: number) => realHarmonic(l, m, a * by, b * by, how), ...(all as [Real, Real, Real, Real]));
  const part = (k: 0 | 1): Real => (kind === "spin"
    ? map((s: number, l: number, m: number, a: number, b: number) => spinHarmonic(s, l, m, a * by, b * by, how, minus)[k], ...(all as [Real, Real, Real, Real, Real]))
    : map((l: number, m: number, a: number, b: number) => complexHarmonic(l, m, a * by, b * by, how)[k], ...(all as [Real, Real, Real, Real])));
  return complex(part(0), part(1));
};
const HARMONICS = { op_realharmonic: "real", op_complexharmonic: "complex", op_spinharmonic: "spin" } as const;
const roots = (rising: boolean) => (x: Numeric | undefined): Numeric => { if (!shapeOf(x!).length) throw new ShapeError("The coefficients are in a row"); const all = flat(x!); return polynomialRoots(rising ? all.reverse() : all) ?? NaN; };
const nearlySingular = (a: Numeric): Unsure | null => (condition(a, inverse(a)) >= UNSURE ? "nearlySingular" : null);
/** A function of the matrix as a whole, by the names of SciPy. That of exp is a block of its own, op_expm. */
export const MATRIX_FNS: Readonly<Record<string, How>> = {
  sqrtm: { ...all((x) => sqrtm(x!)), asks: "square", lost: "rootless", unsure: ([a]) => nearlySingular(a!) }, logm: { ...all((x) => logm(x!)), asks: "square", lost: "logless", unsure: ([a]) => nearlySingular(a!) },
  ...Object.fromEntries(Object.entries({ sinm, cosm, tanm, sinhm, coshm, tanhm }).map(([k, f]): [string, How] => [k, { ...all((x) => f(x!)), asks: "square" }])),
};
const single = (x: Numeric): x is Scalar => !shapeOf(x).length;
/** To a whole number below 0 it is the inverse that is raised, and in between it is a root: both hang on how far it is from a matrix without an inverse. */
const wholeAbove = (p: Scalar): boolean => !isComplex(p) && Number.isInteger(p) && p >= 0;
const POWER: How = {
  run: (a, b) => {
    if (single(a!)) return single(b!) ? pow(a, b) : powerOf(a, b!);
    if (!single(b!)) throw new ShapeError("The power of a matrix takes one matrix and one number");
    return powm(a!, b);
  },
  axes: true,
  asks: ([a, b]) => (single(a!) || single(b!) ? "power" : "onePower"),
  lost: ([a, b]) => (single(a!) || !single(b!) ? undefined : !isComplex(b) && Number.isInteger(b) ? "singular" : "rootless"),
  unsure: ([a, b]) => (single(a!) || !single(b!) || wholeAbove(b) ? null : nearlySingular(a!)),
};
const MANY: Readonly<Record<string, How>> = {
  ...PRODUCTS, ...LINEAR, ...PARTS, ...Object.fromEntries(Object.entries(MATRIX_FNS).map(([k, how]) => [`op_matrixfn:${k}`, how])),
  op_add: all(two(add)), op_subtract: all(two(sub)), op_multiply: all(two(mul)), op_divide: all(two(div)), op_negate: all((x) => neg(x!)),
  op_power: POWER, op_powereach: all(two(pow)),
  op_complexpolar: { ...turned(false), real: true }, ...Object.fromEntries(Object.entries(HARMONICS).map(([type, kind]): [string, How] => [type, { ...all(harmonic(kind, (f) => ({ PHASE: kind === "real" ? "plain" : "signed", NORM: "one", ANGLE: "radians", EDTH: "minus" })[f]!)), real: true }])), op_polyroots: { ...all(roots(false)), asks: "row", lost: "noUnknown" },
};
/** Of each number by itself, where it has a meaning for complex ones as well. Real ones are reckoned the way the block does a single one. */
const ONE = 1, COMPLEX: Readonly<Record<string, (...x: Numeric[]) => Numeric>> = {
  op_sqrt: (x) => sqrt(x!), op_abs: (x) => abs(x!), op_root: (x, n) => pow(x!, div(ONE, n!)), op_log: (b, x) => div(log(x!), log(b!)),
  ...Object.fromEntries(Object.entries({
    exp, ln: log, log: log10, sin, cos, tan, sinh, cosh, tanh, arcsin: asin, arccos: acos, arctan: atan, asinh, acosh, atanh,
    cot: (x: Numeric) => div(ONE, tan(x)), sec: (x: Numeric) => div(ONE, cos(x)), csc: (x: Numeric) => div(ONE, sin(x)),
  }).map(([k, f]) => [`op_fn1:${k}`, (x: Numeric) => f(x)])),
};
/** These write a number down: that is words, and no place of a table. */
const WORDS = new Set(["op_todms", "op_tobase"]), BESIDES: Readonly<Record<string, (...x: number[]) => number>> = { op_mod: mod, op_round: Math.round };
function eachOf(type: string, fn: unknown, key: string): How | undefined {
  const calc = calcOf(type), run = (calc ? runOf(calc, fn) : Object.hasOwn(BESIDES, type) ? BESIDES[type] : undefined) as ((...x: number[]) => number) | undefined;
  if (!run || WORDS.has(type)) return undefined;
  const wide = Object.hasOwn(COMPLEX, key) ? COMPLEX[key] : undefined, real = (...x: Numeric[]): Numeric => map(run, ...(x as Real[]));
  return wide ? all((...x) => (x.some(isComplex) ? wide(...x) : real(...x))) : { ...all(real), real: true };
}
const EACH = new Map<string, How | undefined>();
export function manyOf(type: string, fn?: unknown): How | undefined {
  const key = fn === undefined ? type : `${type}:${String(fn)}`;
  if (Object.hasOwn(MANY, key)) return MANY[key];
  if (!EACH.has(key)) EACH.set(key, eachOf(type, fn, key));
  return EACH.get(key);
}
/** All of them together, or multiplied one after the other, the first on the left; two that have axes as matrices, as prod does in Julia. */
export const joined = (add_: boolean, all: Numeric, next: Numeric): Numeric => (add_ ? add(all, next) : single(all) || single(next) ? mul(all, next) : matmul(all, next));
/** Whether every number in it is whole, or none. */
export const isWhole = (x: Numeric): boolean => !isComplex(x) && flat(x).every((q) => Number.isNaN(q) || Number.isSafeInteger(q));
/** An angle the way a menu RANGE says. */
export const ranged = (v: number, range: string): number => { const degrees = range.startsWith("degrees"), w = degrees ? v / DEGREE : v; return range.endsWith("0") && w < 0 ? w + (degrees ? 360 : 2 * Math.PI) : w; };
/** Those there is more than one habit for (HABITS in project.ts), the way the menus on the block say. */
const BY_HABIT: Readonly<Record<string, (is: (field: string) => string, ...x: Numeric[]) => Numeric>> = {
  op_dot: (is, a, b) => (is("LEFT") === "plain" ? dotu : dot)(a!, b!), op_outer: (is, a, b) => outer(a!, is("RIGHT") === "conjugate" ? conj(b!) : b!),
  op_complexpolar: (is, ...x) => turned(is("ANGLE") === "degrees").run(...x), ...Object.fromEntries(Object.entries(HARMONICS).map(([type, kind]) => [type, (is: (field: string) => string, ...x: Numeric[]) => harmonic(kind, is)(...x)])), op_polyroots: (is, x) => { const y = roots(is("COEFFICIENTS") === "rising")(x); return shapeOf(y).length ? sortedBy(is("ORDER") as Order, y, y) : y; },
  op_angle: (is, x) => map((v) => ranged(v, is("RANGE")), arg(x!)),
  op_eigenvalues: (is, x) => { const { values } = eigen(x!); return sortedBy(is("ORDER") as Order, values, values); },
  op_eigenvectors: (is, x) => { const { values, vectors } = eigen(x!), y = sortedBy(is("ORDER") as Order, vectors, values); return is("SCALE") === "largest" ? byLargest(y) : y; },
  ...Object.fromEntries((["values", "left", "right"] as const).map((part, i) => [["op_singularvalues", "op_leftsingular", "op_rightsingular"][i]!, (is: (field: string) => string, x: Numeric) => { const found = svd(x); return is("SORT") === "ascending" ? sortedBy("descending", found[part], neg(found.values)) : found[part]; }])),
};
export function withHabits(type: string, is: (field: string) => string): How | undefined { const how = manyOf(type), by = BY_HABIT[type]; return how && by ? { ...how, run: (...x) => by(is, ...x) } : how; }
/** What a block with several outputs (outputs.ts) makes of the numbers in its sockets, `takes`, in order: as many as it has outputs, in that order. `is`: what is picked in a menu of it. */
/** `lists`: a list is as good as a vector. */
export interface Together { takes: readonly string[]; asks?: Asked; axes?: false; real?: true; lists?: true; lost?: Lost | ((x: readonly Numeric[], is: (field: string) => string) => Lost | null); run: (x: readonly Numeric[], is: (field: string) => string) => readonly Numeric[]; unsure?: (x: readonly Numeric[], y: readonly Numeric[]) => Unsure | null }
/** What the blocks for one of the things each make of it: they are what goes together here, and one menu goes for all of them. The kernels work a matrix out once for all that is asked of it. */
const each = (...types: string[]) => (x: readonly Numeric[], is: (field: string) => string): Numeric[] => types.map((type) => withHabits(type, is)!.run(...x));
const singular = each("op_leftsingular", "op_singularvalues", "op_rightsingular");
const polar = calcOf("op_polar")!.fns as Readonly<Record<"x" | "y", (r: number, a: number) => number>>;
const numbers = (x: Numeric): number[] => flat(x) as number[];
const solved = (...takes: string[]): Together => ({
  takes, axes: false, real: true, lost: "fewRoots",
  run: (x, is) => { const found = rootsOf(x as number[]), all = is("ROOTS") === "complex" ? found.all : found.real; return Array.from({ length: takes.length - 1 }, (_, i) => all[i] ?? NaN); },
});
export const TOGETHER = new Map<string, Together>([
  ["math_quadratic", solved("A", "B", "C")], ["math_cubic", solved("A", "B", "C", "D")],
  ["math_summary", { takes: ["A"], asks: "row", real: true, lists: true, lost: "fewPoints", run: ([x], is) => { if (!shapeOf(x!).length) throw new ShapeError("One number is no row"); const q = summary(numbers(x!), is("DIVISOR") === "less" ? 1 : 0); return [q.mean, q.std, q.count, q.sum, q.max, q.min]; } }],
  ["math_fit", {
    takes: ["X", "Y", "AT"], asks: "twoRows", real: true, lists: true,
    lost: ([x, y], is) => unfitOf(numbers(x!), numbers(y!), is("MODEL") as Model, is("WAY") === "direct"),
    run: ([x, y, at], is) => {
      const [u, v] = [numbers(x!), numbers(y!)], model = is("MODEL") as Model, direct = is("WAY") === "direct";
      if (!shapeOf(x!).length || !shapeOf(y!).length || u.length !== v.length) throw new ShapeError("Two rows, one as long as the other");
      const found = hasNaN(x!) || hasNaN(y!) || unfitOf(u, v, model, direct) ? null : fitted(u, v, model, direct);
      return found ? [found.a, found.b, found.c, found.r2, map((t) => estimate(found, model, t), at as Real)] : [];
    },
  }],
  // one number each, as the functions for one of the two take them
  ["math_topolar", { takes: ["A", "B"], axes: false, run: (q, is) => { const [x, y] = q as number[]; return [FN2.hypot(x!, y!), ranged(FN2.atan2(y!, x!), is("RANGE"))]; } }],
  ["math_frompolar", { takes: ["A", "B"], axes: false, run: (q, is) => { const [r, a] = q as number[]; return is("ANGLE") === "degrees" ? [r! * FN1.cosd(a!), r! * FN1.sind(a!)] : [polar.x(r!, a!), polar.y(r!, a!)]; } }],
  ["linear_unit", { takes: ["A"], asks: "axes", lost: "directionless", run: ([x]) => [LINEAR.op_normalize!.run(x!), LINEAR.op_norm!.run(x!)] }],
  ["linear_svd", { takes: ["A"], asks: "matrix", run: (x, is) => { const [u, s, v] = singular(x, is); return [u!, s!, adjoint(v!)]; } }],
  ["linear_eigen", { takes: ["A"], asks: "square", run: each("op_eigenvalues", "op_eigenvectors"), unsure: (x, y) => LINEAR.op_eigenvectors!.unsure!(x, y[1]!) }],
]);
/** The numbers of x as they are in another shape: along rows, the last axis fastest, or along columns, the first one fastest. */
export function reshaped(x: Numeric, shape: readonly number[], byColumns: boolean): Numeric {
  if (!byColumns) return reshape(x, shape);
  const back = (y: Numeric): Numeric => permute(y, [...shapeOf(y).keys()].reverse());
  return back(reshape(back(x), [...shape].reverse()));
}
/** Whether something in it has no value. */
export const hasNaN = (x: Numeric): boolean => flat(x).some((q) => (isComplex(q) ? Number.isNaN(q.re) || Number.isNaN(q.im) : Number.isNaN(q)));
