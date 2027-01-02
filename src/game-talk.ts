// What the page and the game say to each other (calls.ts carries it). The game runs in a thread of its own (game-host.ts), so that neither waits for the
// other: what a page does with this is in runtime.ts. Only data goes over, and each side has its own copy.
// The project on the page is the one that is saved. Who is in it, what they are called and what their scripts are is decided there, and the game is told.
// Where they are and what is in the variables is decided by the game, and the page is told, after every frame that changed something.
// created 2026-12-30 by Claude Code
import type { AiAnswer, AiCall } from "./ai-talk.ts";
import type { Sheet } from "./canvas.ts";
import type { Diagnostic } from "./diagnostics.ts";
import type { Camera, CollisionShape, CostumeMask, Point, Pose, Size } from "./geometry.ts";
import type { Microbit } from "./microbit.ts";
import type { PadState } from "./pad.ts";
import type { PlotNews } from "./plot.ts";
import type { BlockState, FramesPerSecond, Project, SpriteState, Variable } from "./project.ts";
import { revived } from "./tensor/index.ts";
import { type PictureValue, type Value, eachIn, isPicture } from "./values.ts";
import type { Tone } from "./vm.ts";

/** Structured cloning drops tensor prototypes. Only frame variables and the inspected
    clone share a picture cache. Reports carry full pictures and scope readings omit pixels. */
export function received(v: Value, whole?: (picture: PictureValue) => PictureValue): Value {
  return eachIn(v, (item) => whole && isPicture(item) ? whole(item) : revived(item));
}

/** A place, on the page in CSS pixels, and on the stage from its middle, y up, past its edge as well. */
export interface Spot { page: Point; on: Point }
/** What a hand does on the stage. click: with one of the other buttons of the mouse, in the game. */
export interface Touch { what: "down" | "move" | "up" | "cancel" | "leave" | "click"; id: number; type: string; button: number; at: Spot; overBox: boolean }

/** Where something is typed that the player is asked, the question being that one: so wide and high, and put where it is on the stage by this matrix, as in CSS. All in units of the stage, from its top left corner, y down. */
export interface Field { n: number; w: number; h: number; matrix: readonly [number, number, number, number, number, number] }

/** Everything about the names and the lists. The whole of it goes over whenever something in it has changed. */
export interface Parts {
  sprites: Pick<SpriteState, "id" | "name" | "kind" | "costumeIds" | "soundIds">[];
  /** One that is new begins with the value it has here. The others keep theirs. */
  variables: Variable[];
  messages: Project["messages"];
  costumes: { id: string; name: string }[];
  /** `plays`: this device can. */
  sounds: { id: string; name: string; plays: boolean }[];
}
/** How the stage is looked at, and what is to be told about besides the poses and the values. */
export interface Showing {
  may: Readonly<Record<"playPointer" | "dragSprite" | "moveEye", boolean>>;
  /** The scene that is being put together; null: only what the player sees. */
  scene: string | null;
  /** The scene whose box is open: what is put on the stage while the game runs goes into it. */
  box: string;
  /** The colours of the collision categories, by id, while their shapes are shown. */
  shapes: Readonly<Record<string, string>> | null;
  readouts: Readonly<Record<"variables" | "messages", boolean>>;
  /** The sprite whose scripts are open, "" for nobody, and which of its clones is looked at: VmSprite.born; null: itself. */
  open: string;
  born: number | null;
  /** The sockets that are read after every frame of the game, the scopes whose rows are told (plot.ts), and a number that says which list this is: with another one all of them are told anew. */
  reads: { list: number; of: readonly (readonly [block: string, input: string])[]; plots: readonly string[] };
}

