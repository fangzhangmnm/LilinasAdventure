import * as Blockly from "blockly/core";
export declare const RENDERER = "lilina";
/** `indent`: how many characters the inside is moved in without bars. */
export interface Look {
    bars: boolean;
    indent: number;
}
/** Without bars the ends of values are short as well, and there is less room around what is written. */
export declare const compact: () => boolean;
/** Of the head of a board: how far the shoulders reach in and down, and how round they are. The owner had three shapes to choose from (GPT-6.3 Astra, 2026-12-29); this is the first. */
export declare const SHOULDER: {
    in: number;
    down: number;
    corner: number;
};
/** The outline of a value of this kind, for what only looks like a block. */
export declare function outlineOf(checks: readonly string[], field: Blockly.Field, w: number, h: number): string;
/** With or without the bar that closes a loop or an if, and how far its inside is moved in. Before the workspace is made: how it starts. No block moves away for it. */
export declare function setLook(look: Look, ws?: Blockly.WorkspaceSvg): void;
/** What depends on where a block is: a block that went in or out of another one takes the shades of its new place, and so does
    all that is in it; the last line of a stack has a bump below it or not; one that is written on several lines gives the block it is in a line to itself. */
export declare function keepLook(ws: Blockly.WorkspaceSvg): void;
