// The micro:bit without one: what it says and is told, the blocks, and the way to it with one that is made up. The window and the lights on the block are in test/smoke.mjs, part "microbit". created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createMicrobitLink } from "../src/microbit-link.ts";
import { HEART, SOUNDS, heardFrom, ledsIn, ledsMessage, same, soundMessage, textMessage, toneMessage, usesMicrobit, usesMicrophone } from "../src/microbit.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { Vm } from "../src/vm.ts";

/** As it comes over the air. */
const says = ({ x = 0, y = 0, a = 0, b = 0, pins = [0, 0, 0], gesture = 0 } = {}) => { const d = new DataView(new ArrayBuffer(20)); d.setInt16(0, x); d.setInt16(2, y); [a, b, ...pins, gesture].forEach((v, i) => d.setUint8(4 + i, v)); return d; };
const now = (q) => heardFrom(says(q));
/** The same from a board with our program on it. */
const ours = ({ level = 0, loud = 0, quiet = 0, played = 0, ...q } = {}) => { const d = says(q); [0x4c, 0x41, 1, level, loud | quiet << 1, played].forEach((v, i) => d.setUint8(10 + i, v)); return heardFrom(d); };

test("what it says is read as Scratch reads it", () => {
  assert.equal(heardFrom(new DataView(new ArrayBuffer(9))), null);
  const flat = now(); assert.deepEqual([...flat.on], []); assert.ok(Object.values(flat.tilt).every((v) => Object.is(v, 0)));
  assert.deepEqual(now({ x: -304, y: 120 }).tilt, { front: -12, back: 12, left: 30, right: -30 });
  assert.deepEqual([...now({ x: -304, y: 120 }).on], ["tilt:left", "tilt:any"]);
  assert.deepEqual([...now({ y: -150 }).on], ["tilt:front", "tilt:any"]); assert.deepEqual([...now({ y: -149 }).on], ["tilt:front"], "15 after rounding for a direction, and before it for any: so it is in Scratch");
  assert.deepEqual([...now({ b: 1, pins: [0, 1, 0], gesture: 5 }).on], ["button:B", "button:any", "pin:1", "gesture:shaken", "gesture:moved"]);
  assert.equal(same(now({ x: 30 }), now({ x: 31 })), true); assert.equal(same(now({ a: 1 }), now({ b: 1 })), false); assert.equal(same(null, flat), false);
});
test("what it is told", () => {
  assert.deepEqual([...ledsMessage(HEART)], [0x82, 0b01010, 0b10101, 0b10001, 0b01010, 0b00100]);
  assert.equal(ledsIn(HEART.replace(/(.{5})/g, "$1\n")), HEART); assert.equal(ledsIn("101"), null); assert.equal(ledsIn("2".repeat(25)), null);
  const hi = textMessage("Hi"); assert.deepEqual([[...hi.bytes], hi.cut, hi.odd], [[0x81, 72, 105], false, false]); assert.ok(Math.abs(hi.seconds - 2.16) < 1e-9);
  const long = textMessage("你" + "a".repeat(30)); assert.equal(long.bytes.length, 20); assert.equal(long.bytes[1], 63); assert.deepEqual([long.cut, long.odd], [true, true]);
  assert.deepEqual([textMessage("").bytes, textMessage("").seconds], [null, 0]);
});

test("the microphone and the speaker are only there with our program", () => {
  assert.equal(now().sound, null); assert.equal(heardFrom(new DataView(new ArrayBuffer(10))).sound, null);
  const q = ours({ level: 200, loud: 1, played: 7, b: 1 }); assert.deepEqual([q.sound, [...q.on]], [{ level: 200, played: 7 }, ["button:B", "button:any", "sound:loud"]]);
  assert.equal(same(ours({ level: 1 }), ours({ level: 2 })), false); assert.equal(same(ours({ played: 1 }), ours()), false); assert.equal(same(ours(), now()), false); assert.equal(same(ours(), ours()), true);
  assert.deepEqual([...soundMessage(9, "yawn")], [0x91, 9, 9]); assert.deepEqual([...toneMessage(3, 69, 0.5)], [0x92, 3, 440 >> 8, 440 & 255, 480 >> 8, 480 & 255]); assert.equal(toneMessage(3, 127, 60).length, 6);
});
test("the page and the program in microbit/ mean the same", () => {
  const cpp = readFileSync(new URL("../microbit/source/main.cpp", import.meta.url), "utf8");
  assert.deepEqual([.../SOUNDS\[\] = \{(.*?)\}/.exec(cpp)[1].matchAll(/"(\w+)"/g)].map((m) => m[1]), [...SOUNDS]);
  const link = readFileSync(new URL("../src/microbit-link.ts", import.meta.url), "utf8"), base = [.../BASE\[16\] = \{(.*?)\}/.exec(cpp)[1].matchAll(/0x(\w\w)/g)].map((m) => m[1]).join("");
  for (const id of ["SAYS", "TOLD"]) { const part = new RegExp(`CreateCharacteristic\\(${id}, 0x(\\w{4})`).exec(cpp)[1]; assert.match(link, new RegExp(`${id} = "${`${base.slice(0, 4)}${part}-${base.slice(8, 12)}-${base.slice(12, 16)}-${base.slice(16, 20)}-${base.slice(20)}`}"`)); }
});

