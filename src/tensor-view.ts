// Which part of many numbers is looked at: two axes are the rows and the columns, the others stand at one index each, and one of those is the one whose pages are turned. An axis that is long
// is seen a stretch at a time. `at` is one place, with an index for every axis: what is seen is the stretch that place is in, so whatever else changes, it stays in sight.
// Only looking: nothing in here changes a number, and of the numbers only those that are seen are read. Used by the table that is written (table-blocks.ts) and by what one came to (value-panel.ts).
// created 2026-12-31 by Claude Code
import { type Shape, type Value, permute, reshape, shapeOf, slice } from "./tensor/index.ts";

/** `column`: null when there is one axis only. `page`: null when there is none left to turn. */
export interface View { readonly row: number; readonly column: number | null; readonly page: number | null; readonly at: readonly number[] }
/** How much of an axis of that length is seen at a time. */
export type Reach = (length: number) => number;
/** As numbers: all of a short one. */
export const NUMBERS: Reach = (n) => (n <= 16 ? n : 8);
/** As a picture. */
export const DOTS: Reach = (n) => Math.min(n, 256);

const clamped = (i: number, length: number): number => Math.max(0, Math.min(length - 1, i));
/** The last two axes are rows and columns, as in a matrix; the one before them has the pages. */
export function viewOf(shape: Shape): View {
  const n = shape.length;
  return { row: Math.max(0, n - 2), column: n > 1 ? n - 1 : null, page: n > 2 ? n - 3 : null, at: shape.map(() => 0) };
}
/** The same one, when that goes with this shape. */
export const fitted = (v: View, shape: Shape): View => (v.at.length === shape.length ? goTo(v, shape, v.at) : viewOf(shape));
export const goTo = (v: View, shape: Shape, at: readonly number[]): View => ({ ...v, at: at.map((i, d) => clamped(i, shape[d]!)) });
export const moved = (v: View, shape: Shape, axis: number, by: number): View => goTo(v, shape, v.at.map((i, d) => (d === axis ? i + by : i)));

/** This axis has the rows from now on, or the columns. The one that had them takes its part: nothing is seen twice, and the place stays the same. */
export function withRole(v: View, role: "row" | "column" | "page", axis: number): View {
  if (v[role] === axis || v[role] === null) return v;
  const other = (["row", "column", "page"] as const).find((r) => v[r] === axis);
  return { ...v, ...(other ? { [other]: v[role] } : {}), [role]: axis };
}

/** The part of an axis that is seen: from where on, and how many. */
export function stretchOf(length: number, i: number, reach: Reach): { from: number; count: number } {
  const count = reach(length);
  return { from: Math.min(Math.floor(i / count) * count, length - count), count };
}
export interface Frame { top: number; left: number; rows: number; columns: number }
export function frameOf(v: View, shape: Shape, reach: Reach): Frame {
  const r = stretchOf(shape[v.row]!, v.at[v.row]!, reach), c = v.column === null ? { from: 0, count: 1 } : stretchOf(shape[v.column]!, v.at[v.column]!, reach);
  return { top: r.from, left: c.from, rows: r.count, columns: c.count };
}
/** The place in that row and that column, counted along the whole axes. */
export const placeAt = (v: View, i: number, j: number): number[] => v.at.map((k, d) => (d === v.row ? i : d === v.column ? j : k));
export const rowAndColumn = (v: View, at: readonly number[]): [number, number] => [at[v.row]!, v.column === null ? 0 : at[v.column]!];
/** Whether it is on the page that is open. */
export const onPage = (v: View, at: readonly number[]): boolean => at.every((i, d) => d === v.row || d === v.column || i === v.at[d]);
/** All that are seen, row by row. */
export function placesSeen(v: View, shape: Shape, reach: Reach): number[][] {
  const { top, left, rows, columns } = frameOf(v, shape, reach);
  return Array.from({ length: rows * columns }, (_, k) => placeAt(v, top + Math.floor(k / columns), left + (k % columns)));
}
/** Whether there is more than can be seen at once. */
export const hasMore = (shape: Shape, reach: Reach): boolean => shape.length > 2 || shape.some((n) => reach(n) < n);

/** The next page, or the one before. With two axes the pages are the stretches, one next to the other and then the ones below. At the end it stays where it is. */
export function turned(v: View, shape: Shape, by: 1 | -1, reach: Reach): View {
  if (v.page !== null) return moved(v, shape, v.page, by);
  const steps = [v.column, v.row].filter((d) => d !== null);
  for (const [k, d] of steps.entries()) {
    const n = reach(shape[d]!), page = Math.floor(v.at[d]! / n) + by;
    if (page < 0 || page * n >= shape[d]!) continue;
    // those that were at their end begin again; the place keeps its row and column on the page, as far as there are any
    const at = v.at.map((i, q) => { const m = reach(shape[q]!), pages = Math.ceil(shape[q]! / m); return q === d ? page * n + (i % n) : steps.slice(0, k).includes(q) ? (by > 0 ? 0 : pages - 1) * m + (i % m) : i; });
    return goTo(v, shape, at);
  }
  return v;
}

// A window that is slid over the page: it stands anywhere, and the place that was picked may be outside of it.
/** So large at most, with that corner as near as there is room for it. */
export function frameAt(v: View, shape: Shape, { rows, columns }: Pick<Frame, "rows" | "columns">, top: number, left: number): Frame {
  const n = shape[v.row]!, m = v.column === null ? 1 : shape[v.column]!, r = Math.max(1, Math.min(n, rows)), c = Math.max(1, Math.min(m, columns));
  return { top: Math.max(0, Math.min(n - r, Math.round(top))), left: Math.max(0, Math.min(m - c, Math.round(left))), rows: r, columns: c };
}
/** With the place in the middle, as far as that goes. */
export const framedRound = (v: View, shape: Shape, size: Pick<Frame, "rows" | "columns">): Frame => { const [i, j] = rowAndColumn(v, v.at); return frameAt(v, shape, size, i - Math.floor(size.rows / 2), j - Math.floor(size.columns / 2)); };
export const inFrame = (v: View, { top, left, rows, columns }: Frame): boolean => { const [i, j] = rowAndColumn(v, v.at); return i >= top && i < top + rows && j >= left && j < left + columns; };

/** The index, with a stretch where there is one and ":" where there is all of an axis. */
export const wordsOf = (v: View, shape: Shape, reach: Reach): string => wordsIn(v, shape, frameOf(v, shape, reach));
export const wordsIn = (v: View, shape: Shape, { top, left, rows, columns }: Frame): string => `[${shape.map((n, d) => {
  if (d !== v.row && d !== v.column) return v.at[d];
  const [from, count] = d === v.row ? [top, rows] : [left, columns];
  return count === n ? ":" : `${from}–${from + count - 1}`;
}).join(", ")}]`;

/** What is seen, as rows and columns. The rest is not touched. */
export const partOf = (x: Value, v: View, reach: Reach): Value => partIn(x, v, frameOf(v, shapeOf(x), reach));
export function partIn(x: Value, v: View, { top, left, rows, columns }: Frame): Value {
  const part = slice(x, v.at.map((i, d) => (d === v.row ? { from: top, count: rows } : d === v.column ? { from: left, count: columns } : i)));
  return v.column === null ? reshape(part, [rows, 1]) : v.row > v.column ? permute(part, [1, 0]) : part;
}
