// What a block of the sciences is made of, said with simpler blocks: one formula each, as a textbook has it. explode.ts puts it where the block stood.
// The program does not work by these: calc.ts has ways that stay right at the far ends, where a formula as it is written overflows or loses digits. test/definitions.test.mjs
// holds the two against each other where both are good. What takes a loop or many steps (gcd, Γ, what remembers) is not here yet: ai-docs/workorders/math-blocks.md, 23.
// Written as text and read by the little parser below: + - * / ^, comparisons, if(this, then, else), |x|, a function by its name, integral(t, from, to, of what), product(k, from, to, of what).
// A formula uses blocks that can themselves be taken apart, one layer at a time. No Blockly in here. created 2026-12-30 by Claude Code
import { CURVE_BLOCK, calcOf, inputsOf } from "./calc.ts";
import { type BlockState, FORMULA, INDEX_BLOCK, WHERE, WHERE_NAME } from "./project.ts";
import { CONVERSIONS } from "./quantities.ts";

/** `of`: what its inputs are called in it, in their order; those of a curve go by the names they have in files. `where`: names for what is used more than once. */
export interface Definition { of: string; is: string; where?: readonly [string, string][] }
const d = (of: string, is: string, ...where: [string, string][]): Definition => ({ of, is, ...(where.length ? { where } : {}) });

