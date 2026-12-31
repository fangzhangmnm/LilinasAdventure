import * as Blockly from "blockly/core";
import { type Value } from "./values.ts";
/** After each frame, and when something on one of them has changed. */
export declare function paintScopes(ws: Blockly.WorkspaceSvg): void;
/** The game begins: they draw from the left. It was stopped: what they have stands still, to be looked at. */
export declare function playScopes(ws: Blockly.WorkspaceSvg, on: boolean): void;
/** The sockets of those that draw on, which are to be read after every frame of the game. */
export declare const scopeReads: (ws: Blockly.WorkspaceSvg) => [block: string, input: string][];
/** Frames of the game went by. `who`: whose values they are; those of another one are not drawn on with them. `rows`: for each frame what was in the sockets `of`, in that order; null: nothing. */
export declare function feedScopes(ws: Blockly.WorkspaceSvg, who: string, rate: number, of: readonly (readonly [block: string, input: string])[], rows: readonly (readonly (Value | null)[])[]): void;
/** Once per workspace. */
export declare function setUpScopes(host: HTMLElement, ws: Blockly.WorkspaceSvg): void;
export declare function registerScopeBlocks(): void;
