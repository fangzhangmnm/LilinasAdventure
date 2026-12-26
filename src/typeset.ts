// LaTeX -> a drawing made of SVG text, lines and shapes, for the face of a block. KaTeX does the typesetting: it lays the
// formula out in HTML off the screen, and every glyph and line is then read off where it landed. HTML inside SVG would be
// shorter, but WebKit (every browser on an iPad) misplaces it. KaTeX is fetched the first time a formula is shown.
// created 2026-12-26 by Claude Code
import { trust } from "./block-tex.ts";

export interface Drawing { width: number; height: number; svg: SVGGElement }
interface Katex { render: (tex: string, into: HTMLElement, options: object) => void }

const SVG = "http://www.w3.org/2000/svg";
/** Laid out this big (px) and shrunk afterwards, so that rounding to whole pixels does not show. */
const SIZE = 100;
const OPTIONS = { displayMode: true, output: "html", throwOnError: true, strict: "ignore", trust };

let katex: Promise<Katex> | null = null;
/** Rejects when it cannot be fetched; the next call tries again. */
function load(): Promise<Katex> {
  katex ??= (async () => {
    const css = document.createElement("link"), js = document.createElement("script");
    css.rel = "stylesheet"; css.href = "./vendor/katex/katex.min.css"; js.src = "./vendor/katex/katex.min.js";
    try {
      await Promise.all([css, js].map((e) => new Promise((done, fail) => { e.onload = done; e.onerror = () => fail(new Error("KaTeX did not load")); document.head.append(e); })));
      return (window as unknown as { katex: Katex }).katex;
    } catch (e) { css.remove(); js.remove(); katex = null; throw e; }
  })();
  return katex;
}

/** Shows a formula as ordinary HTML. Throws when KaTeX cannot draw it. */
export async function preview(tex: string, into: HTMLElement): Promise<void> { (await load()).render(tex, into, OPTIONS); }

const make = <K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>): SVGElementTagNameMap[K] => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v));
  return e;
};
const ascents = new Map<string, number>();
const pen = document.createElement("canvas").getContext("2d")!;
/** From the top of a glyph's box down to the line it stands on. */
function ascent(font: string): number {
  let a = ascents.get(font);
  if (a === undefined) { pen.font = font; ascents.set(font, (a = pen.measureText("x").fontBoundingBoxAscent)); }
  return a;
}

const drawings = new Map<string, Promise<Drawing>>();
/** `size`: the height of the letters' em, in the units of the drawing. The same drawing may be put up many times: clone it. */
export function typeset(tex: string, size: number): Promise<Drawing> {
  const key = `${size} ${tex}`;
  let d = drawings.get(key);
  if (!d) {
    if (drawings.size > 300) drawings.clear();
    drawings.set(key, (d = draw(tex, size / SIZE)));
    d.catch(() => drawings.delete(key));
  }
  return d;
}
async function draw(tex: string, scale: number): Promise<Drawing> {
  const k = await load();
  const box = document.createElement("div");
  box.className = "typesetter";
  box.style.fontSize = `${SIZE}px`;
  document.body.append(box);
  try {
    k.render(tex, box, OPTIONS);
    const leaves: Text[] = [], walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) leaves.push(walk.currentNode as Text);
    const fontOf = (e: Element): string => { const c = getComputedStyle(e); return `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; };
    await Promise.all([...new Set(leaves.map((t) => fontOf(t.parentElement!)))].map((f) => document.fonts.load(f)));

    const page = box.querySelector(".katex-html")!.getBoundingClientRect();
    const svg = make("g", { transform: `scale(${scale})` });
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    const reach = (x: number, y: number, w: number, h: number): void => { left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x + w); bottom = Math.max(bottom, y + h); };

    /** Which block a piece belongs to (block-tex.ts). */
    const tagged = <E extends SVGElement>(piece: E, from: Element): E => { const b = from.closest("[data-b]")?.getAttribute("data-b"); if (b) piece.setAttribute("data-b", b); return piece; };
    const ink = getComputedStyle(box).color;
    for (const e of box.querySelectorAll<HTMLElement>(".colorbox")) { // first, so that the words are on top
      const r = e.getBoundingClientRect();
      svg.append(tagged(make("rect", { x: r.left - page.left, y: r.top - page.top, width: r.width, height: r.height, rx: SIZE / 5, fill: getComputedStyle(e).backgroundColor }), e));
      reach(r.left - page.left, r.top - page.top, r.width, r.height);
    }
    const range = document.createRange();
    for (const t of leaves) {
      const e = t.parentElement!, style = getComputedStyle(e), font = fontOf(e);
      let i = 0;
      for (const c of t.data) {
        range.setStart(t, i); range.setEnd(t, (i += c.length));
        if (/[\s\u200b]/.test(c)) continue;
        const r = range.getBoundingClientRect(), x = r.left - page.left, y = r.top - page.top + ascent(font);
        const glyph = make("text", { x, y, "font-family": style.fontFamily, "font-size": style.fontSize, "font-style": style.fontStyle, "font-weight": style.fontWeight });
        glyph.textContent = c;
        if (style.color !== ink) glyph.setAttribute("fill", style.color);
        svg.append(tagged(glyph, e));
        pen.font = font;
        const m = pen.measureText(c); // the ink, not the box: the boxes of the big brackets are far too tall
        reach(x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
      }
    }
    for (const e of box.querySelectorAll<HTMLElement>(".frac-line, .rule, .overline-line, .vertical-separator")) {
      const r = e.getBoundingClientRect(), h = Math.max(r.height, parseFloat(getComputedStyle(e).borderBottomWidth) || 0);
      if (!r.width || !h) continue;
      svg.append(tagged(make("rect", { x: r.left - page.left, y: r.bottom - h - page.top, width: r.width, height: h }), e));
      reach(r.left - page.left, r.bottom - h - page.top, r.width, h);
    }
    // roots and tall brackets are pictures already; one that is too long is cut off by the box around it
    for (const e of box.querySelectorAll("svg")) {
      const r = e.getBoundingClientRect(), hide = e.closest(".hide-tail")?.getBoundingClientRect() ?? r, width = Math.min(r.right, hide.right) - r.left;
      const [, , vw = 0, vh = 0] = (e.getAttribute("viewBox") ?? "").split(" ").map(Number);
      const s = vw && vh ? Math.max(r.width / vw, r.height / vh) : 1;
      const more = e.closest(".hide-tail") ? 0 : 3; // the straight piece in the middle of a tall bracket: a little longer, or a hairline shows at its ends
      const copy = make("svg", { x: r.left - page.left, y: r.top - page.top - more, width, height: r.height + 2 * more, viewBox: `0 0 ${width / s} ${r.height / s}`, preserveAspectRatio: "none" });
      for (const p of e.children) copy.append(p.cloneNode(true));
      svg.append(tagged(copy, e));
      reach(r.left - page.left, r.top - page.top, width, r.height);
    }
    const holder = make("g", {});
    svg.setAttribute("transform", `scale(${scale}) translate(${-left} ${-top})`);
    holder.append(svg);
    return { width: (right - left) * scale, height: (bottom - top) * scale, svg: holder };
  } finally { box.remove(); }
}
