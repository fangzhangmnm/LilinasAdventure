// Blocks side by side, as short statements share a line in Python: if pressed("a"): moveX(-5); face(270). A plain block can stand
// to the right of the one before it, on the same line, as well as under it. What runs next is still "the next block".
// A block with a mouth can hold what is in it in two ways: under its head, as ever, or to the right of its head. What stands there
// is one line of plain blocks, all of it inside, and there is no mouth then: the colour of the block goes round what it holds.
// Each mouth of if / else is one or the other by itself. What comes after such a block starts a new line.
// So whatever stands to the right of something never goes on downwards, and a block with a mouth always starts a line.
// A line is as tall as its tallest block, all tops level, and the others are stretched to that, so that there are no holes.
// Knows Blockly and nothing about sprites or stages, so that it can serve another editor as it is:
//   letSideBySide(types) once the blocks are defined, a renderer that is LinesRenderer or extends it, and LinesChecker and LinesPreviewer as the plugins of the
//   workspace (or what extends them). A drag strategy of a block's own extends LinesDrag. Whoever takes blocks out of a stack or copies them without Blockly's own
//   hands calls takePlace and standAlone.
// A block that is itself written on several lines (param-lines.ts) has a line to itself.
// Saved in extraState: { sameLine: true } on the block that stands to the right of another one, or of the head it is in: then all
// that are in that mouth have it. On the first block of a stack, on a block with a mouth or on several lines, and right after one, it means nothing.
// Nothing of Blockly's own is changed: each block of these types gets members, connections and a drag strategy of its own when it is made (`members`), through
// mixin(), makeConnection_() and setDragStrategy(). Five methods and two fields that LinesDrag goes by are private in Blockly's strategy (`Inside`): look at them
// again when Blockly is upgraded; a missing method stops the page at once. Written against 13.5.1, left to right only.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { nameOf, startsRow, tall } from "./param-lines.ts";

type Block = Blockly.BlockSvg & { sameLine?: boolean };
type Conn = Blockly.RenderedConnection;
type Side = "right" | "below";
export interface Candidate { local: Conn; neighbour: Conn; distance: number; side?: Side; /** From here to there, once the hand has moved by `delta`. */ gap?: (delta: Point) => number }
interface Point { x: number; y: number }

const isNext = (c: Conn): boolean => c === c.getSourceBlock().nextConnection;
const nextOf = (b: Blockly.Block): Block | null => b.getNextBlock() as Block | null;
/** The block that `b` comes after. Not the one whose mouth it is in. */
function before(b: Block): Block | null {
  const p = b.previousConnection?.targetBlock() as Block | null | undefined;
  return p && p.nextConnection?.targetConnection === b.previousConnection ? p : null;
}

/** What is being shown while blocks are dragged, one for each that hangs by itself: where it would go, before it does. */
interface Preview { local: Conn; at: Conn; side: Side }
const previews = new Set<Preview>();
/** For as long as this is set, everything is taken as it is, without what is being shown. */
let asItIs = false;
function previewOf(c: Conn | null | undefined): Preview | null { if (!asItIs) for (const p of previews) if (p.at === c || p.local === c) return p; return null; }

const mouthsOf = (b: Blockly.Block): Blockly.Input[] => b.inputList.filter((i) => i.type === Blockly.inputs.inputTypes.STATEMENT);
const connOf = (mouth: Blockly.Input): Conn => mouth.connection as Conn;
const firstIn = (mouth: Blockly.Input): Block | null => connOf(mouth).targetBlock() as Block | null;
/** Can share a line: no mouth, and nothing on it is written on several lines (param-lines.ts). */
const low = (b: Block): boolean => !b.statementInputCount && !tall(b);
/** One line of plain blocks, or it could be. */
function plain(b: Block | null): boolean { for (; b; b = nextOf(b)) if (!low(b)) return false; return true; }
/** Whether a mouth holds what is in it to the right of its head. */
function isBeside(mouth: Blockly.Input): boolean {
  const p = previewOf(connOf(mouth));
  if (p) return p.side === "right";
  const first = firstIn(mouth);
  for (let b = first; b; b = nextOf(b)) if (!b.sameLine) return false;
  return first !== null && plain(first);
}
/** The mouth `b` is the first in. */
const mouthOver = (b: Block): Blockly.Input | null => b.previousConnection?.targetConnection?.getParentInput() ?? null;

/** Whether `b` stands to the right of the one before it. */
function onSameLine(b: Block): boolean {
  const shown = previewOf(b.previousConnection as Conn | null);
  if (shown && shown.local === b.previousConnection && shown.local.targetConnection === shown.at && isNext(shown.at)) return shown.side === "right";
  const p = b.sameLine ? before(b) : null;
  return p !== null && low(p) && low(b);
}
/** Whether `b` is in the line to the right of a head. */
function inside(b: Block): boolean {
  for (let p; b.sameLine && (p = before(b)); ) b = p;
  const m = mouthOver(b);
  return m !== null && isBeside(m);
}
/** Whether `b` stands to the right of anything: another block, or the head of the one it is in. */
const toTheRight = (b: Block): boolean => { const m = mouthOver(b); return m ? isBeside(m) : onSameLine(b); };

// ---- where everything goes -------------------------------------------------------------------------------

