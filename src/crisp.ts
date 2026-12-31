// Pictures made of pixels, at any size. Each pixel comes out as wide as the next and stays sharp: first every one becomes a
// block of n × n, with n the least whole number that is enough, and that is shrunk smoothly to the size wanted. Only where two
// blocks meet is a pixel of the screen mixed, and at a whole number of times none is.
// created 2026-12-28 by Claude Code
import { type Sheet, newSheet } from "./canvas.ts";

/** From here on a block is so big that one pixel more or less does not show, or the picture is so big that it costs too much. */
const MOST_TIMES = 8, MOST_PIXELS = 4e6;
const made = new WeakMap<object, Map<number, Sheet>>();

/** What to draw smoothly for `pic` at `times` its size, in pixels of the screen; null: draw the picture itself, unsmoothed. */
export function enlarged<P extends HTMLImageElement | ImageBitmap | Sheet>(pic: P, times: number): P | Sheet | null {
  const [w, h] = "naturalWidth" in pic ? [pic.naturalWidth, pic.naturalHeight] : [pic.width, pic.height], n = Math.ceil(times - 0.01);
  if (n <= 1) return pic;
  if (!w || !h || n > MOST_TIMES || w * h * n * n > MOST_PIXELS) return null;
  let all = made.get(pic);
  if (!all) made.set(pic, all = new Map());
  let big = all.get(n);
  if (!big) {
    const { sheet, pen } = newSheet(w * n, h * n);
    pen.imageSmoothingEnabled = false;
    let dots: P | Sheet = pic;
    if ("naturalWidth" in pic) { const own = newSheet(w, h); own.pen.drawImage(pic, 0, 0, w, h); dots = own.sheet; } // an SVG would come out smooth
    pen.drawImage(dots, 0, 0, w * n, h * n);
    all.set(n, big = sheet);
  }
  return big;
}
