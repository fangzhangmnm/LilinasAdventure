import * as Blockly from "blockly/core";
type Placed = Blockly.blockRendering.Field | Blockly.blockRendering.InlineInput;
/** The input whose tiles are in the drawer. */
export declare const ASIDE = "ASIDE";
export declare const isAside: (i: Blockly.Input) => boolean;
/** The block that a value lies in, as it is seen. */
export declare const hostOf: (b: Blockly.Block) => Blockly.Block | null;
export declare class MarkField extends Blockly.FieldLabel {
    static fromJson(): MarkField;
    isSerializable(): boolean;
    initView(): void;
    get letter(): string;
    /** Asked when the block is laid out (block-look.ts). */
    isVisible(): boolean;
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
/** What is in it is not seen until it is opened, and nothing is dropped into it. */
export declare function keepShut(b: Blockly.BlockSvg): void;
/** `quietly`: without a step in the undo list; given, because where that is from needs this file. */
export declare function registerKeywords(quietly: (run: () => void) => void): void;
export {};
