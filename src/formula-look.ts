// How values are written inside a formula block: a fraction stands over a line, a power is raised, a root has its bar. They are the same blocks as outside,
// with the same sockets, and each keeps its own outline, so nothing needs brackets. A block that is not listed here is written as it is anywhere else.
// Every value in there has an axis, the height the line of a fraction is at; what stands side by side has its axes level.
// Works on what Blockly has measured (block-look.ts asks for it); knows types of blocks and nothing about what they do.
// created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { FORMULA } from "./project.ts";

type Info = Blockly.blockRendering.RenderInfo;
type Input = Blockly.blockRendering.InlineInput;
type Word = Blockly.blockRendering.Field;
const Types = Blockly.blockRendering.Types;

const drawn = new WeakMap<Blockly.Block, boolean>();
function within(b: Blockly.Block): boolean {
  for (let p: Blockly.Block | null = b; p?.outputConnection; p = p.outputConnection.targetBlock()) if (p.type === FORMULA) return true;
  return false;
}
/** Whether it is a formula or in one. What the hand holds stays as it was drawn until it is put down. */
export function onPaper(b: Blockly.BlockSvg): boolean {
  const was = drawn.get(b), now = was !== undefined && b.getRootBlock().isDragging() ? was : within(b);
  drawn.set(b, now);
  return now;
}
/** Whether it, or something in it, went into a formula or came out of one since it was drawn. */
export const misdrawn = (b: Blockly.BlockSvg): boolean => !b.getRootBlock().isDragging() && b.getDescendants(false).some((d) => drawn.has(d) && drawn.get(d) !== within(d));

/** What is drawn on a block besides its words and sockets. */
export interface Signs {
  lines: string;
  letters: { text: string; x: number; y: number }[];
  /** Words that are not shown, because the signs say it. */
  silent: Set<Blockly.Field>;
  /** The word that opens the list of what can stand here instead: only its arrow is there. */
  arrow: Blockly.Field | null;
}

/** From its axis up and down; `put` says where its left end and its axis are. */
interface Box { w: number; up: number; down: number; put: (x: number, axis: number) => void }
const axes = new WeakMap<Blockly.Block, number>();
/** Units of the workspace: at the ends of a block, above and below what is in it, between two things, the arrow, half of the least height of a block. */
const END = 7, EDGE = 4, GAP = 4, ARROW = 14, HALF = 20;
const LETTER = 18;
const LETTERS = `${LETTER}px Georgia, "Times New Roman", serif`;
let pen: CanvasRenderingContext2D | null = null;
function wide(text: string): number { pen ??= document.createElement("canvas").getContext("2d")!; pen.font = LETTERS; return pen.measureText(text).width; }

const row = (...all: Box[]): Box => ({
  w: all.reduce((w, b) => w + b.w, GAP * (all.length - 1)), up: Math.max(...all.map((b) => b.up)), down: Math.max(...all.map((b) => b.down)),
  put: (x, axis) => { for (const b of all) { b.put(x, axis); x += b.w + GAP; } },
});
/** Its axis is so much below that of the whole. */
const lowered = (b: Box, by: number): Box => ({ w: b.w, up: Math.max(0, b.up - by), down: Math.max(0, b.down + by), put: (x, axis) => b.put(x, axis + by) });

