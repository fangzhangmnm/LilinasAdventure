/*! Trigonometric, exponential and logarithmic functions derived from fdlibm: Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
 *  Developed at SunPro, a Sun Microsystems, Inc. business. Permission to use, copy, modify, and distribute this software is freely granted,
 *  provided that this notice is preserved. */
import * as M from "./exact-math/exact.ts";
import { besselJ, beta, erfc, gamma, gcd } from "./numeric.ts";
import { pingpong } from "./graphics.ts";
export declare const DEGREE: number, GRADIAN: number;
/** Rounds down, so the result has the sign of b; as in Scratch, Python and GLSL. */
export declare const mod: (a: number, b: number) => number;
export declare const clamp: (x: number, lo: number, hi: number) => number;
export declare const power: typeof M.pow;
/** The nth root of x; an odd root of a negative number is negative. */
export declare function root(x: number, n: number): number;
/** What `each` gives for every whole number from `from` to `to`, all added or all multiplied; nothing in between is 0 or 1. Null when an end is no whole number. */
export declare function series(add: boolean, from: number, to: number, each: (k: number) => number): number | null;
export declare const logBase: (b: number, x: number) => number;
/** The sine and the cosine of so many degrees, and the tangent, as sind, cosd and tand of Julia. Whole turns and quarters are taken off first, which loses nothing: 180 gives 0, and tand(90) is infinite. */
declare function sind(x: number): number;
declare function cosd(x: number): number;
/** The functions with a block, by how many numbers they take. The names are written in files. */
export declare const CONSTANTS: {
    pi: () => number;
    e: () => number;
    phi: () => number;
    sqrt2: () => number;
    euler_gamma: () => number;
};
export declare const FN1: {
    sin: typeof M.sin;
    sind: typeof sind;
    cosd: typeof cosd;
    tand: (x: number) => number;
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
    gamma: typeof gamma;
    erf: (x: number) => number;
    erfc: typeof erfc;
};
export declare const FN2: {
    min: (a: number, b: number) => number;
    max: (a: number, b: number) => number;
    atan2: typeof M.atan2;
    hypot: (x: number, y: number) => number;
    step: (edge: number, x: number) => 0 | 1;
    gcd: typeof gcd;
    lcm: (a: number, b: number) => number;
    beta: typeof beta;
    besselj: typeof besselJ;
    pingpong: typeof pingpong;
};
export declare const FN3: {
    clamp: (x: number, lo: number, hi: number) => number;
    lerp: (a: number, b: number, t: number) => number;
    smoothstep: (a: number, b: number, x: number) => number;
    min: (a: number, b: number, c: number) => number;
    max: (a: number, b: number, c: number) => number;
    hypot: (x: number, y: number, z: number) => number;
};
/** Which functions of a block can be put in each other's place in its menu: by what they are for. After ai-docs/golden/registry.mjs. A function in none
    of these still works where a block has it (round: op_round is the one that is offered). */
export declare const FN_GROUPS: Readonly<Record<string, readonly (readonly string[])[]>>;
export declare const sigmoid: (x: number) => number;
export declare const squareLoss: (x: number, target: number) => number;
export declare const binaryLoss: (x: number, target: number) => number;
/** Response curves: one number in, one out, and up to two parameters. An input goes by what it is and not by its place, so that another curve gets only what
    means the same to it; the number is what it begins with. Two sciences that have the same formula have a curve each. The names are written in files.
    What each is and where it is from: ai-docs/golden/registry.mjs and README.md. */
export declare const CURVES: {
    step: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    relu: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    sigmoid: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    tanh: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    softplus: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    silu: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    gelu: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    gelu_tanh: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    /** Times a second. The current is in units of the threshold current, the times in ms. */
    lif_rate: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    hill: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    michaelis_menten: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    call_payoff: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    discount: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    spring: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    resonance: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    maxwell: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    weibull: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    holling2: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
    logistic_growth: {
        field: string;
        run: Run;
        inputs: [string, number][];
    };
};
export type CurveName = keyof typeof CURVES;
export declare const CURVE_BLOCK = "op_curve";
export declare const isCurve: (name: unknown) => name is CurveName;
export declare const curvesOf: (field: string) => CurveName[];
/** Blocks that work a number out of numbers, or words that write one: which inputs, in order, and how. A field FN picks one of several. */
type Run = (...x: number[]) => number | string;
export interface Calc {
    inputs?: readonly string[];
    run?: Run;
    fns?: Readonly<Record<string, Run>>;
}
/** Easing has two menus: the shape in FN, and in WAY which end is slow. Together they name the function. */
export declare const EASE = "op_ease";
export declare const fnOf: (type: string, fields: Readonly<Record<string, unknown>> | undefined) => unknown;
export declare const CALCS: Readonly<Record<string, Calc>>;
export declare const calcOf: (type: string) => Calc | undefined;
/** How this one works it out; undefined when it names a function that is not there. */
export declare const runOf: (c: Calc, fn: unknown) => Run | undefined;
export declare const wholeOf: (type: string, fn: unknown) => readonly number[];
/** Its inputs, in the order in which they are handed over. */
export declare const inputsOf: (c: Calc, fn: unknown) => readonly string[];
export {};
