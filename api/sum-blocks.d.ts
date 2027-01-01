import * as Blockly from "blockly/core";
import { LinesDrag } from "./block-lines.ts";
import { type Giver } from "./dummies.ts";
import { type BlockState } from "./project.ts";
/** An oscilloscope has it with the rest of what it is. */
export type Sum = Blockly.BlockSvg & Giver & {
    index?: string;
    number?: number;
    shape?: {
        number?: number;
    };
};
/** The numbers of those that have no name now. */
export declare const numbersOn: (ws: Blockly.Workspace, but?: Blockly.Block) => Set<number>;
/** Dragged by one of its tiles, a block stays and a piece comes off. */
export declare class TileDrag extends LinesDrag {
    protected getTargetBlock(): Blockly.BlockSvg;
}
/** A copy counts for itself: its sums, the lines of its formulas, the axes of its tables and loops, the outputs of its blocks, its scopes, and its custom blocks, get ids of their own, and the pieces in it go with them. A board in it is empty.
    Every copy, to this sprite or another one, comes through here before it is put on a workspace. What is copied
    together goes in together: a call then belongs to the definition that was copied with it. `taken`: the numbers of the nameless where it goes;
    what is copied keeps its own unless it is one of those. */
export declare function freshCopy(states: BlockState[], taken: ReadonlySet<number>): BlockState[];
/** For copies that are put on this workspace later, one after the other. */
export declare function copier(ws: Blockly.Workspace): (b: BlockState) => BlockState;
/** What a block with a letter that counts has of it, and how that is saved. */
export declare function giveLetter(b: Sum): void;
/** In the palette it is a copy that is asked for. */
export declare const letterOf: (b: Sum) => {
    index: string;
    number?: number;
} | null;
export declare function registerSumBlocks(): void;
