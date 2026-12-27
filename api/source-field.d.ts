import * as Blockly from "blockly/core";
/** Filled in by the editor: lets the person change the text. Resolves to null when it stays as it is. */
export declare const sheet: {
    open: (_source: string) => Promise<string | null>;
};
/** Blocks in sockets that go away are put down next to this one first, so that undo finds them in the right order. */
export declare function setAside(block: Blockly.BlockSvg, keep: ReadonlySet<string>): void;
export declare function registerSourceBlocks(): void;
