import { type BlockState } from "./project.ts";
/** `of`: what its inputs are called in it, in their order; those of a curve go by the names they have in files. `where`: names for what is used more than once. */
export interface Definition {
    of: string;
    is: string;
    where?: readonly [string, string][];
}
/** By type, and the function where the block has a menu of them. */
export declare const DEFINITIONS: Readonly<Record<string, Definition>>;
export declare const definitionOf: (type: string, fn: unknown) => Definition | undefined;
/** A formula in the place of this block: what was in its sockets is handed to names after it, once each; a socket with nothing but a name in it goes by that name. Undefined: there is
    no definition of it here. `words`: what is written in front of the sockets of a curve, in order; its names are those. `inside`: it stands in a formula, and needs none around it
    when it has no names of its own. `tables`: what is in a socket may be a table. The block is of each number in it, and so is the formula then. */
export declare function explode(b: BlockState, words?: readonly string[], inside?: boolean, tables?: boolean, id?: () => string): BlockState | undefined;
