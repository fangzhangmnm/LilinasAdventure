import * as Blockly from "blockly/core";
export declare const RENDERER = "lilina";
/** `indent`: how many characters the inside is moved in without bars. */
export interface Look {
    bars: boolean;
    indent: number;
}
/** With or without the bar that closes a loop or an if, and how far its inside is moved in. Before the workspace is made: how it starts. No block moves away for it. */
export declare function setLook(look: Look, ws?: Blockly.WorkspaceSvg): void;
/** What depends on where a block is: a block that went in or out of another one takes the shades of its new place, and so does
    all that is in it; the last line of a stack has a bump below it or not; one that is written on several lines gives the block it is in a line to itself. */
export declare function keepLook(ws: Blockly.WorkspaceSvg): void;
