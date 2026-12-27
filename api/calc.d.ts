/*! Trigonometric, exponential and logarithmic functions derived from fdlibm: Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
 *  Developed at SunPro, a Sun Microsystems, Inc. business. Permission to use, copy, modify, and distribute this software is freely granted,
 *  provided that this notice is preserved. */
import * as M from "./exact-math/exact.ts";
export declare const DEGREE: number;
/** Rounds down, so the result has the sign of b; as in Scratch, Python and GLSL. */
export declare const mod: (a: number, b: number) => number;
export declare const clamp: (x: number, lo: number, hi: number) => number;
export declare const power: typeof M.pow;
/** The nth root of x; an odd root of a negative number is negative. */
export declare function root(x: number, n: number): number;
/** What `each` gives for every whole number from `from` to `to`, all added or all multiplied; nothing in between is 0 or 1. Null when an end is no whole number. */
export declare function series(add: boolean, from: number, to: number, each: (k: number) => number): number | null;
export declare const logBase: (b: number, x: number) => number;
/** The functions with a block, by how many numbers they take. The names are written in files. */
export declare const CONSTANTS: {
    pi: () => number;
    e: () => number;
};
export declare const FN1: {
    sin: typeof M.sin;
    cos: typeof M.cos;
    tan: typeof M.tan;
    arcsin: typeof M.asin;
    arccos: typeof M.acos;
    arctan: typeof M.atan;
    cot: (x: number) => number;
    sec: (x: number) => number;
    csc: (x: number) => number;
    sinh: typeof M.sinh;
    cosh: typeof M.cosh;
    tanh: typeof M.tanh;
    asinh: typeof M.asinh;
    acosh: typeof M.acosh;
    atanh: typeof M.atanh;
    ln: typeof M.log;
    log: typeof M.log10;
    exp: typeof M.exp;
    sign: (x: number) => number;
    fract: (x: number) => number;
    round: (x: number) => number;
    trunc: (x: number) => number;
};
export declare const FN2: {
    min: (a: number, b: number) => number;
    max: (a: number, b: number) => number;
    atan2: typeof M.atan2;
    hypot: (x: number, y: number) => number;
    step: (edge: number, x: number) => 0 | 1;
};
export declare const FN3: {
    clamp: (x: number, lo: number, hi: number) => number;
    lerp: (a: number, b: number, t: number) => number;
    smoothstep: (a: number, b: number, x: number) => number;
    min: (a: number, b: number, c: number) => number;
    max: (a: number, b: number, c: number) => number;
    hypot: (x: number, y: number, z: number) => number;
};
/** What each of them is called, where they do different things: which is which cannot be seen from the order. In min, max and hypot the order says nothing. */
export declare const FN_NAMES: Readonly<Record<string, readonly string[] | undefined>>;
/** Blocks that work a number out of numbers: which inputs, in order, and how. A field FN picks one of several. */
type Run = (...x: number[]) => number;
export interface Calc {
    inputs: readonly string[];
    run?: Run;
    fns?: Readonly<Record<string, Run>>;
}
export declare const CALCS: Readonly<Record<string, Calc>>;
export declare const calcOf: (type: string) => Calc | undefined;
/** How this one works it out; undefined when it names a function that is not there. */
export declare const runOf: (c: Calc, fn: unknown) => Run | undefined;
export {};
