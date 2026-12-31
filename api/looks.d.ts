/** All 0: as the costume is. ghost 0 to 100, brightness and saturation -100 to 100, hue in degrees. stretch -100 to 100: see tallOf. */
export interface Look {
    ghost: number;
    brightness: number;
    saturation: number;
    hue: number;
    stretch: number;
}
export declare const PLAIN: Readonly<Look>;
/** That many times as high, and as many times less wide: as jelly, it covers as much as before. 100 is twice as high, -100 half. */
export declare const tallOf: (look: Look) => number;
/** The pixels, RGBA, in place. */
export declare function recolour(px: Uint8ClampedArray, { brightness, saturation, hue }: Omit<Look, "ghost" | "stretch">): void;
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
export type Picture = HTMLImageElement | HTMLCanvasElement;
/** The picture in the colours of this look; itself when there is nothing to change. Whole numbers are enough to see by. */
export declare function coloured(pic: HTMLImageElement, look: Look): Picture;
/** All of it white, as see-through as it is. */
export declare const whitened: (pic: HTMLImageElement) => Picture;
