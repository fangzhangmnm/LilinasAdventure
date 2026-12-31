// A part of a script that is given up when a message is sent, however deep in it the script is. created 2026-12-27 by Claude Code
import { paced } from "./paced.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";
import { listen } from "./told.mjs";

let made = 0;
const block = (type, inputs = {}, fields = {}, extraState) => paced({ type, id: `b${made++}`, fields, ...(extraState ? { extraState } : {}), inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, { block: typeof v === "number" ? block("la_number", {}, { NUM: v }) : typeof v === "string" ? block("la_text", {}, { TEXT: v }) : v }])) });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
const flag = (...bs) => stack(block("event_onstage"), ...bs), received = (m, ...bs) => stack(block("event_received", {}, { MESSAGE: m }), ...bs);
const define = (id, ...body) => stack(block("procedures_definition", {}, {}, { id, parts: [{ text: id }] }), ...body);
const call = (procedure) => block("procedures_call", {}, {}, { procedure }), tail = (procedure) => block("procedures_tailcall", {}, {}, { procedure });
const until = (m, ...bs) => block("control_interruptible", { DO: stack(...bs) }, { MESSAGE: m });
const send = (m, how = "") => block(`event_broadcast${how}`, { MESSAGE: block("la_message", {}, { MESSAGE: m }) });
const dx = (DX) => block("motion_changex", { DX }), dy = (DY) => block("motion_changey", { DY }), wait = (SECS) => block("control_wait", { SECS }), exit = () => block("control_stop", {}, { WHAT: "this" });
const forever = (...bs) => block("control_forever", { DO: stack(...bs) }), repeat = (TIMES, ...bs) => block("control_repeat", { TIMES, DO: stack(...bs) });

const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
const sprite = (id, blocks) => ({ id, name: id, costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks } });
function make(a, b = []) {
  const vm = new Vm({ ...oneScene(sprite("A", a), sprite("B", b)), variables: [], messages: [{ id: "hit", name: "受击" }, { id: "end", name: "结束" }], sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }, new Map([["c1", mask]]));
  vm.heard = []; listen(vm, vm.heard);
  vm.clock = () => 0;
  vm.greenFlag();
  return vm;
}
const run = (vm, ticks = 1) => { for (let i = 0; i < ticks; i++) vm.tick(); };
const at = (vm, id = "A") => [vm.sprite(id).x, vm.sprite(id).y];
/** Sent from outside, by a sprite that has nothing else to do. */
const say = (vm, m) => vm.runLoose("B", send(m));

test("given up wherever it is: in a loop, a wait, a custom block called by another; the script goes on after it", () => {
  for (const inside of [[forever(dx(1))], [dx(1), wait(9)], [call("f")]]) {
    const vm = make([flag(until("hit", ...inside, dx(100)), dy(1)), define("f", call("g"), dx(100)), define("g", forever(dx(1)))]);
    run(vm, 3); const [x] = at(vm); assert.ok(x > 0 && x < 100);
    say(vm, "end"); run(vm, 2); assert.equal(at(vm)[1], 0, "another message is nothing to it");
    const before = at(vm)[0]; say(vm, "hit"); run(vm, 2);
    assert.ok(at(vm)[0] - before <= 1); assert.deepEqual([at(vm)[1], vm.running], [1, false]);
  }
});

test("not given up: it goes on after it all the same. A message from before it began is nothing to it", () => {
  const vm = make([flag(send("hit"), until("hit", dx(1), wait(0.1), dx(1)), dy(1))]);
  run(vm, 6); assert.deepEqual([at(vm), vm.running], [[2, 1], false]);
});

test("a whole state machine, interrupted from where it was called: no state knows about it", () => {
  const vm = make([
    flag(forever(until("hit", call("patrol")), dy(1))),
    define("patrol", repeat(2, dx(1)), tail("chase")), define("chase", call("step"), tail("patrol")), define("step", repeat(2, dx(10))),
  ]);
  run(vm, 60); assert.equal(at(vm)[1], 0);
  for (let i = 1; i <= 7; i++) { say(vm, "hit"); run(vm, 5 + i); assert.equal(at(vm)[1], i, "in whichever state it was"); }
  const [x] = at(vm); run(vm, 20); assert.ok(at(vm)[0] > x); assert.deepEqual([at(vm)[1], vm.heard], [7, []]);
});

