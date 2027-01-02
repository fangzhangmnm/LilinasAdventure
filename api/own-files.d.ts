import "../own-files.js";
import { type Files } from "./single-file.ts";
export declare const openBundledEditor: (() => Promise<void>) | undefined;
export declare const isSingleFile: boolean;
export declare function ownFile(path: string): string;
/** The site has moved on: its files are no longer the ones this page runs. */
export declare class OtherVersion extends Error {
}
/** Does the site have another version by now? Fails without a network. */
export declare function siteMovedOn(): Promise<boolean>;
/** The service worker's set becomes what the site has now, so that the next load is all of one version. */
export declare function renewOwnFiles(): Promise<void>;
/** Puts this version on the shelf if it is not there, and takes off those that no open page runs. */
export declare function keepOwnFiles(): Promise<void>;
/** All of them, the program too, and of this very version. */
export declare const ownFiles: () => Promise<Files>;
