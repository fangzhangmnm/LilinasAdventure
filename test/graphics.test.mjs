// The small functions of graphics and animation, and the degrees. created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { CALCS, FN1 } from "../src/calc.ts";
import { EASES, EASE_WAYS, MOST_LAYERS, ease, noise, noise1, noise3, noise4, perlin, perlin1, perlin4, pingpong, remap, remapClamped } from "../src/graphics.ts";

const near = (got, want, by = 1e-12) => assert.ok(Math.abs(got - want) <= by, `${got}, not ${want}`);

test("there and back: up to the length, down to 0, and fractions stay", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((x) => pingpong(x, 3)), [0, 1, 2, 3, 2, 1, 0, 1]);
  assert.deepEqual([-1, -3, -4, 2.5, 3.5].map((x) => pingpong(x, 3)), [1, 3, 2, 2.5, 2.5]);
  assert.equal(pingpong(5, 0), 0); assert.ok(Number.isNaN(pingpong(Infinity, 3)));
});
test("one range to another: past the ends or not, and either may run downwards", () => {
  assert.equal(remap(5, 0, 10, 100, 200), 150); assert.equal(remap(15, 0, 10, 100, 200), 250); assert.equal(remapClamped(15, 0, 10, 100, 200), 200); assert.equal(remapClamped(-1, 0, 10, 100, 200), 100);
  assert.equal(remap(2, 10, 0, 0, 1), 0.8); assert.equal(remapClamped(11, 10, 0, 5, 1), 5); assert.equal(remapClamped(-1, 10, 0, 5, 1), 1);
  for (const f of [remap, remapClamped]) { assert.equal(f(0.1, 0.1, 0.7, 0.3, 0.9), 0.3); assert.equal(f(0.7, 0.1, 0.7, 0.3, 0.9), 0.9); }
  assert.ok(Number.isNaN(remapClamped(1, 2, 2, 0, 1))); assert.ok(Number.isNaN(remap(2, 2, 2, 0, 1)));
});
test("degrees: the well known angles come out as they are written, all the way round", () => {
  const { sind, cosd, tand } = FN1, all = (f, ...x) => x.map((d) => f(d) + 0);
  assert.deepEqual(all(cosd, 0, 60, 90, 120, 180, 240, 270, 300, 360, -90, 450), [1, 0.5, 0, -0.5, -1, -0.5, 0, 0.5, 1, 0, 0]);
  assert.deepEqual(all(sind, 0, 30, 90, 150, 180, 210, 270, 330, -30), [0, 0.5, 1, 0.5, 0, -0.5, -1, -0.5, -0.5]);
  assert.deepEqual(all(tand, 0, 45, 135, 180, 225, -45), [0, 1, -1, 0, 1, -1]); assert.equal(Math.abs(tand(90)), Infinity);
  for (let d = -400; d <= 400; d += 7) { near(sind(d), Math.sin(d * Math.PI / 180), 1e-14); near(cosd(d), Math.cos(d * Math.PI / 180), 1e-14); }
});
test("easing: ten shapes by three ways, from 0 to 1, and no further", () => {
  assert.equal(EASES.length, 10); assert.equal(Object.keys(CALCS.op_ease.fns).length, 30);
  for (const shape of EASES) for (const way of EASE_WAYS) {
    for (const [x, want] of [[0, 0], [1, 1], [-3, 0], [7, 1]]) assert.equal(ease(shape, way, x), want, `${shape} ${way} ${x}`);
    near(ease(shape, way, 1e-9), 0, 1e-2); near(ease(shape, way, 1 - 1e-9), 1, 1e-2);
    assert.ok(Number.isNaN(ease(shape, way, NaN)));
  }
  for (const shape of EASES) for (const x of [0.1, 0.3, 0.5, 0.8]) { near(ease(shape, "out", x), 1 - ease(shape, "in", 1 - x)); near(ease(shape, "inout", x) + ease(shape, "inout", 1 - x), 1); }
  assert.equal(ease("quad", "in", 0.5), 0.25); assert.equal(ease("quad", "out", 0.5), 0.75); assert.equal(ease("cubic", "inout", 0.25), 0.0625);
  assert.ok(ease("back", "in", 0.3) < 0 && ease("elastic", "out", 0.15) > 1);
});
test("noise: Perlin's own, 0 at whole places, and it stays within -1 and 1", () => {
  // his Java, copied line by line, gave these with z = 0
  for (const [x, y, want] of [[0.5, 0.25, -0.07763671875], [-3.7, 12.3, 0.07692287904000128], [255.5, 255.5, -0.625], [1000.1, -0.6, -0.45473789951999444]]) assert.equal(perlin(x, y), want);
  for (const [x, y] of [[0, 0], [3, -5], [300, 7]]) assert.equal(perlin(x, y) + 0, 0);
  for (let k = 0; k < 500; k++) {
    const x = k * 0.37 - 80, y = k * 0.91 - 200;
    assert.equal(noise(x, y, 1, 1), perlin(x, y)); assert.equal(noise(x, y, 1, 0), perlin(x, y));
    near(noise(x, y, 2, 1), (perlin(x, y) + perlin(2 * x, 2 * y) / 2) / 1.5);
    assert.ok(Math.abs(noise(x, y, 6, 0.5)) <= 1);
  }
  for (const layers of [0, -1, 1.5, MOST_LAYERS + 1, NaN, Infinity]) assert.ok(Number.isNaN(noise(0.5, 0.5, layers, 1)), String(layers));
  assert.ok(Number.isFinite(noise(0.3, 0.4, MOST_LAYERS, 1))); assert.ok(Number.isNaN(noise(Infinity, 0, 1, 1)));
});
test("noise in one, three and four dimensions: as the references have it, and in layers", () => {
  // noise1234.c in double, ImprovedNoise.java and ImprovedNoise4D.java gave these
  for (const [x, want] of [[0.5, 0.329], [-3.7, 0.5063862719999997], [255.25, 0.093908203125], [12.3, 0.1845295200000004]]) assert.equal(perlin1(x), want);
  for (const [at, want] of [[[0.5, 0.25, 0.75], -0.4098787307739258], [[-3.7, 12.3, 8.1], -0.2667108182791675], [[255.5, 255.5, -0.5], -0.875]]) assert.equal(perlin(...at), want);
  for (const [at, want] of [[[0.5, 0.25, 0.75, 0.1], -0.10588694773864749], [[-3.7, 12.3, 8.1, -2.2], 0.33389405461970106], [[255.5, 255.5, -0.5, 255.5], -0.0625]]) assert.equal(perlin4(...at), want);
  assert.equal(noise1(0.3, 1, 1), perlin1(0.3)); assert.equal(noise3(0.3, 0.4, 0, 3, 0.5), noise(0.3, 0.4, 3, 0.5)); assert.equal(noise4(0.3, 0.4, 0.5, 0.6, 1, 1), perlin4(0.3, 0.4, 0.5, 0.6));
  near(noise1(0.3, 2, 1), (perlin1(0.3) + perlin1(0.6) / 2) / 1.5); near(noise4(0.3, 0.4, 0.5, 0.6, 2, 1), (perlin4(0.3, 0.4, 0.5, 0.6) + perlin4(0.6, 0.8, 1, 1.2) / 2) / 1.5);
  for (const f of [(l) => noise1(0.5, l, 1), (l) => noise3(0.5, 0.5, 0.5, l, 1), (l) => noise4(0.5, 0.5, 0.5, 0.5, l, 1)]) for (const l of [0, 1.5, 65]) assert.ok(Number.isNaN(f(l)));
});
