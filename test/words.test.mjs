// What the compiler cannot see in the tables of words. That nothing is missing in one of them it does see. created 2026-12-28 by Claude Code
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { otherNames } from "../src/strings.ts";
import { CURVES } from "../src/calc.ts";
import { en } from "../src/words/en.ts";
import { zh } from "../src/words/zh.ts";
import { EXPLAINS } from "../src/words/explains.ts";
import { KEYWORD_LETTERS } from "../src/formula-rules.ts";
import { KEYWORDS, wordFor } from "../src/keywords.ts";

test("toy cards show exact counts up to four digits and use local units above that", () => {
  assert.deepEqual([1, 9999].map(zh.cloneBadge), ["分身 1", "分身 9999"]);
  assert.deepEqual([1, 9999].map(en.cloneBadge), ["1 clone", "9999 clones"]);
  assert.deepEqual([10000, 12000, 250000000].map(zh.cloneBadge), ["分身 1万", "分身 1.2万", "分身 2.5亿"]);
  assert.deepEqual([10000, 12000, 2500000].map(en.cloneBadge), ["10K clones", "12K clones", "2.5M clones"]);
});

const han = /\p{Script=Han}/u;
/** Every word of a table with where it is; what is a function is called with something plain. */
function* wordsOf(w, at = "") {
  for (const [k, v] of Object.entries(w)) {
    if (typeof v === "string") yield [at + k, v];
    else if (typeof v === "function") yield [at + k, /^(messageParams|inlineAgain|useForAllBody|templateSlots|sharedKept|mayImport|safetySays)$/.test(k) ? v(["a", "b"], 2) : k === "warnShapes" ? v([[2, 3], [2], []], [{ operand: 0, axis: 1, length: 3 }, { operand: 1, axis: 0, length: 2 }]) : v(1, 2, 3, 4)];
    else yield* wordsOf(v, `${at}${k}.`);
  }
}

test("a block has the same places in every language, each once", () => {
  const places = (m) => (m.match(/%\d+/g) ?? []).sort((a, b) => +a.slice(1) - +b.slice(1));
  for (const [type, m] of Object.entries(zh.blocks)) {
    assert.deepEqual(places(en.blocks[type]), places(m), type);
    assert.deepEqual(places(m), places(m).map((_, i) => `%${i + 1}`), type);
  }
});

test("nothing is left in the other language", () => {
  for (const [at, text] of wordsOf(en)) assert.doesNotMatch(text, han, at);
  for (const [at, text] of wordsOf(en)) assert.doesNotMatch(text, /undefined|「|」|、|（|）|。/, at);
});

test("the app is called by its name in that language, on a home screen too", async () => {
  for (const [at, text] of wordsOf(zh)) if (at !== "manifest") assert.doesNotMatch(text, /Lilina|Adventure/i, at);
  for (const w of [zh, en]) {
    const m = JSON.parse(await readFile(new URL(`../${w.manifest}`, import.meta.url), "utf8"));
    assert.deepEqual([m.name, m.lang], [w.appName, w.code]);
  }
});

test("lists are as long, and the sample has its slot", () => {
  assert.equal(en.colours.length, zh.colours.length);
  assert.deepEqual(Object.entries(en.fnParams).map(([k, v]) => [k, v.length]), Object.entries(zh.fnParams).map(([k, v]) => [k, v.length]));
  for (const w of [zh, en]) assert.ok(w.samples.template.includes(`{${w.samples.slot}}`));
});

test("every word the page asks for is there, and none is written on it", async () => {
  const html = (await readFile(new URL("../index.html", import.meta.url), "utf8")).split("<!-- ICON-SPRITE:END -->")[1];
  const keys = [...html.matchAll(/data-(?:text|title)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length > 20);
  for (const w of [zh, en]) for (const k of keys) assert.equal(typeof k.split(".").reduce((q, p) => q?.[p], w), "string", k);
  assert.doesNotMatch(html, han);
});

test("a block is found by its names in every language; those shown are its own and the English ones", () => {
  assert.deepEqual(otherNames("motion_move"), { shown: ["move steps"], all: ["move steps", "移动 步"] });
  assert.ok(otherNames("control_clone").shown.includes("克隆") && otherNames("control_clone").shown.includes("clone"));
  assert.deepEqual(otherNames("op_equals"), { shown: ["等于", "equals"], all: ["等于", "equals"] });
});
test("every curve has a name, and words in front of each of its inputs", () => {
  for (const w of [zh, en]) assert.deepEqual(Object.entries(w.curves).map(([k, c]) => [k, c.inputs.length]), Object.entries(CURVES).map(([k, c]) => [k, c.inputs.length]));
  assert.ok(otherNames("op_curve:relu").all.includes("ReLU 神经元")); assert.ok(otherNames("op_curve:hill").all.includes("Hill activation"));
});

test("a keyword has a name and a word for each choice in every language, and one letter on the block when it is not as by default", () => {
  for (const [type, all] of Object.entries(KEYWORDS)) {
    const letters = Object.entries(all).flatMap(([name, k]) => {
      const word = wordFor(name, k);
      for (const w of [zh, en]) { assert.ok(w.keywords[word], `${type} ${name}`); for (const q of k.picks ?? []) assert.ok(w.habits[name][q], `${type} ${name} ${q}`); }
      return "picks" in k ? k.picks.slice(1).map((v) => KEYWORD_LETTERS[word]?.[v]) : [KEYWORD_LETTERS[word]?.set];
    });
    assert.ok(letters.every((q) => q && [...q].length === 1), `${type}: ${letters}`);
    assert.equal(new Set(letters).size, letters.length, `${type}: one could not tell them apart`);
  }
});
test("what is explained is a block that there is, in every language", () => {
  assert.deepEqual(Object.keys(EXPLAINS.en), Object.keys(EXPLAINS.zh));
  for (const text of Object.values(EXPLAINS.en)) assert.doesNotMatch(text, han);
  for (const key of Object.keys(EXPLAINS.zh)) { const [type, fn] = key.split(":"); assert.ok(fn ? type !== "op_timed" || fn in zh.timed : true, key); }
});
