import * as Blockly from "blockly/core";
import { type IconName, type Kind } from "./control-looks.ts";
export declare const roundedBox: (x: number, y: number, w: number, h: number, r: number) => string;
/** Puts it behind the words in `root`, or changes what is there. */
export declare function paint(root: SVGElement, outline: string, kind: Kind, colour: string): SVGPathElement;
/** The small picture in front of the words, or none any more. How much room it takes: roomOf. */
export declare function drawIcon(root: SVGElement, icon: IconName | undefined, x: number, h: number): void;
/** The picture of its vendor, the first thing on a block; not there when this device does not want them (view.ts). Nothing happens when it is tapped, and it says nothing. Like words, it may stand below the notch. */
export declare class IconField extends Blockly.FieldLabel {
    static fromJson(options: object): IconField;
    readonly icon: IconName;
    constructor(icon: IconName);
    initView(): void;
    isVisible(): boolean;
    protected updateSize_(): void;
}
/** A picture that belongs to what the block says, and is always there. The clock: the script waits here, or may. */
export declare class SignField extends IconField {
    static fromJson(options: object): SignField;
    initView(): void;
    isVisible(): boolean;
}
/** A menu on a light block: it opens in the colour of its block, and is written in its ink. */
export declare class InkMenu extends Blockly.FieldDropdown {
    protected showEditor_(e?: MouseEvent): void;
}
export declare function registerIcons(): void;
export declare class Control extends Blockly.Field<string> {
    EDITABLE: boolean;
    SERIALIZABLE: boolean;
    readonly kind: Kind;
    /** The variable it is about, if there is one. */
    readonly variable: string | undefined;
    private readonly tap;
    constructor(kind: Kind, text: string, tap?: (b: Blockly.BlockSvg, at: Control) => void, variable?: string);
    /** Nobody hears of it: it is for reading, and there is nothing to take back. */
    show(text: string): void;
    /** What is called by its name has the edge of where it comes from. */
    private get marks();
    /** What stands in front of the words. */
    protected icon(): IconName | undefined;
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
    /** As when it is tapped, for whoever shows it somewhere else. */
    press(): void;
    protected showEditor_(): void;
}