/** What drawing a block found out: how tall it is without the tab under it, where its top edge is (lower under a hat), and for each mouth where the first block to the right of its head goes. */
const drawn = new WeakMap<Blockly.Block, { body: number; top: number; heads: Map<Conn, Point> }>();
const bodyOf = (b: Block): number => drawn.get(b)?.body ?? b.height;
const topOf = (b: Block): number => drawn.get(b)?.top ?? 0;
const notchHeight = (b: Block): number => b.workspace.getRenderer().getConstants().NOTCH_HEIGHT;

/** The outline that stands where a dragged block would go, at `c`. */
function markerAt(c: Conn | null): { side: Side; width: number; height: number } | null {
  const preview = previewOf(c), size = c?.getInsertionMarker()?.getHeightWidth();
  if (!size || preview?.at !== c) return null;
  const from = preview.local.getSourceBlock() as Block, tab = preview.side === "below" && from.nextConnection ? notchHeight(from) : 0;
  return { side: preview.side, width: size.width, height: size.height - tab };
}
const markerAfter = (b: Block): ReturnType<typeof markerAt> => markerAt(b.nextConnection as Conn | null);

export interface Line { start: Block; end: Block; width: number; height: number; /** The same, without an outline after the last block. */ own: { width: number; height: number }; endX: number }
/** The line that starts with `start`. */
function lineFrom(start: Block): Line {
  const top = topOf(start);
  let x = 0, height = 0;
  for (let b = start; ; ) {
    const endX = x;
    height = Math.max(height, (b === start ? 0 : top) + bodyOf(b));
    x += b.width;
    const own = { width: x, height }, m = markerAfter(b);
    if (m?.side === "right") { x += m.width; height = Math.max(height, top + m.height); }
    const n = nextOf(b);
    if (!n || !onSameLine(n)) return { start, end: b, width: x, height, own, endX };
    b = n;
  }
}
export function lineOf(b: Block): Line {
  for (let p; onSameLine(b) && (p = before(b)); ) b = p;
  return lineFrom(b);
}

/** Where the top left corner of a block after `b` goes, seen from the one of `b`. `l`: the line of `b`, whose last it is. */
const rightOf = (b: Block): Point => ({ x: b.width, y: before(b) && onSameLine(b) ? 0 : topOf(b) });
const below = (l: Line, height: number): Point => ({ x: -l.endX, y: height - (l.end === l.start ? 0 : topOf(l.start)) });

/** The corner of a block, as its connections know it: they are kept up to date, and asking the page is slow. */
const cornerOf = (b: Block): Point => { const c = (b.previousConnection ?? b.nextConnection) as Conn; return { x: c.x - c.getOffsetInBlock().x, y: c.y - c.getOffsetInBlock().y }; };
const plus = (p: Point, q: Point): Point => ({ x: p.x + q.x, y: p.y + q.y });
const notchX = (b: Block): number => b.workspace.getRenderer().getConstants().NOTCH_OFFSET_LEFT;

/** Puts the connection under `b`, and what hangs on it, in place. */
function settle(b: Block): void {
  const next = b.nextConnection as Conn, n = nextOf(b), m = markerAfter(b);
  let at: Point, go: Point;
  if (n && onSameLine(n)) {
    at = rightOf(b);
    go = { x: at.x + (m?.width ?? 0), y: at.y };
  } else {
    const l = lineOf(b);
    at = below(l, l.own.height);
    go = below(l, l.height + (m?.side === "below" ? m.height : 0));
  }
  next.setOffsetInBlock(at.x + notchX(b), at.y);
  n?.translate(go.x, go.y);
}

/** How much room `b` takes together with everything after it. */
function stackSize(b: Block): { width: number; height: number } {
  let width = 0, height = 0;
  for (let start: Block | null = b; start; ) {
    const l = lineFrom(start), m = markerAfter(l.end);
    width = Math.max(width, l.width);
    height += l.height;
    if (m?.side === "below") { width = Math.max(width, m.width); height += m.height; }
    start = nextOf(l.end);
    if (!start && l.end.nextConnection) height += notchHeight(b);
  }
  return { width, height };
}
/** How much room there has to be to the right of the head of `mouth`. */
function besideSize(mouth: Blockly.Input): { width: number; height: number } {
  const b = firstIn(mouth), m = markerAt(connOf(mouth)), s = b ? lineFrom(b) : { width: 0, height: 0 };
  return { width: s.width + (m?.width ?? 0), height: Math.max(s.height, m?.height ?? 0) };
}

// ---- how a block is drawn --------------------------------------------------------------------------------

/** Being drawn once more, to fill its line. */
let filling: { block: Block; height: number } | null = null;
/** The first block of a line is drawn last, and only now it is known how tall the line is. Those with something taller to their right have seen it; the others come down here. */
function fill(start: Block): void {
  const top = topOf(start), { height } = lineFrom(start);
  for (let b = nextOf(start); b && onSameLine(b); b = nextOf(b)) {
    if (top + bodyOf(b) >= height - 0.5 || filling) continue;
    filling = { block: b, height: height - top };
    try { b.workspace.getRenderer().render(b); } finally { filling = null; }
    if (b.nextConnection) settle(b);
  }
}

const linedUp = new Set<string>();
/** Blocks with several mouths, each with a head of the same make: what is on the heads stands in columns. */
export function letLineUp(types: Iterable<string>): void { for (const type of types) linedUp.add(type); }

