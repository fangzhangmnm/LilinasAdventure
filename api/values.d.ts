export type Value = number | string | boolean;
/** What it says when it is said, or put into text. */
export declare const textOf: (v: Value) => string;
/** Where in a text another one begins, in letters (code points), the first being 1; 0: nowhere. Capitals matter, and nothing at all is at the very beginning: as in Python. */
export declare const findText: (text: string, what: string) => number;
export declare const countText: (text: string, what: string) => number;
export declare const replaceText: (text: string, what: string, by: string) => string;
/** The number this stands for, or null when it is no number at all but words. NaN is what a calculation came to, and stays that. */
export declare function readNumber(v: Value): number | null;
/** A number may be typed as a fraction, 7/7 or -1/10: it stays on the block as typed. Null when this is not one. */
export declare function readFraction(typed: string): {
    text: string;
    value: number;
} | null;
/** What somebody typed where numbers and words both go: 50 and 7/7 are numbers, 007 and the rest are words. What a block hands over is what it is, and does
    not come through here. */
export declare const readTyped: (typed: string) => Value;
/** As == in Julia: words are never a number, capitals count, true is 1 and false is 0, NaN is not even itself. */
export declare const isEqual: (a: Value, b: Value) => boolean;
/** As < and > in Julia: below 0 when a goes first, above 0 when b does. Words go letter by letter by code point, so capitals come before small letters and
    "10" before "9". NaN when one of them is NaN: then none goes first. Null when one is words and the other is not: those cannot be put in order. */
export declare function order(a: Value, b: Value): number | null;
