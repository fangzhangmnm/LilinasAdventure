import * as Blockly from "blockly/core";
/** `at`: where the button is, for what opens next to it. */
export type Option = {
    kind: "press";
    name: string;
    text: string;
    says?: string;
    idle?: boolean;
    run: (at: DOMRect) => void;
} | {
    kind: "pick";
    name: string;
    says: string;
    choices: readonly {
        label: string;
        value: string;
    }[];
    now: string;
    take: (v: string) => void;
} | {
    kind: "note";
    name: string;
    text: string;
};
type Offer = (b: Blockly.BlockSvg) => Option[];
/** This kind of block has these, just now: asked again whenever something may have changed. Each presses in a line of its own kind; those that are picked have a line each. */
export declare function offer(of: Offer): void;
/** Something about a block is another now that no event tells of: how it is looked at. */
export declare function optionsChanged(): void;
/** For whoever else shows something beside a block. */
export declare const whenOptionsChange: (run: () => void) => void;
/** One for the scripts. `ground`: what of the page they have. `busy`: something is in the hand. */
export declare function showOptions(ws: Blockly.WorkspaceSvg, ground: () => DOMRect, busy: () => boolean): void;
export {};
