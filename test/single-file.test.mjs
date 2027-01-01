// The page that needs nothing next to it, and who knows about it. The page itself is opened in test/smoke.mjs, part "frozen". created 2026-12-30 by Claude Code
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { singleFile } from "../src/single-file.ts";
import "../own-files.js";

const root = new URL("..", import.meta.url), read = (name) => readFileSync(new URL(name, root), "utf8");
const bytes = Uint8Array.from({ length: 70000 }, (_, i) => (i * 7) % 256);
const files = new Map([["./index.html", new Blob(["<p>你好</p></script>"], { type: "text/html" })], ["./a.png", new Blob([bytes], { type: "image/png" })]]);
const page = (more = {}) => singleFile({ title: "a <b>", about: "who --> wrote this", files, entry: "./index.html", ...more });

test("every file comes back out the way the page says, without a browser", async () => {
  const html = await page(), out = new Map([...html.matchAll(/<script type="text\/plain" data-file="([^"]+)" data-type="([^"]+)">([^<]+)<\/script>/g)].map((m) => [m[1], [m[2], gunzipSync(Buffer.from(m[3], "base64"))]]));
  assert.deepEqual([...out.keys()], [...files.keys()]);
  for (const [path, file] of files) { assert.equal(out.get(path)[0], file.type); assert.deepEqual(new Uint8Array(out.get(path)[1]), new Uint8Array(await file.arrayBuffer())); }
});
test("the title and the words on top cannot break the page", async () => {
  const html = await page();
  assert.match(html, /<title>a &lt;b><\/title>/);
  assert.equal(html.indexOf("-->"), html.lastIndexOf("-->"));
});
test("the data is plain JSON in its own tag, whatever is in it", async () => {
  const project = { text: "</script><!-- <script> 莉莉娜" }, html = await page({ data: { id: "it", json: JSON.stringify(project) } });
  assert.deepEqual(JSON.parse(/<script type="application\/json" id="it">([\s\S]*?)<\/script>/.exec(html)[1]), project);
  assert.doesNotMatch(await page(), /<script type="application\/json"/);
});
test("nothing in the page may go to the network", async () => assert.match(await page(), /Content-Security-Policy" content="default-src 'none'; (?!.*connect-src)/));
test("but where it was said that it may", async () => assert.match(await page({ net: "https:" }), /Content-Security-Policy" content="default-src 'none'; connect-src https:; script-src/));
test("an entry that is not there is an error, not a page that does not open", async () => { await assert.rejects(page({ entry: "./no.html" })); });

test("single-file.ts knows none of the app; only own-files.ts asks it what the page carries", () => {
  const sources = readdirSync(new URL("src", root)).filter((f) => f.endsWith(".ts")).map((f) => [f, read(`src/${f}`)]);
  assert.doesNotMatch(read("src/single-file.ts"), /^import/m);
  assert.deepEqual(sources.filter(([, s]) => /\bunpacked\b|data-file/.test(s)).map(([f]) => f).sort(), ["own-files.ts", "single-file.ts"]);
});
test("the list of own files is the only one: all are there, and what the page, the styles and the program name is on it", () => {
  const list = globalThis.LILINA_FILES, words = ["src/words/zh.ts", "src/words/en.ts"].map(read).join();
  for (const f of list) assert.ok(existsSync(new URL(f, root)), f);
  const named = [
    ...[...(read("index.html") + read("player.html")).matchAll(/(?:src|href)="(\.\/[^"]+)"/g)], ...[...read("styles.css").matchAll(/url\("(\.\/[^"]+)"/g)], ...[...words.matchAll(/manifest: "([^"]+)"/g)],
    ...readdirSync(new URL("src", root)).filter((f) => f.endsWith(".ts")).flatMap((f) => [...read(`src/${f}`).matchAll(/"(\.\/(?:assets|vendor)\/[^"]+)"/g)]),
  ].map((m) => m[1]).filter((f) => !f.startsWith("./dist/lilinas-adventure-"));
  assert.ok(named.length > 8);
  for (const f of named) assert.ok(list.includes(f), `${f} is not in own-files.js`);
  assert.doesNotMatch(read("service-worker.js"), /"\.\/(?:assets|vendor)\//);
});
