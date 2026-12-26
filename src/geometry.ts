// Stage geometry: where a costume's opaque pixels land. Pure, no DOM.
// The world has no edges: x right, y up. The stage is the 480 x 360 units of it that the camera looks at.
// One unit is to the stage what a CSS pixel is to a page; each costume says how many units one of its own pixels covers.
// Direction 90 = right, 0 = up (as in Scratch). Every costume is drawn looking right.
// created 2026-12-25 by Claude Code
import { cos as cosine, sin as sine } from "./exact-math/exact.ts";

export const STAGE_W = 480;
export const STAGE_H = 360;

export type RotationStyle = "left-right" | "all" | "none";

/** What geometry needs to know about a costume. `opaque` is row-major, 1 = opaque; `box` is the tight opaque box in pixels. */
export interface CostumeMask {
  w: number;
  h: number;
  opaque: Uint8Array;
  box: { x0: number; y0: number; x1: number; y1: number };
  /** Stage units covered by one costume pixel at size 100. */
  unitsPerPixel: number;
}

export interface Point { x: number; y: number }

export interface Pose {
  x: number;
  y: number;
  direction: number;
  size: number;
  rotationStyle: RotationStyle;
}

export interface Bounds { left: number; right: number; bottom: number; top: number }

export function makeMask(w: number, h: number, opaque: Uint8Array, unitsPerPixel: number): CostumeMask {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (opaque[y * w + x]) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
  }
  if (x1 <= x0) { x0 = 0; y0 = 0; x1 = w; y1 = h; }
  return { w, h, opaque, box: { x0, y0, x1, y1 }, unitsPerPixel };
}

/** A costume with nothing to see on it. */
export const isBlank = (c: CostumeMask): boolean => !c.opaque.includes(1);

/** How a rotation style shows a direction: mirrored, then turned clockwise by `angle` radians. */
export function orientation(p: Pose): { mirror: boolean; angle: number } {
  if (p.rotationStyle === "all") return { mirror: false, angle: ((p.direction - 90) * Math.PI) / 180 };
  return { mirror: p.rotationStyle === "left-right" && p.direction < 0, angle: 0 };
}

/** Stage units covered by one costume pixel at this size. */
export const pixelSize = (p: Pose, c: CostumeMask): number => (c.unitsPerPixel * p.size) / 100;

/** Costume pixel coordinates (origin top left) -> stage coordinates. */
export function toStage(p: Pose, c: CostumeMask, px: number, py: number): { x: number; y: number } {
  const k = pixelSize(p, c);
  const { mirror, angle } = orientation(p);
  const u = (px - c.w / 2) * k * (mirror ? -1 : 1);
  const v = (py - c.h / 2) * k; // down
  const cos = cosine(angle), sin = sine(angle);
  return { x: p.x + u * cos - v * sin, y: p.y - (u * sin + v * cos) };
}

/** Is there an opaque pixel of this costume at the stage point? */
export function hit(p: Pose, c: CostumeMask, x: number, y: number): boolean {
  const k = pixelSize(p, c);
  if (!(k > 0)) return false;
  const { mirror, angle } = orientation(p);
  const dx = x - p.x, dy = p.y - y; // dy down
  const cos = cosine(angle), sin = sine(angle);
  const u = (dx * cos + dy * sin) * (mirror ? -1 : 1);
  const v = -dx * sin + dy * cos;
  const px = Math.floor(u / k + c.w / 2), py = Math.floor(v / k + c.h / 2);
  return px >= 0 && py >= 0 && px < c.w && py < c.h && c.opaque[py * c.w + px] === 1;
}

export function bounds(p: Pose, c: CostumeMask): Bounds {
  const { x0, y0, x1, y1 } = c.box;
  const pts = [toStage(p, c, x0, y0), toStage(p, c, x1, y0), toStage(p, c, x0, y1), toStage(p, c, x1, y1)];
  return {
    left: Math.min(...pts.map((q) => q.x)), right: Math.max(...pts.map((q) => q.x)),
    bottom: Math.min(...pts.map((q) => q.y)), top: Math.max(...pts.map((q) => q.y)),
  };
}

/** What the camera sees. */
export const view = (camera: Point): Bounds => ({
  left: camera.x - STAGE_W / 2, right: camera.x + STAGE_W / 2, bottom: camera.y - STAGE_H / 2, top: camera.y + STAGE_H / 2,
});
export function touchesEdge(b: Bounds, v: Bounds): boolean {
  return b.left < v.left || b.right > v.right || b.bottom < v.bottom || b.top > v.top;
}

/** Pixel-level overlap, sampled on the stage grid inside the shared box. */
export function overlaps(pa: Pose, a: CostumeMask, pb: Pose, b: CostumeMask): boolean {
  const ba = bounds(pa, a), bb = bounds(pb, b);
  const left = Math.max(ba.left, bb.left), right = Math.min(ba.right, bb.right);
  const bottom = Math.max(ba.bottom, bb.bottom), top = Math.min(ba.top, bb.top);
  if (left >= right || bottom >= top) return false;
  const step = Math.max(0.5, Math.min(2, Math.min(pixelSize(pa, a), pixelSize(pb, b)) / 2));
  for (let y = bottom + step / 2; y < top; y += step)
    for (let x = left + step / 2; x < right; x += step)
      if (hit(pa, a, x, y) && hit(pb, b, x, y)) return true;
  return false;
}

export function wrapDirection(d: number): number {
  const w = (((d + 180) % 360) + 360) % 360 - 180;
  return w === -180 ? 180 : w;
}
