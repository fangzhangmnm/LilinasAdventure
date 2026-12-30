// Static server for the browser tests. created 2026-12-25 by Claude Code
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json", ".cur": "image/x-icon", ".woff2": "font/woff2" };
/** `newer`: path -> text that is served instead of what is on the disk, as when the site has moved on. The name is not one the app takes for a local one, so the service worker is there; browsers trust it all the same. */
export async function serve() {
  const newer = new Map();
  const root = decodeURIComponent(ROOT);
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^\/+/, "") || "index.html";
    try { const body = newer.get(path) ?? await readFile(join(root, path)); res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream", etag: `"${createHash("sha1").update(body).digest("hex")}"` }); res.end(body); }
    catch { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { newer, url: `http://127.0.0.1:${server.address().port}/`, siteUrl: `http://lilina.localhost:${server.address().port}/`, close: () => server.close() };
}
