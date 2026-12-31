import * as Blockly from "blockly/core";
/** What stands in front of each of them, in order. */
export declare const wordsOf: (type: string, fn: unknown) => readonly string[];
/** Another one is about to be picked. */
export declare function changeCurve(b: Blockly.Block | null, to: string, change: () => void): void;
export declare function registerCurveBlocks(): void;
