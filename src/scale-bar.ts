// How the size of a number becomes the strength of its colour, and changing that: linear, or logarithmic over so many powers of ten; and which size has the full colour, the largest one or one that
// is held. Always the same buttons in the same places. Stands in the window of a result (value-panel.ts), and in one of its own next to a table (table-blocks.ts). What it does to a colour: tensor-colours.ts.
// Only looking: not in the project. created 2026-12-31 by Claude Code
import { ask, el, toast } from "./dialogs.ts";
import { T } from "./strings.ts";
import { type Scale, USUAL_DECADES, colourOf } from "./tensor-colours.ts";
import { elementText, typedNumber, writtenNumber } from "./values.ts";

const MOST_DECADES = 12;
/** `most`: what has the full colour right now. */
export type Now = Scale & { most: number };
/** In a few letters, with how many tables have it together. */
export const scaleText = ({ decades, lock, most }: Now, together = 1): string => T.scaleSays(decades, elementText(most), lock !== null, together);

/** `beside`: what else is in the first row. */
export function scaleBar(now: () => Now, change: (to: Scale) => void, beside: HTMLElement[] = []): { box: HTMLElement; show: () => void } {
  const box = el("div", "scale-bar");
  /** What it goes back to when it is logarithmic again. */
  let kept = now().decades || USUAL_DECADES;
  const set = (to: Partial<Scale>): void => { const { decades, lock } = now(); change({ decades, lock, ...to }); show(); };
  const button = (text: string, cls: string, run: () => void, title = ""): HTMLButtonElement => { const b = el("button", `btn ${cls}`, text); b.type = "button"; if (title) { b.title = title; b.setAttribute("aria-label", title); } b.addEventListener("click", run); return b; };
  const linear = button(T.menu.linear, "scale-linear", () => set({ decades: 0 })), log = button("Log", "scale-log", () => set({ decades: kept }));
  const by = (d: number) => () => { kept = Math.max(1, Math.min(MOST_DECADES, kept + d)); set({ decades: kept }); };
  const less = button("−", "scale-less", by(-1), T.scaleLess), more = button("＋", "scale-more", by(1), T.scaleMore), many = el("span", "scale-many");
  const hold = button(T.scaleHold, "scale-hold", () => { const { lock, most } = now(); set({ lock: lock === null ? most : null }); }, T.scaleHoldSays);
  const most = button("", "scale-most", () => void ask(T.scaleMost, String(now().most), { number: true }).then((text) => {
    if (text === null) return;
    const typed = typedNumber(text), n = typed === null ? NaN : writtenNumber(typed);
    if (typeof n !== "number" || !(n > 0) || n === Infinity) { toast(T.scaleOdd); return; }
    set({ lock: n });
  }), T.scaleMost);
  const pair = (cls: string, ...all: HTMLElement[]): HTMLElement => { const s = el("span", cls); s.append(...all); return s; };
  // what the colours mean: 0, and once round
  const key = pair("scale-key", ...([["0", 0, 0], ["1", 1, 0], ["i", 0, 1], ["−1", -1, 0], ["−i", 0, -1]] as const).map(([text, x, y]) => { const s = el("span", "", text), dot = el("i", ""); dot.style.background = `rgb(${colourOf(x, y, 1).join()})`; s.prepend(dot); return s; }));
  box.append(pair("scale-row", pair("scale-kind", linear, log), pair("scale-kind", less, many, more), ...beside), pair("scale-row", key, pair("scale-kind", hold, most))); // the limit is as long as its number: nothing stands after it
  function show(): void {
    const q = now();
    if (q.decades) kept = q.decades;
    for (const [b, yes] of [[linear, !q.decades], [log, q.decades > 0], [hold, q.lock !== null]] as const) { b.classList.toggle("on", yes); b.setAttribute("aria-pressed", String(yes)); }
    many.textContent = T.scaleDecades(kept);
    less.disabled = !q.decades || kept === 1; more.disabled = !q.decades || kept === MOST_DECADES;
    hold.disabled = !(q.most > 0);
    most.textContent = T.scaleUpTo(elementText(q.most));
  }
  show();
  return { box, show };
}
