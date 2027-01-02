// Service worker: only the app shell. The one hash-named bundle names the cache; a new bundle means a new cache.
// prod (scope /) is cache first and revalidates in the background; dev (scope has /dev/) is network first.
// created 2026-12-25 by Claude Code, taken from the family sibling Lecture Slop (service-worker.js)

importScripts("./own-files.js");
const STATIC_PRECACHE = ["./", ...self.LILINA_FILES];

let CACHE_NAME = "lilinas-adventure-boot";
const SCOPE_IS_DEV = self.location.pathname.includes("/dev/");
// prod and dev share an origin, so their caches are named apart.
const OWN_PREFIX = SCOPE_IS_DEV ? "lilinas-adventure-dev-" : "lilinas-adventure-";
const KEPT = SCOPE_IS_DEV ? "lilinas-adventure-dev-kept" : "lilinas-adventure-kept"; // the page looks after that one: src/own-files.ts
const isOwnCache = (k) => k !== "lilinas-adventure-boot" && k !== KEPT && k.startsWith(OWN_PREFIX) && (SCOPE_IS_DEV || !k.startsWith("lilinas-adventure-dev-"));
// The dev host caches fixed file names for 600 s. Revalidate only the shell, keeping hashed bundles immutable.
const SHELL_URLS = new Set(STATIC_PRECACHE.map(path => new URL(path, self.location.href).href));
const SCOPE_PATH = self.location.pathname.replace(/[^/]*$/, "");

// The worker restarts from the top when idle: find our cache again instead of falling back to "boot".
let cacheNameResolved = null;
async function currentCacheName() {
  if (CACHE_NAME !== "lilinas-adventure-boot") return CACHE_NAME;
  if (!cacheNameResolved) cacheNameResolved = (async () => {
    const keys = (await caches.keys()).filter(isOwnCache);
    if (keys.length) CACHE_NAME = keys[keys.length - 1];
    return CACHE_NAME;
  })().finally(() => { cacheNameResolved = null; });
  return cacheNameResolved;
}

async function getCurrentBundleUrl() {
  const res = await fetch("./index.html", { cache: "no-store" });
  if (!res.ok) throw new Error("install: index.html fetch failed " + res.status);
  const html = await res.text();
  const m = html.match(/src="(\.\/dist\/lilinas-adventure-[a-z0-9-]+\.mjs)"/i);
  if (!m) throw new Error("install: entry ./dist/lilinas-adventure-*.mjs not found in index.html");
  return { html, bundleUrl: m[1] };
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const { bundleUrl } = await getCurrentBundleUrl();
    const bundleHash = bundleUrl.match(/lilinas-adventure-([a-z0-9-]+)\.mjs/i)?.[1] || "boot";
    CACHE_NAME = `${OWN_PREFIX}${bundleHash}`;
    const cache = await caches.open(CACHE_NAME);
    const urls = [...STATIC_PRECACHE, bundleUrl];
    await Promise.all(urls.map((u) =>
      fetch(u, { cache: "no-store" })
        .then((r) => (r.ok ? cache.put(u, r) : null))
        .catch((err) => console.warn("[SW] precache miss", u, err.message)),
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => (isOwnCache(k) || k === "lilinas-adventure-boot") && k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(SCOPE_PATH)) return;
  if (!SCOPE_IS_DEV && url.pathname.includes("/dev/")) return;
  // the page says so as it would to the browser: "no-store" asks the site and leaves the cache alone, "reload" asks the site and renews the cache
  if (req.cache === "no-store") return;
  const fixed = SCOPE_IS_DEV && SHELL_URLS.has(req.url);
  const p = SCOPE_IS_DEV || req.cache === "reload" ? networkFirst(req, fixed) : cacheFirst(req);
  // A fresh HTTP response can otherwise be reused from memory without even consulting this worker.
  event.respondWith(req.mode === "navigate" || fixed ? withNoStore(p) : p);
});

// Navigations are answered with no-store so that WebKit does not keep the page frozen in its back/forward cache.
async function withNoStore(p) {
  const r = await p;
  if (!(r instanceof Response)) return r;
  if (r.type === "opaqueredirect" || r.status < 200 || r.status > 599) return r;   // a redirect goes back as it is; rebuilding a status 0 response throws
  const h = new Headers();
  if (r.headers && typeof r.headers.forEach === "function") r.headers.forEach((v, k) => h.set(k, v));
  h.set("Cache-Control", "no-store");
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

async function cacheFirst(req) {
  const cache = await caches.open(await currentCacheName());
  const cached = await cache.match(req, { ignoreSearch: true });
  const networkPromise = fetch(req).then((resp) => {
    if (resp && resp.ok) cache.put(req, resp.clone()).catch(() => {});
    return resp;
  }).catch(() => null);
  if (cached) { networkPromise.catch(() => {}); return cached; }
  const resp = await networkPromise;
  if (resp) return resp;
  return navFallback(req, cache);
}

const NETWORK_FIRST_TIMEOUT_MS = self.__NETWORK_FIRST_TIMEOUT_MS ?? 60000;
async function networkFirst(req, fixed) {
  const cache = await caches.open(await currentCacheName());
  try {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), NETWORK_FIRST_TIMEOUT_MS);
    let resp;
    // A cold navigation can reuse an old HTTP entry whose hashed program has already left the site.
    const entry = SCOPE_IS_DEV && req.mode === "navigate";
    const policy = entry ? "no-store" : fixed && req.cache === "default" ? "no-cache" : req.cache;
    try { resp = await fetch(req, { signal: ac.signal, cache: policy }); }
    finally { clearTimeout(timer); }
    if (resp && resp.ok) {
      const put = cache.put(req, resp.clone()).catch(() => {});
      if (fixed || req.cache === "reload") await put; // even an immediate offline reload needs the new copy
    }
    return resp;
  } catch {
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    return navFallback(req, cache);
  }
}

async function navFallback(req, cache) {
  if (req.mode === "navigate") {
    const fallback = await cache.match("./index.html");
    if (fallback) return fallback;
  }
  return new Response("offline & not cached", { status: 503 });
}
