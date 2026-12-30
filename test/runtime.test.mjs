// The clock and the keys of runtime.ts, without a browser: fed the same frames and the same keys, a game goes the way it went when app.ts still did
// this itself (v0.2.105, kept here as it was). created 2026-12-30 by Claude Code
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { Vm } from "../src/vm.ts";
import { sceneJump } from "./scene-jump.mjs";

// ---- as much of a page as that needs ----
class Target {
  heard = {};
  addEventListener(type, run) { (this.heard[type] ??= []).push(run); }
  fire(type, more = {}) { const e = { target: this, preventDefault() { e.prevented = true; }, ...more }; for (const run of this.heard[type] ?? []) run(e); return e; }
}
class Element extends Target {
  classList = { add() {}, remove() {} };
  dataset = {};
  setPointerCapture() {}
  closest() { return null; }
}
class HTMLButtonElement extends Element {}
class TextBox extends Element { closest() { return this; } }
let next = null, pads = [];
const page = new Target(), window = new Target();
Object.assign(globalThis, {
  window, document: page, Element, HTMLButtonElement, addEventListener() {}, ResizeObserver: class { observe() {} },
  AudioContext: class { state = "running"; }, requestAnimationFrame: (run) => { next = run; },
});
Object.defineProperty(globalThis, "navigator", { value: { language: "zh", getGamepads: () => pads }, configurable: true });
const pen = new Proxy({}, { get: (_, name) => (name === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
const canvas = () => Object.assign(new Element(), { getContext: () => pen, width: 480, height: 360, clientWidth: 480 });
const { createRuntime } = await import("../src/runtime.ts");

// ---- games that differ in nothing ----
function game(project) {
  let seed = 7;
  const solid = (w, h, k) => makeMask(w, h, new Uint8Array(w * h).fill(1), k);
  const masks = new Map(project.costumes.map((c) => [c.id, c.name === "平台" ? solid(22, 7, 3) : c.name === "空" ? makeMask(1, 1, new Uint8Array(1), 1) : solid(16, 16, 3)]));
  return { project, masks, vm: new Vm(project, masks, () => (seed = (seed * 16807) % 2147483647) / 2147483647), images: new Map(project.costumes.map((c) => [c.id, { naturalWidth: 0, naturalHeight: 0 }])), sounds: new Map() };
}
const state = ({ vm }) => JSON.stringify([vm.running, vm.sprites.map((s) => [s.id, s.x, s.y, s.direction, s.size, s.visible, s.costumeId, s.onStage, s.bubble]), [...vm.variables.values()].map((v) => v.value), vm.sentMessages()]);

const ROUND = (p) => p.sprites.find((s) => s.name === "一局").id;

// ---- as it was in app.ts ----
const ARROWS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", " ": "space" };
function keyName(e) {
  const named = ARROWS[e.key] ?? (e.code === "Space" ? "space" : undefined);
  if (named) return named;
  const k = e.key.toLowerCase();
  if (/^[a-z0-9]$/.test(k)) return k;
  return /^(?:Key([A-Z])|Digit(\d))$/.exec(e.code)?.slice(1).find(Boolean)?.toLowerCase() ?? null;
}
function before(vm) {
  let last = 0, owed = 0;
  return {
    start(t) { last = t; },
    frame(now) { const step = 1000 / vm.framesPerSecond; owed += Math.min(100, now - last); last = now; while (owed >= step - 2) { vm.tick(); owed -= step; } },
    down(e) { if (e.ctrlKey || e.metaKey || e.altKey) return; const key = keyName(e); if (!key || (key === "space" && e.target instanceof HTMLButtonElement)) return; vm.keyDown(key); },
    up(e) { const key = keyName(e); if (key) vm.keyUp(key); },
  };
}

for (const fps of [30, 60]) test(`the same frames and keys: the same game after every frame, at ${fps}`, () => {
  const p = Object.assign(sceneJump(), { framesPerSecond: fps }), a = game(structuredClone(p)), b = game(structuredClone(p)), old = before(a.vm), left = new HTMLButtonElement(), frames = [];
  left.dataset.key = "left";
  const runtime = createRuntime(canvas(), { buttons: [left], after: (f) => frames.push(f) });
  runtime.use(b);
  runtime.start();
  const down = (more) => { old.down(window.fire("keydown", { code: "", ...more })); }, up = (more) => { old.up(window.fire("keyup", { code: "", ...more })); };
  let t = 1000;
  const go = next; old.start(t); go(t); old.frame(t);
  for (const g of [a, b]) g.vm.greenFlag();
  const seen = new Set();
  for (let i = 1; i < 900; i++) {
    if (i % 250 === 20) for (const g of [a, b]) g.vm.greenFlag(ROUND(p));
    if (i === 60) down({ key: "ArrowRight" });
    if (i === 80) up({ key: "ArrowRight" });
    if (i === 100) down({ key: "Process", code: "KeyA" });
    if (i === 110) up({ key: "Process", code: "KeyA" });
    if (i === 120) down({ key: "a", ctrlKey: true });
    if (i === 130) down({ key: " ", target: new HTMLButtonElement() });
    if (i === 140) { down({ key: " " }); up({ key: " " }); }
    if (i === 150) { left.fire("pointerdown"); a.vm.keyDown("left"); }
    if (i === 185) { left.fire("pointerup"); a.vm.keyUp("left"); }
    if (i === 200) down({ key: "ArrowLeft" });
    if (i === 210) { window.fire("blur"); a.vm.releaseKeys(); }
    t += i === 300 ? 5000 : i % 7 ? 16.7 : 31; // the page was away for five seconds; and frames are not all as long as each other
    next(t); old.frame(t);
    assert.equal(state(b), state(a), `frame ${i}`);
    seen.add(state(b));
  }
  assert.ok(seen.size > 100, "it was a game that moves");
  assert.equal(frames.length, 900);
  assert.ok(frames.some((f) => f.drawn && f.ran) && (fps === 60 || frames.some((f) => !f.stepped)));
  runtime.stage.draw();
});

test("keys are the game's only while nobody is at something else", () => {
  let away = false;
  const g = game(sceneJump()), got = [], keyDown = g.vm.keyDown.bind(g.vm);
  g.vm.keyDown = (key) => { got.push(key); keyDown(key); };
  for (const type of Object.keys(window.heard)) delete window.heard[type];
  const runtime = createRuntime(canvas(), { away: () => away });
  runtime.use(g); runtime.start();
  assert.ok(window.fire("keydown", { key: "ArrowDown", code: "" }).prevented, "the page does not scroll");
  window.fire("keydown", { key: "b", code: "KeyB", target: new TextBox() });
  away = true;
  window.fire("keydown", { key: "ArrowDown", code: "" });
  away = false;
  window.fire("keydown", { key: "Escape", code: "Escape" });
  assert.deepEqual(got, ["down"]);
});

test("a frame that takes too long: it is asked once, and time stands still until the answer", () => {
  const g = game(sceneJump()), asked = [], now = performance.now;
  const runtime = createRuntime(canvas(), { slow: (ms) => asked.push(ms) });
  runtime.use(g); runtime.start();
  g.vm.greenFlag(ROUND(g.project));
  let clock = 0, ticks = 0;
  const tick = g.vm.tick.bind(g.vm);
  g.vm.tick = () => { ticks++; clock += 1500; return tick(); };
  performance.now = () => clock;
  try {
    next(0); next(100);
    assert.equal(ticks, 1); assert.deepEqual(asked, [1500]);
    next(200); next(300);
    assert.equal(ticks, 1);
    runtime.goOn(4500);
    next(400);
    assert.equal(ticks, 4); assert.equal(asked.length, 1, "it may take that long now");
  } finally { performance.now = now; }
});

test("what is only for playing takes neither Blockly nor anything of the editor along, and nothing of the device's storage", () => {
  const seen = new Set(), outside = new Set(), todo = ["player.ts"];
  for (let f; (f = todo.pop());) {
    if (seen.has(f)) continue;
    seen.add(f);
    for (const [, type, from] of readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").matchAll(/^(?:(?:import|export)\s+(type\s+)?[^;]*?\bfrom\s+|import\s+(?="))"([^"]+)"/gm)) {
      if (type) continue;
      const to = posix.normalize(posix.join(posix.dirname(f), from));
      if (from.startsWith(".") && !to.startsWith("..")) todo.push(to); else outside.add(from);
    }
  }
  assert.deepEqual([...outside], ["../own-files.js"]);
  for (const f of ["app.ts", "editor.ts", "block-defs.ts", "dialogs.ts", "editor-state.ts", "export-window.ts", "pwa-shell.ts", "record.ts"]) assert.ok(!seen.has(f), f);
  assert.ok(seen.has("vm.ts"));
  assert.ok(readFileSync(new URL("../dist/player.mjs", import.meta.url)).length < 300e3);
});
