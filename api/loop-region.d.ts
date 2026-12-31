import type { LoopRegion } from "./project.ts";
export type End = "from" | "to";
/** Seconds. Nearer than this the ends do not come: it would only buzz. */
export declare const SHORTEST = 0.02;
/** That is the same as none. */
export declare const isAll: ({ from, to }: LoopRegion, duration: number) => boolean;
/** With that end there, or as far that way as it can go. The other one stays. */
export declare function withEnd(r: LoopRegion, end: End, at: number, duration: number): LoopRegion;
/** As much of it as there is; past the end there is nothing to loop, and then it is all of it. */
export declare const inside: ({ from, to }: LoopRegion, duration: number) => LoopRegion;
