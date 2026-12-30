export type Value = number | string | boolean;
/** What it says when it is said, or put into text. */
export declare const textOf: (v: Value) => string;
/** The number this stands for, or null when it is no number at all but words. NaN is what a calculation came to, and stays that. */
export declare function readNumber(v: Value): number | null;
/** A number may be typed as a fraction, 7/7 or -1/10: it stays on the block as typed. Null when this is not one. */
export declare function readFraction(typed: string): {
    text: string;
    value: number;
} | null;
