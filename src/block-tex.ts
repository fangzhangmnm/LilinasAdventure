// A tree of blocks -> one line of LaTeX, and which piece of it is which block. A picture of the blocks, never saved.
// Knows nothing of Blockly or the page, so that other apps can use it. A kind of block = one line in RULES.
// The blocks have no brackets of their own, nesting is the order; the brackets are added here where the line needs them.
// created 2026-12-26 by Claude Code
import { T } from "./strings.ts";
import { isParamBlock } from "./procedures.ts";
import type { BlockState } from "./project.ts";
import { readFraction } from "./values.ts";

/** How tightly a piece holds together. Where something tighter is wanted, it gets brackets. "atom": may carry an exponent. */
export const LEVEL = { cases: 0, or: 1, and: 2, not: 3, compare: 4, sum: 5, mod: 6, product: 7, whole: 8, atom: 9 } as const;
type Level = (typeof LEVEL)[keyof typeof LEVEL];
/** What a piece begins and ends with, as far as its neighbours care. "fraction": of two plain numbers. "sum": of a \\sum or \\prod, which would take in what is multiplied after it. */
type Edge = "digit" | "fraction" | "minus" | "sum" | "other";
export interface Piece { tex: string; level: Level; first: Edge; last: Edge; /** Taller than a line: brackets around it grow. */ tall: boolean; /** Of a piece that is cases: its rows, so that cases in its last row can go on with their own. */ rows?: [value: string, when: string][] }

type Beside = "after a sign" | "before a factor" | undefined;
/** The piece in an input. `least`: the level it needs to stand there bare; 0 where the drawing itself holds it together. */
export type Put = (input: string, least?: number, beside?: Beside) => Piece;
/** `field`: what is picked on the block itself. `named`: a name, drawn in the colour of the block. */
export type Rule = (put: Put, field: (name: string) => string, named: (text: string) => Piece) => Piece;

/** A block that is no mathematics: its name in a small box. `ink`: the colour of the words. */
export interface Leaf { text: string; fill: string; ink: string }
/** Pieces carry data-b="i" in the drawing, cases inside cases in several places; blocks[i] is the block. An index, because ids have commas and braces in them. */
export interface BlockTex { tex: string; blocks: BlockState[] }

const whole = (tex: string, tall = false, edge: Edge = "other"): Piece => ({ tex, level: LEVEL.whole, first: edge, last: edge, tall });
const atom = (tex: string, tall = false, edge: Edge = "other"): Piece => ({ ...whole(tex, tall, edge), level: LEVEL.atom });
const joined = (a: Piece, sign: string, b: Piece, level: Level): Piece => ({ tex: `${a.tex}${sign}${b.tex}`, level, first: a.first, last: b.last, tall: a.tall || b.tall });
const between = (sign: string, level: Level, left: number, right: number): Rule => (put) => joined(put("A", left), ` ${sign} `, put("B", right, level >= LEVEL.sum ? "after a sign" : undefined), level);

/** Things in brackets of their own: |a|, a floor, the arguments of a function. */
export function enclose(open: string, inside: Piece[], close: string): Piece {
  const tall = inside.some((p) => p.tall);
  return atom(`${tall ? "\\left" : ""}${open}${inside.map((p) => p.tex).join(", ")}${tall ? "\\right" : ""}${close}`, tall);
}
/** `name`: \sin, or \operatorname{round} */
export function call(name: string, args: Piece[]): Piece {
  const inside = enclose("(", args, ")");
  return { ...inside, level: LEVEL.whole, tex: `${name}${inside.tall ? "\\!" : ""}${inside.tex}` };
}
function fraction(a: Piece, b: Piece): Piece {
  const plain = [a, b].every((p) => p.level >= LEVEL.whole && p.first === "digit" && p.last === "digit" && !p.tall);
  return whole(`\\frac{${a.tex}}{${b.tex}}`, true, plain ? "fraction" : "other");
}
function product(a: Piece, b: Piece): Piece {
  // 2 3 would be 23, and 2 with a half beside it would be two and a half
  const sign = b.first === "digit" || (b.first === "fraction" && a.last === "digit");
  return joined(a, sign ? " \\times " : " \\, ", b, LEVEL.product);
}

