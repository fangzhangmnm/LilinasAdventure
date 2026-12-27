// How well typed letters fit the words on a block. No Blockly in here. created 2026-12-26 by Claude Code

const SIGNS: [string, string][] = [[">=", "≥"], ["<=", "≤"], ["!=", "≠"], ["*", "×"], ["/", "÷"]];

/** What is compared: no spaces, no capitals, full-width letters and signs as the plain ones, and signs as the blocks write them. */
export function plain(text: string): string {
  let s = text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
  for (const [typed, sign] of SIGNS) s = s.replaceAll(typed, sign);
  return s;
}

/** Smaller fits better; null does not fit. All of it, then the beginning, then a piece, then the same letters further apart.
    Both sides have been through plain(). */
export function fit(typed: string, words: string): number | null {
  if (typed === words) return 0;
  const at = words.indexOf(typed);
  if (at === 0) return 1;
  if (at > 0) return 2;
  let from = 0;
  for (const c of typed) { const i = words.indexOf(c, from); if (i < 0) return null; from = i + c.length; }
  return 3;
}

export interface Named<R> {
  /** What is always on the block, and other names for it: any one of these may fit. */
  names: string[];
  /** The row for the block as the palette has it. */
  row: R;
  /** The block with something else picked in a menu. Offered when the name alone does not fit: "sin", a sprite, a variable. */
  picks: { name: string; row: R }[];
}

/** The rows that fit, best first; those that fit equally well stay in the order of the palette. Nothing typed: every block once. */
export function search<R>(typed: string, all: Named<R>[]): R[] {
  const want = plain(typed);
  if (!want) return all.map((b) => b.row);
  const found: { row: R; rank: number }[] = [];
  const best = (names: string[]): number | null => names.reduce<number | null>((least, n) => {
    const r = n ? fit(want, plain(n)) : null;
    return r === null || (least !== null && least <= r) ? least : r;
  }, null);
  for (const b of all) {
    const rank = best(b.names);
    if (rank !== null) { found.push({ row: b.row, rank }); continue; }
    for (const p of b.picks) { const r = best([p.name]); if (r !== null) found.push({ row: p.row, rank: r }); }
  }
  return found.sort((a, b) => a.rank - b.rank).map((f) => f.row);
}
