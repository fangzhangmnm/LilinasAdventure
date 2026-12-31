// Numbers that take more than a line to work out: whole numbers, special functions, and what is done to an expression that is asked again and again
// (its integral, its slope, where it is 0). Numbers in, one number out; NaN: there is none. Built on exact-math: the same bits on every machine.
// created 2026-12-29 by Claude Code
import * as M from "./exact-math/exact.ts";

const whole = (...x: number[]): boolean => x.every((v) => Number.isSafeInteger(v));

/** How many times b goes into a, rounded down: with mod it makes a whole again, a = b × quotient + mod. */
export function quotient(a: number, b: number): number {
  const r = a % b, down = r !== 0 && r < 0 !== b < 0;
  return Math.round((a - r) / b) - (down ? 1 : 0);
}
export function gcd(a: number, b: number): number {
  if (!whole(a, b)) return NaN;
  let x = Math.abs(a), y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}
export const lcm = (a: number, b: number): number => { const g = gcd(a, b); return g ? Math.abs((a / g) * b) : g; };
/** Half goes up, as with op_round. By way of the digits as they are written: 1.005 to two places is 1.01. */
export function roundTo(x: number, places: number): number {
  if (!whole(places)) return NaN;
  if (!Number.isFinite(x)) return x;
  const shift = (v: number, by: number): number => { const [m, e = "0"] = String(v).split("e"); return Number(`${m}e${Number(e) + by}`); };
  const up = shift(x, places);
  return Number.isFinite(up) ? shift(Math.round(up), -places) : x;
}
/** n × (n − by) × (n − 2 by) … down to what is left above 0. */
export function factorial(n: number, by: number): number {
  if (!whole(n) || n < 0) return NaN;
  let all = 1;
  for (let k = n; k > 1 && all < Infinity; k -= by) all *= k;
  return all;
}
export function permutations(n: number, r: number): number {
  if (!whole(n, r) || n < 0 || r < 0) return NaN;
  if (r > n) return 0;
  let all = 1;
  for (let i = 0; i < r && all < Infinity; i++) all *= n - i;
  return all;
}
export function combinations(n: number, r: number): number {
  if (!whole(n, r) || n < 0 || r < 0) return NaN;
  if (r > n) return 0;
  const least = Math.min(r, n - r);
  let all = 1;
  for (let i = 1; i <= least && all < Infinity; i++) all = (all * (n - least + i)) / i;
  return all;
}

/** Bit by bit, on safe whole numbers, without truncating to 32 bits: a negative one goes on with 1s to the left without end. */
const bits = (run: (a: bigint, b: bigint) => bigint) => (a: number, b: number): number => (whole(a, b) ? Number(run(BigInt(a), BigInt(b))) : NaN);
export const BITS = { and: bits((a, b) => a & b), or: bits((a, b) => a | b), xor: bits((a, b) => a ^ b), xnor: bits((a, b) => ~(a ^ b)) };
export const bitNot = (a: number): number => (whole(a) ? -a - 1 : NaN);
/** A minus sign for a negative one, not its bits. */
export const toBase = (x: number, base: number): string | number => (whole(x) ? x.toString(base).toUpperCase() : NaN);
export function fromBase(text: string, base: number): number {
  const t = text.trim().toLowerCase(), digits = "0123456789abcdef".slice(0, base);
  if (!new RegExp(`^-?[${digits}]+$`).test(t)) return NaN;
  const n = parseInt(t, base);
  return Number.isSafeInteger(n) ? n : NaN;
}
/** Degrees, minutes and seconds; a minus sign on the degrees is for all three. */
export const fromDms = (d: number, m: number, s: number): number => (d < 0 || Object.is(d, -0) ? -1 : 1) * (Math.abs(d) + m / 60 + s / 3600);
/** To a hundredth of a second. */
export function toDms(x: number): string | number {
  if (!Number.isFinite(x)) return NaN;
  const all = Math.round(Math.abs(x) * 360000), s = all % 6000, m = Math.floor(all / 6000) % 60;
  return `${x < 0 && all ? "-" : ""}${Math.floor(all / 360000)}°${m}′${s / 100}″`;
}

// ---- special functions -------------------------------------------------------------------------------

