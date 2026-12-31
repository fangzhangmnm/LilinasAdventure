// The small functions of graphics and animation: there and back, one range to another, easing, noise. Numbers in and one number out; the same in gives the same out,
// on every machine. The blocks take them from calc.ts. Which definition each follows, and why: ai-docs/workorders/math-blocks.md, 24. created 2026-12-31 by Claude Code
import * as M from "./exact-math/exact.ts";

/** Up from 0 to `length` and down again, over and over; fractions stay. As Mathf.PingPong of Unity and pingpong of Godot; with a length of 0 it is 0, as in the latter. */
export function pingpong(x: number, length: number): number {
  if (length === 0) return Number.isFinite(x) ? 0 : NaN;
  const round = 2 * length, r = (x - length) % round;
  return Math.abs((r !== 0 && r < 0 !== round < 0 ? r + round : r) - length);
}

/** From the range a…b to the range c…d, in proportion, and further on outside of it: Remap of Shader Graph, remap of Godot, efit of Houdini. Both ends come out exactly. */
export function remap(x: number, a: number, b: number, c: number, d: number): number {
  const t = (x - a) / (b - a);
  return t < 0.5 ? c + (d - c) * t : d - (d - c) * (1 - t);
}
/** The same, and no further than its ends: fit of Houdini, Map Range Clamped of Unreal. Either range may run downwards. */
export function remapClamped(x: number, a: number, b: number, c: number, d: number): number {
  const t = (x - a) / (b - a);
  return a === b ? NaN : t <= 0 ? c : t >= 1 ? d : remap(x, a, b, c, d);
}

// ---- easing: Robert Penner's equations, as easings.net has them ----

const bounceOut = (x: number): number => {
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x - 1.5 / d) * (x - 1.5 / d) + 0.75;
  if (x < 2.5 / d) return n * (x - 2.25 / d) * (x - 2.25 / d) + 0.9375;
  return n * (x - 2.625 / d) * (x - 2.625 / d) + 0.984375;
};
/** From 0 to 1, slow at first. `both`: for the one that is slow at both ends, where two of them are a little different. */
const EASE_IN = {
  sine: (x: number) => 1 - M.cos((x * Math.PI) / 2),
  quad: (x: number) => x * x,
  cubic: (x: number) => x * x * x,
  quart: (x: number) => x * x * x * x,
  quint: (x: number) => x * x * x * x * x,
  expo: (x: number) => M.pow(2, 10 * x - 10),
  circ: (x: number) => 1 - Math.sqrt(1 - x * x),
  back: (x: number, both: boolean) => { const s = both ? 1.70158 * 1.525 : 1.70158; return x * x * ((s + 1) * x - s); },
  bounce: (x: number) => 1 - bounceOut(1 - x),
  elastic: (x: number, both: boolean) => { const period = both ? 0.45 : 0.3; return -M.pow(2, 10 * x - 10) * M.sin(((x - 1 - period / 4) * 2 * Math.PI) / period); },
} satisfies Record<string, (x: number, both: boolean) => number>;
export const EASES = Object.keys(EASE_IN) as (keyof typeof EASE_IN)[];
export const EASE_WAYS = ["in", "out", "inout"] as const;
/** What is before the beginning is the beginning, and what is after the end is the end. */
export function ease(shape: keyof typeof EASE_IN, way: (typeof EASE_WAYS)[number], x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const f = EASE_IN[shape];
  if (way === "in") return f(x, false);
  if (way === "out") return 1 - f(1 - x, false);
  return x < 0.5 ? f(2 * x, true) / 2 : 1 - f(2 - 2 * x, true) / 2;
}

// ---- noise: Ken Perlin, Improving Noise, SIGGRAPH 2002; his reference is https://mrl.cs.nyu.edu/~perlin/noise/ ; in one dimension Gustavson, https://github.com/stegu/perlin-noise ----

const P = [151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,
  88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,
  80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,
  182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,228,251,34,242,193,238,
  210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,
  78,66,215,61,156,180];
const at = (i: number): number => P[i & 255]!;
const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
const between = (t: number, a: number, b: number): number => a + t * (b - a);
/** His twelve directions, and four of them once more. */
function slope(hash: number, x: number, y: number, z: number): number {
  const h = hash & 15, u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}