/** How much of a block shows over what stands to the right of its head, and under it and behind it if `closed`. */
const RIM = 8;

export class LinesInfo extends Blockly.zelos.RenderInfo {
  /** Where the first block to the right of each head goes. */
  heads = new Map<Conn, Point>();
  /** Rows that hold a mouth to the right of what is written in them, and the room kept there. */
  private beside: Map<Blockly.blockRendering.Row, { mouth: Blockly.Input; room: Blockly.blockRendering.InRowSpacer }> | undefined;

  /** Whether its colour goes all the way round what stands to the right of its head, or only over it. */
  protected get closed(): boolean { return true; }
  /** What is in its last mouth hangs under the head, so that the end of it is the end of the block. */
  get openBelow(): boolean { const last = this.block_.inputList.at(-1); return last?.type === Blockly.inputs.inputTypes.STATEMENT && !isBeside(last); }

  /** A straight edge where a notch would be. */
  private flatten(c: Blockly.blockRendering.Connection | null): void {
    if (c) c.shape = { ...c.shape, height: 0, pathLeft: ` h ${c.width} `, pathRight: ` h ${-c.width} ` } as unknown as typeof c.shape;
  }
  protected override populateTopRow_(): void {
    super.populateTopRow_();
    if (toTheRight(this.block_)) this.flatten(this.topRow.connection);
  }
  /** Only the first block of a line has a tab: that is what the next line hangs on. */
  protected override populateBottomRow_(): void {
    super.populateBottomRow_();
    const c = this.bottomRow.connection, b = this.block_;
    if (b.statementInputCount && !this.openBelow) this.bottomRow.minHeight = this.constants_.BOTTOM_ROW_MIN_HEIGHT;
    if (!c || b.outputConnection || (!onSameLine(b) && lineFrom(b).end.nextConnection && !inside(b))) return;
    this.flatten(c);
    c.height = 0;
  }
  override shouldStartNewRow_(now: Blockly.Input, last: Blockly.Input): boolean {
    if (last && startsRow(now)) return true;
    return !(now.type === Blockly.inputs.inputTypes.STATEMENT && isBeside(now)) && super.shouldStartNewRow_(now, last);
  }
  /** A line that a parameter starts is moved in as far as what is in a mouth; or it stands under the first named one that is still beside the words of the block. */
  override createRows_(): void {
    super.createRows_();
    for (const row of this.inputRows.slice(1)) {
      const first = row.elements[0];
      if (first && Blockly.blockRendering.Types.isField(first) && startsRow((first as Blockly.blockRendering.Field).parentInput)) row.elements.unshift(new Blockly.blockRendering.InRowSpacer(this.constants_, this.constants_.STATEMENT_INPUT_PADDING_LEFT));
    }
  }
  /** The heads of its mouths in columns: words, value, and what stands last. A head without a value leaves that column empty. What is to the right of a head begins after the last column. */
  private lineUp(): void {
    const { Types } = Blockly.blockRendering, columns: { row: Blockly.blockRendering.Row; at: number }[][] = [[], [], []];
    for (const row of this.inputRows) {
      const on = row.elements.flatMap((e, at) => (Types.isSpacer(e) ? [] : [at]));
      if (row.hasStatement || !on.length || !Types.isField(row.elements[on[0]!]!)) continue;
      columns[0]!.push({ row, at: on[0]! });
      if (on.length === 3) columns[1]!.push({ row, at: on[1]! });
      if (on.length > 1) columns[2]!.push({ row, at: on.at(-1)! });
    }
    const left = ({ row, at }: { row: Blockly.blockRendering.Row; at: number }): number => row.elements.slice(0, at).reduce((x, e) => x + e.width, 0);
    for (const column of columns.slice(1)) {
      const furthest = Math.max(...column.map(left));
      for (const c of column) c.row.elements[c.at - 1]!.width += furthest - left(c);
    }
  }
  /** A line with only words on it, between two mouths, is made lower than the others. Not where they are heads of the same make. */
  protected override finalizeVerticalAlignment_(): void {
    const c = this.constants_, plain = linedUp.has(this.block_.type) ? this.inputRows.filter((r) => !r.hasStatement).map((row) => ({ row, height: row.height })) : [];
    super.finalizeVerticalAlignment_();
    for (const { row, height } of plain) {
      if (row.height === height) continue;
      const at = this.rows.indexOf(row);
      row.height = c.FIELD_BORDER_RECT_HEIGHT;
      for (const gap of [this.rows[at - 1]!, this.rows[at + 1]!]) gap.height += c.SMALL_PADDING;
    }
  }
  /** Whether a socket under a mouth is moved in, out of the way of the notch above it. */
  protected get clearsNotch(): boolean { return true; }
  protected override adjustXPosition_(): void {
    const under = this.clearsNotch ? [] : this.rows.filter((_, i) => i > 2 && (this.rows[i - 1] as Blockly.blockRendering.SpacerRow).followsStatement).flatMap((r) => r.elements.map((e) => ({ e, width: e.width })));
    super.adjustXPosition_();
    for (const { e, width } of under) e.width = width;
    if (linedUp.has(this.block_.type)) this.lineUp();
    const T = Blockly.blockRendering.Types, sum = (es: { width: number }[]): number => es.reduce((x, e) => x + e.width, 0);
    const column: { row: Blockly.blockRendering.Row; at: number }[] = [];
    for (const [i, row] of this.inputRows.entries()) {
      const at = row.elements.findIndex((e) => { const f = T.isField(e) ? (e as Blockly.blockRendering.Field) : null; return !!f && nameOf(f.parentInput) === f.field && (!i || startsRow(f.parentInput)); });
      if (at >= 0) column.push({ row, at });
    }
    const [top] = column, wide = Math.max(...column.map(({ row, at }) => row.elements[at]!.width));
    if (!top || column.length < 2) return;
    if (top.row === this.inputRows[0]) for (const { row, at } of column.slice(1)) row.elements[at - 2]!.width += sum(top.row.elements.slice(0, top.at)) - sum(row.elements.slice(0, at));
    for (const { row, at } of column) row.elements[at + 1]!.width += wide - row.elements[at]!.width; // the sockets as well
  }
  override getInRowSpacing_(prev: Blockly.blockRendering.Measurable | null, next: Blockly.blockRendering.Measurable | null): number {
    if (!next && !this.closed && prev && [...this.beside?.values() ?? []].some((q) => q.room === prev)) return 0;
    return super.getInRowSpacing_(prev, next);
  }
  override addInput_(input: Blockly.Input, row: Blockly.blockRendering.Row): void {
    if (input.type !== Blockly.inputs.inputTypes.STATEMENT || !isBeside(input)) { super.addInput_(input, row); return; }
    const room = new Blockly.blockRendering.InRowSpacer(this.constants_, besideSize(input).width);
    row.elements.push(room);
    (this.beside ??= new Map()).set(row, { mouth: input, room });
  }
  override finalize_(): void {
    super.finalize_();
    const written = (row: Blockly.blockRendering.Row) => row.elements.filter((e) => !Blockly.blockRendering.Types.isSpacer(e));
    /** As high as a plain block next to these words would have to start for its own words to be level with them. */
    const level = (row: Blockly.blockRendering.Row): number => {
      const w = written(row)[0];
      return (w ? w.centerline : row.yPos + row.height / 2) - this.constants_.MIN_BLOCK_HEIGHT / 2;
    };
    /** Makes the space before row `i` that much higher. */
    const push = (i: number, more: number): void => {
      this.rows[i - 1]!.height += more;
      for (const r of this.rows.slice(i)) { r.yPos += more; for (const e of r.elements) e.centerline += more; }
      this.height += more;
      this.bottomRow.baseline += more;
    };
    /** Where that which is above ends. */
    let above = 0;
    for (let i = 0; i < this.rows.length; i++) {
      const row = this.rows[i]!, held = this.beside?.get(row);
      if (!held) {
        const open = row.hasStatement ? (row.getLastInput() as unknown as { connectionModel: Conn } | null)?.connectionModel : null, head = this.rows[i - 2];
        const end = head && written(head).at(-1);
        if (open && head && end) this.heads.set(open, { x: end.xPos + end.width + this.constants_.MEDIUM_PADDING, y: Math.max(0, level(head)) });
        if (row.hasStatement) above = row.yPos + row.height;
        continue;
      }
      if (level(row) < above + RIM) push(i, above + RIM - level(row));
      const at = { x: held.room.xPos, y: level(row) };
      this.heads.set(connOf(held.mouth), at);
      // whatever is under this row makes way for it
      const under = this.rows.slice(i + 1).find((r) => r !== this.bottomRow && !Blockly.blockRendering.Types.isSpacer(r));
      above = at.y + besideSize(held.mouth).height;
      const more = above + (this.closed ? RIM : 0) - (under ? level(under) : this.bottomRow.baseline);
      if (more > 0) push(i + 2, more);
    }
    this.stretch();
  }
  /** The line is taller than this block: it comes down as far, and leaves no hole under itself. What is written on it stays at the top. */
  private stretch(): void {
    const n = nextOf(this.block_), m = markerAfter(this.block_), gap = this.rows[this.rows.length - 2];
    const right = Math.max(filling?.block === this.block_ ? filling.height : 0, n && onSameLine(n) ? lineFrom(n).height : 0, m?.side === "right" ? m.height : 0);
    const more = this.startY + right - this.bottomRow.baseline;
    if (!right || more <= 0 || !gap) return;
    gap.height += more;
    this.bottomRow.yPos += more;
    this.height += more;
    this.bottomRow.baseline += more;
  }
}
export class LinesDrawer extends Blockly.zelos.Drawer {
  protected override recordSizeOnBlock_(): void {
    super.recordSizeOnBlock_();
    const { heads } = this.info_ as LinesInfo;
    drawn.set(this.block_, { body: this.info_.bottomRow.baseline, top: this.info_.startY, heads });
    for (const m of mouthsOf(this.block_)) {
      const at = heads.get(connOf(m));
      if (at && isBeside(m)) connOf(m).setOffsetInBlock(at.x + notchX(this.block_), at.y);
    }
  }
  protected override positionNextConnection_(): void {
    super.positionNextConnection_();
    // the last one of what is dragged, about to stand to the left of something: its outline is drawn before it is settled
    const p = previewOf(this.block_.nextConnection as Conn | null);
    if (p?.side === "right" && p.local === this.block_.nextConnection) p.local.setOffsetInBlock(this.info_.widthWithChildren + notchX(this.block_), 0);
  }
}
export class LinesRenderer extends Blockly.zelos.Renderer {
  protected override makeRenderInfo_(b: Blockly.BlockSvg): LinesInfo { return new LinesInfo(this, b); }
  protected override makeDrawer_(b: Blockly.BlockSvg, info: Blockly.blockRendering.RenderInfo): LinesDrawer { return new LinesDrawer(b, info as LinesInfo); }
}

