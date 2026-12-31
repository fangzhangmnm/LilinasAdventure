// Sums of products with twice the digits: a number is the sum of two, the second below the last digit of the first. For a determinant, where large products nearly cancel and what is left
// is the answer. Dekker 1971 and Knuth for the exact sum and product of two; the sum of two such pairs as in Hida, Li and Bailey 2001. Products that go beyond the range of a number are not
// looked after: who calls keeps between 2^-300 and 2^300. created 2026-12-31 by Claude Code

/** High and low. */
export type Pair = readonly [number, number];
const SPLIT = 2 ** 27 + 1;

const quick = (a: number, b: number): Pair => { const s = a + b; return [s, b - (s - a)]; };
function twoSum(a: number, b: number): Pair { const s = a + b, v = s - a; return [s, a - (s - v) + (b - v)]; }
/** Exactly a times b. */
export function product(a: number, b: number): Pair {
  const p = a * b, x = SPLIT * a, y = SPLIT * b, ah = x - (x - a), bh = y - (y - b), al = a - ah, bl = b - bh;
  return [p, al * bl - (p - ah * bh - al * bh - ah * bl)];
}
export function plus(a: Pair, b: Pair): Pair {
  const [s, e] = twoSum(a[0], b[0]), [t, f] = twoSum(a[1], b[1]), [u, g] = quick(s, e + t);
  return quick(u, g + f);
}
export const minus = (a: Pair, b: Pair): Pair => plus(a, [-b[0], -b[1]]);
/** By an ordinary number. */
export function times(a: Pair, b: number): Pair { const [p, e] = product(a[0], b); return quick(p, e + a[1] * b); }
