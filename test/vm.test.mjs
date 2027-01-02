// What the blocks do, without a browser. created 2026-12-25 by Claude Code
import { chase } from "../experiments/stage-lab.mjs";
import { withBorn } from "./born.mjs";
import { paced } from "./paced.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { bounds, fromScreen, hit, isBlank, isConvex, makeMask, mirroredShapes, outline, overlaps, rayHit, shapesFor, toScreen, toStage, touchesEdge, view } from "../src/geometry.ts";
import { filmSize, gifSize } from "../src/record.ts";
import { FORMAT, FORMAT_VERSION, parseProject, writeProject } from "../src/project.ts";
import { PLAIN, emphasisAt, recolour, reshape, tallOf } from "../src/looks.ts";
import { MENU } from "../src/vm.ts";
import { APP_VERSION } from "../src/version.ts";
import { textOf } from "../src/values.ts";
import { T } from "../src/strings.ts";
import { Vm } from "../src/vm.ts";
import { doodleJump } from "./doodle-jump.mjs";
import { newProject } from "../src/starter.ts";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

let made = 0;
const block = (type, inputs = {}, fields = {}) => paced({ type, id: `b${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : typeof v === "string" ? block("la_text", {}, { TEXT: v }) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const flag = (...bs) => stack(block("event_onstage"), ...bs);
const full = makeMask(32, 32, new Uint8Array(1024).fill(1), 3); // 96 x 96 stage units
const sprite = (id, x, blocks, more = {}) => ({ id, name: id, costumeIds: ["c1", "c2"], costumeId: "c1", soundIds: id === "A" ? ["s1", "s2"] : ["s3"], volume: 100, x, y: 0, direction: 90, rotationStyle: "left-right", size: 100, visible: true, scripts: { languageVersion: 0, blocks }, ...more });
const messages = [{ id: "m1", name: "Go" }, { id: "m2", name: "停" }];
const sounds = [{ id: "s1", name: "pop" }, { id: "s2", name: "7" }, { id: "s3", name: "pop" }].map((s) => ({ ...s, data: "data:audio/wav;base64,AAAA" }));
const masks = new Map([["c1", full], ["c2", full]]);
const make = (a, b = [], variables = [], random, more = {}, speaker) => new Vm(withBorn({ ...oneScene(sprite("A", 0, a), sprite("B", 150, b)), variables, messages, sounds, framesPerSecond: 30, beatsPerMinute: 120, ...more }), masks, random, speaker);
/** Without the scene and the app. */
const count = (vm) => vm.sprites.filter((s) => s.kind === "sprite").length;
const run = (vm, ticks = 1) => { for (let i = 0; i < ticks; i++) vm.tick(); };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
const v1 = { id: "v1", name: "score", value: 0, shown: true, spriteId: null };
const get = () => block("data_get", {}, { VAR: { id: "v1" } });
const imported = { type: "data_importboard", id: "I", extraState: { cells: ["v1"] } };
const change = (n) => block("data_changecell", { CELL: block("data_get", {}, { VAR: { id: "v1" } }), VALUE: n });

test("directions: 90 is right, 0 is up, turning right is clockwise", () => {
  const vm = make([flag(block("motion_move", { STEPS: 10 }), block("motion_turnleft", { DEGREES: 90 }), block("motion_move", { STEPS: 20 }))]);
  vm.greenFlag(); vm.tick();
  const a = vm.sprite("A");
  near(a.x, 10); near(a.y, 20); assert.equal(a.direction, 0);
  assert.equal(vm.running, false);
});

test("a loop goes round once per tick and then the script goes on", () => {
  const vm = make([flag(block("control_repeat", { TIMES: 3, DO: block("motion_changex", { DX: 5 }) }), block("motion_sety", { Y: 7 }))]);
  vm.greenFlag();
  assert.equal(vm.tick(), true); assert.equal(vm.sprite("A").x, 5);
  run(vm, 1); assert.equal(vm.sprite("A").x, 10); assert.equal(vm.sprite("A").y, 0);
  run(vm, 2); assert.equal(vm.sprite("A").x, 15); assert.equal(vm.sprite("A").y, 7);
  assert.equal(vm.running, false); assert.equal(vm.tick(), false);
});

test("forever runs until stop; the flag restarts instead of doubling", () => {
  const vm = make([flag(block("control_forever", { DO: block("motion_changex", { DX: 1 }) }))]);
  vm.greenFlag(); run(vm, 5); vm.greenFlag(); run(vm, 5);
  assert.equal(vm.sprite("A").x, 10);
  vm.stopAll(); run(vm, 5);
  assert.equal(vm.sprite("A").x, 10);
});

test("editing a script changes what is already running", () => {
  const inner = block("motion_changex", { DX: 1 });
  const program = [flag(block("control_forever", { DO: inner }))];
  const vm = make(program);
  vm.greenFlag(); run(vm, 3);
  inner.inputs.DX.block.fields.NUM = 10;
  vm.setScripts("A", structuredClone(program)); run(vm, 2);
  assert.equal(vm.sprite("A").x, 23);
  vm.setScripts("A", []); run(vm, 2);
  assert.equal(vm.running, false, "taking the blocks away ends the script");
});

test("while asks first, do until does first", () => {
  const x = (n) => block("motion_changex", { DX: n }), past = (n) => block("op_gt", { A: block("motion_x"), B: n }), short = (n) => block("op_lt", { A: block("motion_x"), B: n });
  const at = (loop) => { const vm = make([flag(loop, block("motion_sety", { Y: 7 }))]); vm.greenFlag(); run(vm, 10); assert.equal(vm.sprite("A").y, 7); return vm.sprite("A").x; };
  assert.equal(at(block("control_while", { COND: short(12), DO: x(5) })), 15);
  assert.equal(at(block("control_while", { COND: short(0), DO: x(5) })), 0, "not once");
  assert.equal(at(block("control_dountil", { DO: x(5), COND: past(12) })), 15);
  assert.equal(at(block("control_dountil", { DO: x(5), COND: past(-1) })), 5, "once at least");
});

test("waiting takes seconds", () => {
  const vm = make([flag(block("control_wait", { SECS: 0.5 }), block("looks_hide"))]);
  vm.greenFlag(); run(vm, 15); assert.equal(vm.sprite("A").visible, true);
  run(vm, 1); assert.equal(vm.sprite("A").visible, false);
});

test("a held key repeats after a moment, and a running script is not restarted by its key", () => {
  const vm = make([stack(block("event_key", {}, { KEY: "right" }), block("motion_changex", { DX: 1 }))]);
  vm.keyDown("right"); vm.keyDown("right"); run(vm, 1);
  assert.equal(vm.sprite("A").x, 1);
  run(vm, 11); assert.equal(vm.sprite("A").x, 1);
  run(vm, 5); assert.equal(vm.sprite("A").x, 6);
  vm.keyUp("right"); run(vm, 5); assert.equal(vm.sprite("A").x, 6);
});

test("touching: the other sprite by pixels, the edge, and not when hidden", () => {
  const touch = (t) => block("sensing_touching", {}, { TARGET: t });
  const vm = make([]);
  assert.equal(vm.report("A", touch("B")), false);
  vm.sprite("A").x = 60;
  assert.equal(vm.report("A", touch("B")), true);
  vm.sprite("B").visible = false;
  assert.equal(vm.report("A", touch("B")), false);
  assert.equal(vm.report("A", touch("_edge_")), false);
  vm.sprite("A").x = 200;
  assert.equal(vm.report("A", touch("_edge_")), true);
  // two L shapes whose boxes overlap but whose pixels do not
  const corner = makeMask(4, 4, Uint8Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1]), 3);
  const pose = { x: 0, y: 0, direction: 90, size: 100, rotationStyle: "none" };
  const dot = makeMask(4, 4, Uint8Array.from([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 3);
  assert.equal(overlaps(pose, corner, pose, dot), false);
  assert.equal(overlaps(pose, corner, { ...pose, x: -6 }, dot), true);
});

const rect = (category, x0, y0, x1, y1) => ({ category, points: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }] });
const at = (x, y, more = {}) => ({ x, y, direction: 90, size: 100, rotationStyle: "all", ...more });
const solid = (w, h, k, shapes = []) => makeMask(w, h, new Uint8Array(w * h).fill(1), k, shapes);

test("collision shapes: with any drawn only they count, side by side is apart, and a picture can meet a shape", () => {
  const feet = solid(16, 16, 3, [rect("body", 5, 12, 11, 16)]); // 18 wide, from 12 to 24 below the middle
  const step = solid(10, 4, 3); // 30 x 12
  assert.equal(overlaps(at(0, 0), feet, at(0, 20), step), false, "the head may pass through");
  assert.equal(overlaps(at(0, 0), feet, at(0, -29), step), true);
  assert.equal(overlaps(at(0, 0), feet, at(0, -30), step), false, "standing on it is not in it");
  const framed = solid(10, 4, 3, [rect("body", 0, 0, 10, 4)]);
  assert.equal(overlaps(at(0, 0), feet, at(0, -30), framed), false);
  assert.equal(overlaps(at(0, 0), feet, at(0, -29.99), framed), true);
  assert.equal(overlaps(at(0, 0, { size: 0 }), feet, at(0, 0), framed), false);
  // corner to corner, turned 45 degrees: the boxes around them overlap, they do not
  const tile = solid(10, 10, 1, [rect("body", 0, 0, 10, 10)]);
  assert.equal(overlaps(at(0, 0, { direction: 45 }), tile, at(11, 11), tile), false);
  assert.equal(overlaps(at(0, 0, { direction: 45 }), tile, at(8, 8), tile), true);
  // thinner than the distance between two looks at the stage
  assert.equal(overlaps(at(0, 0), solid(40, 40, 3, [rect("body", 0, 20, 40, 20.1)]), at(0, 0), step), true);
});

const ray = (x, y, direction, length = 1000) => { const a = ((90 - direction) * Math.PI) / 180; return { x, y, dx: Math.cos(a), dy: Math.sin(a), length }; };
test("a ray: how far to a shape or a picture, by the same rule for both", () => {
  const box = solid(10, 10, 2, [rect("body", 0, 0, 10, 10)]), picture = solid(10, 10, 2); // 20 x 20
  for (const [name, c] of [["shape", box], ["picture", picture]]) {
    const from = (r, p = at(0, 0)) => rayHit(r, p, c);
    near(from(ray(-50, 0, 90)), 40); near(from(ray(50, 3, -90)), 40); near(from(ray(0, 50, 180)), 40); near(from(ray(3, -50, 0)), 40);
    near(from(ray(-50, 0, 90), at(0, 0, { size: 200 })), 30);
    near(from(ray(-50, 0, 90), at(0, 0, { direction: 45 })), 50 - 10 * Math.SQRT2);
    near(from(ray(-50, -50, 45)), 40 * Math.SQRT2);
    assert.equal(from(ray(-50, 0, -90)), null, `${name}: behind it`);
    near(from(ray(-50, 0, 90, 40)), 40); assert.equal(from(ray(-50, 0, 90, 39.9)), null, `${name}: just reaching it, and not quite`);
    assert.equal(from(ray(-50, 10, 90)), null, `${name}: along its top`); assert.equal(from(ray(-50, -10, 90)), null);
    assert.equal(from(ray(-60, 50, 90 + 45)) === null, false); assert.equal(from(ray(-20, 0, 45)), null, `${name}: past its corner`);
    assert.equal(from(ray(0, 0, 90)), 0, `${name}: begins in it`); assert.equal(from(ray(0, 0, 90, 0)), 0);
    assert.equal(from(ray(0, 10, 180)), 0, `${name}: from its top into it`); assert.equal(from(ray(0, 10, 0)), null, `${name}: from its top away`);
    assert.equal(from(ray(-50, 0, 90), at(0, 0, { size: 0 })), null);
  }
  // a picture has holes: an L, whose upper right quarter is empty
  const l = makeMask(2, 2, new Uint8Array([1, 0, 1, 1]), 10);
  near(rayHit(ray(50, 5, -90), at(0, 0), l), 50); near(rayHit(ray(50, -5, -90), at(0, 0), l), 40);
  near(rayHit(ray(50, 5, -90), at(0, 0, { direction: -90, rotationStyle: "left-right" }), l), 40); // mirrored
  near(rayHit(ray(5, 50, 180), at(0, 0), l), 50);
  assert.equal(rayHit(ray(-50, 0, 90), at(0, 0), box, "fist"), null); near(rayHit(ray(-50, 0, 90), at(0, 0), box, "body"), 40);
  assert.equal(rayHit(ray(-50, 0, 90), at(0, 0), picture, "body"), null, "a picture is in no category");
});

test("a ray finds what stepping along it and asking for touching finds", () => {
  let seed = 7; const some = (n) => { seed = (seed * 48271) % 2147483647; return (seed / 2147483647) * n; };
  const blob = makeMask(9, 7, Uint8Array.from({ length: 63 }, () => (some(1) < 0.4 ? 1 : 0)), 5), kite = solid(9, 7, 5, [{ category: "k", points: [{ x: 1, y: 3 }, { x: 5, y: 0 }, { x: 8, y: 4 }, { x: 4, y: 6.5 }] }]);
  let found = 0;
  for (let i = 0; i < 400; i++) for (const c of [blob, kite]) {
    const p = at(some(40) - 20, some(40) - 20, { direction: some(360), rotationStyle: i % 2 ? "all" : "left-right" }), x = some(160) - 80, y = some(160) - 80, r = ray(x, y, 90 - (Math.atan2(-y, -x) * 180) / Math.PI + some(60) - 30, 150), t = rayHit(r, p, c);
    let first = null;
    for (let k = 0; k <= 15000 && first === null; k++) if (hit(p, c, r.x + r.dx * k / 100, r.y + r.dy * k / 100)) first = k / 100;
    if (first !== null) { found++; assert.ok(t !== null && t <= first + 1e-6 , `${i}: ${t} and ${first}`); }
    if (t !== null) assert.ok(first === null || first - t < 0.0101 || hit(p, c, r.x + r.dx * (t + 1e-6), r.y + r.dy * (t + 1e-6)), `${i}: ${t} and ${first}`);
  }
  assert.ok(found > 100);
});

test("the ray block: not itself but its clones, anyone or one, by category, and what they read when there is nothing", () => {
  const vm = make([], [], [], undefined, {}), ask = ({ d = 90, l = 1000, who = "any", kind = "any", read = "hit" } = {}) => {
    let got; vm.give = (_, n, [hit, distance, x, y]) => { got = { hit, distance, x, y }; }; vm.runLoose("A", block("sensing_raycast", { DIRECTION: d, LENGTH: l }, { TARGET: who, THEIRS: kind })); vm.tick(); return got[read];
  };
  const told = []; listen(vm, told);
  assert.equal(ask(), true); near(ask({ read: "distance" }), 102); near(ask({ read: "x" }), 102); near(ask({ read: "y" }), 0); // B: 96 wide, at 150
  assert.equal(ask({ l: 101 }), false); assert.equal(ask({ l: 101, read: "distance" }), 101); near(ask({ d: 0, l: 30, read: "y" }), 30);
  assert.equal(ask({ d: -90 }), false, "not itself"); assert.equal(ask({ who: "A" }), false); assert.equal(ask({ who: "B" }), true);
  assert.equal(ask({ kind: "wall" }), false);
  vm.sprite("B").visible = false; assert.equal(ask(), false); vm.sprite("B").visible = true;
  vm.sprite("A").visible = false; assert.equal(ask(), true, "a hidden one can look"); vm.sprite("A").visible = true;
  assert.equal(told.length, 0);
  assert.equal(ask({ l: -5, read: "distance" }), 0); assert.equal(told.length, 1, "a length below 0 is said");
  vm.runLoose("A", block("control_clone", {}, { TARGET: "A" })); vm.tick(); vm.sprites.find((s) => s.clone).x = -200;
  assert.equal(ask({ d: -90, who: "A" }), true); assert.equal(ask({ d: -90, who: "B" }), false);
  // the same line as a value, in a condition that is asked again and again
  const value = (MET, d, l) => vm.report("A", block("sensing_ray", { DIRECTION: d, LENGTH: l }, { TARGET: "any", THEIRS: "any", MET }));
  for (const [d, l] of [[90, 1000], [90, 101], [0, 30], [-90, 500]]) for (const read of ["hit", "distance", "x", "y"]) assert.equal(value(read, d, l), ask({ d, l, read }), `${read} ${d}`);
  const waits = make([flag(block("control_waituntil", { COND: block("sensing_ray", { DIRECTION: 90, LENGTH: 60 }, { TARGET: "any", THEIRS: "any", MET: "hit" }) }), block("motion_sety", { Y: 9 }))]);
  waits.greenFlag(); run(waits, 5); assert.equal(waits.sprite("A").y, 0); waits.sprite("B").x = 100; run(waits, 2); assert.equal(waits.sprite("A").y, 9);
});

test("rays are kept to be seen: the last of each block, for a moment, and gone with whoever cast them", () => {
  const cast = () => block("sensing_raycast", { DIRECTION: 90, LENGTH: 200 }, { TARGET: "any", THEIRS: "any" });
  const vm = make([flag(block("control_repeat", { TIMES: 5, DO: stack(cast(), block("motion_changex", { DX: 1 })) }))]);
  vm.greenFlag(); vm.tick();
  assert.equal(vm.casts().length, 1); near(vm.casts()[0].to.x, 102); near(vm.casts()[0].end.x, 200);
  vm.tick(); assert.equal(vm.casts().length, 1, "not one more every frame"); near(vm.casts()[0].from.x, 1);
  run(vm, 5); assert.equal(vm.running, false); assert.equal(vm.casts().length, 1); assert.equal(vm.moving, true);
  run(vm, 12); assert.equal(vm.casts().length, 0); assert.equal(vm.moving, false);
});

test("a category narrows down which shapes are asked about; without shapes only 'any' finds the picture", () => {
  const fighter = solid(20, 20, 1, [rect("fist", 15, 0, 20, 5), rect("body", 5, 5, 15, 20)]), plain = solid(20, 20, 1);
  assert.equal(overlaps(at(0, 0), fighter, at(16, 10), plain), true);
  assert.equal(overlaps(at(0, 0), fighter, at(16, 10), plain, "fist"), true);
  assert.equal(overlaps(at(0, 0), fighter, at(16, 10), plain, "body"), false);
  assert.equal(overlaps(at(0, 0), fighter, at(16, 10), plain, "fist", "body"), false);
  const vm = make([]);
  const ask = (MINE, THEIRS) => vm.report("A", block("sensing_touchingcategory", {}, { MINE, TARGET: "B", THEIRS }));
  masks.set("c1", makeMask(32, 32, full.opaque, 3, [rect("fist", 0, 0, 32, 4), rect("body", 8, 4, 24, 32)]));
  try {
    vm.sprite("A").x = 80; // 70 apart: the fists are 96 wide, the bodies 48
    assert.deepEqual([ask("any", "any"), ask("fist", "fist"), ask("fist", "body"), ask("body", "body"), ask("none", "any")], [true, true, false, false, false]);
    assert.equal(vm.report("A", block("sensing_touching", {}, { TARGET: "B" })), true, "touching asks about any");
    vm.sprite("B").visible = false;
    assert.equal(ask("any", "any"), false);
  } finally { masks.set("c1", full); }
});

test("a tap and touching the pointer give the same answer at every point", () => {
  const corner = Uint8Array.from({ length: 256 }, (_, i) => (i % 16 < 6 || i > 200 ? 1 : 0));
  for (const shapes of [[], [rect("a", 2, 9, 7, 16), rect("b", 10, 1, 15, 4)]])
    for (const more of [{}, { direction: -90 }, { direction: 30, rotationStyle: "all" }, { size: 55 }, { direction: -120, rotationStyle: "all", size: 210 }]) {
      const m = makeMask(16, 16, corner, 3, shapes);
      const vm = new Vm({ ...oneScene(sprite("A", 7, [], { costumeIds: ["m"], costumeId: "m", ...more })), variables: [], messages, sounds, framesPerSecond: 30, beatsPerMinute: 120 }, new Map([["m", m]]));
      vm.place(vm.sprite("S").camera, 5, -3);
      let yes = 0;
      for (let x = -60; x <= 60; x += 1.5) for (let y = -60; y <= 60; y += 1.5) {
        vm.mouse.x = x; vm.mouse.y = y;
        const p = vm.pointerOf(vm.sprite("A")), tapped = vm.spriteAt(p.x, p.y) !== null;
        assert.equal(vm.report("A", block("sensing_touching", {}, { TARGET: "_mouse_" })), tapped);
        if (tapped) yes++;
      }
      assert.ok(yes > 20);
    }
});

test("shapes turn round with the picture, go to another costume by their place, and have to be convex", () => {
  const a = solid(16, 16, 3, [rect("body", 2, 4, 6, 16)]);
  assert.deepEqual(mirroredShapes(a.shapes, 16)[0].points.map((q) => [q.x, q.y]), [[14, 4], [10, 4], [10, 16], [14, 16]]);
  const b = solid(64, 32, 1.5), moved = makeMask(64, 32, b.opaque, 1.5, shapesFor(a, b));
  for (const [x, y] of [[-17, 0], [-7, 0], [-5, 0], [-12, -20], [-12, 20]]) assert.equal(hit(at(0, 0), a, x, y), hit(at(0, 0), moved, x, y), `${x}, ${y}`);
  const p = (...xy) => xy.map(([x, y]) => ({ x, y }));
  assert.equal(isConvex(p([0, 0], [4, 0], [0, 3])), true);
  assert.equal(isConvex(p([0, 0], [0, 3], [4, 0])), true);
  assert.equal(isConvex(p([0, 0], [4, 0], [1, 1], [0, 4])), false, "a dent");
  assert.equal(isConvex(p([0, 0], [4, 0], [4, 0], [0, 4])), false, "a corner twice");
  assert.equal(isConvex(p([0, -10], [6, 8], [-10, -3], [10, -3], [-6, 8])), false, "a star");
  assert.equal(outline(makeMask(3, 1, Uint8Array.from([1, 1, 0]), 1)).length, 4);
});

test("every picture looks right: 90 shows it as drawn in every rotation style", () => {
  const c = makeMask(2, 2, new Uint8Array(4).fill(1), 3);
  const nose = (rotationStyle, direction) => { const q = toStage({ x: 0, y: 0, direction, size: 200, rotationStyle }, c, 1.5, 0.5); return [Math.round(q.x), Math.round(q.y)]; };
  for (const style of ["left-right", "all", "none"]) assert.deepEqual(nose(style, 90), [3, 3], style);
  assert.deepEqual(nose("left-right", -90), [-3, 3]);
  assert.deepEqual(nose("all", 0), [-3, 3]);
  assert.deepEqual(nose("none", -90), [3, 3]);
});

test("a sprite without a picture: nothing touches it, no tap finds it, and it runs, talks and clones like any other", () => {
  const blank = makeMask(1, 1, new Uint8Array(1), 1);
  const s = { ...sprite("M", 0, [flag(block("looks_say", { TEXT: "hi" }), block("control_clone", {}, { TARGET: "_self_" }))]), costumeIds: ["none"], costumeId: "none" };
  const vm = new Vm(withBorn({ ...oneScene(sprite("A", 0, []), s), variables: [], messages, framesPerSecond: 30, beatsPerMinute: 120 }), new Map([...masks, ["none", blank]]));
  vm.greenFlag(); vm.tick();
  assert.equal(isBlank(blank), true); assert.equal(isBlank(full), false);
  assert.equal(vm.report("A", block("sensing_touching", {}, { TARGET: "M" })), false);
  assert.equal(vm.spriteAt(0, 0).id, "A");
  assert.equal(vm.sprite("M").bubble, "hi"); assert.equal(count(vm), 3);
});

const on = (MESSAGE, ...bs) => stack(block("event_received", {}, { MESSAGE }), ...bs);
const send = (id, type = "event_broadcast") => block(type, { MESSAGE: block("la_message", {}, { MESSAGE: id }) });
const log = (mark) => block("data_setcell", { CELL: block("data_get", {}, { VAR: { id: "v1" } }), VALUE: block("op_join", { A: get(), B: mark }) });
const said = (vm) => vm.variables.get("v1").value;

test("a message starts its scripts in the same frame, the sprite in front first, and is not heard by others", () => {
  const vm = make([flag(send("m1"), log("s")), on("m1", log("A")), on("m2", log("x"))], [on("m1", log("B"), send("m2")), on("m2", log("C"))], [{ ...v1, value: "" }]);
  vm.greenFlag(); vm.tick();
  assert.equal(said(vm), "sBACx"); assert.equal(vm.running, false);
});

test("a message heard again starts the script over", () => {
  const vm = make([on("m1", log("1"), block("control_wait", { SECS: 0.1 }), log("2"))], [flag(send("m1"), block("control_waitframes", { FRAMES: 1 }), send("m1"))], [{ ...v1, value: "" }]);
  vm.greenFlag(); run(vm, 10);
  assert.equal(said(vm), "112");
});

test("broadcast and wait goes on when every script it started has ended; with nobody listening, at once", () => {
  const vm = make([flag(send("m1", "event_broadcastwait"), log("z")), on("m1", block("control_wait", { SECS: 0.1 }), log("A"))], [on("m1", block("control_wait", { SECS: 0.2 }), log("B"))], [{ ...v1, value: "" }]);
  vm.greenFlag(); run(vm, 6); assert.equal(said(vm), "A");
  run(vm, 2); assert.equal(said(vm), "ABz"); assert.equal(vm.running, false);
  const alone = make([flag(send("m2", "event_broadcastwait"), log("z"))], [], [{ ...v1, value: "" }]);
  alone.greenFlag(); alone.tick(); assert.equal(said(alone), "z");
});

const hear = (id) => block("event_waitreceived", {}, { MESSAGE: id });
test("waiting for a message: goes on at the next one, not at one sent before, nor at another", () => {
  const pause = () => block("control_wait", { SECS: 0.1 });
  const vm = make([flag(send("m1"), hear("m1"), log("A"), hear("m1"), log("B"))], [flag(pause(), send("m2"), pause(), send("m1"), pause(), send("m1"))], [{ ...v1, value: "" }]);
  vm.greenFlag(); run(vm, 6); assert.equal(said(vm), "");
  run(vm, 3); assert.equal(said(vm), "A");
  run(vm, 4); assert.equal(said(vm), "AB"); assert.equal(vm.running, false);
});

test("waiting for a message: heard within the frame by those after the sender, in the next by those before; clones too; the red button ends it", () => {
  const both = make([flag(hear("m1"), log("A"))], [flag(hear("m1"), log("B")), flag(send("m1"))], [{ ...v1, value: "" }]); // B's scripts, then A's
  both.greenFlag(); both.tick(); assert.equal(said(both), "");
  both.tick(); assert.equal(said(both), "B"); assert.equal(both.running, true, "A began to wait after it was sent");
  both.stopAll(); assert.equal(both.running, false);
  const late = make([flag(hear("m1"), log("A"))], [flag(block("control_waitframes", { FRAMES: 1 }), send("m1"))], [{ ...v1, value: "" }]);
  late.greenFlag(); run(late, 2); assert.equal(said(late), "A");
  const clones = make([flag(block("control_clone", {}, { TARGET: "_self_" }), hear("m1"), change(1)), stack(block("born"), hear("m1"), change(1))], [flag(block("control_wait", { SECS: 0.1 }), send("m1"))], [v1]);
  clones.greenFlag(); run(clones, 6); assert.equal(said(clones), 2);
});

test("a message to myself: heard by the one that sends it, not by its clones, its original or others, waiting or not", () => {
  const add = (n) => change(n), self = () => send("m1", "event_broadcastself");
  // the original is worth 1, a clone 10; the other sprite 100
  const mine = () => block("control_if", { COND: block("op_equals", { A: block("motion_x"), B: 0 }), DO: add(1) });
  const theirs = () => block("control_if", { COND: block("op_equals", { A: block("motion_x"), B: 50 }), DO: add(10) });
  const others = () => [on("m1", add(100)), flag(hear("m1"), add(100))];
  const clone = () => block("control_clone", {}, { TARGET: "_self_" }), pause = () => block("control_wait", { SECS: 0.1 });
  const byOriginal = make([flag(clone(), pause(), self()), stack(block("born"), block("motion_setx", { X: 50 }), hear("m1"), add(1000)), on("m1", mine(), theirs())], others(), [v1]);
  byOriginal.greenFlag(); run(byOriginal, 10); assert.equal(said(byOriginal), 1);
  const byClone = make([flag(clone(), hear("m1"), add(1000)), stack(block("born"), block("motion_setx", { X: 50 }), pause(), self()), on("m1", mine(), theirs())], others(), [v1]);
  byClone.greenFlag(); run(byClone, 10); assert.equal(said(byClone), 10);
  const waits = make([flag(hear("m1"), add(1)), flag(pause(), self())], others(), [v1]);
  waits.greenFlag(); run(waits, 10); assert.equal(said(waits), 1, "another script of the same one was waiting");
});

test("which messages were sent since the flag, how often and whether just now; hidden and shown by blocks, and that is saved", () => {
  const vm = make([flag(send("m1"), send("m2", "event_broadcastself"), send("m1"), block("event_hidemessages"))], [], [], undefined, { messagesShown: true });
  const go = (lit) => ({ name: "Go", times: 2, lit }), stop = (lit) => ({ name: "停", times: 1, lit });
  assert.deepEqual(vm.sentMessages(), []); assert.equal(vm.state().messagesShown, true);
  vm.greenFlag(); vm.tick(); assert.deepEqual(vm.sentMessages(), [go(true), stop(true)], "both in one frame"); run(vm, 9); assert.deepEqual(vm.sentMessages(), [go(false), stop(false)]); assert.equal(vm.state().messagesShown, false);
  vm.greenFlag(); assert.deepEqual(vm.sentMessages(), []); vm.tick(); assert.deepEqual(vm.sentMessages(), [go(true), stop(true)]);
  vm.runLoose("A", block("event_showmessages")); vm.tick(); assert.equal(vm.messagesShown, true);
  const text = writeProject({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, costumes: [], sounds: [], sprites: [], variables: [], messages, messagesShown: false });
  assert.equal(JSON.parse(text).messagesShown, false);
});

test("a message by a name put together by blocks, whatever the case; a name nobody has does nothing", () => {
  const by = (A, B) => block("event_broadcast", { MESSAGE: block("op_join", { A, B }) });
  const vm = make([flag(by("g", "O"), by("no", "ne"), log("s"))], [on("m1", log("B"))], [{ ...v1, value: "" }]);
  vm.greenFlag(); vm.tick(); assert.equal(said(vm), "sB");
});

test("clones hear messages, and messages that chase each other leave every frame finite", () => {
  const vm = make([], [flag(block("control_repeat", { TIMES: 3, DO: block("control_clone", {}, { TARGET: "_self_" }) }), send("m1")), on("m1", change(1))], [v1]);
  vm.greenFlag(); run(vm, 5); assert.equal(said(vm), 4);
  const self = () => block("control_clone", {}, { TARGET: "_self_" });
  const mad = make([flag(send("m1")), on("m1", self(), send("m2"))], [on("m2", self(), send("m1"))], [v1]);
  mad.greenFlag(); run(mad, 5);
  assert.ok(mad.sprites.length < 5000, `${mad.sprites.length} sprites`); assert.equal(mad.running, true);
});

test("the world goes on past the stage, and the edge is the edge of what the camera sees", () => {
  const edge = () => block("sensing_touching", {}, { TARGET: "_edge_" });
  const vm = make([flag(block("motion_goto", { X: 1000, Y: -900 }))]);
  vm.greenFlag(); vm.tick();
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").y], [1000, -900]);
  assert.equal(vm.report("A", edge()), true);
  vm.runLoose("A", block("camera_goto", { X: 1000, Y: -900 })); vm.tick();
  assert.equal(vm.report("A", edge()), false);
  vm.mouse.x = 10; vm.mouse.y = 20;
  assert.equal(vm.report("A", block("sensing_mousex")), 1010); assert.equal(vm.report("A", block("sensing_mousey")), -880);
  assert.equal(vm.report("A", block("camera_x")), 1000);
  assert.deepEqual(vm.sprite("S").camera, { x: 1000, y: -900, zoom: 100, angle: 0 });
});

test("a following camera has no lag, and lets go on stop or when it is moved", () => {
  const vm = make([flag(block("camera_follow", {}, { TARGET: "A" }), block("control_forever", { DO: block("motion_changex", { DX: 7 }) }))]);
  vm.greenFlag(); run(vm, 5);
  assert.equal(vm.sprite("S").camera.x, 35); assert.equal(vm.sprite("A").x, 35);
  vm.runLoose("B", block("camera_goto", { X: 0, Y: 0 })); vm.tick();
  assert.equal(vm.sprite("S").camera.x, 0); run(vm, 3); assert.equal(vm.sprite("S").camera.x, 0);
});

test("clones: same scripts, own pose, own values, gone on stop", () => {
  const own = { id: "o1", name: "n", value: 5, shown: true, spriteId: "A" };
  const set = (VALUE) => block("data_setcell", { CELL: block("data_get", {}, { VAR: { id: "o1" } }), VALUE }), read = () => block("data_get", {}, { VAR: { id: "o1" } });
  const vm = make([
    flag(set(1), block("control_clone", {}, { TARGET: "_self_" }), set(2), block("control_clone", {}, { TARGET: "_self_" }), set(9)),
    stack(block("born"), block("motion_sety", { Y: read() }), block("control_forever", { DO: block("motion_changey", { DY: 10 }) })),
  ], [flag(block("control_clone", {}, { TARGET: "A" }))], [own]);
  assert.equal(vm.valueOf(vm.variables.get("o1")), 5);
  vm.greenFlag(); vm.tick();
  const ys = () => vm.sprites.filter((s) => s.clone).map((s) => s.y).sort((a, b) => a - b);
  // B is in front, so it cloned A before A had set its value: 5
  assert.deepEqual(ys(), [11, 12, 15], "each began in the frame it was made, with the value it was made with");
  assert.equal(vm.sprite("A").y, 0); assert.equal(vm.valueOf(vm.variables.get("o1")), 9);
  assert.equal(vm.sprites.filter((s) => s.kind === "sprite").at(-1).id, "B"); assert.equal(vm.sprites.filter((s) => s.id === "A").at(-1).clone, false, "clones are a layer below");
  vm.tick(); assert.deepEqual(ys(), [21, 22, 25]);
  vm.stopAll(); assert.equal(count(vm), 5);
});

test("leaving removes this clone only; the same block lets the original leave and return", () => {
  const vm = make([], [flag(block("motion_goto", { X: 900, Y: 0 }), block("control_clone", {}, { TARGET: "_self_" })),
    stack(block("born"), block("motion_goto", { X: 40, Y: 0 }), block("control_wait", { SECS: 0.1 }), block("scene_leave", {}, { TARGET: "_self_" }))]);
  const touch = block("sensing_touching", {}, { TARGET: "B" });
  vm.greenFlag(); vm.tick();
  assert.equal(vm.report("A", touch), true);
  run(vm, 3);
  assert.equal(vm.report("A", touch), false); assert.equal(count(vm), 2); assert.equal(vm.running, false);
  assert.ok(vm.inPlay(vm.sprite("B")));
  vm.runLoose("B", block("scene_leave", {}, { TARGET: "_self_" })); vm.tick();
  assert.equal(count(vm), 2); assert.equal(vm.inPlay(vm.sprite("B")), false);
  const original = vm.sprite("B");
  vm.comeOn("B"); assert.equal(vm.sprite("B"), original); assert.equal(vm.inPlay(original), true);
});

test("more than 300 clones, and clones that clone themselves still leave every frame finite", () => {
  const vm = make([flag(block("control_repeat", { TIMES: 1000, DO: block("control_clone", {}, { TARGET: "_self_" }) }))]);
  vm.greenFlag(); run(vm, 1001);
  assert.equal(count(vm), 1002);
  const mad = make([flag(block("control_clone", {}, { TARGET: "_self_" })), stack(block("born"), block("control_clone", {}, { TARGET: "_self_" }), block("control_clone", {}, { TARGET: "_self_" }))]);
  mad.greenFlag();
  // two generations a frame: those made in the last frame, and those made in this one
  const counts = [1, 2, 3, 4].map(() => { mad.tick(); return mad.sprites.filter((s) => s.id === "A").length; });
  assert.deepEqual(counts, [4, 16, 64, 256]);
});

test("a tap shorter than a frame is seen for one frame", () => {
  const key = () => block("sensing_key", {}, { KEY: "space" }), mouse = () => block("sensing_mousedown");
  const vm = make([flag(block("control_forever", { DO: stack(block("control_if", { COND: key(), DO: block("motion_changex", { DX: 1 }) }), block("control_if", { COND: mouse(), DO: block("motion_changey", { DY: 1 }) })) }))]);
  vm.greenFlag(); vm.tick();
  vm.keyDown("space"); vm.keyUp("space"); vm.mouseDown(); vm.mouseUp(); run(vm, 3);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").y], [1, 1]);
});

test("the frame rate belongs to the project: seconds last as long, per-frame moves come twice as often", () => {
  const program = () => [flag(block("control_wait", { SECS: 1 }), block("looks_hide")), flag(block("control_forever", { DO: block("motion_changex", { DX: 1 }) }))];
  for (const framesPerSecond of [30, 60]) {
    const vm = make(program(), [], [], undefined, { framesPerSecond });
    vm.greenFlag(); run(vm, framesPerSecond);
    assert.equal(vm.sprite("A").visible, true); assert.equal(vm.sprite("A").x, framesPerSecond);
    vm.tick(); assert.equal(vm.sprite("A").visible, false);
  }
});

test("sprites come and go while the project is open", () => {
  const vm = make([]);
  vm.addSprite({ ...sprite("C", 0, [flag(block("motion_changex", { DX: 3 }))]), kind: "sprite", parentId: "S", onStage: true });
  vm.setVariable({ id: "o2", name: "m", value: 1, shown: true, spriteId: "C" });
  vm.greenFlag(); vm.tick(); assert.equal(vm.sprite("C").x, 3);
  vm.removeSprite("C");
  assert.equal(count(vm), 2); assert.equal(vm.variables.size, 0);
});

test("Doodle Jump: a simple player gets high up, and falling off the bottom ends it", () => {
  let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const p = doodleJump(), body = new Uint8Array(256).fill(1);
  const vm = new Vm(p, new Map(p.costumes.map((c) => [c.id, c.name === "平台" ? makeMask(22, 7, new Uint8Array(154).fill(1), 3) : c.name === "空" ? makeMask(1, 1, new Uint8Array(1), 1) : makeMask(16, 16, body, 3)])), random);
  const lilina = p.sprites[1].id, score = () => vm.variables.get("v-score").value;
  const steer = () => {
    const me = vm.sprite(lilina), up = vm.sprites.filter((s) => s.clone && s.y < me.y - 10 && s.y > vm.cameraOf(me).y - 190).sort((a, b) => b.y - a.y)[0];
    vm.releaseKeys();
    if (up && Math.abs(up.x - me.x) > 6) vm.keyDown(up.x > me.x ? "right" : "left");
  };
  vm.greenFlag();
  for (let i = 0; i < 1800 && vm.running; i++) { steer(); vm.tick(); }
  assert.ok(score() > 2000, `climbed to ${score()}`);
  assert.ok(vm.sprites.length < 20, "platforms below are gone");
  vm.releaseKeys();
  vm.sprite(lilina).x = 0; vm.sprite(lilina).y = vm.cameraOf(vm.sprite(lilina)).y - 215; vm.sprite(lilina).own.set("v-speed", -10); run(vm, 2);
  assert.equal(vm.running, false); assert.ok(count(vm)>2); vm.goOff(vm.sprite(lilina).parent.id); assert.equal(count(vm),2);
});

test("variables are shared, saying and comparing work, division by zero does not stop anything", () => {
  const vm = make(
    [flag(change(2), block("looks_say", { TEXT: block("op_join", { A: "score ", B: get() }) }))],
    [flag(block("control_waituntil", { COND: block("op_gt", { A: get(), B: 1 }) }), change(10))], [v1]);
  vm.greenFlag(); run(vm, 2);
  assert.equal(vm.variables.get("v1").value, 12);
  assert.equal(vm.sprite("A").bubble, "score 2");
  assert.equal(vm.report("A", block("op_divide", { A: 1, B: 0 })), Infinity);
  assert.equal(vm.report("A", block("op_equals", { A: "10", B: 10 })), true);
  assert.equal(vm.report("A", block("op_lt", { A: "9", B: "10" })), true);
  assert.equal(vm.report("A", block("op_mod", { A: -1, B: 5 })), 4);
});

test("random is inclusive; stop this script; stop all from inside a script", () => {
  const roll = block("op_randomint", { A: 1, B: 6 });
  assert.equal(make([], [], [], () => 0).report("A", roll), 1);
  assert.equal(make([], [], [], () => 0.999).report("A", roll), 6);
  const one = make([flag(block("control_stop", {}, { WHAT: "this" }), block("motion_changex", { DX: 5 }))], [flag(block("control_wait", { SECS: 1 }), block("motion_changex", { DX: 5 }))]);
  one.greenFlag(); run(one, 40);
  assert.equal(one.sprite("A").x, 0); assert.equal(one.sprite("B").x, 155);
  const all = make([flag(block("control_stop", {}, { WHAT: "all" }))], [flag(block("control_wait", { SECS: 1 }), block("motion_changex", { DX: 5 }))]);
  all.greenFlag(); run(all, 40);
  assert.equal(all.sprite("B").x, 150); assert.equal(all.running, false);
});

test("costumes and clicks", () => {
  const vm = make([stack(block("event_click"), block("looks_nextcostume"))]);
  vm.clickSprite(vm.sprite("A")); vm.tick(); assert.equal(vm.sprite("A").costumeId, "c2");
  vm.clickSprite(vm.sprite("A")); vm.tick(); assert.equal(vm.sprite("A").costumeId, "c1");
  vm.clickSprite(vm.sprite("B")); vm.tick(); assert.equal(vm.sprite("A").costumeId, "c1");
});

test("project files: round trip, and a clear refusal for what cannot be read", () => {
  const picture = { image: "data:image/png;base64,AAAA", pixelated: true };
  const p = {
    format: FORMAT, formatVersion: FORMAT_VERSION,
    framesPerSecond: 60, beatsPerMinute: 120, stage: { width: 640, height: 360 }, messagesShown: false,
    costumes: [{ id: "c1", name: "one", ...picture, unitsPerPixel: 3, shapes: [rect("k1", 0, 0, 4, 2)] }, { id: "c2", name: "two", ...picture, unitsPerPixel: 0.25, shapes: [] }],
    collisionCategories: [{ id: "k1", name: "身体" }, { id: "k2", name: "拳头" }],
    sounds, ...oneScene(sprite("A", 0, [flag(change(1)), { type: "data_board", id: "B", extraState: { cells: ["v2"] } }, imported]), sprite("B", 0, [])), variables: [v1, { ...v1, id: "v2", name: "own", spriteId: "A" }], messages,
  };
  const known = new Set(["event_onstage", "event_received", "data_board", "data_importboard", "data_changecell", "data_get", "la_number", "la_sound", "sensing_touchingcategory", "sensing_raycast"]);
  const text = writeProject(p);
  const { savedWith, ...rest } = JSON.parse(text);
  assert.equal(savedWith, APP_VERSION);
  assert.deepEqual(parseProject(text, known), rest);
  assert.deepEqual(parseProject(JSON.stringify({ ...rest, savedWith: "v9.9.9" }), known), rest); // whichever app it was, it is read the same way
  const refused = (edit, why) => { const q = structuredClone(p); edit(q); assert.throws(() => parseProject(JSON.stringify(q), known), why); };
  refused((q) => { q.formatVersion = "2.0.0"; }, /format 2\.0\.0/);
  refused((q) => { q.sprites[0].costumeId = "gone"; }, /not in the file/);
  refused((q) => { q.sprites[0].scripts.blocks[0].type = "future_block"; }, /future_block/);
  refused((q) => { q.sprites[0].x = null; }, /x is not a number/);
  refused((q) => { q.framesPerSecond = 25; }, /neither 30 nor 60/);
  for (const n of [19, 501, "120", null]) refused((q) => { q.beatsPerMinute = n; }, /from 20 to 500/);
  for (const [k, n] of [["width", 0], ["height", 359.5], ["width", undefined]]) refused((q) => { q.stage[k] = n; }, new RegExp(`stage ${k} is not`));
  const bare = structuredClone(p); delete bare.stage; assert.deepEqual(parseProject(JSON.stringify(bare), known).stage, { width: 480, height: 360 }); // every stage was, before it was written
  refused((q) => { q.costumes[0].unitsPerPixel = 0; }, /not above 0/);
  refused((q) => { delete q.costumes[0].pixelated; }, /whether it is pixelated/);
  for (const image of ["data:image/gif;base64,AAAA", "data:image/jpeg;base64,", "https://a.b/c.png"]) refused((q) => { q.costumes[0].image = image; }, /embedded picture/);
  for (const t of ["jpeg", "webp"]) { const q = JSON.parse(text); q.costumes[0].image = `data:image/${t};base64,AAAA`; assert.equal(parseProject(JSON.stringify(q)).costumes[0].image, q.costumes[0].image); }
  { const q = JSON.parse(text), svg = q.costumes[0].image = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><path d="M0 0h9v9z"/></svg>'; assert.equal(parseProject(JSON.stringify(q)).costumes[0].image, svg); }
  refused((q) => { q.costumes[0].image = "<svg viewBox='0 0 9 9'></svg>"; }, /SVG of costume 1 has no xmlns/);
  refused((q) => { q.variables[1].spriteId = "gone"; }, /not in the file/);
  refused((q) => { q.variables[1].name = "score"; }, /same name/);
  refused((q) => { q.messages[1].name = "GO"; }, /same name/);
  refused((q) => { q.sprites[0].scripts.blocks.push(on("gone")); }, /message that is not in the file/);
  refused((q) => { q.sprites[0].scripts.blocks.push(block("la_sound", {}, { SOUND: "gone" })); }, /sound that is not in the file/);
  refused((q) => { q.sprites[0].soundIds.push("gone"); }, /sound that is not in the file/);
  refused((q) => { q.sprites[0].soundIds.push("s3"); }, /same id/);
  refused((q) => { q.sprites[0].volume = 101; }, /between 0 and 100/);
  refused((q) => { q.sounds[0].data = "https://example.com/a.mp3"; }, /not an embedded audio file/);
  const looped = structuredClone(p); looped.sounds[0].loop = { from: 0.5, to: 2 }; assert.deepEqual(parseProject(writeProject(looped), known).sounds[0].loop, { from: 0.5, to: 2 });
  for (const loop of [{ from: 2, to: 2 }, { from: -1, to: 2 }, null, { from: 1 }]) refused((q) => { q.sounds[0].loop = loop; }, /sound 1 loop/);
  refused((q) => { q.collisionCategories = []; }, /no collision categories/);
  refused((q) => { q.collisionCategories[1].name = "身体"; }, /same name/);
  refused((q) => { delete q.costumes[0].shapes[0].category; }, /no category/);
  refused((q) => { q.costumes[0].shapes[0].points[2] = { x: 1, y: 1 }; }, /not a convex polygon/);
  refused((q) => { q.sprites[0].scripts.blocks.push(block("sensing_touchingcategory", {}, { MINE: "any", TARGET: "B", THEIRS: "gone" })); }, /collision category that is not in the file/);
  refused((q) => { q.sprites[0].scripts.blocks.push({ ...block("sensing_raycast", {}, { TARGET: "any", THEIRS: "gone" }), extraState: { outs: { hit: "h", distance: "d", x: "x", y: "y", actor:"a" } } }); }, /collision category that is not in the file/);
  refused((q) => { q.sprites[0].scripts.blocks[0].extraState = { alias: " " }; }, /alias is not text/);
  const named = structuredClone(p); named.sprites[0].scripts.blocks[0].extraState = { alias: "开局" };
  assert.deepEqual(parseProject(JSON.stringify(named), known).sprites[0].scripts.blocks[0].extraState, { alias: "开局" });
  const long = structuredClone(p); long.sounds[0].data += "A".repeat(20_000_000); // a song, not squeezed
  assert.equal(parseProject(JSON.stringify(long), known).sounds[0].data.length, long.sounds[0].data.length);
  // a sprite that had no sounds to choose from
  const none = structuredClone(p); none.sprites[0].scripts.blocks.push(block("la_sound", {}, { SOUND: "-" }));
  parseProject(JSON.stringify(none), known);
  // whatever is not there is missed: nothing has a value that is not written
  for (const k of ["framesPerSecond", "beatsPerMinute", "messages", "messagesShown", "sounds", "collisionCategories", "costumes", "variables"]) refused((q) => { delete q[k]; }, new RegExp(k));
  for (const k of ["soundIds", "volume", "kind", "parentId", "onStage", "visible"]) refused((q) => { delete q.sprites[0][k]; }, new RegExp(`sprite 1 .*${k}`));
  for (const k of ["image", "unitsPerPixel", "shapes"]) refused((q) => { delete q.costumes[1][k]; }, new RegExp(`costume 2 ${k}`));
  refused((q) => { delete q.variables[0].spriteId; }, /variable 1 spriteId/);
  // and what the file says of its version, as long as it is this major one, changes nothing
  for (const formatVersion of ["1.0.0", "1.19.0", "1.99.0"]) assert.deepEqual(parseProject(JSON.stringify({ ...rest, formatVersion }), known), { ...rest, formatVersion });
  assert.throws(() => parseProject("{", known), /JSON/);
  assert.throws(() => parseProject('{"a":1}', known), /不是「莉莉娜的大冒险」的作品/);
});

test("infinite and undefined numbers do not spoil a sprite or a file", () => {
  const endless = () => block("op_divide", { A: 1, B: 0 }), nothing = () => block("op_divide", { A: 0, B: 0 });
  const vm = make([flag(
    block("motion_point", { DIRECTION: 0 }), block("motion_move", { STEPS: endless() }), block("motion_turnright", { DEGREES: endless() }),
    block("motion_goto", { X: nothing(), Y: endless() }), block("looks_setsize", { SIZE: endless() }), block("data_setcell", { CELL: block("data_get", {}, { VAR: { id: "v1" } }), VALUE: endless() }))], [], [v1]);
  vm.greenFlag(); vm.tick();
  const { x, y, direction, size } = vm.sprite("A");
  for (const n of [x, y, direction, size]) assert.ok(Number.isFinite(n));
  const back = JSON.parse(writeProject({ costumes: [], sprites: [], variables: [...vm.variables.values()] }));
  assert.deepEqual(back.variables[0].value, { number: "Infinity" });
  assert.equal(make([], [], [...vm.variables.values()]).report("A", block("op_gt", { A: get(), B: 5 })), true);
});

/** Writes down what is played, by whom it sounds like, and what happens to it. */
function recorder() {
  const played = [];
  return {
    played, play(id, { volume, pitch, pan }, loop) {
      const v = { id, loop, tone: [volume, pitch, pan], done: false, stopped: false, set: (t) => { v.tone = [t.volume, t.pitch, t.pan]; }, stop: () => { v.done = v.stopped = true; } };
      played.push(v);
      return v;
    },
  };
}
const sound = (id) => block("la_sound", {}, { SOUND: id });
const withSound = (a, b = []) => { const r = recorder(); return [make(a, b, [v1], undefined, {}, r), r.played]; };
const playIt = (s) => block("sound_play", { SOUND: s }), playOut = (s) => block("sound_playuntildone", { SOUND: s });
const clone = () => block("control_clone", {}, { TARGET: "_self_" });

test("play goes straight on; play until done waits for the end, in the next frame", () => {
  const [vm, played] = withSound([flag(playIt(sound("s1")), change(1), playOut(sound("s2")), change(1))]);
  vm.greenFlag(); run(vm, 1);
  assert.deepEqual(played.map((v) => v.id), ["s1", "s2"]);
  assert.equal(vm.report("A", get()), 1);
  run(vm, 10); assert.equal(vm.report("A", get()), 1);
  played[1].done = true; run(vm, 1);
  assert.equal(vm.report("A", get()), 2); assert.equal(vm.running, false);
});

test("a sound that cannot be played holds nothing up", () => {
  const vm = make([flag(playOut(sound("s1")), playOut(sound("-")), change(1))], [], [v1]);
  vm.greenFlag(); run(vm, 1); assert.equal(vm.report("A", get()), 1);
});

test("a sprite's sound starts over when played again, and twice in a frame is once", () => {
  const [vm, played] = withSound([flag(playIt(sound("s1")), playIt(sound("s1")), block("control_wait", { SECS: 0.1 }), playIt(sound("s1")))], [flag(playIt(sound("s3")))]);
  vm.greenFlag(); run(vm, 1);
  assert.deepEqual(played.map((v) => v.id).sort(), ["s1", "s3"]);
  run(vm, 5);
  const [first, second] = played.filter((v) => v.id === "s1");
  assert.deepEqual([first.stopped, second.stopped], [true, false]);
  assert.equal(played.find((v) => v.id === "s3").stopped, false, "another sprite's sound is another sound");
});

test("a clone takes the sound over, and whoever waited for it goes on", () => {
  const [vm, played] = withSound([flag(block("control_waitframes", { FRAMES: 1 }), clone(), playOut(sound("s1")), change(1)), stack(block("born"), block("control_wait", { SECS: 0.1 }), playIt(sound("s1")))]);
  vm.greenFlag(); run(vm, 3);
  assert.equal(played.length, 1); assert.equal(vm.report("A", get()), 0);
  run(vm, 4);
  assert.deepEqual(played.map((v) => v.stopped), [true, false]);
  assert.equal(vm.report("A", get()), 1);
});

test("sounds by name, by number round and round, and not at all", () => {
  const [vm, played] = withSound([flag(...["7", "pop", 1, 2, 3, 0, "nothing"].map((v) => playIt(typeof v === "number" ? block("op_add", { A: v, B: 0 }) : v)).flatMap((b) => [b, block("control_waitframes", { FRAMES: 1 })]))]);
  vm.greenFlag(); run(vm, 20);
  assert.deepEqual(played.map((v) => v.id), ["s2", "s1", "s1", "s2", "s1", "s2"]);
});

test("volume and effects: within bounds, heard at once, all in one frame, copied by clones", () => {
  const effect = (kind, what, v) => block(`sound_${kind}effect`, { VALUE: v }, { EFFECT: what });
  const [vm, played] = withSound([flag(
    playIt(sound("s1")), effect("set", "pitch", 100), effect("change", "pitch", 500), effect("set", "pan", -300), block("sound_setvolume", { VALUE: 50 }), block("sound_changevolume", { VALUE: -10 }),
    clone(), block("sound_cleareffects"), playIt(sound("s2"))), stack(block("born"), playIt(sound("s1")))]);
  vm.greenFlag(); run(vm, 1); assert.deepEqual(played[0].tone, [40, 0, 0], "all of it, cleared again at the end");
  assert.deepEqual(played.slice(1).map((v) => [v.id, ...v.tone]), [["s2", 40, 0, 0], ["s1", 40, 360, -100]]);
  assert.equal(vm.report("A", block("sound_volume")), 40);
  vm.stopAll();
  assert.ok(played.every((v) => v.stopped));
  assert.deepEqual([vm.sprite("A").volume, vm.sprite("A").pitch], [40, 0], "stop clears the effects and leaves the volume");
});

test("a clone that goes takes along what it was waiting for, not what it started", () => {
  const [vm, played] = withSound([flag(clone()), stack(block("born"), playIt(sound("s1")), playOut(sound("s2"))), stack(block("born"), block("control_wait", { SECS: 0.1 }), block("scene_leave", {}, { TARGET: "_self_" }))]);
  vm.greenFlag(); run(vm, 10);
  assert.deepEqual(played.map((v) => [v.id, v.stopped]), [["s1", false], ["s2", true]]);
});

const big = (type, index, FROM, TO, EACH, letter = "i") => ({ ...block(type, { FROM, TO, EACH }, { INDEX: letter }), extraState: { index } });
const letter = (index) => ({ ...block("op_index"), extraState: { index } });
const op = (name, A, B) => block(`op_${name}`, { A, B });
const heard = (root) => { const vm = make([]), told = []; listen(vm, told, (w) => w); const y = vm.report("A", root); return [y, told]; };
test("a comparison that warns takes just one draw from a random operand on either side", () => {
  const draw = () => op("randomreal", 0, 1);
  const cases = [[block("list_empty"), T.warnListOrder], [block("actor_me"), T.warnActorOrder], ["words", T.warnNoOrder]];
  for (const name of ["lt", "le", "gt", "ge", "approx"]) for (const [other, warning] of cases) for (const left of [true, false]) {
    const vm = make([]), told = [], report = (b) => vm.report("A", b);
    vm.onDiagnostic = (d) => told.push([d.why, d.text]);
    const seed = () => { vm.runLoose("A", block("game_seed", { A: 42 })); vm.tick(); };
    seed(); report(draw()); const next = report(draw());
    seed();
    assert.equal(report(left ? op(name, draw(), other) : op(name, other, draw())), false);
    assert.deepEqual(told, [["order", name === "approx" && other === "words" ? T.warnNoApprox : warning]]);
    assert.equal(report(draw()), next, `${name}, draw on the ${left ? "left" : "right"}: ${warning}`);
  }
});
test("a warning reports the first pair even when rereading a choice would change its kind", () => {
  let draws = 0;
  const vm = make([], [], [], () => ++draws === 1 ? 0 : 0.75), said = [];
  vm.onDiagnostic = (d) => said.push(d.text);
  const choice = block("op_choose", { COND: op("lt", op("randomreal", 0, 1), 0.5), A: block("list_empty"), B: block("actor_me") });
  assert.equal(vm.report("A", op("lt", choice, op("randomreal", 0, 1))), false);
  assert.deepEqual([draws, said], [2, [T.warnListOrder]]);
});
test("sum and product: the letter counts from one end to the other, both included", () => {
  assert.deepEqual(heard(big("op_sum", "x", 1, 10, op("power", letter("x"), 2))), [385, []]);
  assert.deepEqual(heard(big("op_product", "x", 1, 5, letter("x"))), [120, []]);
  assert.deepEqual(heard(big("op_sum", "x", -2, 2, letter("x"))), [0, []]);
  assert.deepEqual([heard(big("op_sum", "x", 3, 1, 7)), heard(big("op_product", "x", 3, 1, 7))], [[0, []], [1, []]]);
});
test("one inside another: each letter goes with its own block, by id and not by what it is called", () => {
  const both = (a, b) => big("op_sum", "x", 1, 3, big("op_sum", "y", 1, letter("x"), op("multiply", letter(a), letter(b))));
  assert.deepEqual(heard(both("x", "y")), [25, []]); assert.deepEqual(heard(both("x", "x")), [36, []]); assert.deepEqual(heard(both("y", "y")), [20, []]);
});
test("a letter outside its own block, in its ends too, is 0 and says so", () => {
  for (const root of [letter("x"), op("add", big("op_sum", "x", 1, 3, 0), letter("x")), big("op_sum", "x", 0, letter("x"), 0), big("op_sum", "y", 1, 3, letter("x"))]) {
    const [y, told] = heard(root); assert.equal(y, 0); assert.equal(told.length, 1); assert.match(told[0].text, /当 0 算/);
  }
});
test("a sum without whole ends gives no number; what is no number inside counts as 0; one warning, not one a turn", () => {
  for (const [from, to] of [[1, 2.5], [0.5, 3], [1, op("divide", 1, 0)]]) { const [y, told] = heard(big("op_sum", "x", from, to, 1)); assert.ok(Number.isNaN(y)); assert.equal(told.length, 1); assert.match(told[0].text, /上下限不是整数/); }
  const [y, told] = heard(big("op_sum", "x", 1, 5, "abc")); assert.equal(y, 0); assert.equal(told.length, 1); assert.match(told[0].text, /每次要算的/);
});
const formula = (BODY, ...lines) => ({ ...block("op_subs", { BODY, ...Object.fromEntries(lines.map(([id, , v]) => [`WHERE_${id}`, v])) }, Object.fromEntries(lines.map(([id, name]) => [`NAME_${id}`, name]))), ...(lines.length ? { extraState: { where: lines.map(([id]) => id) } } : {}) });
test("a formula is worth what is in it; its names are worked out once, from the top, and mean nothing outside", () => {
  assert.deepEqual(heard(formula(op("divide", 1, 2))), [0.5, []]);
  assert.deepEqual(heard(formula(op("multiply", letter("a"), letter("b")), ["a", "x", 3], ["b", "x", op("add", letter("a"), 1)])), [12, []], "one line uses the one above it, whatever they are called");
  assert.deepEqual(heard(formula(big("op_sum", "i", 1, 3, op("multiply", letter("i"), letter("a"))), ["a", "a", 2])), [12, []]);
  assert.deepEqual(heard(formula(op("join", letter("a"), "!"), ["a", "a", "hi"])), ["hi!", []], "words as well");
  assert.deepEqual(heard(formula(op("subtract", letter("a"), letter("a")), ["a", "a", block("op_randomreal", { A: 0, B: 1 })])), [0, []]);
  for (const root of [op("add", formula(1, ["a", "a", 2]), letter("a")), formula(1, ["b", "b", letter("a")], ["a", "a", 2])]) { const [, told] = heard(root); assert.equal(told.length, 1); assert.match(told[0].text, /当 0 算/); }
});
const through = (type, index, AT, EACH) => ({ ...block(type, { AT, EACH }, { INDEX: "x" }), extraState: { index } });
test("integral, slope and root of what is in EACH; a letter is what it is there; one that has none says so", () => {
  const square = () => op("multiply", letter("x"), letter("x"));
  near(heard(big("op_integral", "x", 0, 3, square()))[0], 9); near(heard(through("op_derivative", "x", 3, square()))[0], 6); near(heard(through("op_solve", "x", 1, op("subtract", square(), 2)))[0], Math.SQRT2);
  near(heard(big("op_integral", "x", 0, 1, big("op_integral", "y", 0, letter("x"), letter("y"))))[0], 1 / 6);
  const [y, told] = heard(through("op_solve", "x", 1, op("add", square(), 1))); assert.ok(Number.isNaN(y)); assert.equal(told.length, 1); assert.match(told[0].text, /初值/);
  assert.match(heard(big("op_integral", "x", -1, 1, op("divide", 1, letter("x"))))[1][0].text, /算不出数/);
});
test("text looked for in a text, counted, replaced; capitals matter; an empty one as in Python", () => {
  const say = (type, inputs, fields) => heard(block(type, inputs, fields))[0], has = (A, B, HOW) => say("op_has", { A, B }, { HOW });
  assert.deepEqual([has("苹果派", "果", "in"), has("苹果派", "果", "start"), has("苹果派", "苹", "start"), has("苹果派", "派", "end"), has("Abc", "a", "in"), has("abc", "", "in")].map(String), ["true", "false", "true", "true", "false", "true"]);
  assert.deepEqual([say("op_find", { A: "😀苹果", B: "苹果" }), say("op_find", { A: "abc", B: "z" }), say("op_find", { A: "abc", B: "" }), say("op_count", { A: "aaaa", B: "aa" }), say("op_count", { A: "abc", B: "z" }), say("op_count", { A: "a😀", B: "" })], [2, 0, 1, 2, 0, 3]);
  assert.deepEqual([say("op_replace", { A: "a.b.c", B: ".", C: "$&" }), say("op_replace", { A: "a😀", B: "", C: "-" }), say("op_find", { A: 12.5, B: 5 })], ["a$&b$&c", "-a-😀-", 4]);
  assert.deepEqual(["upper", "lower", "strip"].map((HOW) => say("op_recase", { A: " Abc " }, { HOW })), [" ABC ", " abc ", "Abc"]);
});
test("words by the letter, gates, bases", () => {
  const say = (type, inputs, fields) => heard(block(type, inputs, fields))[0];
  assert.deepEqual([say("op_length", { A: "你好😀" }), say("op_part", { A: "你好😀", B: 1 }, { SIDE: "last" }), say("op_part", { A: "abc", B: 9 }, { SIDE: "first" }), say("op_part", { A: "abc", B: 0 }, { SIDE: "last" }), say("op_substring", { A: "abcde", B: 2, C: 4 }), say("op_substring", { A: "abc", B: 3, C: 1 }), say("op_substring", { A: "abc", B: -5, C: 1 })], [3, "😀", "abc", "", "bcd", "", "a"]);
  const yes = () => block("op_equals", { A: 1, B: 1 }), no = () => block("op_equals", { A: 1, B: 2 });
  const gate = (GATE) => [[no, no], [no, yes], [yes, no], [yes, yes]].map(([a, b]) => Number(say("op_gate", { A: a(), B: b() }, { GATE }))).join("");
  assert.deepEqual(["xor", "nand", "nor", "xnor"].map(gate), ["0110", "1110", "1000", "1001"]);
  assert.deepEqual([say("op_tobase", { A: 255 }, { FN: "16" }), say("op_frombase", { A: "-FF" }, { FN: "16" }), say("op_quotient", { A: -7, B: 2 }), say("op_physical", {}, { FN: "light_speed" })], ["FF", -255, -4, 299792458]);
  assert.match(heard(block("op_frombase", { A: "9" }, { FN: "8" }))[1][0].text, /算不出数/);
});
test("saying until the bubble is pressed, and nothing else", () => {
  const vm = make([stack(block("event_click"), block("looks_sayuntilclick", { TEXT: "hi" }), block("motion_setx", { X: 9 }))]), a = vm.sprite("A");
  vm.mouseDown(); vm.clickSprite(a); run(vm, 5); assert.equal(a.bubble, "hi"); assert.equal(a.x, 0);
  vm.mouseUp(); vm.mouseDown(); vm.tick(); assert.equal(a.bubble, "hi", "a press elsewhere");
  assert.equal(vm.clickBubble(a), true); vm.tick(); assert.equal(a.bubble, null); assert.equal(a.x, 9); assert.equal(vm.clickBubble(a), false);
  const w = make([flag(block("looks_say", { TEXT: "hi" }))]); w.greenFlag(); w.tick(); assert.equal(w.clickBubble(w.sprite("A")), false, "nobody waits for it");
  const none = make([flag(block("looks_sayuntilclick", { TEXT: "" }), block("motion_setx", { X: 9 }))]); none.greenFlag(); run(none, 2); assert.equal(none.sprite("A").x, 9);
});
test("costume by name or number, facing and touching a place, the camera to a sprite, one sound stopped", () => {
  const costumes = [{ id: "c1", name: "one" }, { id: "c2", name: "two" }];
  const wear = (COSTUME) => { const vm = make([flag(block("looks_costumeby", { COSTUME }))], [], [], undefined, { costumes }); vm.greenFlag(); vm.tick(); return vm.sprite("A").costumeId; };
  assert.deepEqual([wear("two"), wear(2), wear(3), wear(0), wear("nobody")], ["c2", "c2", "c1", "c2", "c1"]);
  const vm = make([flag(block("motion_pointxy", { X: 10, Y: 10 }), block("camera_gototarget", {}, { TARGET: "B" }))]); vm.greenFlag(); vm.tick();
  near(vm.sprite("A").direction, 45); assert.equal(vm.cameraOf(vm.sprite("A")).x, 150);
  assert.deepEqual([40, 60].map((X) => vm.report("A", block("sensing_touchingxy", { X, Y: 0 }))), [true, false]);
  const [loud, played] = withSound([flag(playIt(sound("s1")), playIt(sound("s2")), block("sound_stop", { SOUND: sound("s1") }))]); loud.greenFlag(); run(loud, 2);
  assert.deepEqual(played.map((v) => [v.id, v.stopped]), [["s1", true], ["s2", false]]);
});
test("each button of the mouse, and a gamepad: once when pressed, held for as long as it is", () => {
  const add = (type, BUTTON, DX) => stack(block(type, {}, BUTTON ? { BUTTON } : {}), block("motion_changex", { DX }));
  const vm = make([add("event_click", null, 1), add("event_clickbutton", "left", 10), add("event_clickbutton", "right", 100)]), a = vm.sprite("A");
  vm.clickSprite(a); vm.tick(); assert.equal(a.x, 11); vm.clickSprite(a, "right"); vm.tick(); assert.equal(a.x, 111);
  const pad = make([add("event_pad", "a", 1), add("event_pad", "any", 10)]), b = pad.sprite("A"), is = (...held) => pad.padIs({ held: new Set(held), sticks: { leftx: 0.5 } }), down = () => pad.report("A", block("sensing_pad", {}, { BUTTON: "a" }));
  is("a"); pad.tick(); is("a"); pad.tick(); assert.equal(b.x, 11); assert.equal(down(), true); is("b"); pad.tick(); assert.equal(b.x, 21); assert.equal(down(), false);
  is("a"); is(); assert.equal(down(), true, "shorter than a frame"); pad.tick(); assert.equal(down(), false);
  assert.equal(pad.report("A", block("sensing_axis", {}, { AXIS: "leftx" })), 0.5);
});
test("a file with a sum: its letters need an index each; one whose sum is gone is let in", () => {
  const known = new Set(["op_sum", "op_product", "op_index", "la_number"]);
  const text = (...blocks) => writeProject({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, messagesShown: true, collisionCategories: [{ id: "k", name: "k" }], costumes: ["c1", "c2"].map((id) => ({ id, name: id, image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 3, shapes: [] })), sounds, ...oneScene(sprite("A", 0, blocks), sprite("B", 0, [])), variables: [], messages });
  const s = big("op_sum", "x", 1, 3, letter("x"));
  const lost = letter("gone");
  assert.deepEqual(parseProject(text(s, lost), known).sprites[0].scripts.blocks, [s, lost]);
  assert.throws(() => parseProject(text({ ...s, extraState: undefined }), known), /without an index/); assert.throws(() => parseProject(text(block("op_index")), known), /without an index/);
  assert.throws(() => parseProject(text({ ...s, fields: { INDEX: " " } }), known), /spaces round its name/);
  const nameless = (number) => text({ ...s, fields: { INDEX: "" }, extraState: { ...s.extraState, number } });
  assert.equal(parseProject(nameless(13), known).sprites[0].scripts.blocks[0].extraState.number, 13);
  for (const n of [undefined, 0, 1.5, "1"]) assert.throws(() => parseProject(nameless(n), known), /either a name or a number/);
  assert.throws(() => parseProject(text({ ...s, extraState: { ...s.extraState, number: 1 } }), known), /either a name or a number/);
});
test("a file with a formula: each of its lines has a name, and nothing is in a line it does not have", () => {
  const known = new Set(["op_subs", "op_index", "la_number"]);
  const read = (b) => parseProject(writeProject({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, messagesShown: true, collisionCategories: [{ id: "k", name: "k" }], costumes: ["c1", "c2"].map((id) => ({ id, name: id, image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 3, shapes: [] })), sounds, ...oneScene(sprite("A", 0, [b]), sprite("B", 0, [])), variables: [], messages }), known).sprites[0].scripts.blocks;
  const f = formula(letter("a"), ["a", "x", 1]);
  assert.deepEqual(read(f), [f]); { const plain = formula(1); assert.deepEqual(read(plain), [plain]); }
  assert.throws(() => read({ ...f, fields: { NAME_a: " " } }), /without a name/); assert.throws(() => read({ ...f, extraState: { where: ["a", "a"] } }), /each of them once/); assert.throws(() => read({ ...f, extraState: undefined }), /a line it does not have/);
});
test("a loop in the file says what a round takes, and how many of those; nothing else is read", () => {
  const known = new Set(["control_forever", "la_number"]);
  const read = (b) => parseProject(writeProject({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, messagesShown: true, collisionCategories: [{ id: "k", name: "k" }], costumes: ["c1", "c2"].map((id) => ({ id, name: id, image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 3, shapes: [] })), sounds, ...oneScene(sprite("A", 0, [b]), sprite("B", 0, [])), variables: [], messages }), known).sprites[0].scripts.blocks;
  const loop = block("control_forever"), EVERY = block("control_forever", { EVERY: 4 }).inputs.EVERY;
  for (const PACE of ["frames", "beats"]) { const b = { ...loop, fields: { PACE }, inputs: { EVERY } }; assert.deepEqual(read(b), [b]); assert.throws(() => read({ ...b, inputs: {} }), /every how many/); }
  for (const PACE of ["frame", "beat", "none"]) { const one = { ...loop, fields: { PACE }, inputs: {} }; assert.deepEqual(read(one), [one]); assert.throws(() => read({ ...one, inputs: { EVERY } }), /counts nothing/); }
  for (const fields of [{}, { PACE: "second" }]) assert.throws(() => read({ ...loop, fields }), /what a round of it takes/);
});
test("a block to the right of another runs like one under it, and the file keeps it there", () => {
  const right = (b) => ({ ...b, extraState: { sameLine: true } }), known = new Set(["event_onstage", "data_changecell", "data_get", "la_number", "data_importboard"]);
  const text = (own) => { const blocks = [...own, imported]; return writeProject({ format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: 120, messagesShown: true, collisionCategories: [{ id: "k", name: "k" }], costumes: ["c1", "c2"].map((id) => ({ id, name: id, image: "data:image/png;base64,AAAA", pixelated: true, unitsPerPixel: 3, shapes: [] })), sounds, ...oneScene(sprite("A", 0, blocks), sprite("B", 0, [])), variables: [v1], messages }); };
  const script = flag(change(1), right(change(2)), change(4));
  const vm = make([flag(...[1, 2].map((n) => block("motion_changex", { DX: n })).map((q, i) => (i ? right(q) : q)), block("motion_changex", { DX: 4 }))]); vm.greenFlag(); vm.tick(); assert.equal(vm.sprite("A").x, 7);
  assert.deepEqual(parseProject(text([script]), known).sprites[0].scripts.blocks, [script, imported]);
  assert.throws(() => parseProject(text([flag({ ...change(1), extraState: { sameLine: 1 } })]), known), /sameLine is not true/);
  // a block written on several lines: the same, and the file says before which parameters
  const go = { ...block("motion_goto", { X: 3, Y: 4 }), extraState: { breaks: ["Y"] } }, some = new Set([...known, "motion_goto"]);
  const lines = flag(go), two = make([lines]); two.greenFlag(); two.tick(); assert.deepEqual([two.sprite("A").x, two.sprite("A").y], [3, 4]);
  assert.deepEqual(parseProject(text([lines]), some).sprites[0].scripts.blocks, [lines, imported]);
  for (const breaks of ["Y", [], [1], ["Y", "Y"]]) assert.throws(() => parseProject(text([flag({ ...go, extraState: { breaks } })]), some), /breaks are not names/);
  // to the right of a head = in its mouth
  const x = (n) => block("motion_changex", { DX: n }), loop = { ...block("control_repeat", { TIMES: 2 }) };
  loop.inputs.DO = { block: { ...right(x(1)), next: { block: right(x(2)) } } };
  const turns = make([flag(loop, x(10))]); turns.greenFlag(); run(turns, 5); assert.equal(turns.sprite("A").x, 16);
});

test("a number that is said, as on a Casio 991", () => {
  const vm = make([flag(block("looks_say", { TEXT: 1.380649e-23 }))]);
  vm.greenFlag(); run(vm, 2);
  assert.equal(vm.sprites.find((s) => s.id === "A").bubble, "1.380649×10⁻²³");
  for (const [v, text] of [[0.12389120743891263e-23, "1.238912074×10⁻²⁴"], [-1 / 300, "-3.333333333×10⁻³"], [6.02214076e23, "6.02214076×10²³"], [1e10, "1×10¹⁰"], [9999999999, "9999999999"],
    [0, "0"], [0.01, "0.01"], [0.00999999999999, "0.01"], [1 / 3, "0.3333333333"], [0.1 + 0.2, "0.3"], [2 + 2 ** -51, "2"], [299792458.125, "299792458.1"], [2.5, "2.5"], [7, "7"], [-7, "-7"], [Infinity, "Infinity"], ["0.001", "0.001"]]) assert.equal(textOf(v), text);
});

test("+ is for numbers: words count as 0 and it is said; NaN goes on, and no comparison with it holds but ≠", () => {
  const nan = () => op("divide", 0, 0);
  const told = (b) => { const [y, w] = heard(b); return [y, w.length]; };
  assert.deepEqual(told(op("add", "abc", 1)), [1, 1]); assert.deepEqual(told(op("add", "2", "3")), [5, 0]);
  for (const b of [nan(), op("add", nan(), 1), block("op_round", { A: nan() }), block("op_fn2", { A: 0, B: nan() }, { FN: "step" }), block("op_format", { SLOT_x: nan() }, { TEMPLATE: "{x:.1f}" })]) { const [y, w] = heard(b); assert.equal(String(y), "NaN"); assert.equal(w.length, 1); }
  for (const [type, yes] of [["equals", false], ["gt", false], ["lt", false], ["ge", false], ["le", false], ["approx", false], ["ne", true]]) for (const other of [5, nan(), "abc"]) assert.equal(heard(op(type, nan(), other))[0], yes, type);
  assert.equal(heard(op("approx", op("add", 0.1, 0.2), 0.3))[0], true);
});
test("random: whole numbers want whole ends, and say so; fractions take any", () => {
  const roll = (type, A, B, r) => make([], [], [], () => r).report("A", block(type, { A, B }));
  assert.equal(roll("op_randomreal", 0, 1e-7, 0.5), 5e-8); assert.equal(roll("op_randomreal", 0, 2, 0.75), 1.5); assert.equal(roll("op_randomint", 6, 1, 0), 1);
  const [y, told] = heard(block("op_randomint", { A: 0, B: 1.5 })); assert.ok(Number.isNaN(y)); assert.match(told[0].text, /整数/);
});
test("a number that is put into text is written like one that is said; a format of its own has all the digits", () => {
  const k = 1.380649e-23;
  assert.equal(heard(op("join", "k=", k))[0], "k=1.380649×10⁻²³"); assert.equal(heard(op("join", 1 / 3, ""))[0], "0.3333333333");
  const fill = (TEMPLATE, x) => heard(block("op_format", { SLOT_x: x }, { TEMPLATE }))[0];
  assert.equal(fill("{x}", k), "1.380649×10⁻²³"); assert.equal(fill("{x:,}", 12345678901), "12,345,678,901"); assert.equal(fill("{x:.12f}", 1 / 3), "0.333333333333");
});

test("= is == of Julia: words are no numbers, capitals count, true is 1", () => {
  const same = (A, B) => { const yes = heard(op("equals", A, B))[0]; assert.equal(heard(op("equals", B, A))[0], yes); assert.equal(heard(op("ne", A, B))[0], !yes); return yes; };
  const words = (w) => op("join", w, ""), yes = () => op("gt", 2, 1);
  assert.equal(same("50", 50), true); assert.equal(same(words("50"), 50), false); assert.equal(same(words("50"), words("50")), true); assert.equal(same(words("A"), words("a")), false);
  assert.equal(same(yes(), 1), true); assert.equal(same(yes(), "true"), false); assert.equal(same("", 0), false); assert.equal(same("", ""), true); assert.equal(same("007", 7), false);
  assert.equal(same(block("op_choose", { COND: yes(), A: "1", B: "2" }), 1), true);
});

test("what does something with a number says so when it gets words, which slot, and goes on with 0", () => {
  const does = (b, look = (s) => s.x) => { const vm = make([flag(b)]), told = []; listen(vm, told); vm.greenFlag(); run(vm, 3); return [look(vm.sprite("A")), ...told]; };
  const [x, first, ...more] = does(block("motion_move", { STEPS: "abc" })); assert.equal(x, 0); assert.match(first, /第 1 个槽 接到的是文字“abc”/); assert.deepEqual(more, []);
  assert.match(does(block("motion_goto", { X: 5, Y: "abc" }))[1], /第 2 个槽/); assert.match(does(block("control_wait", { SECS: "" }))[1], /第 1 个槽 接到的是空的/);
  assert.match(does(block("looks_sayfor", { TEXT: "a", SECS: "abc" }))[1], /第 2 个槽/); assert.deepEqual(does(block("looks_say", { TEXT: "abc" }), (s) => s.bubble), ["abc"]);
  assert.deepEqual(does(block("motion_move", { STEPS: " 7 " })), [7]); assert.deepEqual(does(block("motion_move", { STEPS: block("op_equals", { A: 1, B: 1 }) })), [1]);
  const vm = make([]), told = []; listen(vm, told);
  assert.equal(vm.report("A", block("op_part", { A: "hello", B: "abc" }, { SIDE: "first" })), ""); assert.match(told[0], /第 2 个槽/);
});

test("nothing goes wrong without a word: what could not be done, and what was taken for another number", () => {
  const inf = () => block("op_divide", { A: 1, B: 0 }), loud = { play: () => null };
  const why = (b, look = (s) => s.x, ticks = 3) => { const vm = make([flag(b)], [], [], undefined, {}, loud), told = []; listen(vm, told, (w) => w.why); vm.greenFlag(); run(vm, ticks); return [look(vm.sprite("A"), vm), ...told]; };
  const go = () => block("motion_changex", { DX: 1 }), costume = (s) => s.costumeId;
  assert.deepEqual(why(block("motion_goto", { X: inf(), Y: 5 }), (s) => [s.x, s.y]), [[0, 0], "infinite"]); assert.deepEqual(why(block("motion_point", { DIRECTION: inf() }), (s) => s.direction), [90, "infinite"]);
  assert.deepEqual(why(block("control_cloneabsolute", { X: inf(), Y: 0 }, { TARGET: "_self_" }), (s, vm) => count(vm)), [2, "infinite"]);
  assert.deepEqual(why(stack(block("control_wait", { SECS: inf() }), go())), [0, "forever"]); assert.deepEqual(why(stack(block("control_wait", { SECS: -1 }), go())), [1, "as SECS"]);
  for (const [n, rounds, ...w] of [[2.5, 3, "as TIMES"], [-1, 0, "as TIMES"], [2, 2], [2.9999999999999996, 3]]) assert.deepEqual(why(block("control_repeat", { TIMES: n, DO: go() }), undefined, 9), [rounds, ...w]);
  for (const [n, is, ...w] of [[2, "c2"], [3, "c1"], [0, "c2"], [1.9, "c1", "as COSTUME"], ["2abc", "c1", "name"], ["2", "c2"], [block("op_divide", { A: 0, B: 0 }), "c1", "result", "name"]]) assert.deepEqual(why(block("looks_costumeby", { COSTUME: n }), costume), [is, ...w]);
  for (const b of [block("sound_play", { SOUND: "nope" }), block("sound_stop", { SOUND: "nope" }), block("event_broadcast", { MESSAGE: "nope" })]) assert.deepEqual(why(b), [0, "name"]);
  assert.deepEqual(why(block("sound_play", { SOUND: "pop" })), [0, "silent"]); assert.deepEqual(why(block("event_broadcast", { MESSAGE: "go" })), [0]);
  for (const t of ["motion_gototarget", "motion_pointtowards", "control_clone", "camera_gototarget", "camera_follow", "scene_enter"]) assert.deepEqual(why(block(t, {}, { TARGET: "-" })), [0, "nobody"], t);
  assert.deepEqual(why(block("camera_follow", {}, { TARGET: MENU.none })), [0]);
  assert.deepEqual(why(block("control_if", { COND: block("op_join", { A: "假", B: "" }), DO: go() })), [1, "condition"]); assert.deepEqual(why(block("control_if", { COND: 1, DO: go() })), [1]);
});
test("what has no result says why", () => {
  const said = (b, value, text) => { const vm = make([]), told = []; listen(vm, told); assert.deepEqual(vm.report("A", b), value); assert.equal(told.length, text ? 1 : 0); if (text) assert.match(told[0], text); };
  said(block("op_fn2", { A: 4, B: 1.5 }, { FN: "gcd" }), NaN, /第 2 个槽 要整数/); said(block("op_factorial", { A: -1 }, { FN: "single" }), NaN, /算不出数/); said(block("op_frombase", { A: "zz" }, { FN: "16" }), NaN, /不是 16 进制/);
  said(block("op_fn3", { A: 5, B: 10, C: 0 }, { FN: "clamp" }), 0, /下限比上限大/); said(block("op_approx", { A: block("op_join", { A: "1", B: "" }), B: 1 }), false, /只比两个数/); said(block("op_approx", { A: "1", B: 1 }), true);
  said(block("op_substring", { A: "hello", B: 0, C: 2 }), "he", /当 1 算/); said(block("op_part", { A: "hello", B: 99 }, { SIDE: "first" }), "hello"); said(block("op_substring", { A: "hello", B: 3, C: 1 }), "");
});

test("the stage of the project is what the camera sees: its edge, and a random place on it", () => {
  const at = (stage, x) => { const vm = make([], [], [], () => 1, { stage }); vm.sprite("A").x = x; return vm; };
  const edge = (stage, x) => { const vm = at(stage, x), b = bounds(vm.sprite("A"), vm.mask(vm.sprite("A"))); return touchesEdge(b, view(vm.cameraOf(vm.sprite("A")), vm.stage)); };
  assert.equal(edge(undefined, 260), true); assert.equal(edge({ width: 640, height: 360 }, 260), false); assert.equal(edge({ width: 640, height: 360 }, 330), true);
  assert.deepEqual([filmSize({ width: 480, height: 360 }), filmSize({ width: 640, height: 360 }), filmSize({ width: 360, height: 640 }), filmSize({ width: 1920, height: 1080 }), filmSize({ width: 333, height: 100 })],
    [[960, 720], [1280, 720], [720, 1280], [1280, 720], [1280, 384]].map(([width, height]) => ({ width, height })));
  assert.deepEqual([gifSize({ width: 480, height: 360 }), gifSize({ width: 640, height: 360 })], [{ width: 480, height: 360 }, { width: 480, height: 270 }]);
});

test("what a variable was said to hold keeps nothing out: what does not belong is said", () => {
  const set = (holds, value) => {
    const vm = make([flag(block("data_setcell", { CELL: get(), VALUE: value }))], [], [{ ...v1, ...(holds ? { holds } : {}) }]), told = [];
    listen(vm, told, (w) => w.why); vm.greenFlag(); run(vm, 2);
    return [vm.valueOf(vm.variables.get("v1")), ...told];
  };
  const words = (TEXT) => block("la_text", {}, { TEXT }), joined = (a) => block("op_join", { A: words(a), B: words("") }), yes = block("op_equals", { A: 1, B: 1 });
  assert.deepEqual(set("number", words("猫")), ["猫", "holds"]); assert.deepEqual(set("number", joined("12")), ["12"]); assert.deepEqual(set("number", yes), [true]);
  assert.deepEqual(set("boolean", joined("true")), ["true", "holds"]); assert.deepEqual(set("boolean", yes), [true]);
  assert.deepEqual(set("text", 5), [5]); assert.deepEqual(set(undefined, words("猫")), ["猫"]);
});

test("a sound that loops goes on when it is looped again, and stops when it is told to", () => {
  const loop = block("sound_playloop", { SOUND: sound("s1") });
  const [vm, played] = withSound([flag(loop, block("control_wait", { SECS: 0.1 }), { ...loop, id: "again", next: undefined }, block("control_wait", { SECS: 0.1 }), block("sound_stop", { SOUND: sound("s1") }))]);
  vm.greenFlag(); run(vm, 5);
  assert.deepEqual(played.map((v) => [v.id, v.loop, v.stopped]), [["s1", true, false]]);
  run(vm, 5); assert.equal(played[0].stopped, true); assert.equal(played.length, 1);
  vm.greenFlag(); vm.tick(); vm.stopAll(); assert.equal(played[1].stopped, true);
});

test("a pitch for this time only: several at once, the sprite's own underneath, all stopped by name", () => {
  const at = (n) => block("sound_playpitch", { SOUND: sound("s1"), PITCH: n });
  const [vm, played] = withSound([flag(at(20), at(40), playIt(sound("s1")), block("sound_seteffect", { VALUE: 10 }, { EFFECT: "pitch" }), block("control_wait", { SECS: 0.1 }), at(40), block("sound_stop", { SOUND: sound("s1") }))]);
  vm.greenFlag(); run(vm, 3);
  assert.deepEqual(played.map((v) => v.tone[1]), [30, 50, 10]); assert.ok(played.every((v) => !v.stopped));
  run(vm, 5); assert.equal(played.length, 4); assert.equal(played[3].tone[1], 50); assert.ok(played.every((v) => v.stopped));
});

test("a note: the sound as it was made at 60, a semitone for each one up or down", () => {
  const at = (n) => block("sound_playnote", { SOUND: sound("s1"), NOTE: n }), menu = (NOTE) => block("la_note", {}, { NOTE });
  const [vm, played] = withSound([flag(at(menu("60")), at(menu("72")), at(48), at(61.5), at(200))]);
  const said = []; listen(vm, said); vm.greenFlag(); run(vm, 1);
  assert.deepEqual(played.map((v) => v.tone[1]), [0, 120, -120, 15, 360]); assert.equal(said.length, 1, "200 is taken as 96, and that is said");
});

/** In which frames v1 changes. */
const framesOf = (body, more = {}, long = 400) => {
  const vm = make([flag(...body)], [], [v1], undefined, more), at = []; vm.greenFlag();
  for (let f = 1, was = 0; f <= long; f++) { vm.tick(); const now = vm.variables.get("v1").value; if (now !== was) at.push(f); was = now; }
  return at;
};
const each = (unit, EVERY, type, inputs) => (EVERY === 1 || unit === "none" ? block(type, inputs, { PACE: unit }) : block(type, { EVERY, ...inputs }, { PACE: `${unit}s` })), again = (PACE, EVERY, TIMES, ...body) => each(PACE, EVERY, "control_repeat", { TIMES, DO: stack(...body) });
const beats = (n) => block("control_waitbeats", { BEATS: n }), waitFrames = (n) => block("control_waitframes", { FRAMES: n });

test("a round of a loop takes what it says, and what is waited for inside is a part of it", () => {
  const nine = Array.from({ length: 9 }, (_, i) => i);
  assert.deepEqual(framesOf([again("frame", 1, 3, again("frame", 1, 3, change(1)))]), nine.map((i) => 1 + i), "three times three frames are nine");
  assert.deepEqual(framesOf([again("beat", 1, 3, again("beat", 1, 3, change(1)))]), nine.map((i) => 1 + i * 15), "and nine beats");
  assert.deepEqual(framesOf([again("frame", 4, 3, change(1), waitFrames(1), change(1))]), [1, 2, 5, 6, 9, 10]);
  assert.deepEqual(framesOf([again("frame", 2, 3, change(1), waitFrames(5))]), [1, 6, 11], "one that takes longer has no frame on top");
  assert.deepEqual(framesOf([each("none", 1, "control_repeat", { TIMES: 100, DO: change(1) })]), [1]);
  assert.deepEqual(framesOf([again("beat", 1, 3, beats(0.5), change(1))]), [9, 24, 39], "after half a beat, every beat");
  assert.deepEqual(framesOf([waitFrames(20), again("beat", 1, 3, change(1))]), [31, 46, 61], "from the middle of a beat it waits for the next");
  assert.deepEqual(framesOf([again("beat", 1, 3, change(1), waitFrames(20))]), [1, 31, 61], "a beat that was missed is not made up for");
  assert.deepEqual(framesOf([each("beat", 1, "control_while", { COND: block("op_lt", { A: get(), B: 2 }), DO: change(1) }), change(1)]), [1, 16, 31]);
  assert.deepEqual(framesOf([waitFrames(3), again("beat", 4, 0, change(1)), change(1)]), [4], "no round, no waiting");
});

test("how many it takes: nonsense is one frame, or next to no beats, and is told", () => {
  for (const [pace, every] of [["frame", 0], ["frame", -3], ["beat", 0], ["beat", -1]]) {
    const vm = make([flag(again(pace, every, 5, change(1)))], [], [v1]), told = []; listen(vm, told);
    vm.greenFlag(); run(vm, 3); assert.equal(vm.variables.get("v1").value, 3, "a round a frame, and no more"); assert.equal(told.length, 1);
  }
  const forever = make([flag(again("beat", block("op_divide", { A: 1, B: 0 }), 5, change(1)))], [], [v1]); forever.greenFlag(); run(forever, 90); assert.equal(forever.variables.get("v1").value, 1);
});

test("beats do not drift: neither the ends of frames nor loops add anything", () => {
  const even = (at, step) => at.forEach((f, i) => assert.ok(Math.abs(f - at[0] - i * step) < 1, `${at}`));
  for (const beatsPerMinute of [120, 97, 133.7]) for (const body of [[again("none", 1, 0), again("beat", 0.5, 16, change(1))], [again("frame", 1, 16, change(1), beats(0.25), beats(0.25))]]) {
    const at = framesOf(body, { beatsPerMinute }); assert.equal(at.length, 16); even(at, 900 / beatsPerMinute);
  }
  const loops = framesOf([again("none", 1, 3, again("none", 1, 3, change(1), beats(0.5)))]), plain = framesOf(Array.from({ length: 9 }, () => [change(1), beats(0.5)]).flat());
  assert.deepEqual(loops, plain);
  const late = framesOf([beats(1), block("control_wait", { SECS: 1 }), change(1), beats(1), change(1)]); assert.equal(late[1] - late[0], 15, "after something else that took long it is counted from there");
});

test("the tempo is that of everything and only the director's to change, within bounds; the beat goes on without a jump; both start over", () => {
  const tempo = (n) => block("control_settempo", { TEMPO: n }), vm = make([flag(waitFrames(400))], [], [], undefined, { beatsPerMinute: 60 }), told = []; listen(vm, told);
  const director = vm.sprites.find((s) => s.kind === "app").id, now = () => [vm.report("A", block("control_tempo")), vm.report("B", block("control_beat"))];
  assert.deepEqual(now(), [60, 1]); run(vm, 50); assert.deepEqual(now(), [60, 1], "nothing runs: it stands still");
  vm.greenFlag(); run(vm, 30); assert.deepEqual(now(), [60, 1]); run(vm); assert.deepEqual(now(), [60, 2]);
  vm.runLoose("A", tempo(90)); run(vm); assert.equal(now()[0], 60); assert.match(told[0], /导演/);
  vm.runLoose(director, tempo(9000)); run(vm); assert.deepEqual(now(), [500, 2]); run(vm, 3); assert.deepEqual(now(), [500, 2]); run(vm); assert.deepEqual(now(), [500, 3]);
  vm.runLoose(director, tempo(0)); run(vm); assert.equal(now()[0], 20); assert.equal(told.length, 3);
  vm.stopAll(); assert.deepEqual(now(), [60, 1]);
});

test("gamepads shake as hard and as long as they can, and stop with everything", () => {
  const told = [], speaker = { play: () => null, rumble: (...x) => told.push(x) };
  const vm = make([flag(block("sound_rumble", { STRENGTH: 50, SECS: 0.2 }), block("sound_rumble", { STRENGTH: 300, SECS: 9 }))], [], [], undefined, {}, speaker);
  vm.greenFlag(); told.length = 0; vm.tick(); vm.stopAll();
  assert.deepEqual(told, [[0.5, 0.2], [1, 5], [0, 0]]);
});

test("how far to another sprite", () => {
  const vm = make([], []), far = (to) => vm.report("A", block("motion_distance", {}, { TARGET: to }));
  vm.sprite("B").y = 200; assert.equal(far("B"), 250); assert.equal(far("A"), 0);
  vm.mouse.x = 3; vm.mouse.y = 4; assert.equal(far(MENU.mouse), 5); assert.ok(Number.isNaN(far("nobody")));
  assert.equal(vm.report("A", block("motion_distancexy", { X: 30, Y: -40 })), 50);
  // the menu on it; the direction is the one it has when it points there
  const reads = (type, READ, fields, inputs = {}) => vm.report("A", block(type, inputs, { ...fields, READ })), of = (READ) => reads("motion_distance", READ, { TARGET: "B" });
  assert.deepEqual([of("distance"), of("dx"), of("dy")], [250, 150, 200]); vm.runLoose("A", block("motion_pointtowards", {}, { TARGET: "B" })); vm.tick(); assert.equal(of("direction"), vm.sprite("A").direction);
  assert.deepEqual([[0, 5], [5, 0], [0, -5], [-5, 0]].map(([X, Y]) => reads("motion_distancexy", "direction", {}, { X, Y })), [0, 90, 180, -90]);
  assert.equal(reads("motion_distancexy", "direction", {}, { X: 0, Y: 0 }), vm.sprite("A").direction, "there already: pointing there changes nothing"); assert.ok(Number.isNaN(reads("motion_distance", "direction", { TARGET: "nobody" })));
});

test("looks: kept within bounds, handed to clones, gone when everything stops", () => {
  const set = (how, LOOK, v) => block(`looks_${how}look`, { VALUE: v }, { LOOK });
  const vm = make([flag(set("set", "ghost", 70), set("change", "ghost", 50), set("set", "brightness", -300), set("change", "hue", -90), clone(), set("set", "ghost", 5))]);
  vm.greenFlag(); vm.tick();
  const [c, a] = vm.sprites.filter((s) => s.id === "A");
  assert.deepEqual(a.look, { ghost: 5, brightness: -100, saturation: 0, hue: 270, stretch: 0, pixelate: 0, mosaic: 0, whirl: 0, fisheye: 0 }); assert.deepEqual(c.look, { ...a.look, ghost: 100 });
  vm.stopAll(); assert.deepEqual(vm.sprite("A").look, PLAIN);
  assert.deepEqual([-100, 0, 100].map((stretch) => tallOf({ ...PLAIN, stretch })), [0.5, 1, 2]);
});

test("the whole picture: whoever asks, it is the camera of the scene; the sprites keep their own looks, and it is gone when everything stops", () => {
  const set = (how, LOOK, v) => block(`camera_${how}look`, { VALUE: v }, { LOOK }), vm = make([flag(set("set", "saturation", -300), set("change", "brightness", -40))], [flag(block("looks_setlook", { VALUE: 30 }, { LOOK: "ghost" }))]);
  vm.greenFlag(); vm.tick();
  assert.deepEqual(vm.sprite("S").look, { ...PLAIN, saturation: -100, brightness: -40 }); assert.deepEqual([vm.sprite("A").look, vm.sprite("B").look.ghost], [PLAIN, 30]);
  vm.runLoose("S", block("looks_changelook", { VALUE: 10 }, { LOOK: "brightness" })); vm.tick(); assert.equal(vm.sprite("S").look.brightness, -30);
  vm.runLoose("B", block("camera_clearlooks")); vm.tick(); assert.deepEqual([vm.sprite("S").look, vm.sprite("B").look.ghost], [PLAIN, 30]);
  vm.runLoose("A", set("set", "whirl", 90)); vm.tick(); vm.stopAll(); assert.deepEqual(vm.sprite("S").look, PLAIN);
});

test("colours: brightness is a factor, no saturation is grey, a turned hue keeps the luminance, see-through stays", () => {
  const did = (px, look) => { const d = new Uint8ClampedArray(px); recolour(d, { ...PLAIN, ...look }); return [...d]; };
  assert.deepEqual(did([100, 50, 20, 128], { brightness: 50 }), [150, 75, 30, 128]);
  assert.deepEqual(did([0, 50, 255, 128], { brightness: 200 }), [255, 255, 255, 128]); assert.deepEqual(did([0, 0, 0, 255], { brightness: 100 }), [0, 0, 0, 255]);
  assert.deepEqual(did([10, 20, 30, 255], { hue: 360 }), [10, 20, 30, 255]);
  const grey = did([200, 40, 90, 255], { saturation: -100 }); assert.ok(grey[0] === grey[1] && grey[1] === grey[2]);
  const luma = ([r, g, b]) => 0.213 * r + 0.715 * g + 0.072 * b, turned = did([120, 100, 110, 255], { hue: 90 }); assert.ok(Math.abs(luma(turned) - luma([120, 100, 110])) < 2);
  assert.notDeepEqual(turned, [120, 100, 110, 255]);
});

test("the four that move the pixels: nothing at 0, and each does what it is called", () => {
  const w = 40, h = 20, px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set([x * 6, y * 12, 0, 255], (y * w + x) * 4);
  const none = { pixelate: 0, mosaic: 0, whirl: 0, fisheye: 0 }, did = (shape, from = px) => reshape(from, w, h, { ...none, ...shape }, 1), at = (d, x, y) => [...d.slice((y * w + x) * 4, (y * w + x) * 4 + 4)];
  assert.deepEqual([...did({})], [...px]);
  const colours = (d) => new Set(Array.from({ length: w * h }, (_, i) => String(at(d, i % w, Math.floor(i / w))))).size;
  assert.ok(colours(did({ pixelate: 100 })) <= 15); assert.equal(colours(did({ pixelate: 1e9 })), 1);
  const four = did({ mosaic: 10 }); assert.deepEqual(at(four, 3, 4), at(four, 23, 14)); assert.notDeepEqual(at(four, 3, 4), at(four, 13, 4));
  assert.equal(did({ mosaic: 1e6 }).length, px.length);
  const round = did({ whirl: 180 }); assert.deepEqual(at(round, 0, 0), at(px, 0, 0)); assert.ok(at(round, 21, 10)[0] < at(round, 18, 10)[0], "the middle is upside down");
  const swollen = did({ fisheye: 100 }), shrunk = did({ fisheye: -50 }); assert.ok(at(swollen, 30, 10)[0] < at(px, 30, 10)[0]); assert.ok(at(shrunk, 30, 10)[0] > at(px, 30, 10)[0]);
  const half = new Uint8ClampedArray(px.length); half.set([255, 0, 0, 255], 0);
  assert.deepEqual(at(did({ pixelate: 1e9 }, half), 5, 5).slice(0, 3), [255, 0, 0], "what is not there to see has no colour");
});

test("a camera zoomed and turned: there and back, the pointer, the edge and a random place are those of what is seen", () => {
  const c = { x: 30, y: -20, zoom: 250, angle: 37 }, p = fromScreen(c, toScreen(c, { x: 5, y: 9 })); near(p.x, 5); near(p.y, 9);
  const right = toScreen({ x: 0, y: 0, zoom: 200, angle: 90 }, { x: 0, y: 10 }); near(right.x, -20); near(right.y, 0); // the camera turned right: what was up is on the left
  const vm = make([], [], [], () => 0.75), a = vm.sprite("A"), camera = vm.cameraOf(a), touches = (TARGET) => vm.report("A", block("sensing_touching", {}, { TARGET }));
  Object.assign(camera, { zoom: 200, angle: 90 }); Object.assign(vm.mouse, { x: -200, y: 0 });
  near(vm.pointerOf(a).x, 0); near(vm.pointerOf(a).y, 100);
  vm.place(a, 0, 100); assert.equal(vm.spriteUnderPointer().id, "A"); assert.equal(touches("_mouse_"), true);
  // 480 x 360, twice as big: up to 120 to its sides, which are now up and down in the scene; half of her is 48
  vm.place(a, 0, 71); assert.equal(touches("_edge_"), false); vm.place(a, 0, 73); assert.equal(touches("_edge_"), true);
  vm.place(a, 41, 0); assert.equal(touches("_edge_"), false); vm.place(a, 43, 0); assert.equal(touches("_edge_"), true);
  vm.runLoose("A", block("motion_gototarget", {}, { TARGET: "_random_" })); vm.tick();
  const { x, y } = toScreen(camera, a); assert.ok(Math.abs(x) <= 240 && Math.abs(y) <= 180);
});
test("the blocks of the camera: percent, never 0, degrees that go round, and what is no number changes nothing", () => {
  const does = (type, VALUE) => block(`camera_${type}`, { VALUE }), told = (...blocks) => { const vm = make([flag(...blocks)]); vm.greenFlag(); vm.tick(); return [vm.report("A", block("camera_zoom")), vm.report("A", block("camera_angle"))]; };
  assert.deepEqual(told(), [100, 0]); assert.deepEqual(told(does("setzoom", 200), does("changezoom", -50), does("setangle", 350), does("changeangle", 20)), [150, 10]);
  assert.deepEqual(told(does("setzoom", -5)), [1, 0]); assert.deepEqual(told(does("setzoom", 80), does("setzoom", "abc")).slice(1), [0]);
});
test("to the screen and back under a camera that is zoomed and turned: seen the same all along", () => {
  const vm = make([], []), a = vm.sprite("A"), b = vm.sprite("B"), go = (WITH) => { vm.runLoose("A", block("motion_goeswith", {}, { WITH })); vm.tick(); };
  Object.assign(vm.cameraOf(a), { x: 40, y: 10, zoom: 200, angle: 30 }); Object.assign(a, { x: 60, y: 25, direction: 120, rotationStyle: "all" });
  const corners = () => { const s = vm.onScreen(a); return [[0, 0], [32, 0], [0, 32]].flatMap(([u, v]) => { const p = toStage(s, vm.mask(a), u, v); return [p.x, p.y]; }); };
  const before = corners(); go("screen"); corners().forEach((v, i) => near(v, before[i])); assert.deepEqual([a.size, a.direction], [200, 90]);
  // both of them are touched as they are seen: b is under her, twice as big and turned
  const p = fromScreen(vm.cameraOf(a), a); vm.place(b, p.x, p.y); const on = (who, TARGET) => vm.report(who, block("sensing_touching", {}, { TARGET }));
  assert.deepEqual([on("A", "B"), on("B", "A")], [true, true]); vm.place(b, p.x + 130, p.y); assert.deepEqual([on("A", "B"), on("B", "A")], [false, false]);
  go("scene"); corners().forEach((v, i) => near(v, before[i])); near(a.size, 100); near(a.direction, 120);
});
test("going with the screen: seen where it was, in front, touched and pressed where it is seen, whatever the camera does", () => {
  const set = (WITH) => block("motion_goeswith", {}, { WITH });
  const vm = make([flag(set("screen"))], []), a = vm.sprite("A"), b = vm.sprite("B"), camera = vm.cameraOf(a);
  Object.assign(camera, { x: 300, y: 40 }); vm.place(a, 310, 45); vm.place(b, 310, 45);
  const near = vm.report("A", block("sensing_touching", {}, { TARGET: "B" }));
  vm.greenFlag(); vm.tick();
  assert.deepEqual([a.x, a.y, a.goesWith], [10, 5, "screen"]); assert.equal(near, true);
  assert.equal(vm.report("A", block("sensing_touching", {}, { TARGET: "B" })), true); assert.equal(vm.report("B", block("sensing_touching", {}, { TARGET: "A" })), true);
  assert.equal(vm.report("A", block("motion_distance", {}, { TARGET: "B" })), 0); assert.equal(vm.report("B", block("motion_distance", {}, { TARGET: "A" })), 0);
  assert.equal(vm.inOrder().at(-1).id, "A"); assert.equal(vm.spriteAt(310, 45).id, "A");
  camera.x = 900;
  assert.deepEqual([a.x, a.y], [10, 5]); assert.equal(vm.report("A", block("sensing_touching", {}, { TARGET: "B" })), false);
  Object.assign(vm.mouse, { x: 10, y: 5 }); assert.equal(vm.spriteUnderPointer().id, "A"); assert.equal(vm.report("A", block("sensing_mousex")), 10);
  assert.equal(vm.report("A", block("sensing_touching", {}, { TARGET: "_edge_" })), false);
});
test("going with the screen: clones do too, back in the scene it is where it is seen, and no camera follows it", () => {
  const set = (WITH) => block("motion_goeswith", {}, { WITH });
  const vm = make([flag(set("screen"), block("control_clone", {}, { TARGET: "_self_" }), block("control_clone", {}, { TARGET: "B" }), block("camera_follow", {}, { TARGET: "A" }), block("camera_goto", { X: 50, Y: 0 }), set("scene"))], []);
  vm.place(vm.sprite("A"), 20, 0); vm.cameraOf(vm.sprite("A")).x = 20;
  vm.greenFlag(); vm.tick();
  const mine = vm.sprites.find((s) => s.clone && s.id === "A"), other = vm.sprites.find((s) => s.clone && s.id === "B");
  assert.deepEqual([mine.x, mine.goesWith], [0, "screen"]); assert.deepEqual([other.x, other.goesWith], [20, "scene"]);
  assert.deepEqual([vm.sprite("A").x, vm.sprite("A").goesWith], [50, "scene"]);
  vm.tick(); assert.equal(vm.cameraOf(vm.sprite("A")).x, 50);
});

test("the file says who goes with the screen, and nobody else", () => {
  const p = JSON.parse(writeProject(parseProject(JSON.stringify(newProject())))), of = (q) => parseProject(JSON.stringify(q)).sprites[0].goesWith;
  assert.equal(of(p), undefined); p.sprites[0].goesWith = "screen"; assert.equal(of(p), "screen");
  p.sprites[0].goesWith = "scene"; assert.throws(() => of(p));
});

test("an emphasis is only to be seen, nobody waits for it, and it ends by itself", () => {
  const vm = make([flag(block("looks_emphasize", { SECS: 0.2 }, { HOW: "hop" }), change(1))], [], [v1]);
  vm.greenFlag(); vm.tick();
  const a = vm.sprite("A"); assert.equal(vm.running, false); assert.equal(vm.moving, true); assert.equal(vm.report("A", get()), 1);
  run(vm, 3); assert.deepEqual(vm.emphasisOf(a), { how: "hop", t: 0.5 }); assert.equal(emphasisAt("hop", 0.5).dy, 24); assert.equal(a.y, 0);
  run(vm, 3); assert.equal(vm.moving, false); assert.deepEqual(emphasisAt("shake", 1), { dx: 0, dy: 0, size: 1, white: 0 });
});

test("speech: in the box, on the page where it stays, thought, with a portrait; as at first when everything stops", () => {
  const way = (WAY) => block("looks_speechway", {}, { WAY }), say = (TEXT) => block("looks_say", { TEXT });
  const vm = make([flag(way("box"), block("looks_portrait", {}, { COSTUME: "c2" }), block("looks_speechcolour", {}, { WHAT: "ink", COLOUR: "#1971c2" }), block("looks_thinkfor", { TEXT: "hm", SECS: 0.1 }), way("page"), say("one"), say("two"), block("looks_sayuntilclick", { TEXT: "three" }), block("looks_newpage"), say("four"))]);
  vm.greenFlag(); vm.tick();
  const a = vm.sprite("A"), page = () => vm.pageOf(a.parent).map((l) => l.text);
  assert.deepEqual([a.bubble, a.thinks, a.speech], ["hm", true, { way: "box", portrait: "c2", ink: "#1971c2", paper: "#ffffff" }]); assert.deepEqual(page(), []);
  run(vm, 5); assert.deepEqual(page(), ["one", "two", "three"]); assert.equal(a.bubble, "three"); assert.equal(vm.clickBubble(a), true);
  vm.tick(); assert.deepEqual(page(), ["four"]); assert.equal(a.bubble, null); assert.equal(vm.running, false);
  vm.stopAll(); assert.deepEqual(page(), []); assert.equal(a.speech.way, "bubble"); assert.equal(a.speech.portrait, null);
});

test("stopwatches use game frames, cache resets per frame and cannot be started by a preview", () => {
  for (const framesPerSecond of [30, 60]) {
    const vm = make([], [], [], undefined, { framesPerSecond }), a = vm.sprite("A");
    const clock = block("control_stopwatch", { RESET: block("sensing_mousedown") }), later = block("control_stopwatch");
    const read = (b = clock) => vm.report("A", b);
    assert.equal(vm.preview(a, block("op_add", { A: clock, B: 3 })), 3);
    run(vm, 15); assert.equal(read(), 0);
    const integral = block("op_timed", { x: 1 }, { FN: "accumulate" });
    for (let i = 0; i <= framesPerSecond; i++) {
      if (i) vm.tick();
      near(read(), read(integral));
      if (i === 30) assert.equal(read(later), 0);
    }
    assert.equal(read(), 1); assert.equal(read(later), 1 - 30 / framesPerSecond);
    vm.mouseDown(); assert.equal(read(), 1); run(vm, 5); assert.equal(read(), 0);
    run(vm, framesPerSecond); assert.equal(read(), 0);
    vm.mouseUp(); run(vm, framesPerSecond); assert.equal(read(), 1);
    // Time with no tick (including a paused host) never counts.
    vm.clock = () => 999999; assert.equal(read(), 1);
    vm.tick(); vm.mouseDown(); assert.equal(vm.preview(a, clock), 0);
    vm.mouseUp(); vm.tick(); near(read(), 1 + 2 / framesPerSecond);
    vm.stopAll(); assert.equal(read(), 0);
  }
});

test("the same stopwatch has independent resets in clones", () => {
  const spawn = () => block("control_clone", {}, { TARGET: MENU.self });
  const vm = make([flag(spawn(), spawn())]); vm.greenFlag(); vm.tick();
  const [seven, eight] = vm.sprites.filter((q) => q.clone);
  const clock = block("control_stopwatch", { RESET: block("op_equals", { A: block("motion_x"), B: 7 }) });
  const pair = () => [seven, eight].map((s) => vm.report("A", clock, s));
  assert.deepEqual(pair(), [0, 0]); run(vm, 30); assert.deepEqual(pair(), [1, 1]);
  seven.x = 7; run(vm, 30); assert.deepEqual(pair(), [0, 2]);
  seven.x = 0; run(vm, 30); assert.deepEqual(pair(), [1, 3]);
});

test("random anchors stay in view and edge means beyond, not flush, on all four sides", () => {
  for (const goesWith of ["scene", "screen"]) for (const angle of [90, 37]) {
    const draws = [], vm = make([], [], [], () => draws.shift()), a = vm.sprite("A");
    Object.assign(vm.cameraOf(a), { x: 600, y: 200, angle, zoom: 200 }); a.goesWith = goesWith;
    const camera = vm.cameraFor(a), edge = block("sensing_touching", {}, { TARGET: MENU.edge });
    for (const i of [0, 0.5, 1 - 1e-10]) for (const j of [0, 0.5, 1 - 1e-10]) {
      draws.push(i, j); vm.runLoose("A", block("motion_gototarget", {}, { TARGET: MENU.random })); vm.tick();
      const p = toScreen(camera, a); near(p.x, 480 * (i - 0.5)); near(p.y, 360 * (j - 0.5));
      assert.ok(Math.abs(p.x) <= 240 && Math.abs(p.y) <= 180);
    }
    assert.equal(draws.length, 0);
    Object.assign(a, fromScreen(camera, { x: 0, y: 0 }));
    const box = bounds(vm.onScreen(a), vm.mask(a));
    for (const sign of [-1, 1]) for (const axis of ["x", "y"]) for (const delta of [-0.001, 0, 0.001]) {
      const reach = axis === "x" ? 240 - box.right : 180 - box.top;
      Object.assign(a, fromScreen(camera, { x: 0, y: 0, [axis]: sign * (reach + delta) }));
      assert.equal(vm.report("A", edge), delta > 0, [goesWith, angle, sign, axis, delta].join(" "));
    }
  }
});

test("Five seconds: two readers share one clock from the opening frame, the timeout fires once", () => {
  for (const framesPerSecond of [30, 60]) {
    const p = chase(), vm = new Vm({ ...p, framesPerSecond }, new Map());
    const read = (id) => vm.valueOf(vm.variables.get(id));
    vm.greenFlag(); vm.tick();
    assert.equal(read("time"), 0); run(vm, framesPerSecond); assert.equal(read("time"), 1);
    vm.keyDown("t"); vm.keyUp("t"); vm.tick();
    near(Number(vm.sprite(p.sprites[1].id).bubble), read("time"));
    vm.keyDown("space"); run(vm, 5); assert.equal(read("time"), 0); vm.keyUp("space");
    run(vm, framesPerSecond * 5 - 1); assert.equal(read("timeout"), 0);
    run(vm, framesPerSecond * 2 + 1); assert.equal(read("timeout"), 1); assert.equal(read("time"), 7);
    vm.keyDown("s"); vm.keyUp("s"); vm.tick(); const last = read("time");
    run(vm, framesPerSecond); assert.equal(read("time"), last);
    vm.clickSprite(vm.sprite(p.sprites[0].id)); vm.tick(); assert.equal(read("jumps"), 1);
    vm.stopAll(); vm.greenFlag(); vm.tick(); assert.equal(read("time"), 0);
  }
});

test("a loose note and an inline note preserve literal text and take no frame", () => {
  const TEXT = "太阳 {东经}\n下一行", note = () => block("debug_note", {}, { TEXT });
  const vm = make([note(), flag(note(), block("motion_setx", { X: 79 }))]);
  vm.greenFlag(); run(vm);
  assert.equal(vm.sprite("A").x, 79);
  const original = newProject();
  original.sprites[0].scripts.blocks = [note(), flag(note())];
  const saved = parseProject(writeProject(original)).sprites[0].scripts.blocks;
  assert.equal(saved[0].fields.TEXT, TEXT);
  assert.equal(saved[1].next.block.fields.TEXT, TEXT);
  original.sprites[0].scripts.blocks[0].fields.TEXT = 3;
  assert.throws(() => parseProject(writeProject(original)), /note/);
});
