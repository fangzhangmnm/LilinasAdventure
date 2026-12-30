import * as Blockly from "blockly/core";
type Info = Blockly.blockRendering.RenderInfo;
/** Whether it is a formula or in one. What the hand holds stays as it was drawn until it is put down. */
export declare function onPaper(b: Blockly.BlockSvg): boolean;
/** Whether it, or something in it, went into a formula or came out of one since it was drawn. */
export declare const misdrawn: (b: Blockly.BlockSvg) => boolean;
/** What is drawn on a block besides its words and sockets. */
export interface Signs {
    lines: string;
    letters: {
        text: string;
        x: number;
        y: number;
    }[];
    /** Words that are not shown, because the signs say it. */
    silent: Set<Blockly.Field>;
    /** The word that opens the list of what can stand here instead: only its arrow is there. */
    arrow: Blockly.Field | null;
}
/** After Blockly has laid it out as words side by side: where everything goes instead. Null: there are no signs on it, and only the axes may have been levelled. */
export declare function typeset(info: Info, type: string): Signs | null;
export {};
