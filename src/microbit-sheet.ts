// The window of the micro:bit: how to get one ready, connecting it, and how it is right now, to see that it is heard. The editor and the player both have it. In the player a button says whether one is connected, and is
// only there for a project that has blocks of it; the editor says it with the other things of safety-sheet.ts. created 2026-12-31 by Claude Code
import { el, sheet, toast } from "./dialogs.ts";
import { type Microbit, DIRECTIONS, PINS, microphoneMessage } from "./microbit.ts";
import { type MicrobitLink, createMicrobitLink } from "./microbit-link.ts";
import { T } from "./strings.ts";

/** The program it needs: ours, for the second kind of micro:bit, from the site this page is of, or else from the one of every day; and Scratch's, for both kinds, without the microphone and the speaker. */
const HOME = "https://fangzhangmnm.github.io/LilinasAdventure/", PROGRAM = `${HOME}${location.href.startsWith(HOME) && !location.href.startsWith(`${HOME}dev/`) ? "" : "dev/"}assets/microbit/lilina-microbit-v2.hex`;
const OLDER = "https://downloads.scratch.mit.edu/microbit/scratch-microbit-1.2.0.hex.zip";

export interface MicrobitWindow {
  readonly connected: boolean;
  /** What the browser calls it. */
  readonly name: string;
  send: (bytes: Uint8Array) => void;
  /** The project has blocks of it, and of its microphone. One that is connected is there all the same: how else would one take it off. */
  wanted: (yes: boolean, microphone: boolean) => void;
  open: () => void;
  leave: () => void;
}
/** `heard`: how it is now; null: it is not there. */
export function createMicrobitWindow(button: HTMLButtonElement | null, heard: (now: Microbit | null) => void, changed: () => void = () => {}): MicrobitWindow {
  let uses = false, hears = false, hearing = false, now: Microbit | null = null, draw: (() => void) | null = null;
  let was: MicrobitLink["state"] = "off";
  const link: MicrobitLink = createMicrobitLink((to) => { now = to; heard(to); listen(); draw?.(); }, () => { if (link.state === "on" && was !== "on") toast(T.microbitJoined(link.name)); was = link.state; show(); draw?.(); changed(); });
  /** Its microphone is off until it is told otherwise. */
  function listen(): void {
    if (!now) hearing = false;
    else if (now.sound && link.state === "on" && hearing !== hears) link.send(microphoneMessage(hearing = hears));
  }
  function show(): void {
    if (!button) return;
    const on = link.state === "on";
    button.hidden = !uses && !on;
    button.setAttribute("aria-pressed", String(on)); button.classList.toggle("open", on); button.classList.toggle("wrong", link.trouble !== null);
    button.querySelector("small")!.textContent = on ? T.microbitOn : T.microbitOff;
  }
  function open(): void {
    const { box, body, row } = sheet(""), title = el("h2"), said = el("p"), steps = el("ol"), senses = el("p", "senses"), no = el("button", "btn"), yes = el("button", "btn main");
    box.prepend(title); body.append(said, steps, senses); row.append(no, yes);
    for (const text of T.microbitSteps) steps.append(el("li", "", text));
    const get = (href: string): HTMLElement => Object.assign(el("a", "", T.microbitProgram), { href, target: "_blank", rel: "noreferrer" });
    steps.children[0]!.append(" ", get(PROGRAM), el("br"), T.microbitOlder, " ", get(OLDER));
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
  button?.addEventListener("click", open);
  show();
  return { get connected() { return link.state === "on"; }, get name() { return link.name; }, leave: link.leave, send: link.send, wanted(yes, microphone) { uses = yes; hears = microphone; listen(); show(); }, open };
}
/** All of it in a few words. */
function sensed({ on, tilt, sound }: Microbit): string {
  const light = (what: string, name: string): string => `${name} ${on.has(what) ? "●" : "○"}`;
  return [light("button:A", "A"), light("button:B", "B"), ...PINS.map((p) => light(`pin:${p}`, T.microbitPin(p))), ...DIRECTIONS.filter((d) => tilt[d] > 0).map((d) => `${T.microbit[d]} ${tilt[d]}°`), ...(sound?.level ? [`${T.blocks.microbit_loudness} ${sound.level}`] : [])].join("　");
}
