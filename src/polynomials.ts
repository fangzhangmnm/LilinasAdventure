// Where a polynomial is 0. Of the second and third degree by formulas, of any degree as the eigenvalues of its companion matrix, as roots does in NumPy, and then a few of Newton's steps.
// Coefficients are only known to their last digit, and a root that is there twice falls apart, or is lost, by a change as small as that. So where a change of the coefficients within that would make it one root twice,
// it is one root twice. Real ones from the smallest to the largest, complex ones by the real part and then the imaginary one, as eigenvalues are.
// Only + - * / and roots: the same bits on every machine. created 2026-12-31 by Claude Code
import * as M from "./exact-math/exact.ts";
import { type Scalar, type Value, complex, eigen, flat, fromFlat, im, isComplex, re, tabulate } from "./tensor/index.ts";

const EPS = 2 ** -52, { abs, sqrt, max, sign } = Math;
const real = (x: Scalar): number => re(x) as number, imaginary = (x: Scalar): number => im(x) as number;
const inOrder = (a: Scalar, b: Scalar): number => real(a) - real(b) || imaginary(a) - imaginary(b);

/** a b - c d, as if it were only rounded once. */
function difference(a: number, b: number, c: number, d: number): number {
  const halves = (v: number): [number, number] => { const q = v * 134217729, high = q - (q - v); return [high, v - high]; };
  const lost = (x: number, y: number, p: number): number => { const [g, h] = halves(x), [r, s] = halves(y); return h * s - (p - g * r - h * r - g * s); };
  const p = a * b, q = c * d, y = p - q + (lost(a, b, p) - lost(c, d, q));
  return Number.isFinite(y) ? y : p - q;
}
/** All of them together by a power of 2, the largest near 1: nothing on the way is too large then. */
function evened(all: readonly number[]): number[] {
  let most = max(...all.map(abs)), by = 1;
  if (!(most > 0 && Number.isFinite(most))) return [...all];
  while (most >= 2) { most /= 2; by /= 2; }
  while (most < 1) { most *= 2; by *= 2; }
  return all.map((c) => c * by);
}
interface Found { /** Each one once. */ real: number[]; /** As many as its degree. */ all: Scalar[] }
const simple = (...x: number[]): Found => ({ real: x, all: x });

/** a x² + b x + c. */
function quadratic(a: number, b: number, c: number): Found {
  if (a === 0) return b === 0 ? simple() : simple((0 - c) / b);
  const d = difference(b, b, 4 * a, c), middle = (0 - b) / (2 * a);
  if (abs(d) <= EPS * (b * b + abs(4 * a * c))) return { real: [middle], all: [middle, middle] };
  if (d < 0) { const y = sqrt(-d) / abs(2 * a); return { real: [], all: [complex(middle, -y), complex(middle, y)] }; }
  const q = -(b + (b < 0 ? -1 : 1) * sqrt(d)) / 2, two = [q / a, c / q].sort((x, y) => x - y); // the two are not taken from each other
  return simple(...two);
}

/** a x³ + b x² + c x + d. One root from outside of all of them, where Newton's steps only go one way (Kahan 1986), and the two that are left after it. */
function cubic(a: number, b: number, c: number, d: number): Found {
  if (a === 0) return quadratic(b, c, d);
  const at = (x: number): number => ((a * x + b) * x + c) * x + d, slope = (x: number): number => (3 * a * x + 2 * b) * x + c;
  /** What the value may be off by there when each coefficient is off by its last digit, and the working out as well. */
  const blur = (x: number): number => 4 * EPS * (((abs(a * x) + abs(b)) * abs(x) + abs(c)) * abs(x) + abs(d));
  const nearer = (x: number): number => { for (let i = 0; i < 3; i++) { const s = slope(x), y = x - at(x) / s; if (!(s !== 0 && Number.isFinite(y) && abs(at(y)) < abs(at(x)))) break; x = y; } return x; };
  const turn = (0 - b) / (3 * a);
  if (abs(slope(turn)) <= 4 * EPS * (abs(3 * a * turn * turn) + abs(2 * b * turn) + abs(c)) && abs(at(turn)) <= blur(turn)) return { real: [turn], all: [turn, turn, turn] };
  const flat = quadratic(3 * a, 2 * b, c).real.filter((x) => abs(at(x)) <= blur(x)).sort((x, y) => abs(at(x)) - abs(at(y)))[0];
  if (flat !== undefined) { const other = nearer((0 - b) / a - 2 * flat), all = [flat, flat, other].sort((x, y) => x - y); return { real: [...new Set(all)], all }; }
  let x = turn;
  const here = at(turn) / a, steep = -slope(turn) / a;
  if (here !== 0) {
    const side = sign(here), r = steep > 0 ? 1.324718 * max(M.cbrt(abs(here)), sqrt(steep)) : M.cbrt(abs(here));
    for (let next = turn - side * r, i = 0; i < 200 && side * next > side * x || x === turn && i === 0; i++) { x = next; const s = slope(x); if (s === 0) break; next = x - at(x) / s / (1 + 4 * EPS); }
  }
  x = nearer(x);
  // what is left when x is taken out, from the end where less is lost
  let b1 = a * x + b, c1 = b1 * x + c;
  if (abs(a * x * x * x) > abs(d) && x !== 0) { c1 = -d / x; b1 = (c1 - c) / x; }
  const rest = quadratic(a, b1, c1);
  if (rest.real.length < 2) return { real: [x], all: [x, ...rest.all].sort(inOrder) };
  return simple(...[x, ...rest.real.map(nearer)].sort((p, q) => p - q));
}

