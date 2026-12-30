import * as Blockly from "blockly/core";
type Block = Blockly.BlockSvg & {
    sameLine?: boolean;
};
/** To the right of the script it came from, where there is room. */
export declare function placeBeside(b: Block, script: Block): void;
/** The part of a run that can be written in another way: all of it, but for the hat it may start with. */
export declare function movable(run: Block[]): Block[] | null;
/** What the menu of a block is about: a "do" by itself; any other block together with what is below it. */
export declare const isUnit: (b: Blockly.Block) => boolean;
export declare const canWrap: (run: Block[]) => boolean;
export declare function makeDo(run: Block[]): Promise<void>;
export declare function makeProcedure(run: Block[]): Promise<void>;
/** They run beside the script from now on, which does not wait for them: what that changes is told. Undo is the only way back. */
export declare function makeMessage(run: Block[]): Promise<void>;
export declare const canOpenCall: (b: Blockly.Block | null | undefined) => boolean;
export declare const canInline: (b: Blockly.Block | null | undefined) => boolean;
/** `asDo`: what comes is a "do" with the name and the parameters; otherwise it is the blocks. */
export declare function inlineProcedure(b: Blockly.Block, asDo?: boolean): Promise<void>;
export {};