const n = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), text = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } }), leds = (LEDS) => ({ shadow: { type: "la_leds", fields: { LEDS } } });
const add = (type, fields, DX) => ({ type, id: `${type}${Object.values(fields)}`, fields, x: 0, y: 0, next: { block: { type: "motion_changex", inputs: { DX: n(DX) } } } });
let ids = 0;
const block = (type, inputs = {}, fields = {}) => ({ type, id: `${type}${ids++}`, inputs, fields });
const chain = ([first, ...rest]) => (rest.length ? { ...first, next: { block: chain(rest) } } : first);
function make(...scripts) {
  const p = newProject(), s = p.sprites.find((q) => q.kind === "sprite");
  s.x = 0; s.scripts.blocks = scripts;
  const vm = new Vm(p, new Map()), told = [], warned = [];
  vm.tellMicrobit = (b) => told.push([...b]); vm.onDiagnostic = (d) => warned.push(d.why);
  const it = vm.sprites.find((q) => q.kind === "sprite");
  return { vm, told, warned, it, id: it.id, project: p };
}
test("a hat begins when something comes to be so, and not while it stays so", () => {
  const { vm, it } = make(add("microbit_whenbutton", { BUTTON: "A" }, 1), add("microbit_whenbutton", { BUTTON: "any" }, 10), add("microbit_whentilted", { DIRECTION: "left" }, 100), add("microbit_whenpin", { PIN: "0" }, 1000), add("microbit_whengesture", { GESTURE: "shaken" }, 10000));
  const is = (q) => { vm.microbitIs(now(q)); vm.tick(); return it.x; };
  assert.equal(is(), 0); assert.equal(is({ a: 1 }), 11); assert.equal(is({ a: 1 }), 11); assert.equal(is({ a: 1, b: 1 }), 11, "any is so already");
  assert.equal(is(), 11); assert.equal(is({ b: 1 }), 21); assert.equal(is({ x: -200 }), 121); assert.equal(is({ x: -250 }), 121); assert.equal(is({ pins: [1, 0, 0] }), 1121); assert.equal(is({ gesture: 1 }), 11121);
  vm.microbitIs(now({ a: 1 })); vm.microbitIs(now()); vm.tick(); assert.equal(it.x, 11132, "shorter than a frame");
});
test("reading it", () => {
  const { vm, id, warned } = make(), ask = (type, fields) => vm.report(id, block(type, {}, fields));
  assert.deepEqual([ask("microbit_button", { BUTTON: "A" }), ask("microbit_tilt", { DIRECTION: "left" })], [false, 0]); assert.deepEqual(warned, ["microbit", "microbit"]);
  warned.length = 0; vm.microbitIs(now({ a: 1, x: -304 }));
  assert.deepEqual([ask("microbit_button", { BUTTON: "A" }), ask("microbit_button", { BUTTON: "B" }), ask("microbit_button", { BUTTON: "any" }), ask("microbit_tilted", { DIRECTION: "left" }), ask("microbit_tilted", { DIRECTION: "right" }), ask("microbit_tilt", { DIRECTION: "left" }), ask("microbit_tilt", { DIRECTION: "right" })], [true, false, true, true, false, 30, -30]);
  assert.deepEqual(warned, []);
});
test("a picture takes no time, and letters are waited for", () => {
  const { vm, told, warned, it } = make(chain([{ type: "event_onstage", x: 0, y: 0 }, block("microbit_show", { LEDS: leds(HEART) }), block("microbit_text", { TEXT: text("Hi") }), block("microbit_clear"), block("motion_changex", { DX: n(1) })]));
  vm.microbitIs(now()); vm.greenFlag(); vm.tick();
  assert.deepEqual(told.map((q) => q[0]), [0x82, 0x81]); assert.equal(it.x, 0);
  let frames = 0; while (it.x === 0 && frames < 200) { vm.tick(); frames++; }
  assert.equal(frames, 65, "2.16 s of 30 frames"); assert.deepEqual(told[2], [0x82, 0, 0, 0, 0, 0]); assert.deepEqual(warned, []);
});
test("without one it is said, and nothing is waited for; a picture that is none shows nothing", () => {
  const { vm, told, warned, it } = make(chain([{ type: "event_onstage", x: 0, y: 0 }, block("microbit_text", { TEXT: text("Hi") }), block("motion_changex", { DX: n(1) }), block("microbit_show", { LEDS: text("heart") })]));
  vm.greenFlag(); vm.tick(); assert.equal(it.x, 1); assert.deepEqual(told, []); assert.deepEqual(warned, ["microbit", "microbit leds"]);
});
test("its own sounds: one is waited for until it says that it is over, a tone as long as it is", () => {
  const { vm, told, warned, it } = make(chain([{ type: "event_onstage", x: 0, y: 0 }, block("microbit_playsound", {}, { EFFECT: "happy" }), block("microbit_playsounduntildone", {}, { EFFECT: "yawn" }), block("motion_changex", { DX: n(1) }), block("microbit_playtone", { NOTE: n(69), SECS: n(0.5) }), block("motion_changex", { DX: n(1) })]));
  vm.microbitIs(ours({ played: 1 })); vm.greenFlag(); vm.tick(); assert.deepEqual(told, [[0x91, 2, 1], [0x91, 3, 9]], "no number that it has just said");
  for (let i = 0; i < 20; i++) vm.tick(); vm.microbitIs(ours({ played: 2 })); vm.tick(); assert.equal(it.x, 0, "that was the other one");
  vm.microbitIs(ours({ played: 3 })); vm.tick(); assert.equal(it.x, 1); assert.deepEqual(told[2], [...toneMessage(4, 69, 0.5)]);
  let frames = 0; while (it.x === 1 && frames < 100) { vm.tick(); frames++; } assert.equal(frames, 15); assert.deepEqual(warned, []);
  vm.stopAll(); assert.deepEqual(told.at(-1), [0x93]); const so = told.length; vm.stopAll(); assert.equal(told.length, so, "once is enough");
});
test("waiting for a sound ends when another takes its place, and when the board goes away", () => {
  const waits = chain([{ type: "event_onstage", x: 0, y: 0 }, block("microbit_playsounduntildone", {}, { EFFECT: "yawn" }), block("motion_changex", { DX: n(1) })]), gone = make(waits);
  gone.vm.microbitIs(ours()); gone.vm.greenFlag(); gone.vm.tick(); assert.equal(gone.it.x, 0); gone.vm.microbitIs(null); gone.vm.tick(); assert.equal(gone.it.x, 1);
  const two = make(waits, chain([{ type: "microbit_whenbutton", id: "B", x: 0, y: 0, fields: { BUTTON: "A" } }, block("microbit_stopsounds")]));
  two.vm.microbitIs(ours()); two.vm.greenFlag(); two.vm.tick(); assert.equal(two.it.x, 0); two.vm.microbitIs(ours({ a: 1 })); two.vm.tick(); two.vm.tick(); assert.equal(two.it.x, 1); assert.deepEqual(two.told.at(-1), [0x93]);
});
test("hearing", () => {
  const { vm, it, id } = make(add("microbit_whensound", { LOUDNESS: "loud" }, 1), add("microbit_whensound", { LOUDNESS: "quiet" }, 10)), is = (q) => { vm.microbitIs(ours(q)); vm.tick(); return it.x; };
  assert.equal(is(), 0); assert.equal(is({ quiet: 1 }), 10); assert.equal(is({ loud: 1, level: 240 }), 11); assert.equal(vm.report(id, block("microbit_loudness")), 240); assert.equal(is({ loud: 1 }), 11); assert.equal(is({ quiet: 1 }), 21);
});
test("with the program of Scratch on it there is no sound, and that is said", () => {
  const { vm, told, warned, it, id } = make(chain([{ type: "event_onstage", x: 0, y: 0 }, block("microbit_playsounduntildone", {}, { EFFECT: "yawn" }), block("microbit_playtone", { NOTE: n(60), SECS: n(1) }), block("motion_changex", { DX: n(1) })]));
  vm.microbitIs(now()); vm.greenFlag(); vm.tick(); assert.equal(it.x, 1); assert.deepEqual(told, []); assert.equal(vm.report(id, block("microbit_loudness")), 0); assert.ok(warned.length && warned.every((q) => q === "microbit sound"));
});
test("the file says which blocks they are, and no device", () => {
  const { project } = make(add("microbit_whenbutton", { BUTTON: "A" }, 1)), back = parseProject(writeProject(project), null);
  const loud = make(chain([add("microbit_whensound", { LOUDNESS: "loud" }, 1), block("microbit_playsound", {}, { EFFECT: "yawn" })])).project; assert.ok(parseProject(writeProject(loud), null), "none of its sounds is one of the project");
  assert.equal(usesMicrobit(back), true); assert.equal(usesMicrophone(back), false); assert.equal(usesMicrophone(make(add("microbit_whensound", { LOUDNESS: "loud" }, 1)).project), true); assert.equal(usesMicrobit(newProject()), false);
});

