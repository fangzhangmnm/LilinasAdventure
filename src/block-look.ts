// How the blocks are drawn: Blockly's zelos, side by side where the maker wants it (block-lines.ts), with three differences.
// A value block has one height, however many are nested in it; and a value block in one of its own colour is a shade darker,
// every other layer, because without an edge above and below the outlines alone do not tell the layers apart.
// A loop or an if has no closing bar, its inside is moved in by two characters instead; or it has one, as in Scratch: setBars.
// Uses things Blockly marks as protected (finalize..._, draw..._, make..._): look at them again when Blockly is upgraded. Written against 13.5.1.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { LinesDrawer, LinesInfo, LinesRenderer, type PointsAt, lineOf } from "./block-lines.ts";

const Z = Blockly.zelos;
export const RENDERER = "lilina";

/** How far the inside of a loop is moved in (one and two characters), and the notch that holds a block to the next one:
    where it starts and how wide it is. Without bars it stays within the indent, so that those of two layers are not in each
    other's way, and what is written on a block need not make room for it. A menu is then as wide as its words, with a small
    triangle in the corner; the arrow takes `arrow` units, its own 12 among them. */
const SCRATCH = { indent: 16, notch: 12, notchWidth: 36, arrow: 20 }, PLAIN = { indent: 32, notch: 4, notchWidth: 24, arrow: 0 };
let bars = false;

/** On the last line inside a loop or an if. */
function endsBody(b: Blockly.BlockSvg): boolean {
  if (lineOf(b).end.getNextBlock()) return false;
  let above = b.previousConnection?.targetConnection;
  while (above && !above.getParentInput()) above = above.getSourceBlock().previousConnection?.targetConnection;
  return !!above;
}

/** A row of 32-unit fields and sockets, with 4 above and 4 below. */
const HEIGHT = 40;
/** How much black goes into the darker layers. The owner chose it among 6, 10, 14 and 20 %. */
const SHADE = 0.06;

class Info extends LinesInfo {
  protected override finalizeVerticalAlignment_(): void {
    super.finalizeVerticalAlignment_();
    if (bars || !this.openBelow) return;
    this.rows[this.rows.length - 2]!.height = 0; // the space between the inside and the bar, and the bar
    this.bottomRow.height = this.bottomRow.descenderHeight;
  }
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

class Drawer extends LinesDrawer {
  override layoutField_(info: Blockly.blockRendering.Icon | Blockly.blockRendering.Field): void {
    super.layoutField_(info);
    const field = (info as Blockly.blockRendering.Field).field, root = field instanceof Blockly.FieldDropdown ? field.getSvgRoot() : null;
    if (!root) return;
    root.classList.toggle("la-menu", !bars);
    root.querySelector(".la-corner")?.remove();
    if (bars) return;
    const { width: w, height: h } = info, framed = root.querySelector("rect") !== null;
    Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.PATH, { class: "la-corner", d: framed ? `M ${w - 3} ${h - 3} h -6 l 6 -6 z` : `M ${w + 6} ${h / 2 + 8} h -6 l 6 -6 z` }, root); // without a frame it is a round block, all menu
  }
  override drawStatementInput_(row: Blockly.blockRendering.Row): void {
    if (bars) { super.drawStatementInput_(row); return; }
    const input = row.getLastInput() as Blockly.blockRendering.StatementInput, corner = this.constants_.INSIDE_CORNERS, notch = input.shape as Blockly.blockRendering.Notch;
    this.outlinePath_ += `H ${input.xPos + input.notchOffset + notch.width} ${notch.pathRight} H ${input.xPos + corner.width} ${corner.pathTop}`;
    if (row !== this.info_.rows[this.info_.rows.length - 3]) this.outlinePath_ += `V ${row.yPos + row.height} H ${row.xPos + row.width}`; // an else comes
    this.positionStatementInputConnection_(row);
  }
  override drawBottom_(): void {
    const { bottomRow } = this.info_, open = (this.info_ as Info).openBelow, c = this.constants_, ends = endsBody(this.block_);
    if (bars || !bottomRow.hasNextConnection && !open || !open && !ends) { super.drawBottom_(); return; }
    this.positionNextConnection_();
    // The bump under a block goes into the one below. At the end of a body it would lie over whatever comes after the loop.
    const bump = bottomRow.hasNextConnection && !ends && (bottomRow.connection!.shape as Blockly.blockRendering.Notch).height ? `H ${c.NOTCH_OFFSET_LEFT + c.NOTCH_WIDTH} ${c.NOTCH.pathRight}` : "";
    const right = open ? `V ${bottomRow.baseline}` : `V ${bottomRow.baseline - c.CORNER_RADIUS} ${c.OUTSIDE_CORNERS.bottomRight}`;
    this.outlinePath_ += `${right} ${bump} H ${bottomRow.xPos}`;
  }
}

