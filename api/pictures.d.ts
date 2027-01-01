import { type CostumeMask } from "./geometry.ts";
import { type Costume } from "./project.ts";
import { type Dots } from "./table-picture.ts";
import type { PictureValue } from "./values.ts";
export interface Picture {
    image: HTMLImageElement;
    mask: CostumeMask;
}
/** The largest picture that is taken, in bytes, and what a photo is squeezed to when the person asks for that. Small for now: works are kept as text in a small place. */
export declare const MOST_BYTES = 500000;
export declare function load(c: Costume): Promise<Picture>;
/** The same for the thread of the game. An SVG is drawn anew, as fine as it may be needed. */
export declare function bitmapOf(c: Costume, image: HTMLImageElement): Promise<ImageBitmap>;
/** The same picture looking the other way, with as many pixels. */
export declare function turnedRound(c: Costume): Promise<string>;
/** Somebody asked for a kind that this browser cannot write, and it became another. */
export declare const instead: {
    say: (_asked: string, _got: string) => void;
};
/** What kind that is, and how large. */
export declare const nameOfKind: (type: string) => string;
export declare const aboutImage: (address: string) => {
    kind: string;
    size: number;
};
/** A picture as it goes into a file. One that came out of a file is written as it stood there, and any other once, however often it is saved: as it was asked for, or else by what it is. */
export declare function imageOf(p: PictureValue): string;
/** One that was read from a file, with its dots. */
export declare function decoded(p: PictureValue): Promise<PictureValue>;
/** As it is sent to somebody who may not know WebP, as what runs on one's own machine often does not: JPEG, or PNG where something of it can be seen through. As it was asked for, if it was. */
export declare function sentAs(p: PictureValue): string;
/** Whatever picture is there. */
export declare function dotsFrom(address: string): Promise<Dots>;
/** A picture that somebody chose, not yet a costume. */
export interface Chosen {
    name: string;
    file: File;
    img: HTMLImageElement;
    width: number;
    height: number;
    notes: string[];
}
export declare function open(file: File): Promise<Chosen>;
export declare const close: (p: Chosen) => void;
export declare const isVector: (p: Chosen) => boolean;
/** The file as it is; of a kind that is not kept in works, the same picture written anew. */
export declare function untouched(p: Chosen, pixelated: boolean): Promise<Blob>;
/** An SVG stays what it is. Any other is not above MOST_BYTES: with some loss first, and then with fewer pixels until it is. */
export declare function squeezed(p: Chosen): Promise<Blob>;
/** `wide`: in units of the stage, however many pixels are left. */
export declare function costumeOf(name: string, picture: Blob, wide: number, pixelated: boolean): Promise<Costume>;
