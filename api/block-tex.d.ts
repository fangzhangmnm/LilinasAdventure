import type { BlockState } from "./project.ts";
/** How tightly a piece holds together. Where something tighter is wanted, it gets brackets. "atom": may carry an exponent. */
export declare const LEVEL: {
    readonly cases: 0;
    readonly or: 1;
    readonly and: 2;
    readonly not: 3;
    readonly compare: 4;
    readonly sum: 5;
    readonly mod: 6;
    readonly product: 7;
    readonly whole: 8;
    readonly atom: 9;
};
type Level = (typeof LEVEL)[keyof typeof LEVEL];
/** What a piece begins and ends with, as far as its neighbours care. "fraction": of two plain numbers. "sum": of a \\sum or \\prod, which would take in what is multiplied after it. */
type Edge = "digit" | "fraction" | "minus" | "sum" | "other";
export interface Piece {
    tex: string;
    level: Level;
    first: Edge;
    last: Edge; /** Taller than a line: brackets around it grow. */
    tall: boolean; /** Of a piece that is cases: its rows, so that cases in its last row can go on with their own. */
    rows?: [value: string, when: string][];
}
type Beside = "after a sign" | "before a factor" | undefined;
/** The piece in an input. `least`: the level it needs to stand there bare; 0 where the drawing itself holds it together. */
export type Put = (input: string, least?: number, beside?: Beside) => Piece;
/** `field`: what is picked on the block itself. `named`: a name, drawn in the colour of the block. */
export type Rule = (put: Put, field: (name: string) => string, named: (text: string) => Piece) => Piece;
/** A block that is no mathematics: its name in a small box. `ink`: the colour of the words. */
export interface Leaf {
    text: string;
    fill: string;
    ink: string;
}
/** Pieces carry data-b="i" in the drawing, cases inside cases in several places; blocks[i] is the block. An index, because ids have commas and braces in them. */
export interface BlockTex {
    tex: string;
    blocks: BlockState[];
}
/** Things in brackets of their own: |a|, a floor, the arguments of a function. */
export declare function enclose(open: string, inside: Piece[], close: string): Piece;
/** `name`: \sin, or \operatorname{round} */
export declare function call(name: string, args: Piece[]): Piece;
export declare const RULES: Readonly<Record<string, Rule>>;
/** `leaf` says what to call a block that has no rule. Colours are #rrggbb. */
export declare function blockTex(root: BlockState, leaf: (b: BlockState) => Leaf, rules?: Readonly<Record<string, Rule>>): BlockTex;
/** For KaTeX's `trust`: the one command that writes data-b, and no other. */
export declare const trust: (c: {
    command: string;
}) => boolean;
export {};
