// The page on which a block is made or changed: its words and parameters in a row, as on the block.
// created 2026-12-26 by Claude Code
import { ORIGINS } from "./origins.ts";
import { el, sheet } from "./dialogs.ts";
import { type Answer, type ParamKind, type Part, PORT_TYPES, type PortType, type Procedure, isParam } from "./procedures.ts";
import { readTyped } from "./values.ts";
import { T } from "./strings.ts";

export const newProcedure = (): Procedure => ({ id: crypto.randomUUID(), parts: [{ text: T.procedureName }] });

/** Resolves to null when nothing is to change. Parameters that stay keep their ids. */
export function editProcedure(title: string, was: Procedure, mode: "local" | "command" | "procedure" = "procedure"): Promise<Procedure | null> {
  const local = mode === "local", command = mode === "command";
  return new Promise((resolve) => {
    const { box, body, row } = sheet(title);
    box.classList.add("wide", "procedure");
    let answer: Procedure | null = null;
    const face = el("div", "face"), out = el("div", "face answers"), add = el("div", "adders"), error = el("p", "port-error", T.wrongDefault);
    out.style.background = ORIGINS.custom.colour;
    face.style.background = ORIGINS.custom.colour;
    interface Item { chip: HTMLElement; input: HTMLInputElement; usual?: HTMLInputElement | HTMLSelectElement; param?: { id: string; kind: ParamKind }; output: boolean }
    const items: Item[] = [];
    const no = el("button", "btn", T.cancel), yes = el("button", "btn main", T.ok);

    /** A parameter needs a name, and something has to be written on the block. */
    function check(): void {
      for (const { input, usual } of items) for (const q of [input, ...(usual instanceof HTMLInputElement ? [usual] : [])]) q.style.width = `${Math.max(2, [...(q.value || q.placeholder)].reduce((n, c) => n + (c > "⹿" ? 1 : 0.62), 0)) + 0.6}em`;
      out.hidden = !out.childElementCount;
      error.hidden = !items.some(({ param, usual }) => param?.kind === "number" && usual?.value.trim() && typeof readTyped(usual.value) !== "number");
      yes.disabled = !error.hidden || items.some((i) => i.param && !i.input.value.trim()) || (!local && !items.some((i) => !i.output && i.input.value.trim()));
    }
    /** From here until it is let go. A grey spot stands where it would go, and the others make room for that. */
    function move(chip: HTMLElement, grip: HTMLElement, start: PointerEvent): void {
      start.preventDefault();
      const face = chip.parentElement!;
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
    /** What a parameter is unless a call says something else; not for a "do", which says it itself. */
    function usualFor(kind: ParamKind, now: string | boolean | undefined): HTMLInputElement | HTMLSelectElement {
      const of = kind === "boolean" ? el("select", "usual") : el("input", "usual");
      if (of instanceof HTMLSelectElement) for (const [value, says] of [["", T.paramUsualShort], ["true", T.truth.true], ["false", T.truth.false]] as const) of.append(new Option(says, value));
      else { of.type = "text"; of.autocomplete = "off"; of.spellcheck = false; of.setAttribute("autocapitalize", "off"); of.placeholder = T.paramUsualShort; of.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); done(); } }); }
      of.value = now === undefined ? "" : String(now);
      of.setAttribute("aria-label", T.paramUsual);
      of.addEventListener("input", check);
      return of;
    }
    function put(text: string, param?: { id: string; kind: ParamKind }, now?: string | boolean, output = false): HTMLInputElement {
      const chip = el("span", `chip ${param?.kind ?? "text"}`), grip = el("span", "grip"), input = el("input"), drop = el("button", "drop", "×");
      const item: Item = { chip, input, output, ...(param ? { param } : {}) };
      input.type = "text"; input.value = text; input.autocomplete = "off"; input.spellcheck = false;
      input.setAttribute("autocapitalize", "off");
      input.setAttribute("aria-label", param ? (param.kind === "boolean" ? T.paramBoolean : T.paramValue) : T.paramText);
      drop.type = "button"; drop.setAttribute("aria-label", T.remove);
      drop.addEventListener("click", () => { items.splice(items.indexOf(item), 1); chip.remove(); check(); });
      input.addEventListener("input", check);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); done(); } });
      chip.append(grip, input);
      if (param && !local) {
        const select = el("select", "port-type"), is = el("span", "is", "=");
        select.setAttribute("aria-label", T.portType);
        if (!output) select.append(new Option(T.portKinds.value, "value"));
        for (const kind of PORT_TYPES) select.append(new Option(T.portKinds[kind], kind));
        select.value = param.kind;
        chip.append(select);
        const show = (value?: string | boolean): void => {
          is.remove(); item.usual?.remove(); delete item.usual;
          chip.className = param.kind === "boolean" ? "chip boolean" : "chip value";
          if (!output && param.kind !== "actor" && param.kind !== "list" && param.kind !== "dict") {
            item.usual = usualFor(param.kind, value);
            select.after(is, item.usual);
          }
        };
        select.addEventListener("change", () => {
          const keep = param.kind !== "boolean" && select.value !== "boolean" ? item.usual?.value : undefined;
          param.kind = select.value as ParamKind;
          show(keep); check();
        });
        show(now);
      }
      chip.append(drop);
      grip.title = T.movePart;
      grip.addEventListener("pointerdown", (e) => { if (e.isPrimary && e.button === 0) move(chip, grip, e); });
      (output ? out : face).append(chip);
      items.push(item);
      return input;
    }
    for (const p of was.parts) if (isParam(p)) put(p.name, { id: p.param, kind: p.kind }, p.default); else put(p.text);
    for (const q of was.outputs ?? []) put(q.name, { id: q.param, kind: q.kind }, undefined, true);
    const adder = (label: string, kind: ParamKind | "text", text: string): void => {
      const b = el("button", "btn", label);
      b.type = "button";
      b.addEventListener("click", () => { const i = put(text, kind === "text" ? undefined : { id: crypto.randomUUID(), kind }); check(); i.focus(); i.select(); });
      add.append(b);
    };
    adder(local ? T.addLocalValue : T.addParamValue, "value", T.paramValue);
    adder(local ? T.addLocalBoolean : T.addParamBoolean, "boolean", T.paramBoolean);
    adder(T.addParamText, "text", T.paramText);
    if (!local) {
      const more = el("button", "btn", T.addOutput);
      more.addEventListener("click", () => {
        const input = put(T.outputName(out.childElementCount + 1), { id: crypto.randomUUID(), kind: "number" }, undefined, true);
        check(); input.focus(); input.select();
      });
      add.append(more);
    }
    body.append(face, ...(local ? [] : [out]), add, ...(local ? [] : [error, el("p", "help", command ? T.commandHelp : T.paramHelp)]));

    function done(): void {
      if (yes.disabled) return;
      const parts: Part[] = items.filter((i) => !i.output && i.input.value.trim()).map(({ input, param, usual }) => {
        const text = input.value.trim(), now = usual?.value.trim();
        return param ? { param: param.id, name: text, kind: param.kind, ...(now ? { default: param.kind === "boolean" ? now === "true" : now } : {}) } : { text };
      });
      const outputs: Answer[] = items.filter((i) => i.output).map(({ input, param }) => ({ param: param!.id, name: input.value.trim(), kind: param!.kind as PortType }));
      answer = { id: was.id, parts, ...(outputs.length ? { outputs } : {}) };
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
