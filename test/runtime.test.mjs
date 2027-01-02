// The clock and the keys of runtime.ts and game-host.ts, without a browser: fed the same frames and the same keys, a game goes the way it went when app.ts still did
// this itself (v0.2.105, kept here as it was), and the project on the page is as the game says it is. created 2026-12-30 by Claude Code
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { posix } from "node:path";
import { test } from "node:test";
import { createHost } from "../src/game-host.ts";
import { makeMask } from "../src/geometry.ts";
import { Vm } from "../src/vm.ts";
import { b, get, work, xOf } from "../experiments/actor-ref/work.mjs";
import { pictured } from "../src/table-picture.ts";
import { complex, isSame, nested } from "../src/tensor/index.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { textOf } from "../src/values.ts";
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
let onScreen = null, pads = [];
const page = new Target(), window = new Target();
Object.assign(globalThis, {
  window, document: page, Element, HTMLButtonElement, addEventListener() {}, ResizeObserver: class { observe() {} },
  AudioContext: class { state = "running"; }, requestAnimationFrame: (run) => { onScreen = run; },
});
Object.defineProperty(globalThis, "navigator", { value: { language: "zh", getGamepads: () => pads }, configurable: true });
const pen = new Proxy({}, { get: (_, name) => (name === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
// the thread is not started from its text here
registerHooks({
  resolve: (name, from, next) => (name.endsWith(".txt") ? { url: new URL(name, from.parentURL).href, shortCircuit: true } : next(name, from)),
  load: (url, how, next) => (url.endsWith(".txt") ? { format: "module", source: "export default ''", shortCircuit: true } : next(url, how)),
});
const { createRuntime, load } = await import("../src/runtime.ts");

// ---- the two sides, and what is on its way between them ----
/** `late`: nothing arrives by itself, but with deliver(). */
function line({ late = false } = {}) {
  const waiting = [], ends = [{ onmessage: null }, { onmessage: null }];
  const deliver = () => { for (const go of waiting.splice(0)) go(); };
  ends.forEach((end, i) => { end.said = []; end.postMessage = (m) => { end.said.push(...m); waiting.push(() => ends[1 - i].onmessage({ data: m })); if (!late) deliver(); }; });
  return { page: ends[0], game: ends[1], deliver };
}
const settle = () => new Promise((done) => { setImmediate(done); });
/** A page with a game, and the screen of both. */
function setUp(hooks = {}, how = {}) {
  for (const on of [window, page]) on.heard = {};
  const l = line(how), sheet = { getContext: () => pen, width: 480, height: 360 };
  let next = null;
  createHost(l.game, (run) => { next = run; });
  const runtime = createRuntime(Object.assign(new Element(), { transferControlToOffscreen: () => sheet, clientWidth: 480, getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 360 }) }), hooks, l.page);
  return {
    runtime, line: l,
    async start(p) { runtime.use(p); runtime.start(); await settle(); },
    /** The game has a frame, then the page. */
    async frame(t) { next(t); await settle(); onScreen(t); await settle(); },
  };
}

// ---- games that differ in nothing ----
const seeded = () => { let seed = 7; return () => (seed = (seed * 16807) % 2147483647) / 2147483647; };
function game(project) {
  const solid = (w, h, k) => makeMask(w, h, new Uint8Array(w * h).fill(1), k);
  const masks = new Map(project.costumes.map((c) => [c.id, c.name === "平台" ? solid(22, 7, 3) : c.name === "空" ? makeMask(1, 1, new Uint8Array(1), 1) : solid(16, 16, 3)]));
  return { project, masks, variables: new Map(project.variables.map((v) => [v.id, { ...v }])), images: new Map(), pictures: new Map(project.costumes.map((c) => [c.id, { width: 0, height: 0, close() {} }])), sounds: new Map() };
}
const POSE = (s) => [s.id, s.x, s.y, s.direction, s.size, s.visible, s.costumeId, s.onStage];
const inside = (vm) => JSON.stringify([vm.running, vm.sprites.filter((s) => s.clone).length, vm.sprites.filter((s) => !s.clone).map(POSE), [...vm.variables.values()].map((v) => vm.valueOf(v))]);
const onPage = (runtime, g) => JSON.stringify([runtime.now.running, runtime.now.clones, g.project.sprites.map(POSE), [...g.variables.values()].map((v) => v.value)]);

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

for (const fps of [30, 60]) test(`the same frames and keys: the same game after every frame, at ${fps}`, async () => {
  const p = Object.assign(sceneJump(), { framesPerSecond: fps }), mine = game(structuredClone(p)), vm = new Vm(structuredClone(p), mine.masks, seeded()), old = before(vm), left = new HTMLButtonElement(), rounds = [], random = Math.random;
  left.dataset.key = "left";
  const u = setUp({ buttons: [left], after: (r) => rounds.push(r) }), { runtime } = u;
  Math.random = seeded();
  try { await u.start(mine); } finally { Math.random = random; }
  const down = (more) => { old.down(window.fire("keydown", { code: "", ...more })); }, up = (more) => { old.up(window.fire("keyup", { code: "", ...more })); };
  let t = 1000;
  old.start(t); await u.frame(t); old.frame(t);
  vm.greenFlag(); runtime.order.greenFlag(null);
  const seen = new Set();
  for (let i = 1; i < 900; i++) {
    if (i % 250 === 20) { vm.greenFlag(ROUND(p)); runtime.order.greenFlag(ROUND(p)); }
    if (i === 60) down({ key: "ArrowRight" });
    if (i === 80) up({ key: "ArrowRight" });
    if (i === 100) down({ key: "Process", code: "KeyA" });
    if (i === 110) up({ key: "Process", code: "KeyA" });
    if (i === 120) down({ key: "a", ctrlKey: true });
    if (i === 130) down({ key: " ", target: new HTMLButtonElement() });
    if (i === 140) { down({ key: " " }); up({ key: " " }); }
    if (i === 150) { left.fire("pointerdown"); vm.keyDown("left"); }
    if (i === 185) { left.fire("pointerup"); vm.keyUp("left"); }
    if (i === 200) down({ key: "ArrowLeft" });
    if (i === 210) { window.fire("blur"); vm.releaseKeys(); }
    await settle();
    t += i === 300 ? 5000 : i % 7 ? 16.7 : 31; // the page was away for five seconds; and frames are not all as long as each other
    await u.frame(t); old.frame(t);
    assert.equal(onPage(runtime, mine), inside(vm), `frame ${i}`);
    seen.add(inside(vm));
  }
  assert.ok(seen.size > 100, "it was a game that moves");
  assert.equal(rounds.length, 900);
  assert.ok(rounds.some((r) => r.told && r.ran) && rounds.some((r) => !r.told));
});

test("keys are the game's only while nobody is at something else", async () => {
  let away = false;
  const u = setUp({ away: () => away });
  await u.start(game(sceneJump()));
  assert.ok(window.fire("keydown", { key: "ArrowDown", code: "" }).prevented, "the page does not scroll");
  window.fire("keydown", { key: "b", code: "KeyB", target: new TextBox() });
  away = true;
  window.fire("keydown", { key: "ArrowDown", code: "" });
  away = false;
  window.fire("keydown", { key: "Escape", code: "Escape" });
  await settle();
  assert.deepEqual(u.line.page.said.filter(([name]) => name === "keyDown"), [["keyDown", "down"]]);
});

test("a frame that takes too long: it is asked once, and time stands still until the answer", async () => {
  const asked = [], { now } = performance, { tick } = Vm.prototype, g = game(sceneJump()), u = setUp({ slow: (ms) => asked.push(ms) });
  await u.start(g);
  let clock = 0, ticks = 0;
  Vm.prototype.tick = function () { ticks++; clock += 1500; return tick.call(this); };
  performance.now = () => clock;
  try {
    u.runtime.order.greenFlag(ROUND(g.project)); await settle();
    await u.frame(0); await u.frame(100);
    assert.equal(ticks, 1); assert.deepEqual(asked, [1500]);
    await u.frame(200); await u.frame(300);
    assert.equal(ticks, 1);
    u.runtime.input.goOn(4500); await settle();
    await u.frame(400);
    assert.equal(ticks, 4); assert.equal(asked.length, 1, "it may take that long now");
  } finally { performance.now = now; Vm.prototype.tick = tick; }
});

test("what the game said before it heard of the last order is not taken over; then it says it anew", async () => {
  const g = game(sceneJump()), u = setUp({}, { late: true }), both = async () => { u.line.deliver(); await settle(); u.line.deliver(); await settle(); };
  await u.start(g); await both(); await u.frame(0); await both(); await u.frame(40); await both();
  const v = [...g.variables.values()].find((q) => q.spriteId === null), s = g.project.sprites[0], own = v.value;
  u.runtime.order.stopAll(); // a new picture is on its way
  await settle(); u.line.deliver(); await u.frame(80); // said, and not here yet
  v.value = 77; s.x = 33; // changed on the page
  u.runtime.order.setValue(v.id, 77, null); u.runtime.order.place(s.id, 33, 44);
  await both();
  assert.deepEqual([v.value, s.x], [77, 33], `not ${own} again`);
  await u.frame(120); await both();
  assert.deepEqual([v.value, s.x, s.y], [77, 33, 44]);
});

test("a sprite as a value: the page is told which one it is and gets nothing of it, and what the page has holds nothing", async () => {
  const p = work(), g = game(p), u = setUp(), [lilina, slime] = p.sprites, picked = g.variables.get("picked");
  let host, ended = 0; const { tick } = Vm.prototype; Vm.prototype.tick = function () { host = this; this.onEnd = () => { ended++; }; return tick.call(this); };
  let t = 0; const on = async (n = 3) => { for (let i = 0; i < n; i++) await u.frame(t += 40); }, press = async (k) => { window.fire("keydown", { key: k, code: "" }); window.fire("keyup", { key: k, code: "" }); await settle(); await on(); };
  try {
    await u.start(g); u.runtime.order.greenFlag(null); await settle(); await on();
    const one = host.sprites.find((s) => s.clone && s.x === 30);
    host.clickSprite(one); await on(); u.runtime.order.runLoose(lilina.id, b("control_wait", { SECS: 0 })); await settle(); await on();
    assert.deepEqual(picked.value, { actor: one.actor, of: slime.id }); assert.equal(Object.getPrototypeOf(picked.value), Object.prototype); assert.equal(textOf(picked.value), "史莱姆的克隆体");
    u.runtime.show({ may: {}, scene: null, shapes: null, readouts: { variables: true, messages: true }, open: lilina.id, born: null, reads: { list: 0, of: [], plots: [] } });
    slime.name = "软泥"; u.runtime.tellParts(); await settle(); assert.equal(textOf(picked.value), "软泥的克隆体");
    const seen = await Promise.all([u.runtime.report(get("picked")), u.runtime.report(xOf(get("picked")))]); assert.deepEqual(seen, [picked.value, 30]);
    await press("3"); await press("1"); assert.equal(host.sprite(lilina.id).bubble, "NaN"); assert.equal(ended, 1);
    const kept = picked.value; u.runtime.order.setValue("picked", 0, null); await settle(); assert.equal(ended, 1, "what the page still has does not count");
    u.runtime.order.setValue("picked", kept, null); await settle(); await on(); assert.equal(picked.value.lost, true, "given back too late: nobody is there");
  } finally { Vm.prototype.tick = tick; }
});

test("a picture goes to the page once: after that only which one it is, and the page has the same one", async () => {
  const p = work(), g = game(p), u = setUp(), picked = g.variables.get("picked"), dots = (r) => ({ width: 2, height: 1, data: Uint8ClampedArray.of(r, 0, 0, 255, 0, 0, 0, 255) });
  let t = 0; const on = async (n = 3) => { for (let i = 0; i < n; i++) await u.frame(t += 40); }, told = () => u.line.game.said.flat(9).filter((q) => q?.variables).map((q) => q.variables.find((v) => v.id === "picked").value).filter((v) => v?.picture);
  await u.start(g); await on(); const a = pictured(dots(9));
  u.runtime.order.setValue("picked", a, null); await settle(); await on(); u.runtime.order.runLoose(p.sprites[0].id, b("control_wait", { SECS: 0.2 })); await settle(); await on();
  const first = picked.value; assert.equal(first.picture, a.picture); assert.deepEqual([...first.dots.data], [...a.dots.data]);
  assert.ok(told().length > 2); assert.deepEqual(told().map((v) => !!v.dots), told().map((_, i) => i === 0));
  u.runtime.order.setValue("picked", pictured(dots(7)), null); await settle(); await on(); assert.equal(picked.value.dots.data[0], 7);
  u.runtime.order.setValue("picked", a, null); await settle(); await on(); assert.equal(picked.value.dots.data[0], 9, "it was gone in between, and is said whole again");
  // the same project once more: whoever has it now is told from the beginning
  const h = game(p); h.variables.get("picked").value = a; u.runtime.use(h); await settle(); await on(); assert.equal(h.variables.get("picked").value.dots.data[0], 9);
});

test("the frame and the editor see the same whole list after structured cloning, even when pixels are omitted", async () => {
  const p = work(), g = game(p), u = setUp(), picked = g.variables.get("picked");
  await u.start(g);
  // From here on the messages contain only data, like a real worker's structured clones.
  for (const end of [u.line.page, u.line.game]) {
    const send = end.postMessage;
    end.postMessage = (calls) => send(structuredClone(calls));
  }
  const picture = pictured({ width: 1, height: 1, data: Uint8ClampedArray.of(27, 0, 0, 255) });
  const matrix = nested([[complex(1, 2), complex(3, 4)]]), actor = { actor: p.sprites[0].id, of: p.sprites[0].id };
  const list = { items: [picture, matrix, actor, picture] };
  u.runtime.show({ may: {}, scene: null, shapes: null, readouts: { variables: true, messages: true }, open: actor.actor, born: null, reads: { list: 0, of: [], plots: [] } });
  u.runtime.order.setValue("picked", list, null);
  await settle(); await u.frame(0);
  const first = picked.value.items[0];
  u.runtime.order.stopAll();
  await settle(); await u.frame(40);
  const frames = u.line.game.said.filter(([name]) => name === "frame").map(([, to]) => to.variables.find((v) => v.id === "picked").value);
  assert.deepEqual(frames.map((v) => !!v.items[0].dots), [true, false]);
  const shown = u.runtime.now.variables.find((v) => v.id === "picked").value;
  for (const v of [picked.value, shown, await u.runtime.report(get("picked"))]) {
    assert.deepEqual(v.items[0], picture);
    assert.ok(isSame(v.items[1], matrix));
    assert.deepEqual(v.items[2], actor);
    assert.deepEqual(v.items[3], picture);
  }
  assert.equal(picked.value.items[0], first);
  assert.equal(shown, picked.value);
});

test("load decodes pictures alone and among other values, keeping file order and reporting a broken image", async (t) => {
  const p = newProject();
  const pic = (image) => ({ picture: image, pixelated: true, unitsPerPixel: 1, dots: null, image: "data:image/png;base64," + image });
  p.variables = [pic("AA=="), { items: [pic("AA=="), false, pic("AQ==")] }, { items: [] }].map((value, i) => ({ id: "v" + i, name: "v" + i, spriteId: null, shown: false, value }));
  const file = writeProject(p), read = parseProject(file, null);
  // Exercise the variable-image path only. The canvas returns the first byte as the red channel.
  read.costumes = []; read.sounds = [];
  const decoded = [];
  globalThis.Image = class {
    naturalWidth = 1; naturalHeight = 1;
    async decode() {
      this.red = Buffer.from(this.src.split(",")[1], "base64")[0];
      if (this.red === 2) throw new Error("broken image");
      if (this.red === 0) await settle();
      decoded.push(this.red);
    }
  };
  page.createElement = () => ({ getContext: () => ({
    drawImage(img) { this.img = img; },
    getImageData() { return { data: Uint8ClampedArray.of(this.img.red, 0, 0, 255) }; },
  }) });
  t.after(() => { delete globalThis.Image; delete page.createElement; });
  const { variables } = await load(read);
  assert.deepEqual(decoded, [1, 0, 0]);
  assert.equal(variables.get("v0").value.dots.data[0], 0);
  assert.deepEqual(variables.get("v1").value.items.map((x) => x && x.dots.data[0]), [0, false, 1]);
  assert.deepEqual(variables.get("v2").value, { items: [] });
  assert.equal(read.variables[1].value.items[0].dots, null);
  assert.deepEqual(JSON.parse(writeProject({ ...p, variables: [...variables.values()] })).variables, JSON.parse(file).variables);
  read.variables[1].value.items[2] = pic("Ag==");
  await assert.rejects(load(read), /broken image/);
});

test("another project: what the one before still had to say is not heard", async () => {
  const wrong = [], a = game(sceneJump()), b = game(sceneJump()), u = setUp({ wrong: (d) => wrong.push(d.text) }, { late: true });
  await u.start(a); u.line.deliver(); await settle();
  u.line.game.postMessage([["wrong", { text: "of a" }]]);
  u.runtime.use(b);
  for (let i = 0; i < 2; i++) { u.line.deliver(); await settle(); }
  u.line.game.postMessage([["wrong", { text: "of b" }]]);
  u.line.deliver();
  assert.deepEqual(wrong, ["of b"]);
});

/** Every file that is loaded with this one, and what is not in src/. */
function loadedWith(...todo) {
  const seen = new Set(), outside = new Set();
  for (let f; (f = todo.pop());) {
    if (seen.has(f)) continue;
    seen.add(f);
    for (const [, type, from] of readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").matchAll(/^(?:(?:import|export)\s+(type\s+)?[^;]*?\bfrom\s+|import\s+(?="))"([^"]+)"/gm)) {
      if (type) continue;
      const to = posix.normalize(posix.join(posix.dirname(f), from));
      if (from.startsWith(".") && !to.startsWith("..")) todo.push(to); else outside.add(from);
    }
  }
  return { seen, outside: [...outside] };
}
test("what is only for playing takes neither Blockly nor anything of the editor along, and nothing of the device's storage", () => {
  const { seen, outside } = loadedWith("player.ts");
  assert.deepEqual(outside.sort(), ["../build/game.txt", "../own-files.js"]);
  for (const f of ["app.ts", "editor.ts", "block-defs.ts", "ai-blocks.ts", "editor-state.ts", "export-window.ts", "pwa-shell.ts", "record.ts", "storage.ts"]) assert.ok(!seen.has(f), f);
  // the words are in it twice, for the page and for the thread: half of the whole. 40 kB more since a value can have axes (src/tensor), 15 since there are blocks for all of a table at once, 10 since a table can be a costume, 30 for eigenvalues and singular values with the words for in which order they come, 10 for sounds that loop, notes and beats, 5 for the loop that counts, 15 for what is asked of one matrix and what is said when it has no answer, a little for the sizes of pictures, 4 for those that are an SVG, and 5 for blocks with several outputs
  // 5 for the words of how far and which way, of polar and of one's length, with a ray as a value, 7 for the names of the animals (animals.ts), 8 for sprites as values (holders.ts) and what is said of them, 3 for scopes that are drawn on by a script, 4 for a camera that zooms and turns, 8 for pictures as values and what they are written as, 21 for big models: the network, the windows about it (dialogs.ts), what is said when one does not answer and how a picture is written for it, 7 for what the camera does to the whole picture (screen-effects.ts), 9 for custom blocks that are handed over, most of it what is said of them, 11 for lists and what is said of them, 23 for the powers and the functions of a matrix as a whole (tensor/matfun.ts) and those of complex numbers, 32 for the micro:bit, most of it the words, 7 for integrals, slopes and roots of complex ones and tables (calculus.ts) and least squares, 8 for what the player is asked and the field it is typed in (ask-box.ts)
  // 33 for equations, tables of a function, sequences, statistics, the spherical harmonics and words into lists, with their words.
  assert.ok(readFileSync(new URL("../dist/player.mjs", import.meta.url)).length < 820e3);
});
test("the thread of the game has no page: it takes nothing along that needs one", () => {
  const { seen, outside } = loadedWith("game-thread.ts");
  assert.deepEqual(outside, []);
  assert.ok(seen.has("vm.ts") && seen.has("stage.ts"));
  for (const f of ["runtime.ts", "own-files.ts", "storage.ts", "audio.ts", "pad.ts", "pictures.ts", "crisp-page.ts", "dialogs.ts"]) assert.ok(!seen.has(f), f);
  for (const f of seen) if (f !== "strings.ts" && f !== "canvas.ts" && f !== "view.ts") assert.doesNotMatch(readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ""), /\b(?:document|window|localStorage)\./, f);
});

// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
function onStage(u, scene, open) {
  const { runtime: { input, order } } = u;
  let ms = 0;
  const frame = async () => { await settle(); await u.frame(ms += 40); };
  function show(place, box = scene) {
    u.runtime.show({ scene: place ? box : null, box, may: { dragSprite: place, moveEye: place, playPointer: !place },
      shapes: null, readouts: { variables: false, messages: false }, open, born: null, reads: { list: 0, of: [], plots: [] } });
  }
  const touch = (what, x, y, id = 1) => input.touch({ what, type: "touch", id, button: 0, at: { on: { x, y }, page: { x, y } } });
  return { frame, show, touch, order };
}

test("find and centre use the picked clone, even with a boxed original and a namesake in another scene", async () => {
  const p = work(), [maker, slime, s] = p.sprites;
  const other = { ...structuredClone(s), id: "other", name: "B", onStage: false };
  const twin = { ...structuredClone(slime), id: "twin", parentId: "other", scripts: { blocks: [] } };
  p.sprites.push(twin, other); slime.onStage = false;
  let target, centred = 0;
  const g = game(p), u = setUp({ picked: (who) => { target = who; }, centred: () => { centred++; } });
  const { show, touch, frame, order } = onStage(u, s.id, maker.id);
  await u.start(g); show(true); order.greenFlag(null); await frame(); await frame(); await frame();
  assert.equal(u.runtime.now.clones, 2);
  assert.deepEqual([...u.runtime.now.cloneCounts], [[slime.id, 2]]);
  assert.equal("cloneCounts" in slime, false);
  const pick = async (x, y) => { touch("down", x, y); touch("up", x, y); await frame(); return target; };
  const a = await pick(30, 60), b2 = await pick(80, -20);
  assert.equal(a.id, slime.id); assert.notEqual(a.actor, b2.actor);
  order.find(a); await frame();
  assert.deepEqual([s.camera.x, s.camera.y, other.camera.x], [30, 60, 0]);
  order.centre(b2); await frame(); assert.equal(centred, 1);
  order.putBack(b2, { x: 110, y: 40 }); await frame();
  assert.deepEqual(await pick(80, -20), b2);
  assert.deepEqual(await pick(0, 0), a);
  assert.deepEqual([slime.x, slime.y, twin.x, twin.y, g.variables.get("picked").value], [0, -110, 0, -110, 0]);
  order.centre({ ...a, actor: slime.id }); order.centre({ ...a, scene: other.id });
  order.stopAll(); order.greenFlag(null); await frame(); await frame();
  order.centre(a); order.find(b2); await frame();
  assert.equal(u.runtime.now.clones, 2); assert.equal(centred, 1);
  order.stopAll(); await frame();
  assert.equal(u.runtime.now.cloneCounts.size, 1);
  assert.deepEqual([s.camera.x, s.camera.y], [30, 60], "a new clone with the same number is a different target");
});

