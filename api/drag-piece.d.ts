import * as Blockly from "blockly/core";
import type { BlockState } from "./project.ts";
export declare const pressedOn: (tile: Element | null | undefined) => tile is Element;
/** Puts a new block down exactly over the tile, for the drag that has just begun. */
export declare function pieceOver(tile: Element, ws: Blockly.WorkspaceSvg, state: BlockState): Blockly.BlockSvg;
