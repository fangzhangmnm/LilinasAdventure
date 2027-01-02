// Runs a project: reads its pictures and sounds, starts the thread the game is in (game-host.ts), and hands over what the player does with keys, buttons on
// the screen, gamepads and the pointer. The sounds are played here. The editor and the player both run a game with this and with nothing else, so that it is
// the same game in both. What is around the game it does not know: cards, films, windows, where a project comes from and where it goes.
// The project on this side is kept as the game says it is (game-talk.ts). What was said before the game heard of the last order is not taken over: it did not
// know yet, and says it anew once it does. created 2026-12-30 by Claude Code, out of app.ts
import GAME from "../build/game.txt"; // of game-thread.ts, by scripts/build.sh: in here, so that it is there wherever this is, and of the same version
import { createAskBox } from "./ask-box.ts";
import { decode, play, wakeOnPress } from "./audio.ts";
import { type Port, answer, caller } from "./calls.ts";
import type { Diagnostic } from "./diagnostics.ts";
import { type Field, type Inputs, type News, type Orders, type Parts, type Read, type Showing, type Spot, type Standing, type Touch, received } from "./game-talk.ts";
import type { AiAnswer, AiCall } from "./ai-talk.ts";
import { type CostumeMask, type Point, STILL, fromScreen } from "./geometry.ts";
import { keyName, scrolls } from "./keys.ts";
import { type Microbit, same } from "./microbit.ts";
import { type PadState, readPads, rumblePads } from "./pad.ts";
import { bitmapOf, decoded, load as loadPicture } from "./pictures.ts";
import { type BlockState, type Costume, type Project, type Sound, type Variable, nameOf } from "./project.ts";
import { fromMiddle, onPage } from "./stage-eye.ts";
import { LANGUAGE } from "./strings.ts";
import { type ItemValue, type PictureValue, type Value, eachInAsync, isPicture } from "./values.ts";
import type { Voice } from "./vm.ts";

/** A project that is ready to run. */
export interface Game {
  /** Poses in it are as the game last said. */
  project: Project;
  /** By id, the values too. This is what there is of them: project.variables is only how it was read. */
  variables: Map<string, Variable>;
  /** By costume. */
  images: Map<string, HTMLImageElement>;
  masks: Map<string, CostumeMask>;
  /** By sound. null: this device cannot play it. It stays in the project all the same. */
  sounds: Map<string, AudioBuffer | null>;
  /** For the thread, once. */
  pictures: Map<string, ImageBitmap>;
}
/** After each frame of the screen. */
export interface Round {
  /** The game said how it stands. */
  told: boolean;
  /** Scripts did something. */
  ran: boolean;
  /** What Showing.reads asks for, one for each frame of the game. */
  rows: Read[];
}
export interface RuntimeHooks extends Partial<Pick<News, "picked" | "framed" | "centred" | "moved" | "boxed" | "slow" | "picture">> {
  /** Stop the player when switching to the editor in the same document. */
  signal?: AbortSignal;
  /** They are keys on the screen, each named in its data-key. */
  buttons?: Iterable<HTMLElement>;
  /** Somebody is at something else than the game just now: neither keys nor gamepads are for it. */
  away?: () => boolean;
  after?: (round: Round) => void;
  /** Something went wrong in a block. Said once until runtime.forgetWrong(). */
  wrong?: (d: Diagnostic) => void;
  /** To a big model and back. Without this the network counts as shut. Nobody waits any more when the signal says so. */
  ask?: (call: AiCall, signal: AbortSignal) => Promise<AiAnswer>;
  /** What the micro:bit is told. Without this nobody hears it. */
  microbit?: (bytes: Uint8Array) => void;
  /** That place on the page is over the box, where what is let go goes back in. */
  overBox?: (at: Point) => boolean;
}
export interface Runtime {
  /** From now on this one runs. What the one before was playing is cut off. */
  use: (game: Game) => void;
  /** Time runs and the keys are heard from here on. Not before there is a game. */
  start: () => void;
  /** What the game is to do. It does so when it comes to it; how things stand then is in `now` and in the project. */
  readonly order: Orders;
  readonly input: Pick<Inputs, "keyDown" | "keyUp" | "goOn" | "film" | "taken" | "filmEnd">;
  /** The micro:bit is like this now; null: it is not there. While the person is at something else the game does not hear of it; then it hears how it is by then. */
  microbit: (now: Microbit | null) => void;
  /** As it was said last. */
  readonly now: Standing;
  /** What there is on the stage besides the game, and what is to be told. What has not changed is not said again. */
  show: (now: Showing) => void;
  /** After names, lists or variables of the project have changed. */
  tellParts: () => void;
  /** What this reporter block says right now. */
  report: (block: BlockState) => Promise<Value | null>;
  /** The picture that this sprite wears instead of a costume right now; null: it wears none. */
  painted: (spriteId: string) => Promise<PictureValue | null>;
  /** The size of the canvas on the page may have changed. */
  resize: () => void;
  /** Where in the world that place on the page is; null: it is not on the stage. */
  at: (client: Point, screen?: boolean) => Point | null;
  /** Where on the page that place in the world is, on the stage or past its edge. */
  onPage: (p: Point) => Point;
  /** CSS pixels for one unit of the world. */
  unit: (screen?: boolean) => number;
}

