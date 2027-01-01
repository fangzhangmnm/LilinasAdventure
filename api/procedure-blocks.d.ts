import * as Blockly from "blockly/core";
import { type Giver } from "./dummies.ts";
import { type CommandOptions, type Param, type Part, type Procedure } from "./procedures.ts";
import { type BlockState, type SpriteState } from "./project.ts";
export declare const NEW_PROCEDURE = "LA_NEW_PROCEDURE";
export type Definition = Blockly.BlockSvg & Giver & {
    procedure?: Procedure;
};
/** Has sockets for parameters. */
type Holder = Blockly.BlockSvg & Giver & {
    /** What was typed into sockets that went away, in case they come back. */
    typed?: Map<string, Blockly.serialization.blocks.State>;
};
export type Do = Holder & {
    parts?: Part[];
};
/** Of either kind: a regular call or a tail call. */
export type Call = Holder & CommandOptions & {
    site?: string;
    calls?: string;
    /** Sockets something was in when it was loaded, that the definition does not have (it is in another sprite, or gone). */
    more?: string[];
};
export declare function learnDeclarations(sprites: readonly SpriteState[], spriteId: string): void;
/** Every definition in a project, before one of its sprites is opened. */
export declare function learnProcedures(blocks: BlockState[]): void;
/** Blocks about to be put on the workspace: calls that carry more than their definition has are told so, for Blockly refuses a socket that is not there. */
export declare function readyCalls<B extends BlockState>(blocks: B[]): B[];
export declare const callsOf: (ws: Blockly.Workspace, id: string) => Call[];
/** Whether it is handed over somewhere: then something calls it that cannot be seen from here. */
export declare const isHanded: (ws: Blockly.Workspace, id: string) => boolean;
/** What follows from a definition is not a step of its own in the undo list. */
export declare function quietly(run: () => void): void;
/** A socket, or one of the ends of the row, and the words in front of it. `tile`: the parameter stands there to be dragged off, and the socket is what it is. `blank`: what there is to type into, where that is not plain text. */
export interface Slot {
    name: string;
    label: string;
    param?: Param;
    tile?: boolean;
    blank?: Blockly.serialization.blocks.State; /** Takes a condition. */
    asks?: boolean; /** It is in the drawer. */
    aside?: boolean;
}
/** A socket that stays keeps what is in it. `ours`: which sockets of the block are laid here at all. */
export declare function lay(b: Holder, want: Slot[], ours?: (name: string) => boolean, before?: string | null): void;
/** Reject provably wrong drops. Loaded or previously connected values remain editable. */
export declare function fitsPort(a: Blockly.Connection, b: Blockly.Connection): boolean;
/** After blocks came, went or changed. Returns whether the palette has to offer something else. */
export declare function syncProcedures(ws: Blockly.WorkspaceSvg): boolean;
/** The page for a "do": its name and what it knows by name. Null when nothing is to change. */
export declare const askDo: (title: string, parts: Part[]) => Promise<Part[] | null>;
/** The definition behind the block the menu was opened on, a call, an action or itself; from the palette too. */
export declare function definitionOf(b: Blockly.Block | undefined): Definition | undefined;
/** What there is to take: a button to make one, and those that are made. */
export declare function ownBlocks(ws: Blockly.WorkspaceSvg): Blockly.utils.toolbox.FlyoutDefinition;
/** Once per workspace, before its palette is filled. */
export declare function setUpProcedures(ws: Blockly.WorkspaceSvg): void;
export declare function registerProcedureBlocks(): void;
export {};