const curves: Readonly<Record<string, Definition>> = {
  step: d("x threshold", "if(x >= threshold, 1, 0)"),
  relu: d("x slope", "if(x >= 0, x, slope * x)"),
  sigmoid: d("x steepness", "1 / (1 + e^(-(steepness * x)))"),
  tanh: d("x", "1 - 2 / (e^(2 * x) + 1)"),
  softplus: d("x sharpness", "ln(1 + e^(sharpness * x)) / sharpness"),
  silu: d("x steepness", "x * sigmoid(x, steepness)"),
  gelu: d("x", "x * normalP(x)"),
  gelu_tanh: d("x", "1 / 2 * x * (1 + tanh(sqrt(2 / pi) * (x + 0.044715 * x^3)))"),
  lif_rate: d("current timeConstant refractory", "if(current <= 1, 0, 1000 / (refractory + timeConstant * ln(1 + 1 / (current - 1))))"),
  hill: d("concentration halfResponse hillCoefficient", "1 / (1 + (halfResponse / concentration)^hillCoefficient)"),
  michaelis_menten: d("substrate maxRate halfRate", "maxRate * substrate / (halfRate + substrate)"),
  call_payoff: d("price strike", "max(price - strike, 0)"),
  discount: d("years rate", "e^(-(rate * years))"),
  spring: d("displacement stiffness", "-(stiffness * displacement)"),
  resonance: d("frequencyRatio dampingRatio", "1 / sqrt((1 - frequencyRatio^2)^2 + (2 * dampingRatio * frequencyRatio)^2)"),
  maxwell: d("time relaxationTime", "e^(-(time / relaxationTime))"),
  weibull: d("stress scale shape", "if(stress <= 0, 0, 1 - e^(-((stress / scale)^shape)))"),
  holling2: d("prey searchRate handlingTime", "searchRate * prey / (1 + searchRate * handlingTime * prey)"),
  logistic_growth: d("population growthRate capacity", "growthRate * population * (1 - population / capacity)"),
};
/** By type, and the function where the block has a menu of them. */
export const DEFINITIONS: Readonly<Record<string, Definition>> = {
  ...Object.fromEntries(Object.entries(curves).map(([k, v]) => [`${CURVE_BLOCK}:${k}`, v])),
  ...Object.fromEntries(Object.entries(CONVERSIONS).map(([k, q]) => [`op_unit:${k}`, d("x", q.is)])),
  op_abs: d("x", "if(x < 0, -x, x)"), "op_fn1:sign": d("x", "if(x > 0, 1, if(x < 0, -1, 0))"), op_percent: d("x", "x / 100"),
  op_round: d("x", "floor(x + 1 / 2)"), op_ceil: d("x", "-floor(-x)"), "op_fn1:trunc": d("x", "if(x < 0, ceil(x), floor(x))"), "op_fn1:fract": d("x", "x - floor(x)"),
  op_mod: d("a b", "a - b * quotient(a, b)"), op_quotient: d("a b", "floor(a / b)"), "op_fn2:lcm": d("a b", "if(g = 0, 0, abs(a * b) / g)", ["g", "gcd(a, b)"]),
  op_dms: d("a b c", "if(a < 0, -1, 1) * (abs(a) + b / 60 + c / 3600)"), op_bitnot: d("x", "-x - 1"),
  "op_fn2:min": d("a b", "if(a < b, a, b)"), "op_fn2:max": d("a b", "if(a > b, a, b)"), "op_fn3:min": d("a b c", "min(min(a, b), c)"), "op_fn3:max": d("a b c", "max(max(a, b), c)"),
  "op_fn3:clamp": d("x a b", "min(max(x, a), b)"),

  op_sqrt: d("x", "x^(1 / 2)"), op_root: d("x n", "if(both(x < 0, mod(n, 2) = 1), -((-x)^(1 / n)), x^(1 / n))"),
  "op_fn1:exp": d("x", "e^x"), "op_fn1:log": d("x", "ln(x) / ln(10)"), op_log: d("b x", "ln(x) / ln(b)"),
  "op_constant:phi": d("", "(1 + sqrt(5)) / 2"), "op_constant:sqrt2": d("", "sqrt(2)"),
  "op_fn1:tan": d("x", "sin(x) / cos(x)"), "op_fn1:cot": d("x", "cos(x) / sin(x)"), "op_fn1:sec": d("x", "1 / cos(x)"), "op_fn1:csc": d("x", "1 / sin(x)"), "op_fn1:sind": d("x", "sin(degrees(x))"), "op_fn1:cosd": d("x", "cos(degrees(x))"), "op_fn1:tand": d("x", "sin(degrees(x)) / cos(degrees(x))"),
  "op_fn1:sinh": d("x", "(e^x - e^(-x)) / 2"), "op_fn1:cosh": d("x", "(e^x + e^(-x)) / 2"), "op_fn1:tanh": d("x", "sinh(x) / cosh(x)"),
  "op_fn1:asinh": d("x", "ln(x + sqrt(x^2 + 1))"), "op_fn1:acosh": d("x", "ln(x + sqrt(x^2 - 1))"), "op_fn1:atanh": d("x", "1 / 2 * ln((1 + x) / (1 - x))"),
  op_degrees: d("x", "x * pi / 180"), op_gradians: d("x", "x * pi / 200"), "op_fromradians:degrees": d("x", "x * 180 / pi"), "op_fromradians:gradians": d("x", "x * 200 / pi"),
  "op_fn2:hypot": d("x y", "sqrt(x^2 + y^2)"), "op_fn3:hypot": d("x y z", "sqrt(x^2 + y^2 + z^2)"), "op_polar:x": d("r θ", "r * cos(θ)"), "op_polar:y": d("r θ", "r * sin(θ)"),

  "op_factorial:single": d("n", "product(k, 1, n, k)"), "op_choosing:permutations": d("n r", "product(k, n - r + 1, n, k)"), "op_choosing:combinations": d("n r", "permutations(n, r) / factorial(r)"),
  "op_fn1:erf": d("x", "2 / sqrt(pi) * integral(t, 0, x, e^(-(t^2)))"), "op_fn1:erfc": d("x", "1 - erf(x)"),
  "op_normal:P": d("t", "erfc(-t / sqrt(2)) / 2"), "op_normal:Q": d("t", "abs(erf(t / sqrt(2))) / 2"), "op_normal:R": d("t", "erfc(t / sqrt(2)) / 2"),
  "op_fn2:beta": d("a b", "gamma(a) * gamma(b) / gamma(a + b)"), "op_fn2:besselj": d("n x", "1 / pi * integral(t, 0, pi, cos(n * t - x * sin(t)))"),

  "op_physical:reduced_planck": d("", "planck() / (2 * pi)"), "op_physical:flux_quantum": d("", "planck() / (2 * charge())"), "op_physical:conductance_quantum": d("", "2 * charge()^2 / planck()"),
  "op_physical:gas": d("", "avogadro() * boltzmann()"), "op_physical:faraday": d("", "avogadro() * charge()"), "op_physical:molar_volume": d("", "gas() * 273.15 / 100000"),
  "op_physical:stefan_boltzmann": d("", "pi^2 / 60 * boltzmann()^4 / (hbar()^3 * light()^2)"), "op_physical:first_radiation": d("", "2 * pi * planck() * light()^2"), "op_physical:second_radiation": d("", "planck() * light() / boltzmann()"),

  "op_fn3:lerp": d("a b t", "a + (b - a) * t"), "op_fn2:step": d("a x", "if(x < a, 0, 1)"), "op_fn3:smoothstep": d("a b x", "t^2 * (3 - 2 * t)", ["t", "clamp((x - a) / (b - a), 0, 1)"]),
  "op_fn2:pingpong": d("x l", "if(l = 0, 0, abs(mod(x - l, 2 * l) - l))"),
  "op_remap:remap": d("x a b c d", "c + (d - c) * (x - a) / (b - a)"), "op_remap:clamped": d("x a b c d", "c + (d - c) * clamp((x - a) / (b - a), 0, 1)"),
  op_squareloss: d("x t", "(x - t)^2"), op_binaryloss: d("x t", "-(t * ln(p) + (1 - t) * ln(1 - p))", ["p", "sigmoid(x, 1)"]),
};

