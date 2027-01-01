import { type Scalar, type Value } from "./tensor.ts";
/** Its square is a. */
export declare const sqrtm: (a: Value) => Value;
/** Its exponential is a. Where the determinant is 0 there is none. */
export declare const logm: (a: Value) => Value;
/** The product of p of them where p is whole and above 0; below it, of the inverse; 1 for 0. In between, the one that fits: a to the half is the square root. */
export declare const powm: (a: Value, p: Scalar) => Value;
/** A number to the power of a matrix: exp(ln c · a). */
export declare function powerOf(c: Scalar, a: Value): Value;
export declare const sinm: (a: Value) => Value, cosm: (a: Value) => Value, tanm: (a: Value) => Value;
export declare const sinhm: (a: Value) => Value, coshm: (a: Value) => Value, tanhm: (a: Value) => Value;
