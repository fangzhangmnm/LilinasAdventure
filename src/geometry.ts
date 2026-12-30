// Stage geometry: where a costume lands, and what it takes for two of them to touch. Pure, no DOM.
// The world has no edges: x right, y up. The stage is as many units of it as the project says (Size), with the camera in the middle.
// One unit is to the stage what a CSS pixel is to a page; each costume says how many units one of its own pixels covers.
// Direction 90 = right, 0 = up (as in Scratch). Every costume is drawn looking right.
// created 2026-12-25 by Claude Code
import { cos as cosine, sin as sine } from "./exact-math/exact.ts";

/** Of a stage, in units. */
export interface Size { width: number; height: number }
/** That of Scratch, and of every new project. */
export const USUAL_STAGE: Readonly<Size> = { width: 480, height: 360 };

export type RotationStyle = "left-right" | "all" | "none";

/** A convex polygon on a costume, in costume pixels from the top left, y down. `category` is an id: geometry only compares it. */
export interface CollisionShape { category: string; points: Point[] }

/** What geometry needs to know about a costume. With `shapes`, those are what can be touched; without any, the opaque pixels are. `opaque` is row-major, 1 = opaque; `box` is the tight opaque box in pixels. */
export interface CostumeMask {
  w: number;
  h: number;
  opaque: Uint8Array;
  box: { x0: number; y0: number; x1: number; y1: number };
  /** Stage units covered by one costume pixel at size 100. */
  unitsPerPixel: number;
  shapes: readonly CollisionShape[];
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

export function makeMask(w: number, h: number, opaque: Uint8Array, unitsPerPixel: number, shapes: readonly CollisionShape[] = []): CostumeMask {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (opaque[y * w + x]) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
  }
  if (x1 <= x0) { x0 = 0; y0 = 0; x1 = w; y1 = h; }
  return { w, h, opaque, box: { x0, y0, x1, y1 }, unitsPerPixel, shapes };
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

/** Three corners or more, and seen from any side all the other corners lie the same way, off its line. */
export function isConvex(points: readonly Point[]): boolean {
  let way = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!, j = (i + 1) % points.length, b = points[j]!;
    for (let q = 0; q < points.length; q++) if (q !== i && q !== j) {
      const c = points[q]!, side = Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
      if (!side || (way && side !== way)) return false;
      way = side;
    }
  }
  return way !== 0;
}

function inside(points: readonly Point[], x: number, y: number): boolean {
  let way = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!, b = points[(i + 1) % points.length]!, side = Math.sign((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x));
    if (!side) continue;
    if (way && side !== way) return false;
    way = side;
  }
  return true;
}

/** The shapes that count: of one category, or all of them. Null: nothing is drawn on this costume, so the picture itself counts, unless a category is asked for. */
function shapesOf(c: CostumeMask, category?: string): readonly CollisionShape[] | null {
  if (category !== undefined) return c.shapes.filter((s) => s.category === category);
  return c.shapes.length ? c.shapes : null;
}

/** Says of any stage point whether this costume is there. The one rule behind touching, tapping and dragging. */
function probe(p: Pose, c: CostumeMask, category?: string): (x: number, y: number) => boolean {
  const k = pixelSize(p, c), shapes = shapesOf(c, category);
  if (!(k > 0)) return () => false;
  const { mirror, angle } = orientation(p), cos = cosine(angle), sin = sine(angle);
  return (x, y) => {
    const dx = x - p.x, dy = p.y - y; // dy down
    const px = ((dx * cos + dy * sin) * (mirror ? -1 : 1)) / k + c.w / 2, py = (-dx * sin + dy * cos) / k + c.h / 2;
    if (shapes) return shapes.some((s) => inside(s.points, px, py));
    const col = Math.floor(px), row = Math.floor(py);
    return col >= 0 && row >= 0 && col < c.w && row < c.h && c.opaque[row * c.w + col] === 1;
  };
}
/** Is this costume at the stage point? */
export const hit = (p: Pose, c: CostumeMask, x: number, y: number, category?: string): boolean => probe(p, c, category)(x, y);

function around(pts: readonly Point[]): Bounds {
  return {
    left: Math.min(...pts.map((q) => q.x)), right: Math.max(...pts.map((q) => q.x)),
    bottom: Math.min(...pts.map((q) => q.y)), top: Math.max(...pts.map((q) => q.y)),
  };
}
/** Around the picture, whatever shapes are on it. */
export function bounds(p: Pose, c: CostumeMask): Bounds {
  const { x0, y0, x1, y1 } = c.box;
  return around([toStage(p, c, x0, y0), toStage(p, c, x1, y0), toStage(p, c, x0, y1), toStage(p, c, x1, y1)]);
}

