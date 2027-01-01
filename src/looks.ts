// How a sprite is shown beyond its pose: see-through, brighter, in other colours, and the short emphases. Only what is seen: where it is and what it touches stays.
// The colours are worked out as in WeebPaint (src/backend/filters/hsb-kernel.ts there, its linear saturation), not by turning HSV as Scratch does: brightness is a
// factor up to twice as bright and from there on goes to white, saturation goes towards or away from the luminance, and turning the hue keeps the luminance. created 2026-12-30 by Claude Code
import { type Pen, type Sheet, newSheet } from "./canvas.ts";

/** All 0: as the costume is. The last four move the pixels about within the picture and mean what they mean in Scratch: pixelate, tenths of a unit that a square is wide;
    mosaic, one more copy each way for every 10; whirl, degrees that the middle is turned; fisheye, -100 or more, the middle swollen or, below 0, shrunk. stretch: see tallOf. */
export interface Look { ghost: number; brightness: number; saturation: number; hue: number; stretch: number; pixelate: number; mosaic: number; whirl: number; fisheye: number }
export const PLAIN: Readonly<Look> = { ghost: 0, brightness: 0, saturation: 0, hue: 0, stretch: 0, pixelate: 0, mosaic: 0, whirl: 0, fisheye: 0 };
/** Least and most of each; a hue goes round. */
const BOUNDS: Readonly<Record<Exclude<keyof Look, "hue">, readonly [number, number]>> = {
  ghost: [0, 100], brightness: [-100, 200], saturation: [-100, 100], stretch: [-100, 100], pixelate: [0, Infinity], mosaic: [0, Infinity], whirl: [-Infinity, Infinity], fisheye: [-100, Infinity],
};
export const within = (what: keyof Look, v: number): number => (what === "hue" ? ((v % 360) + 360) % 360 : Math.min(BOUNDS[what][1], Math.max(BOUNDS[what][0], v)));
/** That many times as high, and as many times less wide: as jelly, it covers as much as before. 100 is twice as high, -100 half. */
export const tallOf = (look: Look): number => 2 ** (look.stretch / 100);
const turn = (hue: number): number => ((Math.round(hue) % 360) + 360) % 360;

type Colours = Pick<Look, "brightness" | "saturation" | "hue">;
/** First times `b`, then `k` times as far from the luminance, then `m`, by rows, then so much of the way to `white`. */
export function coloursOf({ brightness, saturation, hue }: Colours): { b: number; k: number; white: number; m: readonly [number, number, number, number, number, number, number, number, number] } {
  const b = 1 + Math.min(100, brightness) / 100, white = Math.max(0, brightness - 100) / 100, k = 1 + saturation / 100, a = (turn(hue) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), R = 0.213, G = 0.715, B = 0.072;
  const m = [
    R + c * (1 - R) - s * R, G - c * G - s * G, B - c * B + s * (1 - B),
    R - c * R + s * 0.143, G + c * (1 - G) + s * 0.14, B - c * B - s * 0.283,
    R - c * R - s * (1 - R), G - c * G + s * G, B + c * (1 - B) + s * B,
  ] as const;
  return { b, k, white, m };
}
/** The pixels, RGBA, in place. */
export function recolour(px: Uint8ClampedArray, look: Colours): void {
  const { b, k, white, m } = coloursOf(look);
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    let r = px[i]! * b, g = px[i + 1]! * b, l = px[i + 2]! * b;
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * l;
    r = luma + (r - luma) * k; g = luma + (g - luma) * k; l = luma + (l - luma) * k;
    // the array rounds and clamps
    px[i] = r * m[0] + g * m[1] + l * m[2]; px[i + 1] = r * m[3] + g * m[4] + l * m[5]; px[i + 2] = r * m[6] + g * m[7] + l * m[8];
    if (white) for (let j = i; j < i + 3; j++) px[j] = px[j]! + (255 - px[j]!) * white;
  }
}

