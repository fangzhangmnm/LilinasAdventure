// What blocks that are known for ordinary numbers do with a complex number, and with many numbers at once; and the products there are of those. A block is here by what it is called in
// files, "op_fn1:exp" where a menu on it says which one. One that is not here takes ordinary numbers only.
// Nothing here goes by the shape of what it is given: × is always element by element, and the product of matrices is a block of its own. A function that somebody could take for that of the
// matrix as a whole, exp or a power, is for one number, complex or not, and refuses a table until there are blocks that say which of the two they are.
// created 2026-12-31 by Claude Code
import { type Value as Numeric, abs, add, adjoint, condition, cos, cosh, cross, cross2, det, div, dot, exp, expm, flat, inverse, isComplex, kron, log, matmul, mul, neg, norm, normalize, outer, pow, shapeOf, sin, sinh, solve, sqrt, sub, tan, tanh, trace, transpose } from "./tensor/index.ts";

/** What a block that takes one thing asks it to be, said when it is not: rows and columns; as many rows as columns; anything but a single number. */
export type Asked = "matrix" | "square" | "axes";
/** Why one of them has no result although the shapes are right: its determinant is 0; it is 0 long. */
export type Lost = "singular" | "directionless";
/** `axes`: what has axes is welcome as well. `unsure`: the answer stands, and the least change in what was given would make another one of it. */
interface How { run: (...x: Numeric[]) => Numeric; axes: boolean; asks?: Asked; lost?: Lost; unsure?: (x: readonly Numeric[], y: Numeric) => boolean }
const all = (run: (...x: Numeric[]) => Numeric): How => ({ run, axes: true }), one = (run: (x: Numeric) => Numeric): How => ({ run, axes: false });
const two = (f: (a: Numeric, b: Numeric) => Numeric) => (...x: Numeric[]): Numeric => f(x[0]!, x[1]!);
/** The products of vectors and matrices. */
export const PRODUCTS: Readonly<Record<string, How>> = { op_matmul: all(two(matmul)), op_dot: all(two(dot)), op_cross: all(two(cross)), op_cross2: all(two(cross2)), op_kron: all(two(kron)), op_outer: all(two(outer)) };
/** From here on not one digit of an inverse has to be right: 1 over the distance from 1 to the next number. */
const UNSURE = 2 ** 52;
/** What is asked of a matrix, or a vector, as a whole. */
export const LINEAR: Readonly<Record<string, How>> = {
  op_transpose: { ...all((x) => transpose(x!)), asks: "matrix" }, op_adjoint: { ...all((x) => adjoint(x!)), asks: "matrix" },
  op_inverse: { ...all((x) => inverse(x!)), asks: "square", lost: "singular", unsure: ([a], y) => condition(a!, y) >= UNSURE },
  op_expm: { ...all((x) => expm(x!)), asks: "square" }, op_det: { ...all((x) => det(x!)), asks: "square" }, op_trace: { ...all((x) => trace(x!)), asks: "square" },
  // of all that is in it, as in Julia: of a matrix the Frobenius norm
  op_norm: all((x) => norm(x!)), op_normalize: { ...all((x) => normalize(x!, [...shapeOf(x!).keys()])), asks: "axes", lost: "directionless" },
  op_linearsolve: { ...all(two(solve)), lost: "singular", unsure: ([a]) => condition(a!, inverse(a!)) >= UNSURE },
};
const MANY: Readonly<Record<string, How>> = {
  ...PRODUCTS, ...LINEAR,
  op_add: all(two(add)), op_subtract: all(two(sub)), op_multiply: all(two(mul)), op_divide: all(two(div)), op_negate: all((x) => neg(x!)),
  op_power: { run: two(pow), axes: false }, op_sqrt: one(sqrt), op_abs: one(abs),
  ...Object.fromEntries(Object.entries({ exp, ln: log, sin, cos, tan, sinh, cosh, tanh }).map(([k, f]) => [`op_fn1:${k}`, one(f)])),
};
export const manyOf = (type: string, fn?: unknown): How | undefined => { const key = fn === undefined ? type : `${type}:${String(fn)}`; return Object.hasOwn(MANY, key) ? MANY[key] : undefined; };
/** Whether something in it has no value. */
export const hasNaN = (x: Numeric): boolean => flat(x).some((q) => (isComplex(q) ? Number.isNaN(q.re) || Number.isNaN(q.im) : Number.isNaN(q)));