// ---- what each block gets of its own ----------------------------------------------------------------------

type Search = Blockly.RenderedConnection["closest"];
export class LinesConnection extends Blockly.RenderedConnection {
  /** Asked for the nearest place, while there is one, instead of Blockly's list of them. */
  nearest: Search | null = null;
  override closest(...a: Parameters<Search>): ReturnType<Search> { return this.nearest ? this.nearest(...a) : super.closest(...a); }

  /** Runs for every block once it is drawn, whether anything hangs on it or not, and the first of a line is drawn last. */
  override tightenEfficiently(): void {
    const b = this.getSourceBlock() as Block, mouth = this.getParentInput();
    if (mouth && mouth.type === Blockly.inputs.inputTypes.STATEMENT && isBeside(mouth)) {
      const at = drawn.get(b)?.heads.get(this);
      if (at) firstIn(mouth)?.translate(at.x + (markerAt(this)?.width ?? 0), at.y);
      return;
    }
    if (!isNext(this) || b.outputConnection) { super.tightenEfficiently(); return; }
    settle(b);
    if (!onSameLine(b)) { fill(b); const { end } = lineFrom(b); if (end !== b && end.nextConnection) settle(end); }
  }
}

/** What moved up when a block was taken out from in front of it: back again if the drag comes to nothing. */
const movedUp = new WeakMap<Blockly.Block, Block>();
const usual = Blockly.BlockSvg.prototype;
const members: Pick<Blockly.BlockSvg, "makeConnection_" | "getHeightWidth" | "unplug" | "toCopyData"> & ThisType<Block> = {
  makeConnection_(type) { return new LinesConnection(this, type); },
  getHeightWidth() { return this.nextConnection ? stackSize(this) : usual.getHeightWidth.call(this); },
  /** Taken out of the middle: what stood to the right of it starts the line if it did. */
  unplug(heal) {
    const next = heal && this.previousConnection ? nextOf(this) : null, stays = this.previousConnection !== null && toTheRight(this);
    usual.unplug.call(this, heal);
    movedUp.delete(this);
    if (!next?.sameLine || nextOf(this) === next) return;
    movedUp.set(this, next);
    setSameLine(next, stays);
  },
  toCopyData(more) {
    const c = usual.toCopyData.call(this, more);
    if (c) standAlone(c.blockState);
    return c;
  },
};

