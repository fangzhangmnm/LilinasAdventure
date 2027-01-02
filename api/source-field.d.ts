import * as Blockly from "blockly/core";
/** Filled in by the editor: lets the person change the text. Resolves to null when it stays as it is. */
export declare const sheet: {
    open: (_source: string, _template?: boolean) => Promise<string | null>;
};
/** Blocks that are only a name: a variable, a constant, a parameter, the letter of a sum. */
export declare const isName: (b: Blockly.Block) => boolean;
/** Blocks in sockets that go away are put down next to this one first, so that undo finds them in the right order. */
export declare function setAside(block: Blockly.BlockSvg, keep: ReadonlySet<string>): void;
export declare class SourceField extends Blockly.Field<string> {
    static fromJson(options: object): SourceField;
    SERIALIZABLE: boolean;
    /** How much of a long text is shown (Blockly cuts at 50). */
    maxDisplayLength: number;
    constructor(text: string);
    /** Nothing that cannot be read ever gets onto a block. */
    protected doClassValidation_(text?: unknown): string | null;
    protected doValueUpdate_(text: string): void;
    protected initView(): void;
    /** What is in the slots, where that is only a name. */
    private names;
    /** Names go into the text and out of the row of slots. After anything on the workspace has changed. */
    fold(): void;
    private holes;
    private runs;
    /** Next to a hole, and on a line with nothing on it. */
    private edges;
    protected render_(): void;
    private top;
    /** The place between two characters that is nearest to a point of the page. */
    private gapAt;
    private holeAt;
    private bar;
    unmark(): void;
    /** Shows where it would go in. */
    mark(p: {
        x: number;
        y: number;
    }): void;
    /** The hole the hand went down on, if there is a name in it. */
    pressed(): {
        from: number;
        block: Blockly.BlockSvg;
        input: Blockly.Input;
    } | null;
    /** Over a hole: into its slot. Between two characters: a new hole there, with the name of the block; or, when the block was taken
        out of the hole at `from` of this text, that hole goes there as it was written. All in the event group that is open. */
    insert(p: {
        x: number;
        y: number;
    }, block: Blockly.BlockSvg, from: number | null): void;
    protected showEditor_(): void;
    private change;
}
/** Every text on the workspace shows what is in its slots now. */
export declare function foldNames(ws: Blockly.WorkspaceSvg): void;
/** Which hole of which text a block in the hand came from. */
export declare const cameFrom: WeakMap<Blockly.BlockSvg, {
    field: SourceField;
    from: number;
}>;
export declare function registerSourceBlocks(): void;
