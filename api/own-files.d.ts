import "../own-files.js";
import { type Files } from "./single-file.ts";
export declare const isSingleFile: boolean;
export declare function ownFile(path: string): string;
/** The site has moved on: its files are no longer the ones this page runs. */
export declare class OtherVersion extends Error {
}
/** All of them, the program too, and of this very version. */
export declare function ownFiles(): Promise<Files>;
