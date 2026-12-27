// The state of the editor: the one table, and that nobody else looks at the class it makes.
// created 2026-12-27 by Claude Fable 5.2 · Claude Code
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { can, editorState, setStageSize } from "../src/editor-state.ts";

const classes = new Set();
globalThis.document = { body: { classList: { toggle: (name, on) => void (on ? classes.add(name) : classes.delete(name)) } } };
const ACTIONS = ["dragSprite", "pickSprite", "findBlocks", "blockKeys", "leaveLargeStage"];
const may = () => Object.fromEntries(ACTIONS.map((a) => [a, can(a)]));

test("what may be done while the stage is small, and while it is enlarged", () => {
  assert.equal(editorState().stageSize, "small");
  assert.deepEqual(may(), { dragSprite: true, pickSprite: true, findBlocks: true, blockKeys: true, leaveLargeStage: false });
  setStageSize("large");
  assert.equal(editorState().stageSize, "large");
  assert.deepEqual([...classes], ["play"], "the class for styles.css comes from the state");
  assert.deepEqual(may(), { dragSprite: false, pickSprite: false, findBlocks: false, blockKeys: false, leaveLargeStage: true });
  setStageSize("small");
  assert.deepEqual([...classes], []);
  assert.equal(can("dragSprite"), true);
});

test("only editor-state.ts reads or writes the play class of the body", () => {
  const src = new URL("../src/", import.meta.url);
  const theClass = /classList\.\w+\(\s*["'`]play["'`]|body\.play\b/;
  const others = readdirSync(src, { recursive: true }).filter((f) => f.endsWith(".ts") && f !== "editor-state.ts");
  assert.ok(others.length > 30, "looked at the sources");
  assert.ok(theClass.test('document.body.classList.contains("play")') && theClass.test(readFileSync(new URL("editor-state.ts", src), "utf8")), "the pattern finds it where it is");
  for (const f of others) assert.doesNotMatch(readFileSync(new URL(f, src), "utf8"), theClass, `${f} asks can() of editor-state.ts instead`);
});
