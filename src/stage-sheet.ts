// What belongs to the stage of a project as a whole: how big it is, and how many frames it has in a second and beats in a minute. created 2026-12-30 by Claude Code
import { TEMPI, isTempo } from "./beat.ts";
import { el, sheet } from "./dialogs.ts";
import type { Size } from "./geometry.ts";
import type { FramesPerSecond, Project } from "./project.ts";
import { T } from "./strings.ts";

export type StageSettings = Pick<Project, "stage" | "framesPerSecond" | "beatsPerMinute">;
/** All but the tall one are as high as in Scratch, so that what stands on the ground still does. */
const SHAPES: readonly (readonly [string, Size])[] = [["4 : 3", { width: 480, height: 360 }], ["16 : 9", { width: 640, height: 360 }], ["1 : 1", { width: 360, height: 360 }], ["9 : 16", { width: 360, height: 640 }]];
const RATES: readonly FramesPerSecond[] = [30, 60];

/** null: nothing is to change. */
export function askStage(now: StageSettings): Promise<StageSettings | null> {
  return new Promise((resolve) => {
    const { box, body, row } = sheet(T.stageSheet);
    let answer: StageSettings | null = null, framesPerSecond = now.framesPerSecond;
    const paint: (() => void)[] = [], repaint = (): void => { for (const p of paint) p(); };
    const pick = <V>(name: string, choices: readonly (readonly [string, V])[], chosen: (v: V) => boolean, take: (v: V) => void): HTMLElement => {
      const group = el("div", "pick");
      group.setAttribute("role", "group"); group.setAttribute("aria-label", name);
      for (const [label, v] of choices) {
        const b = el("button", "", label);
        b.addEventListener("click", () => { take(v); repaint(); });
        paint.push(() => b.setAttribute("aria-pressed", String(chosen(v))));
        group.append(b);
      }
      return group;
    };
    const measure = (name: string, n: number): HTMLInputElement => {
      const input = el("input", "field");
      Object.assign(input, { type: "text", inputMode: "numeric", autocomplete: "off", value: String(n) });
      input.setAttribute("aria-label", name);
      input.addEventListener("input", repaint);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); yes.click(); } });
      return input;
    };
    const width = measure(T.stageWidth, now.stage.width), height = measure(T.stageHeight, now.stage.height), beats = measure(T.beatsTitle, now.beatsPerMinute);
    const number = (i: HTMLInputElement): number | null => (/^\s*\d+\s*$/.test(i.value) && Number(i.value) > 0 ? Number(i.value) : null);
    const tempo = (): number | null => { const n = Number(beats.value.trim() || NaN); return isTempo(n) ? n : null; };
    const numbers = el("div", "stage-size");
    numbers.append(width, el("span", "", "×"), height);
    const no = el("button", "btn", T.cancel), yes = el("button", "btn main", T.ok);
    paint.push(() => { yes.disabled = number(width) === null || number(height) === null || tempo() === null; });
    body.append(
      el("h3", "", T.stageMeasure),
      pick(T.stageMeasure, SHAPES, (s) => number(width) === s.width && number(height) === s.height, (s) => { width.value = String(s.width); height.value = String(s.height); }),
      numbers, el("p", "", T.stageSizeBody),
      el("h3", "", T.fpsTitle),
      pick(T.fpsTitle, RATES.map((n) => [T.fps(n), n] as const), (n) => n === framesPerSecond, (n) => { framesPerSecond = n; }),
      el("p", "", T.fpsBody),
      el("h3", "", T.beatsTitle), beats, el("p", "", T.beatsBody(TEMPI.least, TEMPI.most)),
    );
    no.addEventListener("click", () => box.close());
    yes.addEventListener("click", () => { answer = { stage: { width: number(width)!, height: number(height)! }, framesPerSecond, beatsPerMinute: tempo()! }; box.close(); });
    row.append(no, yes);
    repaint();
    box.addEventListener("close", () => resolve(answer));
    box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
    box.showModal();
  });
}