// ---- the way to it ----
class Made extends EventTarget {
  constructor(bytes) { super(); this.written = bytes; }
  value = undefined; hold = null;
  startNotifications() { return Promise.resolve(this); }
  async writeValueWithResponse(b) { this.written.push([...b]); if (this.hold) await this.hold; }
  say(q) { this.value = says(q); this.dispatchEvent(new Event("characteristicvaluechanged")); }
}
function device() {
  const written = [], speaks = new Made(written), hears = new Made(written), d = new EventTarget();
  d.name = "BBC micro:bit [zogap]";
  d.gatt = { connected: false, async connect() { this.connected = true; return this; }, disconnect() { this.connected = false; d.dispatchEvent(new Event("gattserverdisconnected")); }, async getPrimaryService(id) { assert.equal(id, 0xf005); return { getCharacteristic: async (c) => (c.startsWith("5261da01") ? speaks : hears) }; } };
  return { d, written, speaks, hears };
}
const settle = () => new Promise((r) => setTimeout(r, 5));
test("connecting, hearing, telling, and going away", async () => {
  globalThis.window ??= globalThis;
  const { d, written, speaks, hears } = device(), heard = [], link = createMicrobitLink((q) => heard.push(q), () => {}, { requestDevice: async (w) => { assert.deepEqual(w, { filters: [{ services: [0xf005] }, { namePrefix: "BBC micro:bit" }], optionalServices: [0xf005] }); return d; } });
  link.send(Uint8Array.of(1)); assert.deepEqual(written, []);
  await link.join(); assert.deepEqual([link.state, link.name, link.trouble], ["on", "BBC micro:bit [zogap]", null]);
  speaks.say({ a: 1 }); assert.ok(heard.at(-1).on.has("button:A"));
  // of what comes while it is busy, the last arrives
  let free; hears.hold = new Promise((r) => { free = r; });
  for (const k of [1, 2, 3]) link.send(Uint8Array.of(k));
  await settle(); assert.deepEqual(written, [[1]]); hears.hold = null; free(); await settle(); assert.deepEqual(written, [[1], [3]]);
  hears.hold = new Promise((r) => { free = r; }); for (const k of [1, 0x82, 0x91, 0x81, 0x92, 0x90]) link.send(Uint8Array.of(k));
  await settle(); hears.hold = null; free(); await settle(); assert.deepEqual(written.slice(2), [[1], [0x81], [0x92], [0x90]], "the lights, the sounds and the microphone each have their last");
  d.gatt.disconnect(); assert.deepEqual([link.state, link.trouble, heard.at(-1)], ["off", { why: "gone" }, null]);
  await link.join(); assert.equal(link.state, "on"); link.leave(); assert.deepEqual([link.state, link.trouble, d.gatt.connected], ["off", null, false]);
});
test("nobody picked one; this page may not; it is no good", async () => {
  const fails = async (name) => { const link = createMicrobitLink(() => {}, () => {}, { requestDevice: async () => { throw new DOMException("why", name); } }); await link.join(); return [link.state, link.trouble]; };
  assert.deepEqual(await fails("NotFoundError"), ["off", null]); assert.deepEqual(await fails("SecurityError"), ["off", { why: "barred" }]); assert.deepEqual(await fails("NetworkError"), ["off", { why: "failed", says: "why" }]);
  const { d } = device(); d.gatt.getPrimaryService = async () => { throw new DOMException("none", "NotFoundError"); };
  const link = createMicrobitLink(() => {}, () => {}, { requestDevice: async () => d }); await link.join(); assert.deepEqual([link.state, link.trouble, d.gatt.connected], ["off", { why: "stranger" }, false], "some other program is on it");
  assert.equal(createMicrobitLink(() => {}, () => {}, undefined).can, false);
});
