import * as Blockly from "blockly/core";
import { type Carrier, type Point } from "./carry.ts";
export declare function fieldToType(): HTMLInputElement;
export interface Finder {
    /** Opens at a place, or where the mouse is if it is over the scripts, or in the middle of them. */
    open: (where?: Point) => void;
    close: () => void;
    /** Lists in `list` what matches what is typed in `input`. */
    listIn: (input: HTMLInputElement, list: HTMLElement, its: Listing) => Lister;
}
export interface Listing {
    /** Where a block goes when there is no mouse to hang it on. */
    where: () => Point;
    /** One is taken: before it is picked up. */
    took: () => void;
    /** Escape, with nothing typed. */
    left: () => void;
}
export interface Lister {
    /** Reads off the palette and the boards again what there is. */
    read: () => void;
    show: () => void;
}
export declare function createFinder(host: HTMLElement, ws: Blockly.WorkspaceSvg, carrier: Carrier): Finder;
