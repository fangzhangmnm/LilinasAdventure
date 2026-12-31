// How a table of numbers is drawn: rows and columns between two square brackets, each column as wide as the widest in it. By itself on the ground there is room for a finger in every place, and its
// size stands above it; in a formula it is as close as print, an empty place says 0, and the size is not written. Folded, there is what it is made of instead of the places; and there can be a picture instead.
// Of a large one there is a part (tensor-view.ts), over it which part that is, and what is in all the places that nothing was put into.
// Lays out what Blockly has measured (block-look.ts and formula-look.ts ask for it), and remembers where the places are for whoever drops something on one.
// created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { type Box, type Info, type Input, type Signs, type Word, finish, row } from "./boxes.ts";
import { FILL, elementName } from "./project.ts";
import type { Scale } from "./tensor-colours.ts";
import { NUMBERS, type View, frameOf, placesSeen } from "./tensor-view.ts";

/** `picked`: a place was gone to, and is marked. */
export type Table = Blockly.BlockSvg & { shape: readonly number[]; view: View; pixels: boolean; folded: boolean; picked: boolean; scale: Shared };
/** The scale of the colours, and all the tables that have it together. */
export interface Shared { now: Scale; of: Set<Table> }
export const HEAD = "HEAD", PAGE = "PAGE", PICTURE = "PICTURE";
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

type Measured = readonly Blockly.blockRendering.Measurable[];
/** What Blockly has measured, by the input it is in. None of the words is shown until it is given a place. */
function sorted(elements: Measured, signs: Signs): { sockets: Map<string, Input>; words: Map<string, Word[]> } {
  const sockets = new Map<string, Input>(), words = new Map<string, Word[]>();
  for (const e of elements) {
    if (Types.isInlineInput(e)) sockets.set((e as Input).input.name, e as Input);
    else if (Types.isField(e)) { const w = e as Word, name = w.field.getParentInput()?.name ?? ""; signs.silent.add(w.field); words.set(name, [...words.get(name) ?? [], w]); }
  }
  return { sockets, words };
}
type Boxed = (e: Input | Word) => Box;
/** With room between them. */
const apart = (gap: number, all: Box[]): Box => row(...all.map((b, i): Box => (i ? { ...b, w: b.w + gap, put: (x, axis) => b.put(x + gap, axis) } : b)));
/** One above the other, the axis being that of the lower one. */
const above = (top: Box, b: Box, gap: number): Box => { const w = Math.max(top.w, b.w); return { w, up: b.up + gap + top.up + top.down, down: b.down, put: (x, axis) => { top.put(x + (w - top.w) / 2, axis - b.up - gap - top.down); b.put(x + (w - b.w) / 2, axis); } }; };

/** Its places, laid out, with the brackets round them; or its size, or its picture. `box` says how large a thing is and where its axis. */
function gridOf(b: Table, { sockets, words }: ReturnType<typeof sorted>, signs: Signs, m: Measures, box: Boxed): Box {
  const taken: Place[] = [], shown = (w: Word): Box => { const q = box(w); return { ...q, put: (x, axis) => { q.put(x, axis); signs.silent.delete(w.field); } }; };
  places.set(b, taken);
  const edge = (inside: Box): Box => {
    const w = inside.w + 2 * m.side, { up, down } = inside, side = (x: number, axis: number, to: number): string => `M ${x + to} ${axis - up + 1} h ${-to} v ${up + down - 2} h ${to} `;
    return { w, up, down, put: (x, axis) => { inside.put(x + m.side, axis); signs.lines += side(x + 3, axis, m.turn) + side(x + w - 3, axis, -m.turn); } };
  };
  if (b.folded) return edge(shown(words.get(HEAD)![0]!));
  if (b.pixels) { const [picture, tone, said] = words.get(PICTURE)!, dots = edge(shown(picture!)); return m === GROUND ? above(above(dots, shown(tone!), 6), shown(said!), 6) : dots; }
  const at = placesSeen(b.view, b.shape, NUMBERS), { rows, columns } = frameOf(b.view, b.shape, NUMBERS);
  const boxes = at.map((q): Box => {
    const name = elementName(q), socket = sockets.get(name)!, blank = words.get(name)?.[0];
    if (socket.connectedBlock) return box(socket);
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
        on.forEach((q, j) => { q.put(x + (across[j]! - q.w) / 2, top + up); const here = { at: at[i * columns + j]!, x, y: top, w: across[j]!, h: up + down }; taken.push(here); if (b.picked && String(here.at) === String(b.view.at)) signs.lines += `M ${x - 1.5} ${top - 1.5} h ${here.w + 3} v ${here.h + 3} h ${-here.w - 3} z `; x += across[j]! + m.column; });
        top += up + down + m.row;
      });
    },
  });
}

/** In a formula. Which part it is stands over it, small; what is everywhere else, after it and lower. */
export function tableOnPaper(b: Table, elements: Measured, signs: Signs, small: boolean, line: number, box: Boxed): Box {
  const all = sorted(elements, signs), grid = gridOf(b, all, signs, small ? { ...PRINT, h: line, column: 7 } : PRINT, box), page = all.words.get(PAGE), fill = all.sockets.get(FILL);
  const shown = (w: Word): Box => { const q = box(w); return { ...q, put: (x, axis) => { q.put(x, axis); signs.silent.delete(w.field); } }; };
  const paged = page ? above(apart(2, page.map(shown)), grid, 2) : grid;
  if (!fill) return paged;
  const legend = apart(4, [...all.words.get(FILL)!.map(shown), box(fill)]), low = Math.max(0, paged.down - legend.down);
  return row(paged, { w: legend.w + 4, up: Math.max(0, legend.up - low), down: low + legend.down, put: (x, axis) => legend.put(x + 4, axis + low) });
}

/** One that stands on the ground, or in an ordinary block. Over it: its size, what can be done with it, what is everywhere else, and which part is seen. */
export function layTable(info: Info, b: Table): Signs {
  const signs: Signs = { lines: "", letters: [], silent: new Set(), arrow: null }, all = sorted(info.inputRows.flatMap((r) => r.elements), signs), pad = 4;
  const box = (e: Input | Word): Box => ({ w: e.width, up: e.height / 2, down: e.height / 2, put: (x, axis) => { e.xPos = x; e.centerline = axis; if (Types.isField(e)) signs.silent.delete((e as Word).field); } });
  const grid = gridOf(b, all, signs, GROUND, box), [size, ...buttons] = b.folded ? [] : all.words.get(HEAD)!, fill = all.sockets.get(FILL), page = all.words.get(PAGE) ?? [];
  /** All from the left, and what changes its width last: a button stays under the finger whatever part is seen, and however wide that is. */
  const lines: Box[][] = [...(size ? [[size, ...buttons].map(box)] : []), ...(fill || page.length ? [[...(fill ? [...all.words.get(FILL)!.map(box), box(fill)] : []), ...page.map(box)]] : [])];
  const laid = lines.map((q) => apart(6, q)), w = Math.max(grid.w, ...laid.map((q) => q.w)) + 2 * pad;
  let top = laid.length ? 2 : pad;
  for (const q of laid) { const h = Math.max(HEAD_HIGH, q.up + q.down); q.put(pad, top + h / 2); top += h + HEAD_GAP; }
  const high = top + grid.up + grid.down + pad;
  grid.put((w - grid.w) / 2, top + grid.up);
  info.width = info.widthWithChildren = w;
  for (const r of [info.topRow, info.bottomRow]) { r.xPos = info.startX; r.width = r.widthWithConnectedBlocks = w - 2 * info.startX; }
  finish(info, high, high / 2);
  return signs;
}