/** All terms have one sign, so nothing is lost. */
function erfSeries(x: number): number {
  let term = x, all = x;
  for (let n = 1; Math.abs(term) > Math.abs(all) * 1e-17; n++) { term *= (2 * x * x) / (2 * n + 1); all += term; }
  return (2 / Math.sqrt(Math.PI)) * M.exp(-x * x) * all;
}
export const erf = (x: number): number => (x === 0 || Number.isNaN(x) ? x : Math.abs(x) < 2 ? erfSeries(x) : x > 0 ? 1 - erfc(x) : erfc(-x) - 1);
export function erfc(x: number): number {
  if (Number.isNaN(x)) return x;
  if (x < 2) return 1 - erf(x);
  if (x > 27.5) return 0;
  let tail = x; // a continued fraction, from far enough down
  for (let k = 120; k > 0; k--) tail = x + k / 2 / tail;
  return M.exp(-x * x) / Math.sqrt(Math.PI) / tail;
}
/** The area under the standard normal curve: up to t, between 0 and t, from t on. */
export const NORMAL = {
  P: (t: number) => erfc(-t / Math.SQRT2) / 2, Q: (t: number) => Math.abs(erf(t / Math.SQRT2)) / 2, R: (t: number) => erfc(t / Math.SQRT2) / 2,
};

const LANCZOS = [676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7];
/** For x of 0.5 and more: Γ(x) is power^… taken apart, so that the logarithm can be had as well. */
const lanczos = (x: number): { sum: number; t: number } => ({ sum: LANCZOS.reduce((all, c, i) => all + c / (x + i), 0.9999999999998099) * Math.sqrt(2 * Math.PI), t: x + 6.5 });
const lnGamma = (x: number): number => { const { sum, t } = lanczos(x); return M.log(sum) + (x - 0.5) * M.log(t) - t; };
export function gamma(x: number): number {
  if (x === Infinity) return x;
  if (Number.isInteger(x)) return x > 0 ? factorial(x - 1, 1) : NaN;
  if (x < 0.5) {
    const k = Math.round(x), sine = (k % 2 ? -1 : 1) * M.sin(Math.PI * (x - k));
    return x < -150 ? Math.PI * M.exp(-lnGamma(1 - x)) / sine : Math.PI / (sine * gamma(1 - x));
  }
  const { sum, t } = lanczos(x), half = M.pow(t, (x - 0.5) / 2); // in two halves: it would be too large before it is made small again
  return half * M.exp(-t) * half * sum;
}
export function beta(a: number, b: number): number {
  if (!(a > 0 && b > 0)) return gamma(a) * gamma(b) / gamma(a + b);
  const x = Math.min(a, b), y = Math.max(a, b);
  if (x + y < 100 && x > 1e-140) return gamma(x) * gamma(y) / gamma(x + y);
  if (y < 0.5) return (1 + x / y) * beta(x, y + 1);
  // Combine the two large logarithms before subtracting. Γ(x+1) = x Γ(x).
  const small = x < 0.5 ? lnGamma(1 + x) - M.log(x) : lnGamma(x);
  const { sum, t } = lanczos(y);
  return M.exp(small + M.log(sum / lanczos(x + y).sum) + x - x * M.log(t) - (x + y - 0.5) * M.log1p(x / t));
}
/** The Bessel function of the first kind Jn(x), for a whole n: Bessel's own integral, which adding up at even steps gives to the last digits. */
export function besselJ(n: number, x: number): number {
  if (!whole(n) || !Number.isFinite(x) || Math.abs(n) > 10000 || Math.abs(x) > 10000) return NaN;
  if (x === 0) return n === 0 ? 1 : 0;
  const steps = Math.ceil(Math.abs(n) + Math.abs(x)) + 40;
  let all = 0;
  for (let i = 0; i < steps; i++) { const a = (Math.PI * (i + 0.5)) / steps; all += M.cos(n * a - x * M.sin(a)); }
  return all / steps;
}

/** The real spherical harmonic: with cos mφ for m above 0 and sin |m|φ below, normalized to 1 over the sphere, without the sign (-1)^m, as in computer graphics.
    θ from the z axis, φ around it, radians. Up from l = |m|, by a recurrence between normalized ones, so that nothing gets too large on the way. */
export function realHarmonic(l: number, m: number, theta: number, phi: number): number {
  const k = Math.abs(m);
  if (!whole(l, m) || l < k || l > 10000) return NaN;
  const c = M.cos(theta), s = M.sin(theta);
  let last = 0, p = Math.sqrt(1 / (4 * Math.PI));
  for (let i = 1; i <= k; i++) p *= Math.sqrt((2 * i + 1) / (2 * i)) * s;
  for (let i = k + 1; i <= l; i++) {
    const a = Math.sqrt((4 * i * i - 1) / (i * i - k * k)), b = Math.sqrt(((i - 1) ** 2 - k * k) / (4 * (i - 1) ** 2 - 1));
    [last, p] = [p, a * (c * p - b * last)];
  }
  return m === 0 ? p : Math.SQRT2 * p * (m > 0 ? M.cos(k * phi) : M.sin(k * phi));
}

// ---- of an expression --------------------------------------------------------------------------------

