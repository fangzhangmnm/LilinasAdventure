// Runs a project: reads its pictures and sounds, builds the interpreter, keeps the time, draws the stage, and hands over what the player does with
// keys, buttons on the screen, gamepads and the pointer. The editor and the player both run a game with this and with nothing else, so that it is the
// same game in both. What is around the game it does not know: cards, films, windows, where a project comes from and where it goes.
// created 2026-12-30 by Claude Code, out of app.ts
import { decode, play, wakeOnPress } from "./audio.ts";
import type { CostumeMask } from "./geometry.ts";
import { readPads, rumblePads } from "./pad.ts";
import { load as loadPicture } from "./pictures.ts";
import { type Project, type Sound, nameOf } from "./project.ts";
import { type Editing, type Stage, type StageHooks, createStage } from "./stage.ts";
import { T } from "./strings.ts";
import { Vm } from "./vm.ts";

/** A project that is ready to run. The VM and the stage read these same maps: whoever changes a costume or a sound changes it here. */
export interface Game {
  project: Project;
  vm: Vm;
  /** By costume. */
  images: Map<string, HTMLImageElement>;
  masks: Map<string, CostumeMask>;
  /** By sound. null: this device cannot play it. It stays in the project all the same. */
  sounds: Map<string, AudioBuffer | null>;
}
export interface RuntimeHooks extends Partial<Pick<StageHooks, "readouts">> {
  /** They are keys on the screen, each named in its data-key. */
  buttons?: Iterable<HTMLElement>;
  /** Somebody is at something else than the game just now: neither keys nor gamepads are for it. */
  away?: () => boolean;
  /** After each frame of the screen. `ran`: something of the project was running. `stepped`: the game went on by a frame or more. `drawn`: there is a new picture. */
  after?: (frame: { ran: boolean; stepped: boolean; drawn: boolean }) => void;
  /** A frame took this long (ms) and the time stands still until goOn(). Without this nobody is asked, and the game goes on as fast as it can. */
  slow?: (ms: number) => void;
  /** What the stage does for whoever puts things in place. Without it the stage is only played. */
  editing?: Editing;
}
export interface Runtime {
  readonly stage: Stage;
  /** From now on this one runs. What the one before was playing is cut off. */
  use: (game: Game) => void;
  /** Something changed that no script did: a new picture with the next frame. */
  redraw: () => void;
  /** Time runs and the keys are heard from here on. Not before there is a game. */
  start: () => void;
  /** After slow(). The next time it is said when a frame takes longer than this (ms). */
  goOn: (patience?: number) => void;
}

export const loadSound = (s: Sound): Promise<AudioBuffer | null> => decode(s).catch(() => null);

/** Throws when a picture cannot be read. */
export async function load(project: Project): Promise<Game> {
  const images = new Map<string, HTMLImageElement>(), masks = new Map<string, CostumeMask>();
  for (const c of project.costumes) { const { image, mask } = await loadPicture(c); images.set(c.id, image); masks.set(c.id, mask); }
  const sounds = new Map(await Promise.all(project.sounds.map(async (s) => [s.id, await loadSound(s)] as const)));
  const vm = new Vm(project, masks, Math.random, { play: (id, tone, loop) => { const b = sounds.get(id); return b ? play(b, tone, loop) : null; }, rumble: rumblePads });
  return { project, vm, images, masks, sounds };
}

const NAMED: Record<string, string> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", " ": "space" };
/** What scripts call that key; null: they have no name for it. */
function keyName(e: KeyboardEvent): string | null {
  const named = NAMED[e.key] ?? (e.code === "Space" ? "space" : undefined);
  if (named) return named;
  const k = e.key.toLowerCase();
  if (/^[a-z0-9]$/.test(k)) return k;
  return /^(?:Key([A-Z])|Digit(\d))$/.exec(e.code)?.slice(1).find(Boolean)?.toLowerCase() ?? null; // an input method swallowed the letter
}
/** It goes into a text. */
export const isTyping = (e: Event): boolean => e.target instanceof Element && !!e.target.closest("input, textarea, [contenteditable=true]");

/** Clones have no limit; a frame that takes this long (ms) stops the clock and asks instead of freezing the page. */
const PATIENCE = 1000;

export function createRuntime(canvas: HTMLCanvasElement, { buttons = [], away = () => false, after, slow, readouts = () => true, editing }: RuntimeHooks = {}): Runtime {
  let game!: Game;
  let last = 0, owed = 0, wanted = true, glowing = false, moved = false;
  let patience = PATIENCE, stuck = false;
  const stage = createStage(canvas, {
    vm: () => game.vm,
    image: (id) => game.images.get(id)!,
    label: (v) => (v.spriteId === null ? v.name : T.variableLabel(nameOf(game.project.sprites.find((s) => s.id === v.spriteId)!), v.name)),
    nameOf: (id) => { const s = game.project.sprites.find((q) => q.id === id); return s?.kind === "sprite" ? nameOf(s) : ""; },
    readouts,
  }, editing);
  wakeOnPress();

  function frame(now: number): void {
    requestAnimationFrame(frame);
    const { vm } = game, step = 1000 / vm.framesPerSecond, began = performance.now();
    owed += Math.min(100, now - last);
    last = now;
    let ran = false, stepped = false;
    if (stuck) owed = 0;
    else if (!away()) vm.padIs(readPads());
    while (owed >= step - 2) { stepped = true; ran = vm.tick() || ran; owed -= step; if (performance.now() - began > patience) owed = 0; }
    const lit = vm.messagesShown && vm.sentMessages().some((m) => m.lit), wentOut = glowing && !lit; // nothing may be running any more by then
    glowing = lit;
    const { moving } = vm, drawn = ran || wanted || wentOut || moving || moved; // moved: once more when it is over
    moved = moving;
    wanted = false;
    if (drawn) stage.draw();
    after?.({ ran, stepped, drawn });
    const took = performance.now() - began;
    if (slow && vm.running && !stuck && took > patience) { stuck = true; slow(took); }
  }

  function start(): void {
    window.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || away() || isTyping(e)) return;
      const key = keyName(e);
      if (!key) return;
      if (key === "space" && e.target instanceof HTMLButtonElement) return; // a focused button is pressed with the space bar
      if (NAMED[e.key]) e.preventDefault();
      game.vm.keyDown(key);
    }, { capture: true });
    window.addEventListener("keyup", (e: KeyboardEvent) => { const key = keyName(e); if (key) game.vm.keyUp(key); }, { capture: true });
    window.addEventListener("blur", () => game.vm.releaseKeys());
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") game.vm.releaseKeys(); });
    // after a click the space bar belongs to the game again
    document.addEventListener("click", (e) => { if (e.detail > 0 && e.target instanceof Element) (e.target.closest("button") as HTMLButtonElement | null)?.blur(); });
    for (const b of buttons) {
      const key = b.dataset.key!, up = (): void => { b.classList.remove("down"); game.vm.keyUp(key); };
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add("down"); game.vm.keyDown(key); });
      b.addEventListener("pointerup", up);
      b.addEventListener("pointercancel", up);
      b.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    requestAnimationFrame((t) => { last = t; frame(t); });
  }

  const goOn = (more = PATIENCE): void => { stuck = false; patience = more; };
  return {
    stage, start, goOn,
    redraw: () => { wanted = true; },
    use(next) { game?.vm.stopAll(); game = next; wanted = true; goOn(); },
  };
}
