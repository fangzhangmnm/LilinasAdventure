import * as Blockly from "blockly/core";
import { type Param } from "./procedures.ts";
import { type BlockState } from "./project.ts";
/** Filled in by the app. */
export declare const births: {
    canDeclare: () => boolean;
    isSelf: (_target: string) => boolean;
    of: (_target: string) => {
        id: string;
        name: string;
    }[];
};
export declare function syncSpawns(ws: Blockly.Workspace): void;
/** Someone else is about to be picked in the menu: blocks in sockets that one does not have are put down next to it. */
export declare function changeTarget(b: Blockly.Block | null, to: string, change: () => void): void;
/** Blocks about to be put on a workspace. Each says which sockets it has something in, for Blockly refuses one that is not there; empty ones come by themselves. */
export declare function readySpawns<B extends BlockState>(blocks: B[]): B[];
/** The message owns the signature. A sender saves only the ids of occupied inputs for undo and paste. */
export declare const messageArgs: {
    of: (_id: string) => readonly Param[];
    edit: (_id: string) => void;
};
export declare function registerSpawnBlocks(): void;
