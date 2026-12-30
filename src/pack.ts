// Draws scattered things together without losing how they lie: what was left of something is not right of it afterwards, what was above it is not under it.
// Those that nearly lined up, on the left or at the top, do line up. Pure: rectangles in, places out. Used for the scripts (editor.ts).
// created 2026-12-30 by Claude Code
import type { Point } from "./geometry.ts";

/** x right, y down. */
export interface Box extends Point { w: number; h: number }
export interface Packing {
  /** Left between two that are side by side, and between one and the next under it. */
  gapX: number; gapY: number;
  /** So little apart on the left, or at the top, still counts as lined up. */
  nearX: number; nearY: number;
}

/** From the least to the greatest, each with the ones that nearly line up with the first of its line. `apart`: these two cannot be on one line. */
function lines(at: readonly number[], near: number, apart: (i: number, k: number) => boolean): number[] {
  const line: number[] = [];
  let members: number[] = [], n = -1;
  for (const i of at.map((_, k) => k).sort((p, q) => at[p]! - at[q]! || p - q)) {
    if (!members.length || at[i]! - at[members[0]!]! > near || members.some((k) => apart(i, k))) { members = []; n++; }
    members.push(i);
    line[i] = n;
  }
  return line;
}
/** Every line as near to the first as it may be: never before the one before it, and past the end of all that `clear` says it has to be past. */
function squeeze(line: readonly number[], size: readonly number[], gap: number, clear: (i: number, k: number) => boolean): number[] {
  const place: number[] = [];
  for (let n = 0; n <= Math.max(-1, ...line); n++) {
    place[n] = place[n - 1] ?? 0;
    for (const [k, own] of line.entries()) if (own === n) for (const [i, other] of line.entries()) if (other < n && clear(i, k)) place[n] = Math.max(place[n]!, place[other]! + size[i]! + gap);
  }
  return line.map((n) => place[n]!);
}

/** Where each of them goes. The corner of all of them together, top left, stays where it is. */
export function pack(boxes: readonly Box[], { gapX, gapY, nearX, nearY }: Packing): Point[] {
  /** How far apart, across and down; less than 0: they overlap that way by so much. */
  const across = (a: Box, b: Box): number => Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w), down = (a: Box, b: Box): number => Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h);
  const column = lines(boxes.map((b) => b.x), nearX, (i, k) => across(boxes[i]!, boxes[k]!) >= 0); // two small ones side by side
  const row = lines(boxes.map((b) => b.y), nearY, (i, k) => column[i] === column[k]);
  const x = squeeze(column, boxes.map((b) => b.w), gapX, (i, k) => {
    const a = boxes[i]!, b = boxes[k]!, dx = across(a, b), dy = down(a, b);
    if (row[i] === row[k]) return true;
    // beside it. Of two that lie askew, more beside than under; of two that overlap, the way that is shorter
    return dx >= 0 ? dy < 0 || dx >= dy : dy < 0 && dx >= dy;
  });
  const y = squeeze(row, boxes.map((b) => b.h), gapY, (i, k) => x[i]! < x[k]! + boxes[k]!.w + gapX && x[k]! < x[i]! + boxes[i]!.w + gapX);
  const left = Math.min(...boxes.map((b) => b.x)), top = Math.min(...boxes.map((b) => b.y));
  return boxes.map((_, i) => ({ x: left + x[i]!, y: top + y[i]! }));
}
