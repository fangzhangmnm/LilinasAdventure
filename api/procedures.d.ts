import type { BlockState, Variable } from "./project.ts";
import { type Value, classify } from "./values.ts";
export declare const DEFINITION = "procedures_definition";
/** A receiver has its own body and shares the command declaration with the other receivers. */
export declare const RECEIVE = "procedures_receive", TELL = "procedures_tell", CAN = "procedures_can", WHO = "WHO";
/** No condition means the ordinary, strict call. Only the "is" form has a TARGET field. */
export type CommandCondition = "is" | "try";
export interface CommandOptions {
    condition?: CommandCondition;
    otherwise?: true;
}
export declare const isDeclaration: (type: string) => boolean;
export declare const isDirected: (type: string) => boolean;
export declare const recipient: () => Param;
export declare const CALL = "procedures_call";
export declare const RETURN = "procedures_return";
/** The two blocks that can deliver a row to the stack below them. */
export declare const hasCallRow: (type: string) => boolean;
/** "Jump to" replaces the current call. Its destination returns directly to the caller. */
export declare const TAIL_CALL = "procedures_tailcall";
/** "Do": a custom block written where it is used. It says what it is called and what it knows by name, what those are to begin with stands
    in its sockets, and the blocks are in its mouth. It changes nothing for them: an exit in it exits whatever it stands in. */
export declare const DO = "procedures_do";
export declare const MOUTH = "DO";
/** Both of them name a definition and hand things over to it. */
export declare const isCall: (type: string) => boolean;
/** A custom block that is not called but handed over, to be called later by whoever gets it: a value (values.ts Action). It comes off the definition. */
export declare const ACTION = "procedures_action";
/** All that name a definition. */
export declare const isUse: (type: string) => boolean;
/** Calls the action in its socket WHICH, whatever that is at that moment, with what stands in WITH and 1, 2 …: the first is for the first parameter and so on. */
export declare const CALL_ACTION = "procedures_callaction";
export declare const WHICH = "ACTION", WITH = "WITH_";
/** How many values a CALL_ACTION hands over. */
export declare const givesOf: (b: BlockState) => number;
/** Kinds the author can declare on either side of the call. */
export declare const PORT_TYPES: readonly ["number", "text", "boolean", "actor", "list", "dict"];
export type PortType = (typeof PORT_TYPES)[number];
/** A general input accepts any value. Outputs are always named and typed. */
export type ParamKind = "value" | PortType;
export declare const PARAM_BLOCK: Readonly<Record<ParamKind, string>>;
export declare const isParamBlock: (type: string) => boolean;
/** Sockets of a call are called this and then the id of the parameter. */
export declare const ARG = "ARG_";
export declare const callOutputId: (site: string, field: string) => string;
export declare const isCallOutput: (index: string) => boolean;
/** `default`: what it is called with unless the call says something else. Such a one is a keyword, in the sense of keywords.ts: it is not written on the call, and is in its drawer. */
export interface Param {
    param: string;
    name: string;
    kind: ParamKind;
    default?: string | boolean;
}
/** What stands for yes or no in the socket of one that has a default. */
export declare const TRUTH = "la_truth";
/** What is in the socket of a call as long as it says nothing else. */
export declare const shadowFor: (v: string | boolean) => BlockState;
export declare const isKeyword: (p: Param) => boolean;
/** Values that come without names, in the order of the definition: first for those that have to be said, and what is left for the others. */
export declare const byOrder: (params: readonly Param[]) => Param[];
export type Part = {
    text: string;
} | Param;
export interface Answer extends Param {
    kind: PortType;
    default?: never;
}
export interface Procedure {
    id: string;
    /** What is written on the block, in order. */
    parts: Part[];
    /** Out parameters use the same socket convention as inputs, on a return. */
    outputs?: Answer[];
}
export declare const isParam: (p: Part) => p is Param;
export declare const paramsOf: (p: {
    parts: readonly Part[];
}) => Param[];
/** A bare socket for actors, collections and a truth value without a default. */
export declare function editorFor(q: Param): BlockState | undefined;
/** An existing numeric literal also fits the ordinary typing slot. Preserve its exact state on undo. */
export declare const editorKind: (type?: string) => string | undefined;
export declare const fieldsOf: (p: Procedure, type: string) => Param[];
export declare const usualOf: (q: Param) => Value | undefined;
/** A text socket that accepts both numbers and words is parsed only at that socket. */
export declare const readsNumber: (q: Param) => boolean;
export type Actual = ReturnType<typeof classify>["kind"] | "missing";
export declare const portProblem: (p: Procedure, q: Param, actual: Actual) => string | undefined;
/** A parameter wired straight to a declared receiver must also fit the receiver. */
export declare function receiverProblem(v: Variable, actual: Actual): string | undefined;
/** Read a row once, accepting only a complete set. A caller may deliver the map as a unit. */
export declare function checkedRow(p: Procedure, fields: readonly Param[], read: (q: Param) => Value | undefined, reject: (q: Param, why: string) => void): Map<string, Value> | undefined;
export declare function commandOptions(b: BlockState): CommandOptions;
/** Which definition a call, of either kind, or an action is about. */
export declare const calledBy: (b: BlockState) => string;
/** Blockly may omit or replace block ids in a copy. The site travels with a call and is renewed with its wires. */
export declare const callSiteOf: (b: BlockState) => string | undefined;
export declare function callOutputOf(b: BlockState): [string, string] | undefined;
/** Which parameter a piece stands for. */
export declare const paramOf: (b: BlockState) => string;
export declare function readParts(list: unknown): Part[];
/** What is written on it, where nothing can be put into it. */
export declare const titleOf: (p: {
    parts: readonly Part[];
}, gap: (name: string) => string) => string;
/** What a definition block says, or an error with the reason. */
export declare function readProcedure(b: BlockState): Procedure;
/** What a "do" says: it may well say nothing. */
export declare const readDo: (b: BlockState) => Part[];
export declare const withsOf: (gives: number) => string[];
/** All blocks of one sprite: definitions, calls and pieces that can be read and fit each other. A call whose definition is not here is fine: it does nothing. */
export declare function checkProcedures(blocks: BlockState[], commands?: ReadonlyMap<string, Procedure>): void;
/** For copies, in place: a copied definition is a custom block of its own, and what a copied "do" knows by name is its own, and what is copied along with it goes with the new one. */
export declare function renewProcedures(blocks: BlockState[]): void;
