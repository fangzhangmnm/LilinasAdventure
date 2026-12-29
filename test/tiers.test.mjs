// The table of which parts look after which files (parts-map.json): nothing in it points at something that is not there, and no file is left out.
// created 2026-12-29 by Claude Code
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("..", import.meta.url), read = (name) => readFileSync(new URL(name, root), "utf8");
const map = JSON.parse(read("test/parts-map.json")), under = (list, f) => list.some((p) => (p.endsWith("/") ? f.startsWith(p) : f === p));
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
const parts = new Set([...read("test/smoke.mjs").matchAll(/^\s*(?:part|both)\("([a-z]+)"/gm)].map((m) => m[1]).concat("lines"));

test("every part the table names is a part of the browser tests", () => {
  for (const [file, names] of Object.entries(map.files)) for (const p of names) assert.ok(parts.has(p), `${file}: ${p}`);
  for (const p of [...map.redline, ...Object.keys(map.ledger)]) assert.ok(parts.has(p), p);
  for (const { state, note } of Object.values(map.ledger)) { assert.ok(state === "flaky" || state === "known-red"); assert.ok(note); }
});

test("every file of the repository is in the table once; a file it names is there", () => {
  for (const f of tracked) {
    const places = [Object.hasOwn(map.files, f), under(map.noBrowser, f), under(map.generated, f), !Object.hasOwn(map.files, f) && under(map.publicLayer, f)].filter(Boolean).length;
    assert.equal(places, 1, `${f} is in ${places} places of test/parts-map.json`);
  }
  for (const f of [...Object.keys(map.files), ...map.redlineFirst]) assert.ok(tracked.includes(f), `${f} is not a file`);
  for (const f of map.publicLayer) assert.ok(f.endsWith("/") ? tracked.some((t) => t.startsWith(f)) : tracked.includes(f), `${f} is not there`);
});

test("every part has someone to look after: a file, the red line, or all of them", () => {
  const looked = new Set([...Object.values(map.files).flat(), ...map.redline]);
  for (const p of parts) assert.ok(looked.has(p), `no file is run ${p} for`);
});
