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
export type Stand = keyof typeof STANDS;
export interface Shelf {
    key: Stand;
    contents: Item[];
}
export interface Supplier {
    key: keyof typeof T.suppliers;
    stands: Shelf[];
}
/** Whose colour is whose. */
export declare const STANDS: {
    readonly talk: "#35ab8e";
    readonly motion: "#4c8ff0";
    readonly looks: "#9270e6";
    readonly touch: "#e8716b";
    readonly camera: "#e0608a";
    readonly input: "#4aa8cf";
    readonly sound: "#cc62c8";
    readonly control: "#f29c27";
    readonly state: "#f07f2e";
    readonly logic: "#4fb45c";
    readonly words: "#2fa593";
    readonly custom: "#e8505b";
    readonly life: "#7a6fd8";
    readonly message: "#e3ae0b";
    readonly arithmetic: "#7b8897";
    readonly algebra: "#8b8474";
    readonly trigonometry: "#6c8d89";
    readonly counting: "#917f8b";
    readonly complex: "#7a80a1";
    readonly calculus: "#8d7a6c";
    readonly statistics: "#728b77";
    readonly matrices: "#6c869f";
    readonly nature: "#987c73";
    readonly random: "#837e99";
    readonly beyond: "#7e8683";
    readonly embedded: "#5f7285";
};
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
