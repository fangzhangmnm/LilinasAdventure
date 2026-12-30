import * as Blockly from "blockly/core";
type Json = Record<string, unknown>;
export declare const SWAP = "SWAP", OTHER = "=";
export declare const keyOfBlock: (b: Blockly.Block) => string;
/** What to call this block to somebody who does not see it. */
export declare function nameOfBlock(b: {
    type: string;
    fields?: Record<string, unknown>;
}): string;
/** The others in the list of a menu that says what its block is, in the order of the group. `own`: what it has itself. */
export declare function withOthers(type: string, held: string, own: [string, string][]): [string, string][];
export declare class SwapField extends Blockly.FieldDropdown {
    isSerializable(): boolean;
    private readonly word;
    static fromJson(options: object): SwapField;
    constructor(key: string, word: string);
    initView(): void;
    protected getText_(): string | null;
    /** In a formula its word is hidden and only an arrow is there (formula-look.ts): the list opens at that. */
    getScaledBBox(): Blockly.utils.Rect;
    protected onItemSelected_(_menu: Blockly.Menu, item: Blockly.MenuItem): void;
}
/** Filled in by the palette: shows another one of a group there. */
export declare const inPalette: {
    show: (_b: Blockly.BlockSvg, _key: string) => void;
};
export declare function swapTo(b: Blockly.BlockSvg | null, key: string): void;
/** The definitions of all blocks, those that are in a group with the word that opens the list in them. */
export declare function withSwaps<D extends Json>(all: readonly D[], ways: (type: string, way: string) => string): D[];
export {};
