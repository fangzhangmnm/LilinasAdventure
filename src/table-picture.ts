// A table of numbers as a picture, a dot for each place, and the dots of a picture as a table. Pure: no page, no canvas.
// Rows and columns get a colour for each number; rows, columns and 3 or 4 parts are red, green, blue and how opaque, each from 0 to 1, as they are, as in pyplot. The first row is on top.
// What the owner chose: ai-docs/workorders/pixels.md; the colours of numbers: tensor-colours.ts. created 2026-12-31 by Claude Code
import { type CostumeMask, makeMask, opaqueIn } from "./geometry.ts";
import { newId } from "./ids.ts";
import { type Real, type Shape, type Value, copied, generated, im, isComplex, largest, re, shapeOf } from "./tensor/index.ts";
import { colourOf, scaled } from "./tensor-colours.ts";
import type { PictureValue } from "./values.ts";

export { scaled };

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
      data.set(colourOf(a, b, top, decades), 4 * i);
      data[4 * i + 3] = 255;
    }
  }
  return { width, height, data };
}

/** A picture by itself. Without more it is one of a table: a place is a dot, and at size 100 one unit of the stage. How large it is, the size of the sprite says. */
export const pictured = (dots: Dots, pixelated = true, unitsPerPixel = 1): PictureValue => ({ picture: newId(), pixelated, unitsPerPixel, dots });
const felt = new WeakMap<Dots, CostumeMask>();
/** Where there is something of it, for whoever wears it. Worked out once. */
export function maskOf({ dots, pixelated, unitsPerPixel }: PictureValue): CostumeMask {
  let it = felt.get(dots!);
  if (!it) felt.set(dots!, it = makeMask(dots!.width, dots!.height, opaqueIn(dots!.data), unitsPerPixel, [], pixelated));
  return it;
}

/** Rows, columns and red, green, blue and how opaque; or, in gray, rows and columns of how bright. From 0 to 1, as they are written in the picture (sRGB). */
export function tableOf({ width, height, data }: Dots, gray: boolean): Real {
  let i = 0;
  if (!gray) return generated([height, width, 4], () => data[i++]! / 255);
  return generated([height, width], () => { const o = 4 * i++; return (0.2126 * data[o]! + 0.7152 * data[o + 1]! + 0.0722 * data[o + 2]!) / 255; });
}
const clear = new WeakMap<Dots, boolean>();
/** Whether anything behind it can be seen through it. */
export function seeThrough(dots: Dots): boolean {
  let it = clear.get(dots);
  if (it === undefined) clear.set(dots, it = dots.data.some((x, i) => i % 4 === 3 && x < 255));
  return it;
}
const read = new WeakMap<Dots, [colour?: Real, gray?: Real]>();
/** The same, each of the two worked out once. */
export function pixelsOf(dots: Dots, gray: boolean): Real {
  let both = read.get(dots);
  if (!both) read.set(dots, both = []);
  return both[gray ? 1 : 0] ??= tableOf(dots, gray);
}
