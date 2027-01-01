// In-page dialogs, notices and bars. No system alert / confirm / prompt anywhere.
// created 2026-12-25 by Claude Code
import { readComplex } from "./values.ts";
import { T } from "./strings.ts";

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

export interface Choice<V> { label: string; value: V; kind?: "main" | "danger" }

export function sheet(title: string): { box: HTMLDialogElement; body: HTMLDivElement; row: HTMLDivElement } {
  const box = el("dialog", "sheet"), body = el("div", "sheet-body"), row = el("div", "sheet-row");
  if (title) box.append(el("h2", "", title));
  box.append(body, row);
  document.body.append(box);
  box.addEventListener("close", () => box.remove());
  // the click that ends the tap that opened this lands on whatever is under the finger by now: a button in here was not pressed by it
  let pressed = false;
  box.addEventListener("pointerdown", () => { pressed = true; }, true);
  box.addEventListener("click", (e) => { if (!pressed && e.detail) { e.preventDefault(); e.stopPropagation(); } }, true);
  return { box, body, row };
}

/** Ask with a few buttons. Resolves to null when dismissed. */
export function choose<V>(title: string, text: string | HTMLElement[], choices: Choice<V>[]): Promise<V | null> {
  return new Promise((resolve) => {
    const { box, body, row } = sheet(title);
    let answer: V | null = null;
    body.append(...(typeof text === "string" ? [el("p", "", text)] : text));
    for (const c of choices) {
      const b = el("button", `btn ${c.kind ?? ""}`, c.label);
      b.addEventListener("click", () => { answer = c.value; box.close(); });
      row.append(b);
    }
    box.addEventListener("close", () => resolve(answer));
    box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
    box.showModal();
  });
}

const NUMERIC = /^-?\d*\.?\d*(\/\d*\.?\d*)?$/;

/** One line of input. For numbers there is a keypad, so a tablet does not have to bring up its keyboard: where a number is there already, or `number` says that one is wanted. `complex`: with what it takes to type 1+2i. */
export function ask(title: string, initial: string, { number = false, complex = false }: { number?: boolean; complex?: boolean } = {}): Promise<string | null> {
  return new Promise((resolve) => {
    const { box, body, row } = sheet(title);
    box.classList.add("ask");
    let answer: string | null = null;
    const input = el("input", "field");
    input.type = "text";
    input.value = initial;
    input.autocomplete = "off";
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("aria-label", title);
    body.append(input);

    const touch = matchMedia("(pointer: coarse)").matches;
    if (touch && (number || initial !== "" && (NUMERIC.test(initial) || complex && readComplex(initial)))) {
      input.inputMode = "none";
      let fresh = true; // the first key replaces the old number
      const pad = el("div", "numpad");
      const key = (label: string, run: () => void, cls = ""): void => {
        const b = el("button", `btn ${cls}`, label);
        b.type = "button";
        b.addEventListener("click", () => { run(); fresh = false; });
        pad.append(b);
      };
      const type = (d: string) => () => { input.value = (fresh ? "" : input.value) + d; };
      for (const d of ["7", "8", "9", "4", "5", "6", "1", "2", "3"]) key(d, type(d));
      key("±", () => { input.value = input.value.startsWith("-") ? input.value.slice(1) : `-${input.value}`; });
      key("0", type("0"));
      key(".", () => { const v = fresh ? "" : input.value, part = v.slice(Math.max(v.indexOf("/"), v.lastIndexOf("+"), v.lastIndexOf("-")) + 1); if (!part.includes(".")) input.value = `${v}${part ? "" : "0"}.`; });
      key("/", () => { if (/\d$/.test(input.value) && !input.value.includes("/")) input.value += "/"; });
      if (complex) {
        const at = (): string => input.value.slice(Math.max(input.value.lastIndexOf("+"), input.value.lastIndexOf("-", input.value.length)) + 1);
        for (const sign of ["+", "-"]) key(sign, () => { if (/[\di.]$/.test(input.value) && !input.value.includes("i")) input.value += sign; });
        key("i", () => { if (fresh) input.value = "i"; else if (!at().includes("i")) input.value += "i"; });
      }
      key(T.backspace, () => { input.value = input.value.slice(0, -1); }, "side");
      key(T.letters, () => { input.inputMode = "text"; pad.remove(); input.blur(); input.focus(); }, "side");
      body.append(pad);
    }

    const done = (): void => { answer = input.value; box.close(); };
    const no = el("button", "btn", T.cancel), yes = el("button", "btn main", T.ok);
    no.addEventListener("click", () => box.close());
    yes.addEventListener("click", done);
    row.append(no, yes);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); done(); } });
    box.addEventListener("close", () => resolve(answer));
    // the line keeps the focus: a tap that opened this sheet is followed by a mouse press on whatever is now under it
    box.addEventListener("mousedown", (e) => { if (e.target !== input) e.preventDefault(); });
    box.showModal();
    input.focus();
    input.select();
  });
}

let toastTimer = 0;
export function toast(text: string): void {
  const t = document.getElementById("toast")!;
  t.textContent = text;
  // above an open sheet too: the last thing shown as a popover is on top
  t.popover = "manual";
  if (t.matches(":popover-open")) t.hidePopover();
  t.showPopover();
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove("on"), 4000);
}

/** A bar that stays until answered. One per id; showing it again replaces it. */
export function bar(id: string, text: string, buttons: { label: string; run: () => void; keep?: boolean }[]): () => void {
  document.getElementById(`bar-${id}`)?.remove();
  const box = el("div", "bar");
  box.id = `bar-${id}`;
  box.append(el("span", "", text));
  for (const b of buttons) {
    const e = el("button", "btn", b.label);
    e.addEventListener("click", () => { if (!b.keep) box.remove(); b.run(); });
    box.append(e);
  }
  document.getElementById("bars")!.append(box);
  return () => box.remove();
}

/** A small answer next to a block. `image`: a picture to be seen with it. */
export function answer(text: string, at: DOMRect, image?: { src: string; pixelated: boolean }): void {
  document.querySelector(".answer")?.remove();
  const a = el("div", "answer", text);
  if (image) { const pic = el("img"); pic.src = image.src; pic.alt = ""; if (image.pixelated) pic.style.imageRendering = "pixelated"; a.prepend(pic); a.classList.add("with-picture"); }
  document.body.append(a);
  const w = a.offsetWidth;
  a.style.left = `${Math.min(innerWidth - w - 8, Math.max(8, at.left + at.width / 2 - w / 2))}px`;
  a.style.top = `${Math.min(innerHeight - (image ? 260 : 48), at.bottom + 8)}px`;
  setTimeout(() => a.remove(), 2500);
  addEventListener("pointerdown", () => a.remove(), { once: true, capture: true });
}
