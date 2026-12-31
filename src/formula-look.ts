// How values are written inside a formula block: as LaTeX would print them, and as small. A fraction stands over a line, a power is raised, a root has its bar; numbers and names are
// letters on the paper, without frames. They are the same blocks as outside, with the same sockets. Since no outline is seen, brackets are put where the order needs them.
// A finger takes hold of a value by its sign: the line of a fraction, the plus of a sum, a bracket. Everything there belongs to the block it stands for.
// Every value in there has an axis, the height the line of a fraction is at; what stands side by side has its axes level.
// Works on what Blockly has measured (block-look.ts asks for it); knows types of blocks and nothing about what they do.
// created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { ASKS, FAMILY, FLAT, HOLDS, INTEGRAL, LETTER, LINE, PAD, EDGE, PRODUCT, SIGN, SMALL, SUM, WORD } from "./formula-rules.ts";
import { FORMULA } from "./project.ts";

type Info = Blockly.blockRendering.RenderInfo;
type Input = Blockly.blockRendering.InlineInput;
type Word = Blockly.blockRendering.Field;
const Types = Blockly.blockRendering.Types;

// ---- brackets --------------------------------------------------
function bracketed(b: Blockly.Block, parent: Blockly.Block, input: string): boolean {
  if (parent.type === FORMULA || b.type === FORMULA) return false;
  const number = b.type === "la_number" ? String(b.getFieldValue("NUM")) : null, signed = number !== null && /^[-−]/.test(number), leaf = !b.inputList.some((i) => i.connection);
  const holds = number !== null ? (signed ? 2 : number.includes("/") ? 5 : 9) : leaf ? 9 : HOLDS[b.type] ?? 4;
  const asks = WRITTEN[parent.type] || ASKS[parent.type] ? ASKS[parent.type]?.[input] ?? 0 : 5; // words around it: anything but the plainest is put in brackets
  return holds < asks || holds === 2 && (signed || b.type === "op_negate") && input === "B" && (parent.type === "op_add" || parent.type === "op_subtract"); // no two signs in a row
}

// ---- where a block is --------------------------------------------------
/** Zero outside of a formula; else a sum of these. */
const IN = 1, SCRIPT = 2, BRACKETS = 4;
const drawn = new WeakMap<Blockly.Block, number>();
function within(b: Blockly.Block): number {
  let at = 0, small = 0;
  for (let q: Blockly.Block | null = b; q && !at; ) {
    if (q.type === FORMULA) { at = IN; break; }
    const up: Blockly.Block | null = q.outputConnection?.targetBlock() ?? null, input = up?.getInputWithBlock(q)?.name;
    if (up && input && SMALL[up.type]?.includes(input)) small = SCRIPT;
    q = up;
  }
  const parent = at ? b.outputConnection?.targetBlock() : null;
  return at && at + small + (parent && within(parent) && bracketed(b, parent, parent.getInputWithBlock(b)?.name ?? "") ? BRACKETS : 0);
}
function placeOf(b: Blockly.BlockSvg): number {
  const was = drawn.get(b), now = was !== undefined && b.getRootBlock().isDragging() ? was : within(b);
  drawn.set(b, now);
  return now;
}
/** Whether it is a formula or in one. What the hand holds stays as it was drawn until it is put down. */
export const onPaper = (b: Blockly.BlockSvg): boolean => placeOf(b) > 0;
/** Which layers of a formula are a shade darker: every other one, counted from the outside. Numbers and names lie on them without a face of their own, and so does what is FLAT. */
export const flat = (b: Blockly.Block): boolean => FLAT.has(b.type);
export function shaded(b: Blockly.BlockSvg): boolean {
  let n = 0;
  for (let q: Blockly.Block | null = b; q && q.type !== FORMULA; q = q.outputConnection?.targetBlock() ?? null) if (!FLAT.has(q.type)) n++;
  return n % 2 === 1 && !FLAT.has(b.type) && b.inputList.some((i) => i.connection);
}
/** Whether it is a number or a name in small letters: a finger needs more room than those take. */
export const tiny = (b: Blockly.BlockSvg): boolean => !!(placeOf(b) & SCRIPT) && !b.inputList.some((i) => i.connection);
/** Whether it, or something in it, is somewhere else in a formula, or in or out of one, than when it was drawn. */
export const misdrawn = (b: Blockly.BlockSvg): boolean => !b.getRootBlock().isDragging() && b.getRootBlock().getDescendants(false).some((d) => drawn.has(d) && drawn.get(d) !== within(d));

