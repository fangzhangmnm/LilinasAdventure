import * as Blockly from "blockly/core";
type Info = Blockly.blockRendering.RenderInfo;
/** Whether it is a formula or in one. What the hand holds stays as it was drawn until it is put down. */
export declare const onPaper: (b: Blockly.BlockSvg) => boolean;
/** Which layers of a formula are a shade darker: every other one, counted from the outside. Numbers and names lie on them without a face of their own, and so does what is FLAT. */
export declare const flat: (b: Blockly.Block) => boolean;
export declare function shaded(b: Blockly.BlockSvg): boolean;
/** Whether it is a number or a name in small letters: a finger needs more room than those take. */
export declare const tiny: (b: Blockly.BlockSvg) => boolean;
/** Whether it, or something in it, is somewhere else in a formula, or in or out of one, than when it was drawn. */
export declare const misdrawn: (b: Blockly.BlockSvg) => boolean;
/** Before a block is measured: whether it is print or an ordinary block. */
export declare function dress(b: Blockly.BlockSvg): void;
/** What is drawn on a block besides its words and sockets. */
export interface Signs {
    lines: string;
    letters: {
        text: string;
        x: number;
        y: number;
        small: boolean;
    }[];
    /** Words that are not shown, because the signs say it. */
    silent: Set<Blockly.Field>;
    /** The word that opens the list of what can stand here instead: the sign does it, so wide and high about the axis. */
    arrow: {
        field: Blockly.Field;
        w: number;
        up: number;
        down: number;
        front: boolean;
    } | null;
}
/** After Blockly has laid it out as words side by side: where everything goes instead. Null: there are no signs on it, and only the axes may have been levelled. */
export declare function typeset(info: Info, b: Blockly.BlockSvg): Signs | null;
export {};
