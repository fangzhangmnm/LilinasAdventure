// Scenes: who takes part, coming on stage and going off, and changing from one scene to another. created 2026-12-27 by Claude Code
import { withBorn } from "./born.mjs";
import { paced } from "./paced.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { FORMAT, FORMAT_VERSION, parseProject, reorder, writeProject } from "../src/project.ts";
import { nextColour, SCENE_COLOURS } from "../src/scene-colours.ts";
import { newProject } from "../src/starter.ts";
import { Vm } from "../src/vm.ts";
import { sceneJump } from "./scene-jump.mjs";
import { listen } from "./told.mjs";

let made = 0;
const block = (type, inputs = {}, fields = {}) => paced({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const flag = (...bs) => stack(block("event_onstage"), ...bs), received = (...bs) => stack(block("event_received", {}, { MESSAGE: "m1" }), ...bs);
const key = (...bs) => stack(block("event_key", {}, { KEY: "a" }), ...bs), click = (...bs) => stack(block("event_click"), ...bs), born = (...bs) => stack(block("born"), ...bs);
const dx = (DX) => block("motion_changex", { DX }), dy = (DY) => block("motion_changey", { DY }), wait = (SECS) => block("control_wait", { SECS });
const forever = (...bs) => block("control_forever", { DO: stack(...bs) }), clone = (TARGET) => block("control_clone", {}, { TARGET });
const enter = (TARGET) => block("scene_enter", {}, { TARGET }), leave = (TARGET) => block("scene_leave", {}, { TARGET }), change = (TARGET) => block("scene_switch", {}, { TARGET });
const send = () => block("event_broadcast", { MESSAGE: block("la_message", {}, { MESSAGE: "m1" }) });
const never = () => block("control_waituntil", { COND: block("op_not", { A: block("op_equals", { A: 1, B: 1 }) }) });
const play = () => block("sound_play", { SOUND: block("la_sound", {}, { SOUND: "s1" }) });

const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
/** Where it does not matter which scene it is: "O". make() adds that one when someone is in it. */
const sprite = (id, blocks = [], more = {}) => ({ id, name: id, kind: "sprite", parentId: "O", onStage: true, costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks }, ...more });
const scene = (id, blocks = [], more = {}) => sprite(id, blocks, { kind: "scene", parentId: null, visible: false, camera: { x: 0, y: 0, zoom: 100, angle: 0 }, ...more });
const app = (blocks = []) => sprite("Q", blocks, { kind: "app", parentId: null, visible: false });
const inside = (parentId, id, blocks, more = {}) => sprite(id, blocks, { parentId, ...more });
const off = { onStage: false };
/** The game begins with the first scene; one that is named comes to the front. */
function make(cast, variables = [], first = null) {
  const sprites = cast.some((s) => s.parentId === "O") ? [...cast, scene("O")] : [...cast].sort((a, b) => (b.id === first) - (a.id === first));
  const voices = [];
  const speaker = { play: () => { const v = { done: false, set() {}, stop() { v.done = true; } }; voices.push(v); return v; } };
  const vm = new Vm(withBorn({ sprites, variables, messages: [{ id: "m1", name: "开始" }], messagesShown: true, sounds: [{ id: "s1", name: "啵", data: "" }], framesPerSecond: 30, beatsPerMinute: 120 }), new Map([["c1", mask]]), () => 0.5, speaker);
  vm.voices = voices; vm.told = []; listen(vm, vm.told);
  return vm;
}
const run = (vm, ticks = 1) => { for (let i = 0; i < ticks; i++) vm.tick(); };
const at = (vm, id) => [vm.sprite(id).x, vm.sprite(id).y];
const on = (vm) => vm.sprites.filter((s) => !s.clone && s.onStage && s.id !== "O").map((s) => s.id).sort().join("");

test("off stage: the flag, messages, keys and clicks do not reach it, it is not seen or touched, and what it had stays", () => {
  const own = { id: "v", name: "v", value: 7, shown: false, spriteId: "A" };
  const all = () => [flag(dx(1)), received(dx(10)), key(dx(100)), click(dx(1000))];
  const vm = make([sprite("A", all(), { ...off, x: 5 }), sprite("B", [flag(send())])], [own]);
  vm.greenFlag(); vm.keyDown("a"); vm.keyUp("a"); vm.clickSprite(vm.sprite("A")); run(vm, 30);
  assert.deepEqual(at(vm, "A"), [5, 0]); assert.equal(vm.valueOf(vm.variables.get("v")), 7); assert.equal(on(vm), "B");
  assert.equal(vm.spriteAt(5, 0).id, "B"); vm.sprite("B").visible = false; assert.equal(vm.spriteAt(5, 0), null); vm.sprite("B").visible = true;
  assert.equal(vm.spriteAt(5, 0, () => true).id, "B");
  const touch = (TARGET) => block("sensing_touching", {}, { TARGET });
  assert.equal(vm.report("B", touch("A")), false); assert.equal(vm.report("A", touch("B")), false); assert.equal(vm.report("A", touch("_mouse_")), false);
  vm.comeOn("A"); assert.equal(vm.report("B", touch("A")), true); run(vm); assert.deepEqual(at(vm, "A"), [6, 0], "it came on: what is under its flag runs, nothing else");
});

test("going off ends what is running, by hand or by a block; hidden is something else", () => {
  let vm = make([sprite("A", [flag(forever(dx(1)))])]);
  vm.greenFlag(); run(vm, 3); vm.goOff("A"); assert.equal(vm.running, false); run(vm, 3); assert.deepEqual(at(vm, "A"), [3, 0]);
  vm.greenFlag(); run(vm, 3); assert.deepEqual(at(vm, "A"), [3, 0], "it stays off until someone calls it"); assert.equal(on(vm), "");
  vm = make([sprite("A", [flag(dx(1), leave("_self_"), dx(100)), flag(forever(dy(1)))]), sprite("B", [flag(wait(0.1), enter("A"))])]);
  vm.greenFlag(); run(vm, 2); assert.equal(at(vm, "A")[0], 1); assert.equal(on(vm), "B"); run(vm, 4); assert.equal(at(vm, "A")[0], 2, "came on, and went off again"); assert.equal(vm.running, false);
  vm = make([sprite("A", [flag(block("looks_hide")), received(dx(1))]), sprite("B", [flag(wait(0.1), send())])]);
  vm.greenFlag(); run(vm, 6); assert.deepEqual([at(vm, "A"), vm.sprite("A").visible], [[1, 0], false], "hidden it goes on");
});

test("one that is there already begins again when it is called on", () => {
  const vm = make([sprite("A", [flag(forever(dx(1))), received(forever(dy(1)))])]);
  vm.greenFlag(); run(vm, 2); vm.comeOn("A"); assert.equal(vm.threads.length, 1); run(vm, 2); assert.deepEqual(at(vm, "A"), [4, 0]);
  const mad = make([sprite("A", [flag(dx(1), enter("_self_"))])]); mad.greenFlag(); run(mad, 5); assert.deepEqual(at(mad, "A"), [5, 0], "once a frame, however often it asks");
});

test("a scene goes off: everything in it ends, waiting or not, clones and sounds too; the rest stays as it was", () => {
  const vm = make([
    inside("S", "A", [flag(dx(3), block("looks_say", { TEXT: 1 }), play(), never(), dx(100)), flag(clone("_self_"), clone("P"))]),
    inside("S", "P", [flag(dx(9)), born(dy(5), forever(dx(1)))], off),
    inside("S", "D", [flag(wait(0.1), leave("_self_"))]),
    scene("S", [flag(forever(dx(1)))]),
    scene("T"), inside("T", "X", [flag(play(), forever(dx(1)), dx(1)), flag(clone("_self_"))]),
  ]);
  vm.greenFlag(); vm.comeOn("T"); run(vm, 5);
  assert.equal(vm.sprites.filter((s) => s.clone).length, 3); assert.equal(on(vm), "ASTX");
  vm.goOff("S");
  assert.deepEqual([vm.sprites.filter((s) => s.clone).map((s) => s.id), vm.sprite("A").bubble, vm.voices.map((v) => v.done)], [["X"], null, [true, false]]);
  run(vm, 5); assert.deepEqual([at(vm, "A"), at(vm, "P"), at(vm, "X")[0], at(vm, "S")], [[3, 0], [0, 0], 10, [5, 0]]);
  assert.deepEqual(["A", "P", "D"].map((id) => vm.sprite(id).onStage), [true, false, false]);
  vm.comeOn("S"); run(vm, 5);
  assert.equal(at(vm, "A")[0], 6, "begun again"); assert.equal(at(vm, "P")[0], 0, "still off"); assert.equal(vm.sprite("D").onStage, false); assert.equal(vm.sprites.filter((s) => s.clone && s.parent?.id === "S").length, 2);
});

test("in a scene that is off nothing is heard; what is on in it begins when the scene does, the scene first", () => {
  const n = { id: "v", name: "v", value: 0, shown: false, spriteId: null };
  const get = () => block("data_get", {}, { VAR: { id: "v" } }), set = (VALUE) => block("data_setcell", { CELL: block("data_get", {}, { VAR: { id: "v" } }), VALUE });
  const vm = make([scene("S", [flag(set(4))], off), inside("S", "A", [flag(block("motion_sety", { Y: get() })), received(dx(1))]), scene("T"), inside("T", "B", [flag(send())])], [n], "T");
  vm.greenFlag(); run(vm, 3); assert.deepEqual(at(vm, "A"), [0, 0]); assert.equal(vm.inPlay(vm.sprite("A")), false);
  vm.goOff("A"); vm.comeOn("A"); run(vm); assert.deepEqual([at(vm, "A"), vm.sprite("A").onStage], [[0, 0], true], "called on in a scene that is off: it is ready, and does not begin");
  vm.comeOn("S"); run(vm); assert.deepEqual(at(vm, "A"), [0, 4]);
});

test("an original that is off can be cloned: messages reach the clones and not it; a clone belongs where the one that made it is", () => {
  const vm = make([sprite("P", [born(dy(1)), received(dx(1)), flag(dx(50))], off), inside("S", "A", [flag(clone("P"), wait(0.1), send())]), scene("S")]);
  vm.greenFlag(); run(vm, 6);
  const c = vm.sprites.find((s) => s.clone); assert.deepEqual([c.x, c.y, c.onStage, c.parent.id], [1, 1, true, "S"]); assert.deepEqual(at(vm, "P"), [0, 0]);
  vm.goOff("S"); assert.equal(vm.sprites.some((s) => s.clone), false);
  const no = make([scene("S", [flag(clone("_self_"))])]); no.greenFlag(); run(no); assert.equal(no.sprites.length, 1); assert.equal(no.told.length, 1);
});

test("a clone is born where the one that makes it is, that far from it, or at the coordinates; the rest is as its original has it", () => {
  const near = (TARGET, X, Y) => block("control_clonerelative", { X, Y }, { TARGET }), there = (TARGET, X, Y) => block("control_cloneabsolute", { X, Y }, { TARGET });
  const own = { id: "v", name: "层", spriteId: "P", value: 7, show: false };
  const makes = [clone("P"), near("P", 10, -20), there("P", 10, -20), clone("_self_"), near("_self_", 5, 5)];
  const vm = make([inside("T", "P", [], { x: 300, y: 300, direction: 45, size: 50, onStage: false }), inside("S", "A", [flag(dx(1), ...makes, dx(50))], { x: 100, y: 40, direction: 0 }), scene("S"), scene("T")], [own], "S");
  vm.greenFlag(); run(vm);
  const born = (id) => vm.sprites.filter((s) => s.clone && s.id === id).map((s) => `${s.x},${s.y}`).sort();
  assert.deepEqual(born("P"), ["10,-20", "101,40", "111,20"]); assert.deepEqual(born("A"), ["101,40", "106,45"]);
  for (const c of vm.sprites.filter((s) => s.clone && s.id === "P")) assert.deepEqual([c.direction, c.size, c.own.get("v"), c.parent.id], [45, 50, 7, "S"]);
  assert.deepEqual([at(vm, "P"), at(vm, "A")], [[300, 300], [151, 40]]);
  const by = make([inside("S", "P", [], { x: 9, y: 9 }), scene("S", [flag(clone("P"), near("P", 3, 4))])]); by.greenFlag(); run(by);
  assert.deepEqual(by.sprites.filter((s) => s.clone).map((s) => [s.x, s.y]).sort(), [[0, 0], [3, 4]], "a scene makes them at its own place");
});

test("changing scenes: the next one is on before this one is off, and both within one frame", () => {
  const vm = make([scene("S"), inside("S", "A", [flag(wait(0.1), change("T"), dx(100)), flag(forever(dy(1)))]), scene("T", [], off), inside("T", "B", [flag(forever(dx(1)))])]);
  vm.greenFlag(); run(vm, 3); assert.equal(on(vm), "ABS"); assert.equal(at(vm, "B")[0], 0);
  run(vm); assert.equal(on(vm), "ABT"); assert.equal(at(vm, "B")[0], 1); assert.equal(at(vm, "A")[0], 0); const y = at(vm, "A")[1];
  run(vm, 3); assert.equal(at(vm, "A")[1], y); assert.equal(at(vm, "B")[0], 4); assert.deepEqual(vm.told, []);
  // to and fro, forever: every frame ends
  const mad = make([scene("S", [flag(change("T"))]), scene("T", [flag(change("S"))], off)]); mad.greenFlag(); run(mad, 9); assert.equal(on(mad).length, 1);
});

test("changing to the scene one is in begins it again; the director can say it as well, and goes on", () => {
  const vm = make([scene("S"), inside("S", "A", [flag(dx(1), clone("_self_"), wait(0.1), change("S")), born(forever(dy(1)))])]);
  vm.greenFlag(); run(vm, 3); assert.equal(vm.sprites.length, 3); run(vm, 2); assert.equal(vm.sprites.filter((s) => s.clone).length, 1); assert.equal(at(vm, "A")[0], 2); assert.equal(on(vm), "AS");
  const all = make([app([flag(change("S")), flag(forever(block("data_changecell", { CELL: block("data_get", {}, { VAR: { id: "v" } }), VALUE: 1 })))]), scene("T"), inside("T", "B", [flag(forever(dx(1)))]), scene("S", [], off), inside("S", "A", [flag(dx(1))])], [{ id: "v", name: "v", value: 0, shown: false, spriteId: "Q" }]);
  all.greenFlag(); run(all, 3); assert.equal(on(all), "ABQS"); assert.deepEqual([at(all, "A"), all.valueOf(all.variables.get("v"))], [[1, 0], 3]); assert.ok(at(all, "B")[0] <= 1, "T is over"); assert.deepEqual(all.told, []);
  const none = make([scene("S"), inside("S", "A", [flag(change("-"))])]); none.greenFlag(); run(none); assert.equal(on(none), "AS"); assert.equal(none.told.length, 1);
});

test("the flag of a scene plays that one instead of whichever is; the app goes on, and keeps its values", () => {
  const n = { id: "v", name: "v", value: 0, shown: false, spriteId: "Q" };
  const vm = make([scene("S", [], off), inside("S", "A", [flag(forever(dx(1)))]), scene("T"), inside("T", "B", [flag(forever(dx(1)))]),
    app([flag(forever(block("data_changecell", { CELL: block("data_get", {}, { VAR: { id: "v" } }), VALUE: 1 })))])], [n], "T");
  vm.greenFlag(); run(vm, 2); vm.greenFlag("S"); run(vm, 2);
  assert.deepEqual([at(vm, "A")[0], at(vm, "B")[0], vm.valueOf(vm.variables.get("v"))], [2, 2, 4], "neither begun again nor stopped"); assert.equal(on(vm), "ABQS");
  vm.greenFlag("S"); run(vm); assert.equal(at(vm, "A")[0], 3); assert.equal(vm.runningTops("A").size, 1, "it is there already: it begins again");
  vm.goOff("B"); vm.stopAll(); assert.equal(on(vm), "AQS", "the red button changes nobody's being on stage"); assert.equal(vm.running, false);
});

test("the flag of the app is the game from the start: only the first scene is on, whichever was before, and nothing goes back to zero by itself", () => {
  const n = { id: "v", name: "v", value: 0, shown: false, spriteId: null };
  const vm = make([scene("S", [flag(dy(1))]), inside("S", "A", [flag(forever(dx(1)))]), inside("S", "C", [flag(dx(1))], off), scene("T", [], off), inside("T", "B", [flag(forever(dx(1)))]),
    app([flag(block("data_changecell", { CELL: block("data_get", {}, { VAR: { id: "v" } }), VALUE: 1 }))])], [n], "T");
  vm.greenFlag(); run(vm, 2); assert.equal(on(vm), "ABQT"); assert.deepEqual([at(vm, "A")[0], at(vm, "B")[0]], [0, 2]);
  vm.comeOn("S"); run(vm); assert.equal(on(vm), "ABQST", "two at a time, when someone says so");
  vm.sort(["S", "A", "C", "T", "B", "Q"]); vm.greenFlag(); run(vm, 2);
  assert.equal(on(vm), "ABQS"); assert.equal(at(vm, "A")[0], 3); assert.equal(at(vm, "C")[0], 0, "in the box, and stays there"); assert.equal(vm.variables.get("v").value, 2);
});

test("every scene has a camera of its own, and keeps it while it is off", () => {
  const go = (X, Y) => block("camera_goto", { X, Y }), follow = (TARGET) => block("camera_follow", {}, { TARGET });
  const vm = make([scene("S"), inside("S", "A", [flag(follow("A"), forever(dx(10)))]), scene("T", [], off), inside("T", "B", [flag(go(7, 8))]), scene("U"), inside("U", "X", [flag(dy(1))], { x: 50 })]);
  const camera = (id) => { const { x, y } = vm.cameraOf(vm.sprite(id)); return [x, y]; };
  vm.greenFlag(); vm.comeOn("U"); run(vm, 5); assert.deepEqual([camera("S"), camera("A"), camera("T"), camera("X")], [[50, 0], [50, 0], [0, 0], [0, 0]]);
  // two are on at a time, and X is in the other one: the camera of S is not hers
  vm.mouse.x = 50; assert.equal(vm.spriteUnderPointer().id, "X"); vm.mouse.x = 0; assert.equal(vm.spriteUnderPointer().id, "A");
  assert.deepEqual([vm.report("A", block("sensing_mousex")), vm.report("X", block("sensing_mousex")), vm.report("A", block("camera_x")), vm.report("X", block("camera_x"))], [50, 0, 50, 0]);
  const edge = () => block("sensing_touching", {}, { TARGET: "_edge_" }); vm.sprite("A").x = vm.sprite("X").x = 230;
  assert.deepEqual([vm.report("A", edge()), vm.report("X", edge())], [false, true]); vm.sprite("A").x = 50;
  vm.greenFlag("T"); run(vm, 3); assert.deepEqual([camera("S"), camera("T")], [[50, 0], [7, 8]], "it stopped where it was");
  vm.runLoose("X", go(1, 2)); run(vm); assert.deepEqual([camera("S"), camera("T"), camera("X")], [[50, 0], [7, 8], [1, 2]]);
  vm.runLoose("A", block("motion_gototarget", {}, { TARGET: "_random_" })); run(vm); assert.deepEqual(at(vm, "A"), [50, 0], "random is somewhere this camera sees; 0.5 is the middle");
});

test("what is in another scene is nowhere: no touching, no going there, no turning to it, and no camera goes with it", () => {
  const vm = make([scene("S"), inside("S", "A", [], { x: 30 }), inside("S", "C", [], { x: 30 }), scene("T"), inside("T", "B", [], { x: 40 })]);
  const touch = (TARGET) => block("sensing_touching", {}, { TARGET }), report = (TARGET) => block("sensing_touchingcategory", {}, { TARGET, MINE: "any", THEIRS: "any" });
  assert.deepEqual(["C", "B"].map((id) => [vm.report("A", touch(id)), vm.report("A", report(id))]), [[true, true], [false, false]]);
  for (const type of ["motion_gototarget", "motion_pointtowards", "camera_follow"]) { vm.runLoose("A", block(type, {}, { TARGET: "B" })); run(vm); }
  assert.deepEqual([at(vm, "A"), vm.sprite("A").direction, vm.told.length], [[30, 0], 90, 3]);
  vm.sprite("B").x = 99; run(vm); assert.deepEqual({ ...vm.cameraOf(vm.sprite("A")) }, { x: 0, y: 0, zoom: 100, angle: 0 });
  // moved into the other scene she is there; the camera that went with her stays behind
  vm.runLoose("A", block("camera_follow", {}, { TARGET: "A" })); run(vm); vm.moveTo("A", "T"); vm.sprite("A").x = 99; run(vm);
  assert.equal(vm.report("A", touch("B")), true); assert.equal(vm.sprite("S").camera.x, 30); assert.equal(vm.sprite("T").camera.x, 0);
});

test("the app has the first turn: it can say who begins, whatever was on stage when the last game ended", () => {
  const vm = make([scene("S"), inside("S", "A", [flag(dx(1))]), scene("T", [], off), inside("T", "B", [flag(dx(1))]), app([flag(leave("S"), enter("T"))])]);
  vm.greenFlag(); run(vm, 2); assert.deepEqual([at(vm, "A")[0], at(vm, "B")[0], on(vm)], [0, 1, "ABQT"], "whatever the game opens with");
  vm.runLoose("Q", leave("_self_")); run(vm); assert.equal(vm.sprite("Q").onStage, true); assert.equal(vm.told.length, 1);
});

test("in the file: every sprite in a scene, one app, at least one scene; anything else is refused with the reason", () => {
  const costumes = [{ id: "c1", name: "c", image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 3, shapes: [] }];
  const p = { format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, costumes, sounds: [], variables: [], messages: [], messagesShown: true, collisionCategories: [{ id: "k", name: "k" }],
    sprites: [inside("S", "A", [change("S"), enter("_scene_"), leave("A"), enter("S")], off), scene("R", [], { camera: { x: 1, y: 2, zoom: 100, angle: 0 } }), scene("S", [], { camera: { x: -3, y: 4.5, zoom: 100, angle: 0 }, colour: "#e8657f" }), app()] };
  const known = new Set(["scene_enter", "scene_leave", "scene_switch"]), read = (q) => parseProject(JSON.stringify(q), known);
  const back = parseProject(writeProject(p), known);
  assert.deepEqual(back.sprites.map((s) => [s.kind, s.parentId, s.onStage]), [["sprite", "S", false], ["scene", null, true], ["scene", null, true], ["app", null, true]]);
  assert.deepEqual([back.sprites.map((s) => s.camera), "camera" in back], [[undefined, { x: 1, y: 2, zoom: 100, angle: 0 }, { x: -3, y: 4.5, zoom: 100, angle: 0 }, undefined], false]);
  assert.deepEqual(back.sprites.map((s) => s.colour), [undefined, undefined, "#e8657f", undefined]); assert.equal("colour" in back.sprites[1], false, "none is written in for it");
  assert.equal("openingSceneId" in read({ ...p, openingSceneId: "S" }), false, "the first scene is the opening, whatever an older file says besides");
  const refused = (edit, why) => { const q = structuredClone(p); edit(q); assert.throws(() => read(q), why); };
  refused((q) => { q.sprites[2].colour = "red"; }, /sprite 3 colour/);
  refused((q) => { q.sprites[0].parentId = null; }, /sprite 1 \(A\) is in no scene/);
  refused((q) => { q.sprites = [q.sprites[3]]; }, /no scenes/);
  refused((q) => { q.sprites.pop(); }, /no app/);
  refused((q) => { q.camera = { x: 0, y: 0 }; }, /camera at the top/);
  refused((q) => { q.sprites[0].parentId = "gone"; }, /scene that is not in the file/);
  refused((q) => { q.sprites[0].parentId = "Q"; }, /scene that is not in the file/);
  refused((q) => { q.sprites[1].parentId = "S"; }, /inside another/);
  refused((q) => { q.sprites[1].kind = "world"; }, /kind, or one this version does not know/);
  refused((q) => { q.sprites[3].onStage = false; }, /app is not on stage/);
  refused((q) => { q.sprites[1].camera = { x: 1 }; }, /sprite 2 camera y/); refused((q) => { delete q.sprites[1].camera; }, /sprite 2 camera/);
  refused((q) => { q.sprites[1].camera.zoom = 0; }, /zoom is not above 0/); refused((q) => { delete q.sprites[1].camera.angle; }, /sprite 2 camera angle/);
  refused((q) => { q.sprites[1].kind = "app"; }, /two apps/);
  refused((q) => { q.sprites[0].scripts.blocks[0].fields.TARGET = "A"; }, /not in the file/);
  refused((q) => { q.sprites[0].scripts.blocks[2].fields.TARGET = "gone"; }, /not in the file/);
});

test("cards that change places: only those of a kind move, and the game begins with the scene that is now first", () => {
  const list = [inside("S", "A"), inside("T", "B"), inside("S", "C"), inside("S", "D"), scene("S"), scene("T", [], off), app()], ids = () => list.map((s) => s.id).join("");
  reorder(list, ["D", "A", "C"]); assert.equal(ids(), "DBACSTQ", "B is in another box and stays where it was");
  const vm = make(list); vm.greenFlag(); assert.equal(vm.sprite("S").onStage, true);
  reorder(list, ["T", "S"]); assert.equal(ids(), "DBACTSQ"); vm.sort(list.map((s) => s.id)); vm.greenFlag(); assert.deepEqual([vm.sprite("S").onStage, vm.sprite("T").onStage], [false, true]);
  // who comes later is in front
  vm.greenFlag("S"); assert.equal(vm.spriteAt(0, 0).id, "C"); reorder(list, ["A", "C", "D"]); vm.sort(list.map((s) => s.id)); assert.equal(vm.spriteAt(0, 0).id, "D");
});

test("a new scene gets the colour that is worn least", () => {
  assert.equal(nextColour([]), SCENE_COLOURS[0]); assert.equal(nextColour([SCENE_COLOURS[0], SCENE_COLOURS[2]]), SCENE_COLOURS[1]);
  assert.equal(nextColour([...SCENE_COLOURS, SCENE_COLOURS[0]]), SCENE_COLOURS[1]);
});

test("a new project: one scene, which the game begins with, and everyone in it", () => {
  const p = newProject(), scenes = p.sprites.filter((s) => s.kind === "scene");
  assert.deepEqual([scenes.map((s) => s.colour), p.sprites.filter((s) => s.kind === "app").length], [[SCENE_COLOURS[0]], 1]);
  const cast = p.sprites.filter((s) => s.kind === "sprite"); assert.ok(cast.length > 0 && cast.every((s) => s.parentId === scenes[0].id && s.onStage));
  assert.deepEqual(parseProject(writeProject(p), new Set()).sprites, p.sprites);
});

test("the director has no place, no looks, no camera and no clones: such blocks do nothing and say so, once; the rest of the script goes on", () => {
  const n = { id: "v", name: "v", value: 0, shown: false, spriteId: null }, add = () => block("data_changecell", { CELL: block("data_get", {}, { VAR: { id: "v" } }), VALUE: 1 });
  const vm = make([scene("S"), inside("S", "A", [received(dx(1))], { x: 30 }), app([flag(dx(5), block("looks_hide"), block("camera_goto", { X: 9, Y: 9 }), block("camera_follow", {}, { TARGET: "A" }), clone("A"), clone("_self_"), send(), add())])], [n]);
  vm.greenFlag(); run(vm, 2);
  assert.deepEqual([at(vm, "Q"), vm.sprite("S").camera, vm.sprites.length, at(vm, "A")[0], vm.variables.get("v").value], [[0, 0], { x: 0, y: 0, zoom: 100, angle: 0 }, 3, 31, 1]); assert.equal(vm.told.length, 6);
  const before = vm.told.length, asked = [["motion_x"], ["looks_size"], ["camera_x"], ["sensing_mousex"], ["sensing_touching", { TARGET: "_mouse_" }], ["sensing_touchingcategory", { TARGET: "A", MINE: "any", THEIRS: "any" }]];
  assert.deepEqual(asked.map(([type, fields]) => vm.report("Q", block(type, {}, fields))), [0, 0, 0, 0, false, false]); assert.equal(vm.told.length, before + asked.length);
  vm.sprite("Q").visible = true; vm.sprite("A").visible = false; assert.equal(vm.spriteUnderPointer(), null, "she is nowhere to be found");
  for (const key of ["sensing_key", "sensing_mousedown"]) vm.report("Q", block(key, {}, { KEY: "a" })); assert.equal(vm.told.length, before + asked.length);
});

test("scenes do not change which sprite is in front, whatever the order in the file", () => {
  const vm = make([inside("S", "A"), app(), inside("S", "B"), scene("S"), inside("S", "C")]);
  assert.equal(vm.sprites.map((s) => s.id).join(""), "ABCSQ");
});

test("the platform game with a title: two rounds, and nothing of the first is left in the second", () => {
  let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const p = sceneJump(), body = new Uint8Array(256).fill(1), voices = [];
  const look = (c) => c.name === "平台" ? makeMask(22, 7, new Uint8Array(154).fill(1), 3) : c.name === "空" ? makeMask(1, 1, new Uint8Array(1), 1) : makeMask(16, 16, body, 3);
  const speaker = { play: () => { const v = { done: false, set() {}, stop() { v.done = true; } }; voices.push(v); return v; } };
  const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, look(c)])), random, speaker), told = [];
  listen(vm, told);
  const id = (name) => p.sprites.find((s) => s.name === name).id, who = (name) => vm.sprite(id(name)), value = (name) => vm.variables.get(`v-${name}`).value;
  const scenes = () => ["标题", "一局"].filter((name) => who(name).onStage).join("");
  const view = () => vm.cameraOf(who("一局"));
  const platforms = () => vm.sprites.filter((s) => s.clone);
  const begin = () => { vm.clickSprite(vm.spriteUnderPointer()); vm.tick(); }; // the pointer is in the middle, on the hammer
  const play = (ticks) => {
    for (let i = 0; i < ticks; i++) {
      const me = who("莉莉娜"), up = platforms().filter((s) => s.y < me.y - 10 && s.y > view().y - 190).sort((a, b) => b.y - a.y)[0];
      vm.releaseKeys();
      if (up && Math.abs(up.x - me.x) > 6) vm.keyDown(up.x > me.x ? "right" : "left");
      vm.tick();
    }
    vm.releaseKeys();
  };
  /** Off the bottom. The round goes on behind the sound, and is over in the very frame after it. */
  const fall = () => {
    Object.assign(who("莉莉娜"), { x: 0, y: view().y - 215 }); who("莉莉娜").own.set("v-速度", -10); run(vm, 2);
    assert.equal(scenes(), "一局"); assert.ok(vm.runningTops(id("铺台阶的")).size, "still laying steps");
    voices.at(-1).done = true; run(vm);
    assert.equal(scenes(), "标题"); assert.equal(platforms().length, 0); assert.equal(vm.runningTops(id("铺台阶的")).size, 0);
  };

  vm.greenFlag(); run(vm, 3);
  assert.equal(scenes(), "标题"); assert.equal(platforms().length, 0);
  begin(); assert.equal(scenes(), "一局"); assert.deepEqual(vm.inPlay(who("平台")), false);
  play(900);
  const first = value("最高层"), high = Math.max(...platforms().map((s) => s.y));
  assert.ok(first > 10, `climbed to ${first}`); assert.ok(platforms().length < 20, "steps below are gone");
  fall(); assert.equal(value("记录"), first); assert.ok(view().y > 300, "the camera of the round stays up there"); assert.deepEqual(vm.cameraOf(who("标题")), { x: 0, y: 0, zoom: 100, angle: 0 });
  assert.equal(vm.spriteUnderPointer().id, id("锤子"), "and the title is in the picture, without a word about it");

  begin(); run(vm, 5);
  assert.equal(scenes(), "一局"); assert.equal(value("最高层"), 0); assert.equal(value("记录"), first);
  assert.ok(platforms().length > 0 && platforms().every((s) => s.y < 320 && s.y < high), "only its own steps");
  play(150);
  const second = value("最高层"); assert.ok(second > 0 && second < first, `${second} after ${first}`);
  fall(); assert.equal(value("记录"), first, "the record stays");

  // stopped in the middle of a round; the flag still begins with the title
  begin(); play(30); vm.stopAll(); assert.equal(scenes(), "一局");
  vm.greenFlag(); run(vm, 3); assert.equal(scenes(), "标题"); assert.equal(platforms().length, 0);
  assert.deepEqual(told, []);
});

