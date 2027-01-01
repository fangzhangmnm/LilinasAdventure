// Big models and the way to the network, without a browser and without the network. The windows, the blocks and the player are in test/smoke.mjs, part "ai". created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createKeys, keyIn } from "../src/ai-keys.ts";
import { bodyFor, complaintIn, drawnIn, pathFor, saidIn, typedAddresses, usesNet } from "../src/ai-talk.ts";
import { createNet, NET_SOURCES, NetShut, placeOf } from "../src/net.ts";
import { FORMAT_VERSION, parseProject, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { Vm } from "../src/vm.ts";

const text = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } });
const use = (WHAT, ADDRESS, MODEL) => ({ type: "ai_use", fields: { WHAT }, inputs: { ADDRESS: text(ADDRESS), MODEL: text(MODEL) } });
const out = (name) => ({ block: { type: "op_index", extraState: { index: name } } });
const ask = (TEXT, more = {}) => ({ type: "ai_ask", id: "ask", extraState: { outs: { answer: "o" } }, inputs: { TEXT: text(TEXT), ...more } });
const draw = (TEXT) => ({ type: "ai_draw", id: "draw", extraState: { outs: { picture: "p" } }, inputs: { TEXT: text(TEXT) } });
const set = (id, VALUE) => ({ type: "data_setcell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id } } } }, VALUE } });
const chain = ([first, ...rest]) => (rest.length ? { ...first, next: { block: chain(rest) } } : first);
function project(...blocks) {
  const p = newProject(), s = p.sprites.find((q) => q.kind === "sprite");
  p.variables = [{ id: "v", name: "v", value: "before", shown: false, spriteId: s.id }];
  s.scripts.blocks = [chain([{ type: "event_onstage", x: 0, y: 0 }, ...blocks]), { type: "data_board", x: 0, y: 400, fields: { TITLE: "" }, extraState: { cells: ["v"] } }];
  return p;
}
function setUp(...blocks) {
  const p = project(...blocks), vm = new Vm(p, new Map()), asked = [], warned = [];
  vm.ask = (call) => { const q = { call, answer: undefined, stopped: false, stop() { q.stopped = true; } }; asked.push(q); return q; };
  vm.onDiagnostic = (d) => warned.push(d.why);
  const s = vm.sprites.find((q) => q.kind === "sprite");
  vm.greenFlag(); vm.tick();
  return { vm, s, asked, warned, value: () => s.own.get("v") };
}

test("the script waits, and has the answer afterwards; the model is the one that was said before", () => {
  const { vm, asked, warned, value } = setUp(use("answer", " https://a.example/v1 ", "m1"), use("draw", "https://b.example/v1", "m2"), ask("hi"), set("v", out("o")), draw("fox"), set("v", out("p")));
  assert.deepEqual(asked[0].call, { use: "answer", address: "https://a.example/v1", model: "m1", text: "hi", picture: null });
  for (let i = 0; i < 5; i++) vm.tick();
  assert.equal(value(), "before"); assert.equal(vm.running, true);
  asked[0].answer = { text: "你好" }; vm.tick();
  assert.equal(value(), "你好");
  assert.deepEqual([asked[1].call.address, asked[1].call.model, asked[1].call.use], ["https://b.example/v1", "m2", "draw"]);
  const dots = { width: 1, height: 1, data: new Uint8ClampedArray([1, 2, 3, 255]) };
  asked[1].answer = { dots }; vm.tick();
  assert.equal(value().dots, dots); assert.equal(value().pixelated, false); assert.equal(vm.running, false); assert.deepEqual(warned, []);
});
test("without having said which one nothing is sent, and after a stop it has to be said again", () => {
  const none = setUp(ask("hi"), set("v", out("o")));
  assert.deepEqual([none.asked.length, none.warned, none.value()], [0, ["ai none"], ""]);
  const { vm, s } = setUp(use("answer", "https://a.example", "m"));
  assert.ok(s.ai.answer); vm.stopAll(); assert.equal(s.ai.answer, null);
});
test("what goes wrong is said, and nothing is made up", () => {
  for (const wrong of ["shut", "address", "unreachable", "key", "refused", "odd"]) {
    const { vm, asked, warned, value } = setUp(use("answer", "https://a.example", "m"), ask("hi"), set("v", out("o")));
    asked[0].answer = { wrong, says: "no" }; vm.tick();
    assert.deepEqual([warned, value()], [[`ai ${wrong}`], ""]);
  }
});
test("something that is no picture is not sent along", () => {
  const { asked, warned, value } = setUp(use("answer", "https://a.example", "m"), ask("hi", { PICTURE: text("cat") }), set("v", out("o")));
  assert.deepEqual([asked.length, warned, value()], [0, ["picture"], ""]);
});
test("nobody waits any more when everything stops, or the block is gone", () => {
  const a = setUp(use("answer", "https://a.example", "m"), ask("hi"), set("v", out("o")));
  a.vm.stopAll(); assert.equal(a.asked[0].stopped, true);
  a.asked[0].answer = { text: "late" }; a.vm.tick(); assert.equal(a.value(), "before");
  const b = setUp(use("answer", "https://a.example", "m"), ask("hi"), set("v", out("o")));
  b.vm.setScripts(b.s.id, []); b.vm.tick(); assert.equal(b.asked[0].stopped, true); assert.equal(b.value(), "before");
});
test("a clone asks whom its original asks, and another one from then on without the original", () => {
  const { vm, s } = setUp(use("answer", "https://a.example", "m"), { type: "control_clone", fields: { TARGET: "_self_" } });
  const c = vm.sprites.find((q) => q.clone);
  assert.deepEqual(c.ai, s.ai);
  c.ai = { ...c.ai, answer: null }; assert.ok(s.ai.answer);
});
test("the blocks go into a file and come back; there is no key in it", () => {
  const p = project(use("answer", "https://a.example/v1", "m"), ask("hi"), draw("fox")), back = parseProject(writeProject(p), null);
  assert.equal(back.formatVersion, FORMAT_VERSION);
  assert.deepEqual(back.sprites.map((s) => s.scripts), p.sprites.map((s) => s.scripts));
  assert.deepEqual([usesNet(back), typedAddresses(back)], [true, ["https://a.example/v1"]]);
  assert.equal(usesNet(newProject()), false);
});

test("what is sent and what is read is as OpenAI has it", () => {
  const call = { use: "answer", address: "https://a.example/v1/", model: "m", text: "hi", picture: null };
  assert.equal(pathFor(call), "https://a.example/v1/chat/completions");
  assert.equal(pathFor({ ...call, use: "draw" }), "https://a.example/v1/images/generations");
  assert.deepEqual(bodyFor(call, null), { model: "m", messages: [{ role: "user", content: "hi" }] });
  assert.deepEqual(bodyFor(call, "data:x").messages[0].content, [{ type: "text", text: "hi" }, { type: "image_url", image_url: { url: "data:x" } }]);
  assert.deepEqual(bodyFor({ ...call, use: "draw" }, null), { model: "m", prompt: "hi" });
  const reply = (message) => JSON.stringify({ choices: [{ message }] });
  assert.equal(saidIn(reply({ content: "" })), ""); assert.equal(saidIn(reply({ content: [{ type: "text", text: "a" }, { type: "text", text: "b" }] })), "ab");
  assert.equal(saidIn(reply({ content: null, refusal: "no" })), "no");
  for (const odd of ["", "<html>", "[]", "{}", reply({}), "null"]) { assert.equal(saidIn(odd), null); assert.equal(drawnIn(odd), null); }
  assert.deepEqual(drawnIn('{"data":[{"b64_json":"QQ=="}]}'), { inside: "data:image/png;base64,QQ==" });
  assert.deepEqual(drawnIn('{"data":[{"url":"https://c.example/x.png"}]}'), { from: "https://c.example/x.png" });
  assert.equal(complaintIn('{"error":{"message":"bad model"}}', 404), "404 bad model"); assert.equal(complaintIn("<html>no</html>", 502), "502");
});

test("it goes to https and to this very device", () => {
  for (const ok of ["https://api.openai.com/v1", "http://localhost:11434/v1", "http://127.0.0.1:8080", " https://a.example "]) assert.ok(placeOf(ok), ok);
  for (const no of ["", "api.openai.com", "http://a.example", "http://192.168.1.2:1234", "ftp://a.example", "file:///etc/passwd", "https://me:secret@a.example", "http://localhost.a.example"]) assert.equal(placeOf(no), null, no);
});
test("the rules of the page are the same ones", () => {
  const rules = /Content-Security-Policy" content="([^"]+)"/.exec(readFileSync(new URL("../index.html", import.meta.url), "utf8"))[1];
  assert.ok(rules.includes(`connect-src 'self' ${NET_SOURCES};`), rules);
});
/** fetch() while `run` does. */
async function fetching(fake, run) { const was = globalThis.fetch; globalThis.fetch = fake; try { await run(); } finally { globalThis.fetch = was; } }
const never = () => new AbortController().signal;
test("shut, nothing leaves; shutting it cuts off what is on its way; where it was is known until it is opened anew", async () => {
  const sent = [];
  await fetching((to, how) => { sent.push([to.href, how]); return new Promise((_, no) => how.signal.addEventListener("abort", () => no(how.signal.reason))); }, async () => {
    const net = createNet(), to = new URL("https://a.example/x"), how = { method: "POST", body: "", signal: never() };
    assert.equal(net.open, false);
    await assert.rejects(net.send(to, how), NetShut); assert.equal(sent.length, 0);
    net.set(true);
    const going = net.send(to, how); assert.deepEqual([...net.been], [["https://a.example", 1]]);
    assert.deepEqual([sent[0][1].redirect, sent[0][1].credentials], ["error", "omit"], "a key does not go on to where that place sends one");
    net.set(false); await assert.rejects(going, NetShut); assert.equal(net.been.size, 1);
    net.set(true); assert.equal(net.been.size, 0);
    await assert.rejects(net.send(new URL("http://a.example"), how), TypeError); assert.equal(sent.length, 1);
    const stop = new AbortController(), given = net.send(to, { ...how, signal: stop.signal }); stop.abort(); await assert.rejects(given, { name: "AbortError" });
  });
});
test("only net.ts sends anything for a project", () => {
  for (const f of ["ai-wire", "ai-talk", "ai-blocks", "ai-keys", "net-sheet", "player-net", "player", "vm", "game-host", "runtime"]) assert.doesNotMatch(readFileSync(new URL(`../src/${f}.ts`, import.meta.url), "utf8").replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ""), /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/, f);
});
test("a key is for one origin, and is kept where it is told to", () => {
  let kept = null;
  const shelf = { read: () => kept, write: (t) => { kept = t; return true; } }, keys = createKeys(shelf);
  assert.equal(keys.get("https://a.example"), undefined); assert.equal(keys.get("constructor"), undefined);
  assert.equal(keys.set("https://a.example", "k1"), true); keys.set("https://b.example", "k2");
  assert.deepEqual(["https://a.example", "https://b.example", "https://a.example:444"].map(createKeys(shelf).get), ["k1", "k2", undefined]);
  keys.set("https://a.example", null); assert.equal(keys.get("https://a.example"), undefined);
  const alone = createKeys(); alone.set("o", "k"); assert.equal(alone.get("o"), "k"); assert.equal(createKeys().get("o"), undefined);
  assert.equal(createKeys({ read: () => null, write: () => false }).set("o", "k"), false);
  assert.deepEqual([" sk-1 ", "sk 1", "钥匙", ""].map(keyIn), ["sk-1", null, null, null]);
});
