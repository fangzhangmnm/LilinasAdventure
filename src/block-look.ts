// How the blocks are drawn: Blockly's zelos, side by side where the maker wants it (block-lines.ts), with three differences.
// A value block has one height, however many are nested in it; and a value block in one of its own colour is a shade darker,
// every other layer, because without an edge above and below the outlines alone do not tell the layers apart.
// A loop or an if has no closing bar, its inside is moved in instead, as far as one likes; or it has one, as in Scratch: setLook.
// Uses things Blockly marks as protected (finalize..._, draw..._, make..._): look at them again when Blockly is upgraded. Written against 13.5.1.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { LinesDrawer, LinesInfo, LinesRenderer, lineOf } from "./block-lines.ts";
import { drawPlate, redraw, tall } from "./param-lines.ts";

const Z = Blockly.zelos;
export const RENDERER = "lilina";

/** How far the inside of a loop is moved in with bars, and the notch that holds a block to the next one: where it starts and how
    wide it is. Without bars it is smaller and further left, so that those of two layers are less in each other's way, and what is
    written on a block need not make room for it. A menu is then as wide as its words, with a small triangle in the corner; the arrow takes `arrow` units, its own 12 among them. */
const SCRATCH = { indent: 16, notch: 12, notchWidth: 36, arrow: 20 }, PLAIN = { notch: 4, notchWidth: 24, arrow: 0 };
/** One character, in the units of the workspace. */
const CHARACTER = 16;
/** `indent`: how many characters the inside is moved in without bars. */
export interface Look { bars: boolean; indent: number }
let bars = false, indent = 1;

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
  protected override get closed(): boolean { return bars; }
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
    if (Blockly.blockRendering.Types.isField(info)) drawPlate((info as Blockly.blockRendering.Field).field, info.width, info.height);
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
    this.STATEMENT_INPUT_PADDING_LEFT = bars ? SCRATCH.indent : indent * CHARACTER;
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

/** With or without the bar that closes a loop or an if, and how far its inside is moved in. Before the workspace is made: how it starts. No block moves away for it. */
export function setLook(look: Look, ws?: Blockly.WorkspaceSvg): void {
  if (ws && look.bars === bars && (bars || look.indent === indent)) return;
  ({ bars, indent } = look);
  if (!ws) return;
  const palette = ws.getFlyout()?.getWorkspace(); // it keeps its blocks and uses them again
  for (const w of palette ? [ws, palette] : [ws]) {
    (w.getRenderer().getConstants() as Constants).fit();
    for (const b of w.getAllBlocks(false)) for (const f of b.getFields()) if (f instanceof Blockly.FieldDropdown) f.forceRerender();
    for (const top of w.getTopBlocks(false)) redraw(top);
  }
  ws.refreshToolboxSelection(); // lays the palette out for the new sizes
}

/** Where everything hangs while no grey copy stands anywhere: read once for each drag. */
let places: { conn: Blockly.RenderedConnection; x: number; y: number }[] | null = null;
function readPlaces(ws: Blockly.WorkspaceSvg): NonNullable<typeof places> {
  Blockly.renderManagement.triggerQueuedRenders(ws); // what the held block left behind closes up first
  return (ws.getAllBlocks(false) as Blockly.BlockSvg[]).filter((b) => !b.isDragging() && !b.isInsertionMarker())
    .flatMap((b) => (b.getConnections_(false) as Blockly.RenderedConnection[]).filter((c) => c.type === Blockly.ConnectionType.NEXT_STATEMENT).map((conn) => ({ conn, x: conn.x, y: conn.y })));
}

/** Blockly shows where a held block would land with a grey copy, and everything below makes room. Without bars the end of a body
    and the place after its loop are at one height, a step to the side of each other: when the first gets room the second runs away
    from the hand. So the hand is compared with the places as they were before anything made room. */
class Previewer extends Blockly.InsertionMarkerPreviewer {
  private readonly top: Blockly.RenderedConnection | null;
  readonly still = !bars; // block-lines.ts goes by it
  constructor(held: Blockly.BlockSvg) {
    super(held);
    places = null;
    this.top = bars ? null : held.previousConnection;
    const top = this.top;
    if (top) top.closest = (limit, by) => {
      let connection: Blockly.RenderedConnection | null = null, radius = limit;
      for (const p of places ??= readPlaces(held.workspace)) {
        const d = Math.hypot(top.x + by.x - p.x, top.y + by.y - p.y);
        if (d <= radius && held.workspace.connectionChecker.canConnect(top, p.conn, true, Infinity)) { connection = p.conn; radius = d; }
      }
      return { connection, radius };
    };
  }
  override dispose(): void {
    if (this.top) delete (this.top as Partial<Blockly.RenderedConnection>).closest;
    super.dispose();
  }
}
Blockly.registry.register(Blockly.registry.Type.CONNECTION_PREVIEWER, RENDERER, Previewer);

/** What depends on where a block is: a block that went in or out of another one takes the shades of its new place, and so does
    all that is in it; the last line of a stack has a bump below it or not; one that is written on several lines gives the block it is in a line to itself. */
export function keepLook(ws: Blockly.WorkspaceSvg): void {
  ws.addChangeListener((e) => {
    if (e.type !== Blockly.Events.BLOCK_MOVE && e.type !== Blockly.Events.BLOCK_CREATE) return;
    const b = ws.getBlockById((e as Blockly.Events.BlockBase).blockId ?? "");
    for (const d of b?.getDescendants(false) ?? []) if (d.outputConnection) d.applyColour();
    if (b?.outputConnection && tall(b)) for (const id of new Set([b.getRootBlock().id, (e as Blockly.Events.BlockMove).oldParentId])) { const p = id ? ws.getBlockById(id) : null; if (p) redraw(p); }
    const last = !bars && b?.previousConnection ? b.lastConnectionInStack(false)?.getSourceBlock() as Blockly.BlockSvg | undefined : undefined;
    if (last) { const { start } = lineOf(last); start.markDirty(); void start.queueRender(); }
  });
}
