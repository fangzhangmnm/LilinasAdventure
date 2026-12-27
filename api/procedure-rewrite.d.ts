import { type Procedure } from "./procedures.ts";
import { type BlockState } from "./project.ts";
export declare const hasStop: (first: BlockState) => boolean;
/** What the new custom block starts out as. `from`: for each of its parameters, the one of the definition around the blocks that has to be handed on. */
export interface Draft {
    procedure: Procedure;
    from: ReadonlyMap<string, string>;
}
export declare function draftOf(body: BlockState, around: Procedure | undefined, name: string): Draft;
/** The definition with the blocks under it, and the call that goes where they were. `p`: the draft as the person left it. */
export declare function extract(body: BlockState, p: Procedure, from: Draft["from"]): {
    definition: BlockState;
    call: BlockState;
};
/** The hat with the blocks under it, and the block that goes where they were. */
export declare function toMessage(body: BlockState, message: string): {
    hat: BlockState;
    send: BlockState;
};
export interface Inlined {
    /** What goes where the call was; null: nothing does. */
    body: BlockState | null;
    /** Sockets of the call whose contents are in the body now. */
    used: Set<string>;
    /** Parameters whose value was found once, at the call, and is now found wherever it stands, which may give something else. */
    again: string[];
}
/** `fresh` makes a copy that has nothing in common with what it was copied from. */
export declare function inline(under: BlockState | undefined, p: Procedure, call: BlockState, fresh: (b: BlockState) => BlockState): Inlined;
/** What is written on it, without the parameters. */
export declare const wordsOf: (p: Procedure) => string;
