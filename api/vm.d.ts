import { type Bounds, type CostumeMask, type Point, type Pose } from "./geometry.ts";
import type { BlockState, Project, SpriteState, Variable } from "./project.ts";
export declare const MIN_SIZE = 5;
export declare const MAX_SIZE = 1000;
export type Value = number | string | boolean;
/** Fixed words in menus. Everything else in a menu is an id. */
export declare const MENU: {
    readonly edge: "_edge_";
    readonly mouse: "_mouse_";
    readonly random: "_random_";
    readonly any: "any";
    readonly self: "_self_";
    readonly none: "_none_";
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
    /** The sprite it is, or was cloned from. */
    id: string;
    clone: boolean;
    /** Values of the variables that belong to this sprite alone. */
    own: Map<string, Value>;
    costumeIds: string[];
    costumeId: string;
    visible: boolean;
    bubble: string | null;
}
export declare class Vm {
    /** Sprites and their clones, bottom layer first. */
    readonly sprites: VmSprite[];
    /** `value` here is for shared variables; a sprite's own ones are in its `own`. */
    readonly variables: Map<string, Variable>;
    framesPerSecond: number;
    readonly camera: Point;
    /** Where the pointer is on the stage, whatever the camera looks at. */
    readonly mouse: {
        x: number;
        y: number;
        down: boolean;
    };
    private follow;
    private readonly tapped;
    private clicked;
    private readonly programs;
    private readonly held;
    private threads;
    private readonly masks;
    private readonly random;
    constructor(p: Pick<Project, "sprites" | "variables" | "framesPerSecond" | "camera">, masks: ReadonlyMap<string, CostumeMask>, random?: () => number);
    setScripts(spriteId: string, blocks: BlockState[]): void;
    addSprite(s: SpriteState): void;
    removeSprite(id: string): void;
    setVariable(v: Variable): void;
    /** For saving: poses and values as they are now. */
    state(): {
        camera: Point;
        variables: Variable[];
    };
    /** What a readout shows: a sprite's own variable is read from the sprite itself, not from its clones. */
    valueOf(v: Variable): Value;
    /** The sprite itself, never a clone. */
    sprite(id: string): VmSprite;
    private original;
    mask(s: VmSprite): CostumeMask;
    boundsOf(s: VmSprite): Bounds;
    /** Topmost visible sprite with an opaque pixel here. Later sprites are drawn on top. */
    spriteAt(x: number, y: number): VmSprite | null;
    /** Not a place (1 / 0 and the like): stay. */
    place(s: Point, x: number, y: number): void;
    /** The pointer in the world. */
    get pointer(): Point;
    private face;
    get running(): boolean;
    runningTops(spriteId: string): Set<string>;
    greenFlag(): void;
    /** Everything stops, clones go, the camera stays where it is. */
    stopAll(): void;
    keyDown(key: string): void;
    keyUp(key: string): void;
    releaseKeys(): void;
    mouseDown(): void;
    mouseUp(): void;
    clickSprite(s: VmSprite): void;
    /** A copy with its own pose and values, one layer below. Its scripts begin in this same frame. */
    private clone;
    private remove;
    /** Tapping a stack in the editor: start it, or stop it if it is running. */
    toggleStack(spriteId: string, topId: string): void;
    /** Tapping a block in the palette: run that one block. */
    runLoose(spriteId: string, block: BlockState): void;
    /** What a reporter block says right now. */
    report(spriteId: string, block: BlockState): Value;
    private fireKey;
    private startHats;
    private start;
    /** One frame. Returns whether any script ran; a short one starts and ends within a single tick. */
    tick(): boolean;
    private stack;
    /** The blocks inside a C-shaped block, looked up fresh every time round. */
    private inside;
    private pause;
    private statement;
    private read;
    private write;
    private varId;
    private resize;
    private target;
    private bounce;
    private input;
    private value;
    private touching;
}
export {};
