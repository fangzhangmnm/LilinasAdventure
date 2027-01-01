import * as Blockly from "blockly/core";
/** Where the words about it stand, the number in front. */
export declare const PACE_LINE = "PACE_LINE";
/** Another one is about to be picked in its menu. */
export declare function changePace(b: Blockly.Block | null, to: string, change: () => void): void;
export declare const isPaced: (b: Blockly.Block | null) => boolean;
export declare function registerPaceBlocks(): void;
