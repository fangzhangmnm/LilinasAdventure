// Numbers that take more than a line to work out: whole numbers, special functions, and what is done to an expression that is asked again and again
// (its integral, its slope, where it is 0). Numbers in, one number out, or as many as the expression has; NaN: there is none. Built on exact-math: the same bits on every machine.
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

/** What a spherical harmonic has of θ: normalized to 1 over the sphere, without the sign (-1)^m. Up from l = k, by a recurrence between normalized ones, so that nothing gets too large on the way. */
function alongTheta(l: number, k: number, theta: number): number {
  const c = M.cos(theta), s = M.sin(theta);
  let last = 0, p = Math.sqrt(1 / (4 * Math.PI));
  for (let i = 1; i <= k; i++) p *= Math.sqrt((2 * i + 1) / (2 * i)) * s;
  for (let i = k + 1; i <= l; i++) {
    const a = Math.sqrt((4 * i * i - 1) / (i * i - k * k)), b = Math.sqrt(((i - 1) ** 2 - k * k) / (4 * (i - 1) ** 2 - 1));
    [last, p] = [p, a * (c * p - b * last)];
  }
  return p;
}
const isHarmonic = (l: number, m: number): boolean => whole(l, m) && l >= Math.abs(m) && l <= 10000;
/** What there is more than one habit for. `signed`: with (-1)^m for m above 0, and for the real ones below it as well, as in SciPy and quantum mechanics (Condon and Shortley); computer graphics goes without.
    `norm`: what its square comes to over the whole sphere: 1, 4π, or 4π / (2l + 1), which is that of Racah and Schmidt, and is 1 at the pole for m = 0. */
export interface HarmonicHabits { signed: boolean; norm: "one" | "fourPi" | "racah" }
const scaled = (l: number, m: number, { signed, norm }: HarmonicHabits): number => (norm === "one" ? 1 : Math.sqrt((4 * Math.PI) / (norm === "racah" ? 2 * l + 1 : 1))) * (signed && m % 2 ? -1 : 1);
/** The real spherical harmonic: with cos mφ for m above 0 and sin |m|φ below. θ from the z axis, φ around it, radians. */
export function realHarmonic(l: number, m: number, theta: number, phi: number, how: HarmonicHabits): number {
  if (!isHarmonic(l, m)) return NaN;
  const k = Math.abs(m), p = alongTheta(l, k, theta) * scaled(l, m, how);
  return m === 0 ? p : Math.SQRT2 * p * (m > 0 ? M.cos(k * phi) : M.sin(k * phi));
}
/** The complex one, with e^(imφ), its real part and its imaginary one. */
export function complexHarmonic(l: number, m: number, theta: number, phi: number, how: HarmonicHabits): [number, number] {
  if (!isHarmonic(l, m)) return [NaN, NaN];
  const p = alongTheta(l, Math.abs(m), theta) * scaled(l, Math.max(m, 0), how);
  return [p * M.cos(m * phi), p * M.sin(m * phi)];
}

/** √(2l over l+k) c^(l+k) s^(l-k), for |k| ≤ l, the factors that grow in turn with those that do not: neither would be a number alone. */
function outermost(l: number, k: number, c: number, s: number): number {
  let y = 1, up = l + k, down = l - k;
  const few = Math.min(up, down);
  for (let i = 1; i <= few || up || down; ) {
    if (i <= few && (Math.abs(y) <= 1 || !(up || down))) { y *= Math.sqrt((2 * l - few + i) / i); i++; }
    else if (up > down) { y *= c; up--; } else { y *= s; down--; }
  }
  return y;
}
/** Wigner's small d, of whole l, by a recurrence up from the larger of |m| and |k| (Varshalovich 4.8). d(1, 1, 0) is -sin β / √2. */
function wigner(l: number, m: number, k: number, beta: number): number {
  const c = M.cos(beta / 2), s = M.sin(beta / 2), z = M.cos(beta), odd = (n: number): number => (n % 2 ? -1 : 1);
  const from = Math.max(Math.abs(m), Math.abs(k)), corner = (q: number): number => outermost(from, q, c, -s);
  let last = 0, d = m === from ? corner(k) : k === -from ? corner(-m) : k === from ? odd(m - from) * corner(m) : odd(k + from) * corner(-k);
  for (let j = from; j < l; j++) {
    const root = (i: number): number => Math.sqrt((i * i - m * m) * (i * i - k * k));
    [last, d] = [d, j ? ((2 * j + 1) * (j * (j + 1) * z - m * k) * d - (j + 1) * root(j) * last) / (j * root(j + 1)) : z * d];
  }
  return d;
}
/** The spherical harmonic of spin weight s, its real part and its imaginary one: of s = 0 the complex one, and ð takes it from s to s + 1 (Newman and Penrose 1966, Goldberg and others 1967).
    `minus`: whether ð = -(∂θ + …), as it is there and with gravitational waves, or without that sign: then those of odd s are the other way round. */
