// What blocks that are known for ordinary numbers do with a complex number, and with many numbers at once; and the products there are of those. A block is here by what it is called in
// files, "op_fn1:exp" where a menu on it says which one. One that is not here takes ordinary numbers only.
// Nothing here goes by the shape of what it is given: × is always element by element, and the product of matrices is a block of its own. A function that somebody could take for that of the
// matrix as a whole, exp or a power, is for one number, complex or not, and refuses a table until there are blocks that say which of the two they are.
// created 2026-12-31 by Claude Code
import { type Value as Numeric, abs, add, cos, cosh, cross, cross2, div, dot, exp, flat, isComplex, log, matmul, mul, neg, pow, sin, sinh, sqrt, sub, tan, tanh } from "./tensor/index.ts";

/** `axes`: what has axes is welcome as well. */
interface How { run: (...x: Numeric[]) => Numeric; axes: boolean }
const all = (run: (...x: Numeric[]) => Numeric): How => ({ run, axes: true }), one = (run: (x: Numeric) => Numeric): How => ({ run, axes: false });
const two = (f: (a: Numeric, b: Numeric) => Numeric) => (...x: Numeric[]): Numeric => f(x[0]!, x[1]!);
/** The products of vectors and matrices. */
export const PRODUCTS: Readonly<Record<string, How>> = { op_matmul: all(two(matmul)), op_dot: all(two(dot)), op_cross: all(two(cross)), op_cross2: all(two(cross2)) };
const MANY: Readonly<Record<string, How>> = {
  ...PRODUCTS,
  op_add: all(two(add)), op_subtract: all(two(sub)), op_multiply: all(two(mul)), op_divide: all(two(div)), op_negate: all((x) => neg(x!)),
  op_power: { run: two(pow), axes: false }, op_sqrt: one(sqrt), op_abs: one(abs),
  ...Object.fromEntries(Object.entries({ exp, ln: log, sin, cos, tan, sinh, cosh, tanh }).map(([k, f]) => [`op_fn1:${k}`, one(f)])),
};
export const manyOf = (type: string, fn?: unknown): How | undefined => { const key = fn === undefined ? type : `${type}:${String(fn)}`; return Object.hasOwn(MANY, key) ? MANY[key] : undefined; };
/** Whether something in it has no value. */
export const hasNaN = (x: Numeric): boolean => flat(x).some((q) => (isComplex(q) ? Number.isNaN(q.re) || Number.isNaN(q.im) : Number.isNaN(q)));