/** What a block is made of, by name, and what can be drawn between it. */
class Parts {
  readonly signs: Signs = { lines: "", letters: [], silent: new Set(), arrow: null };
  private readonly inputs = new Map<string, Input>();
  private readonly words = new Map<string, Word>();
  constructor(info: Info) {
    for (const e of info.inputRows.flatMap((r) => r.elements)) {
      if (Types.isInlineInput(e)) this.inputs.set((e as Input).input.name, e as Input);
      else if (Types.isField(e)) { const f = (e as Word).field; this.signs.silent.add(f); if (f.name) this.words.set(f.name, e as Word); }
    }
  }
  has(name: string): boolean { return this.inputs.has(name); }
  in(name: string): Box { return boxOf(this.inputs.get(name)!); }
  word(name: string): Box { const e = this.words.get(name)!; this.signs.silent.delete(e.field); return boxOf(e); }
  /** With the arrow after it, where the block has others that can take its place. */
  withArrow(b: Box): Box {
    const e = this.words.get("SWAP"), block = e?.field.getSourceBlock();
    if (!e || block?.isInFlyout) return b;
    return row(b, { w: ARROW, up: 0, down: 0, put: (x, axis) => { this.signs.arrow = e.field; e.xPos = x; e.centerline = axis; } });
  }
  line(d: string): void { this.signs.lines += `${d} `; }
  sign(w: number, up: number, down: number, d: string): Box { return { w, up, down, put: (x, axis) => this.line(`M ${x} ${axis} ${d}`) }; }
  text(text: string): Box { return { w: wide(text), up: 10, down: 10, put: (x, axis) => { this.signs.letters.push({ text, x, y: axis }); } }; }
  letter(name: string): string { return this.words.get(name)!.field.getText(); }
}
function boxOf(e: Input | Word): Box {
  const child = Types.isInlineInput(e) ? (e as Input).connectedBlock : null, up = (child && axes.get(child)) ?? e.height / 2;
  return { w: e.width, up, down: e.height - up, put: (x, axis) => { e.xPos = x; e.centerline = axis - up + e.height / 2; } };
}

/** One over the other, with a line between them. */
function over(p: Parts, top: Box, bottom: Box): Box {
  const w = Math.max(top.w, bottom.w) + 8, off = 4;
  return {
    w, up: top.up + top.down + off, down: bottom.up + bottom.down + off,
    put: (x, axis) => { top.put(x + (w - top.w) / 2, axis - off - top.down); bottom.put(x + (w - bottom.w) / 2, axis + off + bottom.up); p.line(`M ${x} ${axis} h ${w}`); },
  };
}
/** Upright lines at both ends of it. `foot`: they turn in at the bottom; `head`: at the top. */
function between(p: Parts, b: Box, foot: boolean, head: boolean): Box {
  const w = b.w + 16, up = b.up + 2, down = b.down + 2;
  const side = (x: number, axis: number, turn: number): string => `M ${x + (head ? turn : 0)} ${axis - up} ${head ? `h ${-turn}` : ""} v ${up + down} ${foot ? `h ${turn}` : ""}`;
  return { w, up: up + 1, down: down + 1, put: (x, axis) => { b.put(x + 8, axis); p.line(side(x + 2, axis, 5)); p.line(side(x + w - 2, axis, -5)); } };
}
function root(p: Parts, b: Box, degree: Box | null): Box {
  const from = degree ? Math.max(0, degree.w - 7) : 0, w = from + 18 + b.w + 4, bar = b.up + 4;
  return {
    w, up: Math.max(bar + 1, degree ? degree.up + degree.down : 0), down: b.down + 2,
    put: (x, axis) => {
      degree?.put(x, axis - degree.down); b.put(x + from + 18, axis);
      p.line(`M ${x + from} ${axis + 5} l 4 -3 L ${x + from + 9} ${axis + b.down} L ${x + from + 16} ${axis - bar} H ${x + w}`);
    },
  };
}
/** A big sign with one thing over it and another one under it. */
function limits(sign: Box, top: Box, bottom: Box): Box {
  const w = Math.max(sign.w, top.w, bottom.w), gap = 3, mid = (b: Box, x: number): number => x + (w - b.w) / 2;
  return {
    w, up: sign.up + gap + top.up + top.down, down: sign.down + gap + bottom.up + bottom.down,
    put: (x, axis) => { sign.put(mid(sign, x), axis); top.put(mid(top, x), axis - sign.up - gap - top.down); bottom.put(mid(bottom, x), axis + sign.down + gap + bottom.up); },
  };
}
const SUM = "m 24 -10 v -6 h -24 l 13 16 l -13 16 h 24 v -6", PRODUCT = "m 0 -16 h 26 m -22 0 v 32 m 18 0 v -32";
const INTEGRAL = "m 20 -20 c -1 -8 -8 -8 -10 1 l -4 38 c -2 9 -7 9 -8 1";
/** To the right of a sign, one up and one down. */
function upAndDown(sign: Box, top: Box, bottom: Box): Box {
  return {
    w: sign.w + Math.max(top.w + 4, bottom.w), up: Math.max(sign.up, top.up + top.down + 3), down: Math.max(sign.down, bottom.up + bottom.down + 3),
    put: (x, axis) => { sign.put(x, axis); top.put(x + sign.w + 4, axis - 3 - top.down); bottom.put(x + sign.w, axis + 3 + bottom.up); },
  };
}
const series = (sign: string, w: number) => (p: Parts): Box => row(limits(p.sign(w, 17, 17, sign), p.in("TO"), row(p.word("INDEX"), p.text("="), p.in("FROM"))), p.in("EACH"));

