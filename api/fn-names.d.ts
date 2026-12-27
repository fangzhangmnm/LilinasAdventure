import * as Blockly from "blockly/core";
/** What stands in this place of the block when it is `fn`; null if it is not one of these words. For lists that show a block with another function picked. */
export declare function fnWords(input: Blockly.Input, fn: string): string | null;
export declare function registerFnNames(): void;
