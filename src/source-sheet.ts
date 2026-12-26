// The sheet in which a template or a formula is written. It cannot be closed with "ok" while the text cannot be read.
// LaTeX is typed on the ordinary keyboard. No buttons that put things in: when that comes, it is the family's formula keyboard, whole.
// created 2026-12-26 by Claude Code
import { el, sheet } from "./dialogs.ts";
import { readFormula } from "./formula.ts";
import type { SourceKind } from "./source-field.ts";
import { T } from "./strings.ts";
import { readTemplate } from "./template.ts";
import { preview } from "./typeset.ts";
import { slotName } from "./vm.ts";

export function editSource(kind: SourceKind, source: string): Promise<string | null> {
  return new Promise((resolve) => {
    const formula = kind === "formula";
    const { box, body, row } = sheet(formula ? T.formulaTitle : T.templateTitle);
    box.classList.add("source", "wide");
    let answer: string | null = null;
    const input = el("textarea", formula ? "field mono" : "field");
    input.value = source;
    input.rows = formula ? Math.min(6, Math.max(2, source.split("\n").length)) : 2;
    input.spellcheck = false;
    input.autocomplete = "off";
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("aria-label", formula ? T.formulaTitle : T.templateTitle);
    const drawn = el("div", "drawn"), note = el("p", "note"), no = el("button", "btn", T.cancel), yes = el("button", "btn main", T.ok);
    if (formula) body.append(drawn);
    body.append(input, note);
    body.append(el("p", "help", formula ? T.formulaHelp : T.templateHelp));

    function check(): void {
      const text = input.value;
      let wrong = "";
      try {
        const slots = (formula ? readFormula(text) : readTemplate(text)).slots;
        note.textContent = slots.length ? T.templateSlots(slots.map(slotName).join("、")) : T.noSlots;
      } catch (e) { note.textContent = wrong = (e as Error).message; }
      note.classList.toggle("wrong", wrong !== "");
      yes.disabled = wrong !== "";
      if (formula) void draw(text);
    }
    async function draw(text: string): Promise<void> {
      if (!drawn.firstChild) drawn.textContent = T.formulaLoading;
      const next = el("div");
      try { await preview(text, next); } catch (e) {
        // half written: the last one that could be drawn stays
        if ((e as Error).name !== "ParseError" && input.value === text) drawn.textContent = T.formulaNoPreview;
        else if (drawn.textContent === T.formulaLoading) drawn.textContent = "";
        return;
      }
      if (input.value === text) drawn.replaceChildren(next);
    }
    const done = (): void => { if (yes.disabled) return; answer = input.value; box.close(); };
    no.addEventListener("click", () => box.close());
    yes.addEventListener("click", done);
    row.append(no, yes);
    input.addEventListener("input", check);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && (!formula || e.ctrlKey || e.metaKey)) { e.preventDefault(); done(); } });
    box.addEventListener("close", () => resolve(answer));
    box.addEventListener("mousedown", (e) => { if (e.target !== input) e.preventDefault(); }); // the text keeps the focus
    box.showModal();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    check();
  });
}