export const loadSound = (s: Sound): Promise<AudioBuffer | null> => decode(s).catch(() => null);

/** Throws when a picture cannot be read. */
export async function load(project: Project): Promise<Game> {
  const images = new Map<string, HTMLImageElement>(), masks = new Map<string, CostumeMask>(), pictures = new Map<string, ImageBitmap>();
  for (const c of project.costumes) { const { image, mask, picture } = await readCostume(c); images.set(c.id, image); masks.set(c.id, mask); pictures.set(c.id, picture); }
  const sounds = new Map(await Promise.all(project.sounds.map(async (s) => [s.id, await loadSound(s)] as const)));
  const shown = (v: ItemValue) => isPicture(v) ? decoded(v) : v;
  const variables = new Map(await Promise.all(project.variables.map(async (v) => [v.id, { ...v, ...(v.initial === undefined ? {} : {initial:await eachInAsync(v.initial,shown)}), value: await eachInAsync(v.value, shown) }] as const)));
  for (const q of project.instances ?? []) for (const [id,v] of Object.entries(q.own)) q.own[id] = await eachInAsync(v, shown);
  return { project, variables, images, masks, sounds, pictures };
}
/** `picture`: the same as the image, for the thread. */
export async function readCostume(c: Costume): Promise<{ image: HTMLImageElement; mask: CostumeMask; picture: ImageBitmap }> {
  const a = await loadPicture(c);
  return { ...a, picture: await bitmapOf(c, a.image) };
}

const isTypingAt = (e: Element): boolean => !!e.closest("input, textarea, [contenteditable=true]");
/** It goes into a text. */
export const isTyping = (e: Event): boolean => e.target instanceof Element && isTypingAt(e.target);

/** As the player has it: the game, all of it, and nobody at work on it. */
const PLAYED: Showing = { may: { playPointer: true, dragSprite: false, moveEye: false }, scene: null, box: "", shapes: null, readouts: { variables: true, messages: true }, open: "", born: null, reads: { list: 0, of: [], plots: [] } };
/** That of the player. */

function startThread(signal?: AbortSignal): Port {
  const threadUrl = URL.createObjectURL(new Blob([GAME], { type: "text/javascript" }));
  const thread = new Worker(threadUrl, { name: LANGUAGE });
  URL.revokeObjectURL(threadUrl);
  signal?.addEventListener("abort", () => thread.terminate());
  thread.addEventListener("error", (e) => reportError(new Error(`in the game: ${e.message}`)));
  return thread;
}