test("an exit in it exits what it stands in, and so does run and exit: what comes next is not in it any more", () => {
  const out = (...inside) => make([flag(call("f"), dx(100)), define("f", until("hit", ...inside), dy(5)), define("g", dx(1), wait(0.1), dx(1))]);
  let vm = out(dx(1), exit()); run(vm); assert.deepEqual(at(vm), [101, 0]);
  vm = out(until("end", exit())); run(vm); assert.deepEqual(at(vm), [100, 0], "out of two of them");
  vm = out(tail("g")); run(vm, 6); assert.deepEqual([at(vm), vm.running], [[102, 0], false]);
  vm = out(until("end", tail("g"))); run(vm); say(vm, "hit"); say(vm, "end"); run(vm, 5); assert.deepEqual([at(vm), vm.running], [[102, 0], false]);
});

test("states that each have their own: it is the one of the state it is in, and they do not pile up", () => {
  const vm = make([flag(call("a"), dx(100)), define("a", until("hit", wait(0.1), tail("b")), dy(1)), define("b", until("hit", wait(0.1), tail("a")), dy(10), tail("a"))]);
  run(vm, 400); assert.ok(vm.threads[0].calls.length <= 3); assert.ok(vm.threads[0].mouths.length <= 1);
  while (vm.threads[0].calls[1].procedure !== "b" || !vm.threads[0].mouths.length) run(vm);
  say(vm, "hit"); run(vm, 2); assert.deepEqual([at(vm), vm.threads[0].calls[1].procedure], [[0, 10], "a"]);
  say(vm, "hit"); run(vm, 2); assert.deepEqual([at(vm), vm.running], [[100, 11], false]);
});

test("one in another: the outer one takes the inner one with it", () => {
  const two = (a, b) => make([flag(until(a, until(b, forever(dx(1))), dy(1), wait(9)), dy(10))]);
  let vm = two("hit", "end"); run(vm); say(vm, "end"); run(vm, 2); assert.equal(at(vm)[1], 1); say(vm, "hit"); run(vm, 2); assert.equal(at(vm)[1], 11);
  vm = two("hit", "end"); run(vm); say(vm, "hit"); run(vm, 2); assert.equal(at(vm)[1], 10);
  vm = two("hit", "hit"); run(vm); say(vm, "hit"); run(vm, 2); assert.equal(at(vm)[1], 10);
});

test("the message may come from inside: nothing after it runs. To oneself or to all, waiting or not", () => {
  for (const how of ["", "self", "wait"]) {
    const vm = make([flag(until("hit", call("f"), dx(100)), dy(1)), define("f", dx(1), send("hit", how), dx(100)), received("hit", wait(0.1), dy(10))]);
    run(vm); assert.deepEqual(at(vm), [1, 1], how);
    run(vm, 5); assert.deepEqual(at(vm), [1, 11], "what the message started is a script of its own, and goes on");
  }
});

test("what was said for a time is gone with it; what a do knew is known again after it", () => {
  const h = block("argument_reporter_string_number", {}, {}, { param: "h" }), inner = block("argument_reporter_string_number", {}, {}, { param: "i" });
  const a = make([flag(until("hit", block("looks_sayfor", { TEXT: "啊", SECS: 9 })), dy(1))]);
  run(a); assert.equal(a.sprite("A").bubble, "啊"); say(a, "hit"); run(a, 2); assert.deepEqual([a.sprite("A").bubble, at(a)[1]], [null, 1]);
  const named = (name, value, ...bs) => block("procedures_do", { [`ARG_${name}`]: value, DO: stack(...bs) }, {}, { parts: [{ param: name, name, kind: "value" }] });
  const b = make([flag(named("h", 7, until("hit", named("i", 3, dx(inner), wait(9))), dy(h)))]);
  run(b); say(b, "hit"); run(b, 2); assert.deepEqual([at(b), b.heard], [[3, 7], []]);
});
