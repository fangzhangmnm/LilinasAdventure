import * as Blockly from "blockly/core";
type Block = Blockly.BlockSvg;
export interface MathView {
    /** False: the blocks stay blocks, whatever is in them, and nothing here does anything. */
    setFormulas: (on: boolean) => void;
    /** Look at all the blocks again. Resolves when what had to be drawn is drawn. */
    refresh: () => Promise<void>;
    /** The workspace was emptied. */
    forget: () => void;
    /** A tap on a block. True if it opened a formula. */
    tap: (block: Block) => boolean;
    /** Shows the blocks as blocks while `run` moves them about, and puts the formulas back. */
    asBlocks: (run: () => void) => void;
    /** The formula that stands in front of this block, or the block itself. */
    front: (block: Block) => Block;
}
/** `formulas`: how it starts, see setFormulas. `changed`: some blocks are now hidden behind another one, or no longer are. */
export declare function createMathView(ws: Blockly.WorkspaceSvg, formulas: boolean, changed: () => void): MathView;
export {};
