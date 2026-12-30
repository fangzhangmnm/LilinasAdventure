import * as Blockly from "blockly/core";
import { type Kind } from "./control-looks.ts";
export declare const roundedBox: (x: number, y: number, w: number, h: number, r: number) => string;
/** Puts it behind the words in `root`, or changes what is there. */
export declare function paint(root: SVGElement, outline: string, kind: Kind, colour: string): SVGPathElement;
export declare function unpaint(root: SVGElement): void;
/** A padlock in front of the words, and the room it takes with the gap after it. */
export declare const LOCK_ROOM = 18;
export declare function drawLock(root: SVGElement, x: number, h: number): void;
export declare class Control extends Blockly.Field<string> {
    EDITABLE: boolean;
    SERIALIZABLE: boolean;
    readonly kind: Kind;
    /** The variable it is about, if there is one. */
    readonly variable: string | undefined;
    private readonly tap;
    constructor(kind: Kind, text: string, tap?: (b: Blockly.BlockSvg, at: Control) => void, variable?: string);
    show(text: string): void;
    /** What is called by its name has the marks of where it comes from. */
    private get marks();
    private get lead();
    protected words(): number;
    /** With the room at both ends. */
    protected wide(): number;
    protected outline(w: number, h: number): string;
    protected initView(): void;
    protected updateSize_(): void;
    applyColour(): void;
    /** In the palette a block is only there to be taken. */
    isClickableInFlyout(): boolean;
    /** Where a menu of it opens: at itself, and not at the end of its block. */
    getScaledBBox(): Blockly.utils.Rect;
    protected showEditor_(): void;
}