type Shape = Pick<Look, "pixelate" | "mosaic" | "whirl" | "fisheye">;
/** The middle colour of the rectangle from x0, y0 to x1, y1, each pixel counted by how much of it is there to see. */
function middle(px: Uint8ClampedArray, w: number, x0: number, y0: number, x1: number, y1: number, to: Uint8ClampedArray, at: number): void {
  let r = 0, g = 0, b = 0, a = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4, q = px[i + 3]!; r += px[i]! * q; g += px[i + 1]! * q; b += px[i + 2]! * q; a += q; }
  if (a) { to[at] = r / a; to[at + 1] = g / a; to[at + 2] = b / a; to[at + 3] = a / ((x1 - x0) * (y1 - y0)); }
}
/** The pixels moved about, in an array of its own. `unit`: how many of them are one unit of the stage at size 100. */
export function reshape(px: Uint8ClampedArray, w: number, h: number, { pixelate, mosaic, whirl, fisheye }: Shape, unit: number): Uint8ClampedArray {
  let now = px;
  if (whirl || fisheye) {
    const to = new Uint8ClampedArray(px.length), power = 1 + fisheye / 100, turned = (whirl * Math.PI) / 180;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      // from the middle, 1 at the edges; where the colour of this pixel comes from
      const u = ((x + 0.5) / w) * 2 - 1, v = ((y + 0.5) / h) * 2 - 1, far = Math.sqrt(u * u + v * v), a = turned * Math.max(0, 1 - far) ** 2, c = Math.cos(a), s = Math.sin(a);
      const k = far > 0 && far < 1 ? far ** (power - 1) : 1, p = (u * c + v * s) * k, q = (v * c - u * s) * k;
      const sx = Math.floor(((p + 1) / 2) * w), sy = Math.floor(((q + 1) / 2) * h);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      const i = (y * w + x) * 4, j = (sy * w + sx) * 4;
      to[i] = now[j]!; to[i + 1] = now[j + 1]!; to[i + 2] = now[j + 2]!; to[i + 3] = now[j + 3]!;
    }
    now = to;
  }
  const side = (pixelate / 10) * unit;
  if (side > 1) {
    const to = new Uint8ClampedArray(px.length), one = new Uint8ClampedArray(4);
    // the squares are laid from the middle, so that the picture stays where it is while they grow
    const cuts = (n: number): number[] => { const all = [0]; for (let i = Math.ceil(-n / 2 / side - 0.5); ; i++) { const at = Math.round(n / 2 + (i + 0.5) * side); if (at >= n) break; if (at > all.at(-1)!) all.push(at); } return [...all, n]; };
    const xs = cuts(w), ys = cuts(h);
    for (let r = 1; r < ys.length; r++) for (let c = 1; c < xs.length; c++) {
      one.fill(0); middle(now, w, xs[c - 1]!, ys[r - 1]!, xs[c]!, ys[r]!, one, 0);
      for (let y = ys[r - 1]!; y < ys[r]!; y++) for (let x = xs[c - 1]!; x < xs[c]!; x++) to.set(one, (y * w + x) * 4);
    }
    now = to;
  }
  const times = Math.round((mosaic + 10) / 10);
  if (times > 1) {
    const to = new Uint8ClampedArray(px.length);
    const from = (i: number, n: number): [number, number] => { const at = (i * times) % n; return [at, Math.min(n, at + times)]; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [x0, x1] = from(x, w), [y0, y1] = from(y, h); middle(now, w, x0, y0, x1, y1, to, (y * w + x) * 4); }
    now = to;
  }
  return now;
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

export type Picture = ImageBitmap | Sheet;
/** So many of one picture are kept: a colour that goes round and round is worked out once for each step it stops at, up to here. */
const KEPT = 24;
/** Of a large picture fewer, so that together they have no more pixels than this. */
const KEPT_PIXELS = 24e6;
const made = new WeakMap<Picture, Map<string, Sheet>>();
function kept(pic: Picture, key: string, paint: (g: Pen, w: number, h: number) => void): Picture {
  const w = pic.width, h = pic.height;
  if (!w || !h) return pic;
  let all = made.get(pic);
  if (!all) made.set(pic, all = new Map());
  let it = all.get(key);
  if (!it) {
    const { sheet, pen } = newSheet(w, h, { willReadFrequently: true });
    pen.drawImage(pic, 0, 0);
    paint(pen, w, h);
    it = sheet;
    if (all.size >= Math.min(KEPT, Math.max(2, KEPT_PIXELS / (w * h)))) all.delete(all.keys().next().value!);
  } else all.delete(key); // to the end: the one that goes is the one that was not used for longest
  all.set(key, it);
  return it;
}
/** The picture with this look, all but how see-through it is; itself when there is nothing to change. Whole numbers are enough to see by.
    `unit`: how many of its pixels are one unit at size 100. `white`: all of it white, as see-through as it is. */
export function dressed(pic: Picture, look: Look, unit: number, white = false): Picture {
  const [brightness, saturation, hue] = white ? [0, 0, 0] : [Math.round(look.brightness), Math.round(look.saturation), turn(look.hue)];
  const shape: Shape = { pixelate: Math.round(look.pixelate), mosaic: Math.round(look.mosaic / 10) * 10, whirl: Math.round(look.whirl), fisheye: Math.round(look.fisheye) };
  const colours = brightness || saturation || hue, moved = shape.pixelate || shape.mosaic || shape.whirl || shape.fisheye;
  if (!white && !colours && !moved) return pic;
  return kept(pic, [white, brightness, saturation, hue, ...Object.values(shape), moved ? unit : 0].join(" "), (g, w, h) => {
    if (colours || moved) {
      const d = g.getImageData(0, 0, w, h);
      if (colours) recolour(d.data, { brightness, saturation, hue });
      if (moved) d.data.set(reshape(d.data, w, h, shape, unit));
      g.putImageData(d, 0, 0);
    }
    if (white) { g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); }
  });
}
