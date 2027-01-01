// What can be set about a block, beside it while it is chosen: a small sheet over it, or below it where there is no room. A block only has on it what it is about; whatever else can be said
// of it is here, takes no room on the ground and moves nothing. Any block can have some: whoever defines it says so with offer(). Chosen is the block itself, or a number in it.
// What is not as usual leaves one letter on the block (HABIT_LETTERS in formula-rules.ts); here it is written out.
// Knows nothing about what a block is. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { el } from "./dialogs.ts";
import { type Pick, pick } from "./picks.ts";

/** `at`: where the button is, for what opens next to it. */
export type Option =
  | { kind: "press"; name: string; text: string; says?: string; idle?: boolean; run: (at: DOMRect) => void }
  | { kind: "pick"; name: string; says: string; choices: readonly { label: string; value: string }[]; now: string; take: (v: string) => void }
  | { kind: "note"; name: string; text: string };
type Offer = (b: Blockly.BlockSvg) => Option[];
const offers: Offer[] = [];
/** This kind of block has these, just now: asked again whenever something may have changed. Each presses in a line of its own kind; those that are picked have a line each. */
export function offer(of: Offer): void { offers.push(of); }
const optionsOf = (b: Blockly.BlockSvg): Option[] => offers.flatMap((of) => of(b));

const sheets = new Set<() => void>();
/** Something about a block is another now that no event tells of: how it is looked at. */
export function optionsChanged(): void { for (const later of sheets) later(); }

/** For whoever else shows something beside a block. */
export const whenOptionsChange = (run: () => void): void => { sheets.add(run); };

/** From the block; and on its right there can be a sign to drag a copy off (table-copy.ts). */
const AWAY = 10, COPY = 40;
/** One for the scripts. `ground`: what of the page they have. `busy`: something is in the hand. */
export function showOptions(ws: Blockly.WorkspaceSvg, ground: () => DOMRect, busy: () => boolean): void {
  const box = el("div", "option-sheet");
  box.setAttribute("role", "toolbar");
  box.addEventListener("mousedown", (e) => e.preventDefault()); // the block stays chosen
  let of: Blockly.BlockSvg | null = null, written = "";

  /** The chosen one, or the one that it is a number in. */
  function owner(): { b: Blockly.BlockSvg; all: Option[] } | null {
    const chosen = Blockly.getSelected();
    for (let b = chosen instanceof Blockly.BlockSvg && chosen.workspace === ws && !chosen.isDeadOrDying() ? chosen : null; b; b = b.getParent()) {
      const all = optionsOf(b);
      if (all.length) return { b, all };
      if (b.type !== "la_number" && !b.isShadow()) return null;
    }
    return null;
  }
  function line(all: Option[]): HTMLElement[] {
    const rows: HTMLElement[] = [], presses = el("div", "option-line");
    for (const o of all) {
      if (o.kind === "note") presses.append(el("span", `option-note opt-${o.name}`, o.text));
      else if (o.kind === "press") {
        const b = el("button", `btn opt-${o.name}`, o.text);
        b.type = "button"; b.disabled = !!o.idle; b.title = o.says ?? o.text; b.setAttribute("aria-label", o.says ?? o.text);
        b.addEventListener("click", () => o.run(b.getBoundingClientRect()));
        presses.append(b);
      } else {
        const p: Pick = pick(o.says, o.choices, () => o.now, o.take);
        p.group.dataset.option = o.name;
        rows.push(p.group);
      }
    }
    return [...(presses.childNodes.length ? [presses] : []), ...rows];
  }
  function place(): void {
    if (!of || !box.isConnected) return;
    let root = of;
    for (let q = of; (q = q.outputConnection?.targetBlock() as Blockly.BlockSvg); ) root = q;
    const own = of.pathObject.svgPath.getBoundingClientRect(), all = root.pathObject.svgPath.getBoundingClientRect(), g = ground();
    const seen = own.right > g.left && own.left < g.right && own.bottom > g.top && own.top < g.bottom;
    box.style.visibility = seen ? "" : "hidden";
    const { offsetWidth: w, offsetHeight: h } = box, within = (v: number, from: number, to: number): number => Math.max(from, Math.min(to, v));
    const left = within(own.left, g.left + 8, g.right - w - 8), top = within(own.top, g.top + 8, g.bottom - h - 8);
    // over it if that is free, else below, right, left; where nothing is, or least
    const others = ws.getTopBlocks(false).filter((b) => b !== of!.getRootBlock()).map((b) => b.getSvgRoot().getBoundingClientRect());
    const covered = (x: number, y: number): number => [all, all, ...others].reduce((n, r) => n + Math.max(0, Math.min(r.right, x + w) - Math.max(r.left, x)) * Math.max(0, Math.min(r.bottom, y + h) - Math.max(r.top, y)), 0);
    const spots = [[left, all.top - h - AWAY], [left, all.bottom + AWAY], [all.right + AWAY + COPY, top], [all.left - w - AWAY, top]].map(([x, y]) => [within(x!, g.left + 8, g.right - w - 8), within(y!, g.top + 8, g.bottom - h - 8)] as const);
    const costs = spots.map(([x, y]) => covered(x, y)), [x, y] = spots[costs.indexOf(Math.min(...costs))]!;
    box.style.left = `${Math.round(x)}px`; box.style.top = `${Math.round(y)}px`;
  }
  function show(): void {
    const now = ws.isDragging() || busy() ? null : owner();
    if (!now) { of = null; written = ""; box.remove(); return; }
    // a button that is being pressed must not be made anew when nothing on it has changed
    const text = `${now.b.id} ${JSON.stringify(now.all)}`;
    of = now.b;
    if (text !== written || !box.isConnected) { written = text; box.dataset.of = now.b.id; box.replaceChildren(...line(now.all)); if (!box.isConnected) document.body.append(box); }
    place();
  }
  let asked = false;
  const later = (): void => { if (asked) return; asked = true; void Blockly.renderManagement.finishQueuedRenders().then(() => requestAnimationFrame(() => { asked = false; show(); })); };
  sheets.add(later);
  ws.addChangeListener((e) => { if (e.type === Blockly.Events.VIEWPORT_CHANGE) place(); later(); });
  window.addEventListener("resize", later);
}
