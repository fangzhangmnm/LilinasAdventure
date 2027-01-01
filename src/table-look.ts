// How a table of numbers is drawn: rows and columns between two square brackets, each column as wide as the widest in it, as large as print wherever it is. An empty place says, faint, what it
// counts as. Folded, there is what it is made of instead of the places; and there can be a picture instead. Of a large one there is a part (tensor-view.ts), with dots where it goes on.
// Lays out what Blockly has measured (formula-look.ts asks for it), and remembers where the places are for whoever drops something on one.
// created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { type Box, type Input, type Signs, type Word, row } from "./boxes.ts";
import { FILL, elementName } from "./project.ts";
import type { Scale } from "./tensor-colours.ts";
import { NUMBERS, type View, frameOf, placesSeen } from "./tensor-view.ts";

/** `picked`: a place was gone to, and is marked. `open`: the socket of what is everywhere else is to be seen, so that something can be put into it. */
export type Table = Blockly.BlockSvg & { shape: readonly number[]; view: View; pixels: boolean; folded: boolean; picked: boolean; open: boolean; scale: Shared };
/** The scale of the colours, and all the tables that have it together. */
export interface Shared { now: Scale; of: Set<Table> }
export const HEAD = "HEAD", PAGE = "PAGE", PICTURE = "PICTURE";
const Types = Blockly.blockRendering.Types;

/** Units of the workspace. `w`, `h`: the least a place takes; between columns, between rows; what the brackets take on each side, and how far they turn in. */
interface Measures { w: number; h: number; column: number; row: number; side: number; turn: number }
const PRINT: Measures = { w: 17, h: 28, column: 10, row: 2, side: 8, turn: 5 };
/** How much the dots take where it goes on: beside it, and over or below it. */
const DOTS = { w: 24, h: 20 };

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

