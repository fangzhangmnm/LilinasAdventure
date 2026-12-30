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
export interface Supplier {
    key: keyof typeof T.suppliers;
    stands: Shelf[];
}
/** Of which origin a stand is (origins.ts). Stands of one origin have one colour and stay stands of their own. */
declare const HOME: {
    readonly talk: "looks";
    readonly motion: "motion";
    readonly looks: "looks";
    readonly touch: "sensing";
    readonly camera: "looks";
    readonly input: "sensing";
    readonly sound: "sound";
    readonly control: "control";
    readonly state: "variable";
    readonly logic: "operator";
    readonly words: "operator";
    readonly custom: "custom";
    readonly life: "control";
    readonly message: "event";
    readonly arithmetic: "science";
    readonly algebra: "science";
    readonly trigonometry: "science";
    readonly counting: "science";
    readonly complex: "science";
    readonly calculus: "science";
    readonly statistics: "science";
    readonly matrices: "science";
    readonly nature: "science";
    readonly random: "science";
    readonly beyond: "science";
    readonly embedded: "embedded";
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
export declare const SUPPLIERS: readonly Supplier[];
export declare const SHELVES: readonly Shelf[];
/** Where the functions of op_fn1, op_fn2 and op_fn3 are at home. Those of one menu are all in one place. */
export declare function standOfFn(FN: string): Stand;
export {};
