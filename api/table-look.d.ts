import * as Blockly from "blockly/core";
import { type Box, type Info, type Input, type Signs, type Word } from "./boxes.ts";
import type { Scale } from "./tensor-colours.ts";
import { type View } from "./tensor-view.ts";
/** `picked`: a place was gone to, and is marked. */
export type Table = Blockly.BlockSvg & {
    shape: readonly number[];
    view: View;
    pixels: boolean;
    folded: boolean;
    picked: boolean;
    scale: Shared;
};
/** The scale of the colours, and all the tables that have it together. */
export interface Shared {
    now: Scale;
    of: Set<Table>;
}
export declare const HEAD = "HEAD", PAGE = "PAGE", PICTURE = "PICTURE";
/** Units of the workspace. `w`, `h`: the least a place takes; between columns, between rows; what the brackets take on each side, and how far they turn in. */
interface Measures {
    w: number;
    h: number;
    column: number;
    row: number;
    side: number;
    turn: number;
}
export declare const GROUND: Measures, PRINT: Measures;
/** Where each place is, from the top left of the block. Nothing where it is folded. */
export interface Place {
    at: number[];
    x: number;
    y: number;
    w: number;
    h: number;
}
export declare const placesOf: (b: Blockly.Block) => readonly Place[];
type Measured = readonly Blockly.blockRendering.Measurable[];
type Boxed = (e: Input | Word) => Box;
/** In a formula. Which part it is stands over it, small; what is everywhere else, after it and lower. */
export declare function tableOnPaper(b: Table, elements: Measured, signs: Signs, small: boolean, line: number, box: Boxed): Box;
/** One that stands on the ground, or in an ordinary block. Over it: its size, what can be done with it, what is everywhere else, and which part is seen. */
export declare function layTable(info: Info, b: Table): Signs;
export {};
