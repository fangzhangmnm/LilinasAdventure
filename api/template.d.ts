import { type Value } from "./values.ts";
export interface Spec {
    fill: string;
    align: "<" | ">" | "^" | null;
    sign: "+" | " " | "-";
    width: number;
    comma: boolean;
    digits: number | null;
    kind: "f" | "%" | null;
    numeric: boolean;
}
export type Piece = string | {
    slot: string;
    spec: Spec | null;
};
export interface Template {
    pieces: Piece[]; /** One per name, in the order they first come up. A nameless hole is called #1, #2, ... */
    slots: string[];
}
export declare class TemplateError extends Error {
}
export declare function readTemplate(text: string): Template;
/** `notNumber`: a hole that wants a number got words; it is written as 0, like everywhere in Scratch. */
export declare function fill(t: Template, value: (slot: string) => Value, notNumber?: (slot: string, got: Value) => void): string;