type F = (x: number) => number;
const NODES = [0.9914553711208126, 0.9491079123427585, 0.8648644233597691, 0.7415311855993945, 0.5860872354676911, 0.4058451513773972, 0.20778495500789848];
const WEIGHTS = [0.022935322010529224, 0.06309209262997856, 0.10479001032225019, 0.14065325971552592, 0.1690047266392679, 0.19035057806478542, 0.20443294007529889], MIDDLE = 0.20948214108472782;
const COARSE = [0, 0.1294849661688697, 0, 0.27970539148927664, 0, 0.3818300505051189, 0], COARSE_MIDDLE = 0.4179591836734694;
/** One stretch with 15 points, and how far the 7 points among them are from it (Gauss and Kronrod). */
function stretch(f: F, a: number, b: number): { a: number; b: number; y: number; off: number; /** With every y as if above 0. */ size: number } {
  const c = (a + b) / 2, h = (b - a) / 2, m = f(c);
  let fine = m * MIDDLE, coarse = m * COARSE_MIDDLE, size = Math.abs(m) * MIDDLE;
  NODES.forEach((x, i) => { const l = f(c - h * x), r = f(c + h * x); fine += (l + r) * WEIGHTS[i]!; coarse += (l + r) * COARSE[i]!; size += (Math.abs(l) + Math.abs(r)) * WEIGHTS[i]!; });
  return { a, b, y: fine * h, off: Math.abs((fine - coarse) * h), size: size * Math.abs(h) };
}
/** The worst stretch is halved until all of them together are close enough, measured by the size of what is added up and not by 1. The ends themselves are
    never asked. `unsure`: it was 0 at every point, or it is less close than it should be. */
const FIRST_STRETCHES = 8, MOST_STRETCHES = 150, CLOSE = 1e-10, CLOSE_ENOUGH = 1e-6;
export function integral(f: F, from: number, to: number, unsure: () => void = () => {}): number {
  if (!Number.isFinite(from) || !Number.isFinite(to)) return NaN;
  if (from === to) return 0;
  const at = (i: number): number => (i === FIRST_STRETCHES ? to : from + ((to - from) * i) / FIRST_STRETCHES);
  const parts = Array.from({ length: FIRST_STRETCHES }, (_, i) => stretch(f, at(i), at(i + 1)));
  for (;;) {
    const all = (of: "y" | "off" | "size"): number => parts.reduce((n, p) => n + p[of], 0), y = all("y"), off = all("off"), size = all("size");
    if (!Number.isFinite(y)) return NaN;
    if (size === 0) { unsure(); return 0; }
    if (off <= CLOSE * size) return y;
    if (parts.length >= MOST_STRETCHES) { if (off > CLOSE_ENOUGH * size) return NaN; unsure(); return y; }
    const [worst] = parts.splice(parts.reduce((w, p, i) => (p.off > parts[w]!.off ? i : w), 0), 1), c = (worst!.a + worst!.b) / 2;
    parts.push(stretch(f, worst!.a, c), stretch(f, c, worst!.b));
  }
}
/** From two points on each side: first very near for the size of x, then farther out, as long as that only takes away noise. */
export function derivative(f: F, x: number): number {
  const slope = (h: number): { y: number; noise: number } => {
    const [a, b, c, d] = [f(x - 2 * h), f(x - h), f(x + h), f(x + 2 * h)] as [number, number, number, number];
    return { y: (8 * (c - b) - (d - a)) / (12 * h), noise: (Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) * 2 ** -51) / h };
  };
  const farthest = 2 ** -10 * Math.max(1, Math.abs(x));
  let h = x === 0 ? 2 ** -100 : 2 ** -10 * Math.abs(x), best = slope(h);
  while (h < farthest) {
    h = Math.min(8 * h, farthest);
    const next = slope(h);
    if (!(Math.abs(next.y - best.y) <= best.noise)) break;
    best = next;
  }
  return best.y;
}
/** One x where f is 0, by Newton's way from `start`. There may be others. Close enough is measured by the size of x. */
export function solve(f: F, start: number): number {
  let x = start, step = Infinity;
  for (let i = 0; i < 100; i++) {
    const y = f(x);
    if (y === 0) return x;
    step = y / derivative(f, x);
    if (!Number.isFinite(step)) return NaN;
    x -= step;
    if (Math.abs(step) <= 1e-13 * Math.abs(x)) return x;
  }
  if (Math.abs(x) <= 1e-10 * Math.abs(start) && f(0) === 0) return 0; // on its way there, and it would never arrive
  return Math.abs(step) <= 1e-9 * Math.abs(x) ? x : NaN;
}

/** Whether they are the same but for the last half of their digits: Julia's isapprox, with what it starts from. Measured by the larger of the two alone,
    so that a very small number is not taken for 0. */
export const isApprox = (a: number, b: number): boolean => a === b || (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 2 ** -26 * Math.max(Math.abs(a), Math.abs(b)));
