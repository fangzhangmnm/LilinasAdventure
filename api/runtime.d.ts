import type { CostumeMask } from "./geometry.ts";
import { type Project, type Sound } from "./project.ts";
import { type Editing, type Stage, type StageHooks } from "./stage.ts";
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
    after?: (frame: {
        ran: boolean;
        stepped: boolean;
        drawn: boolean;
    }) => void;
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
export declare const loadSound: (s: Sound) => Promise<AudioBuffer | null>;
/** Throws when a picture cannot be read. */
export declare function load(project: Project): Promise<Game>;
/** It goes into a text. */
export declare const isTyping: (e: Event) => boolean;
export declare function createRuntime(canvas: HTMLCanvasElement, { buttons, away, after, slow, readouts, editing }?: RuntimeHooks): Runtime;
