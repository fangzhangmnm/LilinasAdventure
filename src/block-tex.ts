// A tree of blocks -> one line of LaTeX, and which piece of it is which block. A picture of the blocks, never saved.
// Knows nothing of Blockly or the page, so that other apps can use it. A kind of block = one line in RULES.
// The blocks have no brackets of their own, nesting is the order; the brackets are added here where the line needs them.
// created 2026-12-26 by Claude Code
import type { BlockState } from "./project.ts";
import { readFraction } from "./values.ts";

/** How tightly a piece holds together. Where something tighter is wanted, it gets brackets. */
export const LEVEL = { or: 1, and: 2, not: 3, compare: 4, sum: 5, mod: 6, product: 7, whole: 8 } as const;
type Level = (typeof LEVEL)[keyof typeof LEVEL];
/** What a piece begins and ends with, as far as its neighbours care. "fraction": of two plain numbers. */
type Edge = "digit" | "fraction" | "minus" | "other";
export interface Piece { tex: string; level: Level; first: Edge; last: Edge; /** Taller than a line: brackets around it grow. */ tall: boolean }

/** The piece in an input. `least`: the level it needs to stand there bare; 0 where the drawing itself holds it together. */
export type Put = (input: string, least?: number, after?: "after a sign" | undefined) => Piece;
export type Rule = (put: Put) => Piece;

/** A block that is no mathematics: its name in a small box. `ink`: the colour of the words. */
export interface Leaf { text: string; fill: string; ink: string }
/** Pieces carry data-b="i" in the drawing; blocks[i] is the block. An index, because ids have commas and braces in them. */
export interface BlockTex { tex: string; blocks: BlockState[] }

const whole = (tex: string, tall = false, edge: Edge = "other"): Piece => ({ tex, level: LEVEL.whole, first: edge, last: edge, tall });
const joined = (a: Piece, sign: string, b: Piece, level: Level): Piece => ({ tex: `${a.tex}${sign}${b.tex}`, level, first: a.first, last: b.last, tall: a.tall || b.tall });
const between = (sign: string, level: Level, left: number, right: number): Rule => (put) => joined(put("A", left), ` ${sign} `, put("B", right, level >= LEVEL.sum ? "after a sign" : undefined), level);

/** Things in brackets of their own: |a|, a floor, the arguments of a function. */
export function enclose(open: string, inside: Piece[], close: string): Piece {
  const tall = inside.some((p) => p.tall);
  return whole(`${tall ? "\\left" : ""}${open}${inside.map((p) => p.tex).join(", ")}${tall ? "\\right" : ""}${close}`, tall);
}
/** `name`: \sin, or \operatorname{round} */
export function call(name: string, args: Piece[]): Piece {
  const inside = enclose("(", args, ")");
  return { ...inside, tex: `${name}${inside.tall ? "\\!" : ""}${inside.tex}` };
}
function fraction(a: Piece, b: Piece): Piece {
  const plain = [a, b].every((p) => p.level === LEVEL.whole && p.first === "digit" && !p.tall);
  return whole(`\\frac{${a.tex}}{${b.tex}}`, true, plain ? "fraction" : "other");
}
function product(a: Piece, b: Piece): Piece {
  // 2 3 would be 23, and 2 with a half beside it would be two and a half
  const sign = b.first === "digit" || (b.first === "fraction" && a.last === "digit");
  return joined(a, sign ? " \\times " : " \\, ", b, LEVEL.product);
}

const L = LEVEL;
export const RULES: Readonly<Record<string, Rule>> = {
  op_add: between("+", L.sum, L.sum, L.sum),
  op_subtract: between("-", L.sum, L.sum, L.mod),
  op_multiply: (put) => product(put("A", L.product), put("B", L.product, "after a sign")),
  op_divide: (put) => fraction(put("A"), put("B")),
  op_mod: between("\\bmod", L.mod, L.whole, L.whole),
  op_round: (put) => call("\\operatorname{round}", [put("A")]),
  op_gt: between(">", L.compare, L.sum, L.sum),
  op_lt: between("<", L.compare, L.sum, L.sum),
  op_equals: between("=", L.compare, L.sum, L.sum),
  op_and: between("\\land", L.and, L.and, L.and),
  op_or: between("\\lor", L.or, L.or, L.or),
  op_not: (put) => { const a = put("A", L.whole); return { ...a, tex: `\\lnot ${a.tex}`, level: L.not, first: "other" }; },
};