export function createRuntime(canvas: HTMLCanvasElement, { signal, buttons = [], away = () => false, overBox = () => false, after, wrong, ask, microbit, ...hooks }: RuntimeHooks = {}, thread = startThread(signal)): Runtime {
  let game!: Game;
  const input = caller<Inputs>(thread);
  /** How many orders there were, how many of them the game has heard, and what the count was when this game came and when what went wrong was forgotten. */
  let orders = 0, heard = 0, came = 0, forgot = 0;
  const order = new Proxy({} as Orders, { get: (_, name) => (...given: unknown[]): void => { input.turn(++orders); (input as unknown as Record<string, (...given: unknown[]) => void>)[name as string]!(...given); if (name === "forgetWrong") forgot = orders; } });
  const now: Standing = { running: false, sprites: [], variables: [], messagesShown: false, clones: 0, cloneCounts: new Map(), tops: new Set(), own: null, carried: null, eye: STILL, where: null };
  let round: Round = { told: false, ran: false, rows: [] };
  let showing = PLAYED, shown = "";
  input.begin(canvas.transferControlToOffscreen(), !!hooks.slow);
  wakeOnPress(signal);

  // ---- what the game says ----
  const voices = new Map<number, Voice>(), asked = new Map<number, (value: Value | null) => void>(), looking = new Map<number, (picture: PictureValue | null) => void>();
  let questions = 0;
  /** What is asked of big models right now. */
  const asking = new Map<number, AbortController>();
  signal?.addEventListener("abort", () => { for (const pending of asking.values()) pending.abort(); });
  const unask = (n: number): void => { asking.get(n)?.abort(); asking.delete(n); };
  /** Of the game that is here. What the one before had to say is over. */
  const ours = <A extends unknown[]>(run: ((...given: A) => void) | undefined) => (...given: A): void => { if (heard >= came) run?.(...given); };
  /** The pictures that the game said last, by which one it is: it says their dots once. */
  let held = new Map<string, PictureValue>();
  answer<News>(thread, {
    heard(n) { heard = n; },
    frame: ours((to, { list, rows }, ran) => {
      // Even a superseded frame can be the only one carrying these pixels.
      const next = new Map<string, PictureValue>();
      const whole = (v: PictureValue): PictureValue => {
        const p = held.get(v.picture) ?? v;
        next.set(v.picture, p);
        return p;
      };
      const values = to.variables.map((v) => ({ ...v, value: received(v.value, whole) }));
      const own = to.own && new Map([...to.own].map(([id, v]) => [id, received(v, whole)] as const));
      const instances = (to.instances ?? []).map(q => ({ ...q, own: Object.fromEntries(Object.entries(q.own).map(([id,v])=>[id,received(v,whole)])) }));
      held = next;
      round.ran ||= ran;
      if (list === showing.reads.list) round.rows.push(...rows.map(({ drawn, values }) => ({ drawn, values: values.map((v) => (v === null ? v : received(v))) })));
      if (heard < orders) return;
      round.told = true;
      Object.assign(now, { ...to, instances, variables: values, own });
      const { project, variables } = game, sprites = new Map(project.sprites.map((s) => [s.id, s]));
      for (const { goesWith, ...pose } of to.sprites) {
        const s = sprites.get(pose.id);
        if (!s) continue;
        Object.assign(s, pose);
        if (goesWith === "screen") s.goesWith = goesWith; else delete s.goesWith;
      }
      for (const { id, value, shown } of values) { const v = variables.get(id); if (v) { v.value = value; v.shown = shown; } }
      project.instances = instances;
      project.messagesShown = to.messagesShown;
    }),
    wrong: ours((d) => { if (heard >= forgot) wrong?.(d); }),
    reported(n, value) { asked.get(n)?.(value === null ? null : received(value)); asked.delete(n); },
    painted(n, picture) { looking.get(n)?.(picture); looking.delete(n); },
    play: ours((n, sound, tone, loop) => { const b = game.sounds.get(sound); if (b) voices.set(n, play(b, tone, loop && (game.project.sounds.find((q) => q.id === sound)?.loop ?? true), () => { voices.delete(n); input.ended(n); })); else input.ended(n); }),
    tune(n, tone) { voices.get(n)?.set(tone); },
    hush(n) { voices.get(n)?.stop(); voices.delete(n); },
    rumble: ours(rumblePads),
    microbit: ours(microbit),
    ask: ours((n, call) => {
      const stop = new AbortController();
      asking.set(n, stop);
      void (ask ? ask(call, stop.signal) : Promise.resolve<AiAnswer>({ wrong: "shut", says: "" })).then((answer) => { if (asking.delete(n)) input.answered(n, answer); });
    }),
    unask,
    field: ours((at) => { field = at; }),
    slow: ours(hooks.slow),
    picked: ours(hooks.picked),
    framed: ours(hooks.framed),
    centred: ours(hooks.centred),
    moved: ours(hooks.moved),
    boxed: ours(hooks.boxed),
    picture: (...given) => hooks.picture?.(...given),
  });

  // ---- what the player is asked ----
  let field: Field | null = null;
  const box = createAskBox(canvas, () => !away() && !(document.activeElement && isTypingAt(document.activeElement)), (n, text) => input.drafted(n, text), (n, text) => input.replied(n, text));

  // ---- the pointer ----
  const size = () => game.project.stage;
  function spot(e: MouseEvent): Spot { const page = { x: e.clientX, y: e.clientY }; return { page, on: fromMiddle(page, canvas.getBoundingClientRect(), size()) }; }
  const touch = (what: Touch["what"], e: MouseEvent & { pointerId?: number; pointerType?: string }): void => {
    const at = spot(e);
    input.touch({ what, id: e.pointerId ?? 0, type: e.pointerType ?? "mouse", button: e.button, at, overBox: what === "up" && overBox(at.page) });
  };
  function hearPointer(): void {
    canvas.addEventListener("mousedown", (e) => {
      if (e.button === 1 && showing.may.moveEye) e.preventDefault(); // the browser would scroll by itself
      // the other buttons of the mouse in the game. Not by pointerdown: that is not said again while one button is held
      if (!showing.may.playPointer || (e.button !== 1 && e.button !== 2)) return;
      e.preventDefault();
      touch("click", e);
    });
    canvas.addEventListener("contextmenu", (e) => { if (showing.may.playPointer) e.preventDefault(); });
    canvas.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button > (showing.may.playPointer ? 0 : 1)) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      touch("down", e);
    });
    canvas.addEventListener("pointermove", (e) => touch("move", e));
    canvas.addEventListener("pointerup", (e) => touch("up", e));
    canvas.addEventListener("pointercancel", (e) => touch("cancel", e));
    canvas.addEventListener("pointerleave", (e) => touch("leave", e));
  }

  // ---- the keys ----
  function hearKeys(): void {
    window.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || away() || isTyping(e)) return;
      const key = keyName(e);
      if (!key) return;
      if (key === "space" && e.target instanceof HTMLButtonElement) return; // a focused button is pressed with the space bar
      if (scrolls(e)) e.preventDefault();
      input.keyDown(key);
    }, { capture: true, signal });
    window.addEventListener("keyup", (e: KeyboardEvent) => { const key = keyName(e); if (key) input.keyUp(key); }, { capture: true, signal });
    window.addEventListener("blur", () => input.releaseKeys(), { signal });
    // after a click the space bar belongs to the game again
    document.addEventListener("click", (e) => { if (e.detail > 0 && e.target instanceof Element) (e.target.closest("button") as HTMLButtonElement | null)?.blur(); }, { signal });
    for (const b of buttons) {
      const key = b.dataset.key!, up = (): void => { b.classList.remove("down"); input.keyUp(key); };
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add("down"); input.keyDown(key); });
      b.addEventListener("pointerup", up);
      b.addEventListener("pointercancel", up);
      b.addEventListener("contextmenu", (e) => e.preventDefault());
    }
  }
  let pads = "";
  function tellPads(): void {
    const p: PadState = readPads(), said = JSON.stringify([[...p.held], p.sticks]);
    if (said === pads) return;
    pads = said;
    input.pads(p);
  }

  /** How the micro:bit was, one after the other, since the game heard of it: it can be shorter than a frame. */
  let board: Microbit | null = null, boards: (Microbit | null)[] = [];
  function tellBoard(): void {
    if (away()) { boards = boards.slice(-1); return; }
    for (const b of boards) if (!same(b, board)) input.microbit(board = b);
    boards = [];
  }

  function frame(): void {
    if (signal?.aborted) return;
    requestAnimationFrame(frame);
    if (!away()) tellPads();
    tellBoard();
    box.show(field, canvas.clientWidth / size().width);
    const it = heard < orders ? { ...round, told: false } : round; // it is about to say it anew
    round = { told: false, ran: false, rows: [] };
    after?.(it);
  }
  const parts = (): Parts => ({
    sprites: game.project.sprites.map((s) => ({ id: s.id, name: nameOf(s), kind: s.kind, costumeIds: s.costumeIds, soundIds: s.soundIds })),
    variables: [...game.variables.values()],
    messages: game.project.messages,
    costumes: game.project.costumes.map(({ id, name }) => ({ id, name })),
    sounds: game.project.sounds.map(({ id, name }) => ({ id, name, plays: !!game.sounds.get(id) })),
  });
  let room = "";
  function show(to: Showing): void {
    const said = JSON.stringify(to);
    if (said === shown) return;
    shown = said; showing = to;
    order.show(to);
  }
  return {
    order, input, now, show,
    microbit(b) { if (document.hidden) boards = []; boards.push(b); }, // nobody draws then, and nobody takes them away
    use(next) {
      game = next; field = null;
      held.clear();
      const { sprites, messagesShown, framesPerSecond, beatsPerMinute, stage } = game.project;
      order.use({ sprites, instances: game.project.instances, messagesShown, framesPerSecond, beatsPerMinute, stage }, parts(), game.pictures, game.masks);
      came = orders;
      if (!shown) show(PLAYED);
      game.pictures = new Map(); // they are over there now
      Object.assign(now, { running: false, clones: 0, cloneCounts: new Map(), tops: new Set(), own: null, carried: null, eye: STILL, where: null });
    },
    start() {
      hearPointer(); hearKeys();
      const seen = (): void => { const hidden = document.visibilityState === "hidden"; if (hidden) input.releaseKeys(); input.rest(hidden); };
      document.addEventListener("visibilitychange", seen, { signal });
      seen();
      requestAnimationFrame(frame);
    },
    tellParts() { order.parts(parts()); },
    report: (block) => new Promise((done) => { asked.set(++questions, done); input.report(questions, block); }),
    painted: (id) => new Promise((done) => { looking.set(++questions, done); input.painted(questions, id); }),
    resize() {
      const { width, height } = size();
      document.documentElement.style.setProperty("--ratio", String(width / height)); // the page makes room for it by this
      const w = canvas.clientWidth, dpr = Math.min(3, devicePixelRatio || 1);
      if (!w || room === `${w} ${dpr}`) return;
      room = `${w} ${dpr}`;
      input.room(w, dpr);
    },
    at(client, screen) {
      const p = fromMiddle(client, canvas.getBoundingClientRect(), size()), { width, height } = size();
      return Math.abs(p.x) <= width / 2 && Math.abs(p.y) <= height / 2 ? fromScreen(screen ? STILL : now.eye, p) : null;
    },
    onPage: (p) => onPage(now.eye, p, canvas.getBoundingClientRect(), size()),
    unit: (screen) => (canvas.clientWidth / size().width) * (screen ? 1 : now.eye.zoom / 100),
  };
}
