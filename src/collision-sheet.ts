// The sheet where the collision shapes of one costume are drawn over its picture: drag a corner, drag the whole, pick the category below.
// It only shows and asks; app.ts owns what happens. created 2026-12-26 by Claude Code
import { el, sheet } from "./dialogs.ts";
import type { CollisionShape, Point } from "./geometry.ts";
import type { CollisionCategory } from "./project.ts";
import { icon } from "./sprite-sheet.ts";
import { T } from "./strings.ts";

const COLOURS = ["#1f7ae0", "#d6372c", "#1d9a55", "#b04fd0", "#d9830f", "#0f97a3"];
/** By its place in the project's list; the stage and the sheet show the same one. */
export const categoryColour = (list: readonly CollisionCategory[], id: string): string => COLOURS[Math.max(0, list.findIndex((q) => q.id === id)) % COLOURS.length]!;

export interface CollisionSheetHooks {
  costumeName: string;
  png: string;
  /** Of the picture, in its pixels; `box` is the opaque part, null when there is nothing to see. */
  width: number;
  height: number;
  unitsPerPixel: number;
  box: { x0: number; y0: number; x1: number; y1: number } | null;
  shapes: () => readonly CollisionShape[];
  set: (shapes: CollisionShape[]) => void;
  categories: () => readonly CollisionCategory[];
  /** Asks for a name. The id of the category to use, or null. */
  newCategory: () => Promise<string | null>;
  renameCategory: (id: string) => Promise<void>;
  removeCategory: (id: string) => void;
  /** Null when the sprite has no other costume. */
  useForAll: (() => Promise<void>) | null;
}

const SVG = "http://www.w3.org/2000/svg";
function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v));
  return e;
}
const rectangle = (x0: number, y0: number, x1: number, y1: number): Point[] => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
/** The sides, when it is an upright rectangle: only those have corners to drag for now. */
function sides(points: readonly Point[]): { x0: number; y0: number; x1: number; y1: number } | null {
  const xs = points.map((q) => q.x), ys = points.map((q) => q.y), b = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  return points.length === 4 && points.every((q) => (q.x === b.x0 || q.x === b.x1) && (q.y === b.y0 || q.y === b.y1)) ? b : null;
}
const NEW = "+";

