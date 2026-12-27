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
/** One character, or one whole hole, and where it stands in what was written: `{{` is one character that takes two places. */
export type Mark = {
    from: number;
    to: number;
} & ({
    char: string;
} | {
    slot: string;
    spec: Spec | null; /** As written, with its colon. */
    format: string;
});
export declare function readMarks(text: string): Mark[];
export declare function readTemplate(text: string): Template;
/** The text with one more hole at `at`, called after `name` as far as a hole can be. The slot of that name is used when `fits`
    says so; when it is taken by something else the new one is called name2, name3, ... */
export declare function withHole(text: string, at: number, name: string, fits: (slot: string) => boolean): {
    text: string;
    slot: string;
};
/** `notNumber`: a hole that wants a number got words; it is written as 0, like everywhere in Scratch. */
export declare function fill(t: Template, value: (slot: string) => Value, notNumber?: (slot: string, got: Value) => void): string;
