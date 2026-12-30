import * as Blockly from "blockly/core";
export declare abstract class Plate extends Blockly.Field<string> {
    EDITABLE: boolean;
    SERIALIZABLE: boolean;
    constructor(text: string);
    protected words(): number;
    /** In the palette a block is only there to be taken. */
    isClickableInFlyout(): boolean;
}
export declare class Button extends Plate {
    private box;
    private readonly run;
    constructor(text: string, run: (b: Blockly.BlockSvg) => void);
    show(text: string): void;
    protected initView(): void;
    protected updateSize_(): void;
    protected showEditor_(): void;
}