const L = LEVEL;
/** The braces make the base one thing: without them KaTeX leaves out the spaces inside a tagged (a + b). */
const raised = (a: Piece, by: string, tall = false): Piece => ({ ...a, tex: `{${a.tex}}^{${by}}`, level: L.whole, last: "other", tall: a.tall || tall });
/** -a, whatever it is that is negated. */
const negative = (a: Piece): Piece => ({ ...a, tex: `-${a.tex}`, level: L.product, first: "minus" });
/** Functions LaTeX has a command for; the others are \operatorname. */
const LATEX_FN = new Set(["sin", "cos", "tan", "arcsin", "arccos", "arctan", "cot", "sec", "csc", "sinh", "cosh", "tanh", "ln", "log", "exp", "min", "max"]);
const picked = (inputs: string[]): Rule => (put, field) => {
  const fn = field("FN");
  return call(LATEX_FN.has(fn) ? `\\${fn}` : `\\operatorname{${fn}}`, inputs.map((q, i) => {
    const p = put(q, inputs.length > 1 ? L.or : 0), name = T.fnParams[fn]?.[i];
    return name ? { ...p, tex: `${words(`${name}:`)}\\,${p.tex}` } : p;
  }));
};
/** Reaches over what is multiplied (`least`), and ends at the next + or -. */
const big = (sign: string, least: Level): Rule => (put, field, named) => {
  const from = put("FROM"), to = put("TO"), each = put("EACH", least, "after a sign");
  return { tex: `${sign}_{${named(field("INDEX")).tex} = ${from.tex}}^{${to.tex}} ${each.tex}`, level: L.product, first: "other", last: "sum", tall: true };
};
/** if - then - otherwise. When the otherwise is one of these again, its rows follow and it is one list. */
function cases(value: Piece, when: Piece, otherwise: Piece): Piece {
  const rows: Piece["rows"] = [[value.tex, when.tex], ...(otherwise.rows ?? [[otherwise.tex, words(T.otherwise)] as [string, string]])];
  return { ...whole(`\\begin{cases} ${rows.map((row) => row.join(" & ")).join(" \\\\ ")} \\end{cases}`, true), level: L.cases, rows };
}
export const RULES: Readonly<Record<string, Rule>> = {
  op_add: between("+", L.sum, L.sum, L.sum),
  op_subtract: between("-", L.sum, L.sum, L.mod),
  op_multiply: (put) => product(put("A", L.product, "before a factor"), put("B", L.product, "after a sign")),
  op_divide: (put) => fraction(put("A"), put("B")),
  op_mod: between("\\bmod", L.mod, L.whole, L.whole),
  op_round: (put) => call("\\operatorname{round}", [put("A")]),
  op_gt: between(">", L.compare, L.sum, L.sum),
  op_lt: between("<", L.compare, L.sum, L.sum),
  op_equals: between("=", L.compare, L.sum, L.sum),
  op_ge: between("\\ge", L.compare, L.sum, L.sum),
  op_le: between("\\le", L.compare, L.sum, L.sum),
  op_ne: between("\\ne", L.compare, L.sum, L.sum),
  op_and: between("\\land", L.and, L.and, L.and),
  op_or: between("\\lor", L.or, L.or, L.or),
  op_not: (put) => { const a = put("A", L.whole); return { ...a, tex: `\\lnot ${a.tex}`, level: L.not, first: "other" }; },
  op_power: (put) => { const a = put("A", L.atom), b = put("B"); return raised(a, b.tex, b.tall); },
  op_sqrt: (put) => { const a = put("A"); return whole(`\\sqrt{${a.tex}}`, a.tall); },
  op_root: (put) => { const a = put("A"), n = put("B"); return whole(`\\sqrt[{${n.tex}}]{${a.tex}}`, a.tall || n.tall); },
  op_abs: (put) => enclose("\\lvert ", [put("A")], "\\rvert "),
  op_floor: (put) => enclose("\\lfloor ", [put("A")], "\\rfloor "),
  op_ceil: (put) => enclose("\\lceil ", [put("A")], "\\rceil "),
  op_negate: (put) => negative(put("A", L.product, "after a sign")),
  op_degrees: (put) => raised(put("A", L.atom), "\\circ"),
  op_log: (put) => call(`\\log_{${put("A").tex}}`, [put("B")]),
  op_constant: (_, field) => atom(field("FN") === "pi" ? "\\pi" : `\\mathrm{${field("FN")}}`),
  op_fn1: picked(["A"]),
  op_fn2: picked(["A", "B"]),
  op_fn3: picked(["A", "B", "C"]),
  op_sum: big("\\sum", L.product),
  op_product: big("\\prod", L.whole),
  op_choose: (put) => cases(put("A", L.or), put("COND", L.or), put("B", 0)),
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
    p = atom(m[2]!, false, "digit");
    if (m[3]) p = { ...p, tex: `${p.tex} \\times 10^{${Number(m[3])}}`, level: L.product };
  } else if (/^-?Infinity$/.test(text)) p = atom("\\infty");
  else return null;
  return text.startsWith("-") ? negative(p) : p;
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
function named(leaf: Leaf, letter: boolean): Piece {
  if (letter && /^[A-Za-z]$|^(?=\p{L})\p{Script=Greek}$/u.test(leaf.text)) return atom(`\\textcolor{${leaf.ink}}{${leaf.text}}`);
  return atom(`\\colorbox{${leaf.fill}}{\\textcolor{${leaf.ink}}{${words(leaf.text)}}}`, true);
}

