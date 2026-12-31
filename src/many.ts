// What blocks that are known for ordinary numbers do with a complex number, and with many numbers at once; and the products there are of those. A block is here by what it is called in
// files, "op_fn1:exp" where a menu on it says which one. One that is not here takes ordinary numbers only.
// Nothing here goes by the shape of what it is given: × is always element by element, and the product of matrices is a block of its own. A function that somebody could take for that of the
// matrix as a whole, exp or a power, is for one number, complex or not, and refuses a table until there are blocks that say which of the two they are.
// created 2026-12-31 by Claude Code
import { DEGREE, FN1, FN2, calcOf } from "./calc.ts";
import { type Value as Numeric, abs, add, adjoint, arg, condition, conj, cos, cosh, cross, cross2, det, diagonal, div, dot, dotu, byLargest, eigen, exp, expm, flat, im, inverse, isComplex, kron, log, map, matmul, mul, neg, norm, normalize, outer, permute, pow, re, reshape, shapeOf, sin, sinh, solveBoth, sortedBy, type Order, sqrt, sub, svd, tan, tanh, trace, transpose } from "./tensor/index.ts";

/** What a block that takes one thing asks it to be, said when it is not: rows and columns; as many rows as columns; anything but a single number. */
export type Asked = "matrix" | "square" | "axes";
/** Why one of them has no result although the shapes are right: its determinant is 0; it is 0 long. */
export type Lost = "singular" | "directionless";
/** What is to be known of an answer that stands: the least change in what was given would make another one of it; there are fewer directions than columns. */
export type Unsure = "nearlySingular" | "defective";
/** `axes`: what has axes is welcome as well. */
interface How { run: (...x: Numeric[]) => Numeric; axes: boolean; asks?: Asked; lost?: Lost; unsure?: (x: readonly Numeric[], y: Numeric) => Unsure | null }
const all = (run: (...x: Numeric[]) => Numeric): How => ({ run, axes: true }), one = (run: (x: Numeric) => Numeric): How => ({ run, axes: false });
const two = (f: (a: Numeric, b: Numeric) => Numeric) => (...x: Numeric[]): Numeric => f(x[0]!, x[1]!);
/** The products of vectors and matrices. */
export const PRODUCTS: Readonly<Record<string, How>> = { op_matmul: all(two(matmul)), op_dot: all(two(dot)), op_cross: all(two(cross)), op_cross2: all(two(cross2)), op_kron: all(two(kron)), op_outer: all(two(outer)) };
/** From here on not one digit of an inverse has to be right: 1 over the distance from 1 to the next number. */
const UNSURE = 2 ** 52;
/** The inverse that came with a solution, by the solution: how far that is right is asked of it once it is seen to be one. */
const INVERSES = new WeakMap<object, Numeric>();
/** What is asked of a matrix, or a vector, as a whole. */
export const LINEAR: Readonly<Record<string, How>> = {
  op_transpose: { ...all((x) => transpose(x!)), asks: "matrix" }, op_adjoint: { ...all((x) => adjoint(x!)), asks: "matrix" },
  op_inverse: { ...all((x) => inverse(x!)), asks: "square", lost: "singular", unsure: ([a], y) => (condition(a!, y) >= UNSURE ? "nearlySingular" : null) },
  op_expm: { ...all((x) => expm(x!)), asks: "square" }, op_det: { ...all((x) => det(x!)), asks: "square" }, op_trace: { ...all((x) => trace(x!)), asks: "square" },
  // of all that is in it, as in Julia: of a matrix the Frobenius norm
  op_norm: all((x) => norm(x!)), op_normalize: { ...all((x) => normalize(x!, [...shapeOf(x!).keys()])), asks: "axes", lost: "directionless" },
  op_linearsolve: { ...all((a, b) => { const [x, inverted] = solveBoth(a!, b!); INVERSES.set(x as object, inverted); return x; }), lost: "singular", unsure: ([a], x) => (condition(a!, INVERSES.get(x as object)!) >= UNSURE ? "nearlySingular" : null) },
  op_diagonal: { ...all((x) => diagonal(x!)), asks: "axes" },
  op_eigenvalues: { ...all((x) => eigen(x!).values), asks: "square" }, op_singularvalues: { ...all((x) => svd(x!).values), asks: "matrix" },
  op_eigenvectors: { ...all((x) => eigen(x!).vectors), asks: "square", unsure: (_, y) => { const back = inverse(y); return hasNaN(back) || condition(y, back) >= UNSURE ? "defective" : null; } },
  op_leftsingular: { ...all((x) => svd(x!).left), asks: "matrix" }, op_rightsingular: { ...all((x) => svd(x!).right), asks: "matrix" },
};
/** Of each number by itself. */
export const PARTS: Readonly<Record<string, How>> = { op_real: all((x) => re(x!)), op_imag: all((x) => im(x!)), op_modulus: all((x) => abs(x!)), op_angle: all((x) => arg(x!)), op_conj: all((x) => conj(x!)) };
const MANY: Readonly<Record<string, How>> = {
  ...PRODUCTS, ...LINEAR, ...PARTS,
  op_add: all(two(add)), op_subtract: all(two(sub)), op_multiply: all(two(mul)), op_divide: all(two(div)), op_negate: all((x) => neg(x!)),
  op_power: { run: two(pow), axes: false }, op_sqrt: one(sqrt), op_abs: one(abs),
  ...Object.fromEntries(Object.entries({ exp, ln: log, sin, cos, tan, sinh, cosh, tanh }).map(([k, f]) => [`op_fn1:${k}`, one(f)])),
};
export const manyOf = (type: string, fn?: unknown): How | undefined => { const key = fn === undefined ? type : `${type}:${String(fn)}`; return Object.hasOwn(MANY, key) ? MANY[key] : undefined; };
/** An angle the way a menu RANGE says. */
export const ranged = (v: number, range: string): number => { const degrees = range.startsWith("degrees"), w = degrees ? v / DEGREE : v; return range.endsWith("0") && w < 0 ? w + (degrees ? 360 : 2 * Math.PI) : w; };
/** Those there is more than one habit for (HABITS in project.ts), the way the menus on the block say. */
const BY_HABIT: Readonly<Record<string, (is: (field: string) => string, ...x: Numeric[]) => Numeric>> = {
  op_dot: (is, a, b) => (is("LEFT") === "plain" ? dotu : dot)(a!, b!), op_outer: (is, a, b) => outer(a!, is("RIGHT") === "conjugate" ? conj(b!) : b!),
  op_angle: (is, x) => map((v) => ranged(v, is("RANGE")), arg(x!)),
  op_eigenvalues: (is, x) => { const { values } = eigen(x!); return sortedBy(is("ORDER") as Order, values, values); },
  op_eigenvectors: (is, x) => { const { values, vectors } = eigen(x!), y = sortedBy(is("ORDER") as Order, vectors, values); return is("SCALE") === "largest" ? byLargest(y) : y; },
  ...Object.fromEntries((["values", "left", "right"] as const).map((part, i) => [["op_singularvalues", "op_leftsingular", "op_rightsingular"][i]!, (is: (field: string) => string, x: Numeric) => { const found = svd(x); return is("SORT") === "ascending" ? sortedBy("descending", found[part], neg(found.values)) : found[part]; }])),
};
export function withHabits(type: string, is: (field: string) => string): How | undefined { const how = manyOf(type), by = BY_HABIT[type]; return how && by ? { ...how, run: (...x) => by(is, ...x) } : how; }
/** What a block with several outputs (outputs.ts) makes of the numbers in its sockets, `takes`, in order: as many as it has outputs, in that order. `is`: what is picked in a menu of it. */
export interface Together { takes: readonly string[]; asks?: Asked; axes?: false; lost?: Lost; run: (x: readonly Numeric[], is: (field: string) => string) => readonly Numeric[]; unsure?: (x: readonly Numeric[], y: readonly Numeric[]) => Unsure | null }
/** What the blocks for one of the things each make of it: they are what goes together here, and one menu goes for all of them. The kernels work a matrix out once for all that is asked of it. */
const each = (...types: string[]) => (x: readonly Numeric[], is: (field: string) => string): Numeric[] => types.map((type) => withHabits(type, is)!.run(...x));
const singular = each("op_leftsingular", "op_singularvalues", "op_rightsingular");
const polar = calcOf("op_polar")!.fns as Readonly<Record<"x" | "y", (r: number, a: number) => number>>;
export const TOGETHER = new Map<string, Together>([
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
