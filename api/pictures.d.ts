import { type CostumeMask } from "./geometry.ts";
import { type Costume } from "./project.ts";
import type { Dots } from "./table-picture.ts";
export interface Picture {
    image: HTMLImageElement;
    mask: CostumeMask;
}
/** The largest picture that is taken, in bytes, and what a photo is squeezed to when the person asks for that. Small for now: works are kept as text in a small place. */
export declare const MOST_BYTES = 500000;
export declare function load(c: Costume): Promise<Picture>;
/** The same for the thread of the game. An SVG is drawn anew, as fine as it may be needed. */
export declare function bitmapOf(c: Costume, image: HTMLImageElement): Promise<ImageBitmap>;
/** The same picture looking the other way, with as many pixels, and written the same way where this browser can. */
export declare function turnedRound(c: Costume): Promise<string>;
export declare function pngOf({ width, height, data }: Dots): string;
/** A picture that somebody chose, not yet a costume. */
export interface Chosen {
    name: string;
    file: File;
    img: HTMLImageElement;
    width: number;
    height: number;
}
/** An SVG that no work can have in it. */
export declare class NotTaken extends Error {
}
export declare function open(chosen: File): Promise<Chosen>;
export declare const close: (p: Chosen) => void;
export declare const isVector: (p: Chosen) => boolean;
/** The file as it is; of a kind that is not kept in works, the same picture written anew. */
export declare function untouched(p: Chosen, pixelated: boolean): Promise<Blob>;
/** An SVG stays what it is. Any other is not above MOST_BYTES: with some loss first, and then with fewer pixels until it is. */
export declare function squeezed(p: Chosen): Promise<Blob>;
/** `wide`: in units of the stage, however many pixels are left. */
export declare function costumeOf(name: string, picture: Blob, wide: number, pixelated: boolean): Promise<Costume>;
