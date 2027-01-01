// Says which part of many numbers is looked at, and changes that: a line for each axis with what it is for, rows, columns or pages, and the index of the place on it. Only buttons, and a
// sheet with keys to type an index: a tablet does not bring up its keyboard. What it means is in tensor-view.ts. Stands in the window of a result (value-panel.ts), or in one of its own next to a block.
// created 2026-12-31 by Claude Code
import { ask, el, toast } from "./dialogs.ts";
import { T } from "./strings.ts";
import type { Shape } from "./tensor/index.ts";
import { type View, goTo, moved, withRole } from "./tensor-view.ts";

export interface Bar { box: HTMLElement; /** It has become another one from outside. */ show: (v: View) => void }
export function viewBar(shape: Shape, first: View, change: (v: View) => void): Bar {
  const box = el("div", "view-bar");
  let view = first;
  const to = (v: View): void => { view = v; draw(); change(v); };
  const button = (text: string, cls: string, run: () => void, says = ""): HTMLButtonElement => { const b = el("button", `btn ${cls}`, text); b.type = "button"; if (says) { b.title = says; b.setAttribute("aria-label", says); } b.addEventListener("click", run); return b; };
  function draw(): void {
    const all = button(`[${view.at.join(", ")}]`, "view-all", () => void ask(T.axesAt(shape.map((n) => `0–${n - 1}`).join(", ")), view.at.join(", ")).then((text) => {
      if (text === null) return;
      const at = text.trim().replace(/^\[|\]$/g, "").trim().split(/\s*[,，]\s*|\s+/).map((q) => (/^\d+$/.test(q) ? Number(q) : NaN));
      if (at.length !== shape.length || !at.every((i, d) => i < shape[d]!)) { toast(T.axesNot(shape.map((n) => `0–${n - 1}`).join(", "))); return; }
      to(goTo(view, shape, at));
    }), T.axesAt(shape.map((n) => `0–${n - 1}`).join(", ")));
    box.replaceChildren(...(shape.length > 1 ? [all] : []), ...shape.flatMap((length, d) => {
      const name = el("span", "view-axis", T.axis(d)), long = el("span", "view-long", T.axisLong(length)), roles = el("span", "view-roles"), step = el("span", "view-step");
      if (shape.length > 1) for (const [role, words] of [["row", T.axisRow], ["column", T.axisColumn], ...(shape.length > 2 ? [["page", T.axisPage] as const] : [])] as const) {
        const b = button(words, view[role] === d ? "on" : "", () => to(withRole(view, role, d)));
        b.dataset.role = `${role} ${d}`; b.setAttribute("aria-pressed", String(view[role] === d));
        roles.append(b);
      }
      const at = button(String(view.at[d]), "view-at", () => void ask(T.axisAt(d, length), String(view.at[d]), { number: true }).then((text) => {
        if (text === null) return;
        const i = text.trim() === "" ? NaN : Number(text);
        if (!Number.isInteger(i) || i < 0 || i >= length) { toast(T.axisNot(length)); return; }
        to(goTo(view, shape, view.at.map((q, k) => (k === d ? i : q))));
      }), T.axisAt(d, length));
      at.dataset.axis = String(d);
      step.append(button("‹", "view-by", () => to(moved(view, shape, d, -1)), `${T.axis(d)} −1`), at, button("›", "view-by", () => to(moved(view, shape, d, 1)), `${T.axis(d)} +1`));
      return [name, long, roles, step];
    }));
  }
  draw();
  return { box, show(v) { view = v; draw(); } };
}

/** What stands next to what was tapped, inside the page. */
export function setNear(box: HTMLElement, near: DOMRect): void {
  const { offsetWidth: w, offsetHeight: h } = box, below = near.bottom + 10;
  box.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, near.left))}px`;
  box.style.top = `${Math.max(8, below + h < innerHeight - 8 ? below : near.top - h - 10 > 8 ? near.top - h - 10 : innerHeight - h - 8)}px`;
}
/** It has become larger: moved so far that all of it is on the page. */
export function stayInside(box: HTMLElement): void {
  const r = box.getBoundingClientRect();
  if (r.right > innerWidth - 8) box.style.left = `${Math.max(8, innerWidth - 8 - r.width)}px`;
  if (r.bottom > innerHeight - 8) box.style.top = `${Math.max(8, innerHeight - 8 - r.height)}px`;
}
let own: { box: HTMLElement; off: AbortController } | null = null;
export function closeBar(): void { own?.off.abort(); own?.box.remove(); own = null; }
/** One in a window of its own, until something else is pressed. `below`: what else is in it. */
export function openBar(bar: Pick<Bar, "box">, near: DOMRect, ...below: HTMLElement[]): void {
  closeBar();
  const box = el("div", "value-panel axes-window"), off = new AbortController();
  box.setAttribute("role", "dialog"); box.setAttribute("aria-label", T.lookPlaces);
  box.addEventListener("mousedown", (e) => { if (e.target instanceof Element && !e.target.closest("input, .explained")) e.preventDefault(); }); // the block it is about stays chosen
  box.append(bar.box, ...below);
  document.body.append(box);
  setNear(box, near);
  own = { box, off };
  window.addEventListener("pointerdown", (e) => { if (e.target instanceof Element && !box.contains(e.target) && !e.target.closest("dialog, .toast")) closeBar(); }, { capture: true, signal: off.signal });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) closeBar(); }, { capture: true, signal: off.signal });
}
