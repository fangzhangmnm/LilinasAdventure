// The page on which a block is made or changed: its words and parameters in a row, as on the block.
// created 2026-12-26 by Claude Code
import { ORIGINS } from "./origins.ts";
import { el, sheet } from "./dialogs.ts";
import { type ParamKind, type Procedure, isParam } from "./procedures.ts";
import { T } from "./strings.ts";

export const newProcedure = (): Procedure => ({ id: crypto.randomUUID(), parts: [{ text: T.procedureName }], warp: false });

/** Resolves to null when nothing is to change. Parameters that stay keep their ids. `local`: it is about a "do", which may have nothing written on it. */
export function editProcedure(title: string, was: Procedure, local = false): Promise<Procedure | null> {
  return new Promise((resolve) => {
    const { box, body, row } = sheet(title);
    box.classList.add("wide", "procedure");
    let answer: Procedure | null = null;
    const face = el("div", "face"), add = el("div", "adders");
    face.style.background = ORIGINS.custom.colour;
    const items: { chip: HTMLElement; input: HTMLInputElement; param?: { id: string; kind: ParamKind } }[] = [];
    const no = el("button", "btn", T.cancel), yes = el("button", "btn main", T.ok);

    /** A parameter needs a name, and something has to be written on the block. */
    function check(): void {
      for (const { input } of items) input.style.width = `${Math.max(2, [...input.value].reduce((n, c) => n + (c > "⹿" ? 1 : 0.62), 0)) + 0.6}em`;
      yes.disabled = items.some((i) => i.param && !i.input.value.trim()) || (!local && !items.some((i) => i.input.value.trim()));
    }
    /** From here until it is let go. A grey spot stands where it would go, and the others make room for that. */
    function move(chip: HTMLElement, grip: HTMLElement, start: PointerEvent): void {
      start.preventDefault();
      const r = chip.getBoundingClientRect(), spot = el("span", "spot"), all = new AbortController(), on = { signal: all.signal };
      spot.style.width = `${r.width}px`;
      chip.before(spot);
      chip.classList.add("held");
      const to = (e: PointerEvent): void => { chip.style.left = `${r.left + e.clientX - start.clientX}px`; chip.style.top = `${r.top + e.clientY - start.clientY}px`; };
      const others = (): HTMLElement[] => ([...face.children] as HTMLElement[]).filter((q) => q !== chip && q !== spot);
      to(start);
      grip.setPointerCapture(start.pointerId);
      grip.addEventListener("pointermove", (e) => {
        to(e);
        // before the first one whose middle is further on, on this line or below it
        const next = others().find((q) => { const o = q.getBoundingClientRect(); return e.clientY < o.top - 4 || (e.clientY <= o.bottom + 4 && e.clientX < o.left + o.width / 2); });
        if (next) next.before(spot); else face.append(spot);
      }, on);
      const end = (keep: boolean): void => {
        all.abort();
        if (keep) spot.before(chip);
        spot.remove();
        chip.classList.remove("held");
        chip.style.left = chip.style.top = "";
        items.sort((a, b) => (a.chip.compareDocumentPosition(b.chip) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      };
      grip.addEventListener("pointerup", () => end(true), on);
      grip.addEventListener("pointercancel", () => end(false), on);
    }
    function put(text: string, param?: { id: string; kind: ParamKind }): HTMLInputElement {
      const chip = el("span", `chip ${param?.kind ?? "text"}`), grip = el("span", "grip"), input = el("input"), drop = el("button", "drop", "×");
      const item = { chip, input, ...(param ? { param } : {}) };
      input.type = "text"; input.value = text; input.autocomplete = "off"; input.spellcheck = false;
      input.setAttribute("autocapitalize", "off");
      input.setAttribute("aria-label", param ? (param.kind === "boolean" ? T.paramBoolean : T.paramValue) : T.paramText);
      drop.type = "button"; drop.setAttribute("aria-label", T.remove);
      drop.addEventListener("click", () => { items.splice(items.indexOf(item), 1); chip.remove(); check(); });
      input.addEventListener("input", check);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); done(); } });
      chip.append(grip, input, drop);
      grip.title = T.movePart;
      grip.addEventListener("pointerdown", (e) => { if (e.isPrimary && e.button === 0) move(chip, grip, e); });
      face.append(chip);
      items.push(item);
      return input;
    }
    for (const p of was.parts) if (isParam(p)) put(p.name, { id: p.param, kind: p.kind }); else put(p.text);
    const adder = (label: string, kind: ParamKind | "text", text: string): void => {
      const b = el("button", "btn", label);
      b.type = "button";
      b.addEventListener("click", () => { const i = put(text, kind === "text" ? undefined : { id: crypto.randomUUID(), kind }); check(); i.focus(); i.select(); });
      add.append(b);
    };
    adder(local ? T.addLocalValue : T.addParamValue, "value", T.paramValue);
    adder(local ? T.addLocalBoolean : T.addParamBoolean, "boolean", T.paramBoolean);
    adder(T.addParamText, "text", T.paramText);
    const line = el("label", "option"), warp = el("input");
    warp.type = "checkbox"; warp.checked = was.warp;
    line.append(warp, el("span", "", T.procedureWarp));
    body.append(face, add, ...(local ? [] : [line]));

    function done(): void {
      if (yes.disabled) return;
      const parts = items.filter((i) => i.input.value.trim()).map(({ input, param }) => { const text = input.value.trim(); return param ? { param: param.id, name: text, kind: param.kind } : { text }; });
      answer = { id: was.id, parts, warp: warp.checked };
      box.close();
    }
    no.addEventListener("click", () => box.close());
    yes.addEventListener("click", done);
    row.append(no, yes);
    box.addEventListener("close", () => resolve(answer));
    box.showModal();
    check();
    items[0]?.input.focus();
    items[0]?.input.select();
  });
}
