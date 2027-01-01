// The button that says whether a micro:bit is connected, and its window: how to get one ready, connecting it, and how it is right now, to see that it is heard. The editor and the player both have it, and it is only
// there for a project that has blocks of it. created 2026-12-31 by Claude Code
import { el, sheet, toast } from "./dialogs.ts";
import { type Microbit, DIRECTIONS, PINS } from "./microbit.ts";
import { type MicrobitLink, createMicrobitLink } from "./microbit-link.ts";
import { T } from "./strings.ts";

/** The program it needs, as Scratch gives it: for both kinds of micro:bit. */
const PROGRAM = "https://downloads.scratch.mit.edu/microbit/scratch-microbit-1.2.0.hex.zip";

export interface MicrobitButton {
  readonly connected: boolean;
  send: (bytes: Uint8Array) => void;
  /** The project has blocks of it. One that is connected is there all the same: how else would one take it off. */
  wanted: (yes: boolean) => void;
  open: () => void;
}
/** `heard`: how it is now; null: it is not there. */
export function createMicrobitButton(button: HTMLButtonElement, heard: (now: Microbit | null) => void, changed: () => void = () => {}): MicrobitButton {
  let uses = false, now: Microbit | null = null, draw: (() => void) | null = null;
  let was: MicrobitLink["state"] = "off";
  const link: MicrobitLink = createMicrobitLink((to) => { now = to; heard(to); draw?.(); }, () => { if (link.state === "on" && was !== "on") toast(T.microbitJoined(link.name)); was = link.state; show(); draw?.(); changed(); });
  const words = button.querySelector("small, span")!;
  function show(): void {
    const on = link.state === "on";
    button.hidden = !uses && !on;
    button.setAttribute("aria-pressed", String(on)); button.classList.toggle("open", on); button.classList.toggle("wrong", link.trouble !== null);
    words.textContent = on ? T.microbitOn : T.microbitOff;
  }
  function open(): void {
    const { box, body, row } = sheet(""), title = el("h2"), said = el("p"), steps = el("ol"), senses = el("p", "senses"), no = el("button", "btn"), yes = el("button", "btn main");
    box.prepend(title); body.append(said, steps, senses); row.append(no, yes);
    for (const text of T.microbitSteps) steps.append(el("li", "", text));
    const get = el("a", "", T.microbitProgram);
    Object.assign(get, { href: PROGRAM, target: "_blank", rel: "noreferrer" });
    steps.children[0]!.append(" ", get);
    draw = () => {
      const { state, trouble } = link, on = state === "on";
      title.textContent = !link.can ? T.microbitCannot : on ? T.microbitThere(link.name) : T.microbitTitle;
      said.textContent = !link.can ? T.microbitElsewhere : on ? T.microbitNow : state === "joining" ? T.microbitJoining : trouble ? T.microbitTrouble[trouble.why]("says" in trouble ? trouble.says : "") : "";
      said.hidden = !said.textContent; said.className = link.can && !on && trouble ? "wrong" : "";
      steps.hidden = !link.can || on;
      senses.hidden = !on; senses.textContent = on && now ? sensed(now) : "";
      no.textContent = on ? T.microbitTakeOff : T.cancel; yes.textContent = on || !link.can ? T.ok : T.microbitJoin;
      no.hidden = !link.can; yes.disabled = state === "joining";
    };
    no.addEventListener("click", () => { const on = link.state === "on"; if (on || link.state === "joining") link.leave(); box.close(); });
    yes.addEventListener("click", () => { if (link.can && link.state === "off") void link.join(); else box.close(); });
    box.addEventListener("close", () => { draw = null; });
    box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
    draw();
    box.showModal();
  }
  button.addEventListener("click", open);
  show();
  return { get connected() { return link.state === "on"; }, send: link.send, wanted(yes) { uses = yes; show(); }, open };
}
/** All of it in a few words. */
function sensed({ on, tilt }: Microbit): string {
  const light = (what: string, name: string): string => `${name} ${on.has(what) ? "●" : "○"}`;
  return [light("button:A", "A"), light("button:B", "B"), ...PINS.map((p) => light(`pin:${p}`, T.microbitPin(p))), ...DIRECTIONS.filter((d) => tilt[d] > 0).map((d) => `${T.microbit[d]} ${tilt[d]}°`)].join("　");
}
