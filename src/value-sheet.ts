// The numbers of a result, or a dot for each, as large as there is room for. A small matrix is all there, close as print, between two brackets. A larger one is seen through a window that is slid
// over it by hand or with the wheel, with the index of each row and each column at the edge: no brackets, as it is not all of it. The mouse over a number says its index and all its digits,
// and changes nothing; a press picks that place, and it stays picked wherever the window goes. Only what is in the window is read, and is on the page. In what window it stands: value-panel.ts.
// created 2026-12-31 by Claude Code
import { el } from "./dialogs.ts";
import { FAMILY } from "./formula-rules.ts";
import { T } from "./strings.ts";
import { type Frame, type View, frameAt, framedRound, inFrame, partIn, placeAt } from "./tensor-view.ts";
import { polarOf } from "./tensor-colours.ts";
import { type Scalar, type Value, at as elementAt, im, re, shapeOf } from "./tensor/index.ts";
import { type Many, elementText, exactElement, shortElement } from "./values.ts";

/** `picked`: the place in the view was pressed, or gone to. */
/** `dot`: how large a dot is, null for as large as shows all of it, or as much as there can be. */
export interface Look { view: View; picked: boolean; pixels: boolean; dot: number | null }
export interface Doing {
  pick: (at: number[]) => void;
  /** A finger went sideways over what is all there. */
  turn: (by: 1 | -1) => void;
  /** The window stands somewhere else. */
  slid: () => void;
  dots: (part: Value) => { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> };
}
export interface Sheet {
  box: HTMLElement;
  /** `to`: the picked place has to be in sight. */
  draw: (look: Look, to: boolean) => void;
  /** Puts the corner of the window at this row and column. */
  slideTo: (row: number, column: number) => void;
  frame: () => Frame;
  /** How large a dot is right now, and how large when nobody makes it larger. */
  dot: () => number;
  fit: () => number;
  /** There is something in making it larger: with a few numbers the dots are large as they are. */
  zooms: () => boolean;
  /** All rows and columns are there. */
  whole: () => boolean;
}

/** Print: 16 px on lines of 22. Through a window: 14 on lines of 26. */
const PRINT = 16, PRINT_LINE = 22, BETWEEN = 14, BRACKETS = 22, SMALL = 14, LINE = 26, INDEX_LINE = 20;
/** How wide the columns of a window can be: all alike, so that a number stays where it is while others come and go. They get wider when something does not fit, and never narrower. */
const WIDTHS = [36, 48, 64, 84, 110, 140, 180, 220];
const DOT = 40, LEAST_SIDE = 160;
const pen = (): CanvasRenderingContext2D => (ruler ??= document.createElement("canvas").getContext("2d")!);
let ruler: CanvasRenderingContext2D | undefined;
const wide = (text: string, size: number): number => { const p = pen(); p.font = `${size}px ${FAMILY}`; return Math.ceil(p.measureText(text).width) + 1; };
/** As it is printed, with a minus and not a dash. */
const printed = (text: string): string => text.replaceAll("-", "−");
/** What stands in this element of the grid from now on. */
function place(e: Element, text: string, at: readonly number[], on: boolean): void {
  const i = text.endsWith("i");
  e.className = `value-place${text === "0" ? " zero" : ""}${on ? " on" : ""}`;
  (e as HTMLElement).dataset.at = at.join(" ");
  e.replaceChildren(printed(i ? text.slice(0, -1) : text), ...(i ? [el("i", "", "i")] : []));
}

/** What a place says of itself: all its digits; in a picture also what its colour stands for. */
export function readingOf(at: readonly number[], x: Scalar, pixels: boolean): string {
  const said = T.resultAt(at.join(", "), printed(exactElement(x))), q = pixels ? polarOf(re(x) as number, im(x) as number) : null, angle = q?.angle == null ? null : Number(q.angle.toPrecision(4)) % 360;
  return q ? `${said}　${T.resultPolar(elementText(q.size), angle === null ? null : String(angle))}` : said;
}

