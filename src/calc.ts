// What the mathematics means, numbers in and one number out, each rule once. The blocks (vm.ts) take it from
// here. Radians. Names and meanings as in GLSL and Python.
// The functions come from exact-math: the same bits on every machine.
// created 2026-12-26 by Claude Code
/*! Trigonometric, exponential and logarithmic functions derived from fdlibm: Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
 *  Developed at SunPro, a Sun Microsystems, Inc. business. Permission to use, copy, modify, and distribute this software is freely granted,
 *  provided that this notice is preserved. */
import * as M from "./exact-math/exact.ts";
import { BITS, NORMAL, besselJ, beta, bitNot, combinations, erf, erfc, factorial, fromDms, gamma, gcd, lcm, permutations, quotient, realHarmonic, roundTo, toBase, toDms } from "./numeric.ts";
import { EASES, EASE_WAYS, ease, noise, noise1, noise3, noise4, pingpong, remap, remapClamped } from "./graphics.ts";
import { CONVERSIONS, PHYSICAL } from "./quantities.ts";

export const DEGREE = Math.PI / 180, GRADIAN = Math.PI / 200;
/** Rounds down, so the result has the sign of b; as in Scratch, Python and GLSL. */
export const mod = (a: number, b: number): number => { const r = a % b; return r !== 0 && r < 0 !== b < 0 ? r + b : r; };
export const clamp = (x: number, lo: number, hi: number): number => Math.min(Math.max(x, lo), hi);
export const power = M.pow;
/** The nth root of x; an odd root of a negative number is negative. */
export function root(x: number, n: number): number {
  if (n === 2) return Math.sqrt(x);
  if (n === 3) return M.cbrt(x);
  return x < 0 && Number.isInteger(n) && n % 2 !== 0 ? -M.pow(-x, 1 / n) : M.pow(x, 1 / n);
}

/** What `each` gives for every whole number from `from` to `to`, all added or all multiplied; nothing in between is 0 or 1. Null when an end is no whole number. */
export function series(add: boolean, from: number, to: number, each: (k: number) => number): number | null {
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to)) return null;
  let all = add ? 0 : 1;
  for (let k = from; k <= to; k++) { const v = each(k); all = add ? all + v : all * v; }
  return all;
}
export const logBase = (b: number, x: number): number => (b === 2 ? M.log2(x) : b === 10 ? M.log10(x) : M.log(x) / M.log(b));

/** [sine, cosine] of 0 to 45 degrees. The degree is taken in two parts, and x in two halves so that nothing of the product is lost: 30 gives 0.5 and not the number before it. */
function ofDegrees(x: number): [number, number] {
  if (x === 45) return [Math.SQRT1_2, Math.SQRT1_2]; // so near the middle between two numbers that the two would be rounded apart, and tand(45) would not be 1
  const cut = (v: number): [number, number] => { const c = v * 134217729, high = c - (c - v); return [high, v - high]; };
  const a = x * DEGREE, [p, q] = cut(x), [r, s] = cut(DEGREE), rest = q * s - (a - p * r - q * r - p * s) + x * 2.9486522708701687e-19;
  const sin = M.sin(a), cos = M.cos(a);
  return [sin + rest * cos, cos - rest * sin];
}
/** The sine and the cosine of so many degrees, and the tangent, as sind, cosd and tand of Julia. Whole turns and quarters are taken off first, which loses nothing: 180 gives 0, and tand(90) is infinite. */
function sind(x: number): number {
  const turn = Math.abs(x) % 360, half = turn > 180 ? turn - 180 : turn, r = half > 90 ? 180 - half : half, y = r > 45 ? ofDegrees(90 - r)[1] : ofDegrees(r)[0];
  return (turn > 180) !== x < 0 ? 0 - y : y;
}
function cosd(x: number): number {
  const turn = Math.abs(x) % 360, half = turn > 180 ? 360 - turn : turn, r = half > 90 ? 180 - half : half, y = r > 45 ? ofDegrees(90 - r)[0] : ofDegrees(r)[1];
  return half > 90 ? 0 - y : y;
}
const tand = (x: number): number => sind(x) / cosd(x) + 0; // never -0

