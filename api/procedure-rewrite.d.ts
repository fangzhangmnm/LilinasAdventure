import { type Param, type Part, type Procedure } from "./procedures.ts";
import { type BlockState } from "./project.ts";
type Socket = {
    block?: BlockState;
    shadow?: BlockState;
};
export declare const hasExit: (first: BlockState) => boolean;
export declare const hasTailCall: (first: BlockState) => boolean;
/** Whatever is done in these blocks, the script they are in is over after them. */
export declare function endsInExit(first: BlockState): boolean;
/** It is over for a loop that is not among these blocks. */
export declare function breaksOut(first: BlockState): boolean;
/** What a piece stands for, a parameter or the letter of a loop. */
export declare const nameIn: (b: BlockState) => string | undefined;
export interface Segment {
    /** What it is called, and what it knows by name. */
    parts: Part[];
    /** What those names are, worked out where the segment stands: sockets called ARG_ and the parameter. */
    given: Record<string, Socket>;
    body: BlockState | null;
}
/** What is written on it, without the parameters. */
export declare const wordsOf: (p: {
    parts: readonly Part[];
}) => string;
export declare const fromBlocks: (body: BlockState) => Segment;
export declare const fromDo: (b: BlockState) => Segment;
/** `under`: what the custom block does. `last`: nothing of the script runs after the call, and it stands in nothing that can be interrupted. In its place, an exit ends more than it did in a custom
    block; what can be done about that without changing the blocks in the middle is done here. */
export declare function fromCall(under: BlockState | undefined, p: Procedure, call: BlockState, last: boolean): Segment;
export declare const toDo: (s: Segment) => BlockState;
/** What the new custom block starts out as. `from`: for each of its parameters that is known around the segment and not by it, the one there: it has to be handed on. */
export interface Draft {
    procedure: Procedure;
    from: ReadonlyMap<string, string>;
}
/** `scope`: what is known by name where the segment stands. `name`: what to call it if it has no name. */
export declare function draftOf(s: Segment, scope: readonly Param[], name: string): Draft;
/** The definition with the blocks under it, and the call that goes where they were. `p`: the draft as the person left it. Blocks that end in an exit become
    a custom block that is run with "and exit": then every exit among them still ends what it ended before. `held`: they stand in something that can be
    interrupted, which "and exit" would leave before they run; there the exit comes after the call, as a block of its own. */
export declare function toProcedure(s: Segment, p: Procedure, from: Draft["from"], held?: boolean): {
    definition: BlockState;
    call: BlockState;
};
/** The hat with the blocks under it, and the block that goes where they were. What the segment knows by name it goes on knowing, under the hat. */
export declare function toMessage(s: Segment, message: string): {
    hat: BlockState;
    send: BlockState;
};
export interface Inlined {
    /** What goes in the place; null: nothing does. */
    body: BlockState | null;
    /** Sockets whose contents are in the body now. */
    used: Set<string>;
    /** Names whose value was found once, at the beginning, and is now found wherever it stands, which may give something else. */
    again: string[];
}
/** `fresh` makes a copy that has nothing in common with what it was copied from. */
export declare function toBlocks(s: Segment, fresh: (b: BlockState) => BlockState): Inlined;
export {};
