import * as Blockly from "blockly/core";
import { type BlockState } from "./project.ts";
/** Filled in by the app. */
export declare const births: {
    /** The variables that can be given to a new one of whom the menu says, in order. */
    of: (_target: string) => {
        id: string;
        name: string;
    }[];
    nameOf: (_variable: string) => string | undefined;
};
/** After blocks or variables came, went or changed. */
export declare function syncSpawns(ws: Blockly.Workspace): void;
/** Someone else is about to be picked in the menu: blocks in sockets that one does not have are put down next to it. */
export declare function changeTarget(b: Blockly.Block | null, to: string, change: () => void): void;
/** Blocks about to be put on a workspace. Each says which sockets it has something in, for Blockly refuses one that is not there; empty ones come by themselves. */
export declare function readySpawns<B extends BlockState>(blocks: B[]): B[];
export declare function registerSpawnBlocks(): void;