/** `leaf` says what to call a block that has no rule. Colours are #rrggbb. */
export function blockTex(root: BlockState, leaf: (b: BlockState) => Leaf, rules: Readonly<Record<string, Rule>> = RULES): BlockTex {
  const blocks: BlockState[] = [];
  const write = (b: BlockState, least: number, beside: Beside): Piece => {
    const i = blocks.push(b) - 1;
    const put: Put = (input, needs = 0, beside) => {
      const c = b.inputs?.[input], child = c?.block ?? c?.shadow;
      return child ? write(child, needs, beside) : atom("\\square");
    };
    const typed = b.type === "la_number" ? b.fields?.NUM : b.type === "la_text" ? b.fields?.TEXT : undefined;
    let p = Object.hasOwn(rules, b.type) ? rules[b.type]!(put, (name) => String(b.fields?.[name] ?? ""), (text) => named({ ...leaf(b), text }, true)) : (typed === undefined ? null : typedNumber(typed)) ?? named(leaf(b), b.type === "data_get" || b.type === "op_index" || isParamBlock(b.type));
    if (p.level < least || (beside === "after a sign" && p.first === "minus") || (beside === "before a factor" && p.last === "sum")) p = enclose("(", [p], ")");
    const tag = (tex: string): string => `\\htmlData{b=${i}}{${tex}}`; // the brackets belong to what is in them
    // rows that go on in the list of another block are tagged cell by cell: a tag cannot hold an &
    return { ...p, tex: tag(p.tex), ...(p.rows ? { rows: p.rows.map(([value, when]) => [tag(value), tag(when)] as [string, string]) } : {}) };
  };
  return { tex: write(root, 0, undefined).tex, blocks };
}

/** For KaTeX's `trust`: the one command that writes data-b, and no other. */
export const trust = (c: { command: string }): boolean => c.command === "\\htmlData";
