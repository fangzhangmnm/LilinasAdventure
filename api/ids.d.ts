export declare const APP_NS = "lilinas-adventure-7c1e5b0f42a94d63";
/** dev and prod are two versions on one origin: what each keeps goes by its own names. Must match service-worker.js. */
export declare const IS_DEV: boolean;
export declare const SAVE_KEY = "lilinas-adventure-7c1e5b0f42a94d63:project";
/** How the editor draws scripts on this device; not part of a project. */
export declare const VIEW_KEY = "lilinas-adventure-7c1e5b0f42a94d63:view";
/** The keys for big models, and whether the project in the slot may use the network; not part of a project either. */
export declare const KEYS_KEY = "lilinas-adventure-7c1e5b0f42a94d63:ai-keys", NET_KEY = "lilinas-adventure-7c1e5b0f42a94d63:net";
/** Where the project is in a page that is only for playing: the id of its script tag. */
export declare const PROJECT_TAG = "lilinas-adventure-project";
/** An optional starting project for a single-file example. Each example has its own storage slot. */
export declare const EXAMPLE_PREFIX = "lilinas-example-";
/** As crypto.randomUUID(), which a page that did not come over https has not: a game that was exported can be anywhere. */
export declare function newId(): string;
/** Must match service-worker.js. */
export declare const SHELL_CACHE_PREFIX = "lilinas-adventure-";
/** The files of the version that is running, for own-files.ts. The worker leaves it alone: must match service-worker.js. */
export declare const KEPT_CACHE: string;