/** The functions with a block, by how many numbers they take. The names are written in files. */
export const CONSTANTS = { pi: () => Math.PI, e: () => Math.E, phi: () => (1 + Math.sqrt(5)) / 2, sqrt2: () => Math.SQRT2, euler_gamma: () => 0.5772156649015329 } satisfies Record<string, () => number>;
export const FN1 = {
  sin: M.sin, sind, cosd, tand, cos: M.cos, tan: M.tan, arcsin: M.asin, arccos: M.acos, arctan: M.atan,
  cot: (x: number) => 1 / M.tan(x), sec: (x: number) => 1 / M.cos(x), csc: (x: number) => 1 / M.sin(x),
  sinh: M.sinh, cosh: M.cosh, tanh: M.tanh, asinh: M.asinh, acosh: M.acosh, atanh: M.atanh,
  ln: M.log, log: M.log10, exp: M.exp,
  sign: Math.sign, fract: (x: number) => x - Math.floor(x), round: Math.round, trunc: Math.trunc,
  gamma, erf, erfc,
} satisfies Record<string, (x: number) => number>;
export const FN2 = {
  min: (a: number, b: number) => Math.min(a, b), max: (a: number, b: number) => Math.max(a, b),
  atan2: M.atan2, hypot: (x: number, y: number) => M.hypot(x, y), step: (edge: number, x: number) => (x < edge ? 0 : 1),
  gcd, lcm, beta, besselj: besselJ, pingpong,
} satisfies Record<string, (a: number, b: number) => number>;
export const FN3 = {
  clamp, lerp: (a: number, b: number, t: number) => a + (b - a) * t,
  smoothstep: (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); },
  min: (a: number, b: number, c: number) => Math.min(a, b, c), max: (a: number, b: number, c: number) => Math.max(a, b, c),
  hypot: (x: number, y: number, z: number) => M.hypot(x, y, z),
} satisfies Record<string, (a: number, b: number, c: number) => number>;

/** Which functions of a block can be put in each other's place in its menu: by what they are for. After ai-docs/golden/registry.mjs. A function in none
    of these still works where a block has it (round: op_round is the one that is offered). */
export const FN_GROUPS: Readonly<Record<string, readonly (readonly string[])[]>> = {
  op_fn1: [["trunc", "fract"], ["sign"], ["exp", "ln", "log"], ["sin", "cos", "tan", "cot", "sec", "csc", "arcsin", "arccos", "arctan"], ["sind", "cosd", "tand"], ["sinh", "cosh", "tanh", "asinh", "acosh", "atanh"], ["gamma", "erf", "erfc"]],
  op_fn2: [["min", "max"], ["atan2", "hypot"], ["step"], ["gcd", "lcm"], ["beta"], ["besselj"], ["pingpong"]],
  op_fn3: [["clamp", "min", "max"], ["hypot"], ["lerp", "smoothstep"]],
};

export const sigmoid = (x: number): number => {
  const z = M.exp(-Math.abs(x));
  return x < 0 ? z / (1 + z) : 1 / (1 + z);
};
const softplus = (x: number, b: number) => b === 0 ? NaN : (b > 0 ? Math.max(x, 0) : Math.min(x, 0)) + M.log1p(M.exp(-Math.abs(b * x))) / b;
export const squareLoss = (x: number, target: number) => (x - target) * (x - target);
export const binaryLoss = (x: number, target: number) => (x >= 0 ? x * (1 - target) : -x * target) + M.log1p(M.exp(-Math.abs(x)));
/** x for x above 0, `slope` times x below; never -0. */
const ramp = (x: number, slope: number): number => (x >= 0 ? x : slope * x + 0);
const curve = (field: string, run: (x: number, p: number, q: number) => number, ...inputs: [string, number][]) => ({ field, run: run as Run, inputs });
/** Response curves: one number in, one out, and up to two parameters. An input goes by what it is and not by its place, so that another curve gets only what
    means the same to it; the number is what it begins with. Two sciences that have the same formula have a curve each. The names are written in files.
    What each is and where it is from: ai-docs/golden/registry.mjs and README.md. */