test("a gesture cannot cross intents or scenes, or leave a held button or a half-finished placement", async () => {
  const p = newProject(), [girl, , s] = p.sprites;
  const other = { ...structuredClone(s), id: "other", name: "B", onStage: false };
  p.sprites.push(other);
  let framed = 0;
  const u = setUp({ framed: () => { framed++; } });
  const { show, touch, frame, order } = onStage(u, s.id, girl.id);
  await u.start(game(p)); show(true); await frame();
  const down = () => u.runtime.report(b("sensing_mousedown"));
  touch("down", -80, 0); touch("move", -100, 40); await frame();
  assert.equal(girl.x, -100); assert.equal(await down(), false);
  show(false); touch("up", -120, 45); await frame();
  assert.deepEqual([girl.x, girl.y], [-80, 0]);
  touch("down", 50, 120); assert.equal(await down(), true);
  show(true); assert.equal(await down(), false);
  touch("down", 50, 120); touch("move", -50, 120); await frame(); assert.equal(s.camera.x, 100);
  show(true, other.id); touch("up", -50, 120); await frame();
  assert.deepEqual([s.camera.x, other.camera.x, framed], [0, 0, 0]);
  show(true); touch("down", -80, 0); touch("move", -120, 15);
  touch("down", 20, 55, 2); touch("move", 70, 55, 2); touch("cancel", -120, 15); touch("up", 70, 55, 2); await frame();
  assert.deepEqual([girl.x, girl.y, s.camera.x, framed], [-80, 0, 0, 0]);
  touch("down", -80, 0); touch("move", -370, 40); touch("up", -370, 40); await frame();
  assert.deepEqual([girl.x, girl.y], [-240, 40]);
  show(false); touch("down", 40, 60); touch("cancel", 40, 60); assert.equal(await down(), false);
  touch("down", 40, 60); order.runLoose(girl.id, b("scene_switch", {}, { TARGET: other.id })); await frame();
  assert.equal(other.onStage, true); assert.equal(await down(), false);
});

test("following remains live and can take the shared camera back on the next tick", async () => {
  const p = newProject(), [girl, hammer, s] = p.sprites;
  const u = setUp(), { show, touch, frame, order } = onStage(u, s.id, girl.id);
  await u.start(game(p)); show(true); await frame();
  order.runLoose(girl.id, b("camera_follow", {}, { TARGET: girl.id })); await frame();
  assert.equal(s.camera.x, girl.x);
  touch("down", 0, 140); touch("move", -40, 140); touch("up", -40, 140);
  assert.equal(await u.runtime.report(b("camera_x")), girl.x + 40);
  await frame(); assert.equal(s.camera.x, girl.x);
  order.find({ id: hammer.id, actor: hammer.id, scene: s.id });
  assert.equal(await u.runtime.report(b("camera_x")), hammer.x);
  await frame(); assert.equal(s.camera.x, girl.x);
});