export function spinHarmonic(s: number, l: number, m: number, theta: number, phi: number, how: HarmonicHabits, minus: boolean): [number, number] {
  if (!isHarmonic(l, m) || !isHarmonic(l, s)) return [NaN, NaN];
  // Wigner's d comes with (-1)^m for m above 0
  const p = Math.sqrt((2 * l + 1) / (4 * Math.PI)) * wigner(l, m, -s, theta) * (minus && s % 2 ? -1 : 1) * (m > 0 && m % 2 ? -1 : 1) * scaled(l, Math.max(m, 0), how);
  return [p * M.cos(m * phi), p * M.sin(m * phi)];
}

// ---- of an expression --------------------------------------------------------------------------------

type F = (x: number) => number;
/** So many numbers for one, always as many: the places of a vector, the two parts of a complex number. Each of them is as close as it would be alone. */
export type Several = (x: number) => ArrayLike<number>;
const NODES = [0.9914553711208126, 0.9491079123427585, 0.8648644233597691, 0.7415311855993945, 0.5860872354676911, 0.4058451513773972, 0.20778495500789848];
const WEIGHTS = [0.022935322010529224, 0.06309209262997856, 0.10479001032225019, 0.14065325971552592, 0.1690047266392679, 0.19035057806478542, 0.20443294007529889], MIDDLE = 0.20948214108472782;
const COARSE = [0, 0.1294849661688697, 0, 0.27970539148927664, 0, 0.3818300505051189, 0], COARSE_MIDDLE = 0.4179591836734694;
interface Stretch { a: number; b: number; y: Float64Array; off: Float64Array; /** With every y as if above 0. */ size: Float64Array }
/** One stretch with 15 points, and how far the 7 points among them are from it (Gauss and Kronrod). */
function stretch(f: Several, a: number, b: number): Stretch {
  const c = (a + b) / 2, h = (b - a) / 2, m = f(c), fine = Float64Array.from(m, (v) => v * MIDDLE), coarse = Float64Array.from(m, (v) => v * COARSE_MIDDLE), size = Float64Array.from(m, (v) => Math.abs(v) * MIDDLE);
  NODES.forEach((x, i) => {
    const l = f(c - h * x), r = f(c + h * x);
    for (let q = 0; q < fine.length; q++) { const both = l[q]! + r[q]!; fine[q]! += both * WEIGHTS[i]!; coarse[q]! += both * COARSE[i]!; size[q]! += (Math.abs(l[q]!) + Math.abs(r[q]!)) * WEIGHTS[i]!; }
  });
  return { a, b, y: fine.map((v) => v * h), off: fine.map((v, q) => Math.abs((v - coarse[q]!) * h)), size: size.map((v) => v * Math.abs(h)) };
}
/** The worst stretch is halved until all of them together are close enough, measured by the size of what is added up and not by 1. The ends themselves are
    never asked. `unsure`: it was 0 at every point, or it is less close than it should be. NaN for one that has none; the others stand. */
