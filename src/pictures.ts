// Pictures: from a file or a costume to pixels, and back to an embedded picture.
// What the owner chose about sizes: ai-docs/workorders/pixels.md, 第 7 刀. created 2026-12-25 by Claude Code
import { type CostumeMask, makeMask, opaqueIn } from "./geometry.ts";
import { type Costume, IMAGE_TYPES } from "./project.ts";
import { T } from "./strings.ts";
import { SVG_TYPE, fineness, isSvg, mirroredSvg, readSvg, srcOf } from "./svg.ts";
import type { Dots } from "./table-picture.ts";

export interface Picture { image: HTMLImageElement; mask: CostumeMask }

/** A canvas can be no bigger than this on an iPad. */
const MOST_PIXELS = 16e6;
/** The largest picture that is taken, in bytes, and what a photo is squeezed to when the person asks for that. Small for now: works are kept as text in a small place. */
export const MOST_BYTES = 5e5;

async function decode(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  if (!img.naturalWidth || !img.naturalHeight) throw new Error("the picture has no size");
  return img;
}
function paint(img: HTMLImageElement, w: number, h: number, mirror = false): CanvasRenderingContext2D {
  const g = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  if (mirror) { g.translate(w, 0); g.scale(-1, 1); }
  g.drawImage(img, 0, 0, w, h);
  return g;
}
/** Read a strip at a time, so that it can be bigger than a canvas. */
function opaquePixels(img: HTMLImageElement, w: number, h: number): Uint8Array {
  const all = new Uint8Array(w * h), rows = Math.min(h, Math.max(1, Math.floor(1e6 / w)));
  const g = Object.assign(document.createElement("canvas"), { width: w, height: rows }).getContext("2d", { willReadFrequently: true })!;
  for (let y = 0; y < h; y += rows) {
    const n = Math.min(rows, h - y);
    g.clearRect(0, 0, w, rows);
    g.drawImage(img, 0, -y);
    all.set(opaqueIn(g.getImageData(0, 0, w, n).data), y * w);
  }
  return all;
}

export async function load(c: Costume): Promise<Picture> {
  const image = await decode(srcOf(c.image)), w = image.naturalWidth, h = image.naturalHeight;
  return { image, mask: makeMask(w, h, opaquePixels(image, w, h), c.unitsPerPixel, c.shapes, c.pixelated) };
}

/** The same for the thread of the game. An SVG is drawn anew, as fine as it may be needed. */
export async function bitmapOf(c: Costume, image: HTMLImageElement): Promise<ImageBitmap> {
  if (!isSvg(c.image)) return createImageBitmap(image);
  const width = image.naturalWidth, height = image.naturalHeight, k = fineness({ width, height }, c.unitsPerPixel, c.pixelated);
  return createImageBitmap(paint(image, Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k))).canvas);
}

const typeOf = (address: string): string => /^data:([^;,]+)/.exec(address)?.[1] ?? "";
/** The same picture looking the other way, with as many pixels, and written the same way where this browser can. */
export async function turnedRound(c: Costume): Promise<string> {
  if (isSvg(c.image)) return mirroredSvg(c.image);
  const img = await decode(c.image);
  return paint(img, img.naturalWidth, img.naturalHeight, true).canvas.toDataURL(c.pixelated ? "image/png" : typeOf(c.image), 0.92);
}

export function pngOf({ width, height, data }: Dots): string {
  const g = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d")!;
  g.putImageData(new ImageData(data, width, height), 0, 0);
  return g.canvas.toDataURL("image/png");
}

