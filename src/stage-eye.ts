// Where a place on the page is in the world, and back. The page asks and the game asks; both have it from here. created 2026-12-30 by Claude Code, out of stage.ts
import type { Point, Size } from "./geometry.ts";

/** What is looked at: the middle, and how big it is next to the stage of the game. */
export interface Eye extends Point { zoom: number }
/** Where the canvas is on the page, in CSS pixels. */
export interface Place { left: number; top: number; width: number; height: number }

/** From the middle of the stage, y up, past its edge as well. */
export const fromMiddle = (client: Point, r: Place, size: Size): Point => ({ x: ((client.x - r.left) / r.width - 0.5) * size.width, y: (0.5 - (client.y - r.top) / r.height) * size.height });
export const inWorld = ({ x, y, zoom }: Eye, p: Point): Point => ({ x: x + p.x / zoom, y: y + p.y / zoom });
export const onPage = ({ x, y, zoom }: Eye, p: Point, r: Place, size: Size): Point => ({ x: r.left + (((p.x - x) * zoom) / size.width + 0.5) * r.width, y: r.top + (0.5 - ((p.y - y) * zoom) / size.height) * r.height });
/** Screens across, one step at a time: enough to find what is off the stage, and never bigger than in the game. */
export const MOST_SCREENS = 4;
/** How many screens are looked at, across. */
export const screensOf = ({ zoom }: Eye): number => Math.round(1 / zoom);
