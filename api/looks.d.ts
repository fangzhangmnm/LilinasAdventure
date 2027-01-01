import { type Sheet } from "./canvas.ts";
/** All 0: as the costume is. The last four move the pixels about within the picture and mean what they mean in Scratch: pixelate, tenths of a unit that a square is wide;
    mosaic, one more copy each way for every 10; whirl, degrees that the middle is turned; fisheye, -100 or more, the middle swollen or, below 0, shrunk. stretch: see tallOf. */
export interface Look {
    ghost: number;
    brightness: number;
    saturation: number;
    hue: number;
    stretch: number;
    pixelate: number;
    mosaic: number;
    whirl: number;
    fisheye: number;
}
export declare const PLAIN: Readonly<Look>;
export declare const within: (what: keyof Look, v: number) => number;
/** That many times as high, and as many times less wide: as jelly, it covers as much as before. 100 is twice as high, -100 half. */
export declare const tallOf: (look: Look) => number;
type Colours = Pick<Look, "brightness" | "saturation" | "hue">;
/** First times `b`, then `k` times as far from the luminance, then `m`, by rows, then so much of the way to `white`. */
export declare function coloursOf({ brightness, saturation, hue }: Colours): {
    b: number;
    k: number;
    white: number;
    m: readonly [number, number, number, number, number, number, number, number, number];
};
/** The pixels, RGBA, in place. */
export declare function recolour(px: Uint8ClampedArray, look: Colours): void;
type Shape = Pick<Look, "pixelate" | "mosaic" | "whirl" | "fisheye">;
/** The pixels moved about, in an array of its own. `unit`: how many of them are one unit of the stage at size 100. */
export declare function reshape(px: Uint8ClampedArray, w: number, h: number, { pixelate, mosaic, whirl, fisheye }: Shape, unit: number): Uint8ClampedArray;
export declare const EMPHASES: readonly ["flash", "shake", "pop", "hop"];
export type Emphasis = (typeof EMPHASES)[number];
/** `dx`, `dy`: that far off, in units, y up. `size`: that many times as big. `white`: how much of it is white, 0 to 1. */
export interface Offset {
    dx: number;
    dy: number;
    size: number;
    white: number;
}
/** `t`: how much of it is over, 0 to 1. At both ends of all but the flash nothing is to be seen of it. */
export declare function emphasisAt(how: Emphasis, t: number): Offset;
export type Picture = ImageBitmap | Sheet;
/** The picture with this look, all but how see-through it is; itself when there is nothing to change. Whole numbers are enough to see by.
    `unit`: how many of its pixels are one unit at size 100. `white`: all of it white, as see-through as it is. */
export declare function dressed(pic: Picture, look: Look, unit: number, white?: boolean): Picture;
export {};
