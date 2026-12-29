import * as Blockly from "blockly/core";
import { type Carrier, type Point } from "./carry.ts";
export interface Selection {
    clear: () => void;
    /** A press here is about what is lit. */
    holds: (e: PointerEvent) => boolean;
}
/** `ground`: Shift and a click on empty ground. */
export declare function createSelection(ws: Blockly.WorkspaceSvg, carrier: Carrier, ground: (at: Point) => void): Selection;