/** What the camera sees. */
export const view = (camera: Point, { width, height }: Size): Bounds => ({
  left: camera.x - width / 2, right: camera.x + width / 2, bottom: camera.y - height / 2, top: camera.y + height / 2,
});
export function touchesEdge(b: Bounds, v: Bounds): boolean {
  return b.left < v.left || b.right > v.right || b.bottom < v.bottom || b.top > v.top;
}

/** A side of `a` with all of `b` beyond it. Side by side is apart, and so is what rounding makes of side by side. */
function sideBetween(a: readonly Point[], b: readonly Point[]): boolean {
  for (let i = 0; i < a.length; i++) {
    const s = a[i]!, e = a[(i + 1) % a.length]!, nx = e.y - s.y, ny = s.x - e.x, slack = 1e-9 * (Math.abs(nx) + Math.abs(ny));
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const q of a) { const d = q.x * nx + q.y * ny; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
    for (const q of b) { const d = q.x * nx + q.y * ny; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    if (a1 <= b0 + slack || b1 <= a0 + slack) return true;
  }
  return false;
}

/** Do they share any area? Shapes against shapes exactly; as soon as a picture is part of it, by looking at points of the stage inside the shared box. */
export function overlaps(pa: Pose, a: CostumeMask, pb: Pose, b: CostumeMask, categoryA?: string, categoryB?: string): boolean {
  if (!(pixelSize(pa, a) > 0 && pixelSize(pb, b) > 0)) return false;
  const placed = (p: Pose, c: CostumeMask, category?: string): Point[][] | null => shapesOf(c, category)?.map((s) => s.points.map((q) => toStage(p, c, q.x, q.y))) ?? null;
  const sa = placed(pa, a, categoryA), sb = placed(pb, b, categoryB);
  if (sa && sb) return sa.some((q) => sb.some((r) => !sideBetween(q, r) && !sideBetween(r, q)));
  if (sa?.length === 0 || sb?.length === 0) return false;
  const ba = sa ? around(sa.flat()) : bounds(pa, a), bb = sb ? around(sb.flat()) : bounds(pb, b);
  const left = Math.max(ba.left, bb.left), right = Math.min(ba.right, bb.right);
  const bottom = Math.max(ba.bottom, bb.bottom), top = Math.min(ba.top, bb.top);
  if (left >= right || bottom >= top) return false;
  const step = Math.max(0.5, Math.min(2, Math.min(pixelSize(pa, a), pixelSize(pb, b)) / 2));
  const across = Math.ceil((right - left) / step), up = Math.ceil((top - bottom) / step); // a thin box still gets a row of points
  const inA = probe(pa, a, categoryA), inB = probe(pb, b, categoryB);
  for (let j = 0; j < up; j++) {
    const y = bottom + ((j + 0.5) * (top - bottom)) / up;
    for (let i = 0; i < across; i++) {
      const x = left + ((i + 0.5) * (right - left)) / across;
      if (inA(x, y) && inB(x, y)) return true;
    }
  }
  return false;
}

/** The straight pieces of outline around the opaque pixels, in costume pixels. For showing what counts when there are no shapes. */
export function outline(c: CostumeMask): [Point, Point][] {
  const out: [Point, Point][] = [], at = (x: number, y: number): number => (x >= 0 && y >= 0 && x < c.w && y < c.h ? c.opaque[y * c.w + x]! : 0);
  const walk = (lines: number, length: number, edge: (line: number, i: number) => boolean, put: (line: number, from: number, to: number) => void): void => {
    for (let line = 0; line <= lines; line++) for (let i = 0; i < length; i++) if (edge(line, i)) {
      const from = i;
      while (i < length && edge(line, i)) i++;
      put(line, from, i);
    }
  };
  walk(c.h, c.w, (y, x) => at(x, y - 1) !== at(x, y), (y, from, to) => out.push([{ x: from, y }, { x: to, y }]));
  walk(c.w, c.h, (x, y) => at(x - 1, y) !== at(x, y), (x, from, to) => out.push([{ x, y: from }, { x, y: to }]));
  return out;
}

/** The same shapes on a picture turned round, `w` pixels wide. */
export const mirroredShapes = (shapes: readonly CollisionShape[], w: number): CollisionShape[] => shapes.map((s) => ({ ...s, points: s.points.map((q) => ({ x: w - q.x, y: q.y })) }));
/** Shapes of one costume put on another: the same places around the middle, in stage units. */
export function shapesFor(from: CostumeMask, to: CostumeMask): CollisionShape[] {
  const k = from.unitsPerPixel / to.unitsPerPixel;
  return from.shapes.map((s) => ({ ...s, points: s.points.map((q) => ({ x: (q.x - from.w / 2) * k + to.w / 2, y: (q.y - from.h / 2) * k + to.h / 2 })) }));
}

export function wrapDirection(d: number): number {
  const w = (((d + 180) % 360) + 360) % 360 - 180;
  return w === -180 ? 180 : w;
}
