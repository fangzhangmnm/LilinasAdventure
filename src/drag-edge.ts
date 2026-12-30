// An edge between two parts of the page that is taken hold of and moved: that of the palette (palette.ts), and that between the stage and the scripts (split.ts).
// created 2026-12-30 by Claude Code, out of palette.ts
export interface Edge {
  /** The hand has closed on it. What it answers is told each place the hand goes to from there; null: not now. */
  hold: (e: PointerEvent) => ((at: PointerEvent) => void) | null;
  /** Let go of, after it was moved. */
  done: () => void;
  /** Pressed twice: where it usually is. */
  usual: () => void;
}
export function letEdgeMove(grip: HTMLElement, { hold, done, usual }: Edge): void {
  grip.addEventListener("pointerdown", (e) => {
    const go = e.button ? null : hold(e);
    if (!go) return;
    e.preventDefault(); e.stopPropagation();
    grip.setPointerCapture(e.pointerId); grip.classList.add("held");
    const over = new AbortController();
    let moved = false;
    grip.addEventListener("pointermove", (m) => { if (!moved && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 3) return; moved = true; go(m); }, { signal: over.signal });
    const end = (): void => { over.abort(); grip.classList.remove("held"); if (moved) done(); };
    for (const k of ["pointerup", "pointercancel"] as const) grip.addEventListener(k, end, { signal: over.signal });
  });
  grip.addEventListener("dblclick", usual);
}
