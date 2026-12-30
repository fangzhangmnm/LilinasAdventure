// Page side of the PWA shell: registers the service worker and finds out about new versions, in one way: does the site's page still name
// the program that is running here? Asked shortly after the start, on coming back to the page and every 10 minutes.
// created 2026-12-25 by Claude Code, taken from the family sibling Lecture Slop (src/pwa-shell.ts)
import { SHELL_CACHE_PREFIX } from "./ids.ts";
import { isSingleFile, renewOwnFiles, siteMovedOn } from "./own-files.ts";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", ""]);

export interface PwaShellOptions {
  onUpdateAvailable: () => void;
  onBeforeReload?: () => void | Promise<void>;
}
export interface PwaShell {
  /** Load the version the site has now. */
  reload: () => Promise<void>;
  /** Way out when stuck on an old version: drop this app's own worker and shell cache, then load again. Saved work is not touched. */
  forceReset: () => Promise<void>;
  /** "found" = a new version is ready; "latest"; "unavailable" = no worker (localhost, unsupported). */
  checkForUpdate: () => Promise<"found" | "latest" | "unavailable">;
}

export function initPwaShell(opts: PwaShellOptions): PwaShell {
  const onSite = !isSingleFile && "serviceWorker" in navigator && !LOCAL_HOSTS.has(location.hostname);

  const settle = (p: void | Promise<void>, ms: number) => Promise.race([Promise.resolve(p).catch(() => undefined), new Promise<void>((r) => setTimeout(r, ms))]);

  async function reload(): Promise<void> {
    await settle(opts.onBeforeReload?.(), 4000);
    await settle(renewOwnFiles(), 8000); // without a network what is there is loaded again
    location.reload();
  }

  // This chain must not fail silently: the flush has a time limit, the navigation has a watchdog, and the page says ?reset= when it is back.
  // Only our own things: siblings share this origin, and caches and workers are per origin.
  async function clearOwnShell(): Promise<void> {
    if (navigator.serviceWorker) { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.unregister().catch(() => {}); }
    if (typeof caches !== "undefined") for (const k of await caches.keys()) { if (k.startsWith(SHELL_CACHE_PREFIX)) await caches.delete(k).catch(() => {}); }
  }
  async function forceReset(): Promise<void> {
    await settle(opts.onBeforeReload?.(), 4000);
    try { await clearOwnShell(); } catch { /* best-effort — reload anyway */ }
    const target = `${location.pathname}?reset=${Date.now()}`;
    setTimeout(() => location.replace(target), 150);
    setTimeout(() => { location.href = target; }, 2500);
  }

  async function checkForUpdate(): Promise<"found" | "latest" | "unavailable"> {
    if (!onSite) return "unavailable";
    try { return await siteMovedOn() ? "found" : "latest"; } catch { return "unavailable"; }
  }

  let told = false, asked = -Infinity;
  async function look(): Promise<void> {
    if (told || performance.now() - asked < 60_000) return; // coming back to the page is several events, and often
    asked = performance.now();
    if (await checkForUpdate() !== "found" || told) return;
    told = true;
    opts.onUpdateAvailable();
  }

  if (onSite) {
    navigator.serviceWorker.register("./service-worker.js").catch((err: unknown) => { console.warn("[pwa] SW register failed", err); });
    setTimeout(look, 3000);
    setInterval(look, 10 * 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void look(); });
    window.addEventListener("focus", () => void look());
  }

  return { reload, forceReset, checkForUpdate };
}
