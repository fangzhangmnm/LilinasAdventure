// The marks of dummy variables: which animal a number is, and which number a new one gets. created 2026-12-30 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { PICTURES } from "../src/animals.ts";
import { ANIMALS, SPOTS, animalOf, drawingOf, freeNumber } from "../src/dummy-looks.ts";
import { en } from "../src/words/en.ts";
import { zh } from "../src/words/zh.ts";

test("animals go by ordinals: from 1, and again from the first after the last; each has a name and a picture of its own", () => {
  const all = Object.keys(PICTURES), last = all.length;
  assert.equal(animalOf(1), all[0]); assert.equal(animalOf(last), all[last - 1]); assert.equal(animalOf(last + 1), all[0]);
  for (const words of [zh, en]) { assert.deepEqual(Object.keys(words.animals).sort(), [...all].sort()); assert.equal(new Set(Object.values(words.animals)).size, last); }
  assert.equal(new Set(ANIMALS.map((draw) => draw(0, 0, "#000000"))).size, last);
});
test("however many animals there are now, any ordinal in a project is one of them", () => {
  for (const n of [1, 12, 13, 90, 91, 1000]) { const a = animalOf(n); assert.ok(zh.animals[a] && en.animals[a], String(n)); assert.match(drawingOf({ animal: n })(0, 0, "#000000"), /^<g /); }
});
test("a new one gets the least number that is free", () => {
  assert.equal(freeNumber(new Set()), 1); assert.equal(freeNumber(new Set([1, 2, 4])), 3); assert.equal(freeNumber(new Set([2])), 1);
});
test("further in than there are dots: the last one", () => { assert.equal(drawingOf({ spot: 9 }), SPOTS.at(-1)); });
