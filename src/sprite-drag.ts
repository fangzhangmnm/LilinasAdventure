// Dragging a card: among the others like it, which make room, so that they change places. A sprite also goes onto the stage, where
// it then stands, onto the card of another scene, which it then belongs to, or into the bin. A mouse drags at once; a finger or a
// pen scrolls, so it has to stay on the card for a moment first.
// created 2026-12-27 by Claude Code
import { DRAG, within, type Point } from "./carry.ts";

/** How long (ms) a finger stays on a card before it picks the card up. Shorter than the long press that opens a menu. */
const PICK_UP = 300;
/** This close (px) to an edge of the cards, they scroll along. */
const EDGE = 28, STEP = 6;

export interface CardDragHooks {
  /** Something else has the hand. */
  busy: () => boolean;
  /** Let go among the others: the ids of all of them as they are now. */
  sorted: (order: string[]) => void;
  /** The rest is for sprites. The scene one is in. */
  tabOf?: (id: string) => string | undefined;
  /** Let go over the card of another scene. */
  moveTo?: (id: string, tab: string) => void;
  /** What it will look like where it is held, middle on `at`; null: it cannot be put down there. */
  preview?: (id: string, at: Point) => HTMLElement | null;
  /** Where it is thrown away. */
  bin?: { element: HTMLElement; drop: (id: string) => void };
  /** Let go anywhere else on the page. */
  drop?: (id: string, at: Point) => void;
}

/** `box` holds the cards that change places (`[data-sort]`, with `data-id`), `tabs` those of the scenes (`data-tab`). */
export function createCardDrag(box: HTMLElement, tabs: HTMLElement, h: CardDragHooks): void {
  let cancel: (() => void) | null = null, holding = false;
  const tabAt = (p: Point): HTMLElement | undefined =>
    (h.moveTo && within(tabs.getBoundingClientRect(), p) ? [...tabs.querySelectorAll<HTMLElement>("[data-tab]")].find((q) => within(q.getBoundingClientRect(), p)) : undefined);

  box.addEventListener("dragstart", (e) => e.preventDefault()); // the browser's own dragging of pictures
  box.addEventListener("touchmove", (e) => { if (holding && e.cancelable) e.preventDefault(); }, { passive: false }); // or the box scrolls away under it
  box.addEventListener("contextmenu", (e) => { if (holding) e.preventDefault(); });

  box.addEventListener("pointerdown", (start) => {
    const card = start.target instanceof Element ? start.target.closest<HTMLElement>("[data-sort]") : null;
    if (!card || !start.isPrimary || start.button !== 0 || cancel || h.busy()) return;
    const id = card.dataset.id!, from = { x: start.clientX, y: start.clientY }, rect = card.getBoundingClientRect();
    const all = new AbortController(), on = { capture: true, signal: all.signal };
    let at: Point = from, ghost: HTMLElement | null = null, look: HTMLElement | null = null, over: HTMLElement | undefined, moved = false, frame = 0;
    // Only the CSS order changes while it is held: an element that is taken out of the page loses its finger.
    const were = [...box.querySelectorAll<HTMLElement>("[data-sort]")];
    let now = were;
    const arrange = (next: HTMLElement[]): void => { now = next; next.forEach((c, i) => { c.style.order = String(i); }); };
    const makeRoom = (): void => {
      if (!within(box.getBoundingClientRect(), at)) { if (now !== were) arrange(were); return; }
      const to = now.findIndex((c) => within(c.getBoundingClientRect(), at)), last = box.querySelector(".add");
      const place = to >= 0 ? to : last && within(last.getBoundingClientRect(), at) ? now.length - 1 : -1;
      if (place < 0 || now[place] === card) return;
      const next = now.filter((c) => c !== card);
      next.splice(place, 0, card);
      arrange(next);
    };

    const overBin = (): boolean => !!h.bin && within(h.bin.element.getBoundingClientRect(), at);
    const show = (): void => {
      ghost!.style.transform = `translate(${at.x - from.x}px, ${at.y - from.y}px)`;
      const tab = moved ? tabAt(at) : undefined, next = tab && tab.dataset.tab !== h.tabOf!(id) ? tab : undefined;
      if (next !== over) { over?.classList.remove("into"); next?.classList.add("into"); over = next; }
      const binned = moved && overBin();
      h.bin?.element.classList.toggle("into", binned);
      look?.remove();
      look = moved ? h.preview?.(id, at) ?? null : null;
      if (look) document.body.append(look);
      ghost!.hidden = !!look;
      ghost!.classList.toggle("clear", binned || (!!h.moveTo && within(tabs.getBoundingClientRect(), at)));
      if (moved) makeRoom();
    };
    const scroll = (): void => {
      frame = requestAnimationFrame(scroll);
      if (!moved) return;
      const step = (v: number, from: number, to: number): number => (v < from + EDGE ? -STEP : v > to - EDGE ? STEP : 0);
      for (const l of new Set([box, tabs])) {
        const r = l.getBoundingClientRect();
        if (!within(r, at)) continue;
        const { scrollLeft, scrollTop } = l;
        if (l === tabs) l.scrollLeft += step(at.x, r.left, r.right); else l.scrollTop += step(at.y, r.top, r.bottom);
        if (l.scrollLeft !== scrollLeft || l.scrollTop !== scrollTop) show();
      }
    };
    const pickUp = (): void => {
      if (h.busy()) { end(); return; }
      holding = true;
      ghost = card.cloneNode(true) as HTMLElement;
      for (const a of ["data-id", "data-tab", "data-sort"]) ghost.removeAttribute(a);
      ghost.style.setProperty("--c", getComputedStyle(card).getPropertyValue("--c")); // the colour of the box it was in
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
      ghost?.remove(); look?.remove(); over?.classList.remove("into"); h.bin?.element.classList.remove("into"); card.classList.remove("away");
      for (const c of were) c.style.order = "";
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
      if (to) h.moveTo!(id, to.dataset.tab!); else if (overBin()) h.bin!.drop(id); else if (now.some((c, i) => c !== were[i])) h.sorted(now.map((c) => c.dataset.id!)); else h.drop?.(id, at);
    }, on);
    window.addEventListener("pointercancel", end, on);
    window.addEventListener("pointerdown", () => { if (ghost) noClick(); end(); }, on); // a second finger
    window.addEventListener("keydown", (e) => { if (e.key !== "Escape" || !ghost) return; e.preventDefault(); e.stopImmediatePropagation(); end(); window.addEventListener("pointerup", noClick, { capture: true, once: true }); }, on);
  });
}