const WRITTEN: Readonly<Record<string, (p: Parts) => Box>> = {
  op_divide: (p) => over(p, p.in("A"), p.in("B")),
  op_power: (p) => { const base = p.in("A"), exponent = p.in("B"); return row(base, lowered(exponent, -(Math.max(4, base.up - 12) + exponent.down))); },
  op_sqrt: (p) => root(p, p.in("A"), null),
  op_root: (p) => root(p, p.in("A"), p.in("B")),
  op_abs: (p) => between(p, p.in("A"), false, false),
  op_floor: (p) => between(p, p.in("A"), true, false),
  op_ceil: (p) => between(p, p.in("A"), false, true),
  op_log: (p) => { const base = p.in("A"); return row(p.text("log"), lowered(base, base.up), p.in("B")); },
  op_sum: series(SUM, 25), op_product: series(PRODUCT, 26),
  op_integral: (p) => row(upAndDown(p.sign(20, 28, 28, INTEGRAL), p.in("TO"), p.in("FROM")), p.in("EACH"), p.text("d"), p.word("INDEX")),
  op_derivative: (p) => { const at = p.in("AT"), each = p.in("EACH"), h = Math.max(24, each.up), low = Math.max(24, each.down); return row(over(p, p.text("d"), row(p.text("d"), p.word("INDEX"))), each, p.sign(2, h, low, `m 1 ${-h} v ${h + low}`), lowered(row(p.text(`${p.letter("INDEX")} =`.trim()), at), Math.max(at.up, 10))); },
};

/** Its height is this now, and its first line has its axis there. */
function finish(info: Info, height: number, axis: number): void {
  const out = info.outputConnection!, side = (info as Blockly.zelos.RenderInfo).rightSide;
  info.height = height;
  info.bottomRow.baseline = height;
  info.bottomRow.yPos = height - info.bottomRow.height;
  out.height = height;
  out.connectionOffsetY = height / 2;
  if (side) { side.height = height; side.centerline = height / 2; }
  axes.set((info as unknown as { block_: Blockly.BlockSvg }).block_, axis);
}

/** After Blockly has laid it out as words side by side: where everything goes instead. Null: there are no signs on it, and only the axes may have been levelled. */
export function typeset(info: Info, type: string): Signs | null {
  const written = info.outputConnection && WRITTEN[type];
  if (written) {
    const p = new Parts(info), box = p.withArrow(written(p)), up = Math.max(HALF, box.up + EDGE), down = Math.max(HALF, box.down + EDGE), w = box.w + 2 * END;
    box.put(END, up);
    info.width = info.widthWithChildren = w;
    for (const r of [info.topRow, info.bottomRow]) { r.xPos = info.startX; r.width = r.widthWithConnectedBlocks = w - 2 * info.startX; }
    finish(info, up + down, up);
    return p.signs;
  }
  let more = 0, first: number | null = null;
  for (const r of info.rows) {
    r.yPos += more;
    const on = r.elements.filter((e) => Types.isInlineInput(e) || Types.isField(e)) as (Input | Word)[], boxes = on.map(boxOf), up = Math.max(0, ...boxes.map((b) => b.up)), down = Math.max(0, ...boxes.map((b) => b.down));
    if (!on.length) { for (const e of r.elements) e.centerline += more; continue; }
    const height = Math.max(r.height, up + down), axis = r.yPos + (height - up - down) / 2 + up;
    for (const [i, e] of on.entries()) boxes[i]!.put(e.xPos, axis);
    more += height - r.height;
    r.height = height;
    first ??= axis;
  }
  if (info.outputConnection) finish(info, info.height + more, first ?? info.height / 2);
  return null;
}
