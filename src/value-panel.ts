// What a table came to, to be looked at: a small window over the page that stays until it is closed. Of a block the result is said in a bubble first (reply-bubble.ts), and this opens when that is pressed. The numbers are what is seen first (value-sheet.ts); when it was worked out, and what can
// be done with it, stand round them, small. Nothing in it works anything out again, and it does not follow what happens afterwards, but says when the blocks have changed since. From here one gets to the block
// that was written for a number, and can take the values: a table of its own, which nothing that is done to it leads back from.
// Of a large one a part is seen: which axes and which page, tensor-view.ts says; the little map says where in the page that is. Only the scale of the colours needs all the numbers, once.
// created 2026-12-31 by Claude Code
import { el } from "./dialogs.ts";
import { MOST_AXES, MOST_PLACES, elementName, placesOfShape } from "./project.ts";
import { T } from "./strings.ts";
import { type Scale, dotsOf } from "./tensor-colours.ts";
import { goTo, inFrame, moved, viewOf, wordsIn } from "./tensor-view.ts";
import { scaleBar } from "./scale-bar.ts";
import { type Scalar, at as elementAt, flat, isComplex, largest, shapeOf } from "./tensor/index.ts";
import { type Many, sizeText, typedElement } from "./values.ts";
import { createSheet, readingOf } from "./value-sheet.ts";
import { type Bar, closeBar, openBar, setNear, stayInside, viewBar } from "./view-bar.ts";

/** As many numbers can be put into a table by hand or taken into one: each of them is a block. */
export const MOST_TAKEN = 256;
/** What is put down as a table: its size, by the name of the place what is typed there, and what is in all other places if that is not 0. */
export interface Taken { shape: readonly number[]; cells: ReadonlyMap<string, number | string>; fill?: number | string }
/** One axis or more. `still`: whether what it came from is as it was. `source`: shows the block that this place was written in, or without a place the one for all of them; says what it found. `take`: puts down a table with these in it. */
export interface Shown {
  value: Many;
  /** Whose it is and when, in words. */
  says: (time: string) => string;
  /** When it was worked out, if that is not now. */
  then?: Date;
  still: () => boolean;
  source: (at: readonly number[] | null) => "found" | "whole" | "gone";
  take: (taken: Taken) => void;
}
let open: { box: HTMLElement; stale: HTMLElement; still: () => boolean } | null = null;
export function closePanel(): void { if (open) closeBar(); open?.box.remove(); open = null; }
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

