import { type Real, type Value } from "./tensor.ts";
export interface Eigen {
    readonly values: Value; /** One in each column. */
    readonly vectors: Value;
}
export interface Singular {
    readonly values: Real; /** a = left · diagonal of the values · adjoint of right. As many columns as there are values. */
    readonly left: Value;
    readonly right: Value;
}
/** a = u t u†, t being a triangle, zeros below the diagonal, and u unitary; in complex numbers also where a is real. Not balanced, or u would not be unitary. Null: no end was found, or something
    in it is no number. A single matrix. */
export declare function schur(a: Value): {
    readonly t: Value;
    readonly u: Value;
} | null;
export declare function eigen(a: Value): Eigen;
export declare function svd(a: Value): Singular;
/** Eigenvalues come by the real part and then the imaginary one: from the smallest, from the largest; or from the one that is furthest from 0. */
export type Order = "ascending" | "descending" | "magnitude";
/** Columns that belong to `values`, or the values themselves (x and values the same), in another order than from the smallest. Two just as far from 0: the larger real part first, then the imaginary one. */
export declare function sortedBy(order: Order, x: Value, values: Value): Value;
/** Columns 1 long, each times what makes its largest number 1. Which of several just as large that is was settled when its phase was: it is real already. */
export declare function byLargest(vectors: Value): Value;
/** The x for which a x comes nearest to b, by the sum of the squares of what is left; of several the one that is shortest. b as in solve(). What a does not reach, as far as its digits tell, is left alone: a singular value
    below the largest one times the longer side times 2^-52, as in NumPy. */
export declare function leastSquares(a: Value, b: Value): Value;
