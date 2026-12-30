// Pictures: from a file or a costume to pixels, and back to an embedded PNG.
// created 2026-12-25 by Claude Code
import { type CostumeMask, type Size, makeMask } from "./geometry.ts";
import type { Costume } from "./project.ts";
import { T } from "./strings.ts";

export interface Picture { image: HTMLImageElement; mask: CostumeMask }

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

export async function load(c: Costume): Promise<Picture> {
  const image = await decode(c.png), w = image.naturalWidth, h = image.naturalHeight;
  const px = paint(image, w, h).getImageData(0, 0, w, h).data;
  const opaque = new Uint8Array(w * h);
  for (let i = 0; i < opaque.length; i++) opaque[i] = px[i * 4 + 3]! >= 128 ? 1 : 0;
  return { image, mask: makeMask(w, h, opaque, c.unitsPerPixel, c.shapes) };
}

/** The same picture looking the other way. */
export async function turnedRound(png: string): Promise<string> {
  const img = await decode(png);
  return paint(img, img.naturalWidth, img.naturalHeight, true).canvas.toDataURL("image/png");
}

/** Pixel art up to this many pixels a side comes in with dots as big as Lilina's. */
const SMALL = 64;
/** Anything finer comes in this many stage units long; the person can change it. */
const LONG_SIDE = 120;

/** `shrunk`: it had more pixels than the stage has units, and was scaled down to fit. */
export async function fromFile(file: File, stage: Size): Promise<{ costume: Costume; shrunk: boolean }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await decode(url), k = Math.min(1, stage.width / img.naturalWidth, stage.height / img.naturalHeight);
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k)), long = Math.max(w, h);
    return {
      costume: {
        id: crypto.randomUUID(), name: file.name.replace(/\.[^.]*$/, "") || T.starter.picture, png: paint(img, w, h).canvas.toDataURL("image/png"), shapes: [],
        unitsPerPixel: long <= SMALL ? 3 : Number((LONG_SIDE / long).toFixed(3)),
      },
      shrunk: k < 1,
    };
  } finally { URL.revokeObjectURL(url); }
}
