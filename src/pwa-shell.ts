// Page side of the PWA shell: registers the service worker and finds out about new versions four ways
// (waiting worker on cold start, updatefound, message from the worker, coming back to the foreground / every 10 minutes).
// created 2026-12-25 by Claude Code, taken from the family sibling Lecture Slop (src/pwa-shell.ts)
import { SHELL_CACHE_PREFIX } from "./ids.ts";
import { isSingleFile } from "./own-files.ts";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", ""]);

export interface PwaShellOptions {
  onUpdateAvailable: () => void;
  onForeground?: () => void;
  onBeforeReload?: () => void | Promise<void>;
}
export interface PwaShell {
  readonly isDevRoute: boolean;
  /** Switch to the waiting worker and reload. */
  reload: () => Promise<void>;
  /** Way out when stuck on an old version: drop this app's own worker and shell cache, then load again. Saved work is not touched. */
  forceReset: () => Promise<void>;
  /** "found" = a new version is ready; "latest"; "unavailable" = no worker (localhost, unsupported). */
  checkForUpdate: () => Promise<"found" | "latest" | "unavailable">;
}

export function initPwaShell(opts: PwaShellOptions): PwaShell {
  const isDevRoute = location.pathname.includes("/dev/") || LOCAL_HOSTS.has(location.hostname);
  let registration: ServiceWorkerRegistration | null = null;

  async function reload(): Promise<void> {
    try { await opts.onBeforeReload?.(); } catch { /* reload anyway */ }
    const reg = registration ?? (await navigator.serviceWorker?.getRegistration()) ?? null;
    if (!reg || !reg.waiting) { location.reload(); return; }
    let done = false;
    const doReload = () => { if (done) return; done = true; location.reload(); };
    navigator.serviceWorker.addEventListener("controllerchange", doReload, { once: true });
    reg.waiting.postMessage({ type: "skip-waiting" });
    setTimeout(doReload, 5000);
  }

  // This chain must not fail silently: the flush has a time limit, the navigation has a watchdog, and the page says ?reset= when it is back.
  // Only our own things: siblings share this origin, and caches and workers are per origin.
  async function clearOwnShell(): Promise<void> {
    if (navigator.serviceWorker) { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.unregister().catch(() => {}); }
    if (typeof caches !== "undefined") for (const k of await caches.keys()) { if (k.startsWith(SHELL_CACHE_PREFIX)) await caches.delete(k).catch(() => {}); }
  }
  async function forceReset(): Promise<void> {
    const settle = (p: void | Promise<void>, ms: number) => Promise.race([Promise.resolve(p).catch(() => undefined), new Promise<void>((r) => setTimeout(r, ms))]);
    await settle(opts.onBeforeReload?.(), 4000);
    try { await clearOwnShell(); } catch { /* best-effort — reload anyway */ }
    const target = `${location.pathname}?reset=${Date.now()}`;
    setTimeout(() => location.replace(target), 150);
    setTimeout(() => { location.href = target; }, 2500);
  }

  async function checkForUpdate(): Promise<"found" | "latest" | "unavailable"> {
    const reg = registration ?? (await navigator.serviceWorker?.getRegistration()) ?? null;
    if (!reg) return "unavailable";
    if (reg.waiting) return "found";
    try { await reg.update(); } catch { return "unavailable"; }
    if (reg.waiting) return "found";
    const sw = reg.installing;
    if (!sw) return "latest";
    return await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(reg.waiting ? "found" : "latest"), 15000);
      sw.addEventListener("statechange", () => {
        if (sw.state === "installed") { clearTimeout(timer); resolve("found"); }
        else if (sw.state === "redundant") { clearTimeout(timer); resolve("latest"); }
      });
    });
  }

  const onFg = () => {
    registration?.update().catch(() => {});
    opts.onForeground?.();
  };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") onFg(); });
  window.addEventListener("focus", onFg);

  if (!isSingleFile && "serviceWorker" in navigator && !LOCAL_HOSTS.has(location.hostname)) {
    navigator.serviceWorker.addEventListener("message", (e: MessageEvent) => {
      if ((e.data as { type?: string } | null)?.type === "asset-updated") opts.onUpdateAvailable();
    });
    navigator.serviceWorker.register("./service-worker.js").then((reg) => {
      registration = reg;
      if (reg.waiting && navigator.serviceWorker.controller) opts.onUpdateAvailable();
      reg.addEventListener("updatefound", () => {
        const sw = reg.installing;
        if (!sw) return;
        sw.addEventListener("statechange", () => {
          if (sw.state === "installed" && navigator.serviceWorker.controller) opts.onUpdateAvailable();
        });
      });
      setInterval(() => { reg.update().catch(() => {}); }, 10 * 60 * 1000);
    }).catch((err: unknown) => { console.warn("[pwa] SW register failed", err); });
  }

  return { isDevRoute, reload, forceReset, checkForUpdate };
}
