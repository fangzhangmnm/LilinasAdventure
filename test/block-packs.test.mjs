// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { optionalPacks, requiredPacks, withoutPacks } from "../src/block-packs.ts";
import { gameFile } from "../src/game-file.ts";

const project = (...blocks) => ({ sprites: [{ scripts: { blocks } }] });
const path = "./dist/block-packs.js", source = readFileSync(new URL("../dist/block-packs.js", import.meta.url), "utf8");
const files = new Map([[path, new Blob([source])], ["./index.html", new Blob(["editor"])], ["./player.html", new Blob(["player"])]]);
test("pack dependencies include nested blocks, shadow inputs and variants, keeping shared arithmetic in the core", () => {
  const data = project({ type: "op_add", inputs: { A: { block: { type: "datetime_zone" }, shadow: { type: "op_fn3", fields: { FN: "lerp" } } } } },
    { type: "op_curve", fields: { FN: "relu" } }, { type: "microbit_show" }, { type: "ai_ask" });
  assert.deepEqual(requiredPacks(data), new Set(["graphics", "information", "learning", "embedded", "ai"]));
  assert.deepEqual(requiredPacks(project({ type: "op_add", extraState: { science: true } })), new Set(["science"]));
  assert.deepEqual(requiredPacks(project({ type: "op_randomreal" })), new Set());
});
test("each optional supplier can be left out of both languages, independently", async () => {
  for (const pack of optionalPacks) {
    const slim = await withoutPacks(files, new Set([pack]));
    const text = await slim.get(path).text();
    assert.ok(text.length < source.length);
    const data = JSON.parse(text.slice(text.indexOf("=") + 1, -2));
    for (const language of ["zh", "en"]) assert.deepEqual(data[language].map(q => q.key), optionalPacks.filter(k => k !== pack));
  }
  assert.equal(await files.get(path).text(), source);
});
test("a second game retains its own required packs even when the caller deselected everything", async () => {
  const title = 'A "</script>', json = JSON.stringify(project({ type: "ai_ask", fields: { TEXT: "</script>" } }));
  const html = await gameFile(files, title, JSON.stringify(project()), { more: [{ title, json }], omit: new Set(optionalPacks) });
  const tags = [...html.matchAll(/<script type="application\/json" id="([^"]+)"[^>]*>([^<]+)<\/script>/g)];
  assert.equal(tags.length, 2);
  assert.notEqual(tags[0][1], tags[1][1]);
  assert.deepEqual(JSON.parse(tags[1][2]), JSON.parse(json));
  assert.ok(!html.includes(title));
  const text = gunzipSync(Buffer.from(/data-file="\.\/dist\/block-packs\.js"[^>]*>([^<]+)/.exec(html)[1], "base64")).toString();
  assert.match(text, /ai_ask/);
  assert.doesNotMatch(text, /microbit_show|op_sqrt/);
});
