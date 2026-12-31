// The same as crisp.ts for a picture on the page: it is sharp at whatever size styles.css gives it. created 2026-12-30 by Claude Code, out of crisp.ts
import { enlarged } from "./crisp.ts";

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
/** Shows the picture at `src` in `img`, at the size styles.css gives it, now and when that changes. What is not pixel art the browser does by itself. */
export function showPicture(img: HTMLImageElement, src: string, pixelated = true): void {
  if (!pixelated) {
    if (shown.delete(img)) { rooms.unobserve(img); delete img.dataset.crisp; }
    img.style.imageRendering = "auto";
    if (img.getAttribute("src") !== src) img.src = src;
    return;
  }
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
