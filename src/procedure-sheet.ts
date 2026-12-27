// The page on which a block is made or changed: its words and parameters in a row, as on the block.
// created 2026-12-26 by Claude Code
import { el, sheet } from "./dialogs.ts";
import { type ParamKind, type Procedure, isParam } from "./procedures.ts";
import { T } from "./strings.ts";

export const newProcedure = (): Procedure => ({ id: crypto.randomUUID(), parts: [{ text: T.procedureName }], warp: false });

/** Resolves to null when nothing is to change. Parameters that stay keep their ids. */
export function editProcedure(title: string, was: Procedure): Promise<Procedure | null> {
  return new Promise((resolve) => {
    const { box, body, row } = sheet(title);
    box.classList.add("wide", "procedure");
    let answer: Procedure | null = null;
    const face = el("div", "face"), add = el("div", "adders");
    const items: { input: HTMLInputElement; param?: { id: string; kind: ParamKind } }[] = [];
    const no = el("button", "btn", T.cancel), yes = el("button", "btn main", T.ok);

    /** A parameter needs a name, and something has to be written on the block. */
    function check(): void {
      for (const { input } of items) input.style.width = `${Math.max(2, [...input.value].reduce((n, c) => n + (c > "⹿" ? 1 : 0.62), 0)) + 0.6}em`;
      yes.disabled = items.some((i) => i.param && !i.input.value.trim()) || !items.some((i) => i.input.value.trim());
    }
    function put(text: string, param?: { id: string; kind: ParamKind }): HTMLInputElement {
      const chip = el("span", `chip ${param?.kind ?? "text"}`), input = el("input"), drop = el("button", "drop", "×");
      const item = { input, ...(param ? { param } : {}) };
      input.type = "text"; input.value = text; input.autocomplete = "off"; input.spellcheck = false;
      input.setAttribute("autocapitalize", "off");
      input.setAttribute("aria-label", param ? (param.kind === "boolean" ? T.paramBoolean : T.paramValue) : T.paramText);
      drop.type = "button"; drop.setAttribute("aria-label", T.remove);
      drop.addEventListener("click", () => { items.splice(items.indexOf(item), 1); chip.remove(); check(); });
      input.addEventListener("input", check);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); done(); } });
      chip.append(input, drop);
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
    adder(T.addParamValue, "value", T.paramValue);
    adder(T.addParamBoolean, "boolean", T.paramBoolean);
    adder(T.addParamText, "text", T.paramText);
    const line = el("label", "option"), warp = el("input");
    warp.type = "checkbox"; warp.checked = was.warp;
    line.append(warp, el("span", "", T.procedureWarp));
    body.append(face, add, line);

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
