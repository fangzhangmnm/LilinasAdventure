// Small pictures made of pixels, each of which must come out as big as the next: a pixel of the picture is a whole number of
// pixels of the screen. The room for the picture stays as styles.css says; what is over goes around it, as padding.
// created 2026-12-28 by Claude Code
function fit(img: HTMLImageElement): void {
  const { naturalWidth: w, naturalHeight: h } = img, dpr = devicePixelRatio || 1, r = img.getBoundingClientRect(), c = getComputedStyle(img);
  // not clientWidth, which is rounded: a border may be 1.6 wide
  const W = r.width - parseFloat(c.borderLeftWidth) - parseFloat(c.borderRightWidth), H = r.height - parseFloat(c.borderTopWidth) - parseFloat(c.borderBottomWidth);
  if (!w || !h || !(W > 0) || !(H > 0)) return;
  const k = Math.floor(Math.min(W / w, H / h) * dpr + 0.01);
  // a picture finer than the room for it is shrunk to fill it, as object-fit says
  img.style.padding = k < 1 ? "0" : `${(H - (h * k) / dpr) / 2}px ${(W - (w * k) / dpr) / 2}px`;
}
const rooms = new ResizeObserver((all) => { for (const e of all) fit(e.target as HTMLImageElement); });
/** From now on: whatever is put in it, wherever it is put. */
export function crisp(img: HTMLImageElement): HTMLImageElement {
  img.dataset.crisp = "";
  img.addEventListener("load", () => fit(img));
  rooms.observe(img, { box: "border-box" });
  return img;
}
// zooming the page changes the pixels of the screen and not the room
addEventListener("resize", () => { for (const img of document.querySelectorAll<HTMLImageElement>("img[data-crisp]")) fit(img); });
