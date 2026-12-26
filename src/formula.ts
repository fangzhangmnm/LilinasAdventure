// A formula written in LaTeX -> numbers in, one number out. It only calculates: no assignments, no variables of the
// project, no chance, no scripts. Every letter is a socket on the block and is read once each time.
// What can be read in two ways is refused with a reason, never guessed; so is everything it cannot calculate.
// Radians. ^\circ turns degrees into them. The functions come from exact-math: the same bits on every machine.
// created 2026-12-26 by Claude Code
/*! Trigonometric, exponential and logarithmic functions derived from fdlibm: Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
 *  Developed at SunPro, a Sun Microsystems, Inc. business. Permission to use, copy, modify, and distribute this software is freely granted,
 *  provided that this notice is preserved. */
import * as M from "./exact-math/exact.ts";
import { T } from "./strings.ts";

const F = T.formula;
export class FormulaError extends Error {}
const fail = (why: string): never => { throw new FormulaError(why); };

// ---- what it can calculate -----------------------------------------------------------------------------

const DEGREE = Math.PI / 180;
/** Rounds down, so the result has the sign of b; the same as the "remainder" block, Python and GLSL. */
const mod = (a: number, b: number): number => { const r = a % b; return r !== 0 && r < 0 !== b < 0 ? r + b : r; };
const clamp = (x: number, lo: number, hi: number): number => Math.min(Math.max(x, lo), hi);
interface Fn { least: number; most: number; run: (...a: number[]) => number }
const one = (run: (x: number) => number): Fn => ({ least: 1, most: 1, run });
const fn = (least: number, most: number, run: Fn["run"]): Fn => ({ least, most, run });

/** Names LaTeX has a command for: \sin and so on. */
const LATEX_FN: Record<string, Fn> = {
  sin: one(M.sin), cos: one(M.cos), tan: one(M.tan), cot: one((x) => 1 / M.tan(x)), sec: one((x) => 1 / M.cos(x)), csc: one((x) => 1 / M.sin(x)),
  arcsin: one(M.asin), arccos: one(M.acos), arctan: one(M.atan), sinh: one(M.sinh), cosh: one(M.cosh), tanh: one(M.tanh),
  exp: one(M.exp), ln: one(M.log), log: one(M.log10), min: fn(1, Infinity, Math.min), max: fn(1, Infinity, Math.max),
};
/** The others are written \operatorname{name}(...). Names and meanings as in GLSL and Python. */
const NAMED_FN: Record<string, Fn> = {
  asinh: one(M.asinh), acosh: one(M.acosh), atanh: one(M.atanh), atan2: fn(2, 2, M.atan2),
  hypot: fn(2, 3, (x, y, z) => M.hypot(x!, y!, z ?? 0)),
  clamp: fn(3, 3, clamp as Fn["run"]), lerp: fn(3, 3, (a, b, t) => a! + (b! - a!) * t!),
  step: fn(2, 2, (edge, x) => (x! < edge! ? 0 : 1)), smoothstep: fn(3, 3, (a, b, x) => { const t = clamp((x! - a!) / (b! - a!), 0, 1); return t * t * (3 - 2 * t); }),
  sign: one(Math.sign), abs: one(Math.abs), fract: one((x) => x - Math.floor(x)), mod: fn(2, 2, mod as Fn["run"]),
  floor: one(Math.floor), ceil: one(Math.ceil), round: one(Math.round), trunc: one(Math.trunc),
};
export const FUNCTIONS: readonly string[] = [...Object.keys(LATEX_FN), ...Object.keys(NAMED_FN)];
const own = <V>(table: Record<string, V>, name: string): V | undefined => (Object.hasOwn(table, name) ? table[name] : undefined);

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ϵ", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ", iota: "ι", kappa: "κ", lambda: "λ",
  mu: "μ", nu: "ν", xi: "ξ", rho: "ρ", varrho: "ϱ", sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", phi: "ϕ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
};
const COMPARE: Record<string, (a: number, b: number) => boolean> = {
  "<": (a, b) => a < b, ">": (a, b) => a > b, "=": (a, b) => a === b, "\\lt": (a, b) => a < b, "\\gt": (a, b) => a > b,
  "\\le": (a, b) => a <= b, "\\leq": (a, b) => a <= b, "\\ge": (a, b) => a >= b, "\\geq": (a, b) => a >= b, "\\ne": (a, b) => a !== b, "\\neq": (a, b) => a !== b,
};
const AND = ["\\land", "\\wedge", "且", "and"], OR = ["\\lor", "\\vee", "或", "or"], NOT = ["\\lnot", "\\neg"], ELSE = ["否则", "其他", "其它", "otherwise", "else"];

