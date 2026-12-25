import type { RotationStyle } from "./geometry.ts";
export declare const FORMAT = "lilinas-adventure-project";
/** Format version, separate from the app version. A file with a newer major is refused. */
export declare const FORMAT_VERSION = "1.0.0";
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
    /** data:image/png;base64,... */
    png: string;
    /** Which way the drawing looks. */
    faces: "left" | "right";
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
    /** Percent; at 100 one costume pixel is 6 stage units. */
    size: number;
    visible: boolean;
    scripts: BlocksState;
}
export interface Variable {
    id: string;
    name: string;
    value: number | string | boolean;
    shown: boolean;
}
export interface Project {
    format: typeof FORMAT;
    formatVersion: string;
    costumes: Costume[];
    sprites: SpriteState[];
    variables: Variable[];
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
