/** What to draw smoothly for `pic` at `times` its size, in pixels of the screen; null: draw the picture itself, unsmoothed. */
export declare function enlarged(pic: HTMLImageElement, times: number): HTMLImageElement | HTMLCanvasElement | null;
/** Shows the picture at `src` in `img`, at the size styles.css gives it, now and when that changes. */
export declare function showPicture(img: HTMLImageElement, src: string): void;
