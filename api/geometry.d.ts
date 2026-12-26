export declare const STAGE_W = 480;
export declare const STAGE_H = 360;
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
    /** Stage units covered by one costume pixel at size 100. */
    unitsPerPixel: number;
}
export interface Point {
    x: number;
    y: number;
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
export declare function makeMask(w: number, h: number, opaque: Uint8Array, unitsPerPixel: number): CostumeMask;
/** A costume with nothing to see on it. */
export declare const isBlank: (c: CostumeMask) => boolean;
/** How a rotation style shows a direction: mirrored, then turned clockwise by `angle` radians. */
export declare function orientation(p: Pose): {
    mirror: boolean;
    angle: number;
};
/** Stage units covered by one costume pixel at this size. */
export declare const pixelSize: (p: Pose, c: CostumeMask) => number;
/** Costume pixel coordinates (origin top left) -> stage coordinates. */
export declare function toStage(p: Pose, c: CostumeMask, px: number, py: number): {
    x: number;
    y: number;
};
/** Is there an opaque pixel of this costume at the stage point? */
export declare function hit(p: Pose, c: CostumeMask, x: number, y: number): boolean;
export declare function bounds(p: Pose, c: CostumeMask): Bounds;
/** What the camera sees. */
export declare const view: (camera: Point) => Bounds;
export declare function touchesEdge(b: Bounds, v: Bounds): boolean;
/** Pixel-level overlap, sampled on the stage grid inside the shared box. */
export declare function overlaps(pa: Pose, a: CostumeMask, pb: Pose, b: CostumeMask): boolean;
export declare function wrapDirection(d: number): number;
