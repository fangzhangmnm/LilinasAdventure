import * as Blockly from "blockly/core";
import { type Value } from "./values.ts";
/** After each frame, and when something on one of them has changed. */
export declare function paintScopes(ws: Blockly.WorkspaceSvg): void;
/** The game begins: they draw from the left. It was stopped: what they have stands still, to be looked at. */
export declare function playScopes(ws: Blockly.WorkspaceSvg, on: boolean): void;
/** One frame of the game went by. `who`: whose values they are; those of another one are not drawn on with them. `read`: what is in a socket right now; null: nothing. */
export declare function feedScopes(ws: Blockly.WorkspaceSvg, who: object, rate: number, read: (block: string, input: string) => Value | null): void;
/** Once per workspace. */
export declare function setUpScopes(host: HTMLElement, ws: Blockly.WorkspaceSvg): void;
export declare function registerScopeBlocks(): void;
