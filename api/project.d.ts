import { type Camera, type CollisionShape, type RotationStyle, type Size } from "./geometry.ts";
import { type Holds } from "./holds.ts";
import { type Param } from "./procedures.ts";
import { type PictureValue, type Value } from "./values.ts";
export declare const FORMAT = "lilinas-adventure-project";
/** Format version, separate from the app version. A file with a newer major is refused. */
export declare const FORMAT_VERSION = "1.103.0";
/** All read the same WHO socket and can be swapped without losing the target. */
export declare const ACTOR_READS: readonly ["actor_x", "actor_y", "actor_direction", "actor_size", "actor_costumenumber", "actor_costumename"];
/** The names of the inputs of a case are these and its id. */
export declare const IF_ITEM = "control_ifitem", IF_POSITION = "control_ifposition", IF_KEY = "control_ifkey", IF_ROLE = "control_ifrole";
export declare const IF_TOUCH = "control_iftouch";
export declare const BINDINGS: readonly ["control_iftouch", "control_ifitem", "control_ifposition", "control_ifkey", "control_ifrole"];
export declare const bindingKind: (type: string) => "number" | "actor" | "value";
export declare const isBinding: (type: string) => boolean;
export declare const IF = "control_if", SWITCH = "control_switch", CASE = "CASE_", CASE_DO = "DO_", ELSE = "ELSE";
export interface Branches {
    cases?: string[];
    default?: true;
}
export declare const isBranching: (type: string) => boolean;
/** What is always there in one of them, besides the cases. */
export declare const headOf: (type: string) => readonly string[];
/** One block as Blockly serializes it. */
export interface BlockState {
    type: string;
    id?: string;
    x?: number;
    y?: number;
    fields?: Record<string, unknown>;
    inputs?: Record<string, {
        block?: BlockState;
        shadow?: BlockState;
    }>;
    next?: {
        block?: BlockState;
        shadow?: BlockState;
    };
    [k: string]: unknown;
}
/** Blocks with a letter that counts from FROM to TO in what is in EACH. True: added up, false: multiplied. */
export declare const SUMS: Readonly<Record<string, boolean>>;
export declare const LETTERED: readonly string[];
export declare const hasLetter: (type: string) => boolean;
export declare const INDEX_BLOCK = "op_index";
/** Works out BODY with values put in for the names in it; its lines "x = …" have an input and a field each, called these and the id of the line. */
export declare const SUBS = "op_subs", WHERE = "WHERE_", WHERE_NAME = "NAME_";
/** Of each of these there are two that do the same: one of the basic language, and one of the sciences, which has extraState { science: true }: both-blocks.ts. By type, and where a menu says what it is by that as well. */
export declare const OF_BOTH: ReadonlySet<string>;
export declare const isOfBoth: (type: string, fn: unknown) => boolean;
export declare const linesOf: (b: BlockState) => readonly string[];
/** Numbers in places, each place an input: `elementName` of where it is. */
export declare const TABLE = "op_table";
/** What is in the places nothing was put into. */
export declare const FILL = "FILL";
export declare const MOST_AXES = 8, MOST_PLACES: number;
export declare const placesOfShape: (shape: readonly number[]) => number;
export declare const isShape: (shape: unknown) => shape is number[];
export declare const elementName: (at: readonly number[]) => string;
export declare const shapeOfTable: (b: BlockState) => readonly number[];
/** The other way round; null: that is not the name of a place in there. */
export declare function placeNamed(name: string, shape: readonly number[]): number[] | null;
/** The first axis counts most. */
export declare const inOrder: (a: readonly number[], b: readonly number[]) => number;
/** Every place there is, the last axis fastest. For small ones: it is a list of all of them. */
export declare const placesIn: (shape: readonly number[]) => number[][];
/** Tables that are worked out: one value everywhere, one for each index, one drawn for each place. Each axis has an id. */
export declare const FILLED = "op_filled", TABULATE = "op_tabulate", RANDOM_TABLE = "op_randomtable", RESHAPE = "op_reshape", SIZE = "SIZE_", AXIS_NAME = "NAME_";
export declare const hasSizes: (type: string) => boolean;
/** The loop that goes through a list. What the one it is at is called is in its field INDEX, like the letter of a sum, and its id where that of a sum is. */
export declare const FOREACH = "control_foreach";
/** The loop that goes through numbers. Its axes have an id each, like those of a table, and what is said of an axis is in sockets of these names and the id. */
export declare const FOR = "control_for", BREAK = "control_break", FROM = "FROM_", TO = "TO_", STRIDE = "STEP_";
export declare const axesOf: (b: BlockState) => readonly string[];
/** One place of a table, by what its indices are worked out to be. */
/** A row of numbers, each worked out of the one before it. Two axes: what stands for that one, and the number of the one it is at. */
export declare const SEQUENCE = "op_sequence";
/** One line cast like RAYCAST, and one of the things it gives, for where a value is asked for: a condition, a sum. And the menus that say which one, on the distances and on this. */
export declare const RAY = "sensing_ray", READ = "READ", MET = "MET";
/** A function of a matrix as a whole, by its name in SciPy. */
export declare const MATRIX_FN = "op_matrixfn", MATRIX_FN_NAMES: readonly string[];
/** Menus on a block that say which of several things it is about. By field; the first is what one from the palette has, and what is meant where the file says nothing. What is as usual unless somebody says otherwise is no menu but a keyword: keywords.ts. */
export declare const HABITS: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
export declare const habitOf: (type: string, field: string, fields: Readonly<Record<string, unknown>> | undefined) => string;
export declare const AT = "op_at", WITH = "op_with", INDEX_AT = "I";
export declare const takesIndices: (type: string) => boolean;
export declare const indicesOf: (b: BlockState) => number;
/** Something in it is worked out again and again, for a letter that counts. */
export declare const goesThrough: (type: string) => boolean;
/** Which letter: the id shared by a sum and the pieces taken from it. */
export declare const indexOf: (b: BlockState) => string | undefined;
/** The number of one that has no name. */
export declare const numberOf: (b: BlockState) => number | undefined;
export declare const numbersIn: (blocks: BlockState[]) => Set<number>;
export interface BlocksState {
    languageVersion: number;
    blocks: BlockState[];
}
/** The pictures that a work can have in it. */
export declare const IMAGE_TYPES: readonly ["image/png", "image/jpeg", "image/webp"];
export interface Costume {
    id: string;
    name: string;
    /** data:image/png;base64,... or another of IMAGE_TYPES; or an SVG as it is written, from <svg to </svg> (svg.ts says which are taken). Drawn looking right. */
    image: string;
    /** Pixel art: drawn large, each pixel is a square with sharp edges. Otherwise it is smooth. */
    pixelated: boolean;
    /** Stage units covered by one pixel of the picture at size 100. */
    unitsPerPixel: number;
    /** What can be touched, pressed and dragged: convex polygons in pixels of the picture, from its top left, y down. None: the opaque pixels are. */
    shapes: CollisionShape[];
}
export interface Sound {
    id: string;
    name: string;
    /** data:audio/...;base64,... An audio file exactly as it was brought in. */
    data: string;
    /** What sound_playloop plays over and over. It begins at the beginning of the file, and from `to` it goes back to `from`. None: all of it, from its end back to its beginning. */
    loop?: LoopRegion;
}
/** In seconds of the sound at its own speed, 0 <= from < to. */
export interface LoopRegion {
    from: number;
    to: number;
}
/** A scene has sprites in it; the app is around everything. Both are sprites themselves, without a picture of their own. */
export type SpriteKind = "sprite" | "scene" | "app";
export type Anchor = "scene" | "screen";
export interface SpriteState {
    id: string;
    name: string;
    kind: SpriteKind;
    /** The scene a sprite is in. A scene and the app are in nothing: null. */
    parentId: string | null;
    /** It takes part, as long as what it is in does. Kept until someone changes it, like a variable. */
    onStage: boolean;
    /** Of a scene, and only there: how it is seen. */
    camera?: Camera;
    /** Of a scene, and only there: #rrggbb, for whoever makes the project. Scenes saved before there were any have none. */
    colour?: string;
    /** This sprite's own costumes, in the order "next costume" walks through. */
    costumeIds: string[];
    costumeId: string;
    /** This sprite's own sounds; every sound belongs to one sprite. */
    soundIds: string[];
    /** 0 to 100, for the sounds it plays. */
    volume: number;
    x: number;
    y: number;
    /** Degrees, 90 = right, 0 = up, -90 = left. */
    direction: number;
    rotationStyle: RotationStyle;
    /** What its place is a place in: its scene, or the screen, from the middle of it, whatever the camera looks at. Of a sprite, and only written for "screen". */
    goesWith?: Anchor;
    /** Percent of the size the costume gives itself. */
    size: number;
    visible: boolean;
    scripts: BlocksState;
}
/** The app is called the same in every project, whatever a file has for it. */
export declare const nameOf: (s: SpriteState) => string;
/** Sprites from back to front, then the scenes, then the app: whoever is in front has the first turn, so a scene starts before those in it. */
export declare function addInOrder<S extends {
    kind: SpriteKind;
}>(list: S[], s: S): void;
/** These change places among themselves, into the order given; everybody else stays where they are. */
export declare function reorder<S extends {
    id: string;
}>(list: S[], order: readonly string[]): void;
export interface Variable {
    /** If set, the saved value is this initial value. Runtime writes change only value. */
    initial?: Value;
    id: string;
    name: string;
    value: Value;
    shown: boolean;
    /** The one sprite it belongs to (each clone then has a value of its own), or null: shared by every sprite. */
    spriteId: string | null;
    /** A constant: a number that belongs to one kind of sprite. It is the same for the sprite and all its clones, whoever makes the project changes it on its board,
        and scripts only read it. It has no readout (shown is false). */
    constant?: true;
    /** What it was said to hold (holds.ts). Not there: anything. Something else can be in it all the same, and is not changed. Not on a constant, which is always a number. */
    holds?: Holds;
}
/** Something one script can broadcast and others can start on. Names are unique, whatever the case. */
export interface Message {
    id: string;
    name: string;
    params?: Param[];
}
/** A read-only local under a message hat. Every receiving thread owns its own bindings. */
export declare const messageLocal: (param: string) => string;
export declare const SENDS: string[];
/** A name for some of the collision shapes, given by whoever makes the project. It is about collisions and nothing else; no name means anything to the app. */
export interface CollisionCategory {
    id: string;
    name: string;
}
export declare const firstCategories: () => CollisionCategory[];
/** In a block that asks about a category: whichever. */
export declare const ANY_CATEGORY = "any";
export declare const firstMessages: () => Message[];
export declare const sameName: (a: string, b: string) => boolean;
export type FramesPerSecond = 30 | 60;
/** A placed actor shares scripts, declarations and assets with id. born is a session label only. */
export type Instance = Pick<SpriteState, "id" | "onStage" | "x" | "y" | "direction" | "rotationStyle" | "size" | "visible" | "costumeId" | "volume" | "goesWith"> & {
    actor: string;
    parentId: string;
    own: Record<string, Value>;
    born?: number;
};
export interface Project {
    instances?: Instance[];
    format: typeof FORMAT;
    formatVersion: string;
    /** How often scripts take a turn. Speeds are written per frame, so this belongs to the project. */
    framesPerSecond: FramesPerSecond;
    /** Until the director says otherwise. 20 to 500. */
    beatsPerMinute: number;
    /** How much of the world the player sees, in units; whole numbers. Always written. A file without it is from when every stage was 480 x 360, and is that. */
    stage: Size;
    costumes: Costume[];
    sounds: Sound[];
    sprites: SpriteState[];
    variables: Variable[];
    messages: Message[];
    /** Messages that were sent have readouts on the stage. */
    messagesShown: boolean;
    /** At least one. Every shape is in one of them. */
    collisionCategories: CollisionCategory[];
}
/** What a menu says when there is nothing to choose. */
export declare const NOTHING = "-";
export declare const isLoop: (type: string) => boolean;
export declare const PACE = "PACE", PACES: readonly ["frame", "beat", "frames", "beats", "none"], NO_PACE = "none", EVERY = "EVERY";
/** Whether it says how many. */
export declare const counted: (pace: unknown) => boolean;
/** Only what the director says of it counts: there is one tempo, for all. */
export declare const DIRECTORS = "control_settempo";
/** The blocks that bring someone on stage or take them off, and what stands in their menu besides an id. */
export declare const STAGING: Readonly<Record<string, readonly string[]>>;
/** Each on-stage hat declares its own arguments. Only the label can change on rename. */
export declare const ON_STAGE = "event_onstage", BIRTH_NAME = "BIRTH_";
export declare const birthIds: (b: BlockState) => readonly string[];
export declare const birthParams: (blocks: readonly BlockState[]) => {
    id: string;
    name: string;
}[];
export declare const isSpawn: (type: string) => boolean;
export declare const GIVE = "GIVE_";
/** What stands in such a socket to be typed into. Nothing typed gives 0. */
export declare const BIRTH_VALUE = "la_birthvalue";
/** The arguments with a supplied value, by id. */
export declare const givenBy: (b: BlockState) => string[];
/** The board that some of a sprite's own variables are kept on, and what is written on it. */
export declare const BOARD = "data_board";
/** The same for its constants. And the block that names one of these: another than NAME_BLOCK, so that it does not fit where something is changed. */
export declare const CONSTANT_BOARD = "data_constantboard";
export declare const CONSTANT_BLOCK = "data_constant";
/** The same for the shared variables that these scripts import. They are named by a NAME_BLOCK. */
export declare const IMPORT_BOARD = "data_importboard";
export declare const isBoard: (type: string) => boolean;
/** An oscilloscope: the screen is in scope-blocks.ts. What its menus have in them; the first is what a new one says. */
export declare const SCOPE = "signal_scope";
export declare const SCOPE_MENUS: {
    readonly VIEW: readonly ["time", "steps", "xy", "spectrum", "plot"];
    readonly RANGE: readonly ["auto", "fixed"];
    readonly TRIGGER: readonly ["none", "rise", "fall"];
    readonly READ: readonly ["now", "min", "max", "mean", "span", "hz"];
};
/** `plot`: what its buttons know it by. `number`: the animal it has, as a sum without a name. The one in the palette has neither. */
export interface ScopeShape {
    plot?: string;
    number?: number;
    width?: number;
    height?: number;
    advanced?: true;
}
/** The variables or constants on a board, by id, in order. */
export declare const cellsOf: (b: BlockState) => string[];
/** The shared variables that these scripts import, by id. Read off what was declared, not off what is used. */
export declare const importsOf: (blocks: BlockState[]) => Set<string>;
/** The variable or constant that a block names. */
export declare const variableOf: (b: BlockState) => string | undefined;
/** The blocks that do something to a variable which a block in this input names, and the block that names one. */
export declare const CELL = "CELL";
export declare const NAME_BLOCK = "data_get";
export declare const isCellBlock: (type: string) => boolean;
/** They change the list that is in a variable. */
export declare const changesList: (type: string) => boolean;
export declare const takesCell: (type: string) => boolean;
/** The app is in no scene. It has no place, no looks, no camera and no clones, and this is about one of these. Its palette goes without such blocks, and they do nothing in its scripts. */
export declare const needsScene: (type: string) => boolean;
export declare class ProjectError extends Error {
}
export declare function walkBlocks(blocks: BlockState[]): Generator<BlockState>;
/** Read a project strictly: anything this version cannot read is an error with a reason, nothing is patched up. */
/** `knownBlocks`: the types a script may have in it; null: they are not looked up. */
export declare function parseProject(text: string, knownBlocks: ReadonlySet<string> | null): Project;
/** Written by a newer minor version: readable, but parts this version does not know are not kept when saving. */
export declare function isNewerMinor(formatVersion: string): boolean;
/** `imageOf`: how a picture is written that did not come from a file. It takes a page (pictures.ts). */
export declare function writeProject(p: Project, imageOf?: (p: PictureValue) => string): string;
