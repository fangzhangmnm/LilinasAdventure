// Dragging a sprite's card to another row puts the sprite into that scene. A mouse drags at once; a finger or a pen
// scrolls the list, so it has to stay on the card for a moment first. created 2026-12-27 by Claude Code
import { DRAG, within, type Point } from "./carry.ts";

/** How long (ms) a finger stays on a card before it picks the card up. Shorter than the long press that opens a menu. */
const PICK_UP = 300;
/** This close (px) to the top or bottom of the list, the list scrolls along. */
const EDGE = 28, STEP = 6;

export interface SpriteDragHooks {
  /** Something else has the hand. */
  busy: () => boolean;
  /** The row of a sprite: its scene, or null right under the app. */
  rowOf: (sprite: string) => string | null;
  moveTo: (sprite: string, row: string | null) => void;
}

/** `list` holds, one after another, the heads of the rows (`data-row`: a scene, or "" for the app), each followed by its cards (`.cell .card[data-id]`). */
export function createSpriteDrag(list: HTMLElement, h: SpriteDragHooks): void {
  let cancel: (() => void) | null = null, holding = false;
  const heads = (): HTMLElement[] => [...list.querySelectorAll<HTMLElement>("[data-row]")];
  /** What can be seen of the rows: the strip on top covers some. */
  const view = (): DOMRect => {
    const r = list.getBoundingClientRect(), top = Math.max(r.top, list.querySelector(".adders")?.getBoundingClientRect().bottom ?? r.top);
    return new DOMRect(r.left, top, r.width, Math.max(0, r.bottom - top));
  };
  /** The whole row counts, and the empty ground below it. */
  const headAt = (p: Point): HTMLElement | undefined => (within(view(), p) ? heads().filter((q) => q.getBoundingClientRect().top <= p.y).at(-1) ?? heads()[0] : undefined);

  list.addEventListener("dragstart", (e) => e.preventDefault()); // the browser's own dragging of pictures
  list.addEventListener("touchmove", (e) => { if (holding && e.cancelable) e.preventDefault(); }, { passive: false }); // or the list scrolls away under it
  list.addEventListener("contextmenu", (e) => { if (holding) e.preventDefault(); });

  list.addEventListener("pointerdown", (start) => {
    const card = start.target instanceof Element ? start.target.closest<HTMLElement>(".cell .card[data-id]") : null;
    if (!card || !start.isPrimary || start.button !== 0 || cancel || h.busy() || heads().length < 2) return;
    const sprite = card.dataset.id!, from = { x: start.clientX, y: start.clientY }, box = card.getBoundingClientRect();
    const all = new AbortController(), on = { capture: true, signal: all.signal };
    let at: Point = from, ghost: HTMLElement | null = null, over: HTMLElement | undefined, moved = false, frame = 0;

    const show = (): void => {
      ghost!.style.transform = `translate(${at.x - from.x}px, ${at.y - from.y}px)`;
      const head = moved ? headAt(at) : undefined, next = head && (head.dataset.row || null) !== h.rowOf(sprite) ? head : undefined;
      if (next === over) return;
      over?.classList.remove("into"); next?.classList.add("into");
      over = next;
    };
    const scroll = (): void => {
      frame = requestAnimationFrame(scroll);
      const r = view();
      if (!moved || at.x < r.left || at.x > r.right) return;
      const by = at.y < r.top + EDGE ? -STEP : at.y > r.bottom - EDGE ? STEP : 0;
      if (by) { list.scrollTop += by; show(); }
    };
    const pickUp = (): void => {
      if (h.busy()) { end(); return; }
      holding = true;
      ghost = card.cloneNode(true) as HTMLElement;
      ghost.removeAttribute("data-id");
      ghost.classList.add("held");
      Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
      document.body.append(ghost);
      card.classList.add("away");
      show();
      frame = requestAnimationFrame(scroll);
    };
    const timer = start.pointerType === "mouse" ? undefined : setTimeout(pickUp, PICK_UP);
    const end = (): void => {
      clearTimeout(timer); cancelAnimationFrame(frame);
      all.abort();
      ghost?.remove(); over?.classList.remove("into"); card.classList.remove("away");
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
      if (moved) noClick();
      if (to) h.moveTo(sprite, to.dataset.row || null);
    }, on);
    window.addEventListener("pointercancel", end, on);
    window.addEventListener("pointerdown", () => { if (ghost) noClick(); end(); }, on); // a second finger
    window.addEventListener("keydown", (e) => { if (e.key !== "Escape" || !ghost) return; e.preventDefault(); e.stopImmediatePropagation(); end(); window.addEventListener("pointerup", noClick, { capture: true, once: true }); }, on);
  });
}
