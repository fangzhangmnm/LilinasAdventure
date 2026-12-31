import { type Value } from "./tensor/index.ts";
export type Colour = readonly [r: number, g: number, b: number];
/** What is no number, and what is not known before it is worked out. */
export declare const NO_NUMBER: Colour, NOT_YET: Colour;
/** `decades`: how many powers of ten a logarithmic scale shows; 0: it is linear. `lock`: what has the full colour, and all above it; null: whatever is the largest. */
export interface Scale {
    readonly decades: number;
    readonly lock: number | null;
}
/** What a logarithmic one shows if nobody says how much (the owner, 2026-12-31). */
export declare const USUAL_DECADES = 4;
/** 0 to 1, to 0 to 1. */
export declare const scaled: (r: number, decades: number) => number;
export declare function colourOf(x: number, y: number, most: number, decades?: number): Colour;
/** Rows and columns as RGBA, a dot for each. */
export declare function dotsOf(part: Value, most: number, decades?: number): {
    width: number;
    height: number;
    data: Uint8ClampedArray<ArrayBuffer>;
};
/** How large it is, and the angle in degrees, from 0 to below 360, i being at 90. 0 has no angle, and what is no number has neither. */
export declare function polarOf(x: number, y: number): {
    size: number;
    angle: number | null;
} | null;
