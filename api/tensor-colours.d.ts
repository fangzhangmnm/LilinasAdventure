import { type Value } from "./tensor/index.ts";
export type Colour = readonly [r: number, g: number, b: number];
/** What is no number, and what is not known before it is worked out. */
export declare const NO_NUMBER: Colour, NOT_YET: Colour;
export declare function colourOf(x: number, y: number, most: number): Colour;
/** Rows and columns as RGBA, a dot for each. */
export declare function dotsOf(part: Value, most: number): {
    width: number;
    height: number;
    data: Uint8ClampedArray<ArrayBuffer>;
};
