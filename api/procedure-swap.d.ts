import * as Blockly from "blockly/core";
type Block = Blockly.BlockSvg & {
    sameLine?: boolean;
};
/** The part of a run that can go into a custom block: all of it, but for the hat it may start with. */
export declare function movable(run: Block[]): Block[] | null;
export declare function makeProcedure(run: Block[]): Promise<void>;
/** They run beside the script from now on, which does not wait for them: what that changes is told. Undo is the only way back. */
export declare function makeMessage(run: Block[]): Promise<void>;
export declare const canInline: (b: Blockly.Block | null | undefined) => boolean;
export declare function inlineProcedure(b: Blockly.Block): Promise<void>;
export {};
