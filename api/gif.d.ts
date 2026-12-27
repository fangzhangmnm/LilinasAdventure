/** `rgba` has a buffer of its own; `at` is in milliseconds from the start. */
export interface Picture {
    at: number;
    rgba: Uint8Array;
}
export interface GifOptions {
    width: number;
    height: number;
    /** At most this many pictures a second; what stands still takes no picture at all. */
    fps: number;
    /** Milliseconds. Pictures from here on are left out, and the last one stays until here. */
    length: number;
    /** One more is used for "as before". Small pictures and small files want few. */
    colours?: number;
    progress?: (done: number) => void;
    signal?: AbortSignal;
}
/** `read` is called twice, each time from the start: once for the colours, once for the pictures. */
export declare function toGif(read: () => AsyncIterable<Picture>, o: GifOptions): Promise<Uint8Array<ArrayBuffer>>;