/** His thirty-two directions in four dimensions. */
function slope4(hash: number, x: number, y: number, z: number, w: number): number {
  const h = hash & 31, [a, b, c] = h < 8 ? [y, z, w] : h < 16 ? [w, x, y] : h < 24 ? [z, w, x] : [y, z, w];
  return ((h & 4) === 0 ? -a : a) + ((h & 2) === 0 ? -b : b) + ((h & 1) === 0 ? -c : c);
}
/** ImprovedNoise.java; in two dimensions its plane z = 0. 0 wherever all of them are whole. It begins again after 256. */
export function perlin(x: number, y: number, z = 0): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), p = x - X, q = y - Y, r = z - Z, u = fade(p), v = fade(q);
  // the remainder first: & alone would do for 32 bits only
  const i = X % 256, j = Y % 256, k = Z % 256, A = at(i) + j, B = at(i + 1) + j;
  const sheet = (d: number): number => {
    const corner = (from: number, dx: number, dy: number): number => slope(at(at(from + dy) + k + d), p - dx, q - dy, r - d);
    return between(v, between(u, corner(A, 0, 0), corner(B, 1, 0)), between(u, corner(A, 0, 1), corner(B, 1, 1)));
  };
  return between(fade(r), sheet(0), sheet(1));
}
/** ImprovedNoise4D.java. Its directions are others, so with w = 0 it is not the one in three dimensions. */
export function perlin4(x: number, y: number, z: number, w: number): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), W = Math.floor(w), p = x - X, q = y - Y, r = z - Z, s = w - W, u = fade(p), v = fade(q), t = fade(r);
  const i = X % 256, j = Y % 256, k = Z % 256, l = W % 256;
  const corner = (dx: number, dy: number, dz: number, dw: number): number => slope4(at(at(at(at(i + dx) + j + dy) + k + dz) + l + dw), p - dx, q - dy, r - dz, s - dw);
  const sheet = (dz: number, dw: number): number => between(v, between(u, corner(0, 0, dz, dw), corner(1, 0, dz, dw)), between(u, corner(0, 1, dz, dw), corner(1, 1, dz, dw)));
  return between(fade(s), between(t, sheet(0, 0), sheet(1, 0)), between(t, sheet(0, 1), sheet(1, 1)));
}
/** In one dimension by itself: noise1 of Stefan Gustavson's noise1234, with Perlin's table and curve and slopes of 1 to 8 either way. A line through the others has flat places. */
export function perlin1(x: number): number {
  const X = Math.floor(x), p = x - X, i = X % 256, slope1 = (hash: number, d: number): number => { const g = 1 + (hash & 7); return (hash & 8 ? -g : g) * d; };
  return 0.188 * between(fade(p), slope1(at(i), p), slope1(at(i + 1), p - 1));
}
export const MOST_LAYERS = 64;
/** Fractional Brownian motion: each layer is twice as fine as the one before and 2^-h times as high, h being the Hurst exponent. All of it is divided by the sum of the heights, so it goes
    no further than one layer does. One layer is the noise itself. No result for less than one layer, or for more than there can be anything in: the 64th is too fine for numbers this long. */
function layered(one: (fine: number) => number, where: readonly number[], layers: number, h: number): number {
  if (!Number.isInteger(layers) || layers < 1 || layers > MOST_LAYERS || !where.every(Number.isFinite)) return NaN;
  const less = M.pow(2, -h);
  let sum = 0, all = 0, high = 1, fine = 1;
  for (let k = 0; k < layers; k++) { sum += high * one(fine); all += high; high *= less; fine *= 2; }
  return sum / all;
}
export const noise1 = (x: number, layers: number, h: number): number => layered((f) => perlin1(x * f), [x], layers, h);
export const noise = (x: number, y: number, layers: number, h: number): number => layered((f) => perlin(x * f, y * f), [x, y], layers, h);
export const noise3 = (x: number, y: number, z: number, layers: number, h: number): number => layered((f) => perlin(x * f, y * f, z * f), [x, y, z], layers, h);
export const noise4 = (x: number, y: number, z: number, w: number, layers: number, h: number): number => layered((f) => perlin4(x * f, y * f, z * f, w * f), [x, y, z, w], layers, h);
