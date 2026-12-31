import { type Complex, type Scalar, type Tensor } from "./tensor/index.ts";
/** A complex number, or numbers along axes: a vector, a matrix. Plain numbers are never one of these. */
export type Many = Tensor | Complex;
export type Value = number | string | boolean | Many;
export declare const isMany: (v: Value) => v is Many;
/** It has axes, so it does not go where one number is asked for. */
export declare const hasAxes: (v: Value) => v is Many;
/** One of many as it stands in its place: that all of them are complex is said elsewhere. */
export declare const elementText: (x: Scalar) => string;
/** Where there is little room for it. */
export declare const shortElement: (x: Scalar) => string;
/** As it can be typed again, to the last digit. */
export declare const typedElement: (x: Scalar) => string;
/** All its digits, to be read. */
export declare const exactElement: (x: Scalar) => string;
export declare const sizeText: (shape: readonly number[]) => string;
/** Where there is room for a few letters only. */
export declare function glance(v: Value): string;
/** What it says when it is said, or put into text. */
export declare const textOf: (v: Value) => string;
/** Where in a text another one begins, in letters (code points), the first being 1; 0: nowhere. Capitals matter, and nothing at all is at the very beginning: as in Python. */
export declare const findText: (text: string, what: string) => number;
export declare const countText: (text: string, what: string) => number;
export declare const replaceText: (text: string, what: string, by: string) => string;
/** The number this stands for, or null when it is no number at all but words, or more than one real number. NaN is what a calculation came to, and stays that. */
export declare function readNumber(v: Value): number | null;
/** A number may be typed as a fraction, 7/7 or -1/10: it stays on the block as typed. Null when this is not one. */
export declare function readFraction(typed: string): {
    text: string;
    value: number;
} | null;
/** A complex number as it is typed: i, -i, 2i, 1+2i. Null when this is not one; without an i it is an ordinary number. */
export declare function readComplex(typed: string): {
    text: string;
    value: Complex<number>;
} | null;
/** What somebody typed where only a number goes, as the block keeps it: a fraction and a complex number stay as they were typed. Null when it is none. */
export declare const typedNumber: (typed: string) => number | string | null;
/** What a block with a number typed into it is worth. */
export declare const writtenNumber: (kept: unknown) => Scalar;
/** What somebody typed where numbers and words both go: 50 and 7/7 are numbers, 007 and the rest are words. What a block hands over is what it is, and does
    not come through here. */
export declare const readTyped: (typed: string) => Value;
/** As == in Julia: words are never a number, capitals count, true is 1 and false is 0, NaN is not even itself. Of many numbers the
    shape has to be the same as well, and nothing is stretched for it. */
export declare const isEqual: (a: Value, b: Value) => boolean;
export declare const numeric: (v: number | boolean | Many) => number | Many;
/** As < and > in Julia: below 0 when a goes first, above 0 when b does. Words go letter by letter by code point, so capitals come before small letters and
    "10" before "9". NaN when one of them is NaN: then none goes first. Null when one is words and the other is not, or when one is more than a real number: those cannot be put in order. */
export declare function order(a: Value, b: Value): number | null;
/** Rows of numbers as a spreadsheet, a program or this app writes them. Null where one of them is none, and which. */
export declare function readRows(text: string): {
    rows: (number | string)[][];
} | {
    odd: string;
};
