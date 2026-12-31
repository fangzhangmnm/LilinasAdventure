// Blocks into a custom block and back: what runs is the same. created 2026-12-27 by Claude Code
import { paced } from "./paced.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMask } from "../src/geometry.ts";
import { draftOf as draftFrom, fromBlocks, fromCall, fromDo, hasExit, toBlocks, toDo, toMessage as send, toProcedure } from "../src/procedure-rewrite.ts";
import { checkProcedures, paramsOf, readProcedure, renewProcedures } from "../src/procedures.ts";
import { walkBlocks } from "../src/project.ts";
import { Vm } from "../src/vm.ts";
import { oneScene } from "./one-scene.mjs";

const shadow = (v) => ({ shadow: typeof v === "number" ? { type: "la_number", fields: { NUM: v } } : { type: "la_text", fields: { TEXT: v } } });
const b = (type, inputs = {}, fields = {}, extraState) => paced({ type, fields, ...(extraState ? { extraState } : {}), inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, typeof v === "object" ? ("block" in v ? v : { block: v }) : shadow(v)])) });
const IFELSE = (inputs) => b("control_if", inputs, {}, { default: true });
const over = (block, v) => ({ block, ...shadow(v) }); // a block in a socket with something typed behind it
const stack = (...q) => { for (let i = q.length - 2; i >= 0; i--) q[i].next = { block: q[i + 1] }; return q[0]; };
const V = { VAR: { id: "v1" } }, get = () => b("data_get", {}, V), set = (VALUE) => b("data_setcell", { CELL: get(), VALUE });
const dx = (DX) => b("motion_changex", { DX }), dy = (DY) => b("motion_changey", { DY }), stop = () => b("control_stop", {}, { WHAT: "this" });
const piece = (id) => b("argument_reporter_string_number", {}, {}, { param: id }), flagPiece = (id) => b("argument_reporter_boolean", {}, {}, { param: id });
const P = { id: "p", parts: [{ text: "跳" }, { param: "a", name: "高", kind: "value" }, { param: "c", name: "真", kind: "boolean" }] };
const def = (p, body) => ({ type: "procedures_definition", extraState: p, ...(body ? { next: { block: body } } : {}) });
const call = (id, args = {}) => b("procedures_call", Object.fromEntries(Object.entries(args).map(([k, v]) => [`ARG_${k}`, v])), {}, { procedure: id });
const fresh = (q) => structuredClone(q);
const draftOf = (body, around, name) => draftFrom(fromBlocks(body), around ? paramsOf(around) : [], name), extract = (body, p, from) => toProcedure(fromBlocks(body), p, from);
const inline = (under, p, c, copy, last) => toBlocks(fromCall(under, p, c, last), copy), toMessage = (body, message) => send(fromBlocks(body), message);

const mask = makeMask(32, 32, new Uint8Array(1024).fill(1), 3);
function run(blocks, ticks = 5) {
  checkProcedures([...walkBlocks(blocks)]);
  const sprite = { id: "A", name: "A", costumeIds: ["c1"], costumeId: "c1", soundIds: [], volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "all", size: 100, visible: true, scripts: { languageVersion: 0, blocks: structuredClone(blocks) } };
  const vm = new Vm({ ...oneScene(sprite), variables: [{ id: "v1", name: "v", value: 0, shown: true, spriteId: null }], messages: [], sounds: [], framesPerSecond: 30, beatsPerMinute: 120 }, new Map([["c1", mask]]));
  vm.clock = () => 0;
  vm.greenFlag();
  const seen = [];
  for (let i = 0; i < ticks; i++) { vm.tick(); const s = vm.sprite("A"); seen.push([s.x, s.y, vm.variables.get("v1").value]); }
  return seen;
}
/** The same script, with the call and with the blocks in its place. */
function same(body, args, p = P) {
  const c = call("p", args), out = inline(body, p, c, fresh, false);
  const before = run([stack(b("event_onstage"), structuredClone(c), dx(1000)), def(p, body)]);
  assert.deepEqual(run([out.body ? stack(b("event_onstage"), ...(() => { const all = []; for (let q = out.body; q; q = q.next?.block) all.push(q); return all; })(), dx(1000)) : stack(b("event_onstage"), dx(1000))]), before);
  return out;
}

test("blocks become a custom block: the same runs, frame by frame", () => {
  const body = () => stack(dx(3), b("control_repeat", { TIMES: 3, DO: { block: dy(2) } }));
  const { procedure, from } = draftOf(body(), undefined, "走");
  const { definition, call: c } = extract(body(), procedure, from);
  assert.deepEqual(procedure.parts, [{ text: "走" }]);
  assert.deepEqual(run([stack(b("event_onstage"), c, dx(9)), definition]), run([stack(b("event_onstage"), body(), ...[]), ].map((q) => { let e = q; while (e.next) e = e.next.block; e.next = { block: dx(9) }; return q; })));
});

