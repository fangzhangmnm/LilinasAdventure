export declare const SVG_TYPE = "image/svg+xml";
/** The mask has a place for each pixel, however short the source is. */
export declare const LONGEST_SVG = 4096;
export declare const isSvg: (image: string) => boolean;
export interface SvgSize {
    width: number;
    height: number;
}
/** What is wrong with it, or how large it is: its width and height when both are in pixels, otherwise those of its viewBox, in whole pixels. Browsers do not agree on the size of one that says neither. */
export declare function readSvg(text: string): SvgSize | string;
/** The address of a costume's picture, for the page. An SVG is told its size, so that every browser has the same. */
export declare function srcOf(image: string): string;
/** Looking the other way, still an SVG: all that is in it goes into one group. */
export declare function mirroredSvg(text: string): string;
/** Pixels of the bitmap for one of the SVG. Smooth, it is drawn finer than its own size, for a stage that fills a screen; pixelated, its own pixels are what is seen. */
export declare function fineness({ width, height }: SvgSize, unitsPerPixel: number, pixelated: boolean): number;
