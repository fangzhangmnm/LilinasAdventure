import { type Value } from "./tensor.ts";
/** How many rows and columns it has. */
export declare function side(x: Value): number;
/** The numbers of a vector down the diagonal, and 0 beside it. The vector is the last axis. */
export declare function diagonal(v: Value): Value;
/** Transposed and conjugated: the inverse of a unitary one. */
export declare const adjoint: (x: Value) => Value;
/** Two raised to this brings the largest of them to about 1. */
export declare function evening(...parts: readonly Float64Array[]): number;
/** Up to 3 × 3 it is written out, so that whole numbers have a whole number for an answer, and 0 is 0. */
export declare function det(a: Value): Value;
/** The x for which a x = b. b is a matrix, of which each column is solved for, or a single axis: one column. NaN everywhere when the determinant is 0. */
export declare function solve(a: Value, b: Value): Value;
export declare const inverse: (a: Value) => Value;
/** solve(a, b) and inverse(a), each to the last bit what it is alone. A single matrix is taken apart once for both. */
export declare function solveBoth(a: Value, b: Value): readonly [Value, Value];
/** How many times what is wrong in the numbers given can be made larger in the answer, by the inverse that was found: 1 at best; from 2^52 on not one digit has to be right. */
export declare function condition(a: Value, inverted: Value): number;
/** How often a square matrix is halved before. By its powers and not by its size alone (Al-Mohy and Higham 2009): a large number off the diagonal of a triangle makes it large and its powers
    not, and what is halved for nothing loses the small ones beside the 1. */
export declare function halvings(a: Value): number;
/** 1 + a + aa/2 + aaa/6 + …, with products of matrices. `exp` is the other one, of each element. Halved until it is small, a quotient of two polynomials of
    degree 13, and squared as often as it was halved, as in SciPy. */
export declare function expm(a: Value): Value;
