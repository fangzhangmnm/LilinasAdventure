// The two small windows about the looks (view.ts): one for the scripts, one for the stage. Each stays open next to what it is about, so that a choice shows at once.
// What makes it a window (moving it, keeping it on the screen, what is in front) = @internal/workbench-elements. created 2026-12-26 by Claude Code
import { registerFloatingWindow } from "@internal/workbench-elements";
import { el } from "./dialogs.ts";
import type { StageMode, StageView } from "./editor-state.ts";
import { type Pick, pick } from "./picks.ts";
import { icon } from "./sprite-page.ts";
import { T } from "./strings.ts";
import { INDENTS, type View } from "./view.ts";

export interface Looks { now: () => View; set: (some: Partial<View>) => void }
const GAP = 8;

/** `button` opens and closes it. `beside`: what it is about, and is not to lie over when it is opened for the first time. */
function floating(button: HTMLElement, id: string, title: string, beside?: HTMLElement): HTMLElement {
  const box = el("section", "view-window"), head = el("header"), close = el("button", "close", "×");
  box.dataset.window = id;
  box.setAttribute("aria-label", title); close.setAttribute("aria-label", T.close);
  head.append(el("h2", "", title), close);
  box.append(head);
  box.hidden = true;
  document.body.append(box);
  let placed = false;
  const win = registerFloatingWindow(box, { id, head, ignoreDragOn: (t) => t.closest("button") !== null, onOpenChange: (open) => button.setAttribute("aria-pressed", String(open)) });
  button.setAttribute("aria-pressed", "false");
  close.addEventListener("click", () => win.close());
  button.addEventListener("click", () => {
    if (!win.toggle() || placed) return;
    placed = true; // where it is put after that is up to the person
    const b = button.getBoundingClientRect(), r = beside?.getBoundingClientRect(), w = box.offsetWidth;
    win.restore(!r ? { left: b.right - w, top: b.bottom + 6 } : innerWidth - r.right > w + GAP ? { left: r.right + GAP, top: b.top } : r.left > w + GAP ? { left: r.left - w - GAP, top: b.top } : { left: r.left, top: r.bottom + GAP });
  });
  return box;
}
function row(name: string, key: string, { group }: Pick): HTMLElement {
  const line = el("div", "view-row");
  group.dataset.key = key;
  line.append(el("span", "", name), group);
  return line;
}

/** How scripts are drawn. */
export function createScriptsWindow(button: HTMLElement, { now, set }: Looks): void {
  const box = floating(button, "view", T.viewTitle), paints: (() => void)[] = [];
  const choice = <K extends "blocks" | "indent" | "vendors" | "science">(key: K, name: string, choices: readonly { value: View[K]; label: string }[], idle?: () => boolean): void => {
    const p = pick(name, choices, () => now()[key], (value) => { set({ [key]: value } as Partial<View>); for (const q of paints) q(); }, idle);
    paints.push(p.paint);
    box.append(row(name, key, p));
  };
  choice("blocks", T.viewBlocks, [{ value: "scratch", label: T.viewScratch }, { value: "python", label: T.viewPython }]);
  choice("indent", T.viewIndent, INDENTS.map((n) => ({ value: n, label: T.viewCharacters(n) })), () => now().blocks === "scratch");
  choice("vendors", T.viewVendors, [{ value: "hidden", label: T.readoutsHidden }, { value: "shown", label: T.readoutsShown }]);
  choice("science", T.viewScience, [{ value: "textbook", label: T.viewTextbook }, { value: "words", label: T.viewWords }]);
}

/** What can be looked at, or done, while things are put in place only. */
export interface StageLooks extends Looks {
  /** The stage looks where the camera of the scene looks. */
  following: () => boolean;
  follow: () => void;
  shapes: () => boolean;
  showShapes: (on: boolean) => void;
  view: () => StageView;
  turn: (to: StageView) => void;
}
/** What the stage shows. Large pictures for what is wanted often; the rest is folded up under them. Returns what paints it anew after something was changed elsewhere. */
export function createStageWindow(button: HTMLElement, beside: HTMLElement, { now, set, ...stage }: StageLooks): () => void {
  const box = floating(button, "sight", T.sightTitle, beside), tiles = el("div", "tiles"), more = el("details"), paints: (() => void)[] = [];
  const paint = (): void => { for (const p of paints) p(); };
  const tile = (id: string, picture: string, name: string, title: string, on: () => boolean, press: () => void, idle: () => boolean = () => false): void => {
    const b = el("button");
    b.type = "button"; b.id = id; b.title = title;
    b.append(icon(picture), el("span", "", name));
    b.addEventListener("click", () => { press(); paint(); });
    paints.push(() => { b.setAttribute("aria-pressed", String(on())); b.disabled = idle(); });
    tiles.append(b);
  };
  const playing = (): boolean => stage.view() === "game";
  tile("follow", "camera-follow", T.follow, T.followTitle, stage.following, stage.follow, playing);
  tile("shapes", "collision-shape", T.collision, T.showShapes, stage.shapes, () => stage.showShapes(!stage.shapes()), playing);
  for (const [key, picture, name] of [["variables", "readout", T.viewVariables], ["messages", "message", T.viewMessages]] as const)
    tile(`show-${key}`, picture, name, T.showOnStage(name), () => now()[key] === "shown", () => set({ [key]: now()[key] === "shown" ? "hidden" : "shown" }));
  const MODES: readonly { value: StageMode; label: string }[] = [{ value: "apart", label: T.modeApart }, { value: "together", label: T.modeTogether }];
  const mode = pick(T.modeTitle, MODES, () => now().mode, (value) => { set({ mode: value }); paint(); }), about = el("p");
  const view = pick(T.viewStage, [{ value: "editor" as const, label: T.stageEditor }, { value: "game" as const, label: T.stageGame }], stage.view, stage.turn, () => now().mode === "together");
  view.group.id = "tabs";
  paints.push(mode.paint, view.paint, () => { about.textContent = now().mode === "apart" ? T.modeApartBody : T.modeTogetherBody; });
  more.append(el("summary", "", T.advanced), row(T.modeTitle, "mode", mode), about, row(T.viewStage, "view", view));
  box.append(tiles, more);
  paint();
  return paint;
}
