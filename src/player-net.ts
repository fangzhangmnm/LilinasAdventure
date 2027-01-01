// The network in the player, for a project that asks a big model: a button that says whether it is open, and one window for that and for the keys. It is shut each time the page is opened, and the keys are gone with the
// page: a game can stand on a site where others can read what is kept. created 2026-12-31 by Claude Code
import { createKeys, keyIn } from "./ai-keys.ts";
import { type AiCall, pathFor, typedAddresses, usesNet } from "./ai-talk.ts";
import { createWire } from "./ai-wire.ts";
import type { Diagnostic } from "./diagnostics.ts";
import { el, sheet, toast } from "./dialogs.ts";
import { createNet, placeOf } from "./net.ts";
import { beenTo, keyInput } from "./net-sheet.ts";
import type { Project } from "./project.ts";
import { T } from "./strings.ts";

export function createPlayerNet(button: HTMLButtonElement, project: Project): { ask: ReturnType<typeof createWire>; wrong: (d: Diagnostic) => void; again: () => void } {
  const net = createNet(show), keys = createKeys(), origins = new Set<string>();
  /** What went wrong last. */
  let trouble = "";
  const place = (call: Pick<AiCall, "use" | "address">): void => { const to = placeOf(pathFor(call)); if (to) origins.add(to.origin); };
  for (const address of typedAddresses(project)) place({ use: "answer", address });
  button.hidden = !usesNet(project);
  function show(): void {
    button.querySelector("span")!.textContent = net.open ? T.netOpen : T.netShut;
    button.classList.toggle("open", net.open); button.classList.toggle("wrong", trouble !== "");
  }
  show();
  button.addEventListener("click", () => {
    const { box, body, row } = sheet(net.open ? T.netSheet : T.netTitle);
    if (trouble) { const p = el("p", "wrong", trouble); body.append(p); }
    body.append(...(net.open ? beenTo(net) : []), el("p", "", T.netPlayer));
    const typed = [...origins].map((origin) => { const key = keyInput(keys.get(origin) !== undefined); body.append(el("h3", "", origin), key); return { origin, key }; });
    const other = el("button", "btn", net.open ? T.netShutIt : T.cancel), yes = el("button", "btn main", net.open ? T.ok : T.netOpenIt);
    row.append(other, yes);
    other.addEventListener("click", () => { net.set(false); box.close(); });
    yes.addEventListener("click", () => {
      const now = typed.filter((q) => q.key.value.trim()).map(({ origin, key }) => ({ origin, key: keyIn(key.value) }));
      if (now.some((q) => q.key === null)) { toast(T.keyOdd); return; }
      for (const q of now) keys.set(q.origin, q.key);
      trouble = ""; net.set(true); show(); box.close();
    });
    box.showModal();
  });
  const send = createWire(net, keys, () => {});
  return {
    ask: (call, signal) => { place(call); return send(call, signal); },
    wrong(d) { if (d.why.startsWith("ai ")) { trouble = d.text; show(); } },
    again() { trouble = ""; show(); },
  };
}
