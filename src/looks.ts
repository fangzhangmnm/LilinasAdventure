// How a sprite is shown beyond its pose: see-through, brighter, in other colours, and the short emphases. Only what is seen: where it is and what it touches stays.
// The colours are worked out as in WeebPaint (src/backend/filters/hsb-kernel.ts there, its linear saturation), not by turning HSV as Scratch does: brightness is a
// factor, saturation goes towards or away from the luminance, and turning the hue keeps the luminance. created 2026-12-30 by Claude Code

/** All 0: as the costume is. ghost 0 to 100, brightness and saturation -100 to 100, hue in degrees. stretch -100 to 100: see tallOf. */
export interface Look { ghost: number; brightness: number; saturation: number; hue: number; stretch: number }
export const PLAIN: Readonly<Look> = { ghost: 0, brightness: 0, saturation: 0, hue: 0, stretch: 0 };
/** That many times as high, and as many times less wide: as jelly, it covers as much as before. 100 is twice as high, -100 half. */
export const tallOf = (look: Look): number => 2 ** (look.stretch / 100);
const turn = (hue: number): number => ((Math.round(hue) % 360) + 360) % 360;

/** The pixels, RGBA, in place. */
export function recolour(px: Uint8ClampedArray, { brightness, saturation, hue }: Omit<Look, "ghost" | "stretch">): void {
  const b = 1 + brightness / 100, k = 1 + saturation / 100, a = (turn(hue) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), R = 0.213, G = 0.715, B = 0.072;
  const m = [
    R + c * (1 - R) - s * R, G - c * G - s * G, B - c * B + s * (1 - B),
    R - c * R + s * 0.143, G + c * (1 - G) + s * 0.14, B - c * B - s * 0.283,
    R - c * R - s * (1 - R), G - c * G + s * G, B + c * (1 - B) + s * B,
  ] as const;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    let r = px[i]! * b, g = px[i + 1]! * b, l = px[i + 2]! * b;
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * l;
    r = luma + (r - luma) * k; g = luma + (g - luma) * k; l = luma + (l - luma) * k;
    // the array rounds and clamps
    px[i] = r * m[0] + g * m[1] + l * m[2]; px[i + 1] = r * m[3] + g * m[4] + l * m[5]; px[i + 2] = r * m[6] + g * m[7] + l * m[8];
  }
}

export const EMPHASES = ["flash", "shake", "pop", "hop"] as const;
export type Emphasis = (typeof EMPHASES)[number];
/** `dx`, `dy`: that far off, in units, y up. `size`: that many times as big. `white`: how much of it is white, 0 to 1. */
export interface Offset { dx: number; dy: number; size: number; white: number }
/** `t`: how much of it is over, 0 to 1. At both ends of all but the flash nothing is to be seen of it. */
export function emphasisAt(how: Emphasis, t: number): Offset {
  const still = { dx: 0, dy: 0, size: 1, white: 0 };
  if (!(t >= 0 && t < 1)) return still;
  switch (how) {
    case "flash": return { ...still, white: 1 - t };
    case "shake": return { ...still, dx: 8 * (1 - t) * Math.sin(t * 8 * Math.PI) };
    case "pop": return { ...still, size: 1 + 0.3 * Math.sin(t * Math.PI) };
    case "hop": return { ...still, dy: 24 * Math.sin(t * Math.PI) };
  }
}

export type Picture = HTMLImageElement | HTMLCanvasElement;
/** So many of one picture are kept: a colour that goes round and round is worked out once for each step it stops at, up to here. */
const KEPT = 24;
const made = new WeakMap<Picture, Map<string, HTMLCanvasElement>>();
function kept(pic: HTMLImageElement, key: string, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): Picture {
  const w = pic.naturalWidth, h = pic.naturalHeight;
  if (!w || !h) return pic;
  let all = made.get(pic);
  if (!all) made.set(pic, all = new Map());
  let it = all.get(key);
  if (!it) {
    it = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const g = it.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(pic, 0, 0);
    paint(g, w, h);
    if (all.size >= KEPT) all.delete(all.keys().next().value!);
  } else all.delete(key); // to the end: the one that goes is the one that was not used for longest
  all.set(key, it);
  return it;
}
/** The picture in the colours of this look; itself when there is nothing to change. Whole numbers are enough to see by. */
export function coloured(pic: HTMLImageElement, look: Look): Picture {
  const [brightness, saturation, hue] = [Math.round(look.brightness), Math.round(look.saturation), turn(look.hue)];
  if (!brightness && !saturation && !hue) return pic;
  return kept(pic, `${brightness} ${saturation} ${hue}`, (g, w, h) => { const d = g.getImageData(0, 0, w, h); recolour(d.data, { brightness, saturation, hue }); g.putImageData(d, 0, 0); });
}
/** All of it white, as see-through as it is. */
export const whitened = (pic: HTMLImageElement): Picture => kept(pic, "white", (g, w, h) => { g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); });
