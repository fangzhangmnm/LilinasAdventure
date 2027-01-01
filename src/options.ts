// What can be done to a block and is no value of it (one more row, turned round), beside it while it is chosen: a small sheet over it, or below it where there is no room. A block only has on it what it is about; whatever else can be said
// of it is here, takes no room on the ground and moves nothing. Any block can have some: whoever defines it says so with offer(). Chosen is the block itself, or a number in it.
// What a block takes is not here but in its drawer (drawer.ts): that is a part of the block.
// It looks as the block does: of its colour, with the line inside its edge; what is chosen out of a few is a menu as on a block, what does something is in a ring, as control-looks.ts has it.
// Knows nothing about what a block is. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { el } from "./dialogs.ts";
import { ORIGINS, type Origin, inkOf, paintOf } from "./origins.ts";
import { originOf } from "./shelves.ts";

/** `at`: where the button is, for what opens next to it. */
export type Option =
  | { kind: "press"; name: string; text: string; says?: string; idle?: boolean; run: (at: DOMRect) => void }
  | { kind: "pick"; name: string; says: string; choices: readonly { label: string; value: string }[]; now: string; take: (v: string) => void }
  | { kind: "note"; name: string; text: string };
type Offer = (b: Blockly.BlockSvg) => Option[];
const offers: Offer[] = [];
/** This kind of block has these, just now: asked again whenever something may have changed. */
export function offer(of: Offer): void { offers.push(of); }
const optionsOf = (b: Blockly.BlockSvg): Option[] => offers.flatMap((of) => of(b));

const sheets = new Set<() => void>();
/** Something about a block is another now that no event tells of: how it is looked at. */
export function optionsChanged(): void { for (const later of sheets) later(); }

/** For whoever else shows something beside a block. */
export const whenOptionsChange = (run: () => void): void => { sheets.add(run); };

/** In the looks of this block: of a page, which cannot ask Blockly. */
function dress(box: HTMLElement, b: Blockly.BlockSvg): void {
  const o: Origin = originOf(b.getStyleName()) ?? { ...ORIGINS.science, colour: b.getColour() };
  for (const [name, v] of Object.entries({ paint: paintOf(o), ink: inkOf(o), edge: o.light?.edge ?? b.getColourTertiary(), ring: o.ring ?? "transparent" })) box.style.setProperty(`--block-${name}`, v);
}
let menu: { box: HTMLElement; off: AbortController } | null = null;
function closeMenu(): void { menu?.off.abort(); menu?.box.remove(); menu = null; }
type Picked = Extract<Option, { kind: "pick" }>;
/** The list of one of them, under it: as that of a menu on a block. */
function openMenu(o: Picked, on: HTMLElement, b: Blockly.BlockSvg): void {
  closeMenu();
  const box = el("div", "option-menu"), off = new AbortController(), { signal } = off, near = on.getBoundingClientRect();
  box.setAttribute("role", "listbox"); box.setAttribute("aria-label", o.says);
  box.addEventListener("mousedown", (e) => e.preventDefault()); // the block stays chosen
  dress(box, b);
  for (const { label, value } of o.choices) {
    const q = el("button", "", label);
    q.type = "button"; q.dataset.value = value; q.setAttribute("role", "option"); q.setAttribute("aria-selected", String(value === o.now));
    q.addEventListener("click", () => { closeMenu(); if (value !== o.now) o.take(value); });
    box.append(q);
  }
  document.body.append(box);
  const { offsetWidth: w, offsetHeight: h } = box, under = near.bottom + 4;
  box.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - w - 8, near.left)))}px`;
  box.style.top = `${Math.round(under + h < innerHeight - 8 ? under : Math.max(8, near.top - h - 4))}px`;
  box.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "center" });
  menu = { box, off };
  window.addEventListener("pointerdown", (e) => { if (e.target instanceof Node && !box.contains(e.target) && !on.contains(e.target)) closeMenu(); }, { capture: true, signal });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); closeMenu(); } }, { capture: true, signal });
}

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
  function parts(all: Option[], on: Blockly.BlockSvg): HTMLElement[] {
    return all.map((o) => {
      if (o.kind === "note") return el("span", `option-note opt-${o.name}`, o.text);
      const b = el("button", o.kind === "pick" ? "option-menu-of" : `${[...o.text].length > 1 ? "option-press" : "option-sign"} opt-${o.name}`, o.kind === "pick" ? o.choices.find((q) => q.value === o.now)?.label ?? o.now : o.text);
      const says = o.says ?? b.textContent!;
      b.type = "button"; b.title = says;
      if (o.kind === "pick") {
        b.dataset.option = o.name; b.setAttribute("aria-haspopup", "listbox"); b.setAttribute("aria-label", `${says} ${b.textContent}`);
        b.addEventListener("click", () => { if (menu) closeMenu(); else openMenu(o, b, on); });
      } else { b.disabled = !!o.idle; b.setAttribute("aria-label", says); b.addEventListener("click", () => o.run(b.getBoundingClientRect())); }
      return b;
    });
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
    const drawers = [...document.querySelectorAll(".la-drawer")].map((q) => q.getBoundingClientRect()); // what the block takes comes first
    const covered = (x: number, y: number): number => [all, all, ...drawers, ...drawers, ...others].reduce((n, r) => n + Math.max(0, Math.min(r.right, x + w) - Math.max(r.left, x)) * Math.max(0, Math.min(r.bottom, y + h) - Math.max(r.top, y)), 0);
    const spots = [[left, all.top - h - AWAY], [left, all.bottom + AWAY], ...drawers.map((q) => [q.left, q.bottom + AWAY]), [all.right + AWAY + COPY, top], [all.left - w - AWAY, top]].map(([x, y]) => [within(x!, g.left + 8, g.right - w - 8), within(y!, g.top + 8, g.bottom - h - 8)] as const);
    const costs = spots.map(([x, y]) => covered(x, y)), [x, y] = spots[costs.indexOf(Math.min(...costs))]!;
    box.style.left = `${Math.round(x)}px`; box.style.top = `${Math.round(y)}px`;
  }
  function show(): void {
    const now = ws.isDragging() || busy() ? null : owner();
    if (!now) { of = null; written = ""; closeMenu(); box.remove(); return; }
    // a button that is being pressed must not be made anew when nothing on it has changed
    const text = `${now.b.id} ${now.b.getStyleName()} ${JSON.stringify(now.all)}`;
    of = now.b;
    if (text !== written || !box.isConnected) { written = text; closeMenu(); box.dataset.of = now.b.id; dress(box, now.b); box.replaceChildren(...parts(now.all, now.b)); if (!box.isConnected) document.body.append(box); }
    place();
  }
  let asked = false;
  const later = (): void => { if (asked) return; asked = true; void Blockly.renderManagement.finishQueuedRenders().then(() => requestAnimationFrame(() => { asked = false; show(); })); };
  sheets.add(later);
  ws.addChangeListener((e) => { if (e.type === Blockly.Events.VIEWPORT_CHANGE) { closeMenu(); place(); } later(); });
  window.addEventListener("resize", later);
}
