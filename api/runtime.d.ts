import { type Port } from "./calls.ts";
import type { Diagnostic } from "./diagnostics.ts";
import { type Inputs, type News, type Orders, type Read, type Showing, type Standing } from "./game-talk.ts";
import type { AiAnswer, AiCall } from "./ai-talk.ts";
import { type CostumeMask, type Point } from "./geometry.ts";
import { type Microbit } from "./microbit.ts";
import { type BlockState, type Costume, type Project, type Sound, type Variable } from "./project.ts";
import { type PictureValue, type Value } from "./values.ts";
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
export declare const loadSound: (s: Sound) => Promise<AudioBuffer | null>;
/** Throws when a picture cannot be read. */
export declare function load(project: Project): Promise<Game>;
/** `picture`: the same as the image, for the thread. */
export declare function readCostume(c: Costume): Promise<{
    image: HTMLImageElement;
    mask: CostumeMask;
    picture: ImageBitmap;
}>;
/** It goes into a text. */
export declare const isTyping: (e: Event) => boolean;
export declare function createRuntime(canvas: HTMLCanvasElement, { signal, buttons, away, overBox, after, wrong, ask, microbit, ...hooks }?: RuntimeHooks, thread?: Port): Runtime;