test("out of a definition, the parameters that are used come along under ids of their own; one taken off is not handed on", () => {
  const body = dy(over(piece("a"), 10)), draft = draftOf(body, P, "x"), [, q] = draft.procedure.parts;
  assert.equal(draft.procedure.parts.length, 2); assert.equal(q.name, "高"); assert.notEqual(q.param, "a");
  const { definition, call: c } = extract(body, draft.procedure, draft.from);
  assert.deepEqual(run([stack(b("event_onstage"), call("p", { a: 7 })), def(P, c), definition]).at(-1), [0, 7, 0]);
  assert.equal(body.inputs.DY.block.extraState.param, "a", "what it was made from is not touched");
  const less = extract(body, { ...draft.procedure, parts: [{ text: "x" }] }, draft.from);
  assert.deepEqual(less.call.inputs, {});
});

test("blocks become a message to oneself: they run in the same frame, after what the script goes on with", () => {
  const { hat, send } = toMessage(stack(dx(3), dy(2)), "m1");
  assert.deepEqual([hat.type, hat.fields.MESSAGE, send.type, send.inputs.MESSAGE.shadow.fields.MESSAGE], ["event_received", "m1", "event_broadcastself", "m1"]);
  assert.deepEqual(run([stack(b("event_onstage"), send, dx(9)), hat])[0], run([stack(b("event_onstage"), dx(9), dx(3), dy(2))])[0]);
});

test("a parameter gives way to what was typed or put in the call", () => {
  const typed = same(dy(over(piece("a"), 10)), { a: "25" });
  assert.deepEqual(typed.body.inputs.DY, { shadow: { type: "la_number", fields: { NUM: 25 } } });
  assert.deepEqual(typed.again, []);
  same(set(over(piece("a"), "")), { a: "高高" });
  same(set(over(b("op_join", { A: over(piece("a"), "x"), B: "!" }), "")), { a: "7/7" });
  same(dy(over(piece("a"), 10)), { a: "words" });
  same(dy(over(piece("a"), 10)), {});
  same(stack(dy(over(piece("a"), 10)), dx(over(piece("a"), 10))), { a: over(b("op_add", { A: 1, B: 2 }), "") });
});

test("true and false: what was put in, or nothing", () => {
  const body = () => IFELSE({ COND: { block: flagPiece("c") }, DO: { block: dy(1) }, ELSE: { block: dy(2) } });
  assert.deepEqual("COND" in same(body(), {}).body.inputs, false);
  same(body(), { c: b("op_gt", { A: 2, B: 1 }) });
  same(set(over(flagPiece("c"), "typed behind it")), {});
});

test("a value that can change is only the same if it is asked for first and once", () => {
  const args = () => ({ a: over(get(), "") });
  assert.deepEqual(same(set(over(b("op_add", { A: over(piece("a"), 0), B: 1 }), "")), args()).again, []);
  assert.deepEqual(inline(stack(set(5), dy(over(piece("a"), 0))), P, call("p", args()), fresh, false).again, ["高"]);
  assert.deepEqual(inline(dy(over(b("op_add", { A: over(piece("a"), 0), B: over(piece("a"), 0) }), 0)), P, call("p", args()), fresh, false).again, ["高"]);
  assert.deepEqual(inline(b("control_repeat", { TIMES: 2, DO: { block: dy(over(piece("a"), 0)) } }), P, call("p", args()), fresh, false).again, ["高"]);
  assert.deepEqual([...inline(dy(1), P, call("p", args()), fresh, false).used], [], "what nobody asks for is left to be put aside");
});

test("stop at the very end of a custom block did nothing, and goes; elsewhere it is reported", () => {
  const out = same(stack(dy(1), stop()), {});
  assert.equal(hasExit(out.body), false);
  assert.equal(same(stop(), {}).body, null);
  assert.equal(same(undefined, {}).body, null);
  assert.equal(hasExit(inline(stack(b("control_if", { DO: { block: stop() } }), dy(1)), P, call("p"), fresh, false).body), true);
});

test("there and back is what it was", () => {
  const bare = { type: "argument_reporter_string_number", extraState: { param: "a" } };
  const body = stack(dy(over(piece("a"), 10)), set(over(piece("a"), ""))), draft = draftOf(body, P, "x"), { definition, call: c } = extract(body, draft.procedure, draft.from);
  assert.deepEqual(inline(definition.next.block, readProcedure(definition), c, fresh, false).body, structuredClone(stack(dy(over(bare, 10)), set(over(bare, "")))));
});

