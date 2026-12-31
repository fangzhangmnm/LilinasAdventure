// The colour of a number in a picture of many: white is 0; the hue is the angle, positive real red, i a quarter further round, negative real cyan; the further from white, the larger, up to `most`.
// As the owner chose it (ai-docs/talk/20261230-tensor-ux.md, "把相位和模长分开选"). Only for looking at. The scale is linear; another one, and one scale for several, is tensor.md, 9.
// created 2026-12-31 by Claude Code
import { type Value, copied, im, isComplex, re, shapeOf } from "./tensor/index.ts";

export type Colour = readonly [r: number, g: number, b: number];
/** What is no number, and what is not known before it is worked out. */
export const NO_NUMBER: Colour = [70, 74, 84], NOT_YET: Colour = [186, 190, 200];
export function colourOf(x: number, y: number, most: number): Colour {
  if (Number.isNaN(x) || Number.isNaN(y)) return NO_NUMBER;
  const size = Math.hypot(x, y);
  if (size === 0 || !(most > 0)) return size === Infinity ? colourOf(Math.sign(x), Math.sign(y), 1) : [255, 255, 255];
  const s = Math.min(1, size / most), h = ((Math.atan2(y, x) * 3) / Math.PI + 6) % 6; // sixths of a turn
  /** As HSV with full value has it: 0 to 1. */
  const part = (n: number): number => { const k = (n + h) % 6; return 1 - s * Math.max(0, Math.min(1, k, 4 - k)); };
  return [part(5), part(3), part(1)].map((v) => Math.round(255 * v)) as unknown as Colour;
}
/** Rows and columns as RGBA, a dot for each. */
export function dotsOf(part: Value, most: number): { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> } {
  const [height = 1, width = 1] = shapeOf(part), x = copied(re(part)), y = isComplex(part) ? copied(im(part)) : null, data = new Uint8ClampedArray(4 * width * height);
  for (let i = 0; i < x.length; i++) data.set([...colourOf(x[i]!, y ? y[i]! : 0, most), 255], 4 * i);
  return { width, height, data };
}
