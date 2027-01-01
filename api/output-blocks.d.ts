import * as Blockly from "blockly/core";
import { type Giver } from "./dummies.ts";
import { type Outs } from "./outputs.ts";
import { type Answer, type Param } from "./procedures.ts";
import { type BlockState } from "./project.ts";
export type Source = Blockly.BlockSvg & Giver & {
    outs?: Outs;
};
type Answers = Source & {
    site?: string;
    answers?: readonly Answer[];
};
/** Outputs reach the stack below their source. A loop piece reaches its body instead. */
export declare function reaches(source: Blockly.Block, b: Blockly.Block, within?: string | null): boolean;
/** Whether a piece in the hand means something in a socket of this block. Anything else in the hand may go there. */
export declare function mayGo(held: Blockly.Block, socket: Blockly.Block): boolean;
/** What the blocks above `b` have given by then, as the names a custom block takes: for one that is made of `b` and what comes after it. */
export declare function outputsAbove(b: Blockly.Block): Param[];
/** Copies on their way to another sprite: a piece whose block does not come along is left behind. */
export declare function withoutLost(blocks: BlockState[]): void;
/** Once per workspace. Not while something is in the hand: where it is going is not known yet. */
export declare function setUpOutputs(ws: Blockly.WorkspaceSvg): void;
/** A call changes its row whenever its definition changes. lay() has removed the old row. */
export declare function drawAnswers(b: Answers, answers: readonly Answer[]): void;
/** The row, under all else there is; and those that are in the drawer. */
export declare function drawOutputs(b: Source, colour?: string): void;
/** What a block with outputs has besides the row, once. */
export declare function giveOutputs(b: Source): void;
export declare function registerOutputBlocks(): void;
export {};