const FIRST_STRETCHES = 8, MOST_STRETCHES = 150, CLOSE = 1e-10, CLOSE_ENOUGH = 1e-6;
/** What is this small beside the largest of them is what rounding left of a 0. */
const ROUNDING = 2 ** -46;
export function integrals(f: Several, from: number, to: number, unsure: () => void = () => {}): Float64Array {
  const at = (i: number): number => (i === FIRST_STRETCHES ? to : from + ((to - from) * i) / FIRST_STRETCHES);
  const parts = Array.from({ length: FIRST_STRETCHES }, (_, i) => stretch(f, at(i), at(i + 1)));
  for (;;) {
    const all = (of: "y" | "off" | "size"): Float64Array => parts[0]!.y.map((_, q) => parts.reduce((n, p) => n + p[of][q]!, 0)), y = all("y"), off = all("off"), size = all("size");
    size.forEach((v, q) => { if (!Number.isFinite(y[q]!) || !Number.isFinite(v)) y[q] = NaN; });
    if (size.every((v) => v === 0)) { unsure(); return y.fill(0); }
    const open = [...y.keys()].filter((q) => !Number.isNaN(y[q]!) && !(off[q]! <= CLOSE * size[q]!));
    if (!open.length) return y;
    if (parts.length >= MOST_STRETCHES) {
      const most = size.reduce((n, v) => (Number.isFinite(v) ? Math.max(n, v) : n), 0), left = open.filter((q) => off[q]! > ROUNDING * most);
      for (const q of left) if (off[q]! > CLOSE_ENOUGH * size[q]!) y[q] = NaN;
      if (left.some((q) => !Number.isNaN(y[q]!))) unsure();
      return y;
    }
    const bad = (p: Stretch): number => open.reduce((n, q) => Math.max(n, p.off[q]! / size[q]!), 0);
    let worst = 0, most = bad(parts[0]!);
    parts.forEach((p, i) => { const n = bad(p); if (n > most) { most = n; worst = i; } });
    const [{ a, b }] = parts.splice(worst, 1) as [Stretch], c = (a + b) / 2;
    parts.push(stretch(f, a, c), stretch(f, c, b));
  }
}
export function integral(f: F, from: number, to: number, unsure: () => void = () => {}): number {
  if (!Number.isFinite(from) || !Number.isFinite(to)) return NaN;
  return from === to ? 0 : integrals((x) => [f(x)], from, to, unsure)[0]!;
}
/** How far off a number is beside its size: one that is reckoned, and one that is itself a slope, an area or a root of something else. */
export const SHARP = 2 ** -51, ROUGH = 2 ** -36;
/** From two points on each side: first very near for the size of x, then farther out, as long as that takes away noise and nothing else. `off`: how much of that is in what f gives, asked after f was. */
export function derivatives(f: Several, x: number, off: () => number = () => SHARP): Float64Array {
  const slope = (h: number): { y: Float64Array; noise: Float64Array } => {
    const [a, b, c, d] = [f(x - 2 * h), f(x - h), f(x + h), f(x + 2 * h)] as const, y = new Float64Array(a.length), by = off();
    y.forEach((_, q) => { y[q] = (8 * (c[q]! - b[q]!) - (d[q]! - a[q]!)) / (12 * h); });
    // that of f, and what x being off in its last digit makes of it
    const noise = y.map((v, q) => (Math.max(Math.abs(a[q]!), Math.abs(b[q]!), Math.abs(c[q]!), Math.abs(d[q]!), Math.abs(v * x)) * by) / h);
    if (by > SHARP) noise.fill(noise.reduce((n, v) => Math.max(n, v), 0)); // what was worked out together is off together: a 0 as well
    return { y, noise };
  };
  const farthest = 2 ** -10 * Math.max(1, Math.abs(x)), nearest = x === 0 ? 2 ** -100 : 2 ** (Math.floor(M.log2(Math.abs(x))) - 28); // times two to a power, so that x + h is exact
  const steps = [nearest];
  while (steps.at(-1)! < farthest) steps.push(Math.min(8 * steps.at(-1)!, farthest));
  const found: ReturnType<typeof slope>[] = [], at = (i: number): ReturnType<typeof slope> => (found[i] ??= slope(steps[i]!));
  return at(0).y.map((_, q) => {
    let i = 0;
    /** How much the next step changes it. Noise gets less from one to the next, and what comes from going too far more. */
    const change = (k: number): number => (k + 1 < steps.length ? Math.abs(at(k + 1).y[q]! - at(k).y[q]!) : Infinity);
    while (i + 1 < steps.length && at(i + 1).noise[q]! <= at(i).noise[q]!) {
      const now = change(i);
      if (now <= at(i).noise[q]! || change(i + 1) < now / 2) i++;
      else if (change(i + 2) < now / 2) i += 2;
      else break;
    }
    return at(i).y[q]!;
  });
}
export const derivative = (f: F, x: number): number => derivatives((v) => [f(v)], x)[0]!;
const sizeOf = (v: ArrayLike<number>): number => Array.from(v).reduce((n, q) => Math.max(n, Math.abs(q)), 0), squares = (v: ArrayLike<number>): number => Array.from(v).reduce((n, q) => n + q * q, 0);
type Many = (x: readonly number[]) => ArrayLike<number>;
type Over = (slopes: readonly (readonly number[])[], left: ArrayLike<number>) => ArrayLike<number>;
/** Where all that f gives is 0; null: none was found. There may be others. f takes and gives as many numbers. `over`: the step that the slopes, one row for each of them by one x after the other,
    say for what is left. First by Newton's way from `start`. When that leads nowhere: of one number, out from `start` on both sides until the sign changes, and in between; of several, by the same way
    with steps so short that less is left each time. */
