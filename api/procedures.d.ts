import type { BlockState } from "./project.ts";
export declare const DEFINITION = "procedures_definition";
export declare const CALL = "procedures_call";
/** "Run and exit": the custom block takes the place of whatever this stands in, so nothing is under it and nothing is come back to. */
export declare const TAIL_CALL = "procedures_tailcall";
/** "Do": a custom block written where it is used. It says what it is called and what it knows by name, what those are to begin with stands
    in its sockets, and the blocks are in its mouth. It changes nothing for them: an exit in it exits whatever it stands in. */
export declare const DO = "procedures_do";
export declare const MOUTH = "DO";
/** Both of them name a definition and hand things over to it. */
export declare const isCall: (type: string) => boolean;
/** "value": a number or words. "boolean": true or false. */
export type ParamKind = "value" | "boolean";
/** The block that gives what a parameter was called with. */
export declare const PARAM_BLOCK: Readonly<Record<ParamKind, string>>;
export declare const isParamBlock: (type: string) => boolean;
/** Sockets of a call are called this and then the id of the parameter. */
export declare const ARG = "ARG_";
export interface Param {
    param: string;
    name: string;
    kind: ParamKind;
}
export type Part = {
    text: string;
} | Param;
export interface Procedure {
    id: string;
    /** What is written on the block, in order. */
    parts: Part[];
    /** Run without refreshing the screen: loops inside do not wait for the next frame. */
    warp: boolean;
}
export declare const isParam: (p: Part) => p is Param;
export declare const paramsOf: (p: {
    parts: readonly Part[];
}) => Param[];
/** Which definition a call, of either kind, is about. */
export declare const calledBy: (b: BlockState) => string;
/** Which parameter a piece stands for. */
export declare const paramOf: (b: BlockState) => string;
/** What a definition block says, or an error with the reason. */
export declare function readProcedure(b: BlockState): Procedure;
/** What a "do" says: it may well say nothing. */
export declare const readDo: (b: BlockState) => Part[];
/** All blocks of one sprite: definitions, calls and pieces that can be read and fit each other. A call whose definition is not here is fine: it does nothing. */
export declare function checkProcedures(blocks: BlockState[]): void;
/** For copies, in place: a copied definition is a custom block of its own, and what a copied "do" knows by name is its own, and what is copied along with it goes with the new one. */
export declare function renewProcedures(blocks: BlockState[]): void;
