// Stage geometry: where a costume's opaque pixels land on the stage. Pure, no DOM.
// Stage units: origin in the middle, x right, y up, 480 x 360. Direction 90 = right, 0 = up (as in Scratch).
// created 2026-12-25 by Claude Code

export const STAGE_W = 480;
export const STAGE_H = 360;
/** Stage units covered by one costume pixel at size 100. */
export const PIXEL = 3;

export type RotationStyle = "left-right" | "all" | "none";

/** What geometry needs to know about a costume. `opaque` is row-major, 1 = opaque; `box` is the tight opaque box in pixels. */
export interface CostumeMask {
  w: number;
  h: number;
  opaque: Uint8Array;
  box: { x0: number; y0: number; x1: number; y1: number };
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

export interface Bounds { left: number; right: number; bottom: number; top: number }

export function makeMask(w: number, h: number, opaque: Uint8Array, faces: "left" | "right"): CostumeMask {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (opaque[y * w + x]) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
  }
  if (x1 <= x0) { x0 = 0; y0 = 0; x1 = w; y1 = h; }
  return { w, h, opaque, box: { x0, y0, x1, y1 }, faces };
}

/**
 * Screen-space transform of a costume: mirror first, then rotate clockwise by `angle` radians.
 * A drawing that looks left is turned round first, so at direction 90 every costume looks right in every rotation style.
 */
export function orientation(p: Pose, faces: "left" | "right"): { mirror: boolean; angle: number } {
  const turned = faces === "left";
  if (p.rotationStyle === "none") return { mirror: turned, angle: 0 };
  if (p.rotationStyle === "all") return { mirror: turned, angle: ((p.direction - 90) * Math.PI) / 180 };
  return { mirror: turned !== (p.direction < 0), angle: 0 };
}

/** Costume pixel coordinates (origin top left) -> stage coordinates. */
export function toStage(p: Pose, c: CostumeMask, px: number, py: number): { x: number; y: number } {
  const k = (PIXEL * p.size) / 100;
  const { mirror, angle } = orientation(p, c.faces);
  const u = (px - c.w / 2) * k * (mirror ? -1 : 1);
  const v = (py - c.h / 2) * k; // down
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return { x: p.x + u * cos - v * sin, y: p.y - (u * sin + v * cos) };
}

/** Is there an opaque pixel of this costume at the stage point? */
export function hit(p: Pose, c: CostumeMask, x: number, y: number): boolean {
  const k = (PIXEL * p.size) / 100;
  if (!(k > 0)) return false;
  const { mirror, angle } = orientation(p, c.faces);
  const dx = x - p.x, dy = p.y - y; // dy down
  const cos = Math.cos(angle), sin = Math.sin(angle);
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

export function touchesEdge(b: Bounds): boolean {
  return b.left < -STAGE_W / 2 || b.right > STAGE_W / 2 || b.bottom < -STAGE_H / 2 || b.top > STAGE_H / 2;
}

/** Pixel-level overlap, sampled on the stage grid inside the shared box. */
export function overlaps(pa: Pose, a: CostumeMask, pb: Pose, b: CostumeMask): boolean {
  const ba = bounds(pa, a), bb = bounds(pb, b);
  const left = Math.max(ba.left, bb.left), right = Math.min(ba.right, bb.right);
  const bottom = Math.max(ba.bottom, bb.bottom), top = Math.min(ba.top, bb.top);
  if (left >= right || bottom >= top) return false;
  const step = Math.max(0.5, Math.min(2, (PIXEL * Math.min(pa.size, pb.size)) / 100 / 2));
  for (let y = bottom + step / 2; y < top; y += step)
    for (let x = left + step / 2; x < right; x += step)
      if (hit(pa, a, x, y) && hit(pb, b, x, y)) return true;
  return false;
}

/** Keep a corner of the sprite on the stage, so it can always be found again. */
export function fence(p: Pose, c: CostumeMask, x: number, y: number): { x: number; y: number } {
  const b = bounds({ ...p, x: 0, y: 0 }, c);
  const keep = 16;
  const kx = Math.min(keep, (b.right - b.left) / 2), ky = Math.min(keep, (b.top - b.bottom) / 2);
  return {
    x: Math.min(STAGE_W / 2 - kx - b.left, Math.max(-STAGE_W / 2 + kx - b.right, x)),
    y: Math.min(STAGE_H / 2 - ky - b.bottom, Math.max(-STAGE_H / 2 + ky - b.top, y)),
  };
}

export function wrapDirection(d: number): number {
  const w = (((d + 180) % 360) + 360) % 360 - 180;
  return w === -180 ? 180 : w;
}
