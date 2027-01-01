// What is over the palette: the field to find a block in, which is always there. What it finds, and all stands at once, take the place of the blocks in the palette.
// created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { type Finder, fieldToType } from "./block-finder.ts";
import type { Carrier } from "./carry.ts";
import { el } from "./dialogs.ts";
import { TOP, overPalette } from "./palette.ts";
import { T } from "./strings.ts";

const LENS = '<svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="4.4"/><path d="M9.4 9.4L13 13"/></svg>';
const CROSS = '<svg viewBox="0 0 14 14" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2.5 2.5l9 9M11.5 2.5l-9 9"/></svg>';

export function setUpShelfTop(host: HTMLElement, ws: Blockly.WorkspaceSvg, finder: Finder, carrier: Carrier): void {
  const top = el("div", "shelf-top"), input = fieldToType(), clear = el("button", "clear"), stands = el("div", "shelf-sheet all"), found = el("div", "shelf-sheet finder-list");
  top.innerHTML = LENS; top.style.height = `${TOP}px`;
  clear.type = "button"; clear.innerHTML = CROSS; clear.setAttribute("aria-label", T.close);
  top.append(input, clear);
  stands.style.top = found.style.top = `${TOP}px`;
  host.append(top, stands, found);

  /** Whether all stands are asked for. What is typed goes before them. */
  let all = false;
  const show = (): void => {
    const typed = input.value !== "";
    clear.hidden = found.hidden = !typed;
    stands.hidden = typed || !all;
    list.all.setAttribute("aria-pressed", String(!stands.hidden));
  };
  const back = (): void => { all = false; input.value = ""; show(); };
  const lister = finder.listIn(input, found, {
    where: () => { const r = carrier.ground(); return { x: r.left + r.width / 3, y: r.top + r.height / 3 }; },
    took: () => input.blur(), // the keys belong to the game again
    left: () => { back(); input.blur(); },
  });
  const list = overPalette(ws, {
    moved: (left, width) => { for (const e of [top, stands, found]) { e.style.left = `${left}px`; e.style.width = `${width}px`; } },
    filled: () => { if (input.value) { lister.read(); lister.show(); } if (all) fill(); },
    listPressed: back,
  });
  function fill(): void {
    const suppliers = list.suppliers(), now = list.getSelectedItem();
    const part = (name: string, of: typeof suppliers[number]["stands"]): HTMLElement => {
      const section = el("section"), grid = el("div", "stands");
      grid.append(...of.map((q) => { const b = q.again(); b.classList.toggle("on", q === now); b.addEventListener("click", () => { back(); list.goTo(q); }); return b; }));
      section.append(el("h4", "", name), grid);
      return section;
    };
    const alone = suppliers.filter((q) => q.stands.length === 1).flatMap((q) => q.stands);
    stands.replaceChildren(...suppliers.filter((q) => q.stands.length > 1).map((q) => part(q.name, q.stands)), ...(alone.length ? [part(T.otherSuppliers, alone)] : []));
  }

  list.all.addEventListener("click", () => {
    Blockly.hideChaff();
    all = stands.hidden; input.value = "";
    if (all) { fill(); stands.scrollTop = 0; }
    show();
  });
  input.addEventListener("focus", () => { Blockly.hideChaff(); lister.read(); if (input.value) lister.show(); });
  for (const type of ["input", "compositionend", "keydown"]) input.addEventListener(type, show);
  clear.addEventListener("click", () => { input.value = ""; show(); input.focus(); });
  show();
}
