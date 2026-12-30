// Who says what is wrong in the scripts. A block that is in sight says it itself. What is out of sight the director says from her card, and
// whose it is; where she is out of sight too, as beside the enlarged stage, it is a bar.
// One speaks at a time, and blocks come first: each says its own until it is answered. The director is answered once for all that she has;
// a block that comes in sight after that still says its own, unless that was what she said. What is in sight is looked at every frame: it changes with every scroll.
// created 2026-12-30 by Claude Code
import type { Diagnostic } from "./diagnostics.ts";
import { bar, el } from "./dialogs.ts";
import { T } from "./strings.ts";

/** Something that can be seen: how big it is, and a point where nothing lies over it. */
export interface Spot { box: DOMRect; x: number; y: number }
export interface AnnouncerHooks {
  /** The block, if it is in sight. */
  block: (d: Diagnostic) => Spot | null;
  /** The card of the director, if it is in sight. */
  director: () => Spot | null;
  /** The words together with whose they are: for those who do not see the block. */
  told: (d: Diagnostic) => string;
  /** Goes to the block; null: there is nowhere to go. */
  show: (d: Diagnostic) => (() => void) | null;
  /** What bubbles of blocks stay inside of. */
  scripts: HTMLElement;
  /** Something is being dragged: nobody speaks. */
  busy: () => boolean;
}
export interface Announcer {
  hear: (all: readonly Diagnostic[]) => void;
  look: () => void;
}

const TIP = 12, EDGE = 8;
type Side = "above" | "below" | "left" | "right";

/** Where `e` can be seen, if it can; `face`: the part of it to point at. What is said here is not in the way. */
export function inSight(e: Element, face: Element = e): Spot | null {
  const box = face.getBoundingClientRect(), y = box.top + Math.min(14, box.height / 2);
  if (!box.width || !box.height) return null;
  for (const part of [0.5, 0.15, 0.85]) {
    const x = box.left + box.width * part, over = document.elementsFromPoint(x, y).find((q) => !q.closest("#says, #bars, #toast, .answer"));
    if (over && e.contains(over)) return { box, x, y };
  }
  return null;
}

/** Beside `at`, on the first of these sides with room for it, with its tip there. */
function put(bubble: HTMLElement, at: Spot, sides: readonly Side[], within: DOMRect): void {
  const w = bubble.offsetWidth, h = bubble.offsetHeight, small = document.querySelector(".answer")?.getBoundingClientRect();
  const left = Math.max(EDGE, within.left), top = Math.max(EDGE, within.top), right = Math.min(innerWidth - EDGE, within.right), bottom = Math.min(innerHeight - EDGE, within.bottom);
  const under = small && small.top >= at.box.top && small.left < at.x + w / 2 && small.right > at.x - w / 2 ? Math.max(small.bottom, at.box.bottom) : at.box.bottom; // what the block answered stands there
  const corner = { above: at.box.top - TIP - h, below: under + TIP, left: at.box.left - TIP - w, right: at.box.right + TIP };
  const fits = { above: corner.above >= top, below: corner.below + h <= bottom, left: corner.left >= left, right: corner.right + w <= right };
  const side = sides.find((s) => fits[s]) ?? sides[0]!, upright = side === "above" || side === "below";
  const x = Math.max(left, Math.min(right - w, upright ? at.x - w / 2 : corner[side])), y = Math.max(top, Math.min(bottom - h, upright ? corner[side] : at.y - h / 2));
  bubble.dataset.side = side;
  bubble.style.left = `${x}px`; bubble.style.top = `${y}px`;
  bubble.style.setProperty("--tip", `${upright ? Math.max(16, Math.min(w - 16, at.x - x)) : Math.max(16, Math.min(h - 16, at.y - y))}px`);
}

export function createAnnouncer(hooks: AnnouncerHooks): Announcer {
  const says = el("div");
  says.id = "says";
  document.body.append(says);
  let all: readonly Diagnostic[] = [], away: Diagnostic[] = [];
  /** Its own words were answered; the director was answered while she had it, whichever she said. */
  const seen = new WeakSet<Diagnostic>(), heard = new WeakSet<Diagnostic>();
  const standing = new Map<string, { d: Diagnostic; more: number; box: HTMLElement }>();

  /** Who speaks there now says this, or nothing. What was there already stays the same element: a finger may be on it. */
  function stand(place: string, d: Diagnostic | undefined, more: number, make: (d: Diagnostic) => HTMLElement): HTMLElement | null {
    const old = standing.get(place);
    if (old && d && old.d === d && old.more === more) return old.box;
    old?.box.remove();
    standing.delete(place);
    if (!d) return null;
    const box = make(d);
    box.classList.add(d.severity);
    standing.set(place, { d, more, box });
    return box;
  }
  function bubble(id: string, text: string, buttons: { label: string; run: () => void }[]): HTMLElement {
    const box = el("div", "say");
    box.id = `say-${id}`;
    box.append(el("span", "", text));
    for (const b of buttons) { const e = el("button", "btn", b.label); e.addEventListener("click", b.run); box.append(e); }
    says.append(box);
    return box;
  }
  const worst = (list: Diagnostic[]): Diagnostic | undefined => (["error", "warning"] as const).map((s) => list.find((d) => d.severity === s)).find((d) => d) ?? list[0];
  const wording = (d: Diagnostic, more: number): string => [hooks.told(d), ...(more ? [T.warnMore(more)] : [])].join(T.gap);
  const choices = (d: Diagnostic): { label: string; run: () => void; keep?: boolean }[] => {
    const show = hooks.show(d);
    return [...(show ? [{ label: T.warnShow, keep: true, run: show }] : []), { label: T.warnOk, run: () => { seen.add(d); for (const q of away) heard.add(q); look(); } }];
  };

  function look(): void {
    if (!all.length && !standing.size) return;
    says.hidden = hooks.busy();
    if (says.hidden || document.querySelector("dialog[open]")) return; // nothing behind a dialog can be hit, so it would all seem out of sight
    const here = new Map<Diagnostic, Spot>();
    away = [];
    for (const d of all) {
      if (seen.has(d)) continue;
      const spot = hooks.block(d);
      if (spot) here.set(d, spot); else if (!heard.has(d)) away.push(d);
    }
    const own = worst([...here.keys()]), one = stand("block", own, 0, (d) => bubble("block", d.text, [{ label: T.warnOk, run: () => { seen.add(d); look(); } }]));
    if (own && one) put(one, here.get(own)!, ["above", "below", "right", "left"], hooks.scripts.getBoundingClientRect());
    const hers = own ? undefined : worst(away), more = away.length - 1, she = hers ? hooks.director() : null;
    const two = stand("director", she ? hers : undefined, more, (d) => bubble("director", wording(d, more), choices(d)));
    if (she && two) put(two, she, innerWidth < innerHeight ? ["below", "above"] : she.x > innerWidth / 2 ? ["left", "above"] : ["right", "above"], document.body.getBoundingClientRect());
    stand("bar", she ? undefined : hers, more, (d) => { bar("warn", wording(d, more), choices(d)); return document.getElementById("bar-warn")!; });
  }
  return { hear(list) { all = list; look(); }, look };
}
