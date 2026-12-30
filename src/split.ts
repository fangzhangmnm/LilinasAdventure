// The edge between the stage with its cards and the scripts: how much of the page each has. It is taken hold of, and remembered on this device (view.ts) as a
// share of the page, one for a page that is wider than high and one for an upright one. What a share comes to in pixels, and the least of each, is in styles.css.
// created 2026-12-30 by Claude Code
import { letEdgeMove } from "./drag-edge.ts";
import type { View } from "./view.ts";

export type Split = Pick<View, "beside" | "above">;
const upright = matchMedia("(max-aspect-ratio: 1/1)"); // as in styles.css

export function placeSplit(main: HTMLElement, { beside, above }: Split): void {
  for (const [name, share] of [["beside", beside], ["above", above]] as const) {
    main.classList.toggle(`set-${name}`, share !== null);
    if (share === null) main.style.removeProperty(`--${name}`); else main.style.setProperty(`--${name}`, String(share));
  }
}
/** `side`: the stage with its cards. `now` is what is set; `changed` is told once, on letting go. */
export function letSplitMove(main: HTMLElement, side: HTMLElement, grip: HTMLElement, now: () => Split, changed: (split: Split) => void): void {
  /** What it comes to, which is not always what the hand asked for. */
  const share = (): number => { const s = side.getBoundingClientRect(), m = main.getBoundingClientRect(); return upright.matches ? s.height / m.height : s.width / m.width; };
  const as = (n: number | null): Split => (upright.matches ? { ...now(), above: n } : { ...now(), beside: n });
  letEdgeMove(grip, {
    hold(e) {
      const m = main.getBoundingClientRect(), from = share(), onLeft = side.getBoundingClientRect().left - m.left < 1;
      return (at) => placeSplit(main, as(from + (upright.matches ? (at.clientY - e.clientY) / m.height : ((at.clientX - e.clientX) * (onLeft ? 1 : -1)) / m.width)));
    },
    done: () => changed(as(share())),
    usual: () => { placeSplit(main, as(null)); changed(as(null)); },
  });
}
