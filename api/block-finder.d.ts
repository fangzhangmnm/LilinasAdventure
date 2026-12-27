import * as Blockly from "blockly/core";
import { type Carrier, type Point } from "./carry.ts";
export interface Finder {
    /** Opens at a place, or where the mouse is if it is over the scripts, or in the middle of them. */
    open: (where?: Point) => void;
    close: () => void;
}
export declare function createFinder(host: HTMLElement, ws: Blockly.WorkspaceSvg, carrier: Carrier): Finder;
