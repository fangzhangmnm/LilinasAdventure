import { type Sheet } from "./canvas.ts";
/** What to draw smoothly for `pic` at `times` its size, in pixels of the screen; null: draw the picture itself, unsmoothed. */
export declare function enlarged<P extends HTMLImageElement | ImageBitmap | Sheet>(pic: P, times: number): P | Sheet | null;
