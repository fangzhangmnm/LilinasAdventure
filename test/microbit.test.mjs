// The micro:bit without one: what it says and is told, the blocks, and the way to it with one that is made up. The window and the lights on the block are in test/smoke.mjs, part "microbit". created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { createMicrobitLink } from "../src/microbit-link.ts";
import { HEART, heardFrom, ledsIn, ledsMessage, same, textMessage, usesMicrobit } from "../src/microbit.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { Vm } from "../src/vm.ts";

/** As it comes over the air. */
const says = ({ x = 0, y = 0, a = 0, b = 0, pins = [0, 0, 0], gesture = 0 } = {}) => { const d = new DataView(new ArrayBuffer(20)); d.setInt16(0, x); d.setInt16(2, y); [a, b, ...pins, gesture].forEach((v, i) => d.setUint8(4 + i, v)); return d; };
const now = (q) => heardFrom(says(q));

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

const n = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), text = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } }), leds = (LEDS) => ({ shadow: { type: "la_leds", fields: { LEDS } } });
const add = (type, fields, DX) => ({ type, id: `${type}${Object.values(fields)}`, fields, x: 0, y: 0, next: { block: { type: "motion_changex", inputs: { DX: n(DX) } } } });
const block = (type, inputs = {}, fields = {}) => ({ type, id: type, inputs, fields });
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
test("the file says which blocks they are, and no device", () => {
  const { project } = make(add("microbit_whenbutton", { BUTTON: "A" }, 1)), back = parseProject(writeProject(project), null);
  assert.equal(usesMicrobit(back), true); assert.equal(usesMicrobit(newProject()), false);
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
  const { d, written, speaks, hears } = device(), heard = [], link = createMicrobitLink((q) => heard.push(q), () => {}, { requestDevice: async (w) => { assert.deepEqual(w, { filters: [{ services: [0xf005] }] }); return d; } });
  link.send(Uint8Array.of(1)); assert.deepEqual(written, []);
  await link.join(); assert.deepEqual([link.state, link.name, link.trouble], ["on", "BBC micro:bit [zogap]", null]);
  speaks.say({ a: 1 }); assert.ok(heard.at(-1).on.has("button:A"));
  // of what comes while it is busy, the last arrives
  let free; hears.hold = new Promise((r) => { free = r; });
  for (const k of [1, 2, 3]) link.send(Uint8Array.of(k));
  await settle(); assert.deepEqual(written, [[1]]); hears.hold = null; free(); await settle(); assert.deepEqual(written, [[1], [3]]);
  d.gatt.disconnect(); assert.deepEqual([link.state, link.trouble, heard.at(-1)], ["off", { why: "gone" }, null]);
  await link.join(); assert.equal(link.state, "on"); link.leave(); assert.deepEqual([link.state, link.trouble, d.gatt.connected], ["off", null, false]);
});
test("nobody picked one; this page may not; it is no good", async () => {
  const fails = async (name) => { const link = createMicrobitLink(() => {}, () => {}, { requestDevice: async () => { throw new DOMException("why", name); } }); await link.join(); return [link.state, link.trouble]; };
  assert.deepEqual(await fails("NotFoundError"), ["off", null]); assert.deepEqual(await fails("SecurityError"), ["off", { why: "barred" }]); assert.deepEqual(await fails("NetworkError"), ["off", { why: "failed", says: "why" }]);
  assert.equal(createMicrobitLink(() => {}, () => {}, undefined).can, false);
});
