// A costume that is an SVG is kept as its source, so that a person or an AI can write it by hand. Here is what of it is taken, how large it is, and what the browser gets to see.
// Pure, no page. What was chosen: ai-docs/workorders/pixels.md, 第 8 刀. created 2026-12-31 by Claude Code
export const SVG_TYPE = "image/svg+xml";
/** The mask has a place for each pixel, however short the source is. */
export const LONGEST_SVG = 4096;

export const isSvg = (image: string): boolean => /^<svg[\s/>]/.test(image);
const ROOT = /^<svg((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/;
function rootOf(text: string): { tag: string; empty: boolean; is: Map<string, string> } | null {
  const m = ROOT.exec(text);
  return m && { tag: m[0], empty: !!m[2], is: new Map([...m[1]!.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((a) => [a[1]!, a[2] ?? a[3]!])) };
}
const pixels = (text = ""): number => (/^\s*\d*\.?\d+(px)?\s*$/.test(text) ? parseFloat(text) : 0);
function viewBox(text = ""): [x: number, y: number, w: number, h: number] | null {
  const n = text.trim().split(/[\s,]+/).map(Number);
  return n.length === 4 && n.every(Number.isFinite) ? n as [number, number, number, number] : null;
}
export interface SvgSize { width: number; height: number }
/** What is wrong with it, or how large it is: its width and height when both are in pixels, otherwise those of its viewBox, in whole pixels. Browsers do not agree on the size of one that says neither. */
export function readSvg(text: string): SvgSize | string {
  const root = rootOf(text);
  if (!root || !(root.empty || /<\/svg\s*>\s*$/.test(text))) return "is not one whole <svg>";
  if (root.is.get("xmlns") !== "http://www.w3.org/2000/svg") return 'has no xmlns="http://www.w3.org/2000/svg"';
  if (/<foreignObject[\s/>]/.test(text)) return "has a foreignObject, and Safari does not let the pixels of those be read";
  const box = viewBox(root.is.get("viewBox"));
  let w = pixels(root.is.get("width")), h = pixels(root.is.get("height"));
  if (!(w > 0 && h > 0)) [w, h] = box ? [box[2], box[3]] : [0, 0];
  if (!(w > 0 && h > 0)) return "says neither width and height in pixels nor a viewBox";
  const width = Math.max(1, Math.round(w)), height = Math.max(1, Math.round(h));
  return Math.max(width, height) > LONGEST_SVG ? `is ${width} × ${height}, and ${LONGEST_SVG} is the most for a side` : { width, height };
}

/** The address of a costume's picture, for the page. An SVG is told its size, so that every browser has the same. */
export function srcOf(image: string): string {
  if (!isSvg(image)) return image;
  const size = readSvg(image);
  if (typeof size === "string") throw new Error(`the SVG ${size}`);
  const { tag } = rootOf(image)!, bare = tag.replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/g, "");
  return `data:${SVG_TYPE},${encodeURIComponent(`<svg width="${size.width}" height="${size.height}"${bare.slice(4)}${image.slice(tag.length)}`)}`;
}

/** Looking the other way, still an SVG: all that is in it goes into one group. */
export function mirroredSvg(text: string): string {
  const { tag, empty, is } = rootOf(text)!, box = viewBox(is.get("viewBox")), size = readSvg(text) as SvgSize, end = text.lastIndexOf("</svg");
  if (empty) return text;
  const turned = tag.replace(/(\spreserveAspectRatio\s*=\s*["']\s*x)(Min|Max)/, (_, a: string, side: string) => a + (side === "Min" ? "Max" : "Min"));
  return `${turned}<g transform="translate(${box ? 2 * box[0] + box[2] : size.width} 0) scale(-1 1)">${text.slice(tag.length, end)}</g>${text.slice(end)}`;
}

/** Pixels of the bitmap for one of the SVG. Smooth, it is drawn finer than its own size, for a stage that fills a screen; pixelated, its own pixels are what is seen. */
export function fineness({ width, height }: SvgSize, unitsPerPixel: number, pixelated: boolean): number {
  return pixelated ? 1 : Math.min(Math.max(1, 4 * unitsPerPixel), Math.sqrt(4e6 / (width * height)));
}
