// Numbers that take more than a line to work out, against known values. created 2026-12-29 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { BITS, NORMAL, besselJ, beta, bitNot, combinations, derivative, erf, erfc, factorial, fromBase, fromDms, gamma, gcd, integral, isApprox, lcm, permutations, quotient, realHarmonic, roundTo, solve, toBase, toDms } from "../src/numeric.ts";
import { mod } from "../src/calc.ts";
import { CONVERSIONS, PHYSICAL } from "../src/quantities.ts";

const near = (a, b, off = 1e-13) => assert.ok(Math.abs(a - b) <= off * Math.max(Math.abs(b), Number.MIN_VALUE) || a === b, `${a} is not ${b}`);

test("whole numbers", () => {
  for (const [a, b] of [[7, 2], [-7, 2], [7, -2], [-7, -2], [1, 0.1], [6, 3], [0, 5]]) near(quotient(a, b) * b + mod(a, b), a, 1e-12);
  assert.deepEqual([quotient(-7, 2), quotient(1, 0.1), quotient(1, 0)], [-4, 9, NaN]);
  assert.deepEqual([gcd(12, 18), gcd(-12, 18), gcd(0, 0), lcm(4, 6), lcm(0, 6), gcd(1.5, 3)], [6, 6, 0, 12, 0, NaN]);
  assert.deepEqual([roundTo(1.005, 2), roundTo(1234, -2), roundTo(1e-9, 3), roundTo(-2.5, 0), roundTo(1.5, 0.5)], [1.01, 1200, 0, -2, NaN]);
  assert.deepEqual([factorial(5, 1), factorial(7, 2), factorial(0, 1), factorial(171, 1), factorial(-1, 1), factorial(2.5, 1)], [120, 105, 1, Infinity, NaN, NaN]);
  assert.deepEqual([permutations(5, 2), combinations(5, 2), combinations(52, 5), combinations(3, 4), combinations(1e9, 5e8)], [20, 10, 2598960, 0, Infinity]);
});
test("other bases and bits", () => {
  assert.deepEqual([toBase(255, 16), toBase(-5, 2), toBase(1.5, 2)], ["FF", "-101", NaN]);
  assert.deepEqual([fromBase(" ff ", 16), fromBase("-101", 2), fromBase("9", 8), fromBase("", 2)], [255, -5, NaN, NaN]);
  assert.deepEqual([BITS.and(12, 10), BITS.or(12, 10), BITS.xor(12, 10), BITS.xnor(12, 10), bitNot(0), BITS.and(2 ** 40 + 1, 2 ** 40)], [8, 14, 6, -7, -1, 2 ** 40]);
  assert.deepEqual([fromDms(1, 30, 36), fromDms(-1, 30, 0), toDms(1.51), toDms(-0.5), toDms(59.9999999)], [1.51, -1.5, "1°30′36″", "-0°30′0″", "60°0′0″"]);
});
test("special functions", () => {
  near(erf(0.5), 0.5204998778130465); near(erf(-1), -0.8427007929497149); near(erf(2.5), 0.9995930479825550); near(erfc(3), 2.209049699858544e-5); near(erfc(10), 2.088487583762545e-45, 1e-12);
  near(NORMAL.P(1), 0.8413447460685429); near(NORMAL.Q(-1), 0.3413447460685429); near(NORMAL.R(2), 0.02275013194817921, 1e-12);
  near(gamma(0.5), Math.sqrt(Math.PI)); near(gamma(-0.5), -2 * Math.sqrt(Math.PI)); near(gamma(4.5), 11.631728396567448); { let y = Math.sqrt(Math.PI); for (let k = 0.5; k < 170; k++) y *= k; near(gamma(170.5), y, 1e-12); } assert.equal(gamma(5), 24); assert.ok(Number.isNaN(gamma(-2)));
  near(beta(2, 3), 1 / 12); near(beta(100, 100), 2.2087606931994366e-61, 1e-10);
  near(besselJ(0, 1), 0.7651976865579666); near(besselJ(3, 5), 0.3648312306136670, 1e-12); near(besselJ(1, 0) + 1, 1); assert.ok(Number.isNaN(besselJ(0.5, 1)));
});
test("real spherical harmonics: the ones of graphics, and each has 1 over the sphere and 0 with another", () => {
  const Y = (l, m, a, b) => realHarmonic(l, m, a, b, { signed: false, norm: "one" }), th = 0.7, ph = 0.4, x = Math.sin(th) * Math.cos(ph), y = Math.sin(th) * Math.sin(ph), z = Math.cos(th);
  near(Y(0, 0, th, ph), 0.28209479177387814); near(Y(1, -1, th, ph), 0.4886025119029199 * y); near(Y(1, 0, th, ph), 0.4886025119029199 * z); near(Y(1, 1, th, ph), 0.4886025119029199 * x);
  near(Y(2, -2, th, ph), 1.0925484305920792 * x * y); near(Y(2, 0, th, ph), 0.31539156525252005 * (3 * z * z - 1), 1e-12); near(Y(2, 2, th, ph), 0.5462742152960396 * (x * x - y * y), 1e-12);
  const over = (f) => integral((t) => { let all = 0; for (let i = 0; i < 32; i++) all += f(t, (i * Math.PI) / 16); return (all * Math.PI) / 16 * Math.sin(t); }, 0, Math.PI);
  near(over((t, p) => Y(7, -3, t, p) ** 2), 1, 1e-10); assert.ok(Math.abs(over((t, p) => Y(7, 3, t, p) * Y(5, 3, t, p))) < 1e-10);
  assert.ok([Y(1, 2, 0, 0), Y(1.5, 0, 0, 0), Y(-1, 0, 0, 0)].every(Number.isNaN)); assert.ok(Number.isFinite(Y(500, 300, 1, 1)));
});
test("of an expression", () => {
  near(integral((x) => x * x, 0, 3), 9); near(integral((x) => Math.exp(x) * Math.sin(x), 0, Math.PI), (Math.exp(Math.PI) + 1) / 2); near(integral((x) => 1 / Math.sqrt(x), 0, 1), 2, 1e-9); near(integral((x) => x, 1, 0), -0.5); near(integral(Math.abs, -1, 2), 2.5, 1e-9);
  assert.ok(Number.isNaN(integral((x) => 1 / x, 0, 1))); assert.ok(Number.isNaN(integral((x) => x, 0, Infinity)));
  near(derivative(Math.sin, 1), Math.cos(1), 1e-11); near(derivative((x) => x ** 3, 100), 30000, 1e-10);
  near(solve((x) => x * x - 2, 1), Math.SQRT2); near(solve((x) => Math.cos(x) - x, 1), 0.7390851332151607, 1e-12); near(solve((x) => (x - 1) ** 2, 3), 1, 1e-5); assert.ok(Number.isNaN(solve((x) => x * x + 1, 1)));
});
test("of an expression whose numbers are very small: near enough is measured by them, not by 1", () => {
  const kT = 1.380649e-23 * 300, boltzmann = (E) => Math.exp(-E / kT);
  near(derivative(boltzmann, kT), -Math.exp(-1) / kT, 1e-11); near(derivative(boltzmann, 0), -1 / kT, 1e-11); near(derivative((x) => x ** 3, 1e-9), 3e-18, 1e-11); near(derivative(Math.exp, 1e-9), 1, 1e-8); near(derivative((x) => x + 1e6, 0), 1);
  near(solve((x) => x - 1.6e-19, 0), 1.6e-19); near(solve((x) => x * x - 1e-20, 1), 1e-10); assert.equal(solve((x) => x * x, 1), 0); assert.ok(Number.isNaN(solve((x) => Math.exp(-x), 0)));
  let unsure = 0; const area = (f, from, to) => integral(f, from, to, () => unsure++), bump = (at, width) => (x) => Math.exp(-(((x - at) / width) ** 2));
  near(area((x) => 1e-12 * bump(1, 0.01)(x), 0, 50), 1e-14 * Math.sqrt(Math.PI), 1e-9); near(area(bump(300, 0.1), 0, 1000), 0.1 * Math.sqrt(Math.PI), 1e-9); assert.ok(Math.abs(area(Math.sin, -3, 3)) < 1e-15); assert.equal(unsure, 0);
  assert.equal(area(bump(300.1, 0.001), 0, 1000), 0); assert.equal(unsure, 1);
});
test("about the same: measured by the larger one, so that a small number is not 0", () => {
  for (const [a, b, same] of [[0.1 + 0.2, 0.3, true], [2 + 2 ** -51, 2, true], [1.380649e-23, 0, false], [1.380649e-23, 1.3806e-23, false], [1, 1 + 1e-9, true], [1, 1.0000001, false], [0, 0, true], [Infinity, Infinity, true], [Infinity, 1, false], [NaN, NaN, false], [-1, 1, false]]) assert.equal(isApprox(a, b), same, `${a} ${b}`);
});
test("quantities: forty of each, there and back, and what is worked out agrees with the published digits", () => {
  assert.equal(Object.keys(PHYSICAL).length, 40); assert.equal(Object.keys(CONVERSIONS).length, 40);
  for (const { from, to, run } of Object.values(CONVERSIONS)) near(CONVERSIONS[`${to}-${from}`].run(run(7)), 7);
  assert.equal(CONVERSIONS["f-c"].run(212), 100); near(CONVERSIONS["km_h-m_s"].run(36), 10);
  for (const [k, v] of Object.entries({ reduced_planck: 1.054571817e-34, flux_quantum: 2.067833848e-15, conductance_quantum: 7.748091729e-5, gas: 8.314462618, faraday: 96485.33212, molar_volume: 22.71095464e-3, stefan_boltzmann: 5.670374419e-8, first_radiation: 3.741771852e-16, second_radiation: 1.438776877e-2 })) near(PHYSICAL[k][0], v, 1e-9);
});
test("slopes where f turns fast beside x, and roots that Newton's way alone does not reach", () => {
  const near = (x, y, off) => assert.ok(Math.abs(x - y) <= off * Math.abs(y), `${x} ${y}`);
  near(derivative(Math.sin, 1000), Math.cos(1000), 1e-9); near(derivative((x) => Math.sin(1000 * x), 1), 1000 * Math.cos(1000), 1e-9); near(derivative(Math.exp, 40), Math.exp(40), 1e-10); near(derivative((x) => x * x, 1e-15), 2e-15, 1e-12);
  assert.equal(solve(Math.atan, 3), 0); near(solve((x) => x ** 3 - 2 * x + 2, 0), -1.7692923542386314, 1e-15); assert.equal(solve(Math.log, 7.7), 1); assert.equal(solve(Math.cbrt, 1), 0);
  for (const f of [(x) => 1 / x, (x) => (x < 1 ? -1 : 1), (x) => x * x + 1, (x) => Math.exp(-x)]) assert.ok(Number.isNaN(solve(f, 0.5)), String(f));
});
