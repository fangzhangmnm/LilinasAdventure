import { type CurveName } from "./calc.ts";
import { type Origin } from "./origins.ts";
import { T } from "./strings.ts";
type Json = Record<string, unknown>;
export interface Item {
    kind: "block" | "label" | "button" | "own";
    type?: string;
    inputs?: Record<string, Json>;
    fields?: Json;
    extraState?: Json;
    text?: string;
    callbackkey?: string;
    "web-class"?: string;
}
export interface Shelf {
    key: Stand;
    contents: Item[];
}
/** `ours`: what everything is made with. Its stands are always there to be pressed; those of the others are folded up until somebody wants them (palette.ts), and one with a single stand is that stand. */
export interface Supplier {
    key: keyof typeof T.suppliers;
    ours?: true;
    stands: Shelf[];
}
/** Of which origin a stand is (origins.ts). Stands of one origin have one colour and stay stands of their own. */
declare const HOME: {
    readonly motion: "motion";
    readonly talk: "talk";
    readonly looks: "looks";
    readonly camera: "camera";
    readonly sound: "sound";
    readonly sensing: "sensing";
    readonly lifecycle: "event";
    readonly control: "control";
    readonly state: "variable";
    readonly logic: "operator";
    readonly words: "words";
    readonly message: "event";
    readonly custom: "custom";
    readonly debug: "debug";
    readonly arithmetic: "science";
    readonly functions: "science";
    readonly higher: "science";
    readonly linear: "science";
    readonly probability: "science";
    readonly nature: "science";
    readonly dynamics: "science";
    readonly signals: "science";
    readonly encoding: "information";
    readonly cryptography: "information";
    readonly chance: "information";
    readonly datetime: "information";
    readonly graphics: "graphics";
    readonly learning: "learning";
    readonly ai: "ai";
    readonly microbit: "embedded";
};
export type Stand = keyof typeof HOME;
/** The colour of each stand. */
export declare const STANDS: Record<Stand, string>;
/** The origin of a block, by the name of its style: that of its stand, or of an origin that has no stand. Not of what is typed into. */
export declare function originOf(style: string): Origin | undefined;
export declare const SOON = "LA_SOON";
export type Soon = keyof typeof T.soon;
/** Which one it is, if it is one of those. */
export declare const soonOf: (q: Item) => string | undefined;
/** Small ones that stand side by side, as many as there is room for. */
export declare const ABREAST: readonly (readonly string[])[];
/** The same, and in the lists of the others they are as they were: each is a block of its own there. By what is picked on it, where that says what it is (keyOf in swap-groups.ts). */
export declare const BESIDE: readonly (readonly string[])[];
/** At the end of the blocks a person made. */
export declare const WITH_OWN: readonly Item[];
export declare const SUPPLIERS: readonly Supplier[];
export declare const SHELVES: readonly Shelf[];
/** Where the curves of a field are at home: what a neural network is made of is of the learning. Those of one menu are of one field. */
export declare const standOfCurve: (FN: CurveName) => Stand;
/** Where the functions of op_fn1, op_fn2 and op_fn3 are at home. Those of one menu are all in one place. Of what the sciences have as well: the one that is not theirs. */
export declare function standOfFn(FN: string): Stand;
type Like = {
    type: string;
    fields?: Record<string, unknown>;
    extraState?: unknown;
    inputs?: unknown;
};
/** Whether it is of the sciences, by what is written of it. */
export declare const isOfScience: (q: Like) => boolean;
/** As it is taken from the palette: what is in one of the sciences is there as an example, and stays there. The usual numbers of a formula of some field are no example. */
export declare function withoutSample<Q extends Like>(q: Q): Q;
export {};
