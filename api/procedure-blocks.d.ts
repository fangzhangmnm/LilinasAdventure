import * as Blockly from "blockly/core";
import { type BlockState } from "./project.ts";
export declare const PROCEDURE_CATEGORY = "LA_PROCEDURES";
export declare const NEW_PROCEDURE = "LA_NEW_PROCEDURE";
/** Every definition in a project, before one of its sprites is opened. */
export declare function learnProcedures(blocks: BlockState[]): void;
/** Blocks about to be put on the workspace: calls that carry more than their definition has are told so, for Blockly refuses a socket that is not there. */
export declare function readyCalls<B extends BlockState>(blocks: B[]): B[];
/** After blocks came, went or changed. Returns whether the palette has to offer something else. */
export declare function syncProcedures(ws: Blockly.WorkspaceSvg): boolean;
/** Once per workspace, before its palette is filled. */
export declare function setUpProcedures(ws: Blockly.WorkspaceSvg): void;
export declare function registerProcedureBlocks(): void;
