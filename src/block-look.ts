// How the blocks are drawn: Blockly's zelos, side by side where the maker wants it (block-lines.ts), with three differences.
// A value block has one height, however many are nested in it; and a value block in one of its own colour is a shade darker,
// every other layer, because without an edge above and below the outlines alone do not tell the layers apart.
// A loop or an if has no closing bar, its inside is moved in instead, as far as one likes; or it has one, as in Scratch: setLook.
// Uses things Blockly marks as protected (finalize..._, draw..._, make..._): look at them again when Blockly is upgraded. Written against 13.5.1.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { LinesDrawer, LinesInfo, LinesRenderer, lineOf } from "./block-lines.ts";
import { refreshPalette } from "./palette.ts";
import { drawPlate, redraw, tall } from "./param-lines.ts";
import { isBoard as boardType } from "./project.ts";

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
/** Without bars the ends of values are short as well, and there is less room around what is written. */
export const compact = (): boolean => !bars;

/** On the last line inside a loop or an if. */
function endsBody(b: Blockly.BlockSvg): boolean {
  if (lineOf(b).end.getNextBlock()) return false;
  let above = b.previousConnection?.targetConnection;
  while (above && !above.getParentInput()) above = above.getSourceBlock().previousConnection?.targetConnection;
  return !!above;
}

/** A row of 32-unit fields and sockets, with 4 above and 4 below. */
const HEIGHT = 40;
/** Which shape a value has says what kind of value it is. All there is to that is this table: by what Blockly checks (output, setCheck), and the rest. */
const SHAPE_OF: Readonly<Record<string, "round" | "pointed">> = { Boolean: "pointed" }, OTHERWISE = "round";
/** Without bars: how far the corners or the tips go in, and what is left between the edge and words, a value of its own shape, another value. In Scratch both ends are half as wide as the block is high. */
const ENDS = { round: { cap: 8, words: 8, same: 4, other: 6 }, pointed: { cap: 10, words: 12, same: 8, other: 12 } };
/** A number or a text that is written in is at least this much wider than its two ends: a finger has to hit it. */
const FINGER = 16;

/** How much black goes into the darker layers. The owner chose it among 6, 10, 14 and 20 %. */
const SHADE = 0.06;

/** Of the head of a board: how far the shoulders reach in and down, and how round they are. The owner had three shapes to choose from (GPT-6.3 Astra, 2026-12-29); this is the first. */
export const SHOULDER = { in: 16, down: 18, corner: 4 };
const isBoard = (b: Blockly.Block): boolean => boardType(b.type);

class Info extends LinesInfo {
  protected override get closed(): boolean { return bars; }
  protected override get clearsNotch(): boolean { return bars; }
  protected override finalizeVerticalAlignment_(): void {
    super.finalizeVerticalAlignment_();
    if (bars || !this.openBelow) return;
    this.rows[this.rows.length - 2]!.height = 0; // the space between the inside and the bar, and the bar
    this.bottomRow.height = this.bottomRow.descenderHeight;
  }
  protected override getNegativeSpacing_(elem: Blockly.blockRendering.Measurable): number {
    const T = Blockly.blockRendering.Types, out = this.outputConnection;
    if (bars || !elem || !out) return super.getNegativeSpacing_(elem);
    if (this.inputRows.length > 1) return 0;
    const kind = out.shape.type === this.constants_.SHAPES.HEXAGONAL ? "pointed" : "round", { cap, words, same, other } = ENDS[kind];
    if (T.isField(elem)) return cap - (bareMenu((elem as Blockly.blockRendering.Field).field) ? 0 : words); // that one has 8 of its own at each end
    if (!T.isInlineInput(elem)) return super.getNegativeSpacing_(elem);
    const { connectedBlock: held, shape } = elem as Blockly.blockRendering.InlineInput, inner = held ? (held.pathObject as Blockly.zelos.PathObject).outputShapeType : (shape as { type: number }).type;
    return cap - (inner === out.shape.type ? same : other);
  }
  /** What is written on the head of a board stands between its shoulders. */
  protected override addElemSpacing_(): void {
    super.addElemSpacing_();
    const head = isBoard(this.block_) ? this.inputRows[0]?.elements : undefined;
    if (head) for (const e of [head[0], head[head.length - 1]]) if (e && Blockly.blockRendering.Types.isSpacer(e)) e.width += SHOULDER.in;
    const { asked } = this.block_ as { asked?: number }, last = head?.[head.length - 1]; // of a board: how wide it was made by hand
    const short = asked && head ? asked - head.reduce((w, e) => w + e.width, 0) : 0;
    if (last && short > 0) last.width += short;
  }
  protected override finalizeOutputConnection_(): void {
    const row = this.inputRows[0];
    // Taller things keep the height they need.
    if (this.outputConnection && !this.hasStatementInput && this.inputRows.length === 1 && row && row.height <= HEIGHT && !this.block_.isShadow()) {
      const spare = HEIGHT - this.rows.reduce((h, r) => h + r.height, 0);
      this.topRow.height += spare / 2;
      this.bottomRow.height += spare / 2;
    }
    super.finalizeOutputConnection_();
  }
}