export const CURVES = {
  step: curve("neuron", (x, at) => (x >= at ? 1 : 0), ["x", 1], ["threshold", 0]),
  relu: curve("neuron", ramp, ["x", 1], ["slope", 0]),
  sigmoid: curve("neuron", (x, b) => sigmoid(b * x), ["x", 1], ["steepness", 1]),
  tanh: curve("neuron", (x) => M.tanh(x), ["x", 1]),
  softplus: curve("neuron", softplus, ["x", 1], ["sharpness", 1]),
  silu: curve("neuron", (x, b) => x * sigmoid(b * x), ["x", 1], ["steepness", 1]),
  gelu: curve("neuron", (x) => x * NORMAL.P(x), ["x", 1]),
  gelu_tanh: curve("neuron", (x) => 0.5 * x * (1 + M.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x * x * x))), ["x", 1]),
  /** Times a second. The current is in units of the threshold current, the times in ms. */
  lif_rate: curve("physiology", (i, tau, rest) => (i <= 1 ? 0 : 1000 / (rest + tau * M.log1p(1 / (i - 1)))), ["current", 2], ["timeConstant", 20], ["refractory", 2]),
  hill: curve("biochemistry", (c, half, n) => 1 / (1 + M.pow(half / c, n)), ["concentration", 2], ["halfResponse", 2], ["hillCoefficient", 2]),
  michaelis_menten: curve("biochemistry", (s, most, half) => (most * s) / (half + s), ["substrate", 2], ["maxRate", 2], ["halfRate", 2]),
  call_payoff: curve("finance", (s, k) => Math.max(s - k, 0), ["price", 2], ["strike", 4]),
  discount: curve("finance", (t, r) => M.exp(-r * t), ["years", 2], ["rate", 0.1]),
  spring: curve("mechanics", (x, k) => 0 - k * x, ["displacement", 1], ["stiffness", 2]),
  resonance: curve("mechanics", (r, z) => 1 / M.hypot(1 - r * r, 2 * z * r), ["frequencyRatio", 1], ["dampingRatio", 0.2]),
  maxwell: curve("materials", (t, tau) => M.exp(-t / tau), ["time", 2], ["relaxationTime", 2]),
  weibull: curve("materials", (s, scale, shape) => (s <= 0 ? 0 : 0 - M.expm1(-M.pow(s / scale, shape))), ["stress", 2], ["scale", 4], ["shape", 4]),
  holling2: curve("ecology", (n, a, h) => (a * n) / (1 + a * h * n), ["prey", 2], ["searchRate", 1], ["handlingTime", 0.5]),
  logistic_growth: curve("ecology", (n, r, k) => r * n * (1 - n / k), ["population", 2], ["growthRate", 1], ["capacity", 8]),
};
export type CurveName = keyof typeof CURVES;
export const CURVE_BLOCK = "op_curve";
export const isCurve = (name: unknown): name is CurveName => Object.hasOwn(CURVES, String(name));
export const curvesOf = (field: string): CurveName[] => (Object.keys(CURVES) as CurveName[]).filter((k) => CURVES[k].field === field);

