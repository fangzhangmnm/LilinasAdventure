// Names this app owns on a shared origin (localStorage keys, cache prefix).
// created 2026-12-25 by Claude Code
export const APP_NAME = "Lilina's Adventure";
export const APP_NS = "lilinas-adventure-7c1e5b0f42a94d63";
export const SAVE_KEY = `${APP_NS}:project`;
/** How the editor shows mathematics on this device; not part of a project. */
export const MATH_VIEW_KEY = `${APP_NS}:math-view`;
/** How the editor draws loops and ifs on this device; not part of a project. */
export const BARS_KEY = `${APP_NS}:bars`;
/** Must match service-worker.js. */
export const SHELL_CACHE_PREFIX = "lilinas-adventure-";
