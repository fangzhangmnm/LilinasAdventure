import type { LoopRegion } from "./project.ts";
export interface LoopSheetHooks {
    name: string;
    buffer: AudioBuffer;
    /** Null: all of it. */
    loop: () => LoopRegion | null;
    set: (loop: LoopRegion | null) => void;
    /** Play it from a little before it goes back, over and over. Instead of what was heard before. */
    hear: (loop: LoopRegion) => void;
    hush: () => void;
    done: () => void;
}
export declare function loopSheet(h: LoopSheetHooks): void;
