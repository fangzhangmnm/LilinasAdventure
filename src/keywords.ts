// What a block takes, in two kinds, as the parameters of a function in Python.
//   Positional: what the block is about. There is no value that would do for everybody, and the order says which is which. It stands on the block. As many as one likes of them (*args) come and go with the signs ＋ and −.
//   Keyword: how it is done. It has a name and a default, and most of the time nobody asks. It is not written on the block while it is as by default, and leaves one letter there when it is not.
// A keyword is a socket of the block as any other: what can be put into a socket can be put into this one. Where it is seen is drawer.ts, and nothing but a matter of how the block is shown.
// The outputs of a block are in two kinds too: see `aside` in outputs.ts.
// This is the list of all keywords. Whoever wants one more adds a line here, its name in T.keywords, its letter in KEYWORD_LETTERS (formula-rules.ts), and for a choice what can be picked in T.habits. No Blockly in here.
// Saved as any input. One that is not in the file is as by default. created 2027-01-01 by Claude Code
import type { BlockState } from "./project.ts";

/** `as`: what it goes by in T.keywords and KEYWORD_LETTERS, if that is not the name of the input. */
export type Keyword = { readonly as?: string } & (
  /** One of these words, the first by default. A text that is one of them does as well. */
  | { readonly picks: readonly string[] }
  | { readonly number: number }
  /** Nothing is in there by default, and that means something. */
  | { readonly none: true });

const pick = (...picks: string[]): Keyword => ({ picks }), number = (n: number, as?: string): Keyword => ({ number: n, ...(as ? { as } : {}) }), none: Keyword = { none: true };
const ORDER = pick("ascending", "descending", "magnitude"), SORT = pick("descending", "ascending"), SCALE = pick("unit", "largest"), RANGE = pick("radians", "radians0", "degrees", "degrees0"), ANGLE = pick("radians", "degrees"), NORM = pick("one", "fourPi", "racah");
const ROOTS = pick("real", "complex"), layers = number(1, "LAYERS"), hurst = number(1, "HURST");

export const KEYWORDS: Readonly<Record<string, Readonly<Record<string, Keyword>>>> = {
  picture_oftable: { COLOURS: pick("phase", "gray"), MOST: none, DECADES: number(0), GRAIN: pick("pixelated", "smooth") },
  ai_ask: { PICTURE: none },
  picture_aslossy: { QUALITY: number(85) },
  op_dot: { LEFT: pick("conjugate", "plain") }, op_outer: { RIGHT: pick("plain", "conjugate") },
  op_reshape: { FILL: pick("rows", "columns") },
  op_eigenvalues: { ORDER }, op_eigenvectors: { ORDER, SCALE }, linear_eigen: { ORDER, SCALE },
  op_singularvalues: { SORT }, op_leftsingular: { SORT }, op_rightsingular: { SORT }, linear_svd: { SORT },
  op_angle: { RANGE }, math_topolar: { RANGE }, system_lockin: { RANGE }, math_frompolar: { ANGLE }, op_complexpolar: { ANGLE },
  op_realharmonic: { ANGLE, NORM, PHASE: pick("plain", "signed") }, op_complexharmonic: { ANGLE, NORM, PHASE: pick("signed", "plain") }, op_spinharmonic: { ANGLE, NORM, PHASE: pick("signed", "plain"), EDTH: pick("minus", "plus") },
  math_quadratic: { ROOTS }, math_cubic: { ROOTS }, op_polyroots: { COEFFICIENTS: pick("falling", "rising"), ORDER },
  math_summary: { DIVISOR: pick("n", "less") }, math_fit: { WAY: pick("logs", "direct"), AT: number(0) },
  op_noise1: { B: layers, C: hurst }, op_noise: { C: layers, D: hurst }, op_noise3: { D: layers, E: hurst }, op_noise4: { E: layers, F: hurst },
};
/** Those there is one of for every axis: the name of the input begins with this, and then the axis. */
const OF_AXES: Readonly<Record<string, readonly [string, Keyword]>> = { control_for: ["STEP_", number(1, "STEP")] };
const ALL: ReadonlyMap<string, readonly [string, Keyword][]> = new Map(Object.entries(KEYWORDS).map(([type, all]) => [type, Object.entries(all)])), NONE: readonly [string, Keyword][] = [];
export const keywordsOf = (type: string): readonly [string, Keyword][] => ALL.get(type) ?? NONE;
export const keywordOf = (type: string, name: string): Keyword | undefined => (Object.hasOwn(KEYWORDS, type) ? KEYWORDS[type]![name] : OF_AXES[type] && name.startsWith(OF_AXES[type][0]) ? OF_AXES[type][1] : undefined);
export const wordFor = (name: string, k: Keyword): string => k.as ?? name;

/** What stands in the socket of a choice until something else does: a menu, one type for each of them. */
const KEY = "key_";
export const PICK = "PICK";
export const keyType = (name: string): string => KEY + name;
/** Every choice there is, by name, in the order of its menu. */
export const CHOICES: ReadonlyMap<string, readonly string[]> = new Map(Object.values(KEYWORDS).flatMap((all) => Object.entries(all).flatMap(([name, k]): [string, readonly string[]][] => ("picks" in k ? [[name, k.picks]] : []))).reverse());
export const isKey = (type: string): boolean => type.startsWith(KEY) && CHOICES.has(type.slice(KEY.length));
/** What is there by default, as the file has it. */
export function usual(name: string, k: Keyword): BlockState | null {
  return "picks" in k ? { type: keyType(name), fields: { [PICK]: k.picks[0] } } : "number" in k ? { type: "la_number", fields: { NUM: k.number } } : null;
}
/** What is wrong with what is picked in one of those menus. */
export function wrongPick(b: BlockState): string | null {
  const said = b.fields?.[PICK];
  return !isKey(b.type) || CHOICES.get(b.type.slice(KEY.length))!.includes(String(said)) ? null : String(said);
}
