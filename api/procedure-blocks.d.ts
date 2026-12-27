import * as Blockly from "blockly/core";
import { type Part, type Procedure } from "./procedures.ts";
import { type BlockState } from "./project.ts";
export declare const PROCEDURE_CATEGORY = "LA_PROCEDURES";
export declare const NEW_PROCEDURE = "LA_NEW_PROCEDURE";
export type Definition = Blockly.BlockSvg & {
    procedure?: Procedure;
};
/** Has sockets for parameters. */
type Holder = Blockly.BlockSvg & {
    /** What was typed into sockets that went away, in case they come back. */
    typed?: Map<string, Blockly.serialization.blocks.State>;
};
export type Do = Holder & {
    parts?: Part[];
};
/** Of either kind: one that is come back from, or "run and exit". */
export type Call = Holder & {
    calls?: string;
    /** Sockets something was in when it was loaded, that the definition does not have (it is in another sprite, or gone). */
    more?: string[];
};
/** Every definition in a project, before one of its sprites is opened. */
export declare function learnProcedures(blocks: BlockState[]): void;
/** Blocks about to be put on the workspace: calls that carry more than their definition has are told so, for Blockly refuses a socket that is not there. */
export declare function readyCalls<B extends BlockState>(blocks: B[]): B[];
export declare const callsOf: (ws: Blockly.Workspace, id: string) => Call[];
/** After blocks came, went or changed. Returns whether the palette has to offer something else. */
export declare function syncProcedures(ws: Blockly.WorkspaceSvg): boolean;
/** The page for a "do": its name and what it knows by name. Null when nothing is to change. */
export declare const askDo: (title: string, parts: Part[]) => Promise<Part[] | null>;
/** The definition behind the block the menu was opened on; from the palette too. */
export declare function definitionOf(b: Blockly.Block | undefined): Definition | undefined;
/** Once per workspace, before its palette is filled. */
export declare function setUpProcedures(ws: Blockly.WorkspaceSvg): void;
export declare function registerProcedureBlocks(): void;
export {};