export function createSheet(value: Many, room: () => { width: number; height: number }, doing: Doing): Sheet {
  const shape = shapeOf(value), box = el("div", "value-sheet"), probe = el("div", "value-probe"), image = el("canvas", ""), mark = el("div", "value-mark"), dots = el("div", "value-dots");
  box.tabIndex = 0;
  probe.hidden = true;
  let look: Look | null = null, frame: Frame = { top: 0, left: 0, rows: 0, columns: 0 }, cell = { width: 0, height: 0 }, column = 0, fit = DOT, whole = true, was = "";
  const lengths = (v: View): [number, number] => [shape[v.row]!, v.column === null ? 1 : shape[v.column]!];

  /** The window as large as this, where it was or round the picked place. */
  function put(v: View, size: { rows: number; columns: number }, to: boolean): void {
    frame = frameAt(v, shape, size, frame.top, frame.left);
    if (to && !inFrame(v, frame)) frame = framedRound(v, shape, size);
  }
  /** The one that is there, if it has as many: what a finger is on has to stay on the page, or the next press is lost. */
  function gridOf(cls: string, rows: number, columns: number): HTMLElement {
    const old = box.firstElementChild, key = `${rows} ${columns}`;
    if (old instanceof HTMLElement && old.className === cls && old.dataset.of === key) return old;
    const grid = el("div", cls);
    grid.dataset.of = key;
    grid.append(...Array.from({ length: rows * columns }, () => el("span", "")));
    box.replaceChildren(grid);
    return grid;
  }
  /** Close as print, if all of it fits. */
  function print({ view, picked }: Look): boolean {
    const [rows, columns] = lengths(view), { width, height } = room();
    if (shape.length > 2 || rows * PRINT_LINE > height || columns * (BETWEEN + 8) + BRACKETS > width) return false;
    const all: Frame = { top: 0, left: 0, rows, columns }, part = partIn(value, view, all), numbers = Array.from({ length: rows }, (_, i) => Array.from({ length: columns }, (_, j) => elementAt(part, [i, j])));
    const texts = [elementText, shortElement].map((write) => numbers.map((r) => r.map(write))).find((q) => q[0]!.reduce((w, _, j) => w + BETWEEN + Math.max(8, ...q.map((r) => wide(printed(r[j]!), PRINT))), BRACKETS) <= width);
    if (!texts) return false;
    frame = all;
    cell = { width: 0, height: 0 };
    const grid = gridOf("value-grid print", rows, columns);
    grid.style.gridTemplateColumns = `repeat(${columns}, max-content)`;
    texts.forEach((r, i) => r.forEach((text, j) => { const at = placeAt(view, i, j); place(grid.children[i * columns + j]!, text, at, picked && String(at) === String(view.at)); }));
    return true;
  }
  function numbers(now: Look, to: boolean): void {
    const { view, picked } = now, [rows, columns] = lengths(view), { width, height } = room(), side = 14 + Math.max(...[rows, columns].map((n) => wide(String(n - 1), 12)));
    let texts: string[][];
    for (;;) {
      column = Math.max(column, WIDTHS[0]!);
      put(view, { rows: Math.floor((height - INDEX_LINE) / LINE), columns: Math.floor((width - side) / column) }, to);
      const part = partIn(value, view, frame);
      texts = Array.from({ length: frame.rows }, (_, i) => Array.from({ length: frame.columns }, (_, j) => shortElement(elementAt(part, [i, j]))));
      const need = 10 + Math.max(...texts.flat().map((q) => wide(printed(q), SMALL))), next = WIDTHS.find((w) => w >= need) ?? WIDTHS.at(-1)!;
      if (next <= column) break;
      column = next;
    }
    const grid = gridOf("value-grid", frame.rows + 1, frame.columns + 1), [i0, j0] = [view.at[view.row]!, view.column === null ? 0 : view.at[view.column]!], index = (i: number, j: number, n: number | null, on: boolean): void => { const e = grid.children[i * (frame.columns + 1) + j]!; e.className = `value-index${on ? " on" : ""}`; e.textContent = n === null ? "" : String(n); };
    grid.style.gridTemplateColumns = `${side}px repeat(${frame.columns}, ${column}px)`;
    index(0, 0, null, false);
    for (let j = 0; j < frame.columns; j++) index(0, j + 1, view.column === null ? null : frame.left + j, picked && view.column !== null && frame.left + j === j0);
    texts.forEach((r, i) => {
      index(i + 1, 0, frame.top + i, picked && frame.top + i === i0);
      r.forEach((text, j) => { const at = placeAt(view, frame.top + i, frame.left + j); place(grid.children[(i + 1) * (frame.columns + 1) + j + 1]!, text, at, picked && String(at) === String(view.at)); });
    });
    cell = { width: column, height: LINE };
  }
  function pixels({ view, picked, dot }: Look, to: boolean): void {
    const [rows, columns] = lengths(view), most = room();
    fit = Math.max(1, Math.min(DOT, Math.floor(Math.min(most.height / rows, most.width / columns))));
    const size = dot ?? fit;
    // however large the dots are, the picture has the same room, and what stands round it stays where it is
    const [width, height] = [[columns, most.width], [rows, most.height]].map(([n, all]) => Math.min(all!, fit < DOT ? Math.max(n! * fit, LEAST_SIDE) : n! * fit)) as [number, number];
    box.style.minWidth = `${width + 2}px`; box.style.minHeight = `${height + 2}px`;
    if (size !== cell.width && cell.width === cell.height && frame.rows) { // larger or smaller, round the place that was picked, or round the middle
      const n = { rows: Math.floor(height / size), columns: Math.floor(width / size) };
      frame = picked ? framedRound(view, shape, n) : frameAt(view, shape, n, frame.top + (frame.rows - n.rows) / 2, frame.left + (frame.columns - n.columns) / 2);
    }
    put(view, { rows: Math.floor(height / size), columns: Math.floor(width / size) }, to);
    const got = doing.dots(partIn(value, view, frame));
    image.width = got.width; image.height = got.height;
    image.getContext("2d")!.putImageData(new ImageData(got.data, got.width, got.height), 0, 0);
    dots.style.width = `${got.width * size}px`; dots.style.height = `${got.height * size}px`;
    const large = Math.max(size, 6), off = (large - size) / 2, i = view.at[view.row]! - frame.top, j = (view.column === null ? 0 : view.at[view.column]!) - frame.left;
    Object.assign(mark.style, { left: `${j * size - off}px`, top: `${i * size - off}px`, width: `${large}px`, height: `${large}px` });
    mark.hidden = !picked || !inFrame(view, frame);
    dots.replaceChildren(image, mark);
    if (box.firstChild !== dots || box.childElementCount > 1) box.replaceChildren(dots);
    cell = { width: size, height: size };
  }
  function draw(now: Look, to: boolean): void {
    look = now;
    probe.hidden = true;
    const kind = `${now.pixels} ${now.view.row} ${now.view.column}`, other = kind !== was;
    if (other) { was = kind; column = 0; if (!now.picked) frame = { ...frame, top: 0, left: 0 }; }
    if (now.pixels) pixels(now, to || other && now.picked); else {
      box.style.minWidth = box.style.minHeight = "";
      if (!print(now)) numbers(now, to || other && now.picked);
    }
    const [rows, columns] = lengths(now.view);
    whole = frame.rows === rows && frame.columns === columns;
    box.classList.toggle("slides", !whole);
    if (!box.contains(probe)) box.append(probe);
  }

  // ---- the hand ----

  function slide(top: number, left: number): void {
    if (!look || whole) return;
    const to = frameAt(look.view, shape, frame, top, left);
    if (to.top === frame.top && to.left === frame.left) return;
    frame = to;
    draw(look, false);
    doing.slid();
  }
  /** The place under this point of the page. */
  function under(e: { clientX: number; clientY: number }): number[] | null {
    if (!look) return null;
    if (!look.pixels) { const q = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(".value-place"); return q && box.contains(q) ? q.dataset.at!.split(" ").map(Number) : null; }
    const r = image.getBoundingClientRect(), i = Math.floor((e.clientY - r.top) / cell.height), j = Math.floor((e.clientX - r.left) / cell.width);
    return i >= 0 && j >= 0 && i < frame.rows && j < frame.columns ? placeAt(look.view, frame.top + i, frame.left + j) : null;
  }
  function say(e: PointerEvent): void {
    const at = e.pointerType === "touch" || e.buttons ? null : under(e);
    probe.hidden = !at;
    if (!at) return;
    probe.textContent = readingOf(at, elementAt(value, at) as Scalar, look!.pixels);
    // next to the mouse; of a small matrix below all of it, where it is in front of no number
    const { offsetWidth: w, offsetHeight: h } = probe, r = box.getBoundingClientRect(), small = cell.width === 0;
    probe.style.left = `${Math.max(6, Math.min(innerWidth - w - 6, small ? r.left + (r.width - w) / 2 : e.clientX + 14))}px`;
    probe.style.top = `${small ? Math.min(innerHeight - h - 6, r.bottom + 4) : e.clientY + 20 + h < innerHeight ? e.clientY + 20 : e.clientY - h - 10}px`;
  }
  let from: { x: number; y: number; top: number; left: number; far: boolean } | null = null;
  box.addEventListener("pointerdown", (e) => { if (e.button) return; from = { x: e.clientX, y: e.clientY, top: frame.top, left: frame.left, far: false }; probe.hidden = true; box.setPointerCapture(e.pointerId); });
  box.addEventListener("pointercancel", () => { from = null; });
  box.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false }); // or the browser takes a slide for a throw, and the next press, on whatever button, only stops that
  box.addEventListener("pointermove", (e) => {
    if (!from) { say(e); return; }
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    from.far ||= Math.hypot(dx, dy) > 6;
    if (from.far) slide(from.top - dy / cell.height, from.left - dx / cell.width);
  });
  box.addEventListener("pointerup", (e) => {
    if (!from) return;
    const { x, y, far } = from, dx = e.clientX - x, dy = e.clientY - y;
    from = null;
    if (far) { if (whole && Math.abs(dx) > 40 && Math.abs(dx) > 2 * Math.abs(dy)) doing.turn(dx < 0 ? 1 : -1); return; }
    const at = under(e);
    if (at) doing.pick(at);
  });
  box.addEventListener("pointerleave", () => { probe.hidden = true; });
  /** What the wheel has turned and is not a whole row yet. */
  let rest = { x: 0, y: 0 };
  box.addEventListener("wheel", (e) => {
    if (whole) return;
    e.preventDefault();
    const by = e.deltaMode === 1 ? 30 : 1, [x, y] = e.shiftKey && !e.deltaX ? [e.deltaY, 0] : [e.deltaX, e.deltaY];
    rest = { x: rest.x + (x * by) / Math.max(20, cell.width), y: rest.y + (y * by) / Math.max(20, cell.height) };
    const [di, dj] = [Math.trunc(rest.y), Math.trunc(rest.x)];
    rest = { x: rest.x - dj, y: rest.y - di };
    slide(frame.top + di, frame.left + dj);
  }, { passive: false });
  box.addEventListener("keydown", (e) => {
    const by = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, [number, number] | undefined>)[e.key];
    if (!by || !look) return;
    e.preventDefault(); e.stopPropagation();
    const { view, picked } = look, [n, m] = lengths(view), i = view.at[view.row]! + (picked ? by[0] : 0), j = (view.column === null ? 0 : view.at[view.column]!) + (picked ? by[1] : 0);
    if (i >= 0 && j >= 0 && i < n && j < m) doing.pick(placeAt(view, i, j));
  });
  return { box, draw, slideTo: slide, frame: () => frame, dot: () => cell.width, fit: () => fit, zooms: () => fit < DOT, whole: () => whole };
}
