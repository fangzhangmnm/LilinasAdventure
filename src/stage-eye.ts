// Where a place on the page is in the world, and back. The page asks and the game asks; both have it from here. created 2026-12-30 by Claude Code, out of stage.ts
import { type Camera, type Point, type Size, toScreen } from "./geometry.ts";

/** Where the canvas is on the page, in CSS pixels. */
export interface Place { left: number; top: number; width: number; height: number }

/** From the middle of the stage, y up, past its edge as well. */
export const fromMiddle = (client: Point, r: Place, size: Size): Point => ({ x: ((client.x - r.left) / r.width - 0.5) * size.width, y: (0.5 - (client.y - r.top) / r.height) * size.height });
export function onPage(camera: Camera, p: Point, r: Place, size: Size): Point {
  const { x, y } = toScreen(camera, p);
  return { x: r.left + (x / size.width + 0.5) * r.width, y: r.top + (0.5 - y / size.height) * r.height };
}
