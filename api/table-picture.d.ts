import { type CostumeMask } from "./geometry.ts";
import { type Real, type Shape, type Value } from "./tensor/index.ts";
import { scaled } from "./tensor-colours.ts";
import type { PictureValue } from "./values.ts";
export { scaled };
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
export declare function dotsOf(table: Value, { colours, decades, most }: How): Dots;
/** A picture by itself. Without more it is one of a table: a place is a dot, and at size 100 one unit of the stage. How large it is, the size of the sprite says. */
export declare const pictured: (dots: Dots, pixelated?: boolean, unitsPerPixel?: number) => PictureValue;
/** Where there is something of it, for whoever wears it. Worked out once. */
export declare function maskOf({ dots, pixelated, unitsPerPixel }: PictureValue): CostumeMask;
/** Rows, columns and red, green, blue and how opaque; or, in gray, rows and columns of how bright. From 0 to 1, as they are written in the picture (sRGB). */
export declare function tableOf({ width, height, data }: Dots, gray: boolean): Real;
/** Whether anything behind it can be seen through it. */
export declare function seeThrough(dots: Dots): boolean;
/** The same, each of the two worked out once. */
export declare function pixelsOf(dots: Dots, gray: boolean): Real;
