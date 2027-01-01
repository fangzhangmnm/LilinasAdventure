// The small window where the looks are chosen (view.ts). It stays open next to them, so that each choice shows at once.
// What makes it a window (moving it, keeping it on the screen, what is in front) = @internal/workbench-elements.
// created 2026-12-26 by Claude Code
import { registerFloatingWindow } from "@internal/workbench-elements";
import { el } from "./dialogs.ts";
import { LANGUAGES, T } from "./strings.ts";
import { INDENTS, type View } from "./view.ts";

/** `button` opens and closes it. `change` gets the whole record each time. */
export function createViewWindow(button: HTMLElement, start: View, change: (view: View) => void): void {
  let view = start;
  const box = el("section", "view-window"), head = el("header"), close = el("button", "close", "×"), title = el("h2", "", T.view);
  box.setAttribute("aria-label", T.view);
  close.setAttribute("aria-label", T.close);
  head.append(title, close);
  box.append(head);

  const paint: (() => void)[] = [];
  function row<K extends keyof View>(key: K, name: string, choices: readonly { value: View[K]; label: string }[], idle?: () => boolean): void {
    const line = el("div", "view-row"), group = el("div", "pick");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", name);
    group.dataset.key = key;
    for (const { value, label } of choices) {
      const b = el("button", "", label);
      b.dataset.value = String(value);
      b.addEventListener("click", () => { if (view[key] === value) return; view = { ...view, [key]: value }; repaint(); change(view); });
      paint.push(() => { b.setAttribute("aria-pressed", String(view[key] === value)); b.disabled = idle?.() ?? false; });
      group.append(b);
    }
    line.append(el("span", "", name), group);
    box.append(line);
  }
  const repaint = (): void => { for (const p of paint) p(); };
  row("blocks", T.viewBlocks, [{ value: "scratch", label: T.viewScratch }, { value: "python", label: T.viewPython }]);
  row("indent", T.viewIndent, INDENTS.map((n) => ({ value: n, label: T.viewCharacters(n) })), () => view.blocks === "scratch");
  row("vendors", T.viewVendors, [{ value: "hidden", label: T.readoutsHidden }, { value: "shown", label: T.readoutsShown }]);
  row("science", T.viewScience, [{ value: "textbook", label: T.viewTextbook }, { value: "words", label: T.viewWords }]);
  const upright = matchMedia("(max-aspect-ratio: 1/1)"); // as in styles.css: the stage is on top then
  row("stage", T.viewStage, [{ value: "left", label: T.viewLeft }, { value: "right", label: T.viewRight }], () => upright.matches);
  row("variables", T.viewVariables, [{ value: "hidden", label: T.readoutsHidden }, { value: "shown", label: T.readoutsShown }]);
  row("messages", T.viewMessages, [{ value: "hidden", label: T.readoutsHidden }, { value: "shown", label: T.readoutsShown }]);
  row("language", T.viewLanguage, LANGUAGES);
  upright.addEventListener("change", repaint);
  repaint();

  box.hidden = true;
  document.body.append(box);
  let placed = false;
  const win = registerFloatingWindow(box, { id: "view", head, ignoreDragOn: (t) => t.closest("button") !== null, onOpenChange: (open) => button.setAttribute("aria-pressed", String(open)) });
  button.setAttribute("aria-pressed", "false");
  close.addEventListener("click", () => win.close());
  button.addEventListener("click", () => {
    if (!win.toggle() || placed) return;
    placed = true; // where it is put after that is up to the person
    const b = button.getBoundingClientRect();
    win.restore({ left: b.right - box.offsetWidth, top: b.bottom + 6 });
  });
}
