import { type Scalar, type Shape, type Value } from "./tensor/index.ts";
type Of<X extends Value = Value> = (x: X) => Value;
/** What is to be worked out has one size here and another one there. */
export declare class Uneven extends Error {
    readonly first: Shape;
    readonly then: Shape;
    constructor(first: Shape, then: Shape);
}
/** Not as many equations as there are unknowns. */
export declare class Unequal extends Error {
    readonly unknowns: number;
    readonly equations: number;
    constructor(unknowns: number, equations: number);
}
/** It has a slope along the real numbers and another one across them. */
export declare class Sideways extends Error {
}
/** Along the straight line from one to the other, which may be complex. */
export declare function integralOf(f: Of<Scalar>, from: Scalar, to: Scalar, unsure: () => void): Value;
/** By each number in x. The axes of what f gives come first and those of x after them, as in JAX: of one number the gradient, in the shape of x; of a vector by a vector the Jacobian, one row for each of its numbers. */
export declare function derivativeOf(f: Of, x: Value): Value;
/** Null: none was found from there. From real numbers it goes on to complex ones when what f gives is complex. */
export declare function rootOf(f: Of, start: Value): Value | null;
export {};
