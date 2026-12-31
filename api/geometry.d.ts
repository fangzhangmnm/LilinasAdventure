/** Of a stage, in units. */
export interface Size {
    width: number;
    height: number;
}
/** That of Scratch, and of every new project. */
export declare const USUAL_STAGE: Readonly<Size>;
export type RotationStyle = "left-right" | "all" | "none";
/** A convex polygon on a costume, in costume pixels from the top left, y down. `category` is an id: geometry only compares it. */
export interface CollisionShape {
    category: string;
    points: Point[];
}
/** What geometry needs to know about a costume. With `shapes`, those are what can be touched; without any, the opaque pixels are. `opaque` is row-major, 1 = opaque; `box` is the tight opaque box in pixels. */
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
    shapes: readonly CollisionShape[];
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
export declare function makeMask(w: number, h: number, opaque: Uint8Array, unitsPerPixel: number, shapes?: readonly CollisionShape[]): CostumeMask;
/** Which pixels of an RGBA picture count as there. */
export declare function opaqueIn(px: Uint8ClampedArray): Uint8Array;
/** Stage units for one pixel of a picture that says nothing about it. */
export declare const usualUnits: (w: number, h: number) => number;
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
/** Three corners or more, and seen from any side all the other corners lie the same way, off its line. */
export declare function isConvex(points: readonly Point[]): boolean;
/** Is this costume at the stage point? */
export declare const hit: (p: Pose, c: CostumeMask, x: number, y: number, category?: string) => boolean;
/** Around the picture, whatever shapes are on it. */
export declare function bounds(p: Pose, c: CostumeMask): Bounds;
/** What the camera sees. */
export declare const view: (camera: Point, { width, height }: Size) => Bounds;
export declare function touchesEdge(b: Bounds, v: Bounds): boolean;
/** Do they share any area? Shapes against shapes exactly; as soon as a picture is part of it, by looking at points of the stage inside the shared box. */
export declare function overlaps(pa: Pose, a: CostumeMask, pb: Pose, b: CostumeMask, categoryA?: string, categoryB?: string): boolean;
/** From x, y, `length` units far; dx, dy is the way it goes, 1 long, y up. */
export interface Ray {
    x: number;
    y: number;
    dx: number;
    dy: number;
    length: number;
}
/** How far along the ray this costume begins, by the same rule as touching; 0 when the ray begins in it, null when it is not in the way. Brushing past is not in the way; just reaching it is. */
export declare function rayHit(ray: Ray, p: Pose, c: CostumeMask, category?: string): number | null;
/** The straight pieces of outline around the opaque pixels, in costume pixels. For showing what counts when there are no shapes. */
export declare function outline(c: CostumeMask): [Point, Point][];
/** The same shapes on a picture turned round, `w` pixels wide. */
export declare const mirroredShapes: (shapes: readonly CollisionShape[], w: number) => CollisionShape[];
/** Shapes of one costume put on another: the same places around the middle, in stage units. */
export declare function shapesFor(from: CostumeMask, to: CostumeMask): CollisionShape[];
export declare function wrapDirection(d: number): number;
