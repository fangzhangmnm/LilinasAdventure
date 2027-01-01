// Safety and privacy: what a project may use of this device, or of the world outside. Everything is shut until the person at the page opens it, for the project that is here and on this device; another project finds it
// shut again. No block can open anything, and nothing asks by itself: where something is wanted and shut, the button over the stage turns red, and it leads here. What the owner chose: ai-docs/workorders/security.md.
// created 2026-12-31 by Claude Code
import type { Keys } from "./ai-keys.ts";
import { el, sheet } from "./dialogs.ts";
import type { MicrobitWindow } from "./microbit-sheet.ts";
import type { Net } from "./net.ts";
import { askKey, beenTo } from "./net-sheet.ts";
import { pick } from "./picks.ts";
import { icon } from "./sprite-page.ts";
import { T } from "./strings.ts";

/** What there is to open, in the order it is shown. */
type Thing = "net" | "microbit";
const PICTURES: Readonly<Record<Thing, string>> = { net: "wifi", microbit: "chip" };

export interface SafetyHooks {
  net: Net;
  openNet: (open: boolean) => void;
  keys: Keys;
  keysChanged: () => void;
  microbit: MicrobitWindow;
}
export interface Safety {
  open: () => void;
  /** A script wanted this, and it was shut. `where`: the place it wanted to go to. */
  wants: (what: Thing, where?: string) => void;
  /** Nobody has wanted anything yet: everything starts anew, or this was opened. */
  forget: (what?: Thing) => void;
  /** Something was opened or shut. */
  paint: () => void;
}

export function createSafety(button: HTMLElement, { net, openNet, keys, keysChanged, microbit }: SafetyHooks): Safety {
  const wanted = new Map<Thing, string>();
  let draw: (() => void) | null = null;
  const isOpen = (what: Thing): boolean => (what === "net" ? net.open : microbit.connected);
  function paint(): void {
    for (const what of [...wanted.keys()]) if (isOpen(what)) wanted.delete(what);
    const things = Object.keys(PICTURES) as Thing[], open = things.filter(isOpen), shown = wanted.size ? things.filter((q) => wanted.has(q)) : open;
    button.classList.toggle("wrong", wanted.size > 0); button.classList.toggle("open", !wanted.size && open.length > 0);
    button.querySelector(".signs")!.replaceChildren(...(shown.length ? shown.map((q) => PICTURES[q]) : ["lock"]).map(icon));
    const says = T.safetySays(shown.length ? shown.map((q) => T.safetyState[q](wanted.has(q))) : [T.safetyShut]);
    button.title = says; button.setAttribute("aria-label", says);
    draw?.();
  }
  /** One thing: its name and its switch, and under it what there is to say. */
  function part(what: Thing, name: string, turn: (on: boolean) => void): { box: HTMLElement; about: HTMLElement; paint: () => void } {
    const box = el("section", "safe"), head = el("header"), title = el("h3"), about = el("div");
    const way = pick(name, [{ label: T.shut, value: false }, { label: T.opened, value: true }], () => isOpen(what), turn);
    way.group.id = `safe-${what}`;
    title.append(icon(PICTURES[what]), name); head.append(title, way.group); box.append(head, about);
    return { box, about, paint: () => { way.paint(); box.classList.toggle("wrong", wanted.has(what)); } };
  }
  function open(): void {
    const { box, body, row } = sheet(T.safetyTitle), ok = el("button", "btn main", T.ok);
    const web = part("net", T.safetyNet, openNet), board = part("microbit", "micro:bit", (on) => { if (on) microbit.open(); else microbit.leave(); });
    const saved = el("section", "safe"), list = el("div");
    saved.append(el("h3", "", T.keysTitle), list);
    draw = () => {
      web.paint(); board.paint();
      const wants = wanted.get("net");
      web.about.replaceChildren(...(net.open ? beenTo(net) : [el("p", "", wants === undefined ? T.safetyNetBody : T.netWanted(wants))]));
      board.about.replaceChildren(el("p", "", microbit.connected ? T.microbitThere(microbit.name) : wanted.has("microbit") ? T.microbitWanted : T.safetyMicrobitBody));
      const all = keys.origins().sort();
      list.replaceChildren(...all.map((origin) => {
        const line = el("div", "key-row"), other = el("button", "btn", T.keyChange), drop = el("button", "btn danger");
        other.addEventListener("click", () => askKey(keys, origin, () => { keysChanged(); draw?.(); }));
        drop.append(icon("trash-can")); drop.title = T.keyDropOf(origin); drop.setAttribute("aria-label", T.keyDropOf(origin));
        drop.addEventListener("click", () => { keys.set(origin, null); keysChanged(); draw?.(); });
        line.append(el("span", "", origin), other, drop);
        return line;
      }), el("p", "", all.length ? T.keysBody : T.keysNone));
    };
    body.append(el("p", "", T.safetyBody), web.box, saved, board.box);
    row.append(ok);
    ok.addEventListener("click", () => box.close());
    box.addEventListener("close", () => { draw = null; });
    box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
    draw();
    box.showModal();
    ok.focus();
  }
  button.addEventListener("click", open);
  return { open, paint, wants(what, where = "") { if (isOpen(what) || wanted.get(what) === where) return; wanted.set(what, where); paint(); }, forget(what) { if (what) wanted.delete(what); else wanted.clear(); paint(); } };
}