test("a sprite moves to another scene: it stops, and keeps its place, its values and whether it is on stage; its clones stay behind", () => {
  const own = { id: "v", name: "v", value: 7, shown: false, spriteId: "A" };
  const vm = make([inside("S", "A", [flag(clone("_self_"), forever(dx(1)))], { x: 5 }), inside("S", "B"), scene("S"), scene("T", [], off)], [own]);
  vm.greenFlag(); run(vm, 3);
  const x = vm.sprite("A").x;
  assert.ok(x > 5);
  vm.moveTo("A", "T"); run(vm, 5);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").onStage, vm.inPlay(vm.sprite("A")), vm.valueOf(vm.variables.get("v"))], [x, true, false, 7]);
  assert.deepEqual(vm.sprites.filter((s) => s.clone).map((s) => s.parent.id), ["S"]);
  vm.comeOn("T"); run(vm, 2); assert.ok(vm.sprite("A").x > x, "it begins with its new scene");
  vm.moveTo("A", "S"); assert.equal(vm.inPlay(vm.sprite("A")), true); assert.equal(vm.runningTops("A").size, 0);
});

const halt = (WHO = "self") => block("control_stopscripts", {}, { WHO });
test("stop scripts uses the current scene, leaves voices, cameras and clones, and allows new clicks", () => {
  for (const id of ["A", "X", "Q"]) for (const scope of ["self", "tree"]) {
    const cast = [inside("X", "A", []), inside("Y", "B", []), scene("X"), scene("Y"), app()];
    for (const s of cast) s.scripts.blocks = [flag(forever(dx(1)))];
    cast[0].scripts.blocks.push(flag(play()), click(dy(2)));
    const vm = make(cast);
    for (const s of cast) vm.toggleStack(s.id, s.scripts.blocks[0].id);
    vm.toggleStack("A", cast[0].scripts.blocks[1].id);
    vm.runLoose("B", clone("A")); vm.runLoose("A", clone("A")); run(vm, 2);
    const camera = vm.cameraOf(vm.sprite("A")); camera.x = 600;
    const before = vm.sprites.map((s) => s.x);
    vm.runLoose(id, stack(halt(scope), dy(777))); run(vm, 4);
    assert.equal(vm.sprites.length, 7);
    vm.sprites.forEach((s, i) => {
      const stopped = s === vm.sprite(id) || (scope === "tree" && (id === "Q" || s.parent?.id === id));
      if (s.kind === "app") { assert.equal(vm.runningTops(s.id).size > 0, !stopped); return; }
      assert.equal(s.x - before[i], stopped ? 1 : 4, [id, scope, s.id, s.parent?.id, s.clone].join(" "));
      assert.equal(s.y, 0);
    });
    assert.equal(camera.x, 600); assert.equal(vm.voices.at(-1).done, false);
    vm.clickSprite(vm.sprite("A")); vm.tick(); assert.equal(vm.sprite("A").y, 2);
    vm.stopAll(); assert.equal(vm.sprites.length, 5); assert.ok(vm.voices.every((v) => v.done));
  }
});
test("stopping one waiting clone twice dismisses only its question and cannot strand a broadcaster", () => {
  const waitForAll = block("event_broadcastwait", { MESSAGE: block("la_message", {}, { MESSAGE: "m1" }) });
  const vm = make([sprite("A", [received(block("looks_ask", { TEXT: 1 }), dx(10)), click(halt()), born(forever(dy(1)))], off),
    sprite("B", [flag(clone("A"), clone("A"), waitForAll, dx(23))])]);
  vm.greenFlag(); run(vm, 2);
  const seven = vm.question.who, eight = vm.sprites.find((s) => s.clone && s !== seven);
  vm.clickSprite(seven); run(vm, 2); assert.equal(vm.question.who, eight);
  const y = seven.y; vm.clickSprite(seven); run(vm, 2); assert.equal(seven.y, y); assert.ok(eight.y > y);
  vm.reply(vm.question.n, "ok"); run(vm, 4);
  assert.deepEqual([seven.x, eight.x, vm.sprite("B").x], [0, 10, 23]); assert.ok(vm.has(seven));
});
