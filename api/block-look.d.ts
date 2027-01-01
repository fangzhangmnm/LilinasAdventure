import * as Blockly from "blockly/core";
export declare const RENDERER = "lilina";
/** `indent`: how many characters the inside is moved in without bars. `vendors`: the picture of its vendor in front of a block. `print`: the sciences are written as in a textbook. */
export interface Look {
    bars: boolean;
    indent: number;
    vendors: boolean;
    print: boolean;
}
/** Of the head of a board: how far the shoulders reach in and down, and how round they are. The owner had three shapes to choose from (GPT-6.3 Astra, 2026-12-29); this is the first. */
export declare const SHOULDER: {
    in: number;
    down: number;
    corner: number;
};
/** With or without the bar that closes a loop or an if, and how far its inside is moved in. Before the workspace is made: how it starts. No block moves away for it. */
export declare function setLook(look: Look, ws?: Blockly.WorkspaceSvg): void;
/** What depends on where a block is: a block that went in or out of another one takes the shades of its new place, and so does
    all that is in it; the last line of a stack has a bump below it or not; one that is written on several lines gives the block it is in a line to itself. */
export declare function keepLook(ws: Blockly.WorkspaceSvg): void;