// ---- letters --------------------------------------------------
/** The two ends of a block need this much (ENDS in block-look.ts). */
const LEAST = 17;
let pen: CanvasRenderingContext2D | null = null;
function wide(text: string, small: boolean, slanted = false): number { pen ??= document.createElement("canvas").getContext("2d")!; pen.font = `${slanted ? "italic " : ""}${LETTER[small ? 1 : 0]}px ${FAMILY}`; return pen.measureText(text).width; }
const box = (w: number, h: number): string => `M 0 0 h ${w} v ${h} h ${-w} z`;

/** Makes a field as large as its letters. After Blockly has measured it: what is typed into is laid out anew each time its size is asked for. */
function fit(f: Blockly.Field, small: boolean): Blockly.utils.Size | null {
  const root = f.getSvgRoot(), text = root?.querySelector<SVGTextElement>(":scope > text");
  if (root?.querySelector(":scope > .la-icon") && !text) return (f as unknown as { size_: Blockly.utils.Size }).size_ = new Blockly.utils.Size(0, LINE[small ? 1 : 0]); // nothing but a picture, and there are none in print
  if (!root || !text) return null;
  const said = (text.textContent ?? "").replace(/^-(?=$|[\d.])/, "−"), h = LINE[small ? 1 : 0], slanted = root.matches(".la-dummy, .la-cell, .la-bare") && f.getSourceBlock()?.type !== "op_constant";
  if (text.textContent !== said) (text.lastChild ?? text).nodeValue = said;
  root.classList.toggle("la-script", small);
  root.classList.toggle("la-slanted", slanted);
  const plain = f.getSourceBlock()?.inputList.some((i) => i.connection), mark = root.querySelector(":scope > .la-mark"), animal = !said.trim() && !!mark;
  const pad = root.matches(".la-dummy") || !plain ? PAD : /^[\p{L}\s]/u.test(said) ? WORD : SIGN, words = wide(said, small, slanted), w = animal ? h : Math.max(LEAST, words + 2 * pad);
  const size = new Blockly.utils.Size(w, h);
  (f as unknown as { size_: Blockly.utils.Size }).size_ = size;
  text.setAttribute("x", String((w - words) / 2)); text.setAttribute("y", String(h / 2));
  for (const q of root.querySelectorAll(":scope > rect")) for (const [k, v] of Object.entries({ x: 0, width: w, height: h })) q.setAttribute(k, String(v));
  root.querySelector(":scope > .la-face")?.setAttribute("d", box(w, h));
  mark?.setAttribute("transform", `translate(${w / 2} ${h / 2}) scale(${h / 34})`);
  mark?.classList.toggle("la-away", !animal);
  return size;
}
/** Before a block is measured: whether it is print or an ordinary block. */
export function dress(b: Blockly.BlockSvg): void {
  const at = placeOf(b), inside = at > 0 && b.type !== FORMULA, root = b.getSvgRoot(), was = root.classList.contains("la-paper");
  root.classList.toggle("la-paper", inside);
  if (inside || !was) return;
  for (const i of b.inputList) for (const f of i.fieldRow) {
    const on = f.getSvgRoot();
    (f as unknown as { isDirty_: boolean }).isDirty_ = true; on?.classList.remove("la-script", "la-slanted"); on?.querySelector(":scope > .la-mark")?.classList.remove("la-away");
  }
}

/** What is drawn on a block besides its words and sockets. */
export interface Signs {
  lines: string;
  letters: { text: string; x: number; y: number; small: boolean }[];
  /** Words that are not shown, because the signs say it. */
  silent: Set<Blockly.Field>;
  /** The word that opens the list of what can stand here instead: the sign does it, so wide and high about the axis. */
  arrow: { field: Blockly.Field; w: number; up: number; down: number; front: boolean } | null;
}

/** From its axis up and down; `put` says where its left end and its axis are. */
interface Box { w: number; up: number; down: number; put: (x: number, axis: number) => void }
const axes = new WeakMap<Blockly.Block, number>();
/** Between two things that are not fields; the ends of a block are part of what is in it. */
const GAP = 0;

