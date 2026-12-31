import { type Chosen } from "./pictures.ts";
/** `width`, `height`: in pixels. */
interface Shown {
    name: string;
    src: string;
    width: number;
    height: number;
}
/** For pictures from files; at first a pixel is one unit. Also whether to squeeze them. Null: none of them after all. `picture` is what to keep. */
export declare function askPictures(all: readonly Chosen[]): Promise<{
    picture: Blob;
    wide: number;
    pixelated: boolean;
}[] | null>;
/** For a costume that is there already. */
export declare function askSize(p: Shown, now: {
    pixelated: boolean;
    unitsPerPixel: number;
}): Promise<{
    pixelated: boolean;
    unitsPerPixel: number;
} | null>;
export {};
