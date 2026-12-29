// Service worker: only the app shell. The one hash-named bundle names the cache; a new bundle means a new cache.
// prod (scope /) is cache first and revalidates in the background; dev (scope has /dev/) is network first.
// created 2026-12-25 by Claude Code, taken from the family sibling Lecture Slop (service-worker.js)

const STATIC_PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./manifest.en.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./styles.css",
  "./boot-guard.js",
  "./assets/flag.svg",
  "./assets/director.png",
  "./assets/stop.svg",
  "./vendor/blockly-media/sprites.svg",
  "./vendor/blockly-media/delete-icon.svg",
  "./vendor/blockly-media/dropdown-arrow.svg",
  "./vendor/blockly-media/foldout-icon.svg",
  "./vendor/blockly-media/resize-handle.svg",
  "./vendor/blockly-media/handopen.cur",
  "./vendor/blockly-media/handclosed.cur",
  "./vendor/blockly-media/handdelete.cur",
  "./vendor/katex/katex.min.js",
  "./vendor/katex/katex.min.css",
  "./vendor/katex/fonts/KaTeX_AMS-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2",
  "./vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2",
  "./vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Main-Bold.woff2",
  "./vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2",
  "./vendor/katex/fonts/KaTeX_Main-Italic.woff2",
  "./vendor/katex/fonts/KaTeX_Main-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2",
  "./vendor/katex/fonts/KaTeX_Math-Italic.woff2",
  "./vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2",
  "./vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2",
  "./vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Script-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Size1-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Size2-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Size3-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Size4-Regular.woff2",
  "./vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2",
];

let CACHE_NAME = "lilinas-adventure-boot";
const SCOPE_IS_DEV = self.location.pathname.includes("/dev/");
// prod and dev share an origin, so their caches are named apart.
const OWN_PREFIX = SCOPE_IS_DEV ? "lilinas-adventure-dev-" : "lilinas-adventure-";
const isOwnCache = (k) => k !== "lilinas-adventure-boot" && k.startsWith(OWN_PREFIX) && (SCOPE_IS_DEV || !k.startsWith("lilinas-adventure-dev-"));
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

let updateAnnounced = false;
async function notifyUpdate(url) {
  if (updateAnnounced) return;
  updateAnnounced = true;
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const c of clients) c.postMessage({ type: "asset-updated", url });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(SCOPE_PATH)) return;
  if (!SCOPE_IS_DEV && url.pathname.includes("/dev/")) return;
  const p = SCOPE_IS_DEV ? networkFirst(req) : cacheFirst(req);
  event.respondWith(req.mode === "navigate" ? withNoStore(p) : p);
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
    if (resp && resp.ok) {
      if (cached) {
        const cE = cached.headers.get("etag"), fE = resp.headers.get("etag");
        const cL = cached.headers.get("content-length"), fL = resp.headers.get("content-length");
        const changed = (cE && fE && cE !== fE) || (!cE && cL && fL && cL !== fL);
        if (changed) notifyUpdate(req.url).catch(() => {});
      }
      cache.put(req, resp.clone()).catch(() => {});
    }
    return resp;
  }).catch(() => null);
  if (cached) { networkPromise.catch(() => {}); return cached; }
  const resp = await networkPromise;
  if (resp) return resp;
  return navFallback(req, cache);
}

const NETWORK_FIRST_TIMEOUT_MS = self.__NETWORK_FIRST_TIMEOUT_MS ?? 60000;
async function networkFirst(req) {
  const cache = await caches.open(await currentCacheName());
  try {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), NETWORK_FIRST_TIMEOUT_MS);
    let resp;
    try { resp = await fetch(req, { signal: ac.signal }); } finally { clearTimeout(timer); }
    if (resp && resp.ok) cache.put(req, resp.clone()).catch(() => {});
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

self.addEventListener("message", (event) => {
  if (event.data?.type === "skip-waiting") self.skipWaiting();
});
