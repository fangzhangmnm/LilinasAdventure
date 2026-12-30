import * as Blockly from "blockly/core";
export declare const PALETTE = "LilinaPalette", SHELF_LIST = "LilinaShelfList", SUPPLIER_NAME = "supplier";
/** After the page gave the scripts more room, or less. */
export declare function resizeWithPalette(ws: Blockly.WorkspaceSvg): void;
export declare function refreshPalette(ws: Blockly.WorkspaceSvg): void;
/** Before the workspace is made. `width`: null, as usual. */
export declare function registerPalette(width: number | null): void;
/** The edge to take hold of. Twice on it: as wide as usual again. `changed` is told once, on letting go. */
export declare function letPaletteWiden(host: HTMLElement, ws: Blockly.WorkspaceSvg, label: string, changed: (width: number | null) => void): void;