// ---- reading -------------------------------------------------------------------------------------------

/** `s`: what it is. A command keeps its backslash; \text{...} is kind "text" with the words in it. */
interface Token { kind: "number" | "letter" | "command" | "text" | "mark" | "end"; s: string }
const SPACES = new Set(["\\,", "\;", "\\:", "\\!", "\\ ", "\\quad", "\\qquad", "\\displaystyle", "\\textstyle", "\\limits", "\\nolimits"]);
const SAME: Record<string, string> = { "\\dfrac": "\\frac", "\\tfrac": "\\frac", "\\ast": "*", "\\times": "*", "\\cdot": "*", "\\div": "/", "\\vert": "|", "\\lbrack": "[", "\\rbrack": "]", "\\{": "\\lbrace", "\\}": "\\rbrace" };

function tokens(tex: string): Token[] {
  const out: Token[] = [];
  const word = (at: number): [string, number] => { // {...} after \text and the like
    const m = /^\s*\{([^{}\\]*)\}/.exec(tex.slice(at));
    return m ? [m[1]!.trim(), at + m[0].length] : fail(F.textBraces);
  };
  let side = "";
  const push = (kind: Token["kind"], s: string): void => {
    if (side) {
      if (s === ".") fail(F.oneSided);
      if (s === "|") { kind = "command"; s = side === "\\left" ? "\\lvert" : "\\rvert"; }
      side = "";
    }
    out.push({ kind, s });
  };
  for (let i = 0; i < tex.length;) {
    const rest = tex.slice(i);
    let m: RegExpExecArray | null;
    if ((m = /^[\s~]+/.exec(rest))) { i += m[0].length; continue; }
    if (rest[0] === "%") fail(F.percent);
    if (!side && (m = /^(\d+(?:\.\d+)?|\.\d+)/.exec(rest))) { push("number", m[0]); i += m[0].length; continue; }
    if ((m = /^\\(?:[a-zA-Z]+|.)/su.exec(rest))) {
      const c = m[0];
      i += c.length;
      if (SPACES.has(c)) continue;
      if (c === "\\left" || c === "\\right") { side = c; continue; }
      if (c === "\\text" || c === "\\operatorname" || c === "\\mathrm") {
        const [w, next] = word(i);
        i = next;
        if (!w) fail(F.textEmpty);
        if (!/^[\p{L}\p{N} _-]+$/u.test(w)) fail(F.textMarks(w));
        if (c === "\\operatorname") out.push({ kind: "command", s: `\\${w}` });
        else if (c === "\\mathrm") out.push(w === "e" ? { kind: "letter", s: "e" } : fail(F.mathrm(w)));
        else out.push({ kind: "text", s: w });
        continue;
      }
      if (c === "\\begin" || c === "\\end") {
        const [w, next] = word(i);
        i = next;
        if (w !== "cases") fail(F.unknown(`${c}{${w}}`));
        out.push({ kind: "command", s: `${c}{cases}` });
        continue;
      }
      push("command", own(SAME, c) ?? c);
      continue;
    }
    if ((m = /^[a-zA-Z]+/.exec(rest))) {
      const name = FUNCTIONS.find((f) => f.length > 1 && m![0].includes(f));
      if (name) fail(F.bareName(name, own(LATEX_FN, name) ? `\\${name}` : `\\operatorname{${name}}`));
      for (const c of m[0]) out.push({ kind: "letter", s: c });
      i += m[0].length;
      continue;
    }
    const c = String.fromCodePoint(rest.codePointAt(0)!);
    if (/[-+*/()[\]{}^_&|<>=,.!']/.test(c)) push("mark", c);
    else if (/\p{L}/u.test(c)) fail(F.words(/^[\p{L}\p{N}]+/u.exec(rest)![0]));
    else fail(F.unknown(c));
    i += c.length;
  }
  out.push({ kind: "end", s: "" });
  return out;
}

/** The values of the sockets, and of the letters under \sum and \prod that are going round. */
interface Now { slots: readonly number[]; bound: number[]; trouble: (t: Trouble) => void }
type Run = (now: Now) => number;
type Test = (now: Now) => boolean;
export type Trouble = "no-case" | "bounds";
export interface Formula { /** Names of the sockets, in the order they first come up. */ slots: string[]; run: Run }

const MULTIPLY = "*", DIVIDE = "/";
function parse(tex: string): Formula {
  const list = tokens(tex), slots: string[] = [], bound: string[] = [], everBound = new Set<string>();
  let at = 0;
  const now = (): Token => list[at]!;
  const is = (...s: string[]): boolean => now().kind !== "text" && s.includes(now().s);
  const isText = (...s: string[]): boolean => now().kind === "text" && s.includes(now().s);
  const eat = (s: string): boolean => (is(s) ? (at++, true) : false);
  const name = (t: Token): string => (t.kind === "text" ? `\\text{${t.s}}` : t.s);
  const need = (s: string): void => { if (!eat(s)) fail(now().kind === "end" ? F.missingAtEnd(s) : F.missing(s, name(now()))); };

  function slot(id: string): Run {
    const b = bound.lastIndexOf(id);
    if (b >= 0) return (n) => n.bound[b]!;
    let i = slots.indexOf(id);
    if (i < 0) i = slots.push(id) - 1;
    return (n) => n.slots[i]!;
  }

  /** Something in braces, or the one token LaTeX takes without them. */
  function group(): Run {
    if (eat("{")) { const r = sum(); need("}"); return r; }
    const t = now();
    if (t.kind === "number" && t.s.length > 1) fail(F.braces(t.s));
    if (t.kind === "number" || t.kind === "letter" || (t.kind === "command" && (own(GREEK, t.s.slice(1)) || t.s === "\\pi"))) return atom();
    return fail(t.kind === "end" ? F.unfinished : F.bracesNeeded(name(t)));
  }

  function sum(): Run {
    const first = is("-") ? "-" : "";
    if (is("+", "-")) at++;
    let total = null as Run | null, terms = 0;
    for (let sign = first; ; ) {
      const t = term();
      const more = is("+", "-");
      if (t.open && more) fail(F.sumEnd(t.open));
      if (t.mod && (more || terms > 0 || first)) fail(F.modAlone);
      const left: Run | null = total, right = t.run, minus = sign === "-";
      total = left === null ? (minus ? (n) => -right(n) : right) : minus ? (n) => left(n) - right(n) : (n) => left(n) + right(n);
      terms++;
      if (!more) break;
      sign = now().s;
      at++;
      if (is("+", "-")) fail(F.twoSigns);
    }
    if (is("\\pm", "\\mp")) fail(F.unknown(now().s));
    return total!;
  }

  /** `open`: ends in a \sum or \prod whose reach would not be clear if anything came after it. */
  interface Term { run: Run; mod: boolean; open: string | null }
  function term(): Term {
    let f = factor(true), run = f.run, open = f.open, many = false, divided = false;
    for (;;) {
      const op = is(MULTIPLY) ? "*" : is(DIVIDE) ? "/" : is("\\bmod") ? "%" : starts() ? "" : null;
      if (op === null) return { run, mod: false, open };
      if (open) fail(F.sumEnd(open));
      const left = run;
      if (op) at++;
      else {
        if (now().kind === "number") fail(F.numberAfter(now().s));
        if (divided) fail(F.divideThen);
      }
      f = factor(op === "" || op === "*");
      const right = f.run;
      open = f.open;
      if (op === "%") {
        if (many || is(MULTIPLY, DIVIDE, "\\bmod") || starts()) fail(F.modAlone);
        return { run: (n) => mod(left(n), right(n)), mod: true, open };
      }
      run = op === "/" ? (n) => left(n) / right(n) : (n) => left(n) * right(n);
      many = true;
      divided = op === "/";
    }
  }
  /** Could the next thing be multiplied without a sign? */
  let bars = 0; // plain | that are open and close with the next one
  function starts(): boolean {
    const t = now();
    if (t.kind === "number" || t.kind === "letter") return true;
    if (t.kind === "text") return ![...AND, ...OR, ...ELSE].includes(t.s);
    if (t.s === "|") return bars === 0;
    if (t.kind === "command") return !!(own(GREEK, t.s.slice(1)) || fnOf(t)) || ["\\pi", "\\frac", "\\sqrt", "\\sum", "\\prod", "\\lvert", "\\lfloor", "\\lceil", "\\begin{cases}", "\\lbrace"].includes(t.s);
    return t.s === "(" || t.s === "[" || t.s === "{";
  }
  const fnOf = (t: Token): Fn | undefined => (t.kind === "command" ? own(LATEX_FN, t.s.slice(1)) ?? own(NAMED_FN, t.s.slice(1)) : undefined);

  function factor(sumAllowed: boolean): { run: Run; open: string | null } {
    if (is("\\sum", "\\prod")) {
      const which = now().s;
      if (!sumAllowed) fail(F.sumEnd(which));
      return bigOperator();
    }
    const fn = fnOf(now());
    return { run: fn ? call(fn) : power(atom()), open: null };
  }

  function power(base: Run): Run {
    if (is("_")) fail(F.subscript);
    if (is("!", "'")) fail(F.unknown(now().s));
    if (!eat("^")) return base;
    let r: Run;
    const braced = is("{") && list[at + 1]!.s === "\\circ" && list[at + 2]!.s === "}";
    if (is("\\circ") || braced) { at += braced ? 3 : 1; r = (n) => base(n) * DEGREE; }
    else {
      const e = group();
      r = (n) => M.pow(base(n), e(n));
    }
    if (is("^")) fail(F.twoPowers);
    if (is("_")) fail(F.subscript);
    return r;
  }

  /** The end mark of a bracket, or null when this is no bracket. */
  const closing = (): string | null => (now().kind === "text" ? null : ({ "(": ")", "[": "]", "\\lbrace": "\\rbrace" } as Record<string, string>)[now().s] ?? null);
  /** Inside a bracket a plain | opens anew. */
  function inside<R>(read: () => R): R { const was = bars; bars = 0; const r = read(); bars = was; return r; }

  function atom(): Run {
    const t = now(), close = closing();
    if (close) { at++; const r = inside(sum); if (is(",")) fail(F.comma); need(close); return r; }
    at++;
    if (t.kind === "number") {
      const v = Number(t.s);
      return () => v;
    }
    if (t.kind === "letter") return t.s === "e" ? () => Math.E : slot(t.s);
    if (t.kind === "text") return ELSE.includes(t.s) || AND.includes(t.s) || OR.includes(t.s) ? fail(F.reserved(t.s)) : slot(t.s);
    switch (t.s) {
      case "\\pi": return () => Math.PI;
      case "{": { const r = inside(sum); need("}"); return r; }
      case "\\frac": { const a = inside(group), b = inside(group); return (n) => a(n) / b(n); }
      case "\\sqrt": {
        let degree: Run | null = null;
        if (eat("[")) { degree = inside(sum); need("]"); }
        const x = inside(group);
        if (!degree) return (n) => Math.sqrt(x(n));
        const d = degree;
        return (n) => root(x(n), d(n));
      }
      case "|": case "\\lvert": {
        let x: Run;
        if (t.s === "|") {
          const was = bars;
          bars = 1;
          x = sum();
          need("|");
          bars = was;
          // |a|b|c| is (|a|)b(|c|) as well as |a(|b|)c|
          if (starts() && !is("|") && laterBar()) fail(F.bars);
        } else { x = inside(sum); need("\\rvert"); }
        return (n) => Math.abs(x(n));
      }
      case "\\lfloor": { const x = inside(sum); need("\\rfloor"); return (n) => Math.floor(x(n)); }
      case "\\lceil": { const x = inside(sum); need("\\rceil"); return (n) => Math.ceil(x(n)); }
      case "\\begin{cases}": return inside(cases);
    }
    if (t.kind === "end") return fail(tex.trim() ? F.unfinished : F.empty);
    const greek = own(GREEK, t.s.slice(1));
    if (t.kind === "command" && greek) return slot(greek);
    if (own(COMPARE, t.s)) return fail(F.relation);
    if (t.s === ",") return fail(F.comma);
    if (t.s === "&" || t.s === "\\\\") return fail(F.ampersand);
    return fail(t.kind === "mark" ? F.misplaced(t.s) : F.unknown(t.s));
  }
  function laterBar(): boolean {
    for (let i = at, deep = 0; i < list.length; i++) {
      const s = list[i]!.s;
      if (["(", "[", "{", "\\lbrace"].includes(s)) deep++;
      else if ([")", "]", "}", "\\rbrace"].includes(s)) { if (--deep < 0) return false; }
      else if (deep === 0 && s === "|" && list[i]!.kind !== "text") return true;
      else if (deep === 0 && ["&", "\\\\", ","].includes(s)) return false;
    }
    return false;
  }

  /** \sin x, \sin 2x, \sin(x), \sin^2 x, \max(a, b), \log_2 x */
  function call(f: Fn): Run {
    const title = now().s;
    at++;
    let run = f.run, exponent: Run | null = null;
    if (is("_")) {
      if (title !== "\\log") fail(F.subscript);
      at++;
      const base = group();
      return finish((n, x) => (base(n) === 2 ? M.log2(x[0]!) : base(n) === 10 ? M.log10(x[0]!) : M.log(x[0]!) / M.log(base(n))));
    }
    if (is("^")) {
      at++;
      if (is("\\circ")) fail(F.unknown(`${title}^\\circ`));
      if (list.slice(at, at + 4).map((t) => t.s).join("") === "{-1}") fail(F.inverse(title));
      exponent = group();
    }
    return finish((_, x) => run(...x));

    function finish(go: (n: Now, x: number[]) => number): Run {
      const args = argumentsOf();
      const e = exponent;
      return (n) => { const y = go(n, args.map((a) => a(n))); return e ? M.pow(y, e(n)) : y; };
    }
    function argumentsOf(): Run[] {
      const close = closing();
      if (close) {
        at++;
        const args = inside(() => { const a = [sum()]; while (eat(",")) a.push(sum()); return a; });
        need(close);
        if (args.length < f.least || args.length > f.most) fail(F.count(title, f.least, f.most, args.length));
        if (is("^")) fail(F.powerAfterCall(title));
        if (is("_")) fail(F.subscript);
        return args;
      }
      if (f.most !== 1) fail(F.brackets(title));
      if (is("+", "-")) fail(F.brackets(title));
      if (now().kind === "end") fail(F.unfinished);
      const inner = fnOf(now());
      if (inner) return [call(inner)];
      if (is("\\sum", "\\prod")) fail(F.brackets(title));
      // \sin 2x is the sine of 2x; it ends at the next function or sign
      let x = power(atom());
      while (starts() && !fnOf(now()) && !is("\\sum", "\\prod")) {
        if (closing()) fail(F.reach(title));
        if (now().kind === "number") fail(F.numberAfter(now().s));
        const left = x, right = power(atom());
        x = (n) => left(n) * right(n);
      }
      if (is(DIVIDE)) fail(F.reach(title));
      return [x];
    }
  }

  function bigOperator(): { run: Run; open: string | null } {
    const which = now().s, add = which === "\\sum";
    at++;
    let index = "", from: Run | null = null, to: Run | null = null;
    while (is("_", "^")) {
      if (eat("_")) {
        if (from) fail(F.sumForm(which));
        if (!eat("{")) fail(F.sumForm(which));
        const t = now(), id = t.kind === "command" ? own(GREEK, t.s.slice(1)) : t.kind === "letter" || t.kind === "text" ? t.s : undefined;
        if (!id || id === "e") return fail(F.sumForm(which));
        at++;
        if (!is("=")) fail(F.sumForm(which));
        at++;
        index = id;
        from = inside(sum);
        need("}");
      } else { at++; if (to) fail(F.sumForm(which)); to = inside(group); }
    }
    if (!from || !to) return fail(F.sumForm(which));
    if (bound.includes(index)) fail(F.indexTwice(index));
    const start = from, end = to, place = bound.push(index) - 1;
    everBound.add(index);
    const clear = !!closing() || is("{"), before = at;
    const t = product(which);
    bound.pop();
    const whole = clear && closesAt(before) === at;
    const body = t.run;
    return {
      open: whole ? null : t.open ?? which,
      run: (n) => {
        const a = start(n), b = end(n);
        if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) { n.trouble("bounds"); return NaN; }
        let all = add ? 0 : 1;
        for (let k = a; k <= b; k++) { n.bound[place] = k; const v = body(n); all = add ? all + v : all * v; }
        return all;
      },
    };
  }
  /** What a \sum covers: things multiplied. A single bracket is all of it. */
  function product(which: string): { run: Run; open: string | null } {
    if (is("+", "-")) fail(F.sumEnd(which));
    const before = at, bracket = !!closing() || is("{");
    let f = factor(true), run = f.run;
    if (bracket && closesAt(before) === at && !starts()) return f;
    while (!f.open) {
      const times = is(MULTIPLY);
      if (is(DIVIDE, "\\bmod") || (times && which === "\\prod")) fail(F.sumEnd(which));
      if (!times && !starts()) break;
      if (times) at++;
      else if (now().kind === "number") fail(F.numberAfter(now().s));
      const left = run;
      f = factor(true);
      const right = f.run;
      run = (n) => left(n) * right(n);
    }
    return { run, open: f.open };
  }
  /** Just past the bracket that opens at i. */
  function closesAt(i: number): number {
    for (let deep = 0; i < list.length; i++) {
      const s = list[i]!.s;
      if (["(", "[", "{", "\\lbrace"].includes(s)) deep++;
      else if ([")", "]", "}", "\\rbrace"].includes(s) && --deep === 0) return i + 1;
    }
    return -1;
  }

  function cases(): Run {
    const rows: { value: Run; when: Test | null }[] = [];
    for (;;) {
      if (is("\\end{cases}")) break;
      if (rows.length && rows[rows.length - 1]!.when === null) fail(F.elseLast);
      const value = sum();
      if (own(COMPARE, now().s)) fail(F.caseOrder);
      if (!eat("&")) fail(F.caseForm);
      for (const w of ["if", "如果", "若", "当"]) if (isText(w)) { at++; break; }
      let when: Test | null = null;
      if (isText(...ELSE)) at++; else when = condition();
      rows.push({ value, when });
      if (!eat("\\\\")) break;
    }
    if (!is("\\end{cases}")) fail(now().kind === "end" ? F.missingAtEnd("\\end{cases}") : F.caseForm);
    at++;
    if (!rows.length) fail(F.caseForm);
    return (n) => {
      for (const r of rows) if (!r.when || r.when(n)) return r.value(n);
      n.trouble("no-case");
      return NaN;
    };
  }
  function condition(): Test {
    const isAnd = (): boolean => is(...AND.filter((s) => s[0] === "\\")) || isText(...AND), isOr = (): boolean => is(...OR.filter((s) => s[0] === "\\")) || isText(...OR);
    let t = single();
    const all = isAnd(), any = isOr();
    while (isAnd() || isOr()) {
      if (all ? isOr() : isAnd()) fail(F.andOr);
      at++;
      const left = t, right = single();
      t = any ? (n) => left(n) || right(n) : (n) => left(n) && right(n);
    }
    return t;
  }
  function single(): Test {
    if (is(...NOT)) {
      at++;
      if (!is("(")) fail(F.notBrackets);
      at++;
      const t = condition();
      need(")");
      return (n) => !t(n);
    }
    // a bracket here holds either a condition or a number: see what comes after it
    if (is("(")) {
      const after = list[closesAt(at)], done = after && (["&", "\\\\", "\\end{cases}", ")", "\\land", "\\wedge", "\\lor", "\\vee"].includes(after.s) || (after.kind === "text" && [...AND, ...OR].includes(after.s)));
      if (done) { at++; const t = condition(); need(")"); return t; }
    }
    const parts = [sum()], signs: ((a: number, b: number) => boolean)[] = [];
    while (now().kind !== "text" && own(COMPARE, now().s)) { signs.push(COMPARE[now().s]!); at++; parts.push(sum()); }
    if (!signs.length) fail(F.noCompare);
    return (n) => { // every part is worked out once
      const v = parts.map((p) => p(n));
      return signs.every((c, i) => c(v[i]!, v[i + 1]!));
    };
  }

  const run = sum();
  const t = now();
  if (t.kind !== "end") {
    if (own(COMPARE, t.s)) fail(F.relation);
    if (t.s === ",") fail(F.comma);
    if (t.s === "&" || t.s === "\\\\") fail(F.ampersand);
    fail([")", "]", "}", "\\rbrace", "|", "\\rvert", "\\rfloor", "\\rceil"].includes(t.s) ? F.extra(t.s) : t.kind === "mark" ? F.misplaced(t.s) : F.unknown(name(t)));
  }
  const both = slots.find((s) => everBound.has(s));
  if (both) fail(F.indexAndSlot(both));
  return { slots, run };
}

function root(x: number, n: number): number {
  if (n === 2) return Math.sqrt(x);
  if (n === 3) return M.cbrt(x);
  return x < 0 && Number.isInteger(n) && n % 2 !== 0 ? -M.pow(-x, 1 / n) : M.pow(x, 1 / n);
}

const read = new Map<string, Formula | FormulaError>();
/** Throws a FormulaError that says what is wrong. */
export function readFormula(tex: string): Formula {
  let f = read.get(tex);
  if (!f) {
    try { f = parse(tex); } catch (e) { if (!(e instanceof FormulaError)) throw e; f = e; }
    if (read.size > 500) read.clear();
    read.set(tex, f);
  }
  if (f instanceof FormulaError) throw f;
  return f;
}
export function calculate(f: Formula, slots: readonly number[], trouble: (t: Trouble) => void = () => {}): number {
  return f.run({ slots, bound: [], trouble });
}
