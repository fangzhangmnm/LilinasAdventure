import * as Blockly from "blockly/core";
/** Whether one types into its sockets. */
export declare const typesIn: (b: Blockly.Block | null | undefined) => boolean;
/** Whether this is a number that was typed into one. */
export declare const isTypedIn: (b: Blockly.Block | null) => boolean;
/** The next one of them that is empty, or the one before. */
export declare function typeNextTo(b: Blockly.BlockSvg, name: string, back: boolean): void;
/** A listener on the socket itself lets touch hit testing distinguish a small exponent from the menu beside it.
    Blockly reuses the path on redraw. Leave pointer events free to start a drag or pinch. */
export declare function letSocketType(b: Blockly.BlockSvg, i: Blockly.Input): void;
