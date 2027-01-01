// Pictures: from a file or a costume to pixels, and back to an embedded picture.
// What the owner chose about sizes: ai-docs/workorders/pixels.md, 第 7 刀. created 2026-12-25 by Claude Code
import { type CostumeMask, makeMask, opaqueIn } from "./geometry.ts";
import { type Costume, IMAGE_TYPES } from "./project.ts";
import { T } from "./strings.ts";
import { SVG_TYPE, fineness, isSvg, mirroredSvg, srcOf } from "./svg.ts";
import { completed } from "./svg-file.ts";
import { type Dots, seeThrough } from "./table-picture.ts";
import type { PictureValue } from "./values.ts";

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
/** The kinds to write a picture in, the first that this browser can (the owner, 2026-12-31): one that is pixelated or has to stay exact as PNG; any other as WebP, which is the smallest.
    Where there is no WebP a canvas gives a PNG without a word: then JPEG, if there is nothing to see through. */
function kindsFor(g: CanvasRenderingContext2D, exact: boolean): string[] {
  if (exact) return ["image/png"];
  return ["image/webp", seeThrough({ width: g.canvas.width, height: g.canvas.height, data: g.getImageData(0, 0, g.canvas.width, g.canvas.height).data as Dots["data"] }) ? "image/png" : "image/jpeg"];
}
function addressIn(g: CanvasRenderingContext2D, kinds: readonly string[], quality: number): string {
  for (const kind of kinds) { const address = g.canvas.toDataURL(kind, quality); if (typeOf(address) === kind) return address; }
  throw new Error("the picture cannot be written");
}
/** The same picture looking the other way, with as many pixels. */
export async function turnedRound(c: Costume): Promise<string> {
  if (isSvg(c.image)) return mirroredSvg(c.image);
  const img = await decode(c.image), g = paint(img, img.naturalWidth, img.naturalHeight, true);
  return addressIn(g, kindsFor(g, c.pixelated || typeOf(c.image) === "image/png"), 0.92);
}

/** How good the pictures are that lose something. */
const QUALITY = 0.85;
const drawn = ({ width, height, data }: Dots): CanvasRenderingContext2D => {
  const g = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d", { willReadFrequently: true })!;
  g.putImageData(new ImageData(data, width, height), 0, 0);
  return g;
};
const written = new WeakMap<PictureValue, string>();
/** Somebody asked for a kind that this browser cannot write, and it became another. */
export const instead = { say: (_asked: string, _got: string): void => {} };
/** What kind that is, and how large. */
export const nameOfKind = (type: string): string => ({ "image/png": "PNG", "image/jpeg": "JPEG", "image/webp": "WebP" } as Record<string, string>)[type] ?? type;
export const aboutImage = (address: string): { kind: string; size: number } => ({ kind: nameOfKind(typeOf(address)), size: Math.floor((address.length - address.indexOf(",") - 1) * 0.75) });
function writtenAs({ dots, as, pixelated }: PictureValue): string {
  const g = drawn(dots!);
  if (!as) return addressIn(g, kindsFor(g, pixelated), QUALITY);
  if (as.format === "png") return addressIn(g, ["image/png"], 1);
  // nothing can be seen through a JPEG: it is on white, and not on black, as a canvas would have it
  if (as.format === "jpeg") { g.globalCompositeOperation = "destination-over"; g.fillStyle = "#fff"; g.fillRect(0, 0, g.canvas.width, g.canvas.height); return addressIn(g, ["image/jpeg"], as.quality / 100); }
  const it = addressIn(g, kindsFor(g, false), as.quality / 100), got = typeOf(it);
  if (got !== "image/webp") instead.say("WebP", nameOfKind(got));
  return it;
}
/** A picture as it goes into a file. One that came out of a file is written as it stood there, and any other once, however often it is saved: as it was asked for, or else by what it is. */
export function imageOf(p: PictureValue): string {
  if (p.image) return p.image;
  let it = written.get(p);
  if (!it) written.set(p, it = writtenAs(p));
  return it;
}
/** One that was read from a file, with its dots. */
export async function decoded(p: PictureValue): Promise<PictureValue> {
  return { ...p, dots: await dotsFrom(p.image!) };
}

/** As it is sent to somebody who may not know WebP, as what runs on one's own machine often does not: JPEG, or PNG where something of it can be seen through. As it was asked for, if it was. */
export function sentAs(p: PictureValue): string {
  if (p.as) return imageOf(p);
  const g = drawn(p.dots!);
  return addressIn(g, kindsFor(g, false).includes("image/jpeg") ? ["image/jpeg"] : ["image/png"], QUALITY);
}
/** Whatever picture is there. */
export async function dotsFrom(address: string): Promise<Dots> {
  const img = await decode(address), width = img.naturalWidth, height = img.naturalHeight;
  return { width, height, data: paint(img, width, height).getImageData(0, 0, width, height).data as Dots["data"] };
}

/** A picture that somebody chose, not yet a costume. */
export interface Chosen { name: string; file: File; img: HTMLImageElement; width: number; height: number; notes: string[] }
export async function open(file: File): Promise<Chosen> {
  const name = file.name.replace(/\.[^.]*$/, "") || T.starter.picture;
  if (file.type === SVG_TYPE || /\.svg$/i.test(file.name)) {
    const { text, notes } = completed(await file.text()), img = await decode(srcOf(text));
    return { name, file: new File([text], file.name, { type: SVG_TYPE }), img, width: img.naturalWidth, height: img.naturalHeight, notes };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await decode(url);
    return { name, file, img, width: img.naturalWidth, height: img.naturalHeight, notes: [] };
  } catch (e) { URL.revokeObjectURL(url); throw e; }
}
export const close = (p: Chosen): void => URL.revokeObjectURL(p.img.src);

const blobOf = (g: CanvasRenderingContext2D, type: string, quality?: number): Promise<Blob> =>
  new Promise((done, failed) => g.canvas.toBlob((b) => (b ? done(b) : failed(new Error("the picture cannot be written"))), type, quality));
async function blobIn(g: CanvasRenderingContext2D, kinds: readonly string[], quality: number): Promise<Blob> {
  for (const kind of kinds) { const b = await blobOf(g, kind, quality); if (b.type === kind) return b; }
  throw new Error("the picture cannot be written");
}
/** As large as it is, or as large as a canvas can be. */
const whole = ({ width, height }: Chosen): number => Math.min(1, Math.sqrt(MOST_PIXELS / (width * height)));
const scaledTo = (p: Chosen, k: number): CanvasRenderingContext2D => paint(p.img, Math.max(1, Math.floor(p.width * k)), Math.max(1, Math.floor(p.height * k)));

export const isVector = (p: Chosen): boolean => p.file.type === SVG_TYPE;
/** The file as it is; of a kind that is not kept in works, the same picture written anew. */
export async function untouched(p: Chosen, pixelated: boolean): Promise<Blob> {
  if (isVector(p) || (IMAGE_TYPES as readonly string[]).includes(p.file.type)) return p.file;
  const g = scaledTo(p, whole(p));
  return blobIn(g, kindsFor(g, pixelated), 0.92);
}
/** An SVG stays what it is. Any other is not above MOST_BYTES: with some loss first, and then with fewer pixels until it is. */
export async function squeezed(p: Chosen): Promise<Blob> {
  const same = await untouched(p, false);
  if (isVector(p) || same.size <= MOST_BYTES) return same;
  for (let k = whole(p); ;) {
    const g = scaledTo(p, k), b = await blobIn(g, kindsFor(g, false), QUALITY);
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
