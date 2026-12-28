// Dragging a sprite out of the box: onto the stage, where it then stands, or onto the tab of another scene, which it then
// belongs to. A mouse drags at once; a finger or a pen scrolls the box, so it has to stay on the sprite for a moment first.
// created 2026-12-27 by Claude Code
import { DRAG, within, type Point } from "./carry.ts";

/** How long (ms) a finger stays on a card before it picks the card up. Shorter than the long press that opens a menu. */
const PICK_UP = 300;
/** This close (px) to either end of the tabs, they scroll along. */
const EDGE = 28, STEP = 6;

export interface SpriteDragHooks {
  /** Something else has the hand. */
  busy: () => boolean;
  /** The tab of a sprite: its scene, or null right under the director. */
  tabOf: (sprite: string) => string | null;
  /** Let go over the tab of another scene, or of the director (null). */
  moveTo: (sprite: string, tab: string | null) => void;
  /** What it will look like where it is held, middle on `at`; null: it cannot be put down there. */
  preview: (sprite: string, at: Point) => HTMLElement | null;
  /** Let go anywhere else on the page. */
  drop: (sprite: string, at: Point) => void;
}

/** `box` holds the sprites (`.card[data-id]`), `tabs` the tabs (`data-tab`: a scene, or "" for the director). */
export function createSpriteDrag(box: HTMLElement, tabs: HTMLElement, h: SpriteDragHooks): void {
  let cancel: (() => void) | null = null, holding = false;
  const tabAt = (p: Point): HTMLElement | undefined =>
    (within(tabs.getBoundingClientRect(), p) ? [...tabs.querySelectorAll<HTMLElement>("[data-tab]")].find((q) => within(q.getBoundingClientRect(), p)) : undefined);

  box.addEventListener("dragstart", (e) => e.preventDefault()); // the browser's own dragging of pictures
  box.addEventListener("touchmove", (e) => { if (holding && e.cancelable) e.preventDefault(); }, { passive: false }); // or the box scrolls away under it
  box.addEventListener("contextmenu", (e) => { if (holding) e.preventDefault(); });

  box.addEventListener("pointerdown", (start) => {
    const card = start.target instanceof Element ? start.target.closest<HTMLElement>(".card[data-id]") : null;
    if (!card || !start.isPrimary || start.button !== 0 || cancel || h.busy()) return;
    const sprite = card.dataset.id!, from = { x: start.clientX, y: start.clientY }, rect = card.getBoundingClientRect();
    const all = new AbortController(), on = { capture: true, signal: all.signal };
    let at: Point = from, ghost: HTMLElement | null = null, look: HTMLElement | null = null, over: HTMLElement | undefined, moved = false, frame = 0;

    const show = (): void => {
      ghost!.style.transform = `translate(${at.x - from.x}px, ${at.y - from.y}px)`;
      const tab = moved ? tabAt(at) : undefined, next = tab && (tab.dataset.tab || null) !== h.tabOf(sprite) ? tab : undefined;
      if (next !== over) { over?.classList.remove("into"); next?.classList.add("into"); over = next; }
      look?.remove();
      look = moved ? h.preview(sprite, at) : null;
      if (look) document.body.append(look);
      ghost!.hidden = !!look;
      ghost!.classList.toggle("clear", within(tabs.getBoundingClientRect(), at));
    };
    const scroll = (): void => {
      frame = requestAnimationFrame(scroll);
      const r = tabs.getBoundingClientRect();
      if (!moved || !within(r, at)) return;
      const by = at.x < r.left + EDGE ? -STEP : at.x > r.right - EDGE ? STEP : 0;
      if (by) { tabs.scrollLeft += by; show(); }
    };
    const pickUp = (): void => {
      if (h.busy()) { end(); return; }
      holding = true;
      ghost = card.cloneNode(true) as HTMLElement;
      ghost.removeAttribute("data-id");
      ghost.classList.add("held");
      Object.assign(ghost.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
      document.body.append(ghost);
      card.classList.add("away");
      show();
      frame = requestAnimationFrame(scroll);
    };
    const timer = start.pointerType === "mouse" ? undefined : setTimeout(pickUp, PICK_UP);
    const end = (): void => {
      clearTimeout(timer); cancelAnimationFrame(frame);
      all.abort();
      ghost?.remove(); look?.remove(); over?.classList.remove("into"); card.classList.remove("away");
      cancel = null; holding = false;
    };
    /** The click that follows was not meant for the card. */
    const noClick = (): void => {
      const eat = (e: Event): void => { e.preventDefault(); e.stopImmediatePropagation(); };
      window.addEventListener("click", eat, true);
      setTimeout(() => window.removeEventListener("click", eat, true), 60);
    };
    cancel = end;

    window.addEventListener("pointermove", (e) => {
      if (e.pointerId !== start.pointerId) return;
      at = { x: e.clientX, y: e.clientY };
      if (!moved && Math.hypot(at.x - from.x, at.y - from.y) > DRAG) {
        if (!ghost && timer !== undefined) { end(); return; } // it scrolls
        moved = true;
        if (!ghost) pickUp();
      }
      if (ghost) show();
    }, on);
    window.addEventListener("pointerup", (e) => {
      if (e.pointerId !== start.pointerId) return;
      const to = over;
      end();
      if (!moved) return;
      noClick();
      if (to) h.moveTo(sprite, to.dataset.tab || null); else h.drop(sprite, at);
    }, on);
    window.addEventListener("pointercancel", end, on);
    window.addEventListener("pointerdown", () => { if (ghost) noClick(); end(); }, on); // a second finger
    window.addEventListener("keydown", (e) => { if (e.key !== "Escape" || !ghost) return; e.preventDefault(); e.stopImmediatePropagation(); end(); window.addEventListener("pointerup", noClick, { capture: true, once: true }); }, on);
  });
}