const keyOf = (type: string, fn: unknown): string => (fn === undefined || fn === null ? type : `${type}:${String(fn)}`);
export const definitionOf = (type: string, fn: unknown): Definition | undefined => { const key = keyOf(type, fn); return Object.hasOwn(DEFINITIONS, key) ? DEFINITIONS[key] : undefined; };

// ---- from the text to blocks ----

type Json = Record<string, unknown>;
type Value = { shadow?: BlockState; block?: BlockState };
const number = (NUM: number): BlockState => ({ type: "la_number", fields: { NUM } }) as BlockState;
/** As a socket has it when it comes out of the palette: a number can be typed there, also after what is in it is gone. */
const socket = (b: BlockState): Value => (b.type === "la_number" ? { shadow: b } : { shadow: number(0), block: b });
const make = (type: string, inputs: Record<string, BlockState>, fields?: Json, extraState?: Json): BlockState =>
  ({ type, ...(fields ? { fields } : {}), inputs: Object.fromEntries(Object.entries(inputs).map(([k, b]) => [k, b.type === "op_and" || /^op_(gt|lt|ge|le|equals)$/.test(b.type) ? { block: b } : socket(b)])), ...(extraState ? { extraState } : {}) }) as BlockState;
const ABC = ["A", "B", "C"], abc = (args: BlockState[]): Record<string, BlockState> => Object.fromEntries(args.map((b, i) => [ABC[i]!, b]));
/** What a name with brackets after it is: the type of a block, and the function on it. */
const CALLS: Readonly<Record<string, string>> = {
  ...Object.fromEntries("sin cos sinh cosh tanh ln erf erfc gamma".split(" ").map((f) => [f, `op_fn1:${f}`])), sqrt: "op_sqrt", abs: "op_abs", floor: "op_floor", ceil: "op_ceil", degrees: "op_degrees", mod: "op_mod", quotient: "op_quotient",
  min: "op_fn2:min", max: "op_fn2:max", gcd: "op_fn2:gcd", clamp: "op_fn3:clamp", factorial: "op_factorial:single", permutations: "op_choosing:permutations", normalP: "op_normal:P", both: "op_and",
  planck: "op_physical:planck", hbar: "op_physical:reduced_planck", charge: "op_physical:elementary_charge", avogadro: "op_physical:avogadro", boltzmann: "op_physical:boltzmann", gas: "op_physical:gas", light: "op_physical:light_speed",
};
const SIGNS: Readonly<Record<string, [type: string, holds: number]>> = {
  "<": ["op_lt", 1], ">": ["op_gt", 1], "<=": ["op_le", 1], ">=": ["op_ge", 1], "=": ["op_equals", 1], "+": ["op_add", 2], "-": ["op_subtract", 2], "*": ["op_multiply", 3], "/": ["op_divide", 3], "^": ["op_power", 5],
};
/** `names`: what a name stands for, by the id of what gives it. `tables`: there may be many numbers in them, and a power is that of each. */
function read(text: string, names: ReadonlyMap<string, string>, id: () => string, tables: boolean): BlockState {
  const words = text.match(/\d+(?:\.\d+)?|[\p{L}_][\p{L}\d_]*|[<>]=|\S/gu) ?? [];
  let at = 0;
  const wrong = (): never => { throw new Error(`cannot read "${text}" at ${words[at] ?? "its end"}`); };
  const take = (word: string): void => { if (words[at++] !== word) { at--; wrong(); } };
  const piece = (index: string): BlockState => ({ type: INDEX_BLOCK, extraState: { index } }) as BlockState;
  function whole(holds: number, known: ReadonlyMap<string, string>): BlockState {
    let left = one(known);
    for (;;) {
      const sign = SIGNS[words[at] ?? ""];
      if (!sign || sign[1] < holds) return left;
      at++;
      left = make(tables && sign[0] === "op_power" ? "op_powereach" : sign[0], { A: left, B: whole(sign[1] + 1, known) });
    }
  }
  function one(known: ReadonlyMap<string, string>): BlockState {
    const word = words[at++] ?? wrong();
    if (/^\d/.test(word)) return number(Number(word));
    if (word === "(") { const b = whole(0, known); take(")"); return b; }
    if (word === "-") { const b = whole(4, known); return b.type === "la_number" ? number(-(b.fields as { NUM: number }).NUM) : make("op_negate", { A: b }); }
    const index = known.get(word);
    if (index !== undefined) return piece(index);
    if (word === "e" || word === "pi") return make("op_constant", {}, { FN: word });
    take("(");
    if (word === "integral" || word === "product") {
      const letter = words[at++]!, own = id();
      take(","); const FROM = whole(0, known); take(","); const TO = whole(0, known); take(","); const EACH = whole(0, new Map([...known, [letter, own]])); take(")");
      return make(`op_${word}`, { FROM, TO, EACH }, { INDEX: letter }, { index: own });
    }
    const args: BlockState[] = [];
    while (words[at] !== ")") { if (args.length) take(","); args.push(whole(0, known)); }
    at++;
    if (word === "if") return make("op_choose", { COND: args[0]!, A: args[1]!, B: args[2]! });
    if (word === "sigmoid") return make(CURVE_BLOCK, { x: args[0]!, steepness: args[1]! }, { FN: "sigmoid" });
    const [type, FN] = (CALLS[word] ?? wrong()).split(":");
    return make(type!, abc(args), FN ? { FN } : undefined);
  }
  const all = whole(0, names);
  if (at < words.length) wrong();
  return all;
}

