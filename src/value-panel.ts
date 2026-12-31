// What a table came to, to be looked at: a small window over the page that stays until it is closed. It says what was worked out and when; nothing in it works anything out again, and
// it does not follow what happens afterwards, but says when the blocks have changed since. A number that is tapped says its index and all its digits. From here one gets to the block that was written for it,
// and can take the values: a table of its own, which nothing that is done to it leads back from. created 2026-12-31 by Claude Code
import { el } from "./dialogs.ts";
import { LONGEST_AXIS, elementName, placesIn } from "./project.ts";
import { T } from "./strings.ts";
import { type Scalar, at as elementAt, flat, isComplex, shapeOf } from "./tensor/index.ts";
import { type Many, elementText, sizeText, typedElement } from "./values.ts";

/** One axis or two. `still`: whether what it came from is as it was. `source`: shows the block that this place was written in; says what it found. `take`: puts down a table with these in it. */
export interface Shown {
  value: Many;
  /** Whose it is and when, in words. */
  says: (time: string) => string;
  still: () => boolean;
  source: (at: readonly number[]) => "found" | "whole" | "gone";
  take: (shape: readonly number[], cells: ReadonlyMap<string, number | string>) => void;
}
let open: { box: HTMLElement; stale: HTMLElement; still: () => boolean } | null = null;
export function closePanel(): void { open?.box.remove(); open = null; }
/** Something has changed: is it what this was worked out from? */
export function lookAgain(): void { if (open?.stale.hidden && !open.still()) open.stale.hidden = false; }

const finite = (x: Scalar): boolean => (typeof x === "number" ? Number.isFinite(x) : Number.isFinite(x.re) && Number.isFinite(x.im));
/** As they would be typed into a table; null: that cannot be. One that is complex stays complex, though nothing in it has an i to show: then the first says + 0i. */
export function cellsFor(value: Many): Map<string, number | string> | null {
  const shape = shapeOf(value), all = flat(value);
  if (shape.length > 2 || shape.some((n) => n < 1 || n > LONGEST_AXIS) || !all.every(finite)) return null;
  const plain = isComplex(value) && all.every((x) => typeof x !== "number" && x.im === 0);
  return new Map(placesIn(shape).map((q, i) => { const x = all[i]!; return [elementName(q), typeof x === "number" ? x : x.im === 0 && !(plain && i === 0) ? x.re : typedElement(x)]; }));
}

export function showValue({ value, says, still, source, take }: Shown, near: DOMRect): void {
  closePanel();
  const shape = shapeOf(value), box = el("div", "value-panel"), head = el("div", "value-head"), shut = el("button", "btn", T.close), said = el("p", "value-said", T.resultPick), stale = el("p", "value-stale", T.resultStale);
  box.setAttribute("role", "dialog"); box.setAttribute("aria-label", T.resultTitle);
  stale.hidden = true;
  const title = el("div", "");
  title.append(el("b", "", `${T.resultTitle} ${shape.length === 1 ? T.vectorSize(shape[0]!) : sizeText(shape)}`), el("div", "value-when", says(new Date().toLocaleTimeString([], { hourCycle: "h23" }))));
  shut.addEventListener("click", closePanel);
  head.append(title, shut);
  const grid = el("div", "value-grid"), row = el("div", "value-row"), find = el("button", "btn", T.resultSource), get = el("button", "btn main", T.resultTake);
  let picked: readonly number[] = shape.map(() => 0), lit: HTMLElement | null = null;
  const tell = (q: readonly number[]): void => { picked = q; said.textContent = T.resultAt(q.join(", "), typedElement(elementAt(value, q))); };
  const [, n = 1] = shape, index = (text: string): void => { grid.append(el("span", "value-index", text)); };
  grid.style.gridTemplateColumns = `auto repeat(${n}, auto)`;
  if (shape.length === 2) { index(""); for (let j = 0; j < n; j++) index(String(j)); }
  placesIn(shape).forEach((q, k) => {
    if (k % n === 0) index(String(q[0]));
    const b = el("button", "value-place", elementText(elementAt(value, q)));
    b.type = "button"; b.dataset.at = q.join(" ");
    b.addEventListener("click", () => { lit?.classList.remove("on"); (lit = b).classList.add("on"); tell(q); });
    grid.append(b);
  });
  find.addEventListener("click", () => { const got = source(picked); if (got !== "found") said.textContent = got === "whole" ? T.resultNoSource : T.resultGone; });
  const cells = cellsFor(value);
  get.addEventListener("click", () => { if (cells) take(shape, cells); else said.textContent = T.resultCannotTake(LONGEST_AXIS); });
  row.append(find, get);
  box.append(head, stale, grid, said, row);
  document.body.append(box);
  const w = Math.max(box.offsetWidth, Math.min(340, innerWidth - 16)); box.style.width = `${w}px`; // the lines it says are of any length, and it stays as wide
  const h = box.offsetHeight, below = near.bottom + 10;
  box.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, near.left))}px`;
  box.style.top = `${Math.max(8, below + h < innerHeight - 8 ? below : near.top - h - 10 > 8 ? near.top - h - 10 : innerHeight - h - 8)}px`;
  open = { box, stale, still };
}
