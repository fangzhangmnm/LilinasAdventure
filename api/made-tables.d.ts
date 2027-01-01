import * as Blockly from "blockly/core";
import { Control } from "./controls.ts";
import type { Giver } from "./dummies.ts";
import { type Option } from "./options.ts";
type State = Blockly.serialization.blocks.State;
export type Block = Blockly.BlockSvg & Giver & {
    /** What was typed into sockets that went away, and what their axes were called, in case that is undone. */
    typed: Map<string, State>;
    called: Map<string, string>;
};
export type Sized = Block & {
    axes: readonly string[];
};
export declare const HEAD = "HEAD";
/** At the end of the block, always both, so that nothing moves; one that can do nothing now is faint. */
export declare class Sign extends Control {
    readonly can: (b: Blockly.BlockSvg) => boolean;
    readonly says: string;
    constructor(sign: string, says: string, can: (b: Blockly.BlockSvg) => boolean, tap: (b: Blockly.BlockSvg) => void);
    protected initView(): void;
}
/** Takes away what is not wanted any more, and keeps what was typed there. */
export declare function clear(b: Block, want: ReadonlySet<string>): void;
/** The socket of that name, after all that are there. */
export declare function socket(b: Block, name: string, first: number, ...words: (string | [Blockly.Field, string])[]): void;
/** One step of the undo list. */
export declare function change(b: Block, keep: ReadonlySet<string>, to: () => void): void;
export declare const freeLetter: (b: Sized) => string;
/** Each one that is taken from the palette has axes of its own. */
export declare function renew(b: Sized, ids?: readonly string[]): void;
/** In print they are not on the block, but beside it while it is chosen; and there the conventions of any block are written out. */
export declare function printOptions(b: Blockly.BlockSvg): Option[];
export declare function registerMadeTables(): void;
export {};