/** Of the second or the third degree, by as many coefficients, the highest power first. Empty where one of them is no number, or nothing has an x in it. */
export function rootsOf(coefficients: readonly number[]): Found {
  if (!coefficients.every(Number.isFinite)) return simple();
  const [a, b, c, d] = evened(coefficients);
  const found = d === undefined ? quadratic(a!, b!, c!) : cubic(a!, b!, c!, d);
  return { real: found.real.map((x) => x + 0), all: found.all.map((x) => (isComplex(x) ? x : x as number + 0)) }; // never -0
}

interface Pair { x: number; y: number }
/** Every root of a polynomial of any degree, as often as it is there. `coefficients`: the highest power first. Null: nothing in it has an x. */
export function polynomialRoots(coefficients: readonly Scalar[]): Value | null {
  const first = coefficients.findIndex((c) => real(c) !== 0 || imaginary(c) !== 0), last = coefficients.reduce<number>((k, c, i) => (real(c) !== 0 || imaginary(c) !== 0 ? i : k), -1);
  if (first < 0 || first === coefficients.length - 1 || !coefficients.every((c) => Number.isFinite(real(c)) && Number.isFinite(imaginary(c)))) return null;
  const p = coefficients.slice(first, last + 1), n = p.length - 1, none = coefficients.length - 1 - last, plain = p.every((c) => imaginary(c) === 0);
  let found: Scalar[] = [];
  if (n && n <= 3 && plain) found = rootsOf(p.map(real)).all;
  else if (n) {
    const over = ({ x, y }: Pair): Pair => { const d = real(p[0]!), e = imaginary(p[0]!), size = d * d + e * e; return { x: (x * d + y * e) / size, y: (y * d - x * e) / size }; };
    const companion = tabulate([n, n], (i, j) => { if (i) return i === j + 1 ? 1 : 0; const q = over({ x: -real(p[j + 1]!), y: -imaginary(p[j + 1]!) }); return plain ? q.x : complex(q.x, q.y); });
    found = flat(eigen(companion).values).map((v) => nearer(p, { x: real(v), y: imaginary(v) })).map(({ x, y }) => (y === 0 ? x : complex(x, y)));
  }
  const all = [...found, ...Array<number>(none).fill(0)].sort(inOrder);
  return fromFlat([all.length], all);
}
/** Newton's steps, as long as they bring it nearer to 0. */
function nearer(p: readonly Scalar[], from: Pair): Pair {
  const at = ({ x, y }: Pair): [Pair, Pair] => {
    let f: Pair = { x: 0, y: 0 }, s = f;
    for (const c of p) { s = { x: s.x * x - s.y * y + f.x, y: s.x * y + s.y * x + f.y }; f = { x: f.x * x - f.y * y + real(c), y: f.x * y + f.y * x + imaginary(c) }; }
    return [f, s];
  };
  let best = from, [f, s] = at(from);
  for (let i = 0; i < 4; i++) {
    const size = s.x * s.x + s.y * s.y, next = { x: best.x - (f.x * s.x + f.y * s.y) / size, y: best.y - (f.y * s.x - f.x * s.y) / size };
    if (!(size > 0 && Number.isFinite(next.x) && Number.isFinite(next.y))) break;
    const [g, t] = at(next);
    if (!(g.x * g.x + g.y * g.y < f.x * f.x + f.y * f.y)) break;
    best = next; f = g; s = t;
  }
  return best;
}