// ---- what a block remembers ------------------------------------------------------------------------------

const extraOf = (b: Block): string => JSON.stringify(b.saveExtraState?.(true) ?? null).replace(/^null$/, "");
function setSameLine(b: Block, yes: boolean): void {
  if (!!b.sameLine === yes) return;
  const was = extraOf(b);
  b.sameLine = yes;
  Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE))(b, "mutation", null, was, extraOf(b)));
  void b.queueRender();
}
/** A block that hangs on nothing is not to the right of anything. */
function tidy(b: Block | null | undefined): void { if (b && !b.isDeadOrDying() && !b.previousConnection?.isConnected()) setSameLine(b, false); }
/** Every plain block of these types that can come after another one can also stand to the right of it. `hand`: what drags it, unless it says so itself. */
export function letSideBySide(types: Iterable<string>, hand: (b: Blockly.BlockSvg) => LinesDrag = (b) => new LinesDrag(b)): void {
  for (const type of types) {
    const def = Blockly.Blocks[type] as { init(this: Block): void }, init = def.init;
    def.init = function () {
      this.mixin(members, true); // before it makes its connections
      this.setDragStrategy(hand(this));
      init.call(this);
      if (!this.previousConnection) return;
      const { saveExtraState: save, loadExtraState: load } = this; // what the block has to remember by itself
      this.saveExtraState = (full) => {
        const own = save?.call(this, full) as object | null | undefined;
        return this.sameLine ? { ...own, sameLine: true } : own ?? null;
      };
      this.loadExtraState = (state: { sameLine?: boolean }) => {
        load?.call(this, state);
        const yes = state.sameLine === true;
        if (!!this.sameLine === yes) return;
        this.sameLine = yes;
        if (this.rendered) void this.queueRender();
      };
    };
  }
}

/** Before `gone` is taken out from in front of `next`: what stood to the right of it takes its place, at the start of a line if it was there. */
export function takePlace(next: Block, gone: Block): void { if (next.sameLine) setSameLine(next, toTheRight(gone)); }
/** `b`, or the block it is a value in, is now written on several lines: it has a line to itself, and what stood to the right of it starts the next one. */
export function ownLine(b: Blockly.BlockSvg): void {
  let s = b as Block;
  while (s.outputConnection?.targetBlock()) s = s.outputConnection.targetBlock() as Block;
  const n = nextOf(s);
  setSameLine(s, false);
  if (n) setSameLine(n, false);
}
/** A copy that starts a stack is to the right of nothing. */
export function standAlone(copy: object): void {
  const c = copy as { extraState?: { sameLine?: boolean } }, x = c.extraState;
  if (!x?.sameLine) return;
  delete x.sameLine;
  if (!Object.keys(x).length) delete c.extraState;
}

