import * as Blockly from "blockly/core";
import { LinesDrag } from "./block-lines.ts";
import { type BlockState } from "./project.ts";
import { type Table } from "./table-look.ts";
type Block = Blockly.BlockSvg;
type Point = {
    x: number;
    y: number;
};
export declare const isTable: (b: Blockly.Block | null | undefined) => b is Table;
/** The table and the place that this block is in, itself and not something around it. */
export declare function placeOf(b: Blockly.Block | null): {
    table: Table;
    at: number[];
} | null;
export declare const numberState: (NUM: number | string) => BlockState;
/** `cells`: by the name of the place, what is typed there. `fill`: what is in all the others, if not 0. */
export declare const tableState: (shape: readonly number[], cells: ReadonlyMap<string, number | string>, fill?: number | string) => BlockState;
/** The next place on this page, or the one before; none at the end. An expression is stepped over: there is nothing to type. What is not in sight comes into it. */
export declare function typeNext(table: Table, at: readonly number[], back: boolean): void;
/** There is no keyboard to type on, so a sheet with keys comes up: the same that Blockly goes by. */
export declare const coarse: () => boolean;
/** What has no place any more is put down next to it. */
export declare function setShape(b: Table, shape: readonly number[]): void;
export declare function fold(b: Table, yes: boolean): void;
/** So that this one can be seen: whatever it is in is unfolded, and open at its place. */
export declare function unfoldAround(b: Blockly.Block): void;
/** One scale for all of these, the one that the first of them has; or, for one, a scale of its own that begins as that. All are shown as pictures, for that is what it is about. */
export declare function shareScale(tables: readonly Table[]): void;
/** Everything that is in `from` goes to the places from there on, the empty ones too; and it is gone. True: it was done. */
export declare function spread(on: Table, at: readonly number[], from: Table): boolean;
/** The same with a copy that is no block yet. */
export declare function spreadState(on: Table, at: readonly number[], state: BlockState): boolean;
export declare function pasteText(on: Table, at: readonly number[], text: string): void;
/** The place at this point of the workspace. The gaps between them belong to the one before. */
export declare function under(table: Table, p: Point): number[] | null;
export declare const tableHand: (b: Block) => LinesDrag;
export declare function registerTableBlocks(): void;
export {};
