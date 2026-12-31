export declare const APP_NS = "lilinas-adventure-7c1e5b0f42a94d63";
export declare const SAVE_KEY = "lilinas-adventure-7c1e5b0f42a94d63:project";
/** How the editor draws scripts on this device; not part of a project. */
export declare const VIEW_KEY = "lilinas-adventure-7c1e5b0f42a94d63:view";
/** Where the project is in a page that is only for playing: the id of its script tag. */
export declare const PROJECT_TAG = "lilinas-adventure-project";
/** As crypto.randomUUID(), which a page that did not come over https has not: a game that was exported can be anywhere. */
export declare function newId(): string;
/** Must match service-worker.js. */
export declare const SHELL_CACHE_PREFIX = "lilinas-adventure-";
/** The files of the version that is running, for own-files.ts. The worker leaves it alone: must match service-worker.js. */
export declare const KEPT_CACHE = "lilinas-adventure-kept";
