export declare const STAGE_W = 480;
export declare const STAGE_H = 360;
/** Stage units covered by one costume pixel at size 100. */
export declare const PIXEL = 6;
export type RotationStyle = "left-right" | "all" | "none";
/** What geometry needs to know about a costume. `opaque` is row-major, 1 = opaque; `box` is the tight opaque box in pixels. */
export interface CostumeMask {
    w: number;
    h: number;
    opaque: Uint8Array;
    box: {
        x0: number;
        y0: number;
        x1: number;
        y1: number;
    };
    /** Which way the drawing itself looks. */
    faces: "left" | "right";
}
export interface Pose {
    x: number;
    y: number;
    direction: number;
    size: number;
    rotationStyle: RotationStyle;
}
export interface Bounds {
    left: number;
    right: number;
    bottom: number;
    top: number;
}
export declare function makeMask(w: number, h: number, opaque: Uint8Array, faces: "left" | "right"): CostumeMask;
/**
 * Screen-space transform of a costume: mirror first, then rotate clockwise by `angle` radians.
 * A drawing that looks left is turned round first, so at direction 90 every costume looks right in every rotation style.
 */
export declare function orientation(p: Pose, faces: "left" | "right"): {
    mirror: boolean;
    angle: number;
};
/** Costume pixel coordinates (origin top left) -> stage coordinates. */
export declare function toStage(p: Pose, c: CostumeMask, px: number, py: number): {
    x: number;
    y: number;
};
/** Is there an opaque pixel of this costume at the stage point? */
export declare function hit(p: Pose, c: CostumeMask, x: number, y: number): boolean;
export declare function bounds(p: Pose, c: CostumeMask): Bounds;
export declare function touchesEdge(b: Bounds): boolean;
/** Pixel-level overlap, sampled on the stage grid inside the shared box. */
export declare function overlaps(pa: Pose, a: CostumeMask, pb: Pose, b: CostumeMask): boolean;
/** Keep a corner of the sprite on the stage, so it can always be found again. */
export declare function fence(p: Pose, c: CostumeMask, x: number, y: number): {
    x: number;
    y: number;
};
export declare function wrapDirection(d: number): number;
