import type { Point, Size } from "./geometry.ts";
/** What is looked at: the middle, and how big it is next to the stage of the game. */
export interface Eye extends Point {
    zoom: number;
}
/** Where the canvas is on the page, in CSS pixels. */
export interface Place {
    left: number;
    top: number;
    width: number;
    height: number;
}
/** From the middle of the stage, y up, past its edge as well. */
export declare const fromMiddle: (client: Point, r: Place, size: Size) => Point;
export declare const inWorld: ({ x, y, zoom }: Eye, p: Point) => Point;
export declare const onPage: ({ x, y, zoom }: Eye, p: Point, r: Place, size: Size) => Point;
/** Screens across, one step at a time: enough to find what is off the stage, and never bigger than in the game. */
export declare const MOST_SCREENS = 4;
/** How many screens are looked at, across. */
export declare const screensOf: ({ zoom }: Eye) => number;
