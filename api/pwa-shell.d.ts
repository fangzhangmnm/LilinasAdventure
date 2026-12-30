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
export declare function initPwaShell(opts: PwaShellOptions): PwaShell;
