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
export declare function eigen(a: Value): Eigen;
export declare function svd(a: Value): Singular;
/** Eigenvalues come by the real part and then the imaginary one: from the smallest, from the largest; or from the one that is furthest from 0. */
export type Order = "ascending" | "descending" | "magnitude";
/** Columns that belong to `values`, or the values themselves (x and values the same), in another order than from the smallest. Two just as far from 0: the larger real part first, then the imaginary one. */
export declare function sortedBy(order: Order, x: Value, values: Value): Value;
/** Columns 1 long, each times what makes its largest number 1. Which of several just as large that is was settled when its phase was: it is real already. */
export declare function byLargest(vectors: Value): Value;
