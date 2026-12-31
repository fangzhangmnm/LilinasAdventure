// What a table came to, to be looked at: a small window over the page that stays until it is closed. It says what was worked out and when; nothing in it works anything out again, and
// it does not follow what happens afterwards, but says when the blocks have changed since. A number that is tapped says its index and all its digits. From here one gets to the block that was written for it,
// and can take the values: a table of its own, which nothing that is done to it leads back from.
// As numbers or as a picture, and of a large one a part at a time: which part, tensor-view.ts says. Only that part is read, and gets something on the page; only the scale of the
// colours needs all of it, once. created 2026-12-31 by Claude Code
import { el } from "./dialogs.ts";
import { MOST_AXES, MOST_PLACES, elementName, placesOfShape } from "./project.ts";
import { T } from "./strings.ts";
import { dotsOf } from "./tensor-colours.ts";
import { DOTS, NUMBERS, type View, frameOf, goTo, hasMore, partOf, placeAt, turned, viewOf } from "./tensor-view.ts";
import { type Scalar, at as elementAt, flat, isComplex, largest, shapeOf } from "./tensor/index.ts";
import { type Many, elementText, sizeText, typedElement } from "./values.ts";
import { type Bar, setNear, viewBar } from "./view-bar.ts";

/** As many numbers can be put into a table by hand or taken into one: each of them is a block. */
export const MOST_TAKEN = 256;
/** What is put down as a table: its size, by the name of the place what is typed there, and what is in all other places if that is not 0. */
export interface Taken { shape: readonly number[]; cells: ReadonlyMap<string, number | string>; fill?: number | string }
/** One axis or more. `still`: whether what it came from is as it was. `source`: shows the block that this place was written in; says what it found. `take`: puts down a table with these in it. */
export interface Shown {
  value: Many;
  /** Whose it is and when, in words. */
  says: (time: string) => string;
  still: () => boolean;
  source: (at: readonly number[]) => "found" | "whole" | "gone";
  take: (taken: Taken) => void;
}
let open: { box: HTMLElement; stale: HTMLElement; still: () => boolean } | null = null;
export function closePanel(): void { open?.box.remove(); open = null; }
/** Something has changed: is it what this was worked out from? */
export function lookAgain(): void { if (open?.stale.hidden && !open.still()) open.stale.hidden = false; }

const finite = (x: Scalar): boolean => (typeof x === "number" ? Number.isFinite(x) : Number.isFinite(x.re) && Number.isFinite(x.im));
const typed = (x: Scalar): number | string => (typeof x === "number" ? x : x.im === 0 ? x.re : typedElement(x));
/** As they would be typed into a table; null: that cannot be. Of a large one only what is different from what most places have. One that is complex stays complex, though nothing in it has an i to show: then the first says + 0i. */
export function takenFrom(value: Many): Taken | null {
  const shape = shapeOf(value), many = placesOfShape(shape);
  if (!many || shape.length > MOST_AXES || many > MOST_PLACES) return null;
  const all = flat(value), index = (i: number): number[] => { const at: number[] = []; for (let d = shape.length - 1; d >= 0; d--) { at[d] = i % shape[d]!; i = Math.floor(i / shape[d]!); } return at; };
  const plain = isComplex(value) && all.every((x) => typeof x !== "number" && x.im === 0), first = (x: Scalar): string => typedElement(x);
  if (many <= MOST_TAKEN) return all.every(finite) ? { shape, cells: new Map(all.map((x, i) => [elementName(index(i)), plain && i === 0 ? first(x) : typed(x)])) } : null;
  const times = new Map<string, number>();
  let most = "", x0: Scalar = 0;
  for (const x of all) { const k = typedElement(x), n = (times.get(k) ?? 0) + 1; times.set(k, n); if (n > (times.get(most) ?? 0) || !most) { most = k; x0 = x; } if (times.size > MOST_TAKEN + 1) return null; }
  const cells = new Map<string, number | string>();
  for (const [i, x] of all.entries()) if (typedElement(x) !== most) { if (!finite(x) || cells.size === MOST_TAKEN) return null; cells.set(elementName(index(i)), typed(x)); }
  return finite(x0) ? { shape, cells, fill: plain ? first(x0) : typed(x0) } : null;
}