// ---- dragging: every place to the right of something -----------------------------------------------------

/** What it means to connect to `c` where Blockly itself has it. */
function plainSide(c: Conn): Side {
  if (!isNext(c)) { const m = c.getParentInput(); return m && isBeside(m) ? "right" : "below"; }
  const n = nextOf(c.getSourceBlock());
  return n && onSameLine(n) ? "right" : "below";
}
const emptyMouth = (b: Block): Conn | null => { const m = mouthsOf(b).find((i) => !firstIn(i)); return m ? connOf(m) : null; };

/** Whether the stack that starts with `f` may go to that side of `s`. */
function fits(s: Conn, f: Conn, side: Side): boolean {
  const from = s.getSourceBlock() as Block, first = f.getSourceBlock() as Block, within = isNext(s) && inside(from);
  if (side === "below") return !within;
  return within || !isNext(s) ? plain(first) : low(from) && low(first);
}
/** The side sidePlaces asks about; otherwise it is the one the connections are on now. */
let asked: Side | null = null;

type Place = Omit<Candidate, "distance"> & { gap: (delta: Point) => number };
/** The places Blockly has no connection at: to the right of the last block of a line, to the right of a head with nothing in it, and to the left of a whole stack. */
function* sidePlaces(block: Block): Generator<Place> {
  const checker = block.workspace.connectionChecker;
  const can = (a: Conn, b: Conn): boolean => { asked = "right"; try { return checker.canConnect(a, b, true, Infinity); } finally { asked = null; } };
  const start = block.previousConnection as Conn | null;
  /** How far `from`, moved by the hand, is from the line between `to` and `wide` to the right of it. */
  const far = (from: Point, to: Point, wide = 0) => (d: Point): number => {
    const x = from.x + d.x - to.x;
    return Math.hypot(x - Math.min(Math.max(x, 0), wide), from.y + d.y - to.y);
  };
  if (start) {
    const from = cornerOf(block);
    for (const b of block.workspace.getAllBlocks(false) as Block[]) {
      if (b.outputConnection || b.isShadow() || b.isInsertionMarker() || b.isDragging()) continue;
      for (const m of mouthsOf(b)) {
        const c = connOf(m), at = drawn.get(b)?.heads.get(c);
        if (at && !firstIn(m) && !isBeside(m) && can(start, c)) yield { local: start, neighbour: c, side: "right", gap: far(from, plus(cornerOf(b), at), Math.max(0, b.width - at.x)) };
      }
      const c = b.nextConnection as Conn | null;
      if (!c || b.statementInputCount || plainSide(c) === "right") continue;
      if (can(start, c)) yield { local: start, neighbour: c, side: "right", gap: far(from, plus(cornerOf(b), rightOf(b))) };
    }
  }
  const last = block.lastConnectionInStack(true)?.getSourceBlock() as Block | undefined ?? block;
  const end = last.statementInputCount ? emptyMouth(last) : last.nextConnection as Conn | null, at = end && (last.statementInputCount ? drawn.get(last)?.heads.get(end) : rightOf(last));
  if (end && at) {
    const from = plus(cornerOf(last), at);
    for (const b of block.workspace.getTopBlocks(false) as Block[]) {
      const c = b.previousConnection as Conn | null;
      if (!c || b.isDragging() || b.isInsertionMarker()) continue;
      if (can(end, c)) yield { local: end, neighbour: c, side: "right", gap: far(from, cornerOf(b)) };
    }
  }
}

// ---- values that are taller than a line --------------------------------------------------
// Blockly asks how far the middle of the left edge is from a socket. Of a block that is one line high that is where the block is. Of a tall one, a matrix or a formula of many lines, it can be far
// from both the corner that lies on the socket and the hand that is over it. So such a block goes as well into the socket that its left half covers, at any height, the one nearest to its left edge, and before that into the one the hand is over.
// Only into one that is free: what somebody put there is pushed out by the middle of the edge alone, as ever.

/** Units of the workspace. Higher than this is tall; and of a wide one no more than so much from the left covers a socket, or none could be put down among others. */
const TALL = 48, REACH = 96;
/** A socket can be wider than Blockly looks around: one with a long menu in it takes whatever block the hand is over it with. */
const WIDE = 64;
/** How large a socket is that has nothing in it: to the right of its connection, and up and down from it. How far beside it the hand still counts. */
const SOCKET = { w: 32, h: 16, beside: 6 };
interface Hole { conn: Conn; x: number; y: number; w: number; h: number }
/** The sockets that are seen and have nothing in them but what they came with. */
function* freeHoles(top: Block): Generator<Hole> {
  for (let b: Block | null = top; b; b = nextOf(b)) for (const input of b.inputList) {
    const c = input.connection as Conn | null, there = c?.targetBlock() as Block | null | undefined;
    if (!c || !input.isVisible()) continue;
    if (there && !there.isShadow()) { yield* freeHoles(there); continue; }
    if (input.type !== Blockly.inputs.inputTypes.VALUE) continue;
    const size = there?.getHeightWidth();
    yield { conn: c, x: c.x, y: c.y, w: size?.width ?? SOCKET.w, h: size ? size.height / 2 : SOCKET.h };
  }
}

