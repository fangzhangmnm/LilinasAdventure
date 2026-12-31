// Pictures made of pixels, at any size. Each pixel comes out as wide as the next and stays sharp: first every one becomes a
// block of n × n, with n the least whole number that is enough, and that is shrunk smoothly to the size wanted. Only where two
// blocks meet is a pixel of the screen mixed, and at a whole number of times none is.
// created 2026-12-28 by Claude Code
import type { Picture } from "./looks.ts";

/** From here on a block is so big that one pixel more or less does not show, or the picture is so big that it costs too much. */
const MOST_TIMES = 8, MOST_PIXELS = 4e6;
const made = new WeakMap<Picture, Map<number, HTMLCanvasElement>>();

/** What to draw smoothly for `pic` at `times` its size, in pixels of the screen; null: draw the picture itself, unsmoothed. */
export function enlarged(pic: Picture, times: number): Picture | null {
  const [w, h] = "naturalWidth" in pic ? [pic.naturalWidth, pic.naturalHeight] : [pic.width, pic.height], n = Math.ceil(times - 0.01);
  if (n <= 1) return pic;
  if (!w || !h || n > MOST_TIMES || w * h * n * n > MOST_PIXELS) return null;
  let all = made.get(pic);
  if (!all) made.set(pic, all = new Map());
  let big = all.get(n);
  if (!big) {
    big = Object.assign(document.createElement("canvas"), { width: w * n, height: h * n });
    const g = big.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    g.drawImage(pic, 0, 0, big.width, big.height);
    all.set(n, big);
  }
  return big;
}

// ---- the same on the page ------------------------------------------------------------------------------

/** By address, so that a card that is built again has its picture at once. */
const pics = new Map<string, HTMLImageElement>();
const shown = new WeakMap<HTMLImageElement, string>();
function fit(img: HTMLImageElement): void {
  const src = shown.get(img), pic = src === undefined ? undefined : pics.get(src);
  if (!pic?.naturalWidth) return;
  const c = getComputedStyle(img), px = (...names: string[]): number => names.reduce((sum, q) => sum + parseFloat(c.getPropertyValue(q)), 0);
  const w = px("width") - px("border-left-width", "border-right-width", "padding-left", "padding-right"), h = px("height") - px("border-top-width", "border-bottom-width", "padding-top", "padding-bottom");
  if (!(w > 0 && h > 0)) return; // it is not on the page yet
  const big = enlarged(pic, Math.min(w / pic.naturalWidth, h / pic.naturalHeight) * (devicePixelRatio || 1));
  img.style.imageRendering = big ? "auto" : "pixelated";
  const url = big instanceof HTMLCanvasElement ? addressOf(big) : src!;
  if (img.getAttribute("src") !== url) img.src = url;
}
const addresses = new WeakMap<HTMLCanvasElement, string>();
function addressOf(big: HTMLCanvasElement): string {
  let url = addresses.get(big);
  if (!url) addresses.set(big, url = big.toDataURL("image/png"));
  return url;
}
const rooms = new ResizeObserver((all) => { for (const e of all) fit(e.target as HTMLImageElement); });
/** Shows the picture at `src` in `img`, at the size styles.css gives it, now and when that changes. */
export function showPicture(img: HTMLImageElement, src: string): void {
  if (shown.get(img) === src) return;
  if (!shown.has(img)) { img.dataset.crisp = ""; rooms.observe(img); }
  shown.set(img, src);
  let pic = pics.get(src);
  if (!pic) { pics.set(src, pic = new Image()); pic.src = src; }
  img.src = src;
  if (pic.naturalWidth) fit(img); else pic.addEventListener("load", () => fit(img), { once: true });
}
// zooming the page changes the pixels of the screen and not the room
addEventListener("resize", () => { for (const img of document.querySelectorAll<HTMLImageElement>("img[data-crisp]")) fit(img); });
