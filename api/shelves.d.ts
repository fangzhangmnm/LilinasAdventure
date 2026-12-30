import { T } from "./strings.ts";
type Json = Record<string, unknown>;
export interface Item {
    kind: "block" | "label";
    type?: string;
    inputs?: Record<string, Json>;
    fields?: Json;
    text?: string;
    "web-class"?: string;
}
/** `look`: whose colour it has in the list on the left (COLOURS in block-defs.ts). */
export interface Shelf {
    key: keyof typeof T.palette;
    look: string;
    contents: Item[];
}
export declare const SHELVES: readonly Shelf[];
export {};
