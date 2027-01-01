// A choice out of a few, side by side: one of them is always pressed in. created 2026-12-31 by Claude Code, out of view-window.ts and stage-sheet.ts
import { el } from "./dialogs.ts";

export interface Pick { group: HTMLElement; paint: () => void }
/** `now`: which one it is; null: none of them. `idle`: there is nothing to choose just now. */
export function pick<V>(name: string, choices: readonly { label: string; value: V }[], now: () => V | null, take: (v: V) => void, idle: () => boolean = () => false): Pick {
  const group = el("div", "pick"), buttons = choices.map(({ label, value }) => {
    const b = el("button", "", label);
    b.type = "button"; b.dataset.value = String(value);
    b.addEventListener("click", () => { if (now() !== value) take(value); paint(); });
    return b;
  });
  group.setAttribute("role", "group"); group.setAttribute("aria-label", name);
  group.append(...buttons);
  function paint(): void { buttons.forEach((b, i) => { b.setAttribute("aria-pressed", String(now() === choices[i]!.value)); b.disabled = idle(); }); }
  paint();
  return { group, paint };
}
