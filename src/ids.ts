// Names this app owns on a shared origin (localStorage keys, cache prefix).
// created 2026-12-25 by Claude Code
export const APP_NS = "lilinas-adventure-7c1e5b0f42a94d63";
/** dev and prod are two versions on one origin: what each keeps goes by its own names. Must match service-worker.js. */
export const IS_DEV = typeof location !== "undefined" && location.pathname.includes("/dev/");
export const SAVE_KEY = `${APP_NS}:project`;
/** How the editor draws scripts on this device; not part of a project. */
export const VIEW_KEY = `${APP_NS}:view`;
/** The keys for big models, and whether the project in the slot may use the network; not part of a project either. */
export const KEYS_KEY = `${APP_NS}:ai-keys`, NET_KEY = `${APP_NS}:net`;
/** Where the project is in a page that is only for playing: the id of its script tag. */
export const PROJECT_TAG = "lilinas-adventure-project";
/** An optional starting project for a single-file example. Each example has its own storage slot. */
export const EXAMPLE_PREFIX = "lilinas-example-";
/** As crypto.randomUUID(), which a page that did not come over https has not: a game that was exported can be anywhere. */
export function newId(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 15) | 64; b[8] = (b[8]! & 63) | 128;
  return Array.from(b, (x, i) => (i === 4 || i === 6 || i === 8 || i === 10 ? "-" : "") + (x + 256).toString(16).slice(1)).join("");
}
/** Must match service-worker.js. */
export const SHELL_CACHE_PREFIX = "lilinas-adventure-";
/** The files of the version that is running, for own-files.ts. The worker leaves it alone: must match service-worker.js. */
export const KEPT_CACHE = IS_DEV ? "lilinas-adventure-dev-kept" : "lilinas-adventure-kept";