/** Which connections may meet while a block is dragged. */
export class LinesChecker extends Blockly.ConnectionChecker {
  override doDragChecks(a: Conn, b: Conn, distance: number): boolean {
    if (!super.doDragChecks(a, b, distance)) return false;
    const s = a.isSuperior() ? a : b, f = s === a ? b : a;
    return s.type !== Blockly.ConnectionType.NEXT_STATEMENT || !(s instanceof LinesConnection) || fits(s, f, asked ?? plainSide(s));
  }
}

/** Blockly's strategy with what is private there and needed here. */
declare class Inside implements Blockly.IDragStrategy {
  constructor(block: Blockly.BlockSvg);
  protected block: Blockly.BlockSvg;
  protected connectionCandidate: Candidate | null;
  protected connectionPreviewer: Blockly.IConnectionPreviewer | null;
  isMovable(): boolean;
  startDrag(e?: PointerEvent | KeyboardEvent): Blockly.IDraggable;
  drag(to: Blockly.utils.Coordinate, e?: PointerEvent | KeyboardEvent): void;
  endDrag(e: PointerEvent | KeyboardEvent | undefined, how: Blockly.DragDisposition): void;
  revertDrag(): void;
  protected getTargetBlock(): Blockly.BlockSvg;
  protected positionNewBlock(from: Blockly.BlockSvg, made: Blockly.BlockSvg): void;
  protected getSearchRadius(): number;
  protected getClosestCandidate(block: Blockly.BlockSvg, by: Point): Candidate | null;
  /** Those of what is held that may meet another one. */
  protected getLocalConnections(block: Blockly.BlockSvg): Conn[];
  protected currCandidateIsBetter(now: Candidate, by: Point, other: Candidate): boolean;
  protected applyConnections(c: Candidate): void;
  /** Whether what it pushes away fits under what is held. `kind`: of the connection of what is held. */
  protected orphanCanConnectAtEnd(block: Blockly.BlockSvg, pushed: Blockly.BlockSvg, kind: number): boolean;
}
const Strategy = Blockly.dragging.BlockDragStrategy as unknown as typeof Inside;
for (const n of ["getClosestCandidate", "getLocalConnections", "currCandidateIsBetter", "applyConnections", "orphanCanConnectAtEnd", "positionNewBlock"]) if (typeof (Strategy.prototype as unknown as Record<string, unknown>)[n] !== "function") throw new Error(`block-lines: this Blockly has no ${n}`);

/** Told of a value that was pushed out of `from` by the one that was put there. */
export const dropped = { out: (_pushed: Blockly.Block, _from: Blockly.Block): void => {} };

/** What is taken of a block in the palette, by what is written of it. */
export const taken = { as: (state: Blockly.serialization.blocks.State): Blockly.serialization.blocks.State => state };

export class LinesDrag extends Strategy {
  /** As Blockly does it, but for `taken`. */
  protected override getTargetBlock(): Blockly.BlockSvg {
    const { block } = this, ws = block.workspace.targetWorkspace, state = block.isInFlyout && !block.isShadow() && ws ? Blockly.serialization.blocks.save(block.getRootBlock()) : null;
    if (!state || !ws) return super.getTargetBlock();
    const made = Blockly.serialization.blocks.append(taken.as(state), ws, { recordUndo: true }) as Blockly.BlockSvg, undo = Blockly.Events.getRecordUndo();
    Blockly.Events.setRecordUndo(false);
    try { made.render(); this.positionNewBlock(block, made); made.setDragging(true); } finally { Blockly.Events.setRecordUndo(undo); }
    return made;
  }
  /** The places to the right of something, as they were before the outline got room. */
  private places: Place[] | null = null;
  /** The free sockets, where they are while nothing makes room: read once for each drag. */
  private holes: Hole[] | null = null;
  /** The mouse or the finger, from the top left of what it holds; none when it is moved with keys. */
  private grip: Point | null = null;
  /** The side that the place found last is on. */
  get side(): Side | undefined { return this.connectionCandidate?.side; }

  override startDrag(e?: PointerEvent | KeyboardEvent): Blockly.IDraggable { this.places = this.holes = this.grip = null; return super.startDrag(e); }
  override drag(to: Blockly.utils.Coordinate, e?: PointerEvent | KeyboardEvent): void {
    const p = e instanceof PointerEvent ? Blockly.utils.svgMath.screenToWsCoordinates(this.block.workspace, new Blockly.utils.Coordinate(e.clientX, e.clientY)) : null;
    this.grip = p && { x: p.x - to.x, y: p.y - to.y };
    super.drag(to, e);
  }

