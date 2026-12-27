import * as Blockly from "blockly/core";
import { type Block, type Carrier, type Point } from "./carry.ts";
export interface Selection {
    clear: () => void;
}
/** `ground`: Shift and a click on empty ground. `front`: what stands in front of a block that is hidden in a formula. */
export declare function createSelection(ws: Blockly.WorkspaceSvg, carrier: Carrier, ground: (at: Point) => void, front: (b: Block) => Block): Selection;
