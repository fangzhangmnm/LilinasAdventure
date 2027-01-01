import * as Blockly from "blockly/core";
import { type Info, type Signs } from "./boxes.ts";
/** Whether the sciences are written as in a textbook, or in words. Everything has to be drawn again after it (setLook in block-look.ts). */
export declare function setPrint(yes: boolean): void;
/** Whether its own parts are laid out as print, which has lines of its own: where it was broken into lines holds for the words. */
export declare const setInPrint: (b: Blockly.BlockSvg) => boolean;
/** Whether it is print. What the hand holds stays as it was drawn until it is put down. */
export declare const onPaper: (b: Blockly.BlockSvg) => boolean;
/** Which layers on a page are a shade darker: every other one, counted from the page. Numbers and names lie on them without a face of their own, and so does what is FLAT. */
export declare const flat: (b: Blockly.Block) => boolean;
export declare function shaded(b: Blockly.BlockSvg): boolean;
/** Whether it is a number or a name in small letters: a finger needs more room than those take. */
export declare const tiny: (b: Blockly.BlockSvg) => boolean;
/** Whether it, or something in it, is somewhere else on a page, or on or off one, than when it was drawn. */
export declare const misdrawn: (b: Blockly.BlockSvg) => boolean;
/** Before a block is measured: whether it is print or an ordinary block. */
export declare function dress(b: Blockly.BlockSvg): void;
/** After Blockly has laid it out as words side by side: where everything goes instead. Null: there are no signs on it, and only the axes may have been levelled. */
export declare function typeset(info: Info, b: Blockly.BlockSvg): Signs | null;
