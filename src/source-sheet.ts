// Plain text, notes and templates. Only a template interprets braces.
// created 2026-12-26 by Claude Code
import { el, sheet } from "./dialogs.ts";
import { T } from "./strings.ts";
import { readTemplate } from "./template.ts";
import { slotName } from "./vm.ts";

export function editSource(source: string, template = true): Promise<string | null> {
  return new Promise((resolve) => {
    const { box, body, row } = sheet(T.templateTitle);
    box.classList.add("source", "wide");
    let answer: string | null = null;
    const input = el("textarea", "field");
    input.rows = template ? 2 : 1;
    input.value = source;
    input.spellcheck = false;
    input.autocomplete = "off";
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("aria-label", T.templateTitle);
    const note = el("p", "note"), no = el("button", "btn", T.cancel), yes = el("button", "btn main", T.ok);
    const frame = el("div", "writing"), corner = el("span", "writing-grip");
    frame.append(input, corner);
    body.append(frame);
    // The browser's own resize handle is mouse-only on some tablets.
    corner.addEventListener("pointerdown", e => {
      if (e.button) return;
      e.preventDefault();
      const r = input.getBoundingClientRect();
      corner.setPointerCapture(e.pointerId);
      corner.onpointermove = m => {
        if (m.pointerId !== e.pointerId) return;
        input.style.width = `${Math.min(body.clientWidth, r.width + m.clientX - e.clientX)}px`;
        input.style.height = `${r.height + m.clientY - e.clientY}px`;
      };
      corner.onlostpointercapture = () => { corner.onpointermove = null; };
    });
    if (template) body.append(note);
    body.append(el("p", "help", template ? T.templateHelp : T.plainHelp));

    const edge = new ResizeObserver(() => { corner.style.left = `${input.offsetWidth - 28}px`; });
    edge.observe(input);
    box.addEventListener("close", () => edge.disconnect());

    // Older browsers lack field-sizing. Follow visual lines until the user sets a height.
    if (!CSS.supports("field-sizing", "content")) {
      let height = "", width = 0;
      const fit = (): void => {
        if (!input.clientWidth || input.style.height !== height) return;
        const top = input.scrollTop;
        input.style.height = "auto";
        const border = input.offsetHeight - input.clientHeight;
        input.style.height = height = `${input.scrollHeight + border}px`;
        input.scrollTop = top;
      };
      const size = new ResizeObserver(() => {
        if (width !== input.clientWidth) { width = input.clientWidth; fit(); }
      });
      size.observe(input);
      input.addEventListener("input", fit);
      box.addEventListener("close", () => size.disconnect());
    }

    function check(): void {
      let wrong = "";
      if (!template) return;
      try {
        const { slots } = readTemplate(input.value);
        note.textContent = slots.length ? T.templateSlots(slots.map(slotName)) : T.noSlots;
      } catch (e) { note.textContent = wrong = (e as Error).message; }
      note.classList.toggle("wrong", wrong !== "");
      yes.disabled = wrong !== "";
    }
    const done = (): void => { if (yes.disabled) return; answer = input.value; box.close(); };
    no.addEventListener("click", () => box.close());
    yes.addEventListener("click", done);
    row.append(no, yes);
    input.addEventListener("input", check);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); done(); } });
    box.addEventListener("close", () => resolve(answer));
    box.addEventListener("mousedown", (e) => { if (e.target !== input) e.preventDefault(); }); // the text keeps the focus
    box.showModal();
    input.focus();
    if (template) input.setSelectionRange(input.value.length, input.value.length); else input.select();
    check();
  });
}
