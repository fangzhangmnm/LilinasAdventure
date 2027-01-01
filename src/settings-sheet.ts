// The settings of the app on this device, whatever project is open. Each choice holds at once. What belongs to a project is on the page of the director: project-page.ts. created 2026-12-31 by Claude Code
import { el, sheet } from "./dialogs.ts";
import { pick } from "./picks.ts";
import { LANGUAGES, T } from "./strings.ts";
import type { Looks } from "./view-window.ts";

/** `safety` opens the window about that. */
export function openSettings({ now, set }: Looks, safety: () => void): void {
  const { box, body, row } = sheet(T.settings), upright = matchMedia("(max-aspect-ratio: 1/1)"); // as in styles.css: the stage is on top then
  const language = pick(T.viewLanguage, LANGUAGES, () => now().language, (value) => { box.close(); set({ language: value }); });
  const side = pick(T.viewStage, [{ value: "left" as const, label: T.viewLeft }, { value: "right" as const, label: T.viewRight }], () => now().stage, (value) => set({ stage: value }), () => upright.matches);
  language.group.dataset.key = "language"; side.group.dataset.key = "stage";
  const safe = el("button", "btn", T.safetyTitle), ok = el("button", "btn main", T.ok);
  safe.id = "to-safety";
  safe.addEventListener("click", () => { box.close(); safety(); });
  ok.addEventListener("click", () => box.close());
  body.append(el("h3", "", T.viewLanguage), language.group, el("h3", "", T.stageSide), side.group, el("p", "", T.stageSideBody), el("h3", "", T.safetyTitle), el("p", "", T.safetyWhat), safe);
  row.append(ok);
  const turned = new AbortController();
  upright.addEventListener("change", side.paint, { signal: turned.signal });
  box.addEventListener("close", () => turned.abort());
  box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
  box.showModal();
}
