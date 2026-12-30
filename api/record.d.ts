import type { Size } from "./geometry.ts";
/** The film's size does not follow the size of the stage on screen: a recorder does not survive a canvas that changes size. 720 lines on the shorter side, and
    no more than 1280 on the longer one. Even numbers, H.264 takes no others. */
export declare function filmSize({ width, height }: Size): Size;
/** Of a GIF: 480 on the longer side. */
export declare function gifSize({ width, height }: Size): Size;
export interface Film {
    blob: Blob;
    ending: "mp4" | "webm";
    seconds: number;
}
export interface Recording {
    canvas: HTMLCanvasElement;
    /** Of the project when it began. */
    stage: Size;
    stop: () => void;
    /** performance.now() at the start. */
    from: number;
    /** Also when the browser stops by itself. Rejects when nothing was recorded. */
    done: Promise<Film>;
}
export declare function filmKind(): string | null;
/** Every drawing on `canvas` is a frame of the film; `draw` makes the first. `sound` is null when this device gives none. */
export declare function record(kind: string, sound: MediaStream | null, stage: Size, draw: (canvas: HTMLCanvasElement) => void): Recording;
