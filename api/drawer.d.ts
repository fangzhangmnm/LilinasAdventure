import * as Blockly from "blockly/core";
type Placed = Blockly.blockRendering.Field | Blockly.blockRendering.InlineInput;
/** A call of a custom block: which of its sockets are for parameters that have a default (procedure-blocks.ts). */
export type HasAsides = Blockly.Block & {
    asides?: ReadonlySet<string>;
};
/** The input whose tiles are in the drawer, and the one with the menu of what a round of a loop takes (pace-blocks.ts). */
export declare const ASIDE = "ASIDE", PACE_ASIDE = "PACE_ASIDE";
export declare const isAside: (i: Blockly.Input) => boolean;
/** The block that a value lies in, as it is seen. */
export declare const hostOf: (b: Blockly.Block) => Blockly.Block | null;
/** Words that go by what is in the block. With none it is not there. */
export declare class SaidField extends Blockly.FieldLabel {
    private readonly say;
    constructor(say: (b: Blockly.Block, name: string) => string);
    isSerializable(): boolean;
    get said(): string;
    /** Asked when the block is laid out (block-look.ts). */
    isVisible(): boolean;
}
export declare class MarkField extends SaidField {
    static fromJson(): MarkField;
    initView(): void;
    get letter(): string;
}
/** What is in the drawer of this block, each thing where it belongs, and how large the whole is; null while it is closed. */
export declare function layDrawer(b: Blockly.BlockSvg, c: Blockly.blockRendering.ConstantProvider): {
    parts: Placed[];
    x: number;
    y: number;
    w: number;
    h: number;
} | null;
/** `busy`: something is in the hand. `changed`: one was opened or closed, or is somewhere else. */
export declare function openDrawers(ws: Blockly.WorkspaceSvg, busy: () => boolean, changed: () => void): void;
/** An input that was just made: seen if the drawer is open. */
export declare const putAside: (i: Blockly.Input) => void;
/** What is in it is not seen until it is opened, and nothing is dropped into it. */
export declare function keepShut(b: Blockly.BlockSvg): void;
/** `quietly`: without a step in the undo list; given, because where that is from needs this file. */
export declare function registerKeywords(quietly: (run: () => void) => void): void;
export {};
