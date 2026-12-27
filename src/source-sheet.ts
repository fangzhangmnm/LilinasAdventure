// The sheet in which a template is written. It cannot be closed with "ok" while the text cannot be read.
// created 2026-12-26 by Claude Code
import { el, sheet } from "./dialogs.ts";
import { T } from "./strings.ts";
import { readTemplate } from "./template.ts";
import { slotName } from "./vm.ts";

export function editSource(source: string): Promise<string | null> {
  return new Promise((resolve) => {
    const { box, body, row } = sheet(T.templateTitle);
    box.classList.add("source", "wide");
    let answer: string | null = null;
    const input = el("textarea", "field");
    input.value = source;
    input.spellcheck = false;
    input.autocomplete = "off";
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("aria-label", T.templateTitle);
    const note = el("p", "note"), no = el("button", "btn", T.cancel), yes = el("button", "btn main", T.ok);
    body.append(input, note, el("p", "help", T.templateHelp));

    function check(): void {
      let wrong = "";
      input.rows = Math.min(8, Math.max(2, input.value.split("\n").length));
      try {
        const { slots } = readTemplate(input.value);
        note.textContent = slots.length ? T.templateSlots(slots.map(slotName).join("、")) : T.noSlots;
      } catch (e) { note.textContent = wrong = (e as Error).message; }
      note.classList.toggle("wrong", wrong !== "");
      yes.disabled = wrong !== "";
    }
    const done = (): void => { if (yes.disabled) return; answer = input.value; box.close(); };
    no.addEventListener("click", () => box.close());
    yes.addEventListener("click", done);
    row.append(no, yes);
    input.addEventListener("input", check);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.isComposing) { e.preventDefault(); done(); } });
    box.addEventListener("close", () => resolve(answer));
    box.addEventListener("mousedown", (e) => { if (e.target !== input) e.preventDefault(); }); // the text keeps the focus
    box.showModal();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    check();
  });
}
