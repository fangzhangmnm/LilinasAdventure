import { type Camera, type Point, type Size } from "./geometry.ts";
/** Where the canvas is on the page, in CSS pixels. */
export interface Place {
    left: number;
    top: number;
    width: number;
    height: number;
}
/** From the middle of the stage, y up, past its edge as well. */
export declare const fromMiddle: (client: Point, r: Place, size: Size) => Point;
export declare function onPage(camera: Camera, p: Point, r: Place, size: Size): Point;