/** How large the picture is on the page, at most, and how large a dot of it. */
const PICTURE = 320, DOT = 40;
export function showValue({ value, says, still, source, take }: Shown, near: DOMRect): void {
  closePanel();
  const shape = shapeOf(value), box = el("div", "value-panel"), head = el("div", "value-head"), shut = el("button", "btn", T.close), said = el("p", "value-said", T.resultPick), stale = el("p", "value-stale", T.resultStale);
  box.setAttribute("role", "dialog"); box.setAttribute("aria-label", T.resultTitle);
  stale.hidden = true;
  const title = el("div", "");
  title.append(el("b", "", `${T.resultTitle} ${shape.length === 1 ? T.vectorSize(shape[0]!) : sizeText(shape)}`), el("div", "value-when", says(new Date().toLocaleTimeString([], { hourCycle: "h23" }))));
  shut.addEventListener("click", closePanel);
  head.append(title, shut);
  const grid = el("div", "value-grid"), picture = el("div", "value-picture"), row = el("div", "value-row"), find = el("button", "btn", T.resultSource), get = el("button", "btn main", T.resultTake);
  let view = viewOf(shape), pixels = false, most: number | null = null, picked = false;
  const reach = (): typeof DOTS => (pixels ? DOTS : NUMBERS), tell = (): void => { said.textContent = picked ? T.resultAt(view.at.join(", "), typedElement(elementAt(value, view.at))) : T.resultPick; };
  const to = (v: View, by: "hand" | "bar"): void => { view = v; picked = true; if (by === "hand") bar?.show(v); draw(); };
  const more = shape.length > 2 || hasMore(shape, NUMBERS), bar: Bar | null = more ? viewBar(shape, view, (v) => to(v, "bar")) : null;

  function drawNumbers(): void {
    const { top, left, rows, columns } = frameOf(view, shape, NUMBERS), part = partOf(value, view, NUMBERS), index = (text: string): void => { grid.append(el("span", "value-index", text)); };
    grid.replaceChildren();
    grid.style.gridTemplateColumns = `auto repeat(${columns}, max-content)`;
    if (view.column !== null) { index(""); for (let j = 0; j < columns; j++) index(String(left + j)); }
    for (let i = 0; i < rows; i++) {
      index(String(top + i));
      for (let j = 0; j < columns; j++) {
        const at = placeAt(view, top + i, left + j), b = el("button", "value-place", elementText(elementAt(part, [i, j])));
        b.type = "button"; b.dataset.at = at.join(" ");
        if (picked && String(at) === String(view.at)) b.classList.add("on");
        b.addEventListener("click", () => { for (const e of grid.querySelectorAll(".on")) e.classList.remove("on"); b.classList.add("on"); view = goTo(view, shape, at); picked = true; bar?.show(view); tell(); });
        grid.append(b);
      }
    }
  }
  /** Drawn once for each page: a dot for each number, in one image. */
  function drawPicture(): void {
    const { top, left, rows, columns } = frameOf(view, shape, DOTS), dots = dotsOf(partOf(value, view, DOTS), most ??= largest(value)), size = Math.max(1, Math.min(DOT, Math.floor(PICTURE / Math.max(rows, columns))));
    const image = el("canvas", ""), mark = el("div", "value-mark"), frame = el("div", "value-dots"), i = view.at[view.row]! - top, j = (view.column === null ? 0 : view.at[view.column]!) - left;
    image.width = columns; image.height = rows;
    image.getContext("2d")!.putImageData(new ImageData(dots.data, columns, rows), 0, 0);
    frame.style.width = `${columns * size}px`; frame.style.height = `${rows * size}px`;
    const large = Math.max(size, 6), off = (large - size) / 2;
    Object.assign(mark.style, { left: `${j * size - off}px`, top: `${i * size - off}px`, width: `${large}px`, height: `${large}px` });
    frame.append(image, ...(picked ? [mark] : []));
    let from: { x: number; y: number } | null = null;
    frame.addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY }; });
    frame.addEventListener("pointercancel", () => { from = null; });
    frame.addEventListener("pointerup", (e) => { // a tap picks a place, a swipe turns the page
      if (!from) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y, r = frame.getBoundingClientRect();
      from = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 2 * Math.abs(dy)) { if (more) to(turned(view, shape, dx < 0 ? 1 : -1, DOTS), "hand"); return; }
      if (Math.hypot(dx, dy) < 10) to(goTo(view, shape, placeAt(view, top + Math.floor((e.clientY - r.top) / size), left + Math.floor((e.clientX - r.left) / size))), "hand");
    });
    picture.replaceChildren(frame, el("p", "value-scale", T.lookScale(elementText(most))));
  }
  function draw(): void {
    grid.hidden = pixels; picture.hidden = !pixels;
    if (pixels) { grid.replaceChildren(); drawPicture(); } else { picture.replaceChildren(); drawNumbers(); }
    back.disabled = turned(view, shape, -1, reach()) === view || String(turned(view, shape, -1, reach()).at) === String(view.at);
    on.disabled = String(turned(view, shape, 1, reach()).at) === String(view.at);
    back.hidden = on.hidden = !hasMore(shape, reach());
    for (const [b, yes] of [[asNumbers, !pixels], [asPixels, pixels]] as const) { b.classList.toggle("on", yes); b.setAttribute("aria-pressed", String(yes)); }
    tell();
    // longer numbers than on the page before: it gets wider, and never narrower, so that the buttons stay where they are
    const more = grid.scrollWidth - grid.clientWidth, right = box.getBoundingClientRect().left + box.offsetWidth + more;
    if (box.isConnected && more > 0) { box.style.width = `${box.offsetWidth + more}px`; if (right > innerWidth - 8) box.style.left = `${Math.max(8, box.offsetLeft - (right - innerWidth + 8))}px`; }
  }
  const looks = el("div", "value-looks"), asNumbers = el("button", "btn", T.lookNumbers), asPixels = el("button", "btn", T.lookPixels), back = el("button", "btn value-turn", "‹"), on = el("button", "btn value-turn", "›");
  for (const [b, says] of [[back, T.pageBack], [on, T.pageOn]] as const) { b.title = says; b.setAttribute("aria-label", says); }
  asNumbers.addEventListener("click", () => { pixels = false; draw(); });
  asPixels.addEventListener("click", () => { pixels = true; draw(); });
  back.addEventListener("click", () => to(turned(view, shape, -1, reach()), "hand"));
  on.addEventListener("click", () => to(turned(view, shape, 1, reach()), "hand"));
  looks.append(asNumbers, asPixels, back, on);
  draw();
  find.addEventListener("click", () => { const got = source(view.at); if (got !== "found") said.textContent = got === "whole" ? T.resultNoSource : T.resultGone; });
  get.addEventListener("click", () => { const taken = takenFrom(value); if (taken) take(taken); else said.textContent = T.resultCannotTake(MOST_TAKEN); });
  row.append(find, get);
  box.append(head, stale, looks, ...(bar ? [bar.box] : []), grid, picture, said, row);
  document.body.append(box);
  box.style.width = `${Math.max(box.offsetWidth, Math.min(PICTURE + 40, innerWidth - 16))}px`; // the lines it says are of any length, and it stays as wide
  setNear(box, near);
  open = { box, stale, still };
}
