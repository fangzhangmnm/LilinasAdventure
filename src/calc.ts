// What the mathematics means, numbers in and one number out, each rule once. The blocks (vm.ts) take it from
// here. Radians. Names and meanings as in GLSL and Python.
// The functions come from exact-math: the same bits on every machine.
// created 2026-12-26 by Claude Code
/*! Trigonometric, exponential and logarithmic functions derived from fdlibm: Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
 *  Developed at SunPro, a Sun Microsystems, Inc. business. Permission to use, copy, modify, and distribute this software is freely granted,
 *  provided that this notice is preserved. */
import * as M from "./exact-math/exact.ts";

export const DEGREE = Math.PI / 180;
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

/** The functions with a block, by how many numbers they take. The names are written in files. */
export const CONSTANTS = { pi: () => Math.PI, e: () => Math.E } satisfies Record<string, () => number>;
export const FN1 = {
  sin: M.sin, cos: M.cos, tan: M.tan, arcsin: M.asin, arccos: M.acos, arctan: M.atan,
  cot: (x: number) => 1 / M.tan(x), sec: (x: number) => 1 / M.cos(x), csc: (x: number) => 1 / M.sin(x),
  sinh: M.sinh, cosh: M.cosh, tanh: M.tanh, asinh: M.asinh, acosh: M.acosh, atanh: M.atanh,
  ln: M.log, log: M.log10, exp: M.exp,
  sign: Math.sign, fract: (x: number) => x - Math.floor(x), round: Math.round, trunc: Math.trunc,
} satisfies Record<string, (x: number) => number>;
export const FN2 = {
  min: (a: number, b: number) => Math.min(a, b), max: (a: number, b: number) => Math.max(a, b),
  atan2: M.atan2, hypot: (x: number, y: number) => M.hypot(x, y), step: (edge: number, x: number) => (x < edge ? 0 : 1),
} satisfies Record<string, (a: number, b: number) => number>;
export const FN3 = {
  clamp, lerp: (a: number, b: number, t: number) => a + (b - a) * t,
  smoothstep: (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); },
  min: (a: number, b: number, c: number) => Math.min(a, b, c), max: (a: number, b: number, c: number) => Math.max(a, b, c),
  hypot: (x: number, y: number, z: number) => M.hypot(x, y, z),
} satisfies Record<string, (a: number, b: number, c: number) => number>;

/** What each of them is called, where they do different things: which is which cannot be seen from the order. In min, max and hypot the order says nothing. */
export const FN_NAMES: Readonly<Record<string, readonly string[] | undefined>> = {
  clamp: ["值", "最小", "最大"], lerp: ["从", "到", "比例"], smoothstep: ["起点", "终点", "值"], step: ["门槛", "值"], atan2: ["y", "x"],
} satisfies Partial<Record<keyof typeof FN2 | keyof typeof FN3, readonly string[]>>;

/** Blocks that work a number out of numbers: which inputs, in order, and how. A field FN picks one of several. */
type Run = (...x: number[]) => number;
export interface Calc { inputs: readonly string[]; run?: Run; fns?: Readonly<Record<string, Run>> }
const A = ["A"], AB = ["A", "B"], ABC = ["A", "B", "C"];
export const CALCS: Readonly<Record<string, Calc>> = {
  op_power: { inputs: AB, run: power as Run },
  op_sqrt: { inputs: A, run: Math.sqrt as Run },
  op_root: { inputs: AB, run: root as Run },
  op_abs: { inputs: A, run: Math.abs as Run },
  op_floor: { inputs: A, run: Math.floor as Run },
  op_ceil: { inputs: A, run: Math.ceil as Run },
  op_negate: { inputs: A, run: ((x: number) => -x) as Run },
  op_degrees: { inputs: A, run: ((x: number) => x * DEGREE) as Run },
  op_log: { inputs: AB, run: logBase as Run },
  op_constant: { inputs: [], fns: CONSTANTS as Record<string, Run> },
  op_fn1: { inputs: A, fns: FN1 as Record<string, Run> },
  op_fn2: { inputs: AB, fns: FN2 as Record<string, Run> },
  op_fn3: { inputs: ABC, fns: FN3 as Record<string, Run> },
};
export const calcOf = (type: string): Calc | undefined => (Object.hasOwn(CALCS, type) ? CALCS[type] : undefined);
/** How this one works it out; undefined when it names a function that is not there. */
export const runOf = (c: Calc, fn: unknown): Run | undefined => c.run ?? (Object.hasOwn(c.fns!, String(fn)) ? c.fns![String(fn)] : undefined);
