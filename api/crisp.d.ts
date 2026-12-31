import type { Picture } from "./looks.ts";
/** What to draw smoothly for `pic` at `times` its size, in pixels of the screen; null: draw the picture itself, unsmoothed. */
export declare function enlarged(pic: Picture, times: number): Picture | null;
/** Shows the picture at `src` in `img`, at the size styles.css gives it, now and when that changes. */
export declare function showPicture(img: HTMLImageElement, src: string): void;
