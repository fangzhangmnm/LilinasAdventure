import * as Blockly from "blockly/core";
type Block = Blockly.BlockSvg & {
    sameLine?: boolean;
};
type Side = "right" | "below";
interface Point {
    x: number;
    y: number;
}
/** A previewer that can show a place without moving anything: `place` is the left end of the edge where the block would hang, or its top left corner if it goes to the right of something. False: Blockly's way, with an outline that gets room. */
export interface PointsAt extends Blockly.IConnectionPreviewer {
    pointAt(place: Point, side: Side): boolean;
}
export interface Line {
    start: Block;
    end: Block;
    width: number;
    height: number; /** The same, without an outline after the last block. */
    own: {
        width: number;
        height: number;
    };
    endX: number;
}
export declare function lineOf(b: Block): Line;
export declare class LinesInfo extends Blockly.zelos.RenderInfo {
    /** Where the first block to the right of each head goes. */
    heads: Map<Blockly.RenderedConnection, Point>;
    /** Rows that hold a mouth to the right of what is written in them, and the room kept there. */
    private beside;
    /** What is in its last mouth hangs under the head, so that the end of it is the end of the block. */
    get openBelow(): boolean;
    /** A straight edge where a notch would be. */
    private flatten;
    protected populateTopRow_(): void;
    /** Only the first block of a line has a tab: that is what the next line hangs on. */
    protected populateBottomRow_(): void;
    shouldStartNewRow_(now: Blockly.Input, last: Blockly.Input): boolean;
    addInput_(input: Blockly.Input, row: Blockly.blockRendering.Row): void;
    finalize_(): void;
    /** The line is taller than this block: it comes down as far, and leaves no hole under itself. What is written on it stays at the top. */
    private stretch;
}
export declare class LinesDrawer extends Blockly.zelos.Drawer {
    protected recordSizeOnBlock_(): void;
    protected positionNextConnection_(): void;
}
export declare class LinesRenderer extends Blockly.zelos.Renderer {
    protected makeRenderInfo_(b: Blockly.BlockSvg): LinesInfo;
    protected makeDrawer_(b: Blockly.BlockSvg, info: Blockly.blockRendering.RenderInfo): LinesDrawer;
}
/** Every plain block of these types that can come after another one can also stand to the right of it. */
export declare function letSideBySide(types: Iterable<string>): void;
/** Before `gone` is taken out from in front of `next`: what stood to the right of it takes its place, at the start of a line if it was there. */
export declare function takePlace(next: Block, gone: Block): void;
/** A copy that starts a stack is to the right of nothing. */
export declare function standAlone(copy: object): void;
export {};
