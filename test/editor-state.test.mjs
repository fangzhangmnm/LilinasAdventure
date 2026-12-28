// The state of the editor: the one table, and that nobody else looks at the class it makes.
// created 2026-12-27 by Claude Fable 5.2 · Claude Code
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { can, editorState, setStageSize, setStageView, setTab } from "../src/editor-state.ts";

const classes = new Set();
globalThis.document = { body: { classList: { toggle: (name, on) => void (on ? classes.add(name) : classes.delete(name)) } } };
const ACTIONS = ["playPointer", "dragSprite", "pickSprite", "moveEye", "findBlocks", "blockKeys", "leaveLargeStage"];
const may = () => ACTIONS.filter((a) => can(a));
const is = (stageView, stageSize, ...on) => { assert.deepEqual(editorState(), { stageView, stageSize, tab: null, scene: "" }); assert.deepEqual([...classes], on, "the classes for styles.css come from the state"); };

test("what may be done in the editor, in the game, and in the enlarged game", () => {
  assert.deepEqual(editorState(), { stageView: "editor", stageSize: "small", tab: null, scene: "" });
  setStageView("editor"); is("editor", "small", "editing");
  assert.deepEqual(may(), ["dragSprite", "pickSprite", "moveEye", "findBlocks", "blockKeys"]);
  setStageView("game"); is("game", "small");
  assert.deepEqual(may(), ["playPointer", "findBlocks", "blockKeys"]);
  setStageSize("large"); is("game", "large", "play");
  assert.deepEqual(may(), ["playPointer", "leaveLargeStage"]);
});

test("only the game is enlarged, and it stays the game when it is small again", () => {
  setStageView("editor"); setStageSize("small"); is("editor", "small", "editing");
  setStageSize("large"); is("game", "large", "play");
  setStageView("game"); is("game", "large", "play"); // the green flag
  setStageSize("small"); is("game", "small");
  setStageSize("large"); setStageView("editor"); is("editor", "small", "editing");
});

test("the scene in front is one more thing, and changes nothing of the others; the stage keeps it while the director is in front", () => {
  const { stageView, stageSize } = editorState(), before = may();
  setTab("a scene"); assert.deepEqual(editorState(), { stageView, stageSize, tab: "a scene", scene: "a scene" }); assert.deepEqual(may(), before);
  setTab(null); assert.deepEqual(editorState(), { stageView, stageSize, tab: null, scene: "a scene" });
});

test("only editor-state.ts reads or writes the classes of the body that it makes", () => {
  const src = new URL("../src/", import.meta.url);
  const theClass = /classList\.\w+\(\s*["'`](?:play|editing)["'`]|body\.(?:play|editing)\b/;
  const others = readdirSync(src, { recursive: true }).filter((f) => f.endsWith(".ts") && f !== "editor-state.ts");
  assert.ok(others.length > 30, "looked at the sources");
  assert.ok(theClass.test('document.body.classList.contains("play")') && theClass.test(readFileSync(new URL("editor-state.ts", src), "utf8")), "the pattern finds it where it is");
  for (const f of others) assert.doesNotMatch(readFileSync(new URL(f, src), "utf8"), theClass, `${f} asks can() of editor-state.ts instead`);
});
