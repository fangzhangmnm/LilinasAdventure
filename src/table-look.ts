// How a table of numbers is drawn: rows and columns between two square brackets, each column as wide as the widest in it. By itself on the ground there is room for a finger in every place, and its
// size stands above it; in a formula it is as close as print, an empty place says 0, and the size is not written. Folded, there is what it is made of instead of the places.
// Lays out what Blockly has measured (block-look.ts and formula-look.ts ask for it), and remembers where the places are for whoever drops something on one.
// created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { type Box, type Info, type Input, type Signs, type Word, finish } from "./boxes.ts";
import { elementName, placesIn } from "./project.ts";

export type Table = Blockly.BlockSvg & { shape: readonly number[] };
export const HEAD = "HEAD";
const Types = Blockly.blockRendering.Types;

/** Units of the workspace. `w`, `h`: the least a place takes; between columns, between rows; what the brackets take on each side, and how far they turn in. */
interface Measures { w: number; h: number; column: number; row: number; side: number; turn: number }
export const GROUND: Measures = { w: 40, h: 40, column: 4, row: 4, side: 12, turn: 6 }, PRINT: Measures = { w: 17, h: 28, column: 10, row: 2, side: 8, turn: 5 };
/** Above the places, on the ground. */
const HEAD_GAP = 4, HEAD_HIGH = 32;

/** Where each place is, from the top left of the block. Nothing where it is folded. */
export interface Place { at: number[]; x: number; y: number; w: number; h: number }
const places = new WeakMap<Blockly.Block, readonly Place[]>();
export const placesOf = (b: Blockly.Block): readonly Place[] => places.get(b) ?? [];

/** Its places, laid out, with the brackets round them. `box` says how large a thing is and where its axis; `known` takes over the brackets, where they can be tapped. */
export function gridOf(b: Table, elements: readonly Blockly.blockRendering.Measurable[], signs: Signs, m: Measures, box: (e: Input | Word) => Box): Box {
  const sockets = new Map<string, Input>(), blanks = new Map<string, Word>(), head: Word[] = [];
  for (const e of elements) {
    if (Types.isInlineInput(e)) sockets.set((e as Input).input.name, e as Input);
    else if (Types.isField(e)) {
      const w = e as Word, name = w.field.getParentInput()?.name ?? "";
      if (name !== HEAD) blanks.set(name, w); else if (!w.field.getSvgRoot()?.matches(".la-fold")) head.push(w);
    }
  }
  const at = placesIn(b.shape), columns = b.shape[1] ?? 1, rows = b.shape[0]!, taken: Place[] = [];
  places.set(b, taken);
  const edge = (inside: Box): Box => {
    const w = inside.w + 2 * m.side, { up, down } = inside, side = (x: number, axis: number, to: number): string => `M ${x + to} ${axis - up + 1} h ${-to} v ${up + down - 2} h ${to} `;
    return { w, up, down, put: (x, axis) => { inside.put(x + m.side, axis); signs.lines += side(x + 3, axis, m.turn) + side(x + w - 3, axis, -m.turn); } };
  };
  if (!sockets.size) { // folded
    const size = head[0]!, words = box(size);
    return edge({ ...words, put: (x, axis) => { words.put(x, axis); signs.silent.delete(size.field); for (const f of blanks.values()) signs.silent.add(f.field); } });
  }
  const boxes = at.map((q): Box => {
    const name = elementName(q), socket = sockets.get(name)!, blank = blanks.get(name);
    if (socket.connectedBlock) { if (blank) signs.silent.add(blank.field); return box(socket); }
    if (blank) signs.silent.delete(blank.field);
    const w = Math.max(m.w, blank?.width ?? 0);
    socket.width = w; socket.height = m === GROUND ? 32 : m.h;
    if (!blank) return box(socket);
    const hole = box(socket);
    return { ...hole, put: (x, axis) => { hole.put(x, axis); blank.xPos = x + (w - blank.width) / 2; blank.centerline = axis; } };
  });
  const across = Array.from({ length: columns }, (_, j) => Math.max(m.w, ...boxes.filter((_, k) => k % columns === j).map((q) => q.w)));
  const lines = Array.from({ length: rows }, (_, i) => { const on = boxes.slice(i * columns, (i + 1) * columns); let up = Math.max(m.h / 2, ...on.map((q) => q.up)), down = Math.max(m.h / 2, ...on.map((q) => q.down)); return { on, up, down }; });
  const high = lines.reduce((h, l) => h + l.up + l.down, m.row * (rows - 1));
  return edge({
    w: across.reduce((w, c) => w + c, m.column * (columns - 1)), up: high / 2, down: high / 2,
    put: (left, axis) => {
      let top = axis - high / 2;
      lines.forEach(({ on, up, down }, i) => {
        let x = left;
        on.forEach((q, j) => { q.put(x + (across[j]! - q.w) / 2, top + up); taken.push({ at: at[i * columns + j]!, x, y: top, w: across[j]!, h: up + down }); x += across[j]! + m.column; });
        top += up + down + m.row;
      });
    },
  });
}

/** One that stands on the ground, or in an ordinary block. */
export function layTable(info: Info, b: Table): Signs {
  const signs: Signs = { lines: "", letters: [], silent: new Set(), arrow: null }, elements = info.inputRows.flatMap((r) => r.elements);
  const box = (e: Input | Word): Box => ({ w: e.width, up: e.height / 2, down: e.height / 2, put: (x, axis) => { e.xPos = x; e.centerline = axis; } });
  const grid = gridOf(b, elements, signs, GROUND, box), folded = !placesOfInputs(elements), pad = 4;
  const buttons = elements.filter((e) => Types.isField(e) && (e as Word).field.getParentInput()?.name === HEAD) as Word[];
  const wide = buttons.reduce((w, e) => w + e.width + 6, -6), w = Math.max(grid.w, folded ? 0 : wide) + 2 * pad, top = folded ? pad : HEAD_HIGH + HEAD_GAP, high = top + grid.up + grid.down + pad;
  if (folded) for (const e of buttons.slice(1)) signs.silent.add(e.field);
  else { let x = pad; buttons.forEach((e, i) => { box(e).put(i === buttons.length - 1 && i ? w - pad - e.width : x, HEAD_HIGH / 2 + 2); x += e.width + 6; }); }
  grid.put((w - grid.w) / 2, top + grid.up);
  info.width = info.widthWithChildren = w;
  for (const r of [info.topRow, info.bottomRow]) { r.xPos = info.startX; r.width = r.widthWithConnectedBlocks = w - 2 * info.startX; }
  finish(info, high, high / 2);
  return signs;
}
const placesOfInputs = (elements: readonly Blockly.blockRendering.Measurable[]): boolean => elements.some((e) => Types.isInlineInput(e));