/** Room for the numbers, whatever else is in the window. */
const room = (): { width: number; height: number } => ({ width: Math.min(700, innerWidth - 46), height: Math.max(130, Math.min(470, innerHeight - 270)) });
/** How sizes become colours, for every result that is looked at from now on: one that is held stays the same from one result to the next, so that they can be compared. */
let scale: Scale = { decades: 0, lock: null };
/** As large as a dot can be made. */
const LARGEST_DOT = 48;
export function showValue({ value, says, then = new Date(), still, source, take }: Shown, near: DOMRect): void {
  closePanel();
  const shape = shapeOf(value), box = el("div", "value-panel"), when = says(then.toLocaleTimeString([], { hourCycle: "h23" }));
  box.setAttribute("role", "dialog"); box.setAttribute("aria-label", T.resultTitle);
  const button = (text: string, cls: string, run: () => void, title = ""): HTMLButtonElement => { const b = el("button", `btn ${cls}`, text); b.type = "button"; if (title) { b.title = title; b.setAttribute("aria-label", title); } b.addEventListener("click", run); return b; };
  let view = viewOf(shape), pixels = false, largestOf: number | null = null, dot: number | null = null, picked = false;
  const most = (): number => scale.lock ?? (largestOf ??= largest(value));
  const sheet = createSheet(value, room, { pick: (at) => { const same = picked && String(at) === String(view.at); view = goTo(view, shape, at); picked = !same; draw(true); }, turn, slid: tell, dots: (part) => dotsOf(part, most(), scale.decades) });

  // what it is, and how it is looked at
  const head = el("div", "value-head"), stale = el("span", "value-stale", T.resultStale), looks = el("span", "value-looks"), asNumbers = button(T.lookNumbers, "", () => { pixels = false; draw(true); }), asPixels = button(T.lookPixels, "", () => { pixels = true; draw(true); });
  stale.hidden = true;
  looks.append(asNumbers, asPixels);
  head.append(el("b", "", shape.length === 1 ? T.vectorSize(shape[0]!) : sizeText(shape)), stale, looks, button("×", "value-close", closePanel, T.close));

  // which part of it: there when it is not all to be seen
  const where = el("div", "value-where"), map = el("div", "value-map"), here = el("div", ""), pages = shape.length > 2, back = button("‹", "value-turn", () => turn(-1), T.pageBack), on = button("›", "value-turn", () => turn(1), T.pageOn);
  const which = button("", "value-which", () => { bar = viewBar(shape, view, (v) => { view = v; picked = true; draw(true); }); openBar(bar, which.getBoundingClientRect()); }, T.lookPlaces), home = button(T.resultBack, "value-home", () => draw(true));
  let bar: Bar | null = null;
  map.append(here);
  where.append(map, ...(pages ? [back, on] : []), which, home);
  /** The blue part goes under the finger, and at an edge of the map there is the end of the table. */
  const toMap = (e: PointerEvent): void => {
    const r = map.getBoundingClientRect(), q = here.getBoundingClientRect(), { rows, columns } = sheet.frame(), share = (at: number, part: number, all: number): number => Math.max(0, Math.min(1, (at - part / 2) / Math.max(1, all - part)));
    sheet.slideTo(share(e.clientY - r.top, q.height, r.height) * (shape[view.row]! - rows), share(e.clientX - r.left, q.width, r.width) * ((view.column === null ? 1 : shape[view.column]!) - columns));
  };
  map.addEventListener("pointerdown", (e) => { map.setPointerCapture(e.pointerId); toMap(e); });
  map.addEventListener("pointermove", (e) => { if (map.hasPointerCapture(e.pointerId)) toMap(e); });

  // what can be done with it, and what is in the place that was picked
  const tones = el("div", "value-scale"), zoom = el("span", "scale-kind"), larger = button("＋", "zoom-more", () => { dot = Math.min(LARGEST_DOT, 2 * sheet.dot()); draw(true); }, T.zoomMore);
  const smaller = button("−", "zoom-less", () => { const d = Math.floor(sheet.dot() / 2); dot = d > sheet.fit() ? d : null; draw(true); }, T.zoomLess);
  zoom.append(el("span", "scale-many", T.zoomWord), smaller, larger);
  const tone = scaleBar(() => ({ ...scale, most: pixels ? most() : 0 }), (to) => { scale = to; draw(false); }, [zoom]);
  tones.append(tone.box);
  const row = el("div", "value-row"), said = el("p", "value-said");
  row.append(button(T.resultSource, "", () => { const got = source(picked ? view.at : null); if (got !== "found") said.textContent = got === "whole" ? T.resultNoSource : T.resultGone; }),
    button(T.resultTake, "", () => { const taken = takenFrom(value); if (taken) take(taken); else said.textContent = T.resultCannotTake(MOST_TAKEN); }));

  function turn(by: 1 | -1): void { if (view.page === null) return; view = moved(view, shape, view.page, by); bar?.show(view); draw(picked); }
  /** Which part it is by now. */
  function tell(): void {
    const { top, left, rows, columns } = sheet.frame(), n = shape[view.row]!, m = view.column === null ? 1 : shape[view.column]!, share = (part: number, all: number): string => `${(100 * part) / all}%`;
    map.style.visibility = sheet.whole() ? "hidden" : "";
    const least = 16; // of 100: a dot that can be seen, and it reaches both ends
    const [w, h] = [Math.max(least, (100 * columns) / m), Math.max(least, (100 * rows) / n)];
    Object.assign(here.style, { width: `${w}%`, height: `${h}%`, left: share((100 - w) * left, 100 * Math.max(1, m - columns)), top: share((100 - h) * top, 100 * Math.max(1, n - rows)) });
    which.textContent = wordsIn(view, shape, sheet.frame());
    home.disabled = !picked || inFrame(view, sheet.frame());
    if (view.page !== null) { back.disabled = view.at[view.page] === 0; on.disabled = view.at[view.page] === shape[view.page]! - 1; }
    said.textContent = picked ? readingOf(view.at, elementAt(value, view.at), pixels) : when;
    said.classList.toggle("on", picked);
  }
  function draw(to: boolean): void {
    sheet.draw({ view, picked, pixels, dot }, to && picked);
    where.hidden &&= !pages && sheet.whole() && !(pixels && sheet.zooms()); // once there it stays, so that nothing moves when one goes from the numbers to the picture
    map.hidden &&= sheet.whole() && !(pixels && sheet.zooms());
    for (const [b, yes] of [[asNumbers, !pixels], [asPixels, pixels]] as const) { b.classList.toggle("on", yes); b.setAttribute("aria-pressed", String(yes)); }
    tones.hidden = !pixels;
    if (pixels) { tone.show(); smaller.disabled = dot === null; larger.disabled = !sheet.zooms() || sheet.dot() >= LARGEST_DOT; }
    tell();
    if (box.isConnected) stayInside(box);
  }
  where.hidden = map.hidden = true;
  draw(false);
  box.append(head, where, sheet.box, tones, row, said);
  document.body.append(box);
  setNear(box, near);
  open = { box, stale, still };
  lookAgain();
}
