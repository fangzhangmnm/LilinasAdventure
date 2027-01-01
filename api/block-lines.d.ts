import * as Blockly from "blockly/core";
type Block = Blockly.BlockSvg & {
    sameLine?: boolean;
};
type Conn = Blockly.RenderedConnection;
type Side = "right" | "below";
export interface Candidate {
    local: Conn;
    neighbour: Conn;
    distance: number;
    side?: Side; /** From here to there, once the hand has moved by `delta`. */
    gap?: (delta: Point) => number;
}
interface Point {
    x: number;
    y: number;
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
/** Blocks with several mouths, each with a head of the same make: what is on the heads stands in columns. */
export declare function letLineUp(types: Iterable<string>): void;
export declare class LinesInfo extends Blockly.zelos.RenderInfo {
    /** Where the first block to the right of each head goes. */
    heads: Map<Blockly.RenderedConnection, Point>;
    /** Rows that hold a mouth to the right of what is written in them, and the room kept there. */
    private beside;
    /** Whether its colour goes all the way round what stands to the right of its head, or only over it. */
    protected get closed(): boolean;
    /** What is in its last mouth hangs under the head, so that the end of it is the end of the block. */
    get openBelow(): boolean;
    /** A straight edge where a notch would be. */
    private flatten;
    protected populateTopRow_(): void;
    /** Only the first block of a line has a tab: that is what the next line hangs on. */
    protected populateBottomRow_(): void;
    shouldStartNewRow_(now: Blockly.Input, last: Blockly.Input): boolean;
    /** A line that a parameter starts is moved in as far as what is in a mouth; or it stands under the first named one that is still beside the words of the block. */
    createRows_(): void;
    /** The heads of its mouths in columns: words, value, and what stands last. A head without a value leaves that column empty. What is to the right of a head begins after the last column. */
    private lineUp;
    /** A line with only words on it, between two mouths, is made lower than the others. Not where they are heads of the same make. */
    protected finalizeVerticalAlignment_(): void;
    /** Whether a socket under a mouth is moved in, out of the way of the notch above it. */
    protected get clearsNotch(): boolean;
    protected adjustXPosition_(): void;
    getInRowSpacing_(prev: Blockly.blockRendering.Measurable | null, next: Blockly.blockRendering.Measurable | null): number;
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
type Search = Blockly.RenderedConnection["closest"];
export declare class LinesConnection extends Blockly.RenderedConnection {
    /** Asked for the nearest place, while there is one, instead of Blockly's list of them. */
    nearest: Search | null;
    closest(...a: Parameters<Search>): ReturnType<Search>;
    /** Runs for every block once it is drawn, whether anything hangs on it or not, and the first of a line is drawn last. */
    tightenEfficiently(): void;
}
/** Every plain block of these types that can come after another one can also stand to the right of it. `hand`: what drags it, unless it says so itself. */
export declare function letSideBySide(types: Iterable<string>, hand?: (b: Blockly.BlockSvg) => LinesDrag): void;
/** Before `gone` is taken out from in front of `next`: what stood to the right of it takes its place, at the start of a line if it was there. */
export declare function takePlace(next: Block, gone: Block): void;
/** `b`, or the block it is a value in, is now written on several lines: it has a line to itself, and what stood to the right of it starts the next one. */
export declare function ownLine(b: Blockly.BlockSvg): void;
/** A copy that starts a stack is to the right of nothing. */
export declare function standAlone(copy: object): void;
/** Which connections may meet while a block is dragged. */
export declare class LinesChecker extends Blockly.ConnectionChecker {
    doDragChecks(a: Conn, b: Conn, distance: number): boolean;
}
/** Blockly's strategy with what is private there and needed here. */
declare class Inside implements Blockly.IDragStrategy {
    constructor(block: Blockly.BlockSvg);
    protected block: Blockly.BlockSvg;
    protected connectionCandidate: Candidate | null;
    protected connectionPreviewer: Blockly.IConnectionPreviewer | null;
    isMovable(): boolean;
    startDrag(e?: PointerEvent | KeyboardEvent): Blockly.IDraggable;
    drag(to: Blockly.utils.Coordinate, e?: PointerEvent | KeyboardEvent): void;
    endDrag(e: PointerEvent | KeyboardEvent | undefined, how: Blockly.DragDisposition): void;
    revertDrag(): void;
    protected getTargetBlock(): Blockly.BlockSvg;
    protected positionNewBlock(from: Blockly.BlockSvg, made: Blockly.BlockSvg): void;
    protected getSearchRadius(): number;
    protected getClosestCandidate(block: Blockly.BlockSvg, by: Point): Candidate | null;
    /** Those of what is held that may meet another one. */
    protected getLocalConnections(block: Blockly.BlockSvg): Conn[];
    protected currCandidateIsBetter(now: Candidate, by: Point, other: Candidate): boolean;
    protected applyConnections(c: Candidate): void;
    /** Whether what it pushes away fits under what is held. `kind`: of the connection of what is held. */
    protected orphanCanConnectAtEnd(block: Blockly.BlockSvg, pushed: Blockly.BlockSvg, kind: number): boolean;
}
declare const Strategy: typeof Inside;
/** Told of a value that was pushed out of `from` by the one that was put there. */
export declare const dropped: {
    out: (_pushed: Blockly.Block, _from: Blockly.Block) => void;
};
/** What is taken of a block in the palette, by what is written of it. */
export declare const taken: {
    as: (state: Blockly.serialization.blocks.State) => Blockly.serialization.blocks.State;
};
export declare class LinesDrag extends Strategy {
    /** As Blockly does it, but for `taken`. */
    protected getTargetBlock(): Blockly.BlockSvg;
    /** The places to the right of something, as they were before the outline got room. */
    private places;
    /** The free sockets, where they are while nothing makes room: read once for each drag. */
    private holes;
    /** The mouse or the finger, from the top left of what it holds; none when it is moved with keys. */
    private grip;
    /** The side that the place found last is on. */
    get side(): Side | undefined;
    startDrag(e?: PointerEvent | KeyboardEvent): Blockly.IDraggable;
    drag(to: Blockly.utils.Coordinate, e?: PointerEvent | KeyboardEvent): void;
    /** The free socket that a tall value covers, or that the hand is over: a tall one any, a low one a wide one. */
    private holeUnder;
    protected getClosestCandidate(block: Blockly.BlockSvg, by: Point): Candidate | null;
    /** Connects it there, as if it had been dragged there. */
    put(c: Candidate): void;
    protected currCandidateIsBetter(now: Candidate, by: Point, other: Candidate): boolean;
    protected applyConnections(c: Candidate): void;
    endDrag(e: PointerEvent | KeyboardEvent | undefined, how: Blockly.DragDisposition): void;
    revertDrag(): void;
}
/** Tells the drawing which side what is held would be on, and that the same two connections on the other side are something else. */
export declare class LinesPreviewer extends Blockly.InsertionMarkerPreviewer {
    /** The hand is measured from where everything was before the outline got room; or from where it is now. */
    readonly still: boolean;
    private readonly held;
    private now;
    private showing;
    constructor(held: Blockly.BlockSvg);
    previewConnection(local: Conn, at: Conn): void;
    hidePreview(): void;
}
export {};
