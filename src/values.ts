// The three kinds of value, as in Scratch, and reading a number out of one.
// created 2026-12-26 by Claude Code
export type Value = number | string | boolean;

/** The number this stands for, or null when it does not stand for one. Scratch would quietly say 0 there. */
export function readNumber(v: Value): number | null {
  if (typeof v === "boolean") return v ? 1 : 0;
  const n = typeof v === "string" ? (v.trim() === "" ? NaN : Number(v)) : v;
  return Number.isNaN(n) ? null : n;
}

const FRACTION = /^\s*(-?\d+(?:\.\d+)?|-?\.\d+)\s*[/／]\s*(\d+(?:\.\d+)?|\.\d+)\s*$/;
/** A number may be typed as a fraction, 7/7 or -1/10: it stays on the block as typed. Null when this is not one. */
export function readFraction(typed: string): { text: string; value: number } | null {
  const m = FRACTION.exec(typed);
  return m && Number(m[2]) !== 0 ? { text: `${m[1]}/${m[2]}`, value: Number(m[1]) / Number(m[2]) } : null;
}
