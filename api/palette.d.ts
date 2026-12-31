import * as Blockly from "blockly/core";
import type { PalettePlace } from "./view.ts";
export declare const PALETTE = "LilinaPalette", SHELF_LIST = "LilinaShelfList", SUPPLIER_NAME = "supplier";
/** After the page gave the scripts more room, or less. */
export declare function resizeWithPalette(ws: Blockly.WorkspaceSvg): void;
/** Before all blocks get another look: those off the page cannot be measured. */
export declare function dropKept(ws: Blockly.WorkspaceSvg): void;
export declare function refreshPalette(ws: Blockly.WorkspaceSvg): void;
/** Before the workspace is made. `width`: null, as usual; `at`: null, from the top. `moved` is told where it is after every scroll. */
export declare function registerPalette(width: number | null, at: PalettePlace | null, moved: (at: PalettePlace) => void): void;
/** The edge to take hold of. Twice on it: as wide as usual again. `changed` is told once, on letting go. */
export declare function letPaletteWiden(host: HTMLElement, ws: Blockly.WorkspaceSvg, label: string, changed: (width: number | null) => void): void;
