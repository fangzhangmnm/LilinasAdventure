import { type Value } from "./tensor.ts";
/** Transposed and conjugated: the inverse of a unitary one. */
export declare const adjoint: (x: Value) => Value;
/** Up to 3 × 3 it is written out, so that whole numbers have a whole number for an answer, and 0 is 0. */
export declare function det(a: Value): Value;
/** The x for which a x = b. b is a matrix, of which each column is solved for, or a single axis: one column. NaN everywhere when the determinant is 0. */
export declare function solve(a: Value, b: Value): Value;
export declare const inverse: (a: Value) => Value;
/** 1 + a + aa/2 + aaa/6 + …, with products of matrices. `exp` is the other one, of each element. Halved until it is small, a quotient of two polynomials of
    degree 13, and squared as often as it was halved (Higham 2005), as in SciPy and Julia. */
export declare function expm(a: Value): Value;