export function zeros(f: Many, start: readonly number[], over: Over, off?: () => number): number[] | null {
  const direct = newton(f, start, over, off);
  if (direct) return direct;
  if (start.length === 1) { const x = between((v) => f([v])[0]!, start[0]!); return x === null ? null : [x]; }
  const near = downhill(f, start, over, off);
  return near && newton(f, near, over, off);
}
const slopesAt = (f: Many, x: readonly number[], rows: number, off?: () => number): number[][] => {
  const by = x.map((v, k) => derivatives((q) => f(x.map((w, j) => (j === k ? q : w))), v, off));
  return Array.from({ length: rows }, (_, row) => by.map((d) => d[row]!));
};
/** Close enough is measured by the size of x. */
function newton(f: Many, start: readonly number[], over: Over, off?: () => number): number[] | null {
  let x = [...start], step = Infinity;
  for (let i = 0; i < 100; i++) {
    const y = f(x);
    if (squares(y) === 0 && sizeOf(y) === 0) return x;
    const go = Array.from(over(slopesAt(f, x, y.length, off), y)), before = step;
    if (!go.every(Number.isFinite)) return null;
    step = sizeOf(go);
    x = x.map((v, k) => v - go[k]!);
    if (step <= 1e-13 * sizeOf(x) || (step <= 1e-9 * sizeOf(x) && step > 0.95 * before)) return x; // no closer: what is left is noise
  }
  if (sizeOf(x) <= 1e-10 * sizeOf(start)) { const none = x.map(() => 0); if (sizeOf(f(none)) === 0) return none; } // on its way there, and it would never arrive
  return step <= 1e-9 * sizeOf(x) ? x : null;
}
/** As fzero in MATLAB: a fiftieth of x to each side, and √2 times as far each time. Then halved until nothing is in between. Where the sign changes and nothing near is 0, at a jump or a pole, it is not. */
function between(f: F, start: number): number | null {
  const first = (start === 0 ? 1 : Math.abs(start)) / 50, sides = [-1, 1].map((way) => ({ way, x: start, y: f(start) }));
  for (let k = 0, d = first; k < 120; k++, d *= Math.SQRT2) for (const side of sides) {
    const x = start + side.way * d, y = f(x);
    if (y === 0) { if (f(x - d / 100) !== 0 || f(x + d / 100) !== 0) return x; side.y = NaN; continue; } // 0 all around: too small to be told from it
    if (Number.isFinite(y) && Number.isFinite(side.y) && y > 0 !== side.y > 0) {
      let [a, b, p, q] = [side.x, x, side.y, y];
      const most = Math.min(Math.abs(p), Math.abs(q));
      for (;;) {
        const c = a + (b - a) / 2;
        if (c === a || c === b) break;
        const r = f(c);
        if (r === 0) return c;
        if (!Number.isFinite(r)) { p = q = NaN; break; }
        if (r > 0 === p > 0) { a = c; p = r; } else { b = c; q = r; }
      }
      if (Math.min(Math.abs(p), Math.abs(q)) <= 1e-9 * most) return Math.abs(p) < Math.abs(q) ? a : b;
    }
    side.x = x; side.y = y;
  }
  return null;
}
/** Steps in the direction Newton's way says, halved until the step that the same slopes say for what is left then is shorter than this one (Deuflhard's damping): it does not matter in what units the numbers are, nor what the
    equations are multiplied by. Until the steps are short beside x; null: no step is short enough. */
function downhill(f: Many, start: readonly number[], over: Over, off?: () => number): number[] | null {
  let x = [...start], part = 1;
  for (let i = 0; i < 200; i++) {
    const y = f(x), slopes = slopesAt(f, x, y.length, off), go = Array.from(over(slopes, y)), long = Math.sqrt(squares(go));
    if (!go.every(Number.isFinite)) return null;
    if (sizeOf(go) <= 1e-6 * sizeOf(x)) return x;
    for (part = Math.min(1, 4 * part); ; part /= 2) {
      if (part < 1e-10) return null;
      const to = x.map((v, k) => v - part * go[k]!);
      if (Math.sqrt(squares(over(slopes, f(to)))) <= (1 - part / 4) * long) { x = to; break; }
    }
  }
  return x;
}
export const solve = (f: F, start: number): number => zeros(([x]) => [f(x!)], [start], (slopes, left) => [left[0]! / slopes[0]![0]!])?.[0] ?? NaN;

/** Whether they are the same but for the last half of their digits: Julia's isapprox, with what it starts from. Measured by the larger of the two alone,
    so that a very small number is not taken for 0. */
export const isApprox = (a: number, b: number): boolean => a === b || (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 2 ** -26 * Math.max(Math.abs(a), Math.abs(b)));