class Constants extends Z.ConstantProvider {
  override init(): void { this.fit(); super.init(); }
  /** The measures for with or without bars. */
  fit(): void {
    const m = bars ? SCRATCH : PLAIN;
    this.STATEMENT_INPUT_PADDING_LEFT = m.indent;
    this.NOTCH_OFFSET_LEFT = m.notch;
    this.NOTCH_WIDTH = m.notchWidth;
    this.FIELD_DROPDOWN_SVG_ARROW_PADDING = m.arrow - this.FIELD_DROPDOWN_SVG_ARROW_SIZE;
    this.NOTCH = this.makeNotch();
    this.STATEMENT_INPUT_NOTCH_OFFSET = m.notch + this.CORNER_RADIUS;
  }
}

class Renderer extends LinesRenderer {
  protected override makeConstants_(): Blockly.zelos.ConstantProvider { return new Constants(); }
  protected override makeDrawer_(block: Blockly.BlockSvg, info: Blockly.blockRendering.RenderInfo): Drawer { return new Drawer(block, info as Info); }
  protected override makeRenderInfo_(block: Blockly.BlockSvg): Info { return new Info(this, block); }
  override makePathObject(root: SVGElement, style: Blockly.Theme.BlockStyle): Blockly.zelos.PathObject { return new Path(root, style, this.getConstants()); }
}
Blockly.blockRendering.register(RENDERER, Renderer);

/** With or without the bar that closes a loop or an if. Before the workspace is made: how it starts. No block moves away for it. */
export function setBars(on: boolean, ws?: Blockly.WorkspaceSvg): void {
  bars = on;
  if (!ws) return;
  const palette = ws.getFlyout()?.getWorkspace(); // it keeps its blocks and uses them again
  for (const w of palette ? [ws, palette] : [ws]) {
    (w.getRenderer().getConstants() as Constants).fit();
    for (const b of w.getAllBlocks(false)) for (const f of b.getFields()) if (f instanceof Blockly.FieldDropdown) f.forceRerender();
    for (const top of w.getTopBlocks(false)) {
      for (const b of top.getDescendants(false)) { b.markDirty(); void b.queueRender(); }
      top.bumpNeighbours = () => {};
      try { top.render(); } finally { delete (top as Partial<Blockly.BlockSvg>).bumpNeighbours; }
    }
  }
  ws.refreshToolboxSelection(); // lays the palette out for the new sizes
}

/** Where a held block would land. Blockly makes room for it there with a grey copy, which moves everything below. Without bars the
    end of a body and the place after its loop are at one height, a step to the side of each other: when the first got room the second
    ran away. So nothing moves, and a line shows the place: its left end is the layer; to the right of something it stands upright. */
class Previewer implements PointsAt {
  private readonly marker: Blockly.InsertionMarkerPreviewer;
  private readonly line = Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.RECT, { class: "la-landing", rx: 3, ry: 3 });
  constructor(private readonly held: Blockly.BlockSvg) { this.marker = new Blockly.InsertionMarkerPreviewer(held); }
  previewReplacement(local: Blockly.RenderedConnection, there: Blockly.RenderedConnection, replaced: Blockly.BlockSvg): void { this.marker.previewReplacement(local, there, replaced); }
  previewConnection(local: Blockly.RenderedConnection, there: Blockly.RenderedConnection): void { this.marker.previewConnection(local, there); }
  hidePreview(): void { this.line.remove(); this.marker.hidePreview(); }
  dispose(): void { this.line.remove(); this.marker.dispose(); }
  pointAt({ x, y }: { x: number; y: number }, side: "right" | "below"): boolean {
    if (bars) return false;
    const r = side === "right" ? { x: x - 3, y, width: 6, height: this.held.workspace.getRenderer().getConstants().MIN_BLOCK_HEIGHT } : { x, y: y - 3, width: Math.max(160, this.held.width + 48), height: 6 };
    for (const [k, v] of Object.entries(r)) this.line.setAttribute(k, String(v));
    this.held.workspace.getCanvas().append(this.line);
    return true;
  }
}
Blockly.registry.register(Blockly.registry.Type.CONNECTION_PREVIEWER, RENDERER, Previewer);

/** What depends on where a block is: a block that went in or out of another one takes the shades of its new place, and so does
    all that is in it; the last line of a stack has a bump below it or not. */
export function keepLook(ws: Blockly.WorkspaceSvg): void {
  ws.addChangeListener((e) => {
    if (e.type !== Blockly.Events.BLOCK_MOVE && e.type !== Blockly.Events.BLOCK_CREATE) return;
    const b = ws.getBlockById((e as Blockly.Events.BlockBase).blockId ?? "");
    for (const d of b?.getDescendants(false) ?? []) if (d.outputConnection) d.applyColour();
    const last = !bars && b?.previousConnection ? b.lastConnectionInStack(false)?.getSourceBlock() as Blockly.BlockSvg | undefined : undefined;
    if (last) { const { start } = lineOf(last); start.markDirty(); void start.queueRender(); }
  });
}