/** A value that is a menu and nothing else, as a variable is: its name stands on the block itself, without a frame in between. */
function bareMenu(f: Blockly.Field): boolean {
  const b = f.getSourceBlock();
  return !bars && f instanceof Blockly.FieldDropdown && !!b?.outputConnection && !b.isShadow() && b.inputList.length === 1 && !b.inputList[0]!.connection && b.inputList[0]!.fieldRow.length === 1;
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
  /** A board is no script and must not look like one: over its shoulders stands a plate with its name, as wide as the board, where an event has a bow at its left end. */
  protected override drawTop_(): void {
    if (!isBoard(this.block_)) { super.drawTop_(); return; }
    const { topRow, startY } = this.info_, { in: x, down: y, corner: r } = SHOULDER, right = topRow.xPos + topRow.width;
    this.positionPreviousConnection_();
    this.outlinePath_ += `M ${topRow.xPos} ${startY + y + r} q 0 ${-r} ${r} ${-r} H ${topRow.xPos + x} v ${-(y - 6)} q 0 -6 6 -6 H ${right - x - 6} q 6 0 6 6 v ${y - 6} H ${right - r} q ${r} 0 ${r} ${r} `;
  }
  /** Two short lines at the right edge of a board: there it is taken hold of to make it wider. */
  override drawLeft_(): void {
    super.drawLeft_();
    if (!isBoard(this.block_) || this.block_.isInFlyout) return;
    const { width, startY } = this.info_, top = startY + SHOULDER.down + 5; // beside the title, where nothing else ever is
    this.outlinePath_ += ` M ${width - 7} ${top} v 12 M ${width - 4} ${top} v 12`;
  }
  /** The right side of a board begins at the shoulder. */
  protected override drawRightSideRow_(row: Blockly.blockRendering.Row): void {
    if (!isBoard(this.block_) || row.yPos + row.height > this.info_.startY + SHOULDER.down + SHOULDER.corner) super.drawRightSideRow_(row);
  }
  override layoutField_(info: Blockly.blockRendering.Icon | Blockly.blockRendering.Field): void {
    super.layoutField_(info);
    if (Blockly.blockRendering.Types.isField(info)) drawPlate((info as Blockly.blockRendering.Field).field, info.width, info.height);
    const field = (info as Blockly.blockRendering.Field).field, root = field instanceof Blockly.FieldDropdown && field.isClickable() ? field.getSvgRoot() : null; // one that only names something has no menu
    if (!root) return;
    root.classList.toggle("la-menu", !bars);
    root.classList.remove("la-bare");
    root.querySelector(".la-corner")?.remove();
    if (bars) { root.querySelector("rect")?.setAttribute("x", "0"); return; }
    const { width: w, height: h } = info, frame = root.querySelector("rect"), framed = frame !== null, bare = bareMenu(field);
    root.classList.toggle("la-bare", bare);
    frame?.setAttribute("x", bare ? "4" : "0");
    if (bare) frame?.setAttribute("width", String(w - 8)); // still what is pressed for the menu; outside of it one takes the block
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

type Shape = ReturnType<Blockly.zelos.ConstantProvider["makeRounded"]>;
class Constants extends Z.ConstantProvider {
  override init(): void { this.fit(); super.init(); }
  override shapeFor(c: Blockly.RenderedConnection): ReturnType<Blockly.zelos.ConstantProvider["shapeFor"]> {
    if (c.type !== Blockly.ConnectionType.INPUT_VALUE && c.type !== Blockly.ConnectionType.OUTPUT_VALUE) return super.shapeFor(c);
    return this.shapeOf(c.getCheck() ?? c.targetConnection?.getCheck() ?? []);
  }
  shapeOf(checks: readonly string[]): Shape {
    return (checks.map((q) => SHAPE_OF[q]).find(Boolean) ?? OTHERWISE) === "pointed" ? this.HEXAGONAL! : this.ROUNDED!;
  }
  private capped<T>(cap: number, make: () => T): T {
    const was = this.MAX_DYNAMIC_CONNECTION_SHAPE_WIDTH;
    if (!bars) this.MAX_DYNAMIC_CONNECTION_SHAPE_WIDTH = cap;
    try { return make(); } finally { this.MAX_DYNAMIC_CONNECTION_SHAPE_WIDTH = was; }
  }
  protected override makeHexagonal(): Shape { return this.capped(ENDS.pointed.cap, () => super.makeHexagonal()); }
  protected override makeRounded(): Shape { return this.capped(ENDS.round.cap, () => super.makeRounded()); }
  /** The measures for with or without bars. */
  fit(): void {
    const m = bars ? SCRATCH : PLAIN;
    this.STATEMENT_INPUT_PADDING_LEFT = bars ? SCRATCH.indent : indent * CHARACTER;
    this.NOTCH_OFFSET_LEFT = m.notch;
    this.NOTCH_WIDTH = m.notchWidth;
    this.FIELD_DROPDOWN_SVG_ARROW_PADDING = m.arrow - this.FIELD_DROPDOWN_SVG_ARROW_SIZE;
    this.NOTCH = this.makeNotch();
    this.HEXAGONAL = this.makeHexagonal();
    this.ROUNDED = this.makeRounded();
    this.MIN_BLOCK_WIDTH = bars ? 8 : FINGER;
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

/** The outline of a value of this kind, for what only looks like a block. */
export function outlineOf(checks: readonly string[], field: Blockly.Field, w: number, h: number): string {
  const s = (field.getConstants() as Constants).shapeOf(checks) as unknown as Record<"width" | "pathRightDown" | "pathUp", (h: number) => number | string>, end = Number(s.width(h));
  return `M ${end} 0 H ${w - end} ${s.pathRightDown(h)} H ${end} ${s.pathUp(h)} Z`;
}

/** With or without the bar that closes a loop or an if, and how far its inside is moved in. Before the workspace is made: how it starts. No block moves away for it. */
export function setLook(look: Look, ws?: Blockly.WorkspaceSvg): void {
  if (ws && look.bars === bars && (bars || look.indent === indent)) return;
  ({ bars, indent } = look);
  document.documentElement.classList.toggle("la-compact", !bars);
  if (!ws) return;
  const palette = ws.getFlyout()?.getWorkspace(); // it keeps its blocks and uses them again
  for (const w of palette ? [ws, palette] : [ws]) {
    (w.getRenderer().getConstants() as Constants).fit();
    for (const b of w.getAllBlocks(false)) for (const f of b.getFields()) f.forceRerender();
    for (const top of w.getTopBlocks(false)) redraw(top);
  }
  refreshPalette(ws); // lays the palette out for the new sizes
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