// ---- run and exit ----

const tail = (id, args) => ({ ...call(id, args), type: "procedures_tailcall" }), when = (...q) => IFELSE({ COND: { block: b("op_not") }, DO: { block: stack(...q) } });
const around = (...q) => [stack(b("event_onstage"), call("o"), dx(1000)), def({ id: "o", parts: [{ text: "o" }] }, stack(...q))];
const types = (first) => { const all = []; for (let q = first; q; q = q.next?.block) all.push(q.type); return all; };

test("blocks that end in an exit become a custom block that is run with \"and exit\": nothing is different", () => {
  const go = def({ id: "g", parts: [{ text: "g" }] }, dy(5));
  for (const end of [() => stop(), () => tail("g")]) {
    const body = () => stack(dx(1), b("control_if", { COND: { block: b("op_gt", { A: 1, B: 2 }) }, DO: { block: stop() } }), dx(2), end());
    const { procedure, from } = draftOf(body(), undefined, "走"), { definition, call: c } = extract(body(), procedure, from);
    assert.equal(c.type, "procedures_tailcall");
    assert.deepEqual(run([...around(when(structuredClone(c)), dx(50)), definition, go]), run([...around(when(body()), dx(50)), go]));
    // and back
    const back = inline(definition.next.block, readProcedure(definition), c, fresh, false).body;
    assert.deepEqual(types(back), types(body()));
    assert.deepEqual(run([...around(when(back), dx(50)), go]), run([...around(when(body()), dx(50)), go]));
  }
});

test("taken apart: \"run and exit\" leaves an exit behind when something would run after it; a call does not become one", () => {
  const go = def({ id: "g", parts: [{ text: "g" }] }, dy(5));
  const check = (body, c, last, want) => {
    const out = inline(body, P, c, fresh, last).body, put = (q) => (last ? [when(...(q ? [q] : []))] : [when(...(q ? [q] : [])), dx(50)]);
    assert.deepEqual(types(out), want);
    assert.deepEqual(run([...around(...put(out)), go]), run([...around(...put(structuredClone(c))), def(P, body), go]));
  };
  const T = "procedures_tailcall", S = "control_stop", X = "motion_changex";
  check(dx(1), tail("p"), false, [X, S]);
  check(dx(1), tail("p"), true, [X]);
  check(undefined, tail("p"), false, [S]);
  check(stack(dx(1), stop()), tail("p"), false, [X, S]);
  check(stack(dx(1), tail("g")), tail("p"), false, [X, T]);
  check(stack(dx(1), tail("g")), call("p"), false, [X, "procedures_call"]);
  check(stack(dx(1), tail("g")), call("p"), true, [X, T]);
});

// ---- do ----

const make = (parts, given, ...body) => ({ type: "procedures_do", extraState: { parts }, inputs: { ...Object.fromEntries(Object.entries(b("", given).inputs).map(([k, v]) => [`ARG_${k}`, v])), ...(body.length ? { DO: { block: stack(...body) } } : {}) } });
const HIGH = { param: "h", name: "高", kind: "value" }, FAST = { param: "f", name: "快", kind: "boolean" };
/** In a custom block that has a parameter of its own, inside an if, with more after it. */
const place = (...q) => [stack(b("event_onstage"), set(3), call("o", { a: 4 }), dx(1000)), def({ ...P, id: "o" }, stack(when(...q), dx(50)))];
const bodies = {
  steps: () => stack(dy(over(piece("h"), 0)), b("control_repeat", { TIMES: 2, DO: { block: dx(over(piece("a"), 0)) } }), set(9), dy(over(piece("h"), 0))),
  leaves: () => stack(dy(over(piece("h"), 0)), stop()),
};

test("do: runs what is in it as if it stood there; what it knows by name is worked out once, at the beginning", () => {
  const all = place(make([{ text: "走" }, HIGH], { h: over(get(), "") }, bodies.steps()));
  assert.deepEqual(run(all), run(place(dy(3), b("control_repeat", { TIMES: 2, DO: { block: dx(4) } }), set(9), dy(3))));
  assert.deepEqual(run(place(make([], {}, bodies.leaves()))), run(place(dy(0), stop())), "an exit in it exits what it stands in");
  assert.deepEqual(run(place(make([HIGH], { h: 5 }, make([{ ...HIGH, param: "i" }], { i: over(piece("h"), 0) }, dy(over(piece("i"), 0)), dy(over(piece("h"), 0)))))), run(place(dy(10))), "one in another");
  assert.deepEqual(run(place(make([{ text: "空" }], {}))), run(place()));
});

