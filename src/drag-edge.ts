// An edge between two parts of the page that is taken hold of and moved: that of the palette (palette.ts), and that between the stage and the scripts (split.ts).
// created 2026-12-30 by Claude Code, out of palette.ts
import { onDrag } from "./input.ts";
export interface Edge {
  /** The hand has closed on it. What it answers is told each place the hand goes to from there; null: not now. */
  hold: (e: PointerEvent) => ((at: {clientX:number; clientY:number}) => void) | null;
  /** Let go of, after it was moved. */
  done: () => void;
  /** Pressed twice: where it usually is. */
  usual: () => void;
}
export function letEdgeMove(grip: HTMLElement, { hold, done, usual }: Edge): void {
  onDrag(grip, e => {
    const go = hold(e);
    if (!go) return;
    e.preventDefault(); e.stopPropagation();
    grip.classList.add("held");
    return {
      move: p => go({clientX:p.x, clientY:p.y}),
      end(p, moved) {
        grip.classList.remove("held");
        if (moved && !p) go(e);
        if (moved && p) done();
      },
    };
  });
  grip.addEventListener("dblclick", usual);
}
