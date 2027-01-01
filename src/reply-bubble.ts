// What a block came to, said by it: a small bubble with its tip at the block, and nothing in it but the result. It goes by itself, sooner the less there is to read, or with the next press anywhere else;
// while the mouse is on it, it stays. Of a table there is the table, as it is printed, or its first corner when it is large. Pressed, it opens what there is more to see: value-panel.ts.
// created 2026-12-31 by Claude Code, the words out of dialogs.ts
import { el } from "./dialogs.ts";
import { T } from "./strings.ts";
import { frameOf, hasMore, partIn, viewOf } from "./tensor-view.ts";
import { at as elementAt, shapeOf } from "./tensor/index.ts";
import { type Many, shortElement, sizeText } from "./values.ts";

/** How long it stays, in seconds: at least, for each number or so many letters more, and at most. */
const LEAST = 2.5, EACH = 0.2, LETTERS = 12, MOST = 7, AWAY = 10, EDGE = 8;
interface More { /** A picture to be seen with it. */ image?: { src: string; pixelated: boolean }; /** How many things there are to read. */ parts?: number; open?: () => void }
let gone = (): void => {};
/** There is one at a time. */
export const hush = (): void => gone();

export function answer(what: string | HTMLElement, at: DOMRect, { image, parts, open }: More = {}): void {
  hush();
  const a = el("div", "answer"), off = new AbortController(), on = { capture: true, signal: off.signal };
  a.append(what);
  if (image) { const pic = el("img"); pic.src = image.src; pic.alt = ""; if (image.pixelated) pic.style.imageRendering = "pixelated"; a.prepend(pic); a.classList.add("with-picture"); }
  a.setAttribute("role", "status");
  let timer = 0;
  gone = () => { clearTimeout(timer); off.abort(); a.remove(); gone = () => {}; };
  const wait = (seconds: number): void => { clearTimeout(timer); timer = window.setTimeout(hush, 1000 * seconds); };
  const length = Math.min(MOST, LEAST + EACH * (parts ?? (typeof what === "string" ? what.length / LETTERS : 0)));
  window.addEventListener("pointerdown", (e) => { if (!open || !(e.target instanceof Node) || !a.contains(e.target)) hush(); }, on);
  window.addEventListener("wheel", hush, { ...on, passive: true });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") hush(); }, on);
  if (open) {
    a.classList.add("opens"); a.title = T.resultMore;
    a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") clearTimeout(timer); });
    a.addEventListener("pointerleave", () => wait(1));
    a.addEventListener("click", () => { hush(); open(); });
  }
  document.body.append(a);
  // under it, or over it; what can be set about the block has one of the two already
  const w = a.offsetWidth, h = a.offsetHeight, sheet = document.querySelector(".option-sheet")?.getBoundingClientRect(), x = at.left + at.width / 2;
  const left = Math.max(EDGE, Math.min(innerWidth - w - EDGE, x - w / 2)), tops = { below: at.bottom + AWAY, above: at.top - AWAY - h };
  const free = (side: "below" | "above"): boolean => { const top = tops[side]; return top >= EDGE && top + h <= innerHeight - EDGE && !(sheet && sheet.left < left + w && sheet.right > left && sheet.top < top + h && sheet.bottom > top); };
  const side = free("below") || !free("above") ? "below" : "above";
  a.dataset.side = side;
  a.style.left = `${left}px`; a.style.top = `${Math.max(EDGE, Math.min(innerHeight - h - EDGE, tops[side]))}px`;
  a.style.setProperty("--tip", `${Math.max(14, Math.min(w - 14, x - left))}px`);
  wait(length);
}

/** All of an axis that is as short as this, and of a longer one so many. */
const ROWS = (n: number): number => (n <= 8 ? n : 4), COLUMNS = 6;
const printed = (text: string): string => text.replaceAll("-", "−");
/** A table with one axis or more, said in a bubble. `open`: it was pressed. */
export function answerTable(value: Many, at: DOMRect, open: () => void): void {
  const shape = shapeOf(value), view = viewOf(shape), across = (n: number): number => (n <= COLUMNS + 2 ? n : COLUMNS);
  const first = frameOf(view, shape, ROWS), m = view.column === null ? 1 : shape[view.column]!, frame = { ...first, columns: across(m) }, part = partIn(value, view, frame);
  const right = frame.columns < m, down = frame.rows < shape[view.row]!, grid = el("div", "value-grid print"), put = (text: string, cls = ""): void => { grid.append(el("span", `reply-place ${cls}`, text)); };
  for (let i = 0; i < frame.rows; i++) {
    for (let j = 0; j < frame.columns; j++) { const text = printed(shortElement(elementAt(part, [i, j]))); put(text, text === "0" ? "zero" : ""); }
    if (right) put("⋯");
  }
  if (down) for (let j = 0; j < frame.columns + (right ? 1 : 0); j++) put(j < frame.columns ? "⋮" : "⋱");
  grid.style.gridTemplateColumns = `repeat(${frame.columns + (right ? 1 : 0)}, max-content)`;
  const box = el("div", "reply-table");
  box.append(grid);
  if (right || down || hasMore(shape, (n) => n)) box.append(el("small", "", sizeText(shape))); // that is not all of it
  answer(box, at, { parts: frame.rows * frame.columns, open });
}
