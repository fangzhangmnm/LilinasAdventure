// Dragging a card: among the others like it, which make room, so that they change places. A sprite also goes onto the stage, where
// it then stands, onto the card of another scene, which it then belongs to, or into the bin.
// Input and scrolling: input.ts.
// created 2026-12-27 by Claude Code
import { within } from "./carry.ts";
import { onDrag, type Point } from "./input.ts";

/** This close (px) to an edge of the cards, they scroll along. */
const EDGE = 28, STEP = 6;

export interface CardDragHooks {
  destination?: HTMLElement;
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

  const tabAt = (p: Point): HTMLElement | undefined =>
    (h.moveTo && within(tabs.getBoundingClientRect(), p) ? [...tabs.querySelectorAll<HTMLElement>("[data-tab]")].find((q) => within(q.getBoundingClientRect(), p)) : undefined);

  box.addEventListener("dragstart", (e) => e.preventDefault()); // the browser's own dragging of pictures
  onDrag(box, start => {
    const card = start.target instanceof Element ? start.target.closest<HTMLElement>("[data-sort]") : null;
    if (!card || h.busy()) return;
    const id = card.dataset.id!, from = { x: start.clientX, y: start.clientY }, rect = card.getBoundingClientRect();
    let at: Point = from, ghost: HTMLElement | null = null, look: HTMLElement | null = null, over: HTMLElement | undefined, frame = 0;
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
      const tab = tabAt(at), next = tab && tab.dataset.tab !== h.tabOf!(id) ? tab : undefined;
      if (next !== over) { over?.classList.remove("into"); next?.classList.add("into"); over = next; }
      const binned = overBin();
      h.bin?.element.classList.toggle("into", binned);
      look?.remove();
      look = h.preview?.(id, at) ?? null;
      if (look) document.body.append(look);
      ghost!.hidden = !!look;
      ghost!.classList.toggle("clear", binned || (!!h.moveTo && within(tabs.getBoundingClientRect(), at)));
      makeRoom();
    };
    const scroll = (): void => {
      frame = requestAnimationFrame(scroll);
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
      ghost = card.cloneNode(true) as HTMLElement;
      for (const a of ["data-id", "data-tab", "data-sort"]) ghost.removeAttribute(a);
      ghost.style.setProperty("--c", getComputedStyle(card).getPropertyValue("--c")); // the colour of the box it was in
      ghost.classList.add("held");
      Object.assign(ghost.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
      document.body.append(ghost);
      card.classList.add("away");
      frame = requestAnimationFrame(scroll);
    };
    return {
      scroll: { strip: box, axis: box === tabs ? "x" : "y", destination: h.destination },
      move(p) {
        if (!ghost) pickUp();
        at = p;
        show();
      },
      end(p) {
        if (!ghost) return;
        cancelAnimationFrame(frame);
        ghost.remove(); look?.remove(); over?.classList.remove("into"); h.bin?.element.classList.remove("into"); card.classList.remove("away");
        for (const c of were) c.style.order = "";
        if (!p || !box.contains(card) || h.busy()) return;
        if (over) h.moveTo!(id, over.dataset.tab!);
        else if (overBin()) h.bin!.drop(id);
        else if (now.some((c, i) => c !== were[i])) h.sorted(now.map(c => c.dataset.id!));
        else h.drop?.(id, p);
      },
    };
  });
}
