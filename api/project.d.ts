import type { Point, RotationStyle } from "./geometry.ts";
export declare const FORMAT = "lilinas-adventure-project";
/** Format version, separate from the app version. A file with a newer major is refused. */
export declare const FORMAT_VERSION = "1.2.0";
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
export interface BlocksState {
    languageVersion: number;
    blocks: BlockState[];
}
export interface Costume {
    id: string;
    name: string;
    /** data:image/png;base64,... Drawn looking right. */
    png: string;
    /** Stage units covered by one pixel of the picture at size 100. */
    unitsPerPixel: number;
}
export interface SpriteState {
    id: string;
    name: string;
    /** This sprite's own costumes, in the order "next costume" walks through. */
    costumeIds: string[];
    costumeId: string;
    x: number;
    y: number;
    /** Degrees, 90 = right, 0 = up, -90 = left. */
    direction: number;
    rotationStyle: RotationStyle;
    /** Percent of the size the costume gives itself. */
    size: number;
    visible: boolean;
    scripts: BlocksState;
}
export interface Variable {
    id: string;
    name: string;
    value: number | string | boolean;
    shown: boolean;
    /** The one sprite it belongs to (each clone then has a value of its own), or null: shared by every sprite. */
    spriteId: string | null;
}
/** Something one script can broadcast and others can start on. Names are unique, whatever the case. */
export interface Message {
    id: string;
    name: string;
}
export declare const firstMessages: () => Message[];
export declare const sameName: (a: string, b: string) => boolean;
export type FramesPerSecond = 30 | 60;
export interface Project {
    format: typeof FORMAT;
    formatVersion: string;
    /** How often scripts take a turn. Speeds are written per frame, so this belongs to the project. */
    framesPerSecond: FramesPerSecond;
    /** The point of the world in the middle of the stage. */
    camera: Point;
    costumes: Costume[];
    sprites: SpriteState[];
    variables: Variable[];
    messages: Message[];
}
export declare class ProjectError extends Error {
}
export declare function walkBlocks(blocks: BlockState[]): Generator<BlockState>;
/** Read a project strictly: anything this version cannot read is an error with a reason, nothing is patched up. */
export declare function parseProject(text: string, knownBlocks: ReadonlySet<string>): Project;
/** Written by a newer minor version: readable, but parts this version does not know are not kept when saving. */
export declare function isNewerMinor(formatVersion: string): boolean;
/** JSON has no Infinity or NaN; blocks read the words "Infinity" and "NaN" exactly like the numbers, so those are written. */
export declare function writeProject(p: Project): string;