export function collisionSheet(h: CollisionSheetHooks): void {
  const { box, body, row } = sheet(T.collisionTitle(h.costumeName));
  box.classList.add("wide", "collision");
  // room around the picture: a shape may reach past what is drawn
  const roomX = h.box ? h.width / 4 : 60 / h.unitsPerPixel, roomY = h.box ? h.height / 4 : 60 / h.unitsPerPixel;
  const frame = { x: -roomX, y: -roomY, w: h.width + roomX * 2, h: h.height + roomY * 2 };
  const view = svg("svg", { viewBox: `${frame.x} ${frame.y} ${frame.w} ${frame.h}`, class: "collision-view", role: "img", "aria-label": T.collisionTitle(h.costumeName) });
  const tools = el("div", "collision-add"), list = el("div"), names = el("div");
  let shapes: CollisionShape[] = [], on = 0;
  let hold: { pointer: number; from: Point; start: CollisionShape; corner: number | null } | null = null;

  /** Costume pixels in one CSS pixel. */
  const grain = (): number => 1 / (view.getScreenCTM()?.a || 1);
  const point = (e: PointerEvent): Point => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(view.getScreenCTM()!.inverse()); return { x: q.x, y: q.y }; };
  const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));

  function drawView(): void {
    const px = grain(), picture = svg("image", { href: h.png, x: 0, y: 0, width: h.width, height: h.height, preserveAspectRatio: "none" });
    const sheetOf = svg("rect", { x: 0, y: 0, width: h.width, height: h.height, class: "picture-edge", "stroke-width": px });
    const drawn = shapes.map((s, i) => svg("polygon", {
      points: s.points.map((q) => `${q.x},${q.y}`).join(" "), "data-shape": i, class: i === on ? "on" : "",
      fill: categoryColour(h.categories(), s.category), stroke: categoryColour(h.categories(), s.category), "stroke-width": px * (i === on ? 3 : 1.5),
    }));
    if (drawn[on]) drawn.push(...drawn.splice(on, 1)); // the chosen one on top, to be the one that is pressed
    const chosen = shapes[on], b = chosen && sides(chosen.points), handles: SVGElement[] = [];
    if (chosen && b) for (const [i, q] of chosen.points.entries()) {
      // what the finger aims for lies outwards, so that a small shape can still be held in its middle
      const out = { x: q.x === b.x0 ? -1 : 1, y: q.y === b.y0 ? -1 : 1 };
      handles.push(svg("circle", { cx: q.x, cy: q.y, r: 6 * px, class: "handle", "stroke-width": 2.5 * px, stroke: categoryColour(h.categories(), chosen.category) }),
        svg("circle", { cx: q.x + out.x * 9 * px, cy: q.y + out.y * 9 * px, r: 18 * px, class: "grip", "data-corner": i }));
    }
    view.replaceChildren(sheetOf, picture, ...drawn, ...handles);
  }

  view.addEventListener("pointerdown", (e) => {
    if (hold || (e.pointerType === "mouse" && e.button !== 0) || !(e.target instanceof SVGElement)) return;
    const { corner, shape } = e.target.dataset;
    if (corner === undefined && shape === undefined) return;
    e.preventDefault();
    if (shape !== undefined && Number(shape) !== on) { on = Number(shape); draw(); }
    view.setPointerCapture(e.pointerId);
    hold = { pointer: e.pointerId, from: point(e), start: shapes[on]!, corner: corner === undefined ? null : Number(corner) };
  });
  view.addEventListener("pointermove", (e) => {
    if (!hold || e.pointerId !== hold.pointer) return;
    const now = point(e), { start, corner } = hold, dx = Math.round(now.x - hold.from.x), dy = Math.round(now.y - hold.from.y);
    const xs = start.points.map((q) => q.x), ys = start.points.map((q) => q.y);
    let points: Point[];
    if (corner === null) {
      const mx = clamp(dx, Math.ceil(frame.x - Math.min(...xs)), Math.floor(frame.x + frame.w - Math.max(...xs))), my = clamp(dy, Math.ceil(frame.y - Math.min(...ys)), Math.floor(frame.y + frame.h - Math.max(...ys)));
      points = start.points.map((q) => ({ x: q.x + mx, y: q.y + my }));
    } else {
      // the opposite corner stays; pulled past it, the shape stays one pixel wide
      const q = start.points[corner]!, far = start.points[(corner + 2) % 4]!;
      const pull = (v: number, d: number, other: number, low: number, size: number): number => { const to = clamp(Math.round(v + d), Math.ceil(low), Math.floor(low + size)); return v < other ? Math.min(to, other - 1) : Math.max(to, other + 1); };
      const x = pull(q.x, now.x - hold.from.x, far.x, frame.x, frame.w), y = pull(q.y, now.y - hold.from.y, far.y, frame.y, frame.h);
      points = start.points.map((r) => ({ x: r.x === q.x ? x : r.x, y: r.y === q.y ? y : r.y }));
    }
    shapes[on] = { ...start, points };
    drawView();
  });
  const release = (e: PointerEvent): void => {
    if (!hold || e.pointerId !== hold.pointer) return;
    const moved = shapes[on] !== hold.start;
    hold = null;
    if (moved) { h.set(shapes); draw(); }
  };
  view.addEventListener("pointerup", release);
  view.addEventListener("pointercancel", release);

  const small = (label: string | SVGElement, title: string, run: () => void, cls = "btn"): HTMLButtonElement => {
    const b = el("button", cls);
    b.type = "button"; b.title = title; b.setAttribute("aria-label", title);
    b.append(label);
    b.addEventListener("click", run);
    return b;
  };
  /** The project's categories, and at the end a new one. `first` is what it says when nothing is chosen. */
  function chooser(value: string | null, first: string, pick: (id: string) => void): HTMLSelectElement {
    const s = el("select", "field");
    s.setAttribute("aria-label", first || T.collisionCategory);
    const option = (label: string, v: string): HTMLOptionElement => { const o = el("option", "", label); o.value = v; return o; };
    if (value === null) { const o = option(first, ""); o.disabled = true; s.append(o); }
    s.append(...h.categories().map((q) => option(q.name, q.id)), option(T.newCategory, NEW));
    s.value = value ?? "";
    s.addEventListener("change", () => void (async () => {
      const id = s.value === NEW ? await h.newCategory() : s.value;
      if (id) pick(id);
      draw();
    })());
    return s;
  }
  function add(category: string): void {
    // tight around what can be seen; around nothing, a square in the middle
    const half = 24 / h.unitsPerPixel, b = h.box ?? { x0: Math.floor(h.width / 2 - half), y0: Math.floor(h.height / 2 - half), x1: Math.ceil(h.width / 2 + half), y1: Math.ceil(h.height / 2 + half) };
    shapes.push({ category, points: rectangle(b.x0, b.y0, b.x1, b.y1) });
    on = shapes.length - 1;
    h.set(shapes);
    draw();
  }

  function draw(): void {
    shapes = [...h.shapes()];
    on = clamp(on, 0, Math.max(0, shapes.length - 1));
    const all = h.categories();
    tools.replaceChildren(all.length === 1 ? small(T.addShape, T.addShape, () => add(all[0]!.id)) : chooser(null, `${T.addShape}…`, add),
      el("p", "", shapes.length ? T.shapesCount : h.box ? T.pictureCounts : T.nothingCounts));
    list.replaceChildren(...shapes.map((s, i) => {
      const line = el("div", `collision-row${i === on ? " on" : ""}`), dot = small(String(i + 1), T.pickShape, () => { on = i; draw(); }, "dot");
      dot.style.background = categoryColour(all, s.category);
      line.append(dot, chooser(s.category, "", (category) => { shapes[i] = { ...s, category }; on = i; h.set(shapes); }),
        small(icon("trash-can"), T.remove, () => { shapes.splice(i, 1); h.set(shapes); draw(); }, "btn danger"));
      return line;
    }));
    if (h.useForAll && shapes.length) list.append(small(T.useForAll, T.useForAll, () => void h.useForAll!()));
    names.replaceChildren(el("h3", "", T.collisionCategories), ...all.map((q) => {
      const line = el("div", "collision-row"), dot = el("span", "dot");
      dot.style.background = categoryColour(all, q.id);
      line.append(dot, el("span", "", q.name), small(icon("pencil"), T.rename, () => void h.renameCategory(q.id).then(draw)),
        small(icon("trash-can"), T.remove, () => { h.removeCategory(q.id); draw(); }, "btn danger"));
      return line;
    }));
    drawView();
  }

  body.append(view, tools, list, names);
  const done = el("button", "btn main", T.ok);
  done.addEventListener("click", () => box.close());
  row.append(done);
  const watch = new ResizeObserver(() => drawView());
  box.addEventListener("close", () => watch.disconnect());
  box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
  box.showModal();
  draw();
  watch.observe(view);
}
