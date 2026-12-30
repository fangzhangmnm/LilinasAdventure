import type { Point } from "./geometry.ts";
/** x right, y down. */
export interface Box extends Point {
    w: number;
    h: number;
}
export interface Packing {
    /** Left between two that are side by side, and between one and the next under it. */
    gapX: number;
    gapY: number;
    /** So little apart on the left, or at the top, still counts as lined up. */
    nearX: number;
    nearY: number;
}
/** Where each of them goes. The corner of all of them together, top left, stays where it is. */
export declare function pack(boxes: readonly Box[], { gapX, gapY, nearX, nearY }: Packing): Point[];