/** Blocks that work a number out of numbers, or words that write one: which inputs, in order, and how. A field FN picks one of several. */
type Run = (...x: number[]) => number | string;
export interface Calc { /** Undefined: it goes by the function, see inputsOf. */ inputs?: readonly string[]; run?: Run; fns?: Readonly<Record<string, Run>> }
const A = ["A"], AB = ["A", "B"], ABC = ["A", "B", "C"], ABCD = [...ABC, "D"];
/** Easing has two menus: the shape in FN, and in WAY which end is slow. Together they name the function. */
export const EASE = "op_ease";
export const fnOf = (type: string, fields: Readonly<Record<string, unknown>> | undefined): unknown => (type === EASE ? `${String(fields?.FN)} ${String(fields?.WAY)}` : fields?.FN);
export const CALCS: Readonly<Record<string, Calc>> = {
  op_squareloss: { inputs: AB, run: squareLoss as Run },
  op_binaryloss: { inputs: AB, run: binaryLoss as Run },
  op_power: { inputs: AB, run: power as Run },
  op_sqrt: { inputs: A, run: Math.sqrt as Run },
  op_root: { inputs: AB, run: root as Run },
  op_abs: { inputs: A, run: Math.abs as Run },
  op_floor: { inputs: A, run: Math.floor as Run },
  op_ceil: { inputs: A, run: Math.ceil as Run },
  op_negate: { inputs: A, run: ((x: number) => -x) as Run },
  op_degrees: { inputs: A, run: ((x: number) => x * DEGREE) as Run },
  op_log: { inputs: AB, run: logBase as Run },
  op_quotient: { inputs: AB, run: quotient as Run },
  op_percent: { inputs: A, run: ((x: number) => x / 100) as Run },
  op_roundto: { inputs: AB, run: roundTo as Run },
  op_dms: { inputs: ABC, run: fromDms as Run },
  op_todms: { inputs: A, run: toDms as Run },
  op_tobase: { inputs: A, fns: Object.fromEntries([2, 8, 16].map((n) => [String(n), (x: number) => toBase(x, n)])) as Record<string, Run> },
  op_bits: { inputs: AB, fns: BITS as Record<string, Run> },
  op_bitnot: { inputs: A, run: bitNot as Run },
  op_gradians: { inputs: A, run: ((x: number) => x * GRADIAN) as Run },
  op_fromradians: { inputs: A, fns: { degrees: (x: number) => x / DEGREE, gradians: (x: number) => x / GRADIAN } as Record<string, Run> },
  op_polar: { inputs: AB, fns: { x: (r: number, a: number) => r * M.cos(a), y: (r: number, a: number) => r * M.sin(a) } as Record<string, Run> },
  op_remap: { inputs: [...ABCD, "E"], fns: { remap, clamped: remapClamped } as Record<string, Run> },
  [EASE]: { inputs: A, fns: Object.fromEntries(EASES.flatMap((k) => EASE_WAYS.map((way) => [`${k} ${way}`, (x: number) => ease(k, way, x)]))) as Record<string, Run> },
  op_noise1: { inputs: ABC, run: noise1 as Run }, op_noise: { inputs: ABCD, run: noise as Run }, op_noise3: { inputs: [...ABCD, "E"], run: noise3 as Run }, op_noise4: { inputs: [...ABCD, "E", "F"], run: noise4 as Run },
  op_factorial: { inputs: A, fns: { single: (n: number) => factorial(n, 1), double: (n: number) => factorial(n, 2) } as Record<string, Run> },
  op_choosing: { inputs: AB, fns: { permutations, combinations } as Record<string, Run> },
  op_normal: { inputs: A, fns: NORMAL as Record<string, Run> },
  op_realharmonic: { inputs: ABCD, run: realHarmonic as Run },
  op_physical: { inputs: [], fns: Object.fromEntries(Object.entries(PHYSICAL).map(([k, [v]]) => [k, () => v])) },
  op_unit: { inputs: A, fns: Object.fromEntries(Object.entries(CONVERSIONS).map(([k, q]) => [k, q.run])) as Record<string, Run> },
  op_constant: { inputs: [], fns: CONSTANTS as Record<string, Run> },
  op_fn1: { inputs: A, fns: FN1 as Record<string, Run> },
  op_fn2: { inputs: AB, fns: FN2 as Record<string, Run> },
  op_fn3: { inputs: ABC, fns: FN3 as Record<string, Run> },
  [CURVE_BLOCK]: { fns: Object.fromEntries(Object.entries(CURVES).map(([k, c]) => [k, c.run])) },
};
export const calcOf = (type: string): Calc | undefined => (Object.hasOwn(CALCS, type) ? CALCS[type] : undefined);
/** How this one works it out; undefined when it names a function that is not there. */
export const runOf = (c: Calc, fn: unknown): Run | undefined => c.run ?? (Object.hasOwn(c.fns!, String(fn)) ? c.fns![String(fn)] : undefined);
/** Which of its inputs have to be whole, counted from 0: with any other number there is no result. The rules themselves are in numeric.ts. */
const WHOLE: Readonly<Record<string, readonly number[]>> = { gcd: [0, 1], lcm: [0, 1], besselj: [0], op_roundto: [1], op_factorial: [0], op_choosing: [0, 1], op_bits: [0, 1], op_bitnot: [0], op_tobase: [0], op_realharmonic: [0, 1], op_noise1: [1], op_noise: [2], op_noise3: [3], op_noise4: [4] };
export const wholeOf = (type: string, fn: unknown): readonly number[] => WHOLE[type === "op_fn2" ? String(fn) : type] ?? [];
/** Its inputs, in the order in which they are handed over. */
export const inputsOf = (c: Calc, fn: unknown): readonly string[] => c.inputs ?? (isCurve(fn) ? CURVES[fn].inputs.map(([name]) => name) : []);
