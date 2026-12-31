// The colour of a number in a picture of many: white is 0; the hue is the angle, positive real red, i a quarter further round, negative real cyan; the further from white, the larger, up to `most`.
// As the owner chose it (ai-docs/talk/20261230-tensor-ux.md, "把相位和模长分开选"). Only for looking at. How strong it is goes with the size, or with its logarithm. The one place that turns a
// number into a colour: results, tables that are written and costumes made of a table all ask here.
// created 2026-12-31 by Claude Code
import { type Value, copied, im, isComplex, re, shapeOf } from "./tensor/index.ts";

export type Colour = readonly [r: number, g: number, b: number];
/** What is no number, and what is not known before it is worked out. */
export const NO_NUMBER: Colour = [70, 74, 84], NOT_YET: Colour = [186, 190, 200];
/** `decades`: how many powers of ten a logarithmic scale shows; 0: it is linear. `lock`: what has the full colour, and all above it; null: whatever is the largest. */
export interface Scale { readonly decades: number; readonly lock: number | null }
/** What a logarithmic one shows if nobody says how much (the owner, 2026-12-31). */
export const USUAL_DECADES = 4;
/** 0 to 1, to 0 to 1. */
export const scaled = (r: number, decades: number): number => (decades ? Math.log10(1 + (10 ** decades - 1) * r) / decades : r);
export function colourOf(x: number, y: number, most: number, decades = 0): Colour {
  if (Number.isNaN(x) || Number.isNaN(y)) return NO_NUMBER;
  const size = Math.hypot(x, y);
  if (size === 0 || !(most > 0)) return size === Infinity ? colourOf(Math.sign(x), Math.sign(y), 1) : [255, 255, 255];
  const s = scaled(Math.min(1, size / most), decades), h = ((Math.atan2(y, x) * 3) / Math.PI + 6) % 6; // sixths of a turn
  /** As HSV with full value has it: 0 to 1. */
  const part = (n: number): number => { const k = (n + h) % 6; return 1 - s * Math.max(0, Math.min(1, k, 4 - k)); };
  return [part(5), part(3), part(1)].map((v) => Math.round(255 * v)) as unknown as Colour;
}
/** Rows and columns as RGBA, a dot for each. */
export function dotsOf(part: Value, most: number, decades = 0): { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> } {
  const [height = 1, width = 1] = shapeOf(part), x = copied(re(part)), y = isComplex(part) ? copied(im(part)) : null, data = new Uint8ClampedArray(4 * width * height);
  for (let i = 0; i < x.length; i++) data.set([...colourOf(x[i]!, y ? y[i]! : 0, most, decades), 255], 4 * i);
  return { width, height, data };
}
/** How large it is, and the angle in degrees, from 0 to below 360, i being at 90. 0 has no angle, and what is no number has neither. */
export function polarOf(x: number, y: number): { size: number; angle: number | null } | null {
  const size = Math.hypot(x, y);
  return Number.isNaN(x) || Number.isNaN(y) ? null : { size, angle: size === 0 ? null : ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360 };
}
