// The list of what went wrong. created 2026-12-29 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { createWarnings } from "../src/warnings.ts";

const heard = () => { const calls = []; return { calls, log: createWarnings((all) => calls.push(all.map((w) => w.text).join(" "))) }; };
const w = (who, where, why, text) => ({ who, where, why, text });

test("kept once for each place and reason, in the order they came, the words of the first time", () => {
  const { calls, log } = heard();
  log.add(w("A", "1", "NaN", "a")); log.add(w("A", "1", "NaN", "other words")); log.add(w("A", "1", "slot x", "b")); log.add(w("B", "1", "NaN", "c")); log.add(w("A", "2", "NaN", "d")); log.add(w("B", "1", "NaN", "c"));
  assert.deepEqual(calls, ["a", "a b", "a b c", "a b c d"]);
});
test("cleared: gone, and kept again when it happens again; clearing nothing is no news", () => {
  const { calls, log } = heard();
  log.clear(); log.add(w("A", "1", "NaN", "a")); log.clear(); log.clear(); log.add(w("A", "1", "NaN", "a"));
  assert.deepEqual(calls, ["a", "", "a"]);
});
