import { type Bounds, type CostumeMask, type Pose } from "./geometry.ts";
import type { BlockState, SpriteState, Variable } from "./project.ts";
export declare const TICKS_PER_SECOND = 30;
export declare const MIN_SIZE = 5;
export declare const MAX_SIZE = 1000;
export type Value = number | string | boolean;
/** Fixed words in menus. Everything else in a menu is an id. */
export declare const MENU: {
    readonly edge: "_edge_";
    readonly mouse: "_mouse_";
    readonly random: "_random_";
    readonly any: "any";
};
interface Node {
    type: string;
    fields: Record<string, unknown>;
    inputs: Record<string, string>;
    next: string | null;
}
export interface Program {
    nodes: Map<string, Node>;
    tops: string[];
}
/** Blockly's nested tree -> a map by block id. A real block in a socket hides the shadow behind it. */
export declare function flatten(blocks: BlockState[]): Program;
export declare function toNumber(v: Value): number;
export declare function toBool(v: Value): boolean;
/** For bubbles and variable readouts: long fractions are cut for display only. */
export declare function show(v: Value): string;
export interface VmSprite extends Pose {
    id: string;
    costumeIds: string[];
    costumeId: string;
    visible: boolean;
    bubble: string | null;
}
export declare class Vm {
    readonly sprites: VmSprite[];
    readonly variables: Map<string, Variable>;
    readonly mouse: {
        x: number;
        y: number;
        down: boolean;
    };
    private readonly programs;
    private readonly held;
    private threads;
    private readonly masks;
    private readonly random;
    constructor(sprites: SpriteState[], variables: Variable[], masks: ReadonlyMap<string, CostumeMask>, random?: () => number);
    setScripts(spriteId: string, blocks: BlockState[]): void;
    sprite(id: string): VmSprite;
    mask(s: VmSprite): CostumeMask;
    boundsOf(s: VmSprite): Bounds;
    /** Topmost visible sprite with an opaque pixel here. Later sprites are drawn on top. */
    spriteAt(x: number, y: number): VmSprite | null;
    /** Not a place (0 / 0 and the like): stay. */
    place(s: VmSprite, x: number, y: number): void;
    private face;
    get running(): boolean;
    runningTops(spriteId: string): Set<string>;
    greenFlag(): void;
    stopAll(): void;
    keyDown(key: string): void;
    keyUp(key: string): void;
    releaseKeys(): void;
    clickSprite(id: string): void;
    /** Tapping a stack in the editor: start it, or stop it if it is running. */
    toggleStack(spriteId: string, topId: string): void;
    /** Tapping a block in the palette: run that one block. */
    runLoose(spriteId: string, block: BlockState): void;
    /** What a reporter block says right now. */
    report(spriteId: string, block: BlockState): Value;
    private fireKey;
    private startHats;
    private start;
    /** One thirtieth of a second. Returns whether any script ran; a short one starts and ends within a single tick. */
    tick(): boolean;
    private stack;
    /** The blocks inside a C-shaped block, looked up fresh every time round. */
    private inside;
    private pause;
    private statement;
    private varId;
    private resize;
    private target;
    private bounce;
    private input;
    private value;
    private touching;
}
export {};