const row = (...all: Box[]): Box => ({
  w: all.reduce((w, b) => w + b.w, GAP * (all.length - 1)), up: Math.max(...all.map((b) => b.up)), down: Math.max(...all.map((b) => b.down)),
  put: (x, axis) => { for (const b of all) { b.put(x, axis); x += b.w + GAP; } },
});
/** Its axis is so much below that of the whole. */
const lowered = (b: Box, by: number): Box => ({ w: b.w, up: Math.max(0, b.up - by), down: Math.max(0, b.down + by), put: (x, axis) => b.put(x, axis + by) });

/** So much further left, over the room that a narrow letter before it has left. */
const closer = (b: Box, by: number): Box => ({ w: b.w - by, up: b.up, down: b.down, put: (x, axis) => b.put(x - by, axis) });

/** What a block is made of, by name, and what can be drawn between it. */
class Parts {
  readonly signs: Signs = { lines: "", letters: [], silent: new Set(), arrow: null };
  private readonly inputs = new Map<string, Input>();
  private readonly words = new Map<string, Word>();
  private readonly order: (Input | Word)[] = [];
  readonly small: boolean;
  constructor(info: Info, small: boolean, under: boolean) { // `under`: its letter stands under a sign
    this.small = small;
    for (const e of info.inputRows.flatMap((r) => r.elements)) {
      if (Types.isInlineInput(e)) {
        const i = e as Input;
        if (!i.connectedBlock) { i.width = 26; i.height = LINE[small ? 1 : 0]; }
        this.inputs.set(i.input.name, i); this.order.push(i);
      } else if (Types.isField(e)) {
        const f = (e as Word).field, size = fit(f, small || f.name === "INDEX" && under);
        if (size) { e.width = size.width; e.height = size.height; }
        this.signs.silent.add(f); if (f.name) this.words.set(f.name, e as Word); this.order.push(e as Word); }
    }
  }
  /** All of it, as it comes. */
  all(): Box { this.signs.silent.clear(); return row(...this.order.map(boxOf)); }
  in(name: string): Box { return boxOf(this.inputs.get(name)!); }
  word(name: string): Box { const e = this.words.get(name)!; this.signs.silent.delete(e.field); return boxOf(e); }
  /** The sign it is known by: tapped, it opens the list of others that can take its place. `front`: it can be hit so much further to both sides, over what is there. */
  known(b: Box, front = 0): Box {
    const e = this.words.get("SWAP");
    if (!e || e.field.getSourceBlock()?.isInFlyout) return b;
    return { ...b, put: (x, axis) => { b.put(x, axis); this.signs.arrow = { field: e.field, w: b.w + 2 * front, up: b.up, down: b.down, front: front > 0 }; e.xPos = x - front; e.centerline = axis; } };
  }
  line(d: string): void { this.signs.lines += `${d} `; }
  sign(w: number, up: number, down: number, d: string): Box { return { w, up, down, put: (x, axis) => this.line(`M ${x} ${axis} ${d}`) }; }
  value(name: string): Blockly.Block | null { return this.inputs.get(name)!.connectedBlock; }
  text(text: string, small = this.small): Box { const h = LINE[small ? 1 : 0] / 2; return { w: wide(text, small) + PAD, up: h, down: h, put: (x, axis) => { this.signs.letters.push({ text, x: x + PAD / 2, y: axis, small }); } }; }
  letter(name: string): string { return this.words.get(name)!.field.getText(); }
}
function boxOf(e: Input | Word): Box {
  const child = Types.isInlineInput(e) ? (e as Input).connectedBlock : null, up = (child && axes.get(child)) ?? e.height / 2;
  return { w: e.width, up, down: e.height - up, put: (x, axis) => { e.xPos = x; e.centerline = axis - up + e.height / 2; } };
}

