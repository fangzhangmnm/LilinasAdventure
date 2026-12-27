// Dragging a small tile on a block gives a new block to put somewhere, and the block itself stays where it is.
// created 2026-12-26 by Claude Code (taken out of sum-blocks.ts)
import * as Blockly from "blockly/core";
import type { BlockState } from "./project.ts";

/** Where the finger or mouse last went down: a drag that began on the tile is not a drag of the block. */
let pressed: EventTarget | null = null;
document.addEventListener("pointerdown", (e) => { if (e.isPrimary) pressed = e.target; }, true);
export const pressedOn = (tile: Element | null | undefined): tile is Element => !!tile && pressed instanceof Node && tile.contains(pressed);

/** Puts a new block down exactly over the tile, for the drag that has just begun. */
export function pieceOver(tile: Element, ws: Blockly.WorkspaceSvg, state: BlockState): Blockly.BlockSvg {
  const r = tile.getBoundingClientRect();
  const at = Blockly.utils.svgMath.screenToWsCoordinates(ws, new Blockly.utils.Coordinate(r.left, r.top));
  return Blockly.serialization.blocks.append({ ...state, x: at.x, y: at.y }, ws, { recordUndo: true }) as Blockly.BlockSvg;
}
