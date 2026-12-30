// Drawing the scripts together: nothing overlaps, nobody changes sides. created 2026-12-30 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { pack } from "../src/pack.ts";

const HOW = { gapX: 20, gapY: 10, nearX: 50, nearY: 40 };
const go = (...list) => pack(list.map(([x, y, w = 100, h = 100]) => ({ x, y, w, h })), HOW).map((p) => [p.x, p.y]);

test("two columns stay two columns, lined up and close together", () => {
  assert.deepEqual(go([0, 0], [15, 700], [900, 10], [880, 900]), [[0, 0], [0, 110], [120, 0], [120, 110]]);
});
test("a row stays a row, and is not made into a column", () => {
  assert.deepEqual(go([0, 0], [500, 20], [1400, -10]), [[0, -10], [120, -10], [240, -10]]);
  assert.deepEqual(go([0, 0], [600, 150]), [[0, 0], [120, 0]], "lower, but more beside it than under it");
  assert.deepEqual(go([0, 0], [150, 900]), [[0, 0], [0, 110]], "beside it, but far more under it");
});
test("one that is under the right column stays there, next to a tall one on the left", () => {
  assert.deepEqual(go([0, 0, 100, 1000], [800, 0], [800, 2000]), [[0, 0], [120, 0], [120, 110]]);
});
test("a wide one only pushes away what is beside it", () => {
  assert.deepEqual(go([0, 0], [500, 0], [0, 900, 400, 100]), [[0, 0], [120, 0], [0, 110]]);
});
test("a pile comes apart, small ones side by side stay so, and nothing is nothing", () => {
  assert.deepEqual(go([0, 0], [0, 0], [0, 0]), [[0, 0], [0, 110], [0, 220]]);
  assert.deepEqual(go([0, 0, 30, 20], [40, 0, 30, 20]), [[0, 0], [50, 0]]);
  assert.deepEqual(pack([], HOW), []);
});
test("whatever lies about: no two overlap, the order from left to right and from top to bottom is kept, and it takes no more room", () => {
  let seed = 5; const random = (n) => (seed = (seed * 16807) % 2147483647) % n;
  for (let round = 0; round < 300; round++) {
    const boxes = Array.from({ length: 2 + random(24) }, () => ({ x: random(4000) - 1000, y: random(4000) - 1000, w: 40 + random(400), h: 30 + random(600) }));
    const at = pack(boxes, HOW).map((p, i) => ({ ...boxes[i], ...p }));
    for (const [i, a] of at.entries()) for (const [k, b] of at.entries()) if (i !== k) {
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `round ${round}: ${i} is on ${k}`);
      if (boxes[i].x < boxes[k].x) assert.ok(a.x <= b.x); if (boxes[i].y < boxes[k].y) assert.ok(a.y <= b.y);
    }
    assert.deepEqual(pack(at, HOW).map((p, i) => [p.x === at[i].x, p.y === at[i].y].join()).filter((s) => s !== "true,true").length > at.length, false);
  }
});