/** One over the other, with a line between them. */
function over(p: Parts, top: Box, bottom: Box): Box {
  const w = Math.max(top.w, bottom.w) + 4, off = 1, line = p.known({ w, up: 7, down: 7, put: (x, axis) => p.line(`M ${x} ${axis} h ${w}`) });
  return {
    w, up: top.up + top.down + off, down: bottom.up + bottom.down + off,
    put: (x, axis) => { top.put(x + (w - top.w) / 2, axis - off - top.down); bottom.put(x + (w - bottom.w) / 2, axis + off + bottom.up); line.put(x, axis); },
  };
}
/** Upright lines at both ends of it. `foot`: they turn in at the bottom; `head`: at the top. */
function between(p: Parts, b: Box, foot: boolean, head: boolean): Box {
  const w = b.w + 12, up = b.up, down = b.down, bar = p.known({ w: 8, up, down, put: () => {} });
  const side = (x: number, axis: number, turn: number): string => `M ${x + (head ? turn : 0)} ${axis - up} ${head ? `h ${-turn}` : ""} v ${up + down} ${foot ? `h ${turn}` : ""}`;
  return { w, up: up + 1, down: down + 1, put: (x, axis) => { b.put(x + 6, axis); bar.put(x, axis); p.line(side(x + 3, axis, 4)); p.line(side(x + w - 3, axis, -4)); } };
}
function root(p: Parts, b: Box, degree: Box | null): Box {
  const from = degree ? Math.max(0, degree.w - 7) : 0, w = from + 15 + b.w + 2, bar = b.up + 1, sign = p.known({ w: 15, up: degree ? 4 : bar, down: b.down, put: () => {} });
  return {
    w, up: Math.max(bar + 1, degree ? degree.up + degree.down - 2 : 0), down: b.down + 1,
    put: (x, axis) => {
      degree?.put(x, axis + 2 - degree.down); b.put(x + from + 15, axis); sign.put(x + from, axis);
      p.line(`M ${x + from + 1} ${axis + 4} l 3 -2 L ${x + from + 7} ${axis + b.down - 2} L ${x + from + 13} ${axis - bar} H ${x + w}`);
    },
  };
}
/** A big sign with one thing over it and another one under it. */
function limits(sign: Box, top: Box, bottom: Box): Box {
  const w = Math.max(sign.w, top.w, bottom.w), gap = 0, mid = (b: Box, x: number): number => x + (w - b.w) / 2;
  return {
    w, up: sign.up + gap + top.up + top.down, down: sign.down + gap + bottom.up + bottom.down,
    put: (x, axis) => { sign.put(mid(sign, x), axis); top.put(mid(top, x), axis - sign.up - gap - top.down); bottom.put(mid(bottom, x), axis + sign.down + gap + bottom.up); },
  };
}
/** To the right of a sign, one up and one down. */
function upAndDown(sign: Box, top: Box, bottom: Box): Box {
  return {
    w: sign.w + Math.max(top.w + 4, bottom.w), up: Math.max(sign.up, top.up + top.down + 3), down: Math.max(sign.down, bottom.up + bottom.down + 3),
    put: (x, axis) => { sign.put(x, axis); top.put(x + sign.w + 4, axis - 3 - top.down); bottom.put(x + sign.w, axis + 3 + bottom.up); },
  };
}
const series = (sign: string, w: number) => (p: Parts): Box => row(limits(p.known(p.sign(w, 17, 17, sign)), p.in("TO"), row(p.word("INDEX"), p.text("=", true), p.in("FROM"))), p.in("EACH"));

/** Whether a product can go without a sign here: what is at this end of a value does not run into what stands next to it. Two numbers do, a name of several letters does. */
function clear(b: Blockly.Block | null, end: "left" | "right"): boolean {
  if (!b) return false;
  if (within(b) & BRACKETS) return true;
  const on = (input: string): Blockly.Block | null => b.getInputTargetBlock(input);
  switch (b.type) {
    case "la_number": return end === "right" && !/[/e]/.test(String(b.getFieldValue("NUM")));
    case "op_multiply": return clear(on(end === "left" ? "A" : "B"), end);
    case "op_power": return end === "right" || clear(on("A"), end);
    case "op_divide": return end === "right";
    case "op_sqrt": case "op_abs": return true;
    case "op_sum": case "op_product": case "op_integral": case "op_derivative": return end === "left";
    case "op_constant": return b.getField("FN")!.getText().length === 1;
  }
  const field = b.inputList.length === 1 && !b.inputList[0]!.connection ? b.inputList[0]!.fieldRow[0] : undefined;
  return !!field?.getSvgRoot()?.matches(".la-dummy, .la-cell, .la-bare") && [...field.getText()].length <= 1;
}

