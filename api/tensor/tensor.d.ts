import { type Cut, type Layout, type Shape } from "./layout.ts";
/** Real numbers along one axis or more. Never written into once it is made. From outside: `fromFlat`, `nested` and the rest make one, `at` and `flat` read it. */
export declare class Tensor implements Layout {
    readonly data: Float64Array;
    readonly shape: Shape;
    readonly strides: readonly number[];
    readonly offset: number;
    constructor(data: Float64Array, { shape, strides, offset }: Layout);
}
export type Real = number | Tensor;
/** re + i im, both of the same shape. `complex` makes one. */
export declare class Complex<R extends Real = Real> {
    readonly re: R;
    readonly im: R;
    constructor(re: R, im: R);
}
export type Value = Real | Complex;
/** One number. */
export type Scalar = number | Complex<number>;
type Stored = Layout & {
    readonly data: Float64Array;
};
export declare const stored: (x: Real) => Stored;
/** With no axes left it is the number itself. */
export declare const real: (data: Float64Array, layout: Layout) => Real;
export declare const packedReal: (data: Float64Array, shape: Shape) => Real;
/** Room for the elements of a new tensor, to be written into before anybody sees it. `made` is what it is then. */
export type Make = (shape: Shape) => Stored;
export declare const made: (room: Stored) => Real;
/** In memory of its own. */
export declare const alone: Make;
/** For the two parts of one complex value: in the same memory, re im re im … Whoever asks first makes it. */
export declare function pair(): readonly [re: Make, im: Make];
/** That memory, once it is full. */
export declare const paired: (data: Float64Array, shape: Shape) => Complex;
/** The elements in order, last axis fastest, in memory of their own. */
export declare function copied(x: Real): Float64Array;
/** What is done to a real value, done to a complex one part by part. This is for another look at the same elements; what makes new ones is `making`. */
export interface OfOne<A extends unknown[] = []> {
    (x: Real, ...rest: A): Real;
    (x: Value, ...rest: A): Value;
}
export declare const linear: <A extends unknown[]>(f: (x: Real, ...rest: A) => Real) => OfOne<A>;
export declare const making: <A extends unknown[]>(f: (make: Make, x: Real, ...rest: A) => Real) => OfOne<A>;
/** The same for several at once: complex as soon as one of them is. */
export declare const makingOfAll: <A extends unknown[]>(f: (make: Make, xs: readonly Real[], ...rest: A) => Real) => (xs: readonly Value[], ...rest: A) => Value;
/** For what is linear in each of two values, such as every kind of product: (a + ib)(c + id), with the parts that are not there left out. */
export interface OfTwo<A extends unknown[] = []> {
    (a: Real, b: Real, ...rest: A): Real;
    (a: Value, b: Value, ...rest: A): Value;
}
export declare function bilinear<A extends unknown[]>(f: (make: Make, a: Real, b: Real, ...rest: A) => Real, minus: (make: Make, a: Real, b: Real) => Real, plus: (make: Make, a: Real, b: Real) => Real): OfTwo<A>;
export declare const isTensor: (x: unknown) => x is Tensor;
export declare const isComplex: (x: unknown) => x is Complex;
export declare const re: (x: Value) => Real;
/** Of a real value: 0 everywhere. */
export declare const im: (x: Value) => Real;
/** re + i im. They stretch to one shape, and stay where they lie: nothing is copied. */
export declare function complex(re: number, im: number): Complex<number>;
export declare function complex(re: Real, im: Real): Complex;
/** The elements one after the other, the last axis fastest. Complex as soon as one of them is. */
export declare function fromFlat(shape: Shape, elements: ArrayLike<Scalar>): Value;
/** A complex one, from two lists of numbers in that order. */
export declare function fromParts(shape: Shape, re: ArrayLike<number>, im: ArrayLike<number>): Complex;
/** One that went to another thread arrives as plain data; this is it again. Anything else stays what it is. */
export declare function revived<V>(x: V): V;
export type Nested = Scalar | readonly Nested[];
/** As it is written in rows: [[1, 2], [3, 4]]. */
export declare function nested(rows: Nested): Value;
/** What f says for each index. */
export declare function tabulate(shape: Shape, f: (...index: number[]) => Scalar): Value;
/** The same everywhere, and it takes the room of one. */
export declare function full(shape: Shape, x: number): Real;
export declare function full(shape: Shape, x: Scalar): Value;
/** A number of its own for every place, asked for one after the other, the last axis fastest. */
export declare function generated(shape: Shape, next: () => number): Real;
/** The same everywhere but in some places. A place that is named twice has what was said last. */
export declare function scattered(shape: Shape, elsewhere: Scalar, places: readonly (readonly [index: readonly number[], x: Scalar])[]): Value;
export declare const identity: (n: number) => Real;
export declare const shapeOf: (x: Value) => Shape;
/** One element, with an index for every axis. */
export declare function at(x: Value, index: readonly number[]): Scalar;
/** All elements in order, the last axis fastest. */
export declare function flat(x: Value): Scalar[];
export declare function rows(x: Value): Nested;
/** The same shape, and the same number in every place: 1 is 1 + 0i, and nothing is stretched. NaN is not even itself. */
export declare function isEqual(a: Value, b: Value): boolean;
/** Whether anybody could tell them apart: the kind, the shape and every number, NaN being itself. */
export declare function isSame(a: Value, b: Value): boolean;
/** The largest absolute value among those that are finite; 0 when there is none. It goes over everything once and copies nothing. */
export declare function largest(x: Value): number;
/** A part of it: see `Cut`. A number takes the axis away, from and count leave it there. */
export declare const slice: OfOne<[cuts: readonly Cut[]]>;
/** Axis d of the answer is axis order[d] of x. */
export declare const permute: OfOne<[order: readonly number[]]>;
/** The last two axes change places. A complex one is not conjugated: that is `adjoint`. */
export declare const transpose: OfOne<[]>;
/** The elements in order, the last axis fastest, put into another shape of the same size. */
export declare const reshape: OfOne<[shape: Shape]>;
/** Repeated along new axes in front, and along those of length 1. */
export declare const stretch: OfOne<[shape: Shape]>;
/** One after the other along an axis they all have. The other axes are equally long. */
export declare const concat: (xs: readonly Value[], axis: number) => Value;
/** Equal shapes, side by side along a new axis. */
export declare function stack(xs: readonly Value[], axis: number): Value;
/** x, but with y in the part that the cuts leave. y stretches to that part. x stays what it was. */
export declare const replaced: (x: Value, cuts: readonly Cut[], y: Value) => Value;
export {};
