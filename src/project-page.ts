// What belongs to a project as a whole, on the page of the director: how big its stage is, and how many frames it has in a second and beats in a minute. Each choice holds at once. created 2026-12-30 by Claude Code
import { TEMPI, isTempo } from "./beat.ts";
import { el } from "./dialogs.ts";
import type { Size } from "./geometry.ts";
import { pick } from "./picks.ts";
import type { FramesPerSecond, Project } from "./project.ts";
import { T } from "./strings.ts";

export type StageSettings = Pick<Project, "stage" | "framesPerSecond" | "beatsPerMinute">;
/** All but the tall one are as high as in Scratch, so that what stands on the ground still does. */
const SHAPES: readonly (readonly [string, Size])[] = [["4 : 3", { width: 480, height: 360 }], ["16 : 9", { width: 640, height: 360 }], ["1 : 1", { width: 360, height: 360 }], ["9 : 16", { width: 360, height: 640 }]];
const RATES: readonly FramesPerSecond[] = [30, 60];

/** `set` gets all of them each time. */
export function projectSettings(now: StageSettings, set: (to: StageSettings) => void): HTMLElement[] {
  let { stage, framesPerSecond, beatsPerMinute } = now;
  const tell = (): void => set({ stage: { ...stage }, framesPerSecond, beatsPerMinute });
  /** Typed in full and then left. What is no number for it goes back to what it was. */
  const measure = (name: string, read: () => number, take: (n: number) => void, fits: (n: number) => boolean): HTMLInputElement => {
    const input = el("input", "field");
    Object.assign(input, { type: "text", inputMode: "decimal", autocomplete: "off", value: String(read()) });
    input.setAttribute("aria-label", name);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); input.blur(); } });
    input.addEventListener("change", () => { const n = Number(input.value.trim() || NaN); if (fits(n) && n !== read()) { take(n); tell(); paint(); } input.value = String(read()); });
    return input;
  };
  const whole = (n: number): boolean => Number.isInteger(n) && n > 0;
  const width = measure(T.stageWidth, () => stage.width, (n) => { stage = { ...stage, width: n }; }, whole), height = measure(T.stageHeight, () => stage.height, (n) => { stage = { ...stage, height: n }; }, whole);
  const beats = measure(T.beatsTitle, () => beatsPerMinute, (n) => { beatsPerMinute = n; }, isTempo);
  const shape = pick(T.stageMeasure, SHAPES.map(([label, value]) => ({ label, value })), () => SHAPES.find(([, s]) => s.width === stage.width && s.height === stage.height)?.[1] ?? null, (s) => { stage = s; width.value = String(s.width); height.value = String(s.height); tell(); });
  const rate = pick(T.fpsTitle, RATES.map((n) => ({ label: T.fps(n), value: n })), () => framesPerSecond, (n) => { framesPerSecond = n; tell(); });
  function paint(): void { shape.paint(); rate.paint(); }
  const numbers = el("div", "stage-size");
  numbers.append(width, el("span", "", "×"), height);
  beats.classList.add("beats");
  return [el("h3", "", T.stageMeasure), shape.group, numbers, el("p", "", T.stageSizeBody), el("h3", "", T.fpsTitle), rate.group, el("p", "", T.fpsBody), el("h3", "", T.beatsTitle), beats, el("p", "", T.beatsBody(TEMPI.least, TEMPI.most))];
}
