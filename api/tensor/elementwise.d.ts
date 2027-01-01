import { type Make, type OfOne, type OfTwo, type Real, type Value } from "./tensor.ts";
/** f of the elements that stand in the same place. */
export declare const map: (f: (...x: number[]) => number, ...xs: readonly Real[]) => Real;
export declare const add: OfTwo<[]>, sub: OfTwo<[]>;
/** For every kind of product: written for real values, with this it is for complex ones as well. */
export declare const product: <A extends unknown[]>(f: (make: Make, a: Real, b: Real, ...rest: A) => Real) => OfTwo<A>;
/** Element by element. The product of matrices is `matmul`. */
export declare const mul: OfTwo<[]>;
export declare const div: OfTwo;
/** Real to the power of real stays real, and is NaN where only a complex number would do. */
export declare const pow: OfTwo;
export declare const neg: OfOne<[]>;
export declare const conj: OfOne;
export declare const abs: (x: Value) => Real;
/** The angle, from -π to π. */
export declare const arg: (x: Value) => Real;
/** exp of each element. That of a matrix is `expm`: which one is meant is never guessed from the shape. */
export declare const exp: OfOne<[]>;
export declare const log: OfOne<[]>, sqrt: OfOne<[]>;
export declare const sin: OfOne<[]>, cos: OfOne<[]>, tan: OfOne<[]>;
export declare const sinh: OfOne<[]>, cosh: OfOne<[]>, tanh: OfOne<[]>;
export declare const asin: OfOne<[]>, acos: OfOne<[]>, atan: OfOne<[]>;
export declare const asinh: OfOne<[]>, acosh: OfOne<[]>, atanh: OfOne<[]>, log10: OfOne<[]>;
/** One axis or several; nothing said: all of them. */
export type Axes = number | readonly number[];
/** From `start` on, f takes in one element after the other. The axes it goes along are gone afterwards. */
export declare const reduce: (f: (all: number, x: number) => number, start: number, x: Real, axes?: Axes) => Real;
export declare const sum: OfOne<[axes?: Axes | undefined]>;
export declare const mean: OfOne<[axes?: Axes | undefined]>;
/** Of nothing at all: -Infinity and Infinity. */
export declare const max: (x: Real, axes?: Axes) => Real, min: (x: Real, axes?: Axes) => Real;
export declare function norm(x: Value, axes?: Axes): Real;
/** Each vector, along the last axis or along those that are given, made 1 long. One that is 0 has no direction: NaN. */
export declare function normalize(x: Value, axes?: Axes): Value;
/** Whether they have one shape and are the same but for the last half of their digits, taken together: Julia's isapprox, with what it starts from. */
export declare function isApprox(a: Value, b: Value, relative?: number): boolean;
