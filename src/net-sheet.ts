// The windows about the network: typing in a key, and where the project has been. created 2026-12-31 by Claude Code
import { type Keys, keyIn } from "./ai-keys.ts";
import { el, sheet, toast } from "./dialogs.ts";
import { type Net, placeOf } from "./net.ts";
import { T } from "./strings.ts";

/** What is typed in it is not to be seen: somebody may be looking, and the stage is filmed. */
export function keyInput(there: boolean): HTMLInputElement {
  const i = el("input", "field key");
  Object.assign(i, { type: "password", autocomplete: "new-password", spellcheck: false, placeholder: there ? T.keyAgain : T.keyNone });
  i.setAttribute("autocapitalize", "off"); i.setAttribute("aria-label", T.keyTitle);
  return i;
}
/** `origin`: null: that is typed as well. */
export function askKey(keys: Keys, origin: string | null, changed: () => void): void {
  const { box, body, row } = sheet(T.keyTitle), there = origin !== null && keys.get(origin) !== undefined, key = keyInput(there), where = el("input", "field");
  const finish = (to: string, k: string | null): void => { if (!keys.set(to, k)) toast(T.keyGone); changed(); box.close(); };
  if (origin === null) {
    Object.assign(where, { type: "text", autocomplete: "off", inputMode: "url", placeholder: "https://api.openai.com/v1" });
    where.setAttribute("autocapitalize", "off"); where.setAttribute("aria-label", T.keyWhere);
    body.append(el("h3", "", T.keyWhere), where, el("h3", "", T.keyTitle));
  } else body.append(el("p", "", T.keyBody(origin)));
  body.append(key);
  const no = el("button", "btn", T.cancel), yes = el("button", "btn main", T.ok);
  if (there) { const drop = el("button", "btn danger", T.keyDrop); drop.addEventListener("click", () => finish(origin, null)); row.append(drop); }
  row.append(no, yes);
  no.addEventListener("click", () => box.close());
  const done = (): void => {
    const to = origin ?? placeOf(where.value)?.origin, k = keyIn(key.value);
    if (origin !== null && !key.value.trim()) { box.close(); return; } // as it was
    if (!to) { toast(T.keyNoPlace); return; }
    if (k === null) { toast(T.keyOdd); return; }
    finish(to, k);
  };
  yes.addEventListener("click", done);
  for (const i of [where, key]) i.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); done(); } });
  box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
  box.showModal();
  (origin === null ? where : key).focus();
}

/** Where it went since it was opened. */
export function beenTo(net: Net): HTMLElement[] {
  if (!net.been.size) return [el("p", "", T.netNowhere)];
  const list = el("ul", "been");
  for (const [origin, times] of net.been) { const line = el("li", "", origin); line.append(el("small", "", T.netTimes(times))); list.append(line); }
  return [el("p", "", T.netBeen), list];
}
