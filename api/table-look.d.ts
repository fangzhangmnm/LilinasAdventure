import * as Blockly from "blockly/core";
import { type Box, type Info, type Input, type Signs, type Word } from "./boxes.ts";
export type Table = Blockly.BlockSvg & {
    shape: readonly number[];
};
export declare const HEAD = "HEAD";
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
/** Its places, laid out, with the brackets round them. `box` says how large a thing is and where its axis; `known` takes over the brackets, where they can be tapped. */
export declare function gridOf(b: Table, elements: readonly Blockly.blockRendering.Measurable[], signs: Signs, m: Measures, box: (e: Input | Word) => Box): Box;
/** One that stands on the ground, or in an ordinary block. */
export declare function layTable(info: Info, b: Table): Signs;
export {};