/** A formula in the place of this block: what was in its sockets is handed to names after it, once each; a socket with nothing but a name in it goes by that name. Undefined: there is
    no definition of it here. `words`: what is written in front of the sockets of a curve, in order; its names are those. `inside`: it stands in a formula, and needs none around it
    when it has no names of its own. `tables`: what is in a socket may be a table. The block is of each number in it, and so is the formula then. */
export function explode(b: BlockState, words?: readonly string[], inside = false, tables = false, id: () => string = () => crypto.randomUUID()): BlockState | undefined {
  const fn = (b.fields as Json | undefined)?.FN, found = definitionOf(b.type, fn);
  if (!found) return undefined;
  const calc = calcOf(b.type), called = found.of.split(" ").filter(Boolean), inputs = calc ? inputsOf(calc, fn) : ABC.slice(0, called.length);
  const names = new Map<string, string>(), where: string[] = [], fields: Json = {}, values: Record<string, Value> = {};
  const line = (name: string, shown: string, value: Value): void => { const q = id(); where.push(q); fields[WHERE_NAME + q] = shown; values[WHERE + q] = value; names.set(name, q); };
  called.forEach((name, i) => {
    const value = (b.inputs?.[inputs[i]!] as Value | undefined) ?? socket(number(0));
    if (value.block?.type === INDEX_BLOCK) names.set(name, (value.block.extraState as { index: string }).index); else line(name, words?.[i] ?? name, value);
  });
  for (const [name, is] of found.where ?? []) { const value = socket(read(is, names, id, tables)); line(name, name, value); }
  const body = read(found.is, names, id, tables);
  if (inside && !where.length) return body;
  return { type: FORMULA, ...(where.length ? { fields, extraState: { where } } : {}), inputs: { BODY: socket(body), ...values } } as BlockState;
}
