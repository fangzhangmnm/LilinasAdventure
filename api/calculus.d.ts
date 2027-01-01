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
/** At a complex x the slope has to be the same whichever way one goes, or there is none: that of |x| or of the real part is not. */
export declare function derivativeOf(f: Of<Scalar>, x: Scalar): Value;
/** Null: none was found from there. From real numbers it goes on to complex ones when what f gives is complex. */
export declare function rootOf(f: Of, start: Value): Value | null;
export {};