/** Stable instance and scene, including when a clone outlives the selection. */
export interface StageTarget { id: string; actor: string; scene: string }
/** What the game is to do, or has to know from now on. These are counted: see Inputs.turn. */
export interface Orders {
  /** Another project. The pictures and the masks are by costume. */
  use(project: Pick<Project, "instances" | "sprites" | "messagesShown" | "framesPerSecond" | "beatsPerMinute" | "stage">, parts: Parts, pictures: Map<string, ImageBitmap>, masks: Map<string, CostumeMask>): void;
  show(now: Showing): void;
  parts(now: Parts): void;
  settings(now: { framesPerSecond: FramesPerSecond; beatsPerMinute: number; stage: Size }): void;
  scripts(spriteId: string, blocks: BlockState[]): void;
  costume(id: string, picture: ImageBitmap, mask: CostumeMask): void;
  shapes(costumeId: string, shapes: readonly CollisionShape[]): void;
  instance(actor: string, state: import("./project.ts").Instance | null): void;
  addSprite(s: SpriteState): void;
  removeSprite(id: string): void;
  sort(ids: string[]): void;
  moveTo(id: string, scene: string): void;
  comeOn(id: string): void;
  goOff(id: string): void;
  place(id: string, x: number, y: number): void;
  wear(id: string, costume: string): void;
  /** What the open sprite has for it, or the clone of it that is looked at, if that is still there; of a shared one or a constant there is one for all. */
  setValue(variable: string, value: Value, born: number | null): void;
  /** A button of a scope, pressed by hand, for the open sprite or the clone that is looked at. */
  pressPlot(plot: string, what: "step" | "clear", born: number | null): void;
  greenFlag(scene: string | null): void;
  playInput(): void;
  stopAll(): void;
  toggleStack(spriteId: string, top: string): void;
  runLoose(spriteId: string, block: BlockState): void;
  /** Things that go wrong are said once. From here on they are said again. */
  forgetWrong(): void;
  frameCamera(scene: string, change: Partial<Camera>): void;
  find(who: StageTarget): void;
  centre(who: StageTarget): void;
  putBack(who: StageTarget, at: Point): void;
  zoom(by: 1 | -1): void;
}
/** What the game takes note of as it goes. */
export interface Inputs {
  /** First of all. `asks`: a frame that takes too long stops the time, and News.slow is said. */
  begin(canvas: Sheet, asks: boolean): void;
  /** The how-manieth order comes next. */
  turn(n: number): void;
  room(width: number, dpr: number): void;
  touch(t: Touch): void;
  keyDown(key: string): void;
  keyUp(key: string): void;
  releaseKeys(): void;
  /** What there is in that field so far, and what is handed over from it. */
  drafted(n: number, text: string): void;
  replied(n: number, text: string): void;
  pads(now: PadState): void;
  /** null: it is not there. The next project hears of it as well. */
  microbit(now: Microbit | null): void;
  /** That sound was played to its end. */
  ended(voice: number): void;
  /** What came of News.ask. */
  answered(n: number, answer: AiAnswer): void;
  /** Nobody sees the page: the game stands still. */
  rest(on: boolean): void;
  /** After News.slow. It is said again when a frame takes longer than this (ms). */
  goOn(patience?: number): void;
  /** What this reporter block says, in the open sprite or the clone that is looked at. */
  report(n: number, block: BlockState): void;
  /** The picture that sprite wears instead of a costume; of the open one, that of the clone that is looked at. */
  painted(n: number, spriteId: string): void;
  /** From the first frame in which something runs, or the green flag, there are pictures of these two sizes: one for each frame of the game, one 30 times a second for so long (ms). */
  film(size: Size, small: Size, long: number): void;
  /** That picture was taken: there can be more. */
  taken(): void;
  filmEnd(): void;
}

/** What scripts and hands change of a sprite. Never one of a clone. */
export type Now = Pick<SpriteState, "id" | "onStage" | "x" | "y" | "direction" | "rotationStyle" | "size" | "visible" | "costumeId" | "volume" | "goesWith" | "camera">;
/** How the game stands. */
export interface Standing {
  /** Scripts are running. */
  running: boolean;
  sprites: Now[];
  instances?: Project["instances"];
  /** A picture that was in here, or in `own`, the last time as well comes without its dots: they are the same. */
  variables: { id: string; value: Value; shown: boolean }[];
  messagesShown: boolean;
  clones: number;
  /** Live clones by original, across all scenes. */
  cloneCounts: ReadonlyMap<string, number>;
  /** The scripts of the open sprite that are running, by the block on top. */
  tops: ReadonlySet<string>;
  /** What the clone that is looked at has of its own, by variable; null: none is looked at, or it is gone. */
  own: ReadonlyMap<string, Value> | null;
  /** The one that is dragged on the stage, as it would stand in the scene to be seen like that. */
  carried: (Now & Pick<Pose, "tilt"> & { clone: boolean; persistent?: boolean }) | null;
  eye: Camera;
  /** Where the pointer is in the world. */
  where: Point | null;
}
/** Of one frame of the game: what became of the rows of the scopes in it, and then what was in each of the sockets at its end, in the order of Showing.reads. */
export interface Read { drawn: PlotNews[]; values: (Value | null)[] }
export interface Rows { list: number; rows: Read[] }

export interface News {
  /** All orders up to this one have been heard. What is said from here on knows of them. */
  heard(n: number): void;
  /** Something changed, or was read. `ran`: scripts did something in it. */
  frame(now: Standing, rows: Rows, ran: boolean): void;
  wrong(d: Diagnostic): void;
  reported(n: number, value: Value | null): void;
  /** Null: it wears a costume of its own. */
  painted(n: number, picture: PictureValue | null): void;
  play(voice: number, sound: string, tone: Tone, loop: boolean): void;
  tune(voice: number, tone: Tone): void;
  hush(voice: number): void;
  rumble(strength: number, seconds: number): void;
  /** What the micro:bit is told. */
  microbit(bytes: Uint8Array): void;
  /** A script wants this of a big model, and waits. */
  ask(n: number, call: AiCall): void;
  /** It does not wait for that any more. */
  unask(n: number): void;
  slow(ms: number, clones: number): void;
  /** Something is to be typed there; null: nothing is. Said whenever that is not as it was. */
  field(at: Field | null): void;
  picked(who: StageTarget, born: number | null): void;
  framed(scene: string, before: Partial<Camera>, after: Partial<Camera>): void;
  centred(who: StageTarget, before: Point, after: Point): void;
  moved(): void;
  boxed(id: string, at: Point, copy?: Point & {actor:string}): void;
  /** Of the film. The small one is RGBA. */
  picture(big: ImageBitmap, small: ArrayBuffer | null): void;
}