/** A picture that somebody chose, not yet a costume. */
export interface Chosen { name: string; file: File; img: HTMLImageElement; width: number; height: number }
/** Without what stands in front of the <svg>, and with what is only an abbreviation there written out. */
async function sourceOf(file: File): Promise<File> {
  const text = new XMLSerializer().serializeToString(new DOMParser().parseFromString(await file.text(), SVG_TYPE).documentElement), size = readSvg(text);
  if (typeof size === "string") throw new NotTaken(size);
  return new File([text], file.name, { type: SVG_TYPE });
}
/** An SVG that no work can have in it. */
export class NotTaken extends Error {}
export async function open(chosen: File): Promise<Chosen> {
  const file = chosen.type === SVG_TYPE || /\.svg$/i.test(chosen.name) ? await sourceOf(chosen) : chosen;
  if (file.type === SVG_TYPE) {
    const img = await decode(srcOf(await file.text()));
    return { name: file.name.replace(/\.[^.]*$/, "") || T.starter.picture, file, img, width: img.naturalWidth, height: img.naturalHeight };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await decode(url);
    return { name: file.name.replace(/\.[^.]*$/, "") || T.starter.picture, file, img, width: img.naturalWidth, height: img.naturalHeight };
  } catch (e) { URL.revokeObjectURL(url); throw e; }
}
export const close = (p: Chosen): void => URL.revokeObjectURL(p.img.src);

const blobOf = (g: CanvasRenderingContext2D, type: string, quality?: number): Promise<Blob> =>
  new Promise((done, failed) => g.canvas.toBlob((b) => (b ? done(b) : failed(new Error("the picture cannot be written"))), type, quality));
/** How to write a drawing with some loss: JPEG has nothing see-through, and where there is no WebP this comes out as a PNG. */
function lossy(p: Chosen, g: CanvasRenderingContext2D): string {
  if (p.file.type === "image/jpeg") return "image/jpeg";
  const { data } = g.getImageData(0, 0, g.canvas.width, g.canvas.height);
  for (let i = 3; i < data.length; i += 4) if (data[i]! < 255) return "image/webp";
  return "image/jpeg";
}
/** As large as it is, or as large as a canvas can be. */
const whole = ({ width, height }: Chosen): number => Math.min(1, Math.sqrt(MOST_PIXELS / (width * height)));
const scaledTo = (p: Chosen, k: number): CanvasRenderingContext2D => paint(p.img, Math.max(1, Math.floor(p.width * k)), Math.max(1, Math.floor(p.height * k)));

export const isVector = (p: Chosen): boolean => p.file.type === SVG_TYPE;
/** The file as it is; of a kind that is not kept in works, the same picture written anew. */
export async function untouched(p: Chosen, pixelated: boolean): Promise<Blob> {
  if (isVector(p) || (IMAGE_TYPES as readonly string[]).includes(p.file.type)) return p.file;
  const g = scaledTo(p, whole(p)), type = pixelated ? "image/png" : lossy(p, g);
  return blobOf(g, type === "image/webp" ? "image/png" : type, 0.92);
}
/** An SVG stays what it is. Any other is not above MOST_BYTES: with some loss first, and then with fewer pixels until it is. */
export async function squeezed(p: Chosen): Promise<Blob> {
  const same = await untouched(p, false);
  if (isVector(p) || same.size <= MOST_BYTES) return same;
  for (let k = whole(p); ;) {
    const g = scaledTo(p, k), b = await blobOf(g, lossy(p, g), 0.85);
    if (b.size <= MOST_BYTES || Math.max(g.canvas.width, g.canvas.height) === 1) return b;
    k *= Math.min(0.9, Math.max(0.3, 0.95 * Math.sqrt(MOST_BYTES / b.size)));
  }
}

const addressOf = (b: Blob): Promise<string> => new Promise((done, failed) => {
  const r = new FileReader();
  r.onload = () => done(r.result as string); r.onerror = () => failed(r.error);
  r.readAsDataURL(b);
});
/** `wide`: in units of the stage, however many pixels are left. */
export async function costumeOf(name: string, picture: Blob, wide: number, pixelated: boolean): Promise<Costume> {
  const image = picture.type === SVG_TYPE ? await picture.text() : await addressOf(picture), { naturalWidth } = await decode(srcOf(image));
  return { id: crypto.randomUUID(), name, image, pixelated, unitsPerPixel: wide / naturalWidth, shapes: [] };
}
