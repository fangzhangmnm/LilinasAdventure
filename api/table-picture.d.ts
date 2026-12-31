import { type CostumeMask } from "./geometry.ts";
import { type Real, type Shape, type Value } from "./tensor/index.ts";
/** RGBA, row by row. */
export interface Dots {
    width: number;
    height: number;
    data: Uint8ClampedArray<ArrayBuffer>;
}
/** `colours`: "phase", white is 0, positive red, negative cyan; or "gray". `decades`: how many powers of ten a logarithmic scale shows; 0: it is linear.
    `most`: what has the full colour, and all above it; null: whatever is the largest. In gray, without it, the least is black and the largest white; with it, 0 is black. */
export interface How {
    colours: "phase" | "gray";
    decades: number;
    most: number | null;
}
export declare const DECADES: readonly [2, 3, 4, 6, 8];
/** In files: "linear", "log4". */
export declare const decadesOf: (scale: unknown) => number;
/** A canvas can be no longer than this everywhere. */
export declare const LONGEST_SIDE = 4096;
/** `parts`: 0 where each place is a dot. Null: that is no picture. A vector stands upright. */
export declare function pictureSize(shape: Shape): {
    width: number;
    height: number;
    parts: 0 | 3 | 4;
} | null;
/** 0 to 1, to 0 to 1. */
export declare const scaled: (r: number, decades: number) => number;
export declare function dotsOf(table: Value, { colours, decades, most }: How): Dots;
/** What a sprite wears while a table is its costume. Worked out when somebody looks, and once: the numbers in a table never change. */
export declare class Painted {
    private readonly table;
    private readonly how;
    private made?;
    private felt?;
    constructor(table: Value, how: How);
    get dots(): Dots;
    /** At size 100 a place is one unit: how large it is, the size of the sprite says. */
    get mask(): CostumeMask;
}
/** Rows, columns and red, green, blue and how opaque; or, in gray, rows and columns of how bright. From 0 to 1, as they are written in the picture (sRGB). */
export declare function tableOf({ width, height, data }: Dots, gray: boolean): Real;
