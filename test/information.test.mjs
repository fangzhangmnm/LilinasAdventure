// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
import assert from "node:assert/strict";
import { constants, createHash, createPublicKey, publicEncrypt, verify } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { test } from "node:test";
import { example } from "../tools/learning-example.mjs";
import { parseProject, writeProject } from "../src/project.ts";
import { Vm } from "../src/vm.ts";

const b = (type, inputs = {}, FN) => ({ type, fields: FN ? { FN } : {}, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) =>
  [k, { block: typeof v === "number" ? { type: "la_number", fields: { NUM: v } } : typeof v === "string" ? { type: "la_text", fields: { TEXT: v } } : v }])) });
function setup(p = example()) {
  const who = p.sprites[1].id, vm = new Vm(p, new Map(), () => 0.25);
  const warnings = []; vm.onDiagnostic = d => warnings.push(d.why);
  const cell = name => ({ type: "data_get", fields: { VAR: { id: p.variables.find(v => v.name === name).id } } });
  const report = block => vm.report(who, block), read = name => report(cell(name));
  const start = block => { vm.runLoose(who, block); vm.tick(); };
  const run = async block => {
    start(block);
    for (let i = 0; vm.running && i < 2500; i++) { await sleep(2); vm.tick(); }
    assert.equal(vm.running, false);
  };
  return { vm, warnings, start, run, cell, report, read, snapshot: () => writeProject({ ...p, ...vm.state() }) };
}
test("seeded draws are shared across game reporters, resumable and independent of crypto", async () => {
  const { start, report, run, cell } = setup();
  const seed = () => report(b("op_seed")), draw = () => report(b("op_randomreal", { A: 0, B: 1 }));
  const roll = () => report(b("op_randomint", { A: 6, B: 1 }));
  assert.equal(seed(), ""); assert.equal(draw(), 0.25);
  start(b("game_seed", { A: 0 })); const first = draw(), at = seed(), rest = [roll(), draw()];
  start(b("game_seed", { A: 0 })); assert.equal(draw(), first);
  await run(b("crypto_hash", { A: "abc", CELL: cell("摘要") }, "SHA-256"));
  assert.deepEqual([roll(), draw()], rest);
  start(b("game_seed", { A: at })); assert.deepEqual([roll(), draw()], rest);
  start(b("game_unseed")); assert.equal(draw(), 0.25);
  assert.equal(report(b("op_randomreal", { A: -1e308, B: 1e308 })), -5e307);
});
test("Unicode, BOM and large Base64, malformed input, SHA-2 digests, stopped writes", async () => {
  const { warnings, vm, start, report, run, cell, read } = setup();
  const s = "\uFEFF莉莉娜🦊\0".repeat(10000);
  const encoded = report(b("op_encode64", { A: s }));
  assert.equal(encoded, Buffer.from(s).toString("base64"));
  assert.equal(report(b("op_decode64", { A: encoded })), s);
  for (const A of ["!!", "/w=="]) assert.equal(report(b("op_decode64", { A })), "");
  assert.deepEqual(warnings, ["base64", "base64"]);
  const digest = (FN, A) => b("crypto_hash", { A, CELL: cell("摘要") }, FN);
  for (const n of [256, 384, 512]) {
    await run(digest("SHA-" + n, s)); assert.equal(read("摘要"), createHash("sha" + n).update(s).digest("hex"));
  }
  const before = read("摘要"); start(digest("SHA-256", "abc")); vm.stopAll();
  await sleep(10); vm.tick(); assert.equal(read("摘要"), before);
});
const publicKey = KEY => createPublicKey({ key: Buffer.from(KEY, "base64"), type: "spki", format: "der" });
test("PSS interoperates with Node, verification survives reopening and refuses changed messages", async () => {
  const { cell, read, run, snapshot } = setup(), A = "莉莉娜🦊";
  await run(b("crypto_key", { CELL: cell("公钥") }, "RSA-PSS"));
  const KEY = read("公钥"), sign = b("crypto_sign", { A, KEY, CELL: cell("签名") });
  await run(sign);
  const SIGNATURE = read("签名");
  assert.ok(verify("sha256", Buffer.from(A), { key: publicKey(KEY), padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: 32 }, Buffer.from(SIGNATURE, "base64")));
  const reopened = setup(parseProject(snapshot()));
  await reopened.run(sign); assert.deepEqual(reopened.warnings, ["private"]);
  for (const [msg, expected] of [[A, true], [A + "!", false]]) {
    await reopened.run(b("crypto_verify", { A: msg, KEY, SIGNATURE, CELL: cell("验签") }));
    assert.equal(reopened.read("验签"), expected);
  }
});
test("OAEP interoperates in UTF-8, handles the byte limit and keeps the destination on failure", async () => {
  const { warnings, cell, read, run } = setup(), msg = "锤".repeat(63) + "!";
  await run(b("crypto_key", { CELL: cell("公钥") }, "RSA-OAEP"));
  const KEY = read("公钥"), CELL = cell("消息");
  const external = publicEncrypt({ key: publicKey(KEY), oaepHash: "sha256" }, Buffer.from(msg)).toString("base64");
  await run(b("crypto_decrypt", { KEY, A: external, CELL }));
  assert.equal(read("消息"), msg);
  await run(b("crypto_encrypt", { KEY, A: "small", CELL: cell("签名") }));
  await run(b("crypto_decrypt", { KEY, A: read("签名"), CELL }));
  assert.equal(read("消息"), "small");
  await run(b("crypto_encrypt", { KEY, A: msg + "!", CELL }));
  await run(b("crypto_decrypt", { KEY, A: "AAAA", CELL }));
  assert.deepEqual(warnings, ["length", "invalid"]); assert.equal(read("消息"), "small");
});

test("SHA-256 including padding boundaries, one million a, multiple blocks and round observations", () => {
  const { report, warnings } = setup();
  for (const A of ["", "abc", "莉莉娜✨", ...[55, 56, 63, 64, 65, 119, 120, 1000000].map(n => "a".repeat(n))])
    assert.equal(report(b("op_sha256", { A })), createHash("sha256").update(A).digest("hex"));
  const words = (GROUP, ROUND) => report(b("op_sha256state", { A: "abc", GROUP, ROUND }));
  assert.equal(words(1, 1), "5d6aebcd 6a09e667 bb67ae85 3c6ef372 fa2a4622 510e527f 9b05688c 1f83d9ab");
  const start = words(1, 0).split(" "), end = words(1, 64).split(" ");
  assert.equal(start.map((x, i) => ((parseInt(x, 16) + parseInt(end[i], 16)) >>> 0).toString(16).padStart(8, "0")).join(""), createHash("sha256").update("abc").digest("hex"));
  assert.equal(words(2, 0), ""); assert.equal(words(1, 65), ""); assert.deepEqual(warnings, ["round", "round"]);
});
