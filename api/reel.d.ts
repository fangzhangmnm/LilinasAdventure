export interface Reel {
    /** `rgba` has a buffer of its own. A picture is left out when the device cannot keep up, or when the reel is full. */
    add: (rgba: Uint8ClampedArray | Uint8Array, at: number) => void;
    /** No more pictures; everything taken in can be read once this is done. */
    end: () => Promise<void>;
    /** Set when it ran full or broke: the pictures stop here (milliseconds). */
    readonly stoppedAt: number | null;
    readonly bytes: number;
    /** From the start, as often as wanted. */
    read: () => AsyncGenerator<{
        at: number;
        rgba: Uint8Array<ArrayBuffer>;
    }>;
}
/** Null when this browser has no CompressionStream. */
export declare function createReel(width: number, height: number, most: number): Reel | null;
