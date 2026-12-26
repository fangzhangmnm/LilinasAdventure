import * as Blockly from "blockly/core";
import { type BlockState } from "./project.ts";
/** Every piece shows the letter of its block as it is now. */
export declare function nameIndices(ws: Blockly.Workspace): void;
/** A copy counts for itself: its sums get ids of their own, and the pieces in it go with them. */
export declare function withFreshIndices(state: BlockState): BlockState;
export declare function registerSumBlocks(): void;
