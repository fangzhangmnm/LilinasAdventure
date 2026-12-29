import * as Blockly from "blockly/core";
import { type BlockState } from "./project.ts";
/** Every piece shows the letter of its block as it is now. */
export declare function nameIndices(ws: Blockly.Workspace): void;
/** A copy counts for itself: its sums, and its custom blocks, get ids of their own, and the pieces in it go with them. A board in it is empty.
    Every copy, to this sprite or another one, comes through here before it is put on a workspace. What is copied
    together goes in together: a call then belongs to the definition that was copied with it. */
export declare function freshCopy(states: BlockState[]): BlockState[];
export declare function registerSumBlocks(): void;