/** A place that is only as large as its letter is hit by everything that is nearest to it, as far as the next one; not beyond the outer ones, where the table itself is taken hold of. */
function reach(f: Blockly.Field, w: number, h: number, wide: number, high: number, out: { left: number; right: number; up: number; down: number }): void {
  const root = f.getSvgRoot();
  if (!root) return;
  const hit = root.querySelector(":scope > .la-hit") ?? Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.RECT, { class: "la-hit" }, root);
  for (const [k, v] of Object.entries({ x: (w - wide) / 2 - out.left, y: (h - high) / 2 - out.up, width: wide + out.left + out.right, height: high + out.up + out.down })) hit.setAttribute(k, String(v));
}
/** Its places, laid out, with the brackets round them; or its size, or its picture. `box` says how large a thing is and where its axis. */
function gridOf(b: Table, { sockets, words }: ReturnType<typeof sorted>, signs: Signs, m: Measures, box: Boxed): Box {
  const taken: Place[] = [], shown = (w: Word): Box => { const q = box(w); return { ...q, put: (x, axis) => { q.put(x, axis); signs.silent.delete(w.field); } }; };
  places.set(b, taken);
  const edge = (inside: Box): Box => {
    const w = inside.w + 2 * m.side, { up, down } = inside, side = (x: number, axis: number, to: number): string => `M ${x + to} ${axis - up + 1} h ${-to} v ${up + down - 2} h ${to} `;
    return { w, up, down, put: (x, axis) => { inside.put(x + m.side, axis); signs.lines += side(x + 3, axis, m.turn) + side(x + w - 3, axis, -m.turn); } };
  };
  if (b.folded) return edge(shown(words.get(HEAD)![0]!));
  if (b.pixels) return edge(shown(words.get(PICTURE)![0]!));
  const at = placesSeen(b.view, b.shape, NUMBERS), { top: first, left: start, rows, columns } = frameOf(b.view, b.shape, NUMBERS);
  const boxes = at.map((q, k): Box => {
    const name = elementName(q), socket = sockets.get(name)!, blank = words.get(name)?.[0];
    if (socket.connectedBlock) return box(socket);
    if (blank) signs.silent.delete(blank.field);
    const w = Math.max(m.w, blank?.width ?? 0);
    socket.width = w; socket.height = m.h;
    if (!blank) return box(socket);
    const hole = box(socket);
    return { ...hole, put: (x, axis) => { hole.put(x, axis); blank.xPos = x + (w - blank.width) / 2; blank.centerline = axis; reach(blank.field, blank.width, blank.height, w, m.h, { left: k % columns ? m.column / 2 : 0, right: (k + 1) % columns ? m.column / 2 : 0, up: k >= columns ? m.row / 2 : 0, down: k < columns * (rows - 1) ? m.row / 2 : 0 }); } };
  });
  const across = Array.from({ length: columns }, (_, j) => Math.max(m.w, ...boxes.filter((_, k) => k % columns === j).map((q) => q.w)));
  const lines = Array.from({ length: rows }, (_, i) => { const on = boxes.slice(i * columns, (i + 1) * columns); let up = Math.max(m.h / 2, ...on.map((q) => q.up)), down = Math.max(m.h / 2, ...on.map((q) => q.down)); return { on, up, down }; });
  const high = lines.reduce((h, l) => h + l.up + l.down, m.row * (rows - 1));
  const before = { x: start > 0 ? DOTS.w : 0, y: first > 0 ? DOTS.h : 0 }, on = { x: start + columns < (b.view.column === null ? 1 : b.shape[b.view.column]!) ? DOTS.w : 0, y: first + rows < b.shape[b.view.row]! ? DOTS.h : 0 };
  const wide = across.reduce((w, c) => w + c, m.column * (columns - 1)), tall = high + before.y + on.y, dots = (text: string, x: number, y: number): void => { signs.letters.push({ text, x: x - 9, y, small: false }); };
  return edge({
    w: wide + before.x + on.x, up: tall / 2, down: tall / 2,
    put: (from, axis) => {
      const left = from + before.x, ends = [before.x && from + before.x / 2, on.x && left + wide + on.x / 2].filter(Boolean), edges = [before.y && axis - tall / 2 + before.y / 2, on.y && axis + tall / 2 - on.y / 2].filter(Boolean);
      for (const y of edges) { let x = left; for (const c of across) { dots("⋮", x + c / 2 + 5, y); x += c + m.column; } for (const q of ends) dots("⋱", q, y); }
      let top = axis - tall / 2 + before.y;
      lines.forEach(({ on, up, down }, i) => {
        let x = left;
        for (const q of ends) dots("⋯", q, top + up);
        on.forEach((q, j) => { q.put(x + (across[j]! - q.w) / 2, top + up); const here = { at: at[i * columns + j]!, x, y: top, w: across[j]!, h: up + down }; taken.push(here); if (b.picked && String(here.at) === String(b.view.at)) signs.lines += `M ${x - 1.5} ${top - 1.5} h ${here.w + 3} v ${here.h + 3} h ${-here.w - 3} z `; x += across[j]! + m.column; });
        top += up + down + m.row;
      });
    },
  });
}

/** It and nothing else, as in print; what can be done with it is in its sheet (options.ts). With more than two axes, which page is seen stands lower after it; and so does what is everywhere else, when that is more than a number. */
export function tableOnPaper(b: Table, elements: Measured, signs: Signs, small: boolean, line: number, box: Boxed): Box {
  const all = sorted(elements, signs), grid = gridOf(b, all, signs, small ? { ...PRINT, h: line, column: 7 } : PRINT, box), page = all.words.get(PAGE), fill = all.sockets.get(FILL);
  const shown = (w: Word): Box => { const q = box(w); return { ...q, put: (x, axis) => { q.put(x, axis); signs.silent.delete(w.field); } }; };
  const lower = [...(page ?? []).map(shown), ...(fill ? [...all.words.get(FILL)!.map(shown), box(fill)] : [])];
  if (!lower.length) return grid;
  const after = apart(4, lower), low = Math.max(0, grid.down - after.down);
  return row(grid, { w: after.w + 2, up: Math.max(0, after.up - low), down: low + after.down, put: (x, axis) => after.put(x + 2, axis + low) });
}
