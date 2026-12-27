import * as Blockly from "blockly/core";
type Block = Blockly.BlockSvg & {
    sameLine?: boolean;
};
interface Point {
    x: number;
    y: number;
}
export declare class LinesInfo extends Blockly.zelos.RenderInfo {
    /** Where the first block to the right of each head goes. */
    heads: Map<Blockly.RenderedConnection, Point>;
    /** Rows that hold a mouth to the right of what is written in them, and the room kept there. */
    private beside;
    /** A straight edge where a notch would be. */
    private flatten;
    protected populateTopRow_(): void;
    /** Only the first block of a line has a tab: that is what the next line hangs on. */
    protected populateBottomRow_(): void;
    shouldStartNewRow_(now: Blockly.Input, last: Blockly.Input): boolean;
    addInput_(input: Blockly.Input, row: Blockly.blockRendering.Row): void;
    finalize_(): void;
}
declare class LinesDrawer extends Blockly.zelos.Drawer {
    protected recordSizeOnBlock_(): void;
    protected positionNextConnection_(): void;
}
export declare class LinesRenderer extends Blockly.zelos.Renderer {
    protected makeRenderInfo_(b: Blockly.BlockSvg): LinesInfo;
    protected makeDrawer_(b: Blockly.BlockSvg, info: Blockly.blockRendering.RenderInfo): LinesDrawer;
}
/** Every block of these types that can come after another one can also stand to the right of it. */
export declare function letSideBySide(types: Iterable<string>): void;
/** Before `gone` is taken out from in front of `next`: what stood to the right of it takes its place, at the start of a line if it was there. */
export declare function takePlace(next: Block, gone: Block): void;
/** A copy that starts a stack is to the right of nothing. */
export declare function standAlone(copy: object): void;
export {};