test("do: from the blocks and back; into a custom block, a message and out of a call: what runs is the same", () => {
  for (const [name, body] of Object.entries(bodies)) {
    const d = make([{ text: "走" }, HIGH, FAST], { h: 7 }, body()), was = run(place(d)), s = fromDo(d);
    assert.deepEqual(toDo(s), d, name);
    // the blocks themselves
    const out = toBlocks(s, fresh);
    assert.deepEqual([run(place(out.body)), out.again], [was, []], name);
    assert.deepEqual(run(place(toDo(fromBlocks(out.body)))), was);
    // a custom block: it keeps its name, its own names and what they are, and is handed what else it uses
    const { procedure, from } = draftFrom(s, paramsOf(P), "x"), { definition, call: c } = toProcedure(s, procedure, from);
    assert.deepEqual(procedure.parts.map((q) => q.text ?? q.name), name === "steps" ? ["走", "高", "快", "高"] : ["走", "高", "快"]);
    assert.deepEqual(run([...place(c), definition]), was, name);
    assert.deepEqual(run(place(toDo(fromCall(definition.next.block, readProcedure(definition), c, false)))), was, name);
  }
  // under the hat it is still a "do" when it has something to know
  const { hat, send: go } = send(fromDo(make([{ text: "走" }, HIGH], { h: 7 }, dy(over(piece("h"), 0)))), "m1");
  assert.deepEqual([types(hat), run([stack(b("event_onstage"), go), hat])[0]], [["event_received", "procedures_do"], [0, 7, 0]]);
  assert.deepEqual(types(send(fromDo(make([{ text: "走" }], {}, dy(1))), "m1").hat), ["event_received", "motion_changey"]);
});

test("do: a value that changes is only told about when it is no longer kept", () => {
  const d = make([HIGH], { h: over(get(), "") }, bodies.steps());
  assert.deepEqual(toBlocks(fromDo(d), fresh).again, ["高"]);
});

test("do: a copy knows its names by itself; a file with a broken one is refused", () => {
  const d = make([HIGH], { h: over(piece("a"), 0) }, dy(over(piece("h"), 0)));
  d.extraState.breaks = ["ARG_h"];
  const copy = structuredClone(d); renewProcedures([...walkBlocks([copy])]);
  const id = copy.extraState.parts[0].param;
  assert.notEqual(id, "h");
  assert.deepEqual([Object.keys(copy.inputs), copy.extraState.breaks, copy.inputs.DO.block.inputs.DY.block.extraState.param], [[`ARG_${id}`, "DO"], [`ARG_${id}`], id]);
  assert.equal(copy.inputs[`ARG_${id}`].block.extraState.param, "a", "what belongs to something else stays with it");
  assert.deepEqual(run(place(copy)), run(place(d)));
  assert.throws(() => checkProcedures([{ type: "procedures_do" }]), /broken/);
  assert.throws(() => checkProcedures([make([], { h: 1 })]), /does not speak of/);
});

test("in something that can be interrupted: what ends in an exit can still be interrupted as a custom block, and after it is taken apart", () => {
  const until = (...q) => b("control_interruptible", { DO: { block: stack(...q) } }, { MESSAGE: "hit" }), wait = (SECS) => b("control_wait", { SECS });
  const hit = (SECS) => stack(b("event_onstage"), wait(SECS), b("event_broadcastself", { MESSAGE: b("la_message", {}, { MESSAGE: "hit" }) }));
  const parts = (first) => { const all = []; for (let q = first; q; q = q.next?.block) all.push(q); return all; };
  const script = (first, secs, ...more) => run([stack(b("event_onstage"), until(...parts(structuredClone(first))), dy(1)), hit(secs), ...more], 12);
  const body = () => stack(dx(1), wait(0.1), dx(10), stop());
  const { procedure, from } = draftOf(body(), undefined, "x"), { definition, call: c } = toProcedure(fromBlocks(body()), procedure, from, true);
  assert.deepEqual(parts(c).map((q) => q.type), ["procedures_call", "control_stop"]);
  const { next: _, ...alone } = c, back = inline(definition.next.block, procedure, alone, fresh, false).body;
  assert.deepEqual(parts(back).map((q) => q.type), ["motion_changex", "control_wait", "motion_changex"]);
  const seen = new Set();
  for (const secs of [0.03, 9]) {
    const was = script(body(), secs); seen.add(String(was.at(-1)));
    assert.deepEqual(script(c, secs, definition), was); assert.deepEqual(script(stack(...parts(structuredClone(back)), stop()), secs), was);
  }
  assert.deepEqual([...seen], ["1,1,0", "11,0,0"]);
});
