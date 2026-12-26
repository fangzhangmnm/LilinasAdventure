import * as Blockly from "blockly/core";
import { type Drawing } from "./typeset.ts";
type Block = Blockly.BlockSvg;
/** The em of the letters, in workspace units. */
export declare const MATH_SIZE = 18;
/** Puts a drawing on the face of a field, with some room around it. */
export declare function putDrawing(d: Drawing, into: SVGGElement): {
    drawn: SVGGElement;
    size: Blockly.utils.Size;
};
export interface MathView {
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
/** `changed`: some blocks are now hidden behind another one, or no longer are. */
export declare function createMathView(ws: Blockly.WorkspaceSvg, changed: () => void): MathView;
export {};