  /** The free socket that a tall value covers, or that the hand is over: a tall one any, a low one a wide one. */
  private holeUnder(block: Blockly.BlockSvg, by: Point): Candidate | null {
    const { grip } = this, local = block.outputConnection as Conn, { height, width } = block.getHeightWidth();
    if (!grip) return null;
    if (!this.holes) {
      Blockly.renderManagement.triggerQueuedRenders(block.workspace); // what it was taken out of closes up first
      this.holes = (block.workspace.getTopBlocks(false) as Block[]).filter((b) => !b.isDragging() && !b.isInsertionMarker()).flatMap((b) => [...freeHoles(b)]);
    }
    const tall = height > TALL, off = local.getOffsetInBlock(), reach = Math.min(width / 2, REACH);
    const gapTo = (q: Hole) => (d: Point): number => {
      const left = local.x + d.x - off.x, top = local.y + d.y - off.y, x = left + grip.x, y = top + grip.y, { beside } = SOCKET;
      if (x >= q.x - beside && x <= q.x + q.w + beside && Math.abs(y - q.y) <= q.h + beside) return 0;
      return tall && Math.abs(left - q.x) <= reach && left <= q.x + q.w && top <= q.y + q.h && top + height >= q.y - q.h ? Math.abs(left - q.x) : Infinity;
    };
    let best: Candidate | null = null;
    for (const q of this.holes) {
      if (!tall && q.w <= WIDE) continue;
      const gap = gapTo(q), distance = gap(by);
      if (distance < (best?.distance ?? Infinity) && block.workspace.connectionChecker.canConnect(local, q.conn, true, Infinity)) best = { local, neighbour: q.conn, distance, gap };
    }
    return best;
  }

  protected override getClosestCandidate(block: Blockly.BlockSvg, by: Point): Candidate | null {
    if (block.outputConnection) { const hole = this.holeUnder(block, by), near = super.getClosestCandidate(block, by); return hole && (!near || hole.distance <= near.distance) ? hole : near; }
    const still = this.connectionPreviewer instanceof LinesPreviewer && this.connectionPreviewer.still;
    let best: Candidate | null, places: Iterable<Place>;
    asItIs = still;
    try {
      best = super.getClosestCandidate(block, by);
      if (best) best.side = plainSide(best.neighbour);
      if (still && (!this.places || !this.connectionCandidate && !previews.size)) this.places = [...sidePlaces(block)];
      places = still ? this.places! : sidePlaces(block);
    } finally { asItIs = false; }
    let radius = best?.distance ?? this.getSearchRadius();
    for (const p of places) {
      const distance = p.gap(by);
      if (distance < radius) { radius = distance; best = { ...p, distance }; }
    }
    return best;
  }
  /** Connects it there, as if it had been dragged there. */
  put(c: Candidate): void { this.applyConnections(c); }
  protected override currCandidateIsBetter(now: Candidate, by: Point, other: Candidate): boolean {
    return now.gap ? other.distance > now.gap(by) - Blockly.config.currentConnectionPreference : super.currCandidateIsBetter(now, by, other);
  }
  protected override applyConnections(c: Candidate): void {
    const { local, neighbour, side } = c, pushed = neighbour.targetBlock() as Block | null, on = local.isSuperior() ? local : neighbour;
    const first = (on === local ? neighbour : local).getSourceBlock() as Block, within = side === "right" && (!isNext(on) || inside(on.getSourceBlock() as Block));
    super.applyConnections(c);
    if (this.block.outputConnection) { if (pushed && !pushed.isDeadOrDying() && !pushed.isShadow()) dropped.out(pushed, neighbour.getSourceBlock()); return; }
    if (side) setSameLine(first, side === "right");
    if (within) for (let b: Block | null = first; b; b = nextOf(b)) setSameLine(b, true); // a stack becomes one line
    tidy(this.block);
    if (!pushed?.previousConnection) return;
    tidy(pushed);
    const p = before(pushed);
    if (p && !low(p)) setSameLine(pushed, false);
  }
  override endDrag(e: PointerEvent | KeyboardEvent | undefined, how: Blockly.DragDisposition): void {
    const alone = !this.connectionCandidate;
    super.endDrag(e, how);
    if (alone && how !== Blockly.DragDisposition.DELETE) tidy(this.block);
  }
  override revertDrag(): void {
    super.revertDrag();
    const next = movedUp.get(this.block);
    if (next && nextOf(this.block) === next) setSameLine(next, true);
  }
}

/** Tells the drawing which side what is held would be on, and that the same two connections on the other side are something else. */
export class LinesPreviewer extends Blockly.InsertionMarkerPreviewer {
  /** The hand is measured from where everything was before the outline got room; or from where it is now. */
  readonly still: boolean = false;
  private readonly held: Blockly.BlockSvg;
  private now: Preview | null = null;
  private showing = false;
  constructor(held: Blockly.BlockSvg) { super(held); this.held = held; }

  override previewConnection(local: Conn, at: Conn): void {
    const hand = this.held.getDragStrategy(), side = (hand instanceof LinesDrag ? hand.side : null) ?? plainSide(at), { now } = this;
    if (now && now.local === local && now.at === at && now.side === side) return;
    this.hidePreview();
    previews.add(this.now = { local, at, side });
    const b = at.getSourceBlock() as Block;
    if (side === "right" && at.getParentInput()) b.render(); // its mouth closes: that moves the place
    else if (side === "right" && isNext(at)) { const r = rightOf(b); at.setOffsetInBlock(r.x + notchX(b), r.y); }
    this.showing = true;
    try { super.previewConnection(local, at); } finally { this.showing = false; }
    if (side === "right") for (const c of [local, at]) c.unhighlight(); // it lights up the edge under or over the block, and that is not where this goes
  }
  override hidePreview(): void {
    if (!this.showing && this.now) { previews.delete(this.now); this.now = null; }
    super.hidePreview();
  }
}

Blockly.InsertionMarkerPreviewer.useFastInsertionMarkers = true; // what the built-in renderers do
