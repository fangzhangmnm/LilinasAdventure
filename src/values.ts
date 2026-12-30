// The three kinds of value, as in Scratch, and reading a number out of one.
// created 2026-12-26 by Claude Code
import { numberText } from "./number-text.ts";

export type Value = number | string | boolean;

/** What it says when it is said, or put into text. */
export const textOf = (v: Value): string => (typeof v === "number" ? numberText(v) : String(v));
/** Where in a text another one begins, in letters (code points), the first being 1; 0: nowhere. Capitals matter, and nothing at all is at the very beginning: as in Python. */
export const findText = (text: string, what: string): number => { const at = text.indexOf(what); return at < 0 ? 0 : [...text.slice(0, at)].length + 1; };
/** How many times it is in there, none of them overlapping, and the text with something else in all those places. By letters where there is nothing to look for, as Python does. */
const between = (text: string, what: string): string[] => (what === "" ? ["", ...text, ""] : text.split(what));
export const countText = (text: string, what: string): number => between(text, what).length - 1;
export const replaceText = (text: string, what: string, by: string): string => between(text, what).join(by);

/** The number this stands for, or null when it is no number at all but words. NaN is what a calculation came to, and stays that. */
export function readNumber(v: Value): number | null {
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "number") return v;
  const n = v.trim() === "" ? NaN : Number(v);
  return Number.isNaN(n) ? null : n;
}

const FRACTION = /^\s*(-?\d+(?:\.\d+)?|-?\.\d+)\s*[/／]\s*(\d+(?:\.\d+)?|\.\d+)\s*$/;
/** A number may be typed as a fraction, 7/7 or -1/10: it stays on the block as typed. Null when this is not one. */
export function readFraction(typed: string): { text: string; value: number } | null {
  const m = FRACTION.exec(typed);
  return m && Number(m[2]) !== 0 ? { text: `${m[1]}/${m[2]}`, value: Number(m[1]) / Number(m[2]) } : null;
}

const LITERAL = /^\s*-?(?:(?:0|[1-9]\d*)(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?\s*$/;
/** What somebody typed where numbers and words both go: 50 and 7/7 are numbers, 007 and the rest are words. What a block hands over is what it is, and does
    not come through here. */
export const readTyped = (typed: string): Value => readFraction(typed)?.value ?? (LITERAL.test(typed) && Number.isFinite(Number(typed)) ? Number(typed) : typed);

/** As == in Julia: words are never a number, capitals count, true is 1 and false is 0, NaN is not even itself. */
export const isEqual = (a: Value, b: Value): boolean => (typeof a === "string" || typeof b === "string" ? a === b : Number(a) === Number(b));

/** As < and > in Julia: below 0 when a goes first, above 0 when b does. Words go letter by letter by code point, so capitals come before small letters and
    "10" before "9". NaN when one of them is NaN: then none goes first. Null when one is words and the other is not: those cannot be put in order. */
export function order(a: Value, b: Value): number | null {
  if (typeof a !== "string" && typeof b !== "string") { const x = Number(a), y = Number(b); return x === y ? 0 : x < y ? -1 : x > y ? 1 : NaN; }
  if (typeof a !== "string" || typeof b !== "string") return null;
  const p = [...a], q = [...b], i = p.findIndex((c, k) => c !== q[k]);
  return i < 0 ? p.length - q.length : i >= q.length ? 1 : p[i]!.codePointAt(0)! - q[i]!.codePointAt(0)!;
}
