// The state of the editor: the one table, and that nobody else looks at the class it makes.
// created 2026-12-27 by Claude Fable 5.2 · Claude Code
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { can, editorState, setPage, setScene, setScriptsSize, setStageSize, setStageView } from "../src/editor-state.ts";

const classes = new Set();
globalThis.document = { body: { classList: { toggle: (name, on) => void (on ? classes.add(name) : classes.delete(name)) } } };
const ACTIONS = ["playPointer", "dragSprite", "pickSprite", "moveEye", "findBlocks", "blockKeys", "leaveLargeStage"];
const may = () => ACTIONS.filter((a) => can(a));
const is = (stageView, stageSize, ...on) => { assert.deepEqual(editorState(), { stageView, stageSize, scriptsSize: "small", page: "scripts", scene: "" }); assert.deepEqual([...classes], on, "the classes for styles.css come from the state"); };

test("what may be done in the editor, in the game, and in the enlarged game", () => {
  assert.deepEqual(editorState(), { stageView: "editor", stageSize: "small", scriptsSize: "small", page: "scripts", scene: "" });
  setStageView("editor"); is("editor", "small", "editing");
  assert.deepEqual(may(), ["dragSprite", "pickSprite", "moveEye", "findBlocks", "blockKeys"]);
  setStageView("game"); is("game", "small");
  assert.deepEqual(may(), ["playPointer", "findBlocks", "blockKeys"]);
  setStageSize("large"); is("game", "large", "play");
  assert.deepEqual(may(), ["playPointer", "leaveLargeStage"]);
});

test("flag and stop explicitly choose the next intent even when enlarged", () => {
  setStageView("editor"); setStageSize("small"); is("editor", "small", "editing");
  setStageSize("large"); is("game", "large", "play");
  setStageView("game"); is("game", "large", "play"); // the green flag
  setStageSize("small"); is("game", "small");
  setStageSize("large"); setStageView("editor"); is("editor", "small", "editing");
});

test("the scene whose box is open is one more thing, and changes nothing of the others", () => {
  const { stageView, stageSize, scriptsSize, page } = editorState(), before = may();
  setScene("a scene"); assert.deepEqual(editorState(), { stageView, stageSize, scriptsSize, page, scene: "a scene" }); assert.deepEqual(may(), before);
});

test("the scripts over the whole page: one more class, and the same may be done", () => {
  const before = may(), on = [...classes];
  setScriptsSize("large"); assert.equal(editorState().scriptsSize, "large"); assert.deepEqual([...classes], [...on, "scripts"]); assert.deepEqual(may(), before);
  setScriptsSize("small"); assert.deepEqual([...classes], on);
});

test("enlarging borrows the pointer and leaves the original intent intact", () => {
  setScene(""); setStageView("editor"); setStageSize("large"); is("game", "large", "play");
  setStageSize("small"); is("editor", "small", "editing");
  setStageView("game"); setStageSize("large"); setStageSize("small"); is("game", "small");
  setStageView("editor");
});

test("another page over the scripts: their keys are off, and the stage is as it was", () => {
  const before = may(); setPage("looks"); assert.deepEqual(may(), before.filter((a) => !["findBlocks", "blockKeys"].includes(a))); setPage("scripts"); assert.deepEqual(may(), before);
});

test("only editor-state.ts reads or writes the classes of the body that it makes", () => {
  const src = new URL("../src/", import.meta.url);
  const theClass = /classList\.\w+\(\s*["'`](?:play|editing|scripts)["'`]|body\.(?:play|editing|scripts)\b/;
  const others = readdirSync(src, { recursive: true }).filter((f) => f.endsWith(".ts") && f !== "editor-state.ts");
  assert.ok(others.length > 30, "looked at the sources");
  assert.ok(theClass.test('document.body.classList.contains("play")') && theClass.test(readFileSync(new URL("editor-state.ts", src), "utf8")), "the pattern finds it where it is");
  for (const f of others) assert.doesNotMatch(readFileSync(new URL(f, src), "utf8"), theClass, `${f} asks can() of editor-state.ts instead`);
});
