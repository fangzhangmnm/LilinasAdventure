// The ends of a loop. created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { SHORTEST, inside, isAll, withEnd } from "../src/loop-region.ts";

test("an end of a loop goes no further than the sound and the other end", () => {
  const r = { from: 1, to: 3 };
  assert.deepEqual(withEnd(r, "from", 2, 4), { from: 2, to: 3 }); assert.deepEqual(withEnd(r, "to", 9, 4), { from: 1, to: 4 });
  assert.deepEqual(withEnd(r, "from", -5, 4), { from: 0, to: 3 }); assert.equal(withEnd(r, "from", 9, 4).from, 3 - SHORTEST); assert.equal(withEnd(r, "to", 0, 4).to, 1 + SHORTEST);
  const tiny = withEnd({ from: 0, to: 0.01 }, "from", 5, 0.01); assert.deepEqual(tiny, { from: 0, to: 0.01 }); // shorter than the shortest
});
test("all of it is the same as none", () => {
  assert.equal(isAll({ from: 0, to: 4 }, 4), true); assert.equal(isAll({ from: 0, to: 3.99 }, 4), false); assert.equal(isAll({ from: 0.01, to: 4 }, 4), false);
  assert.deepEqual(inside({ from: 1, to: 9 }, 4), { from: 1, to: 4 }); assert.deepEqual(inside({ from: 5, to: 9 }, 4), { from: 0, to: 4 });
});
