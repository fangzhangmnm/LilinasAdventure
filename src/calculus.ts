// An integral, a slope and a root of an expression whose answer can be complex, or have axes: each number in it by itself, by the ways in numeric.ts. Where one goes along is a number;
// it can be complex, and a root can be anything that is a number or has axes: so many unknowns as there are numbers in it.
// created 2026-12-31 by Claude Code
import { derivatives, integrals, zeros } from "./numeric.ts";
import { type Real, type Scalar, type Shape, type Value, add, complex, copied, div, fromParts, im, isComplex, fromFlat, largest, mul, re, shapeOf, solve, sub } from "./tensor/index.ts";

type Of<X extends Value = Value> = (x: X) => Value;
/** What is to be worked out has one size here and another one there. */
export class Uneven extends Error { readonly first: Shape; readonly then: Shape; constructor(first: Shape, then: Shape) { super("The size changes along the way"); this.first = first; this.then = then; } }
/** Not as many equations as there are unknowns. */
export class Unequal extends Error { readonly unknowns: number; readonly equations: number; constructor(unknowns: number, equations: number) { super("Not as many equations as unknowns"); this.unknowns = unknowns; this.equations = equations; } }
/** It has a slope along the real numbers and another one across them. */
export class Sideways extends Error {}

const WIDER = new Error("There are complex ones as well");
const partsOf = (x: Value, both: boolean): Float64Array | number[] => {
  if (typeof x === "number") return both ? [x, 0] : [x];
  const a = copied(re(x));
  if (!both) return a;
  const all = new Float64Array(2 * a.length);
  all.set(a); if (isComplex(x)) all.set(copied(im(x)), a.length);
  return all;
};
function made(parts: ArrayLike<number>, shape: Shape, both: boolean): Value {
  const all = Float64Array.from(parts), n = both ? all.length / 2 : all.length;
  return both ? fromParts(shape, all.subarray(0, n), all.subarray(n)) : fromFlat(shape, all);
}
/** `work` on the numbers in what f gives, all of them real as long as no complex one has come up; with the first that does it begins again. */
function inParts<X>(f: (x: X) => Value, work: (g: (x: X) => ArrayLike<number>, both: boolean) => ArrayLike<number>): Value {
  let shape: Shape | null = null;
  const from = (both: boolean): Value => made(work((x) => {
    const y = f(x), now = shapeOf(y);
    shape ??= now;
    if (now.length !== shape.length || now.some((n, i) => n !== shape![i])) throw new Uneven(shape, now);
    if (!both && isComplex(y)) throw WIDER;
    return partsOf(y, both);
  }, both), shape ?? [], both);
  try { return from(false); } catch (e) { if (e !== WIDER) throw e; return from(true); }
}

/** Along the straight line from one to the other, which may be complex. */
export function integralOf(f: Of<Scalar>, from: Scalar, to: Scalar, unsure: () => void): Value {
  if (!isComplex(from) && !isComplex(to)) return inParts(f as Of<number>, (g) => (Number.isFinite(from) && Number.isFinite(to) ? (from === to ? Float64Array.from(g(from), () => 0) : integrals(g, from, to, unsure)) : Float64Array.from(g(0), () => NaN)));
  const along = sub(to, from);
  return mul(integralOf((t) => f(add(from, mul(along, t)) as Scalar), 0, 1, unsure), along);
}
/** At a complex x the slope has to be the same whichever way one goes, or there is none: that of |x| or of the real part is not. */
export function derivativeOf(f: Of<Scalar>, x: Scalar): Value {
  if (!isComplex(x)) return inParts(f as Of<number>, (g) => derivatives(g, x));
  const along = inParts((t: number) => f(complex(t, x.im)), (g) => derivatives(g, x.re)), across = div(inParts((t: number) => f(complex(x.re, t)), (g) => derivatives(g, x.im)), complex(0, 1));
  const far = Math.max(1, Math.abs(x.re), Math.abs(x.im)) / 8, round = (largest(f(x)) + largest(f(complex(x.re + far, x.im)))) / far;
  if (largest(sub(along, across)) > 1e-6 * (largest(along) + largest(across)) + 2 ** -30 * round) throw new Sideways();
  return add(along, complex(0, 0));
}
/** Null: none was found from there. From real numbers it goes on to complex ones when what f gives is complex. */
export function rootOf(f: Of, start: Value): Value | null {
  const shape = shapeOf(start);
  const from = (both: boolean): Value | null => {
    const count = partsOf(start, false).length;
    const found = zeros((x) => {
      const y = f(made(x, shape, both)), got = partsOf(y, false).length;
      if (got !== count) throw new Unequal(count, got);
      if (!both && isComplex(y)) throw WIDER;
      return partsOf(y, both);
    }, [...partsOf(start, both)], (slopes, left) => {
      const n = left.length;
      return n === 1 ? [left[0]! / slopes[0]![0]!] : copied(solve(fromFlat([n, n], slopes.flat()), fromFlat([n], left)) as Real);
    });
    return found && made(found, shape, both);
  };
  try { return from(isComplex(start)); } catch (e) { if (e !== WIDER) throw e; return from(true); }
}
