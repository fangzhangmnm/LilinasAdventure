export type Value = number | string | boolean;
/** The number this stands for, or null when it does not stand for one. Scratch would quietly say 0 there. */
export declare function readNumber(v: Value): number | null;
/** A number may be typed as a fraction, 7/7 or -1/10: it stays on the block as typed. Null when this is not one. */
export declare function readFraction(typed: string): {
    text: string;
    value: number;
} | null;