const WRITTEN: Readonly<Record<string, (p: Parts) => Box>> = {
  op_divide: (p) => over(p, p.in("A"), p.in("B")),
  op_multiply: (p) => row(p.in("A"), p.known(clear(p.value("A"), "right") && clear(p.value("B"), "left") ? p.sign(-3, 13, 13, "") : p.text("·"), 5), p.in("B")),
  // under the raised one is a corner that is the power's own: there it is taken hold of
  op_power: (p) => { const base = p.in("A"), exponent = p.in("B"); return row(base, closer(lowered(exponent, -(Math.max(1, base.up - 13) + exponent.down)), 5)); },
  op_sqrt: (p) => root(p, p.in("A"), null),
  op_root: (p) => root(p, p.in("A"), p.in("B")),
  op_abs: (p) => between(p, p.in("A"), false, false),
  op_floor: (p) => between(p, p.in("A"), true, false),
  op_ceil: (p) => between(p, p.in("A"), false, true),
  op_log: (p) => { const base = p.in("A"); return row(p.known(p.text("log")), closer(lowered(base, base.up - 1), 2), p.in("B")); },
  op_sum: series(SUM, 26), op_product: series(PRODUCT, 28),
  op_integral: (p) => row(upAndDown(p.known(p.sign(20, 28, 28, INTEGRAL)), p.in("TO"), p.in("FROM")), p.in("EACH"), p.text("d"), p.word("INDEX")),
  op_derivative: (p) => { const at = p.in("AT"), each = p.in("EACH"), h = Math.max(24, each.up), low = Math.max(24, each.down); return row(over(p, p.text("d"), row(p.text("d"), p.word("INDEX"))), each, p.sign(4, h, low, `m 2 ${-h} v ${h + low}`), lowered(row(p.text(`${p.letter("INDEX")} =`.trim(), true), at), Math.max(at.up, 10))); },
};
/** Round ones, as high as it is. */
function brackets(p: Parts, b: Box): Box {
  const w = b.w + 14, bend = 5, side = (x: number, axis: number, to: number): string => `M ${x} ${axis - b.up + 2} q ${to * bend * 1.6} ${(b.up + b.down - 4) / 2} 0 ${b.up + b.down - 4}`;
  return { w, up: b.up, down: b.down, put: (x, axis) => { b.put(x + 7, axis); p.line(side(x + 6, axis, -1)); p.line(side(x + w - 6, axis, 1)); } };
}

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

/** What stands on a formula stands close: between two things, around the sign of a name and its value, in front of the comma before a name. */
const NEAR = 5, EQUALS = 3, COMMA = 1, RIM = 4;
function narrow(info: Info): void {
  const isEquals = (e: Blockly.blockRendering.Measurable): boolean => Types.isField(e) && (e as Word).field.getText() === "=";
  const heads = (e: Blockly.blockRendering.Measurable): boolean => { if (!Types.isField(e)) return false; const { field } = e as Word, on = field.getParentInput(); return !!on?.connection && on.fieldRow[0] === field; };
  let w = 0;
  for (const r of info.inputRows) {
    let x = info.startX + RIM, before: Blockly.blockRendering.Measurable | null = null;
    for (const e of r.elements) {
      if (!Types.isInlineInput(e) && !Types.isField(e)) continue;
      if (before) x += isEquals(e) || isEquals(before) ? EQUALS : heads(e) ? COMMA : NEAR;
      e.xPos = x; x += e.width; before = e;
    }
    w = Math.max(w, x);
  }
  info.width = info.widthWithChildren = w + RIM + info.startX;
  for (const r of info.rows) { r.xPos = info.startX; r.width = r.widthWithConnectedBlocks = info.width - 2 * info.startX; }
}

/** After Blockly has laid it out as words side by side: where everything goes instead. Null: there are no signs on it, and only the axes may have been levelled. */
export function typeset(info: Info, b: Blockly.BlockSvg): Signs | null {
  const at = placeOf(b);
  if (b.type !== FORMULA && info.outputConnection && info.inputRows.length === 1 && !b.statementInputCount) {
    const p = new Parts(info, !!(at & SCRIPT), b.type === "op_sum" || b.type === "op_product"), plain = (WRITTEN[b.type] ?? ((q: Parts) => q.all()))(p), box = at & BRACKETS ? brackets(p, plain) : plain, edge = info.inputRows[0]!.elements.some((e) => Types.isInlineInput(e)) ? EDGE : 0, up = box.up + edge, down = box.down + edge, w = Math.max(LEAST, box.w + 2 * edge);
    box.put((w - box.w) / 2, up);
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
  if (b.type === FORMULA) narrow(info);
  if (info.outputConnection) finish(info, info.height + more, first ?? info.height / 2);
  return null;
}
