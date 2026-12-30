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
/** Where a block comes from: that is what its colour says (ai-docs/golden/04-UI规范之积木.svg). The first nine are Scratch's, but for `operator`; `science` is one colour for all of it. */
export declare const ORIGINS: {
    readonly motion: "#4c97ff";
    readonly looks: "#9966ff";
    readonly sound: "#cf63cf";
    readonly event: "#ffbf00";
    readonly control: "#ffab19";
    readonly sensing: "#5cb1d6";
    readonly operator: "#2fae93";
    readonly variable: "#ff8c1a";
    readonly custom: "#ff6680";
    readonly shared: "#b8324a";
    readonly science: "#66738c";
    readonly embedded: "#5f7285";
};
/** Whose colour is whose. Stands of one origin have one colour and stay stands of their own. */
export declare const STANDS: {
    readonly talk: "#9966ff";
    readonly motion: "#4c97ff";
    readonly looks: "#9966ff";
    readonly touch: "#5cb1d6";
    readonly camera: "#9966ff";
    readonly input: "#5cb1d6";
    readonly sound: "#cf63cf";
    readonly control: "#ffab19";
    readonly state: "#ff8c1a";
    readonly logic: "#2fae93";
    readonly words: "#2fae93";
    readonly custom: "#ff6680";
    readonly life: "#ffab19";
    readonly message: "#ffbf00";
    readonly arithmetic: "#66738c";
    readonly algebra: "#66738c";
    readonly trigonometry: "#66738c";
    readonly counting: "#66738c";
    readonly complex: "#66738c";
    readonly calculus: "#66738c";
    readonly statistics: "#66738c";
    readonly matrices: "#66738c";
    readonly nature: "#66738c";
    readonly random: "#66738c";
    readonly beyond: "#66738c";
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
