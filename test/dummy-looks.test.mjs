// The marks of dummy variables: which animal a number is, and which number a new one gets. created 2026-12-30 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { ANIMALS, SPOTS, animalOf, drawingOf, freeNumber } from "../src/dummy-looks.ts";
import { en } from "../src/words/en.ts";
import { zh } from "../src/words/zh.ts";

test("animals go by numbers from 1 and begin again after the last; each has a name", () => {
  assert.equal(animalOf(1), 0); assert.equal(animalOf(ANIMALS.length), ANIMALS.length - 1); assert.equal(animalOf(ANIMALS.length + 1), 0);
  for (const words of [zh, en]) { assert.equal(words.animals.length, ANIMALS.length); assert.equal(new Set(words.animals).size, ANIMALS.length); }
  assert.equal(new Set(ANIMALS.map((draw) => draw(0, 0, "#000000"))).size, ANIMALS.length);
});
test("a new one gets the least number that is free", () => {
  assert.equal(freeNumber(new Set()), 1); assert.equal(freeNumber(new Set([1, 2, 4])), 3); assert.equal(freeNumber(new Set([2])), 1);
});
test("further in than there are dots: the last one", () => { assert.equal(drawingOf({ spot: 9 }), SPOTS.at(-1)); });
