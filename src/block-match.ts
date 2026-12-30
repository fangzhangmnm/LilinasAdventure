// How well typed letters fit the words on a block. No Blockly in here. created 2026-12-26 by Claude Code
import { soundsLike } from "./pinyin.ts";

const SIGNS: [string, string][] = [[">=", "≥"], ["<=", "≤"], ["!=", "≠"], ["*", "×"], ["/", "÷"]];

/** What is compared: no spaces, no capitals, full-width letters and signs as the plain ones, and signs as the blocks write them. */
export function plain(text: string): string {
  let s = text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
  for (const [typed, sign] of SIGNS) s = s.replaceAll(typed, sign);
  return s;
}

/** Smaller fits better; null does not fit. All of it, then the beginning, then a piece, then (if `apart`) the same letters
    further apart. What only sounds like it (pinyin) comes after what is written like it. Both sides have been through plain(). */
export function fit(typed: string, words: string, apart = true): number | null {
  if (typed === words) return 0;
  const at = words.indexOf(typed);
  if (at === 0) return 1;
  const sound = soundsLike(typed, words);
  if (sound === 0) return 1.5;
  if (at > 0) return 2;
  if (sound > 0) return 2.5;
  if (!apart) return null;
  let from = 0;
  for (const c of typed) { const i = words.indexOf(c, from); if (i < 0) return null; from = i + c.length; }
  return 3;
}

export interface Named<R> {
  /** What is always on the block, then other names for it: any one of these may fit. */
  names: string[];
  /** The row for the block as the palette has it. */
  row: R;
  /** The block with something else picked in a menu. Offered when the name alone does not fit: "sin", a sprite, a variable. */
  picks: { names: string[]; row: R }[];
}

/** The rows that fit, best first; those that fit equally well stay in the order of the palette. Nothing typed: every block once. */
export function search<R>(typed: string, all: Named<R>[]): R[] {
  const want = plain(typed);
  if (!want) return all.map((b) => b.row);
  const found: { row: R; rank: number }[] = [];
  const best = (names: string[]): number | null => names.reduce<number | null>((least, n, i) => {
    const r = n ? fit(want, plain(n), i === 0) : null;
    return r === null || (least !== null && least <= r) ? least : r;
  }, null);
  for (const b of all) {
    const rank = best(b.names);
    if (rank !== null) { found.push({ row: b.row, rank }); continue; }
    for (const p of b.picks) { const r = best(p.names); if (r !== null) found.push({ row: p.row, rank: r }); }
  }
  return found.sort((a, b) => a.rank - b.rank).map((f) => f.row);
}
