// Functions of one or two complex numbers, each given as its two parts, x + iy, with the two parts of the answer coming back. Of the many answers of a root,
// a logarithm or a power it is the principal one, the angle being from -π to π. Built on exact-math: the same bits on every machine.
// created 2026-12-30 by Claude Code
import * as M from "../exact-math/exact.ts";

export type Parts = [re: number, im: number];

export const times = (a: number, b: number, c: number, d: number): Parts => [a * c - b * d, a * d + b * c];
/** By the larger part of what is divided by, so that nothing gets too large on the way (Smith). */
export function over(a: number, b: number, c: number, d: number): Parts {
  if (Math.abs(c) >= Math.abs(d)) { const r = d / c, all = c + d * r; return [(a + b * r) / all, (b - a * r) / all]; }
  const r = c / d, all = c * r + d;
  return [(a * r + b) / all, (b * r - a) / all];
}

export function exp(x: number, y: number): Parts { const e = M.exp(x); return y === 0 ? [e, y] : [e * M.cos(y), e * M.sin(y)]; }
export const log = (x: number, y: number): Parts => [M.log(M.hypot(x, y)), M.atan2(y, x)];
export function sqrt(x: number, y: number): Parts {
  if (x === 0 && y === 0) return [0, y];
  const m = Math.sqrt((Math.abs(x) + M.hypot(x, y)) / 2), other = Math.abs(y) / (2 * m), sign = y < 0 || Object.is(y, -0) ? -1 : 1;
  return x >= 0 ? [m, sign * other] : [other, sign * m];
}
/** A small whole power by multiplying, so that i² is -1 and nothing beside it. */
export function pow(a: number, b: number, c: number, d: number): Parts {
  if (d === 0 && Number.isInteger(c) && Math.abs(c) <= 1024) {
    let all: Parts = [1, 0], square: Parts = [a, b];
    for (let n = Math.abs(c); n > 0; n = Math.floor(n / 2)) { if (n % 2) all = times(...all, ...square); if (n > 1) square = times(...square, ...square); }
    return c < 0 ? over(1, 0, ...all) : all;
  }
  if (a === 0 && b === 0) return c > 0 ? [0, 0] : [NaN, NaN];
  return exp(...times(...log(a, b), c, d));
}

export const sin = (x: number, y: number): Parts => [M.sin(x) * M.cosh(y), M.cos(x) * M.sinh(y)];
export const cos = (x: number, y: number): Parts => [M.cos(x) * M.cosh(y), -M.sin(x) * M.sinh(y)];
export const sinh = (x: number, y: number): Parts => [M.sinh(x) * M.cos(y), M.cosh(x) * M.sin(y)];
export const cosh = (x: number, y: number): Parts => [M.cosh(x) * M.cos(y), M.sinh(x) * M.sin(y)];
export function tanh(x: number, y: number): Parts {
  if (Math.abs(x) > 20) return [Math.sign(x), 2 * M.sin(2 * y) * M.exp(-2 * Math.abs(x))]; // cosh would soon be too large, and 1 is all that is left
  const s = M.sinh(x), t = M.tan(y), b = 1 + t * t, all = 1 + b * s * s; // only sums of what is above 0: exact near the poles as well (Kahan)
  return [(b * Math.sqrt(1 + s * s) * s) / all, t / all];
}
/** tan z = -i tanh(iz) */
export function tan(x: number, y: number): Parts { const [p, q] = tanh(-y, x); return [q, -p]; }
