import * as Blockly from "blockly/core";
export interface Finder {
    /** Opens where the mouse is, if it is over the scripts; in the middle of them if not. */
    open: () => void;
    /** Puts away the window, and the block on the mouse. */
    close: () => void;
}
export declare function createFinder(host: HTMLElement, ws: Blockly.WorkspaceSvg): Finder;
