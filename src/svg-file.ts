// An SVG that somebody has, made into one that a work can keep (svg.ts): what is missing is filled in, and what cannot be kept is left out.
// The owner wants files made by people taken as they come: ai-docs/workorders/pixels.md, 第 9 刀. created 2026-12-31 by Claude Code
import { T } from "./strings.ts";
import { LONGEST_SVG, SVG_TYPE, readSvg } from "./svg.ts";

const NS = "http://www.w3.org/2000/svg";
const IN_PIXELS: Readonly<Record<string, number>> = { "": 1, px: 1, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, q: 96 / 101.6, pt: 96 / 72, pc: 16 };
/** 0: it does not say, or says a share of something else. */
function length(text: string | null): number {
  const m = /^\s*\+?(\d*\.?\d+(?:e[-+]?\d+)?)\s*([a-z]*)\s*$/i.exec(text ?? "");
  return m ? Number(m[1]) * (IN_PIXELS[m[2]!.toLowerCase()] ?? 0) : 0;
}
function rootOf(text: string): SVGSVGElement {
  const strict = new DOMParser().parseFromString(text, SVG_TYPE), root = strict.documentElement;
  if (root.localName === "svg" && root.namespaceURI === NS && !strict.querySelector("parsererror")) return root as unknown as SVGSVGElement;
  const found = new DOMParser().parseFromString(text, "text/html").querySelector("svg"); // the way a web page reads it: without namespaces, quotes or ends
  if (!found) throw new Error("there is no <svg> in it");
  return found;
}
/** Where something is drawn, lines with their width. It has to be on the page for that; in a shadow, so that its styles stay with it. */
function drawnBox(svg: SVGSVGElement): { x: number; y: number; w: number; h: number } {
  const host = document.createElement("div"), copy = document.importNode(svg, true);
  host.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;visibility:hidden";
  copy.setAttribute("width", "100"); copy.setAttribute("height", "100");
  host.attachShadow({ mode: "open" }).append(copy);
  document.body.append(host);
  try {
    const b = copy.getBBox();
    let line = 0;
    for (const e of copy.querySelectorAll<SVGGraphicsElement>("path, line, polyline, polygon, rect, circle, ellipse, text")) {
      const look = getComputedStyle(e), m = look.stroke === "none" || e.closest("defs, clipPath, mask, symbol, marker, pattern") ? null : e.getCTM();
      if (m) line = Math.max(line, parseFloat(look.strokeWidth) * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)));
    }
    const x = Math.floor(b.x - line / 2), y = Math.floor(b.y - line / 2);
    return { x, y, w: Math.ceil(b.x + b.width + line / 2) - x, h: Math.ceil(b.y + b.height + line / 2) - y };
  } finally { host.remove(); }
}

/** `notes`: what was done to it that can be seen, for the person. Throws when nothing is drawn in it. */
export function completed(source: string): { text: string; notes: string[] } {
  const svg = rootOf(source), notes: string[] = [], pages = svg.querySelectorAll("foreignObject");
  for (const e of pages) e.remove();
  if (pages.length) notes.push(T.svgWithoutPages);
  const box = (svg.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number), boxed = box.length === 4 && box.every(Number.isFinite) && box[2]! > 0 && box[3]! > 0;
  let w = length(svg.getAttribute("width")), h = length(svg.getAttribute("height"));
  if (boxed) {
    if (w && !h) h = (w * box[3]!) / box[2]!; else if (h && !w) w = (h * box[2]!) / box[3]!; else if (!w) [w, h] = [box[2]!, box[3]!];
  } else {
    if (!(w && h)) {
      const b = drawnBox(svg);
      if (!(b.w > 0 && b.h > 0)) throw new Error("nothing is drawn in it");
      ({ w, h } = b);
      svg.setAttribute("viewBox", `${b.x} ${b.y} ${w} ${h}`);
      notes.push(T.svgMeasured);
    } else svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  }
  const k = Math.min(1, LONGEST_SVG / Math.max(w, h));
  if (k < 1) notes.push(T.svgSmaller(LONGEST_SVG));
  svg.setAttribute("width", String(Math.max(1, Math.round(w * k)))); svg.setAttribute("height", String(Math.max(1, Math.round(h * k))));
  const text = new XMLSerializer().serializeToString(svg), size = readSvg(text);
  if (typeof size === "string") throw new Error(`the SVG ${size}`);
  return { text, notes };
}
