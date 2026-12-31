import * as Blockly from "blockly/core";
import type { Read, Showing } from "./game-talk.ts";
/** Those of pyplot in their order, as pens on the paper of the screen (#fffefa): the light ones darker, and the green towards blue and the red darker, so that whoever does not see all colours tells them apart as well. Checked with the six checks of dataviz. */
export declare const COLOURS: Readonly<Record<string, string>>;
/** Somebody small runs in front of each line, in its colour. It opens its mouth on the way up, is startled on the way down, and sleeps while the picture is held.
 *  `climb`: how far up it just went, in units of the workspace; null: it is asleep. */
export declare function runner(x: number, y: number, colour: string, climb: number | null, size?: number): string;
/** What app.ts does. */
export declare const scopes: {
    /** One of the two buttons of this scope, for whoever is looked at. */
    press: (_plot: string, _what: "step" | "clear") => void;
};
/** After each frame, and when something on one of them has changed. */
export declare function paintScopes(ws: Blockly.WorkspaceSvg): void;
/** The game begins: they draw from the left. It was stopped: what they have stands still, to be looked at. What was drawn by hand does so without being held, unless it was that of a `clone`, which is gone now. */
export declare function playScopes(ws: Blockly.WorkspaceSvg, on: boolean, clone?: boolean): void;
/** Of those that draw on: the sockets that are to be read after every frame of the game, unless that is done by hand, and what was drawn by hand on each of them. */
export declare function scopeReads(ws: Blockly.WorkspaceSvg): Omit<Showing["reads"], "list">;
/** Frames of the game went by. `who`: whose values they are; those of another one are not drawn on with them. `rows`: for each frame what was in the sockets `of`, in that order; null: nothing. */
export declare function feedScopes(ws: Blockly.WorkspaceSvg, who: string, rate: number, of: Showing["reads"]["of"], rows: readonly Read[]): void;
/** Once per workspace. */
export declare function setUpScopes(host: HTMLElement, ws: Blockly.WorkspaceSvg): void;
export declare function registerScopeBlocks(): void;
