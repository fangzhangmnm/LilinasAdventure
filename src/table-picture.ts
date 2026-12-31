// A table of numbers as a picture, a dot for each place, and the dots of a picture as a table. Pure: no page, no canvas.
// Rows and columns get a colour for each number; rows, columns and 3 or 4 parts are red, green, blue and how opaque, each from 0 to 1, as they are, as in pyplot. The first row is on top.
// What the owner chose: ai-docs/workorders/pixels.md; the colours of numbers: tensor-colours.ts. created 2026-12-31 by Claude Code
import { type CostumeMask, makeMask, opaqueIn } from "./geometry.ts";
import { type Real, type Shape, type Value, copied, generated, im, isComplex, largest, re, shapeOf } from "./tensor/index.ts";
import { colourOf } from "./tensor-colours.ts";

/** RGBA, row by row. */
export interface Dots { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> }
/** `colours`: "phase", white is 0, positive red, negative cyan; or "gray". `decades`: how many powers of ten a logarithmic scale shows; 0: it is linear.
    `most`: what has the full colour, and all above it; null: whatever is the largest. In gray, without it, the least is black and the largest white; with it, 0 is black. */
export interface How { colours: "phase" | "gray"; decades: number; most: number | null }
export const DECADES = [2, 3, 4, 6, 8] as const;
/** In files: "linear", "log4". */
export const decadesOf = (scale: unknown): number => DECADES.find((d) => scale === `log${d}`) ?? 0;
/** A canvas can be no longer than this everywhere. */
export const LONGEST_SIDE = 4096;

/** `parts`: 0 where each place is a dot. Null: that is no picture. A vector stands upright. */
export function pictureSize(shape: Shape): { width: number; height: number; parts: 0 | 3 | 4 } | null {
  const [height, width = 1, parts] = shape;
  if (!height || !width || shape.length > 3) return null;
  return parts === undefined ? { width, height, parts: 0 } : parts === 3 || parts === 4 ? { width, height, parts } : null;
}
/** 0 to 1, to 0 to 1. */
export const scaled = (r: number, decades: number): number => (decades ? Math.log10(1 + (10 ** decades - 1) * r) / decades : r);
const within = (x: number): number => Math.min(1, Math.max(0, x));

export function dotsOf(table: Value, { colours, decades, most }: How): Dots {
  const { width, height, parts } = pictureSize(shapeOf(table))!, x = copied(re(table)), y = isComplex(table) ? copied(im(table)) : null, data = new Uint8ClampedArray(4 * width * height);
  // what is no number stays see-through
  if (parts) {
    for (let i = 0, o = 0; i < x.length; i += parts, o += 4) {
      const a = parts === 4 ? x[i + 3]! : 1;
      if (Number.isNaN(x[i]! + x[i + 1]! + x[i + 2]! + a)) continue;
      for (let k = 0; k < 3; k++) data[o + k] = 255 * within(x[i + k]!);
      data[o + 3] = 255 * within(a);
    }
  } else if (colours === "gray") {
    const v = y ? x.map((a, i) => Math.hypot(a, y[i]!)) : x;
    let low = most === null ? Infinity : 0, high = most ?? -Infinity;
    if (most === null) for (const a of v) if (Number.isFinite(a)) { if (a < low) low = a; if (a > high) high = a; }
    for (let i = 0; i < v.length; i++) {
      const a = v[i]!;
      if (Number.isNaN(a)) continue;
      const share = a === Infinity ? 1 : a === -Infinity || !(high > low) ? 0 : within((a - low) / (high - low));
      data.fill(Math.round(255 * scaled(share, decades)), 4 * i, 4 * i + 3);
      data[4 * i + 3] = 255;
    }
  } else {
    const top = most ?? largest(table);
    for (let i = 0; i < x.length; i++) {
      const a = x[i]!, b = y ? y[i]! : 0;
      if (Number.isNaN(a) || Number.isNaN(b)) continue;
      const r = decades && top > 0 ? Math.min(1, Math.hypot(a, b) / top) : 0, k = r > 0 && r < 1 ? scaled(r, decades) / r : 1; // the angle stays
      data.set(colourOf(a * k, b * k, top), 4 * i);
      data[4 * i + 3] = 255;
    }
  }
  return { width, height, data };
}

/** What a sprite wears while a table is its costume. Worked out when somebody looks, and once: the numbers in a table never change. */
export class Painted {
  private readonly table: Value;
  private readonly how: How;
  private made?: Dots;
  private felt?: CostumeMask;
  constructor(table: Value, how: How) { this.table = table; this.how = how; }
  get dots(): Dots { return this.made ??= dotsOf(this.table, this.how); }
  /** At size 100 a place is one unit: how large it is, the size of the sprite says. */
  get mask(): CostumeMask { const { width, height, data } = this.dots; return this.felt ??= makeMask(width, height, opaqueIn(data), 1); }
}

/** Rows, columns and red, green, blue and how opaque; or, in gray, rows and columns of how bright. From 0 to 1, as they are written in the picture (sRGB). */
export function tableOf({ width, height, data }: Dots, gray: boolean): Real {
  let i = 0;
  if (!gray) return generated([height, width, 4], () => data[i++]! / 255);
  return generated([height, width], () => { const o = 4 * i++; return (0.2126 * data[o]! + 0.7152 * data[o + 1]! + 0.0722 * data[o + 2]!) / 255; });
}