/** Something typed: 3, -0.5, 1e21, 7/7. Null when it is no plain number. */
function typedNumber(v: unknown): Piece | null {
  const text = String(v).trim(), f = readFraction(text);
  const m = f ? null : /^([-+]?)(\d+\.?\d*|\.\d+)(?:e([-+]?\d+))?$/i.exec(text);
  let p: Piece;
  if (f) {
    const [a, b] = f.text.replace("-", "").split("/") as [string, string];
    p = fraction(whole(a, false, "digit"), whole(b, false, "digit"));
  } else if (m) {
    p = whole(m[2]!, false, "digit");
    if (m[3]) p = { ...p, tex: `${p.tex} \\times 10^{${Number(m[3])}}`, level: L.product };
  } else if (/^-?Infinity$/.test(text)) p = whole("\\infty");
  else return null;
  return text.startsWith("-") ? { ...p, tex: `-${p.tex}`, level: L.product, first: "minus" } : p;
}

const ESCAPED: Record<string, string> = { "\\": "\\textbackslash{}", "^": "\\textasciicircum{}", "~": "\\textasciitilde{}", "-": "{-}", "`": "{`}", "'": "{'}" };
/** Signs KaTeX has only for mathematics. */
const MATH_ONLY = /[\u00b7\u203c\u2100-\u214f\u2200-\u22ff\u231c-\u231f\u27c2\u27e6\u27e7\u2983\u2984\u29b5\u2a00-\u2aff\u{1d6a4}]/u;
/** Any name at all, as \text. What KaTeX has no way to draw becomes a replacement mark. */
function words(text: string): string {
  let out = "";
  for (const c of text.normalize("NFC").replace(/[\u0300-\u036f]/g, "")) {
    if (/\s/.test(c)) out += " ";
    else if (/[#$%&_{}]/.test(c)) out += `\\${c}`;
    else if (/[\p{Cc}\p{Cs}\p{Co}]/u.test(c)) out += "\ufffd";
    else out += Object.hasOwn(ESCAPED, c) ? ESCAPED[c] : MATH_ONLY.test(c) ? `$${c}$` : c;
  }
  return `\\text{${out.trim() ? out : "~"}}`;
}
function named(b: BlockState, leaf: Leaf): Piece {
  if (b.type === "data_get" && /^[A-Za-z]$|^(?=\p{L})\p{Script=Greek}$/u.test(leaf.text)) return whole(`\\textcolor{${leaf.fill}}{${leaf.text}}`);
  return whole(`\\colorbox{${leaf.fill}}{\\textcolor{${leaf.ink}}{${words(leaf.text)}}}`, true);
}

/** `leaf` says what to call a block that has no rule. Colours are #rrggbb. */
export function blockTex(root: BlockState, leaf: (b: BlockState) => Leaf, rules: Readonly<Record<string, Rule>> = RULES): BlockTex {
  const blocks: BlockState[] = [];
  const write = (b: BlockState, least: number, afterSign: boolean): Piece => {
    const i = blocks.push(b) - 1;
    const put: Put = (input, needs = 0, after) => {
      const c = b.inputs?.[input], child = c?.block ?? c?.shadow;
      return child ? write(child, needs, after !== undefined) : whole("\\square");
    };
    const typed = b.type === "la_number" ? b.fields?.NUM : b.type === "la_text" ? b.fields?.TEXT : undefined;
    let p = Object.hasOwn(rules, b.type) ? rules[b.type]!(put) : (typed === undefined ? null : typedNumber(typed)) ?? named(b, leaf(b));
    if (p.level < least || (afterSign && p.first === "minus")) p = enclose("(", [p], ")");
    return { ...p, tex: `\\htmlData{b=${i}}{${p.tex}}` }; // the brackets belong to what is in them
  };
  return { tex: write(root, 0, false).tex, blocks };
}

/** For KaTeX's `trust`: the one command that writes data-b, and no other. */
export const trust = (c: { command: string }): boolean => c.command === "\\htmlData";
