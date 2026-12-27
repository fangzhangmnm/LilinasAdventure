/** The film's size does not follow the size of the stage on screen: a recorder does not survive a canvas that changes size. */
export declare const FILM_W = 960, FILM_H = 720;
export interface Film {
    blob: Blob;
    ending: "mp4" | "webm";
    seconds: number;
}
export interface Recording {
    canvas: HTMLCanvasElement;
    stop: () => void;
    /** performance.now() at the start. */
    from: number;
    /** Also when the browser stops by itself. Rejects when nothing was recorded. */
    done: Promise<Film>;
}
export declare function filmKind(): string | null;
/** Every drawing on `canvas` is a frame of the film; `draw` makes the first. `sound` is null when this device gives none. */
export declare function record(kind: string, sound: MediaStream | null, draw: (canvas: HTMLCanvasElement) => void): Recording;
