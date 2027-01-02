import * as Blockly from "blockly/core";
import { LinesChecker } from "./block-lines.ts";
import { type IconName } from "./control-looks.ts";
import { type Holds } from "./holds.ts";
import { type BlockState } from "./project.ts";
/** What Blockly calls the type of a constant. A variable has none. */
export declare const CONSTANT = "constant";
/** What can be on a board: a sprite's own variable, its own constant, or a variable that is shared. */
export type Kind = "own" | "constant" | "shared";
/** Filled in by the app. */
export declare const boards: {
    /** What the scripts that are open could name, by id: what belongs to that sprite, and all that is shared, imported or not. The name, and what the one that is looked at has for it right now, in words. */
    all: () => ReadonlyMap<string, {
        name: string;
        value: string;
        kind: Kind;
    }>;
    shared: (_variable: string) => boolean;
    /** What it was said to hold; undefined: anything. And to say so. */
    holds: (_variable: string) => Holds | undefined;
    lifetime: (_variable: string) => string;
    changeLifetime: (_variable: string) => void;
    setHolds: (_variable: string, _holds: Holds | undefined) => void;
    /** Whose scripts import this one, by name, those that are open among them. */
    importers: (_variable: string) => string[];
    /** Blocks came that use shared variables of these names which are not imported here. Whether to import them; if not, the blocks go again. */
    mayImport: (_names: string[]) => Promise<boolean>;
    /** Whose they are, and which one of them is looked at. */
    whose: () => string;
    /** A value was tapped: ask for another. */
    edit: (_variable: string) => void;
    /** The plus was tapped. Resolves to a name that is free, or null. The variable made next is of this kind. */
    name: (_kind: Kind) => Promise<string | null>;
    /** Another name for a constant. Resolves to one that is free, or null. */
    rename: (_constant: string) => Promise<string | null>;
};
export type Board = Blockly.BlockSvg & {
    /** In order. One that is no variable of this sprite (any more) is not shown and not saved; it is kept for when deleting it is undone. */
    cells?: string[];
    /** Made at least this wide by hand, in units of the workspace. */
    asked?: number | undefined;
    /** What the lines were last made for. */
    laid?: string | undefined;
};
/** Check of the socket that only a block that names a variable fits into: the one on a block that does something to it. */
export declare const NAMES = "la_cell";
export declare const boardsOf: (ws: Blockly.Workspace) => Board[];
/** The variables on a board, or the constants, in order. */
export declare const cellsOn: (b: Board) => string[];
/** The shared variables that these scripts import, as they stand right now. */
export declare const importsOn: (ws: Blockly.Workspace) => Set<string>;
/** What names this one, which is on a board of that type. */
export declare const nameBlock: (variable: string, board: string) => BlockState;
/** What stands in front of its name, wherever that is written: on this block, or in a list. */
export declare const iconOf: (variable: string, on: Blockly.Block | null) => IconName | undefined;
/** After blocks or variables came, went or changed, and every frame in which something may have: whose they are, and what each is. Not while a block is in the hand. The one in the palette is only there to be taken. */
export declare function paintBoards(ws: Blockly.WorkspaceSvg): void;
/** One step of the undo list, or part of the one that is being made. */
export declare function step(run: () => void, group?: string): void;
/** Blocks that use shared variables which these scripts do not import: that happens when they come from other scripts or another project. Those variables. */
export declare function missingImports(ws: Blockly.Workspace): string[];
/** Imports them, on the board there is or on a new one above the scripts: part of the step in which those blocks came. */
export declare function importHere(ws: Blockly.WorkspaceSvg, variables: string[], group: string): void;
/** Once per workspace. */
export declare function setUpBoards(host: HTMLElement, ws: Blockly.WorkspaceSvg): void;
/** Only a block that names a variable fits into this socket, and that block fits wherever a value goes. One that names a constant goes into no socket like that. */
export declare class ScriptsChecker extends LinesChecker {
    doTypeChecks(a: Blockly.Connection, b: Blockly.Connection): boolean;
    /** What is in the hand goes nowhere where it would mean nothing. Only the hand is kept from it: what is read from a file or undone is as it was. */
    doDragChecks(a: Blockly.RenderedConnection, b: Blockly.RenderedConnection, distance: number): boolean;
}
/** Copies of blocks, about to be put somewhere. A copy of a board is empty: its variables, or its imports, are on the board it was copied from. */
export declare function emptyBoards(blocks: BlockState[]): void;
export declare function registerBoardBlocks(): void;
