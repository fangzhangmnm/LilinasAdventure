import * as Blockly from "blockly/core";
/** `lose`: the block can do without this parameter, and lets go of it with the value in it. */
export type Block = Blockly.BlockSvg & {
    breaks?: string[];
    lose?: (input: string) => void;
};
/** The words in front of a parameter that have the grip somewhere else than in front of them: so far from their left end. */
export interface Gripped {
    gripAt?: number;
}
/** The words in front of a parameter, if it can start a line. */
export declare function nameOf(input: Blockly.Input): Blockly.Field | null;
export declare const startsRow: (input: Blockly.Input) => boolean;
/** Whether a block, or a value in it, is written on several lines. Such a block has a line of the script to itself. */
export declare function tall(b: Blockly.Block): boolean;
/** Draws a whole stack again, now, and pushes no other stack away. */
export declare function redraw(b: Blockly.BlockSvg): void;
export declare function setBreaks(b: Block, to: readonly string[]): void;
export declare function letBreakBefore(table: Readonly<Record<string, readonly string[] | "all">>): void;
/** After the words of `field` are in their place. They are words and look like it: nothing comes off here, so it does not stand out as a piece does. When the grip is seen is up to styles.css. */
export declare function drawPlate(field: Blockly.Field, width: number, height: number): void;
/** The parameter whose name this is. */
export declare function namedAt(target: EventTarget | null): Blockly.Input | null;
