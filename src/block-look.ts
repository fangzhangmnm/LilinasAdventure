// How the blocks are drawn: Blockly's zelos, side by side where the maker wants it (block-lines.ts), with two differences.
// A value block has one height, however many are nested in it; and a value block in one of its own colour is a shade darker,
// every other layer, because without an edge above and below the outlines alone do not tell the layers apart.
// Uses two things Blockly marks as protected (RenderInfo.finalizeOutputConnection_, Renderer.makeRenderInfo_): look at them
// again when Blockly is upgraded. Written against 13.5.1.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { LinesInfo, LinesRenderer } from "./block-lines.ts";

const Z = Blockly.zelos;
export const RENDERER = "lilina";

/** A row of 32-unit fields and sockets, with 4 above and 4 below. */
const HEIGHT = 40;
/** How much black goes into the darker layers. The owner chose it among 6, 10, 14 and 20 %. */
const SHADE = 0.06;

class Info extends LinesInfo {
  protected override finalizeOutputConnection_(): void {
    const row = this.inputRows[0];
    // Taller things (a typeset formula) keep the height they need.
    if (this.outputConnection && !this.hasStatementInput && this.inputRows.length === 1 && row && row.height <= HEIGHT && !this.block_.isShadow()) {
      const spare = HEIGHT - this.rows.reduce((h, r) => h + r.height, 0);
      this.topRow.height += spare / 2;
      this.bottomRow.height += spare / 2;
    }
    super.finalizeOutputConnection_();
  }
}

/** How many blocks of its own colour a block sits in, one directly in the other. */
function layer(b: Blockly.BlockSvg): number {
  const p = b.outputConnection?.isConnected() ? b.getParent() : null;
  return p && !b.isShadow() && p.getColour() === b.getColour() ? layer(p) + 1 : 0;
}

class Path extends Z.PathObject {
  override applyColour(block: Blockly.BlockSvg): void {
    super.applyColour(block);
    if (layer(block) % 2) this.svgPath.setAttribute("fill", Blockly.utils.colour.blend("#000000", block.getColour(), SHADE) ?? block.getColour());
  }
}

class Renderer extends LinesRenderer {
  protected override makeRenderInfo_(block: Blockly.BlockSvg): Info { return new Info(this, block); }
  override makePathObject(root: SVGElement, style: Blockly.Theme.BlockStyle): Blockly.zelos.PathObject { return new Path(root, style, this.getConstants()); }
}
Blockly.blockRendering.register(RENDERER, Renderer);

/** A block that went in or out of another one takes the shades of its new place, and so does all that is in it. */
export function keepShades(ws: Blockly.WorkspaceSvg): void {
  ws.addChangeListener((e) => {
    if (e.type !== Blockly.Events.BLOCK_MOVE && e.type !== Blockly.Events.BLOCK_CREATE) return;
    const b = ws.getBlockById((e as Blockly.Events.BlockBase).blockId ?? "");
    for (const d of b?.getDescendants(false) ?? []) if (d.outputConnection) d.applyColour();
  });
}
